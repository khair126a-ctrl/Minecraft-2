import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { soundEngine } from './audio';
import { InventoryManager } from './inventory';
import { buildHeldItemMesh, createOverlookCampfireGroup } from './models';
import { EntityManager } from './entities';
import {
  loadPerformanceSettings,
  PerformanceSettings,
  savePerformanceSettings,
  SavedWorldRecord,
  saveWorldToDB,
} from './storage';
import { createCrackTextures, createVoxelAtlasTexture } from './textures';
import {
  BiomeType,
  BLOCK_DEFS,
  BlockId,
  ChallengeGoals,
  DAY_DURATION_SECONDS,
  GameModeState,
  HudSnapshot,
  ITEM_DEFS,
  NullableSlot,
  SHELTER_BLOCK_IDS,
  TimePhaseLabel,
  ToolKind,
} from './types';
import {
  CHUNK_SIZE,
  chunkKey,
  parseChunkKey,
  VoxelHit,
  VoxelWorld,
  WATER_Y,
} from './world';

// Pre-allocated math helpers (zero GC inside animation loop)
const _vForward = new THREE.Vector3();
const _vRight = new THREE.Vector3();
const _vRayDir = new THREE.Vector3();
const _vMove = new THREE.Vector3();
const _cSkyMorning = new THREE.Color(0x88c5e8);
const _cSkyNoon = new THREE.Color(0x78bce8);
const _cSkySunset = new THREE.Color(0xe08d58);
const _cSkyDusk = new THREE.Color(0x1f2a48);
const _cSkyNight = new THREE.Color(0x0b1224);
const _cFogTarget = new THREE.Color();
const _cSunWarm = new THREE.Color(0xfff1d0);
const _cSunSunset = new THREE.Color(0xff9248);
const _cSunDusk = new THREE.Color(0x6378b5);
const _cSunNight = new THREE.Color(0x8aa7de);
const _cHemiSkyDay = new THREE.Color(0x9bd3f5);
const _cHemiSkyDusk = new THREE.Color(0x3a4d7a);
const _cHemiSkyNight = new THREE.Color(0x1e2c4d);
const _cHemiGndDay = new THREE.Color(0x524535);
const _cHemiGndDusk = new THREE.Color(0x1a1c24);
const _cHemiGndNight = new THREE.Color(0x0d1018);

interface ParticleChip {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  active: boolean;
}

interface ChunkRenderEntry {
  cx: number;
  cz: number;
  opaque: THREE.Mesh | null;
  transparent: THREE.Mesh | null;
  torches: Array<{ x: number; y: number; z: number }>;
}

export class VoxelGameEngine {
  private container: HTMLElement;
  private onHudUpdate: (snapshot: HudSnapshot) => void;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private isSoftwareGl = false;
  private isMobileDevice = false;
  public settings: PerformanceSettings;

  private atlasTexture!: THREE.CanvasTexture;
  private opaqueMaterial!: THREE.MeshStandardMaterial;
  private transparentMaterial!: THREE.MeshStandardMaterial;
  private crackTextures: THREE.CanvasTexture[] = [];
  private crackMaterial!: THREE.MeshBasicMaterial;
  private crackBox!: THREE.Mesh;
  private highlightBox!: THREE.LineSegments;

  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private sunDisc!: THREE.Mesh;
  private moonDisc!: THREE.Mesh;
  private starField!: THREE.Points;
  private campfireRig!: ReturnType<typeof createOverlookCampfireGroup>;
  private torchLights: THREE.PointLight[] = [];
  private entityManager!: EntityManager;

  private world!: VoxelWorld;
  private chunks = new Map<string, ChunkRenderEntry>();
  private pendingStreamQueue: Array<[number, number]> = [];
  private allTorchPositions: Array<{ x: number; y: number; z: number }> = [];
  private lastStreamChunkX = Number.NaN;
  private lastStreamChunkZ = Number.NaN;

  public readonly inventory = new InventoryManager();

  // Held view-model rig attached to camera
  private handPivot = new THREE.Group();
  private heldMesh: THREE.Group | null = null;
  private heldKey = '';
  private swingTimer = 0;

  // Pooled break-chip particles
  private particles: ParticleChip[] = [];

  // World identity & progression
  private worldId = 'world_default';
  private worldName = 'World #4219';
  private lastSavedAt: number | null = null;
  private autoSaveTimer = 0;

  private mode: GameModeState = 'title';
  private usingCraftingTable = false;
  private activeChestCoords: { x: number; y: number; z: number } | null = null;
  private activeChestSlots: NullableSlot[] | null = null;
  private statusToast: string | null = null;
  private statusToastTimer = 0;
  private commandBarOpen = false;
  private endlessMode = false;
  private dayElapsed = 24;
  private goals: ChallengeGoals = {
    logsGathered: 0,
    logsTarget: 6,
    stoneMined: 0,
    stoneTarget: 8,
    itemsCrafted: 0,
    craftTarget: 2,
    shelterPlaced: 0,
    shelterTarget: 16,
  };

  // Player physics state
  private playerPos = new THREE.Vector3(8.5, 20, 8.5);
  private playerVel = new THREE.Vector3();
  private yaw = -0.35;
  private pitch = -0.12;
  private onGround = false;
  private coyoteTimer = 0;
  private jumpBuffer = 0;
  private bobPhase = 0;
  private stepDist = 0;
  private shakeTimer = 0;
  private shakeStrength = 0;

  // Input state
  private keys = new Set<string>();
  private mouseLeftDown = false;
  private mouseRightJustPressed = false;
  private draggingLook = false;
  private lastDragX = 0;
  private lastDragY = 0;
  private lastTouchTime = 0;

  // Mobile touch analog & button state
  private touchControlsActive = false;
  private touchMoveX = 0;
  private touchMoveY = 0;
  private touchSprint = false;
  private touchMineDown = false;
  private touchJumpHeld = false;
  private rotatedLandscape = false;

  // Mining state
  private currentHit: VoxelHit | null = null;
  private miningKey = '';
  private miningProgress = 0;
  private hitSoundCooldown = 0;

  // Loop & lifecycle
  private frameId = 0;
  private lastTime = 0;
  private hudSyncTimer = 0;
  private disposed = false;
  private contextLost = false;
  private isSaving = false;
  private resizeObserver: ResizeObserver | null = null;
  private resizeSettleTimer1 = 0;
  private resizeSettleTimer2 = 0;

  // Bound listeners
  private boundResize: () => void;
  private boundOrientationChange: () => void;
  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundBlur: () => void;
  private boundPageHide: () => void;
  private boundMouseDown: (e: MouseEvent) => void;
  private boundMouseUp: (e: MouseEvent) => void;
  private boundMouseMove: (e: MouseEvent) => void;
  private boundWheel: (e: WheelEvent) => void;
  private boundContextMenu: (e: MouseEvent) => void;
  private boundPointerLockChange: () => void;
  private boundContextLost: (e: Event) => void;
  private boundContextRestored: () => void;

  constructor(container: HTMLElement, onHudUpdate: (snapshot: HudSnapshot) => void) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.settings = loadPerformanceSettings();

    this.boundResize = this.handleResize.bind(this);
    this.boundOrientationChange = this.handleOrientationChange.bind(this);
    this.boundKeyDown = this.handleKeyDown.bind(this);
    this.boundKeyUp = this.handleKeyUp.bind(this);
    this.boundBlur = this.handleBlur.bind(this);
    this.boundPageHide = () => {
      if (this.mode !== 'title') {
        void this.saveCurrentWorld(true);
      }
    };
    this.boundMouseDown = this.handleMouseDown.bind(this);
    this.boundMouseUp = this.handleMouseUp.bind(this);
    this.boundMouseMove = this.handleMouseMove.bind(this);
    this.boundWheel = this.handleWheel.bind(this);
    this.boundContextMenu = (e: MouseEvent) => e.preventDefault();
    this.boundPointerLockChange = this.handlePointerLockChange.bind(this);
    this.boundContextLost = (e: Event) => {
      e.preventDefault();
      this.contextLost = true;
    };
    this.boundContextRestored = () => {
      this.contextLost = false;
      this.atlasTexture.needsUpdate = true;
      this.crackTextures.forEach((t) => {
        t.needsUpdate = true;
      });
      this.lastStreamChunkX = Number.NaN;
      this.lastStreamChunkZ = Number.NaN;
      this.clearAllChunkMeshes();
      const cx = this.mode === 'title' ? 0 : Math.floor(this.playerPos.x / CHUNK_SIZE);
      const cz = this.mode === 'title' ? 0 : Math.floor(this.playerPos.z / CHUNK_SIZE);
      this.updateChunkStreaming(cx, cz, true);
    };

    this.initRendererAndScene();
    this.createNewWorld(4219, 'World #4219', false);
    this.bindEvents();
    this.applySettings(this.settings);
    this.emitHud();
    this.startLoop();
  }

  private detectSoftwareContext(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
    try {
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param) ?? '');
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return false;
    }
  }

  private resolvePixelRatio(): number {
    if (this.isSoftwareGl) return 1;
    const native = window.devicePixelRatio || 1;
    if (this.settings.resolutionScale === 'fast') return Math.min(0.75, native);
    if (this.settings.resolutionScale === 'balanced') {
      return Math.min(this.isMobileDevice ? 1.0 : 1.15, native);
    }
    return Math.min(this.isMobileDevice ? 1.4 : 2.0, native);
  }

  private initRendererAndScene(): void {
    this.isMobileDevice =
      typeof window !== 'undefined' &&
      ('ontouchstart' in window ||
        navigator.maxTouchPoints > 0 ||
        window.matchMedia?.('(pointer: coarse)').matches === true);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isMobileDevice,
      powerPreference: this.isMobileDevice ? 'default' : 'high-performance',
      precision: this.isMobileDevice ? 'mediump' : 'highp',
    });
    this.isSoftwareGl = this.detectSoftwareContext(this.renderer.getContext());
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.resolvePixelRatio());
    this.renderer.setSize(
      this.container.clientWidth || window.innerWidth,
      this.container.clientHeight || window.innerHeight
    );
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && this.settings.shadows;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x88c5e8);
    this.scene.fog = new THREE.Fog(0x88c5e8, 28, 68);

    const aspect =
      (this.container.clientWidth || window.innerWidth) /
      Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(
      this.computeFovForAspect(aspect),
      aspect,
      0.1,
      200
    );
    this.camera.up.set(0, 1, 0);
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);

    // Lightweight environment map on desktop only; mobile uses ambient + hemisphere fill to avoid WebGL VRAM OOM
    if (!this.isMobileDevice && !this.isSoftwareGl) {
      try {
        const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
        this.scene.environment = pmremGenerator.fromScene(
          new RoomEnvironment(),
          0.04
        ).texture;
        pmremGenerator.dispose();
      } catch {
        // Fallback lighting stays active
      }
    } else {
      this.scene.add(new THREE.AmbientLight(0xdceeff, 0.32));
    }

    // Warm/cool outdoor lighting rig
    this.hemiLight = new THREE.HemisphereLight(0x9bd3f5, 0x524535, 0.72);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1d0, 1.85);
    this.sunLight.castShadow = !this.isSoftwareGl && this.settings.shadows;
    const shadowRes = this.isMobileDevice ? 512 : 1024;
    this.sunLight.shadow.mapSize.width = shadowRes;
    this.sunLight.shadow.mapSize.height = shadowRes;
    const d = 38;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 140;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Sun & Moon discs + night starfield
    this.sunDisc = new THREE.Mesh(
      new THREE.BoxGeometry(5.5, 5.5, 5.5),
      new THREE.MeshBasicMaterial({ color: 0xfff5c0, fog: false })
    );
    this.scene.add(this.sunDisc);

    this.moonDisc = new THREE.Mesh(
      new THREE.BoxGeometry(4.6, 4.6, 4.6),
      new THREE.MeshBasicMaterial({ color: 0xe6eeff, fog: false })
    );
    this.moonDisc.visible = false;
    this.scene.add(this.moonDisc);

    const starCount = 220;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1 * Math.PI * 2;
      const phi = Math.acos(0.12 + (((Math.sin(i * 78.233) * 43758.5453) % 1 + 1) % 1) * 0.88);
      const r = 115;
      starPositions[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
      starPositions[i * 3 + 1] = Math.cos(phi) * r;
      starPositions[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    this.starField = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({
        color: 0xf4f8ff,
        size: 1.4,
        sizeAttenuation: false,
        transparent: true,
        opacity: 0,
        fog: false,
        depthWrite: false,
      })
    );
    this.scene.add(this.starField);

    // Pooled torch lights (nearest 4 torches illuminate dusk)
    for (let i = 0; i < 4; i++) {
      const tl = new THREE.PointLight(0xff9c3b, 0, 11, 1.8);
      this.scene.add(tl);
      this.torchLights.push(tl);
    }

    // Textures & materials
    this.atlasTexture = createVoxelAtlasTexture(this.renderer);
    this.opaqueMaterial = new THREE.MeshStandardMaterial({
      map: this.atlasTexture,
      vertexColors: true,
      roughness: 0.88,
      metalness: 0.02,
    });
    this.transparentMaterial = new THREE.MeshStandardMaterial({
      map: this.atlasTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.8,
      roughness: 0.16,
      metalness: 0.06,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    // Block highlight wireframe
    const edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.006, 1.006, 1.006));
    this.highlightBox = new THREE.LineSegments(
      edges,
      new THREE.LineBasicMaterial({ color: 0x16191d, transparent: true, opacity: 0.72 })
    );
    this.highlightBox.visible = false;
    this.scene.add(this.highlightBox);

    // Block crack overlay
    this.crackTextures = createCrackTextures();
    this.crackMaterial = new THREE.MeshBasicMaterial({
      map: this.crackTextures[0],
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    this.crackBox = new THREE.Mesh(
      new THREE.BoxGeometry(1.008, 1.008, 1.008),
      this.crackMaterial
    );
    this.crackBox.visible = false;
    this.scene.add(this.crackBox);

    // Held view-model arm attached to camera
    this.handPivot.position.set(0.36, -0.32, -0.52);
    this.camera.add(this.handPivot);
    this.refreshHeldModel();

    // Composite overlook campfire landmark
    this.campfireRig = createOverlookCampfireGroup();
    this.scene.add(this.campfireRig.group);

    // Chunk-managed animal entity system (pigs & cows)
    this.entityManager = new EntityManager(this.scene);

    // Particle chip pool
    const chipGeo = new THREE.BoxGeometry(0.11, 0.11, 0.11);
    for (let i = 0; i < 36; i++) {
      const chipMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });
      const mesh = new THREE.Mesh(chipGeo, chipMat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.45,
        active: false,
      });
    }

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  public applySettings(next: PerformanceSettings): void {
    const prev = this.settings;
    const visualChanged =
      prev.renderDistance !== next.renderDistance ||
      prev.shadows !== next.shadows ||
      prev.resolutionScale !== next.resolutionScale;

    this.settings = { ...next };
    savePerformanceSettings(this.settings);

    if (!visualChanged && this.chunks.size > 0) {
      return;
    }

    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.renderer.setPixelRatio(this.resolvePixelRatio());
    this.renderer.setSize(w, h, false);

    const shadowsOn = !this.isSoftwareGl && this.settings.shadows;
    this.renderer.shadowMap.enabled = shadowsOn;
    this.renderer.shadowMap.needsUpdate = true;
    this.sunLight.castShadow = shadowsOn;
    this.entityManager.setShadowsEnabled(shadowsOn);

    for (const entry of this.chunks.values()) {
      if (entry.opaque) {
        entry.opaque.castShadow = shadowsOn;
        entry.opaque.receiveShadow = shadowsOn;
      }
    }

    const viewBlocks = this.settings.renderDistance * CHUNK_SIZE;
    this.camera.far = viewBlocks + 64;
    this.camera.updateProjectionMatrix();
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.near = Math.max(16, viewBlocks * 0.52);
      this.scene.fog.far = Math.max(28, viewBlocks * 0.96);
    }

    // Trigger chunk stream refresh around current position without rebuilding already-valid chunks
    this.lastStreamChunkX = Number.NaN;
    this.lastStreamChunkZ = Number.NaN;
    this.updateChunkStreaming(
      this.mode === 'title' ? 0 : Math.floor(this.playerPos.x / CHUNK_SIZE),
      this.mode === 'title' ? 0 : Math.floor(this.playerPos.z / CHUNK_SIZE),
      true
    );
  }

  private clearAllChunkMeshes(): void {
    for (const entry of this.chunks.values()) {
      if (entry.opaque) {
        this.scene.remove(entry.opaque);
        entry.opaque.geometry.dispose();
      }
      if (entry.transparent) {
        this.scene.remove(entry.transparent);
        entry.transparent.geometry.dispose();
      }
    }
    this.chunks.clear();
    this.entityManager?.clearAll();
    this.pendingStreamQueue = [];
    this.allTorchPositions = [];
    this.lastStreamChunkX = Number.NaN;
    this.lastStreamChunkZ = Number.NaN;
  }

  public createNewWorld(seed = 4219, name?: string, autoSave = false): void {
    this.clearAllChunkMeshes();

    this.worldId = `world_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    this.worldName = name ?? `World #${seed}`;
    this.lastSavedAt = null;
    this.world = new VoxelWorld(seed);
    this.activeChestCoords = null;
    this.activeChestSlots = null;
    this.statusToast = null;
    this.statusToastTimer = 0;

    this.playerPos.copy(this.world.spawnPoint);
    this.playerVel.set(0, 0, 0);
    this.yaw = -0.35;
    this.pitch = -0.12;
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');

    const ox = Math.floor(this.world.overlookPoint.x);
    const oz = Math.floor(this.world.overlookPoint.z);
    const oy = this.world.getSurfaceY(ox, oz);
    this.campfireRig.group.position.set(ox + 0.5, oy, oz + 0.5);

    this.inventory.reset();
    this.refreshHeldModel();

    this.dayElapsed = 24;
    this.endlessMode = false;
    this.goals = {
      logsGathered: 0,
      logsTarget: 6,
      stoneMined: 0,
      stoneTarget: 8,
      itemsCrafted: 0,
      craftTarget: 2,
      shelterPlaced: 0,
      shelterTarget: 16,
    };
    this.miningProgress = 0;
    this.miningKey = '';

    // Synchronously build initial inner ring around spawn so world renders immediately
    const pcx = Math.floor(this.playerPos.x / CHUNK_SIZE);
    const pcz = Math.floor(this.playerPos.z / CHUNK_SIZE);
    this.updateChunkStreaming(pcx, pcz, true);

    if (autoSave) {
      void this.saveCurrentWorld();
    }
    this.emitHud();
  }

  public loadSavedWorld(record: SavedWorldRecord): void {
    this.clearAllChunkMeshes();

    this.worldId = record.id;
    this.worldName = record.name;
    this.lastSavedAt = record.updatedAt;
    this.world = new VoxelWorld(
      record.seed,
      record.modifiedChunks,
      record.chestInventories
    );
    this.activeChestCoords = null;
    this.activeChestSlots = null;
    this.statusToast = null;
    this.statusToastTimer = 0;

    const safeX = Number.isFinite(record.playerPos?.[0]) ? record.playerPos[0] : this.world.spawnPoint.x;
    const safeY = Number.isFinite(record.playerPos?.[1]) ? record.playerPos[1] : this.world.spawnPoint.y;
    const safeZ = Number.isFinite(record.playerPos?.[2]) ? record.playerPos[2] : this.world.spawnPoint.z;
    this.playerPos.set(safeX, safeY, safeZ);
    this.playerVel.set(0, 0, 0);
    this.yaw = Number.isFinite(record.yaw) ? record.yaw : -0.35;
    this.pitch = THREE.MathUtils.clamp(
      Number.isFinite(record.pitch) ? record.pitch : -0.12,
      -Math.PI / 2 + 0.04,
      Math.PI / 2 - 0.04
    );
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');

    const ox = Math.floor(this.world.overlookPoint.x);
    const oz = Math.floor(this.world.overlookPoint.z);
    const oy = this.world.getSurfaceY(ox, oz);
    this.campfireRig.group.position.set(ox + 0.5, oy, oz + 0.5);

    const sanitizeSlot = (s: { itemId: keyof typeof ITEM_DEFS; count: number } | null) =>
      s && ITEM_DEFS[s.itemId] && s.count > 0 ? { itemId: s.itemId, count: s.count } : null;

    this.inventory.hotbar = Array.from({ length: 9 }, (_, i) =>
      sanitizeSlot(record.hotbar?.[i] ?? null)
    );
    this.inventory.bag = Array.from({ length: 27 }, (_, i) =>
      sanitizeSlot(record.bag?.[i] ?? null)
    );
    this.inventory.armor = Array.from({ length: 4 }, (_, i) =>
      sanitizeSlot(record.armor?.[i] ?? null)
    );
    this.inventory.craftGrid = Array(9).fill(null);
    this.inventory.cursor = null;
    this.inventory.selectedHotbarIndex = Math.max(
      0,
      Math.min(8, record.selectedHotbarIndex ?? 0)
    );
    this.refreshHeldModel();

    this.dayElapsed = Number.isFinite(record.dayElapsed)
      ? ((record.dayElapsed % DAY_DURATION_SECONDS) + DAY_DURATION_SECONDS) %
        DAY_DURATION_SECONDS
      : 24;
    this.endlessMode = Boolean(record.endlessMode);
    this.goals = { ...record.goals };
    this.miningProgress = 0;
    this.miningKey = '';

    const pcx = Math.floor(this.playerPos.x / CHUNK_SIZE);
    const pcz = Math.floor(this.playerPos.z / CHUNK_SIZE);
    this.updateChunkStreaming(pcx, pcz, true);
    this.emitHud();
  }

  public async saveCurrentWorld(finalizeInventory = true): Promise<void> {
    if (this.isSaving || !this.world) return;
    this.isSaving = true;
    try {
      if (finalizeInventory) {
        this.inventory.returnCraftingAndCursorToBag();
      }
      const inv = this.inventory.cloneState(this.usingCraftingTable);
      const now = Date.now();
      const record: SavedWorldRecord = {
        id: this.worldId,
        name: this.worldName,
        seed: this.world.seed,
        updatedAt: now,
        playerPos: [this.playerPos.x, this.playerPos.y, this.playerPos.z],
        yaw: this.yaw,
        pitch: this.pitch,
        dayElapsed: this.dayElapsed,
        endlessMode: this.endlessMode,
        goals: { ...this.goals },
        selectedHotbarIndex: inv.selectedHotbarIndex,
        hotbar: inv.hotbar,
        bag: inv.bag,
        armor: inv.armor,
        chestInventories: this.world.exportChestInventories(),
        modifiedChunks: this.world.getModifiedChunks(),
      };
      await saveWorldToDB(record);
      this.lastSavedAt = now;
      if (finalizeInventory) {
        this.emitHud();
      }
    } finally {
      this.isSaving = false;
    }
  }

  private buildChunkAt(cx: number, cz: number): void {
    const key = chunkKey(cx, cz);
    const existing = this.chunks.get(key);
    if (existing) {
      if (existing.opaque) {
        this.scene.remove(existing.opaque);
        existing.opaque.geometry.dispose();
      }
      if (existing.transparent) {
        this.scene.remove(existing.transparent);
        existing.transparent.geometry.dispose();
      }
    }

    const built = this.world.buildChunkGeometries(cx, cz);
    const shadowsOn = !this.isSoftwareGl && this.settings.shadows;
    let opMesh: THREE.Mesh | null = null;
    let trMesh: THREE.Mesh | null = null;

    if (built.opaque.getAttribute('position').count > 0) {
      opMesh = new THREE.Mesh(built.opaque, this.opaqueMaterial);
      opMesh.castShadow = shadowsOn;
      opMesh.receiveShadow = shadowsOn;
      this.scene.add(opMesh);
    } else {
      built.opaque.dispose();
    }

    if (built.transparent.getAttribute('position').count > 0) {
      trMesh = new THREE.Mesh(built.transparent, this.transparentMaterial);
      trMesh.renderOrder = 2;
      this.scene.add(trMesh);
    } else {
      built.transparent.dispose();
    }

    this.chunks.set(key, {
      cx,
      cz,
      opaque: opMesh,
      transparent: trMesh,
      torches: built.torches,
    });

    if (!existing) {
      this.entityManager.onChunkLoaded(this.world, cx, cz);
    }
  }

  private updateChunkStreaming(centerCx: number, centerCz: number, immediate = false): void {
    const rd = this.settings.renderDistance;

    if (centerCx !== this.lastStreamChunkX || centerCz !== this.lastStreamChunkZ) {
      this.lastStreamChunkX = centerCx;
      this.lastStreamChunkZ = centerCz;

      // 1. Unload distant chunks beyond rd + 1
      for (const [key, entry] of this.chunks.entries()) {
        const dist = Math.max(
          Math.abs(entry.cx - centerCx),
          Math.abs(entry.cz - centerCz)
        );
        if (dist > rd + 1) {
          if (entry.opaque) {
            this.scene.remove(entry.opaque);
            entry.opaque.geometry.dispose();
          }
          if (entry.transparent) {
            this.scene.remove(entry.transparent);
            entry.transparent.geometry.dispose();
          }
          this.chunks.delete(key);
          this.entityManager.onChunkUnloaded(entry.cx, entry.cz);
          this.world.unloadUnmodifiedChunk(entry.cx, entry.cz);
        }
      }
      this.world.pruneDistantUnmodifiedChunks(centerCx, centerCz, rd + 2);

      // 2. Queue missing chunks within renderDistance, sorted closest first (data generated lazily when built)
      const needed: Array<{ cx: number; cz: number; d2: number }> = [];
      for (let dz = -rd; dz <= rd; dz++) {
        for (let dx = -rd; dx <= rd; dx++) {
          if (dx * dx + dz * dz > rd * rd + 1) continue;
          const cx = centerCx + dx;
          const cz = centerCz + dz;
          const key = chunkKey(cx, cz);
          if (!this.chunks.has(key)) {
            needed.push({ cx, cz, d2: dx * dx + dz * dz });
          }
        }
      }
      needed.sort((a, b) => a.d2 - b.d2);
      this.pendingStreamQueue = needed.map((n) => [n.cx, n.cz]);
    }

    // 3. Immediately rebuild any player-edited dirty chunks
    const dirty = this.world.consumeDirtyChunks();
    let rebuiltAny = false;
    for (const [dcx, dcz] of dirty) {
      const dist = Math.max(Math.abs(dcx - centerCx), Math.abs(dcz - centerCz));
      if (dist <= rd + 1) {
        this.world.ensureChunk(dcx, dcz);
        this.buildChunkAt(dcx, dcz);
        rebuiltAny = true;
      }
    }

    // 4. Budgeted streaming builds (2 per frame when moving, all if immediate)
    const budget = immediate ? this.pendingStreamQueue.length : 2;
    let builtCount = 0;
    while (this.pendingStreamQueue.length > 0 && builtCount < budget) {
      const [cx, cz] = this.pendingStreamQueue.shift()!;
      const key = chunkKey(cx, cz);
      if (!this.chunks.has(key)) {
        this.world.ensureChunk(cx, cz);
        this.buildChunkAt(cx, cz);
        builtCount++;
        rebuiltAny = true;
      }
    }

    if (rebuiltAny) {
      const torches: Array<{ x: number; y: number; z: number }> = [];
      for (const entry of this.chunks.values()) {
        if (entry.torches.length > 0) torches.push(...entry.torches);
      }
      this.allTorchPositions = torches;
    }
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.boundResize);
    window.addEventListener('orientationchange', this.boundOrientationChange);
    window.visualViewport?.addEventListener('resize', this.boundResize);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    }
    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('blur', this.boundBlur);
    window.addEventListener('pagehide', this.boundPageHide);
    window.addEventListener('beforeunload', this.boundPageHide);
    const canvas = this.renderer.domElement;
    canvas.addEventListener('mousedown', this.boundMouseDown);
    window.addEventListener('mouseup', this.boundMouseUp);
    window.addEventListener('mousemove', this.boundMouseMove);
    canvas.addEventListener('wheel', this.boundWheel, { passive: true });
    canvas.addEventListener('contextmenu', this.boundContextMenu);
    canvas.addEventListener('webglcontextlost', this.boundContextLost);
    canvas.addEventListener('webglcontextrestored', this.boundContextRestored);
    document.addEventListener('pointerlockchange', this.boundPointerLockChange);
  }

  private computeFovForAspect(aspect: number): number {
    if (aspect < 1) {
      return THREE.MathUtils.clamp(70 / Math.max(0.68, aspect), 70, 92);
    }
    return 70;
  }

  public setRotatedLandscape(rotated: boolean): void {
    this.rotatedLandscape = rotated;
  }

  public forceResize(): void {
    this.handleResize();
  }

  private handleResize(): void {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    const aspect = w / h;
    this.camera.aspect = aspect;
    this.camera.fov = this.computeFovForAspect(aspect);
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(this.resolvePixelRatio());
    this.renderer.setSize(w, h, false);
  }

  private handleOrientationChange(): void {
    if (this.disposed) return;
    this.draggingLook = false;
    this.mouseLeftDown = false;
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.touchSprint = false;
    this.touchMineDown = false;
    this.touchJumpHeld = false;
    this.keys.clear();

    this.handleResize();
    clearTimeout(this.resizeSettleTimer1);
    clearTimeout(this.resizeSettleTimer2);
    this.resizeSettleTimer1 = window.setTimeout(() => this.handleResize(), 120);
    this.resizeSettleTimer2 = window.setTimeout(() => this.handleResize(), 320);
  }

  private handleBlur(): void {
    this.keys.clear();
    this.mouseLeftDown = false;
    this.draggingLook = false;
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.touchSprint = false;
    this.touchMineDown = false;
    this.touchJumpHeld = false;
  }

  private handlePointerLockChange(): void {
    const locked = document.pointerLockElement === this.renderer.domElement;
    if (!locked && this.mode === 'playing') {
      this.keys.clear();
      this.mouseLeftDown = false;
    }
  }

  public requestPointerLock(): void {
    try {
      const el = this.renderer.domElement;
      if (document.pointerLockElement !== el && el.requestPointerLock) {
        const res = el.requestPointerLock() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === 'function') {
          res.catch(() => {});
        }
      }
    } catch {
      // Fallback drag-look stays active
    }
  }

  public exitPointerLock(): void {
    try {
      if (document.pointerLockElement) {
        document.exitPointerLock();
      }
    } catch {
      // Ignore
    }
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (this.commandBarOpen) return;
    this.keys.add(e.code);

    if (e.code === 'Space' && this.mode === 'playing') {
      this.jumpBuffer = 0.12;
      e.preventDefault();
    }

    if (this.mode === 'playing') {
      if (e.code >= 'Digit1' && e.code <= 'Digit9') {
        const idx = parseInt(e.code.replace('Digit', ''), 10) - 1;
        this.selectHotbarSlot(idx);
      }
    }
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
  }

  public setCommandBarOpen(open: boolean): void {
    this.commandBarOpen = open;
    if (open) {
      this.keys.clear();
      this.mouseLeftDown = false;
      this.mouseRightJustPressed = false;
      this.draggingLook = false;
      this.touchMoveX = 0;
      this.touchMoveY = 0;
      this.touchSprint = false;
      this.touchMineDown = false;
      this.touchJumpHeld = false;
      this.exitPointerLock();
    }
  }

  public teleportToBiome(biome: BiomeType): { x: number; y: number; z: number } {
    const dest = this.world.findBiomeLocation(
      biome,
      this.playerPos.x,
      this.playerPos.z
    );
    this.playerPos.set(dest.x, dest.y, dest.z);
    this.playerVel.set(0, 0, 0);
    this.onGround = false;
    this.clearAllChunkMeshes();
    const pcx = Math.floor(dest.x / CHUNK_SIZE);
    const pcz = Math.floor(dest.z / CHUNK_SIZE);
    this.updateChunkStreaming(pcx, pcz, true);
    // Re-evaluate exact surface height once chunk terrain is guaranteed built
    const safeY = this.world.getSurfaceY(dest.x, dest.z) + 0.15;
    this.playerPos.y = safeY;
    soundEngine.playCraft('none');
    this.emitHud();
    return { x: Math.floor(dest.x), y: Math.floor(safeY), z: Math.floor(dest.z) };
  }

  private isTouchMouseBlocked(e: MouseEvent): boolean {
    if (this.commandBarOpen) return true;
    if (this.touchControlsActive) return true;
    if (performance.now() - this.lastTouchTime < 3000) return true;
    const cap = (e as MouseEvent & { sourceCapabilities?: { firesTouchEvents?: boolean } })
      .sourceCapabilities;
    return Boolean(cap?.firesTouchEvents);
  }

  private handleMouseDown(e: MouseEvent): void {
    if (this.mode !== 'playing') return;
    if (this.isTouchMouseBlocked(e)) return;

    const canvas = this.renderer.domElement;
    const isLocked = document.pointerLockElement === canvas;

    if (!isLocked) {
      const isFinePointer = window.matchMedia?.('(pointer: fine)').matches ?? true;
      if (isFinePointer && !this.isMobileDevice) {
        this.requestPointerLock();
      }
      if (e.button === 0) {
        this.draggingLook = true;
        this.lastDragX = e.clientX;
        this.lastDragY = e.clientY;
        this.mouseLeftDown = true;
      } else if (e.button === 2) {
        this.mouseRightJustPressed = true;
      }
      return;
    }

    if (e.button === 0) {
      this.mouseLeftDown = true;
    } else if (e.button === 2) {
      this.mouseRightJustPressed = true;
    }
  }

  private handleMouseUp(e: MouseEvent): void {
    if (e.button === 0) {
      this.mouseLeftDown = false;
      this.draggingLook = false;
      if (!this.touchMineDown) {
        this.miningProgress = 0;
        this.crackBox.visible = false;
      }
    }
  }

  private handleMouseMove(e: MouseEvent): void {
    if (this.mode !== 'playing') return;
    if (this.isTouchMouseBlocked(e)) return;

    const sens = this.settings.lookSensitivity;
    const canvas = this.renderer.domElement;
    const isLocked = document.pointerLockElement === canvas;

    if (isLocked) {
      if (Math.abs(e.movementX) > 150 || Math.abs(e.movementY) > 150) return;
      const mx = THREE.MathUtils.clamp(e.movementX, -65, 65);
      const my = THREE.MathUtils.clamp(e.movementY, -65, 65);
      this.yaw -= mx * 0.0022 * sens;
      this.pitch -= my * 0.0022 * sens;
      this.pitch = Math.max(-Math.PI / 2 + 0.04, Math.min(Math.PI / 2 - 0.04, this.pitch));
    } else if (this.draggingLook) {
      const rawDx = e.clientX - this.lastDragX;
      const rawDy = e.clientY - this.lastDragY;
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
      const dx = THREE.MathUtils.clamp(this.rotatedLandscape ? rawDy : rawDx, -65, 65);
      const dy = THREE.MathUtils.clamp(this.rotatedLandscape ? -rawDx : rawDy, -65, 65);
      this.yaw -= dx * 0.004 * sens;
      this.pitch -= dy * 0.004 * sens;
      this.pitch = Math.max(-Math.PI / 2 + 0.04, Math.min(Math.PI / 2 - 0.04, this.pitch));
    }
  }

  // Mobile Touch Controls API
  public setTouchControlsActive(active: boolean): void {
    this.touchControlsActive = active;
    if (active) {
      this.draggingLook = false;
      this.mouseLeftDown = false;
      this.exitPointerLock();
    }
  }

  public notifyTouchActivity(): void {
    this.lastTouchTime = performance.now();
  }

  public setTouchMove(x: number, y: number, sprint: boolean): void {
    this.notifyTouchActivity();
    this.touchMoveX = THREE.MathUtils.clamp(x, -1, 1);
    this.touchMoveY = THREE.MathUtils.clamp(y, -1, 1);
    this.touchSprint = sprint;
  }

  public addLookDelta(dx: number, dy: number): void {
    if (this.mode !== 'playing') return;
    this.notifyTouchActivity();
    const sens = this.settings.lookSensitivity;
    const cx = THREE.MathUtils.clamp(dx, -65, 65);
    const cy = THREE.MathUtils.clamp(dy, -65, 65);
    this.yaw -= cx * 0.0052 * sens;
    this.pitch -= cy * 0.0046 * sens;
    this.pitch = Math.max(-Math.PI / 2 + 0.04, Math.min(Math.PI / 2 - 0.04, this.pitch));
  }

  public setTouchMine(active: boolean): void {
    this.notifyTouchActivity();
    this.touchMineDown = active;
    if (!active && !this.mouseLeftDown) {
      this.miningProgress = 0;
      this.crackBox.visible = false;
    }
  }

  public triggerTouchPlace(): void {
    if (this.mode !== 'playing') return;
    this.notifyTouchActivity();
    this.mouseRightJustPressed = true;
  }

  public setTouchJump(active: boolean): void {
    this.notifyTouchActivity();
    if (active && !this.touchJumpHeld && this.mode === 'playing') {
      this.jumpBuffer = 0.14;
    }
    this.touchJumpHeld = active;
  }

  private handleWheel(e: WheelEvent): void {
    if (this.mode !== 'playing') return;
    const dir = e.deltaY > 0 ? 1 : -1;
    const next = (this.inventory.selectedHotbarIndex + dir + 9) % 9;
    this.selectHotbarSlot(next);
  }

  // Public state transitions called from React Game Shell
  public startGame(): void {
    this.usingCraftingTable = false;
    this.mode = 'playing';
    this.camera.up.set(0, 1, 0);
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    const isFinePointer = window.matchMedia?.('(pointer: fine)').matches ?? true;
    if (
      isFinePointer &&
      !this.touchControlsActive &&
      !this.isMobileDevice &&
      performance.now() - this.lastTouchTime > 1500
    ) {
      this.requestPointerLock();
    }
    void this.saveCurrentWorld();
    this.emitHud();
  }

  public restartWorld(newSeed?: number): void {
    const seed = newSeed ?? Math.floor(1000 + Math.random() * 8999);
    this.usingCraftingTable = false;
    this.createNewWorld(seed, `World #${seed}`, true);
    this.mode = 'playing';
    this.camera.up.set(0, 1, 0);
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    const isFinePointer = window.matchMedia?.('(pointer: fine)').matches ?? true;
    if (
      isFinePointer &&
      !this.touchControlsActive &&
      !this.isMobileDevice &&
      performance.now() - this.lastTouchTime > 1500
    ) {
      this.requestPointerLock();
    }
    this.emitHud();
  }

  private showToast(msg: string, duration = 2.6): void {
    this.statusToast = msg;
    this.statusToastTimer = duration;
    this.emitHud();
  }

  public openCraftingTable(): void {
    if (this.mode !== 'playing') return;
    soundEngine.playPlace(BlockId.CRAFTING_TABLE);
    this.setMode('inventory', true);
  }

  public openChestAt(x: number, y: number, z: number): void {
    if (this.mode !== 'playing') return;
    this.activeChestCoords = { x, y, z };
    this.activeChestSlots = this.world.getOrCreateChestInventory(x, y, z);
    soundEngine.playChest(true);
    this.setMode('chest');
  }

  private sleepInBed(): void {
    const dayProgress =
      (this.dayElapsed % DAY_DURATION_SECONDS) / DAY_DURATION_SECONDS;
    if (dayProgress >= 0.52 && dayProgress <= 0.94) {
      this.dayElapsed = DAY_DURATION_SECONDS * 0.06;
      soundEngine.playSleep();
      this.showToast('Slept until Dawn — Good Morning!', 3.2);
      void this.saveCurrentWorld(false);
    } else {
      soundEngine.playPlace(BlockId.BED);
      this.showToast('You can only sleep at sunset or night', 2.4);
    }
  }

  public setMode(next: GameModeState, craftingTable = false): void {
    const prev = this.mode;
    if (prev === 'inventory' && next !== 'inventory') {
      this.inventory.returnCraftingAndCursorToBag();
      this.usingCraftingTable = false;
    } else if (next === 'inventory') {
      this.usingCraftingTable = craftingTable;
    } else {
      this.usingCraftingTable = false;
    }

    if (prev === 'chest' && next !== 'chest') {
      this.inventory.returnCraftingAndCursorToBag();
      soundEngine.playChest(false);
      this.activeChestCoords = null;
      this.activeChestSlots = null;
    }

    this.mode = next;
    this.keys.clear();
    this.mouseLeftDown = false;
    this.mouseRightJustPressed = false;
    this.draggingLook = false;
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.touchSprint = false;
    this.touchMineDown = false;
    this.touchJumpHeld = false;

    if (next === 'playing') {
      this.camera.up.set(0, 1, 0);
      this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
      const isFinePointer = window.matchMedia?.('(pointer: fine)').matches ?? true;
      if (
        isFinePointer &&
        !this.touchControlsActive &&
        !this.isMobileDevice &&
        performance.now() - this.lastTouchTime > 1500
      ) {
        this.requestPointerLock();
      }
    } else {
      this.exitPointerLock();
      if (prev === 'playing' || prev === 'inventory' || prev === 'chest') {
        void this.saveCurrentWorld();
      }
    }
    this.refreshHeldModel();
    this.emitHud();
  }

  public continueEndless(): void {
    this.endlessMode = true;
    this.setMode('playing');
    void this.saveCurrentWorld();
  }

  public toggleMute(): void {
    soundEngine.toggleMute();
    this.emitHud();
  }

  public selectHotbarSlot(index: number): void {
    this.inventory.selectedHotbarIndex = Math.max(0, Math.min(8, index));
    this.refreshHeldModel();
    this.emitHud();
  }

  public handleInventorySlotClick(
    zone: 'hotbar' | 'bag' | 'craft' | 'armor' | 'chest',
    index: number,
    rightClick: boolean
  ): void {
    this.inventory.clickSlot(
      zone,
      index,
      rightClick,
      this.activeChestSlots ?? undefined
    );
    this.refreshHeldModel();
    this.emitHud();
  }

  public handleTakeAllChest(): void {
    if (!this.activeChestSlots) return;
    const moved = this.inventory.transferAllFromChest(this.activeChestSlots);
    if (moved > 0) {
      soundEngine.playChest(false);
      this.refreshHeldModel();
      this.emitHud();
    }
  }

  public handleTakeCraftOutput(): void {
    const recipe = this.inventory.takeCraftOutput(this.usingCraftingTable);
    if (recipe) {
      soundEngine.playCraft(ITEM_DEFS[recipe.output.itemId].toolKind ?? 'none');
      this.registerCraftProgress();
      this.refreshHeldModel();
      this.emitHud();
    }
  }

  public handleQuickCraft(
    recipeIndex: number,
    recipeList: typeof import('./types').CRAFTING_RECIPES
  ): void {
    const recipe = recipeList[recipeIndex];
    if (!recipe) return;
    if (this.inventory.quickCraft(recipe, this.usingCraftingTable)) {
      soundEngine.playCraft(ITEM_DEFS[recipe.output.itemId].toolKind ?? 'none');
      this.registerCraftProgress();
      this.refreshHeldModel();
      this.emitHud();
    }
  }

  private registerCraftProgress(): void {
    this.goals.itemsCrafted += 1;
    this.checkChallengeCompletion();
  }

  private disposeObject3D(obj: THREE.Object3D): void {
    obj.traverse((child) => {
      const renderable = child as THREE.Mesh | THREE.Line;
      if ((renderable as THREE.Mesh).isMesh || (renderable as THREE.Line).isLine) {
        renderable.geometry?.dispose();
        const mat = renderable.material;
        if (Array.isArray(mat)) {
          mat.forEach((m) => m.dispose());
        } else {
          mat?.dispose();
        }
      }
    });
  }

  private refreshHeldModel(): void {
    const held = this.inventory.getHeldItem();
    const key = held ? held.itemId : 'empty';
    if (key === this.heldKey && this.heldMesh) return;
    this.heldKey = key;
    if (this.heldMesh) {
      this.handPivot.remove(this.heldMesh);
      this.disposeObject3D(this.heldMesh);
      this.heldMesh = null;
    }
    this.heldMesh = buildHeldItemMesh(held, this.atlasTexture);
    this.handPivot.add(this.heldMesh);
  }

  private spawnBlockParticles(
    bx: number,
    by: number,
    bz: number,
    blockId: BlockId,
    count = 8
  ): void {
    const hex = BLOCK_DEFS[blockId]?.particleColor ?? '#ffffff';
    let spawned = 0;
    for (const p of this.particles) {
      if (p.active) continue;
      p.active = true;
      p.life = 0;
      p.maxLife = 0.35 + Math.random() * 0.25;
      p.mesh.visible = true;
      p.mesh.position.set(
        bx + 0.2 + Math.random() * 0.6,
        by + 0.2 + Math.random() * 0.6,
        bz + 0.2 + Math.random() * 0.6
      );
      const scale = 0.6 + Math.random() * 0.6;
      p.mesh.scale.setScalar(scale);
      (p.mesh.material as THREE.MeshStandardMaterial).color.set(hex);
      p.vel.set(
        (Math.random() - 0.5) * 4.5,
        2.2 + Math.random() * 3.2,
        (Math.random() - 0.5) * 4.5
      );
      spawned++;
      if (spawned >= count) break;
    }
  }

  private updateParticles(dt: number): void {
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      p.vel.y -= 14 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += 6 * dt;
      p.mesh.rotation.y += 5 * dt;
      const shrink = 1 - p.life / p.maxLife;
      p.mesh.scale.setScalar(Math.max(0.05, shrink));
    }
  }

  private startLoop(): void {
    this.lastTime = performance.now();
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);

      if (!this.contextLost) {
        try {
          this.update(dt, now * 0.001);
          this.renderer.render(this.scene, this.camera);
        } catch (err) {
          console.error('Frame tick error recovered:', err);
        }
      }

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.afterDraw(tick);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private afterDraw(cb: () => void): void {
    try {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync !== 'function') {
        this.frameId = requestAnimationFrame(cb);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const startMs = performance.now();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED && performance.now() - startMs < 150) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 65);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } catch {
      this.frameId = requestAnimationFrame(cb);
    }
  }

  private update(dt: number, elapsedSec: number): void {
    const flicker =
      0.85 + Math.sin(elapsedSec * 11) * 0.12 + Math.cos(elapsedSec * 17) * 0.08;
    this.campfireRig.flameMesh.scale.set(1, flicker, 1);
    this.campfireRig.fireLight.intensity = 2.1 * flicker;

    this.updateParticles(dt);

    if (this.mode === 'title') {
      const orbitAngle = elapsedSec * 0.11;
      const ox = this.world.spawnPoint.x;
      const oz = this.world.spawnPoint.z;
      const cx = ox + Math.cos(orbitAngle) * 20;
      const cz = oz + Math.sin(orbitAngle) * 20;
      const cy = this.world.spawnPoint.y + 8 + Math.sin(elapsedSec * 0.25) * 1.4;
      this.camera.up.set(0, 1, 0);
      this.camera.position.set(cx, cy, cz);
      this.camera.lookAt(ox, this.world.spawnPoint.y - 1.5, oz);
      this.handPivot.visible = false;
      this.highlightBox.visible = false;
      this.crackBox.visible = false;
      this.updateDaySky(0.18);
      this.updateChunkStreaming(Math.floor(ox / CHUNK_SIZE), Math.floor(oz / CHUNK_SIZE));
      return;
    }

    if (this.statusToastTimer > 0) {
      this.statusToastTimer -= dt;
      if (this.statusToastTimer <= 0) {
        this.statusToast = null;
        this.emitHud();
      }
    }

    this.handPivot.visible = true;

    if (
      this.mode === 'playing' ||
      this.mode === 'inventory' ||
      this.mode === 'chest'
    ) {
      // Continuous day-night cycle loop (Morning -> Day -> Sunset -> Night -> Dawn)
      this.dayElapsed = (this.dayElapsed + dt) % DAY_DURATION_SECONDS;

      this.autoSaveTimer += dt;
      if (this.autoSaveTimer >= 25) {
        this.autoSaveTimer = 0;
        void this.saveCurrentWorld(false);
      }
    }

    const dayProgress =
      (this.dayElapsed % DAY_DURATION_SECONDS) / DAY_DURATION_SECONDS;
    this.updateDaySky(dayProgress);

    const pcx = Math.floor(this.playerPos.x / CHUNK_SIZE);
    const pcz = Math.floor(this.playerPos.z / CHUNK_SIZE);

    if (this.mode === 'playing') {
      this.updatePlayerPhysics(dt);
      this.updateCameraTransform(dt);
      this.updateInteraction(dt);
      this.entityManager.update(dt, this.world, this.playerPos);
      this.updateChunkStreaming(pcx, pcz);
      this.updateNearestTorchLights();
    } else {
      this.updateCameraTransform(dt);
    }

    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.12) {
      this.hudSyncTimer = 0;
      this.emitHud();
    }
  }

  private getTimePhaseLabel(progress: number): TimePhaseLabel {
    if (progress < 0.16) return 'Morning';
    if (progress < 0.52) return 'Day';
    if (progress < 0.64) return 'Sunset';
    if (progress < 0.92) return 'Night';
    return 'Dawn';
  }

  private updateDaySky(progress: number): void {
    const sunAngle = progress * Math.PI * 2;
    const sunDirX = Math.cos(sunAngle) * 72;
    const sunDirY = Math.sin(sunAngle) * 72;
    const sunDirZ = 22;

    const moonAngle = sunAngle + Math.PI;
    const moonDirX = Math.cos(moonAngle) * 72;
    const moonDirY = Math.sin(moonAngle) * 72;
    const moonDirZ = -20;

    const sunUp = sunDirY > 2;
    this.sunDisc.visible = sunDirY > -14;
    this.moonDisc.visible = moonDirY > -14;

    this.sunDisc.position.set(
      this.camera.position.x + sunDirX * 1.4,
      this.camera.position.y + sunDirY * 1.2,
      this.camera.position.z + sunDirZ * 1.4
    );
    this.moonDisc.position.set(
      this.camera.position.x + moonDirX * 1.4,
      this.camera.position.y + moonDirY * 1.2,
      this.camera.position.z + moonDirZ * 1.4
    );
    this.starField.position.copy(this.camera.position);

    if (sunUp) {
      this.sunLight.position.set(
        this.playerPos.x + sunDirX * 0.65,
        Math.max(8, sunDirY),
        this.playerPos.z + sunDirZ * 0.65
      );
    } else {
      this.sunLight.position.set(
        this.playerPos.x + moonDirX * 0.65,
        Math.max(12, moonDirY),
        this.playerPos.z + moonDirZ * 0.65
      );
    }
    this.sunLight.target.position.set(this.playerPos.x, 12, this.playerPos.z);

    let nightStarOpacity = 0;
    if (progress < 0.16) {
      // Morning rise
      const t = progress / 0.16;
      _cFogTarget.copy(_cSkySunset).lerp(_cSkyMorning, t);
      this.sunLight.color.copy(_cSunSunset).lerp(_cSunWarm, t);
      this.sunLight.intensity = 1.15 + t * 0.7;
      this.hemiLight.color.copy(_cSunSunset).lerp(_cHemiSkyDay, t);
      this.hemiLight.groundColor.copy(_cHemiGndDusk).lerp(_cHemiGndDay, t);
      this.hemiLight.intensity = 0.55 + t * 0.18;
    } else if (progress < 0.48) {
      // Bright Day
      const t = (progress - 0.16) / 0.32;
      _cFogTarget.copy(_cSkyMorning).lerp(_cSkyNoon, t);
      this.sunLight.color.copy(_cSunWarm);
      this.sunLight.intensity = 1.85;
      this.hemiLight.color.copy(_cHemiSkyDay);
      this.hemiLight.groundColor.copy(_cHemiGndDay);
      this.hemiLight.intensity = 0.74;
    } else if (progress < 0.62) {
      // Sunset into twilight
      const t = (progress - 0.48) / 0.14;
      _cFogTarget.copy(_cSkyNoon).lerp(_cSkySunset, Math.min(1, t * 1.4));
      if (t > 0.65) {
        _cFogTarget.lerp(_cSkyDusk, (t - 0.65) / 0.35);
      }
      this.sunLight.color.copy(_cSunWarm).lerp(_cSunSunset, t);
      this.sunLight.intensity = 1.85 - t * 1.05;
      this.hemiLight.color.copy(_cHemiSkyDay).lerp(_cHemiSkyDusk, t * 0.75);
      this.hemiLight.groundColor.copy(_cHemiGndDay).lerp(_cHemiGndDusk, t);
      this.hemiLight.intensity = 0.7 - t * 0.32;
      nightStarOpacity = Math.max(0, (t - 0.55) / 0.45) * 0.55;
    } else if (progress < 0.90) {
      // Full Night (moonlit so terrain & mobs remain readable)
      const nightMid =
        progress < 0.70
          ? (progress - 0.62) / 0.08
          : progress > 0.84
            ? 1 - (progress - 0.84) / 0.06
            : 1;
      _cFogTarget.copy(_cSkyDusk).lerp(_cSkyNight, nightMid);
      this.sunLight.color.copy(_cSunNight);
      this.sunLight.intensity = 0.42;
      this.hemiLight.color.copy(_cHemiSkyDusk).lerp(_cHemiSkyNight, nightMid);
      this.hemiLight.groundColor.copy(_cHemiGndNight);
      this.hemiLight.intensity = 0.34;
      nightStarOpacity = 0.55 + nightMid * 0.4;
    } else {
      // Dawn
      const t = (progress - 0.90) / 0.10;
      _cFogTarget.copy(_cSkyDusk).lerp(_cSkySunset, t);
      this.sunLight.color.copy(_cSunDusk).lerp(_cSunSunset, t);
      this.sunLight.intensity = 0.45 + t * 0.7;
      this.hemiLight.color.copy(_cHemiSkyDusk).lerp(_cSunSunset, t * 0.5);
      this.hemiLight.groundColor.copy(_cHemiGndNight).lerp(_cHemiGndDusk, t);
      this.hemiLight.intensity = 0.34 + t * 0.2;
      nightStarOpacity = Math.max(0, (1 - t) * 0.55);
    }

    (this.starField.material as THREE.PointsMaterial).opacity = nightStarOpacity;
    this.starField.visible = nightStarOpacity > 0.02;

    (this.scene.background as THREE.Color).copy(_cFogTarget);
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.color.copy(_cFogTarget);
    }
  }

  private updateNearestTorchLights(): void {
    const px = this.playerPos.x;
    const py = this.playerPos.y;
    const pz = this.playerPos.z;
    const sorted = this.allTorchPositions
      .map((t) => ({
        ...t,
        d2:
          (t.x - px) * (t.x - px) +
          (t.y - py) * (t.y - py) +
          (t.z - pz) * (t.z - pz),
      }))
      .sort((a, b) => a.d2 - b.d2);

    for (let i = 0; i < this.torchLights.length; i++) {
      const tl = this.torchLights[i];
      if (i < sorted.length && sorted[i].d2 < 900) {
        tl.position.set(sorted[i].x + 0.5, sorted[i].y + 0.72, sorted[i].z + 0.5);
        tl.intensity = 2.4;
      } else {
        tl.intensity = 0;
      }
    }
  }

  private isBlockSolidAt(x: number, y: number, z: number): boolean {
    const b = this.world.getBlock(x, y, z);
    return Boolean(BLOCK_DEFS[b]?.solid);
  }

  private collidesAt(px: number, py: number, pz: number): boolean {
    const hw = 0.29;
    const h = 1.76;
    const minX = Math.floor(px - hw);
    const maxX = Math.floor(px + hw);
    const minY = Math.floor(py);
    const maxY = Math.floor(py + h);
    const minZ = Math.floor(pz - hw);
    const maxZ = Math.floor(pz + hw);

    for (let y = minY; y <= maxY; y++) {
      for (let z = minZ; z <= maxZ; z++) {
        for (let x = minX; x <= maxX; x++) {
          if (this.isBlockSolidAt(x, y, z)) return true;
        }
      }
    }
    return false;
  }

  private updatePlayerPhysics(dt: number): void {
    const keyForward =
      (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
      (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);
    const keyStrafe =
      (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
      (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);

    const forwardInput = THREE.MathUtils.clamp(keyForward + this.touchMoveY, -1, 1);
    const strafeInput = THREE.MathUtils.clamp(keyStrafe + this.touchMoveX, -1, 1);
    const sprinting =
      this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchSprint;

    const feetBlock = this.world.getBlock(
      Math.floor(this.playerPos.x),
      Math.floor(this.playerPos.y + 0.3),
      Math.floor(this.playerPos.z)
    );
    const inWater = feetBlock === BlockId.WATER;

    _vForward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)).normalize();
    _vRight.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw)).normalize();

    _vMove.set(0, 0, 0);
    _vMove.addScaledVector(_vForward, forwardInput);
    _vMove.addScaledVector(_vRight, strafeInput);
    if (_vMove.lengthSq() > 1) _vMove.normalize();

    const targetSpeed = inWater ? 3.2 : sprinting ? 6.9 : 4.8;
    const accel = this.onGround ? 18 : 8;
    const targetVx = _vMove.x * targetSpeed;
    const targetVz = _vMove.z * targetSpeed;

    this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, targetVx, accel, dt);
    this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, targetVz, accel, dt);

    if (this.onGround) {
      this.coyoteTimer = 0.11;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }
    if (this.jumpBuffer > 0) this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);

    if (inWater) {
      this.playerVel.y -= 7.5 * dt;
      this.playerVel.y *= Math.exp(-3.5 * dt);
      if (this.keys.has('Space') || this.touchJumpHeld) {
        this.playerVel.y = Math.min(4.6, this.playerVel.y + 18 * dt);
      }
    } else {
      this.playerVel.y -= 24 * dt;
      if (this.jumpBuffer > 0 && this.coyoteTimer > 0) {
        this.playerVel.y = 8.4;
        this.onGround = false;
        this.coyoteTimer = 0;
        this.jumpBuffer = 0;
      }
    }

    // Unlimited world movement on X & Z (+ optional Auto Jump onto 1-block ledges)
    let autoJumpedThisFrame = false;
    const tryAutoJump = (targetX: number, targetZ: number): boolean => {
      if (
        !this.settings.autoJump ||
        !this.onGround ||
        inWater ||
        autoJumpedThisFrame ||
        Math.hypot(forwardInput, strafeInput) <= 0.25
      ) {
        return false;
      }
      const stepY = this.playerPos.y + 1.05;
      if (
        !this.collidesAt(this.playerPos.x, stepY, this.playerPos.z) &&
        !this.collidesAt(targetX, stepY, targetZ)
      ) {
        this.playerVel.y = 8.4;
        this.onGround = false;
        this.coyoteTimer = 0;
        autoJumpedThisFrame = true;
        return true;
      }
      return false;
    };

    const nextX = this.playerPos.x + this.playerVel.x * dt;
    if (!this.collidesAt(nextX, this.playerPos.y, this.playerPos.z)) {
      this.playerPos.x = nextX;
    } else {
      tryAutoJump(nextX, this.playerPos.z);
      this.playerVel.x = 0;
    }

    const nextZ = this.playerPos.z + this.playerVel.z * dt;
    if (!this.collidesAt(this.playerPos.x, this.playerPos.y, nextZ)) {
      this.playerPos.z = nextZ;
    } else {
      tryAutoJump(this.playerPos.x, nextZ);
      this.playerVel.z = 0;
    }

    // Move Y
    const prevYVel = this.playerVel.y;
    const nextY = this.playerPos.y + this.playerVel.y * dt;
    if (!this.collidesAt(this.playerPos.x, nextY, this.playerPos.z)) {
      this.playerPos.y = nextY;
      this.onGround = false;
    } else {
      if (this.playerVel.y < 0) {
        if (!this.onGround && prevYVel < -11) {
          this.shakeTimer = 0.14;
          this.shakeStrength = 0.04;
        }
        this.onGround = true;
      }
      this.playerVel.y = 0;
    }

    // Safety floor recovery
    if (this.playerPos.y < 1) {
      this.playerPos.y = this.world.getSurfaceY(this.playerPos.x, this.playerPos.z) + 0.5;
      this.playerVel.y = 0;
    }

    const horizSpeed = Math.hypot(this.playerVel.x, this.playerVel.z);
    if ((this.onGround || inWater) && horizSpeed > 0.6) {
      this.bobPhase += dt * horizSpeed * 2.1;
      this.stepDist += horizSpeed * dt;
      if (this.stepDist >= 2.15) {
        this.stepDist = 0;
        const groundB = this.world.getBlock(
          Math.floor(this.playerPos.x),
          Math.floor(this.playerPos.y - 0.15),
          Math.floor(this.playerPos.z)
        );
        soundEngine.playStep(groundB, inWater);
      }
    } else {
      this.bobPhase = 0;
    }
  }

  private updateCameraTransform(dt: number): void {
    const bobY = this.onGround ? Math.sin(this.bobPhase) * 0.032 : 0;
    const bobX = this.onGround ? Math.cos(this.bobPhase * 0.5) * 0.02 : 0;

    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      shakeX = (Math.random() - 0.5) * this.shakeStrength;
      shakeY = (Math.random() - 0.5) * this.shakeStrength;
    }

    this.camera.position.set(
      this.playerPos.x + shakeX,
      this.playerPos.y + 1.56 + bobY + shakeY,
      this.playerPos.z
    );
    // Explicitly lock Z roll to 0 in YXZ order so title lookAt() tilt never leaks into play
    this.camera.up.set(0, 1, 0);
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');

    if (this.swingTimer > 0) {
      this.swingTimer = Math.max(0, this.swingTimer - dt * 5.2);
    }
    const swingAngle = Math.sin(this.swingTimer * Math.PI) * 0.72;
    this.handPivot.position.set(
      0.36 + bobX * 0.55,
      -0.31 + Math.abs(bobY) * 0.45 - swingAngle * 0.08,
      -0.52 - swingAngle * 0.12
    );
    this.handPivot.rotation.set(-swingAngle * 0.9, swingAngle * 0.25, swingAngle * 0.3);
  }

  private updateInteraction(dt: number): void {
    this.camera.getWorldDirection(_vRayDir);
    const hit = this.world.raycastVoxel(this.camera.position, _vRayDir, 5.5);
    this.currentHit = hit;

    if (this.hitSoundCooldown > 0) {
      this.hitSoundCooldown = Math.max(0, this.hitSoundCooldown - dt);
    }

    if (this.mouseLeftDown || this.touchMineDown) {
      if (this.hitSoundCooldown <= 0) {
        const poke = this.entityManager.pokeMobAtRay(this.camera.position, _vRayDir);
        if (poke.hit) {
          this.swingTimer = 0.85;
          this.hitSoundCooldown = 0.35;
          if (poke.woolDropped > 0) {
            this.inventory.addItem('white_wool', poke.woolDropped);
            this.refreshHeldModel();
            this.showToast(`Collected +${poke.woolDropped} White Wool`, 2.0);
          }
          return;
        }
      }
    }

    if (!hit) {
      this.highlightBox.visible = false;
      this.crackBox.visible = false;
      this.miningProgress = 0;
      this.miningKey = '';
      this.mouseRightJustPressed = false;
      return;
    }

    this.highlightBox.visible = true;
    this.highlightBox.position.set(hit.bx + 0.5, hit.by + 0.5, hit.bz + 0.5);

    const targetKey = `${hit.bx},${hit.by},${hit.bz}`;
    if (targetKey !== this.miningKey) {
      this.miningKey = targetKey;
      this.miningProgress = 0;
    }

    if (this.mouseLeftDown || this.touchMineDown) {
      const def = BLOCK_DEFS[hit.blockId];
      if (!def) return;
      const held = this.inventory.getHeldItem();
      let speedMult = 1;
      if (held) {
        const itemDef = ITEM_DEFS[held.itemId];
        const toolKind: ToolKind = itemDef?.toolKind ?? 'none';
        if (toolKind !== 'none' && toolKind === def.preferredTool) {
          speedMult = itemDef?.speedMultiplier ?? 1;
        }
      }

      if (this.swingTimer <= 0.05) this.swingTimer = 0.85;

      if (this.hitSoundCooldown <= 0) {
        soundEngine.playHit(hit.blockId);
        this.spawnBlockParticles(hit.bx, hit.by, hit.bz, hit.blockId, 3);
        this.hitSoundCooldown = 0.22;
      }

      const breakDuration = Math.max(0.12, def.hardness / speedMult);
      this.miningProgress += dt / breakDuration;

      const stage = Math.min(5, Math.floor(this.miningProgress * 6));
      this.crackMaterial.map = this.crackTextures[stage];
      this.crackBox.position.set(hit.bx + 0.5, hit.by + 0.5, hit.bz + 0.5);
      this.crackBox.visible = true;

      if (this.miningProgress >= 1) {
        this.breakBlockAt(hit);
        this.miningProgress = 0;
        this.crackBox.visible = false;
      }
    } else {
      this.crackBox.visible = false;
      this.miningProgress = Math.max(0, this.miningProgress - dt * 2.5);
    }

    if (this.mouseRightJustPressed) {
      this.mouseRightJustPressed = false;
      if (hit.blockId === BlockId.CRAFTING_TABLE) {
        this.openCraftingTable();
      } else if (hit.blockId === BlockId.CHEST) {
        this.openChestAt(hit.bx, hit.by, hit.bz);
      } else if (hit.blockId === BlockId.BED) {
        this.sleepInBed();
      } else {
        this.tryPlaceBlockAt(hit);
      }
    }
  }

  private breakBlockAt(hit: VoxelHit): void {
    const brokenId = hit.blockId;
    if (hit.by <= 0) return;

    if (brokenId === BlockId.CHEST) {
      const contents = this.world.removeChestInventory(hit.bx, hit.by, hit.bz);
      for (const slot of contents) {
        if (slot) this.inventory.addItem(slot.itemId, slot.count);
      }
    }

    this.world.setBlock(hit.bx, hit.by, hit.bz, BlockId.AIR, true);
    soundEngine.playBreak(brokenId);
    this.spawnBlockParticles(hit.bx, hit.by, hit.bz, brokenId, 11);
    this.shakeTimer = 0.08;
    this.shakeStrength = 0.018;

    const def = BLOCK_DEFS[brokenId];
    if (def?.dropItem) {
      this.inventory.addItem(def.dropItem, def.dropCount);
      this.refreshHeldModel();
    }

    if (
      brokenId === BlockId.OAK_LOG ||
      brokenId === BlockId.BIRCH_LOG ||
      brokenId === BlockId.CHERRY_LOG
    ) {
      this.goals.logsGathered += 1;
    } else if (
      brokenId === BlockId.STONE ||
      brokenId === BlockId.COBBLESTONE ||
      brokenId === BlockId.COAL_ORE ||
      brokenId === BlockId.IRON_ORE ||
      brokenId === BlockId.DIAMOND_ORE
    ) {
      this.goals.stoneMined += 1;
    }
    this.checkChallengeCompletion();
    this.emitHud();
  }

  private tryPlaceBlockAt(hit: VoxelHit): void {
    const held = this.inventory.getHeldItem();
    if (!held) return;
    const itemDef = ITEM_DEFS[held.itemId];
    if (!itemDef || itemDef.placeBlock === undefined) return;

    const px = hit.bx + hit.nx;
    const py = hit.by + hit.ny;
    const pz = hit.bz + hit.nz;
    if (py < 0 || py >= 48) return;

    const targetExisting = this.world.getBlock(px, py, pz);
    if (targetExisting !== BlockId.AIR && targetExisting !== BlockId.WATER) return;

    const placeId = itemDef.placeBlock;
    if (BLOCK_DEFS[placeId]?.solid) {
      const hw = 0.29;
      const overlapsPlayer =
        this.playerPos.x + hw > px &&
        this.playerPos.x - hw < px + 1 &&
        this.playerPos.z + hw > pz &&
        this.playerPos.z - hw < pz + 1 &&
        this.playerPos.y + 1.76 > py &&
        this.playerPos.y < py + 1;
      if (overlapsPlayer) return;
    }

    if (placeId === BlockId.CHEST) {
      this.world.initEmptyChest(px, py, pz);
    }

    this.world.setBlock(px, py, pz, placeId, true);
    this.inventory.consumeHeldItem(1);
    this.swingTimer = 0.9;
    soundEngine.playPlace(placeId);
    this.refreshHeldModel();

    if (SHELTER_BLOCK_IDS.has(placeId)) {
      this.goals.shelterPlaced += 1;
      this.checkChallengeCompletion();
    }
    this.emitHud();
  }

  private checkChallengeCompletion(): void {
    if (this.endlessMode || this.mode !== 'playing') return;
    const g = this.goals;
    if (
      g.logsGathered >= g.logsTarget &&
      g.stoneMined >= g.stoneTarget &&
      g.itemsCrafted >= g.craftTarget &&
      g.shelterPlaced >= g.shelterTarget
    ) {
      soundEngine.playBell(true);
      this.setMode('victory');
    }
  }

  public getSnapshot(): HudSnapshot {
    const inv = this.inventory.cloneState(this.usingCraftingTable);
    const dayProgress =
      (this.dayElapsed % DAY_DURATION_SECONDS) / DAY_DURATION_SECONDS;
    return {
      worldId: this.worldId,
      worldName: this.worldName,
      mode: this.mode,
      dayProgress,
      timePhaseLabel: this.getTimePhaseLabel(dayProgress),
      secondsRemaining: Math.max(0, Math.ceil(DAY_DURATION_SECONDS - this.dayElapsed)),
      endlessMode: this.endlessMode,
      selectedHotbarIndex: inv.selectedHotbarIndex,
      hotbar: inv.hotbar,
      bag: inv.bag,
      armor: inv.armor,
      armorDefense: inv.armorDefense,
      craftGrid: inv.craftGrid,
      craftOutput: inv.craftOutput,
      cursorSlot: inv.cursorSlot,
      activeChestSlots: this.activeChestSlots
        ? this.activeChestSlots.map((s) => (s ? { ...s } : null))
        : null,
      targetBlockName: this.currentHit
        ? BLOCK_DEFS[this.currentHit.blockId]?.name ?? null
        : null,
      targetBreakProgress: Math.min(1, this.miningProgress),
      biomeName: this.world.getBiomeAt(this.playerPos.x, this.playerPos.z),
      playerCoords: [
        Math.floor(this.playerPos.x),
        Math.floor(this.playerPos.y),
        Math.floor(this.playerPos.z),
      ],
      goals: { ...this.goals },
      muted: soundEngine.isMuted(),
      seed: this.world.seed,
      lastSavedAt: this.lastSavedAt,
      usingCraftingTable: this.usingCraftingTable,
      statusToast: this.statusToast,
    };
  }

  private emitHud(): void {
    this.onHudUpdate(this.getSnapshot());
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    clearTimeout(this.resizeSettleTimer1);
    clearTimeout(this.resizeSettleTimer2);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;

    window.removeEventListener('resize', this.boundResize);
    window.removeEventListener('orientationchange', this.boundOrientationChange);
    window.visualViewport?.removeEventListener('resize', this.boundResize);
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('blur', this.boundBlur);
    window.removeEventListener('pagehide', this.boundPageHide);
    window.removeEventListener('beforeunload', this.boundPageHide);
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('mousedown', this.boundMouseDown);
    window.removeEventListener('mouseup', this.boundMouseUp);
    window.removeEventListener('mousemove', this.boundMouseMove);
    canvas.removeEventListener('wheel', this.boundWheel);
    canvas.removeEventListener('contextmenu', this.boundContextMenu);
    canvas.removeEventListener('webglcontextlost', this.boundContextLost);
    canvas.removeEventListener('webglcontextrestored', this.boundContextRestored);
    document.removeEventListener('pointerlockchange', this.boundPointerLockChange);

    this.clearAllChunkMeshes();
    this.entityManager?.dispose();
    if (this.heldMesh) {
      this.disposeObject3D(this.heldMesh);
      this.heldMesh = null;
    }
    this.particles.forEach((p) => {
      p.mesh.geometry.dispose();
      (p.mesh.material as THREE.Material).dispose();
    });
    this.moonDisc?.geometry.dispose();
    (this.moonDisc?.material as THREE.Material)?.dispose();
    this.starField?.geometry.dispose();
    (this.starField?.material as THREE.Material)?.dispose();
    this.atlasTexture.dispose();
    this.crackTextures.forEach((t) => t.dispose());
    this.opaqueMaterial.dispose();
    this.transparentMaterial.dispose();
    this.crackMaterial.dispose();
    this.scene.environment?.dispose();
    this.renderer.dispose();
    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}
