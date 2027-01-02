import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { soundEngine } from './audio';
import { BbsStudioManager } from './bbsManager';
import {
  BbsActor,
  BbsBoneId,
  BbsBonePose,
  BbsEmotePreset,
  BbsGizmoMode,
  BbsProject,
  BbsProp,
  BbsPropKind,
  BbsSkinPreset,
  BbsStudioSnapshot,
  BbsTab,
  Bm2FilmBundle,
  RenderedVideoResult,
} from './bbsTypes';
import { InventoryManager } from './inventory';
import { BuilderController } from './builderController';
import { BuilderSnapshot } from './builderTypes';
import { M2eEmote, sampleEmotePoseAt, sampleEmotePropAt } from './emoteTypes';
import { hasNativeGalleryBridge, saveBm2FilmFile, saveDeviceFile, savePngDataUrlFile } from './saveMedia';
import { buildHeldItemMesh, createOverlookCampfireGroup } from './models';
import { EntityManager } from './entities';
import {
  loadPerformanceSettings,
  PerformanceSettings,
  savePerformanceSettings,
  SavedWorldRecord,
  saveWorldToDB,
} from './storage';
import { CHARACTER_SCALE, SteveCharacterRig } from './steve';
import { loadActiveSkinModel, M2sSkinModelBundle } from './skinModelTypes';
import {
  createCrackTextures,
  createVoxelPbrAtlases,
  getItemIconDataUrl,
  getModBlockFaces,
  getModIconDataUrl,
  getTextureRevision,
  setActiveTexturePack,
  subscribeTextureReady,
  VoxelPbrAtlasSet,
} from './textures';
import {
  CustomModDimension,
  DIMENSION_PARTICLE_PRESETS,
  DimensionParticleType,
  getEnabledModDimensions,
  resolveDimensionBlockId,
} from './modStorage';
import { getShaderPreset, getTexturePack } from './visualPresets';
import {
  BiomeType,
  BLOCK_DEFS,
  BlockId,
  ChallengeGoals,
  DAY_DURATION_SECONDS,
  GameModeState,
  HudSnapshot,
  ITEM_DEFS,
  ItemId,
  NullableSlot,
  PovMode,
  SHELTER_BLOCK_IDS,
  TimePhaseLabel,
  TimePreset,
  ToolKind,
  WeatherType,
} from './types';
import {
  BED_DIR_VECTORS,
  CHUNK_SIZE,
  chunkKey,
  findCustomBiomeAt,
  findCustomDimensionAt,
  getCustomDimCenter,
  isInNetherCoords,
  NETHER_CENTER_X,
  NETHER_CENTER_Z,
  parseChunkKey,
  SettlementType,
  VoxelHit,
  VoxelWorld,
  WATER_Y,
  WORLD_Y,
} from './world';

// Pre-allocated math helpers (zero GC inside animation loop)
const _vForward = new THREE.Vector3();
const _vRight = new THREE.Vector3();
const _vRayDir = new THREE.Vector3();
const _vEyeOrigin = new THREE.Vector3();
const _vCamOffsetDir = new THREE.Vector3();
const _vMove = new THREE.Vector3();
const _vRenderPos = new THREE.Vector3();
const _vFreeMove = new THREE.Vector3();
const FIXED_PHYSICS_DT = 1 / 60;
const _cSkyMorning = new THREE.Color(0x9ad4f5);
const _cSkyMorningZenith = new THREE.Color(0x4a94dc);
const _cSkyNoon = new THREE.Color(0x88c9f2);
const _cSkyNoonZenith = new THREE.Color(0x2f7dd4);
const _cSkySunset = new THREE.Color(0xf09359);
const _cSkySunsetZenith = new THREE.Color(0x4c4880);
const _cSkyDusk = new THREE.Color(0x233054);
const _cSkyDuskZenith = new THREE.Color(0x0f1833);
const _cSkyNight = new THREE.Color(0x101a33);
const _cSkyNightZenith = new THREE.Color(0x050916);
const _cFogTarget = new THREE.Color();
const _cZenithTarget = new THREE.Color();
const _cSunGlowDay = new THREE.Color(0xfff1c2);
const _cSunGlowSunset = new THREE.Color(0xff9b52);
const _cSunGlowTarget = new THREE.Color();
const _cCloudDay = new THREE.Color(0xffffff);
const _cCloudSunset = new THREE.Color(0xffcbb0);
const _cCloudNight = new THREE.Color(0x3a4a6e);
const _cCloudTarget = new THREE.Color();
const _cSunWarm = new THREE.Color(0xfff3d4);
const _cSunSunset = new THREE.Color(0xff9750);
const _cSunDusk = new THREE.Color(0x6378b5);
const _cSunNight = new THREE.Color(0x92afe6);
const _cHemiSkyDay = new THREE.Color(0xa6dcff);
const _cHemiSkyDusk = new THREE.Color(0x3f5484);
const _cHemiSkyNight = new THREE.Color(0x223257);
const _cHemiGndDay = new THREE.Color(0x5c5342);
const _cHemiGndDusk = new THREE.Color(0x1c202c);
const _cHemiGndNight = new THREE.Color(0x0f131f);
const _cSkyRain = new THREE.Color(0x6d7f94);
const _cSkyRainZenith = new THREE.Color(0x3a4759);
const _cSkyThunder = new THREE.Color(0x283142);
const _cSkyThunderZenith = new THREE.Color(0x111724);
const _cCloudRain = new THREE.Color(0x7c8a9e);
const _cCloudThunder = new THREE.Color(0x343f52);
const _cLightningFlash = new THREE.Color(0xf0f6ff);
const RAIN_COUNT = 420;
const RAIN_SPAN_XZ = 28;
const RAIN_SPAN_Y = 20;

interface ParticleChip {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  active: boolean;
}

interface DroppedItemEntity {
  root: THREE.Group;
  spinPivot: THREE.Group;
  itemId: ItemId;
  count: number;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  age: number;
  pickupDelay: number;
  bobOffset: number;
  isReplayItem: boolean;
  onGround: boolean;
}

interface ChunkRenderEntry {
  cx: number;
  cz: number;
  opaque: THREE.Mesh | null;
  transparent: THREE.Mesh | null;
  flora: THREE.Mesh | null;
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
  private pbrAtlases!: VoxelPbrAtlasSet;
  private opaqueMaterial!: THREE.MeshStandardMaterial;
  private transparentMaterial!: THREE.MeshStandardMaterial;
  private floraMaterial!: THREE.MeshStandardMaterial;
  private crackTextures: THREE.CanvasTexture[] = [];
  private crackMaterial!: THREE.MeshBasicMaterial;
  private crackBox!: THREE.Mesh;
  private highlightBox!: THREE.LineSegments;

  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private sunDisc!: THREE.Mesh;
  private moonDisc!: THREE.Mesh;
  private starField!: THREE.Points;
  private skyDome!: THREE.Mesh;
  private skyUniforms!: {
    uTopColor: { value: THREE.Color };
    uHorizonColor: { value: THREE.Color };
    uSunDir: { value: THREE.Vector3 };
    uSunColor: { value: THREE.Color };
    uSunStrength: { value: number };
  };
  private cloudGroup!: THREE.Group;
  private cloudMat!: THREE.MeshBasicMaterial;
  private rainLines!: THREE.LineSegments;
  private rainMat!: THREE.LineBasicMaterial;
  private rainOffsets = new Float32Array(RAIN_COUNT * 3);
  private rainRippleGroup!: THREE.Group;
  private rainRippleTex: THREE.CanvasTexture | null = null;
  private rainRippleGeo: THREE.PlaneGeometry | null = null;
  private rainRipples: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    age: number;
    life: number;
    maxScale: number;
    active: boolean;
  }> = [];
  private rainRippleSpawnAccum = 0;
  private weather: WeatherType = 'clear';
  private weatherIntensity = 0;
  private lightningFlash = 0;
  private lightningTimer = 5.5;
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
  private steveRig!: SteveCharacterRig;
  private povMode: PovMode = 'first';
  private camDistCurrent = 0;
  private lastElapsedSec = 0;
  private isInWater = false;
  private isUnderwater = false;
  private isSprinting = false;
  private isCrouching = false;
  private eyeHeight = 1.62 * CHARACTER_SCALE;
  private health = 20;
  private readonly maxHealth = 20;
  private hunger = 20;
  private readonly maxHunger = 20;
  private lastWTapMs = 0;
  private wSprintLatched = false;
  private drownTimer = 0;
  private activeEmote: M2eEmote | null = null;
  private activeEmoteTime = 0;
  private activeEmotePropMeshes: Map<string, THREE.Mesh> = new Map();
  private lastAirBubbles = 10;
  private fireDamageTimer = 0;
  private portalCooldown = 0;
  private lastOverworldPos: [number, number, number] = [8, 18, 8];
  private portalDimMap = new Map<string, string>();
  private portalGlowMeshes = new Map<string, THREE.Mesh>();
  private modBlockOverlays = new Map<string, THREE.Mesh>();
  private modBlockRecords = new Map<string, ItemId>();
  private activeStation: 'anvil' | 'furnace' | 'brewing' | null = null;
  private xpTotal = 0;
  private xpLevel = 0;
  private xpProgress = 0;
  private activeEffects: Array<{ id: string; label: string; seconds: number; color: string }> = [];
  private effectRegenAccum = 0;
  private openDoors = new Set<string>();
  private tradingVillager = false;
  private ridingVehicle: 'boat' | 'minecart' | null = null;
  private vehicleMesh: THREE.Group | null = null;
  private fishingActive = false;
  private fishingBite = false;
  private fishingTimer = 0;
  private fishingBobber: THREE.Mesh | null = null;
  private fishingLine: THREE.Line | null = null;
  private lightningBoltMesh: THREE.Mesh | null = null;
  private lightningBoltTimer = 0;
  private villagerSpawnChecked = false;
  private spyglassActive = false;
  private shieldBlocking = false;
  private shieldTimer = 0;
  private projectiles: Array<{
    kind: 'arrow' | 'ender_pearl' | 'fireball' | 'enemy_arrow';
    mesh: THREE.Mesh;
    pos: THREE.Vector3;
    vel: THREE.Vector3;
    damage: number;
    life: number;
  }> = [];
  private dimParticles: THREE.Points | null = null;
  private dimParticleMat: THREE.PointsMaterial | null = null;
  private dimParticleTime = 0;
  private portalTintLight: THREE.PointLight | null = null;
  private starveTimer = 0;
  private regenTimer = 0;
  private sprintExhaustTimer = 0;
  private eatCooldown = 0;
  private fallPeakY = 0;
  private trackingFall = false;
  private boundSkinModelUpdated: ((e: Event) => void) | null = null;
  private boundEnterDimension: ((e: Event) => void) | null = null;
  private textureRevision = getTextureRevision();
  private unsubWebTex: (() => void) | null = null;

  // Pooled break-chip particles
  private particles: ParticleChip[] = [];

  // Real 3D floor-dropped items (live player drops + BBS replay props)
  private droppedItems: DroppedItemEntity[] = [];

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
  private dayElapsed = DAY_DURATION_SECONDS * 0.28;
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

  // Player physics state (fixed-timestep + smooth render interpolation)
  private playerPos = new THREE.Vector3(8.5, 20, 8.5);
  private prevPlayerPos = new THREE.Vector3(8.5, 20, 8.5);
  private playerVel = new THREE.Vector3();
  private physicsAccum = 0;
  private yaw = -0.35;
  private pitch = -0.12;
  private targetYaw = -0.35;
  private targetPitch = -0.12;
  private onGround = false;
  private canFly = false;
  private isFlying = false;
  private isCreative = false;
  private creativeBreakCooldown = 0;
  private lastSpaceTapMs = 0;
  private lastTouchJumpTapMs = 0;
  private wasInWater = false;
  private coyoteTimer = 0;
  private jumpBuffer = 0;
  private stepDist = 0;
  private camWallHoldTimer = 0;

  // BBS / Blockbuster Studio state
  private bbs!: BbsStudioManager;
  private onBbsUpdate: ((snapshot: BbsStudioSnapshot) => void) | null = null;
  private freeCamPos = new THREE.Vector3(8.5, 22, 12.5);
  private freeCamVertBtn = 0; // -1 down, 0 neutral, +1 up (from HUD/mobile buttons)
  private freeCamFwdBtn = 0;
  private freeCamRightBtn = 0;
  public builder!: BuilderController;
  private onBuilderUpdate: ((snapshot: BuilderSnapshot) => void) | null = null;
  private bbsUiSyncTimer = 0;
  private videoRecorder: MediaRecorder | null = null;
  private videoStream: MediaStream | null = null;
  private videoChunks: Blob[] = [];
  private renderAutoStopActive = false;
  private renderSavedLoop: boolean | null = null;
  private renderSavedHideUi: boolean | null = null;
  private renderMimeExt = 'mp4';
  private renderLabel = '';
  private renderSizeRestore = false;
  private renderProgressEmitAccum = 0;
  private lastRenderBlobUrl: string | null = null;
  private onRenderReady: ((result: RenderedVideoResult) => void) | null = null;
  private boneGizmo!: TransformControls;
  private boneGizmoDragging = false;
  private lastGizmoMode: BbsGizmoMode | null = null;
  private gizmoUiEmitAccum = 0;
  private readonly boneRaycaster = new THREE.Raycaster();
  private readonly bonePointerNdc = new THREE.Vector2();
  private mouseDownScreenX = 0;
  private mouseDownScreenY = 0;
  private applyingGizmoChange = false;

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
  private touchCrouchActive = false;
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
  private boundBuilderTouchStart: (e: TouchEvent) => void;
  private boundBuilderTouchMove: (e: TouchEvent) => void;
  private boundBuilderTouchEnd: (e: TouchEvent) => void;
  private builderTouchId: number | null = null;
  private builderTouchMode: 'none' | 'look' | 'draw' = 'none';
  private builderTouchLastX = 0;
  private builderTouchLastY = 0;
  private builderMouseDrawing = false;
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
    this.boundBuilderTouchStart = this.handleBuilderTouchStart.bind(this);
    this.boundBuilderTouchMove = this.handleBuilderTouchMove.bind(this);
    this.boundBuilderTouchEnd = this.handleBuilderTouchEnd.bind(this);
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
      if (this.pbrAtlases) {
        this.pbrAtlases.normal.needsUpdate = true;
        this.pbrAtlases.roughness.needsUpdate = true;
        this.pbrAtlases.emissive.needsUpdate = true;
      }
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
    if (this.settings.resolutionScale === 'fast') return Math.min(1.0, native);
    if (this.settings.resolutionScale === 'balanced') {
      return Math.min(1.5, native);
    }
    return Math.min(2.0, native);
  }

  private initRendererAndScene(): void {
    this.isMobileDevice =
      typeof window !== 'undefined' &&
      ('ontouchstart' in window ||
        navigator.maxTouchPoints > 0 ||
        window.matchMedia?.('(pointer: coarse)').matches === true);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isMobileDevice,
      powerPreference: 'high-performance',
      precision: 'highp',
    });
    this.isSoftwareGl = this.detectSoftwareContext(this.renderer.getContext());
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = this.settings.gamma ?? 0.76;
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
    this.scene.background = new THREE.Color(0x88c9f2);
    this.scene.fog = new THREE.Fog(0x88c9f2, 28, 78);

    // Zero-dependency procedural studio environment map for crisp metallic, ore, obsidian, ice & water reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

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

    // 3D TransformControls gizmo for clicking & posing BBS actor body parts
    this.boneGizmo = new TransformControls(this.camera, this.renderer.domElement);
    this.boneGizmo.setSpace('local');
    this.boneGizmo.setSize(0.98);
    this.boneGizmo.enabled = false;
    this.boneGizmo.getHelper().visible = false;
    this.scene.add(this.boneGizmo.getHelper());
    this.boneGizmo.addEventListener('dragging-changed', (event) => {
      const dragging = Boolean((event as { value?: unknown }).value);
      this.boneGizmoDragging = dragging;
      if (dragging) {
        this.draggingLook = false;
        this.mouseLeftDown = false;
        this.gizmoUiEmitAccum = 0;
      } else {
        this.bbs?.emit();
      }
    });
    this.boneGizmo.addEventListener('objectChange', () => {
      this.handleBoneGizmoChange();
    });

    // Warm/cool outdoor lighting rig with rich directional relief so PBR normals pop
    this.scene.add(new THREE.AmbientLight(0xdcebff, 0.2));

    this.hemiLight = new THREE.HemisphereLight(0xa8deff, 0x3f392c, 0.56);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1cf, 1.48);
    this.sunLight.castShadow = !this.isSoftwareGl && this.settings.shadows;
    const shadowRes = 1024;
    this.sunLight.shadow.mapSize.width = shadowRes;
    this.sunLight.shadow.mapSize.height = shadowRes;
    const d = 22;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 140;
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.normalBias = 0.035;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Smooth GLSL Sky Gradient Dome with warm sun glow halo
    this.skyUniforms = {
      uTopColor: { value: new THREE.Color(0x2f7dd4) },
      uHorizonColor: { value: new THREE.Color(0x88c9f2) },
      uSunDir: { value: new THREE.Vector3(0.4, 0.8, 0.25).normalize() },
      uSunColor: { value: new THREE.Color(0xfff1c2) },
      uSunStrength: { value: 1.0 },
    };
    const skyGeo = new THREE.SphereGeometry(150, 24, 16);
    const skyMat = new THREE.ShaderMaterial({
      uniforms: this.skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vec4 wp = vec4(position, 1.0);
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform float uSunStrength;
        varying vec3 vWorldDir;
        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = clamp(dir.y, 0.0, 1.0);
          float grad = pow(h, 0.58);
          vec3 col = mix(uHorizonColor, uTopColor, grad);
          float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
          float halo = pow(sunDot, 12.0) * 0.28 + pow(sunDot, 120.0) * 0.65;
          col += uSunColor * halo * uSunStrength;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.skyDome = new THREE.Mesh(skyGeo, skyMat);
    this.skyDome.frustumCulled = false;
    this.scene.add(this.skyDome);

    // Lightweight drifting blocky cloud layer
    this.cloudGroup = new THREE.Group();
    this.cloudMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      fog: true,
    });
    const cloudDefs: Array<[number, number, number, number]> = [
      [-55, -48, 16, 8], [-22, -52, 22, 10], [18, -45, 18, 9], [52, -50, 14, 7],
      [-62, -16, 20, 9], [-12, -18, 14, 7], [28, -12, 24, 11], [60, -8, 15, 8],
      [-45, 22, 18, 8], [4, 24, 20, 9], [44, 18, 16, 8],
      [-32, 52, 22, 10], [16, 48, 18, 8], [55, 50, 14, 7],
    ];
    for (const [cx, cz, cw, cd] of cloudDefs) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(cw, 2.2, cd), this.cloudMat);
      m.position.set(cx, 0, cz);
      this.cloudGroup.add(m);
    }
    this.cloudGroup.position.set(0, 44, 0);
    this.scene.add(this.cloudGroup);

    // Sun & Moon discs + night starfield
    this.sunDisc = new THREE.Mesh(
      new THREE.BoxGeometry(5.5, 5.5, 5.5),
      new THREE.MeshBasicMaterial({ color: 0xfff7cc, fog: false })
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

    // 1-draw-call falling rain streak volume wrapped around the camera
    const rainPositions = new Float32Array(RAIN_COUNT * 2 * 3);
    for (let i = 0; i < RAIN_COUNT; i++) {
      this.rainOffsets[i * 3] = (Math.random() - 0.5) * RAIN_SPAN_XZ;
      this.rainOffsets[i * 3 + 1] = Math.random() * RAIN_SPAN_Y;
      this.rainOffsets[i * 3 + 2] = (Math.random() - 0.5) * RAIN_SPAN_XZ;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
    this.rainMat = new THREE.LineBasicMaterial({
      color: 0xc2dfff,
      transparent: true,
      opacity: 0,
      fog: true,
      depthWrite: false,
    });
    this.rainLines = new THREE.LineSegments(rainGeo, this.rainMat);
    this.rainLines.frustumCulled = false;
    this.rainLines.visible = false;
    this.scene.add(this.rainLines);

    // Smooth concentric rain reflection ripples on wet ground & water surfaces
    this.rainRippleGroup = new THREE.Group();
    this.scene.add(this.rainRippleGroup);
    const ripCanvas = document.createElement('canvas');
    ripCanvas.width = 64;
    ripCanvas.height = 64;
    const rctx = ripCanvas.getContext('2d');
    if (rctx) {
      rctx.clearRect(0, 0, 64, 64);
      const drawRing = (rad: number, lw: number, alpha: number) => {
        rctx.beginPath();
        rctx.arc(32, 32, rad, 0, Math.PI * 2);
        rctx.strokeStyle = `rgba(218, 240, 255, ${alpha})`;
        rctx.lineWidth = lw;
        rctx.stroke();
      };
      drawRing(26, 2.2, 0.88);
      drawRing(17, 1.8, 0.56);
      drawRing(9, 1.3, 0.34);
      const gl = rctx.createRadialGradient(32, 32, 1, 32, 32, 30);
      gl.addColorStop(0, 'rgba(220,242,255,0.22)');
      gl.addColorStop(0.55, 'rgba(180,220,255,0.06)');
      gl.addColorStop(1, 'rgba(180,220,255,0)');
      rctx.fillStyle = gl;
      rctx.fillRect(0, 0, 64, 64);
    }
    this.rainRippleTex = new THREE.CanvasTexture(ripCanvas);
    this.rainRippleTex.colorSpace = THREE.SRGBColorSpace;
    this.rainRippleGeo = new THREE.PlaneGeometry(1, 1);
    this.rainRippleGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 56; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: this.rainRippleTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: true,
      });
      const mesh = new THREE.Mesh(this.rainRippleGeo, mat);
      mesh.visible = false;
      mesh.renderOrder = 3;
      mesh.frustumCulled = false;
      this.rainRippleGroup.add(mesh);
      this.rainRipples.push({
        mesh,
        mat,
        age: Math.random() * 0.8,
        life: 0.75,
        maxScale: 1.0,
        active: false,
      });
    }

    // Pooled torch lights (nearest 4 torches/lanterns/glowstones illuminate dusk, rain & caves)
    for (let i = 0; i < 4; i++) {
      const tl = new THREE.PointLight(0xffa445, 0, 13, 1.65);
      this.scene.add(tl);
      this.torchLights.push(tl);
    }

    // Apply saved Texture Pack before generating synchronized PBR voxel texture atlases
    setActiveTexturePack(this.settings.texturePack);
    this.pbrAtlases = createVoxelPbrAtlases(this.renderer);
    this.atlasTexture = this.pbrAtlases.albedo;
    this.opaqueMaterial = new THREE.MeshStandardMaterial({
      map: this.pbrAtlases.albedo,
      normalMap: this.pbrAtlases.normal,
      normalScale: new THREE.Vector2(0.72, 0.72),
      roughnessMap: this.pbrAtlases.roughness,
      roughness: 1.0,
      metalness: 0.0,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: this.pbrAtlases.emissive,
      emissiveIntensity: 0.88,
      envMapIntensity: 0.36,
      vertexColors: true,
    });
    this.transparentMaterial = new THREE.MeshStandardMaterial({
      map: this.pbrAtlases.albedo,
      normalMap: this.pbrAtlases.normal,
      normalScale: new THREE.Vector2(0.5, 0.5),
      transparent: true,
      opacity: 0.92,
      roughness: 0.14,
      metalness: 0.08,
      envMapIntensity: 0.75,
      vertexColors: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.floraMaterial = new THREE.MeshStandardMaterial({
      map: this.pbrAtlases.albedo,
      normalMap: this.pbrAtlases.normal,
      normalScale: new THREE.Vector2(0.4, 0.4),
      emissive: new THREE.Color(0xffffff),
      emissiveMap: this.pbrAtlases.emissive,
      emissiveIntensity: 0.85,
      envMapIntensity: 0.22,
      vertexColors: true,
      transparent: false,
      alphaTest: 0.45,
      depthWrite: true,
      side: THREE.DoubleSide,
      roughness: 0.9,
      metalness: 0.0,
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

    // Classic Steve 3D character rig for third-person POV (1.8 blocks tall)
    const shadowsOnInit = !this.isSoftwareGl && this.settings.shadows;
    this.steveRig = new SteveCharacterRig(shadowsOnInit);
    this.applyCustomSkinModel(loadActiveSkinModel());
    this.boundSkinModelUpdated = (ev: Event) => {
      const custom = (ev as CustomEvent<M2sSkinModelBundle | null>).detail ?? loadActiveSkinModel();
      this.applyCustomSkinModel(custom);
    };
    window.addEventListener('minecraft2-skin-model-updated', this.boundSkinModelUpdated);
    this.boundEnterDimension = (ev: Event) => {
      const dim = (ev as CustomEvent<CustomModDimension>).detail;
      if (dim) this.enterCustomDimension(dim);
    };
    window.addEventListener('minecraft2-enter-dimension', this.boundEnterDimension);
    this.scene.add(this.steveRig.root);

    // Held view-model arm attached to camera
    this.handPivot.position.set(0.36, -0.32, -0.52);
    this.camera.add(this.handPivot);
    this.refreshHeldModel();

    this.unsubWebTex = subscribeTextureReady(() => {
      this.textureRevision = getTextureRevision();
      this.refreshHeldModel(true);
      this.bbs?.refreshHeldItems();
      this.bbs?.refreshPropTextures();
      this.emitHud();
    });

    // Blockbuster / BBS Studio manager
    this.bbs = new BbsStudioManager(
      this.scene,
      () => this.atlasTexture,
      () => !this.isSoftwareGl && this.settings.shadows,
      4219,
      (snap) => {
        this.onBbsUpdate?.(snap);
      },
      (ev) => {
        const cur = this.world.getBlock(ev.x, ev.y, ev.z);
        if (cur === ev.blockId) return;
        this.world.setBlock(ev.x, ev.y, ev.z, ev.blockId, true);
        if (ev.withFx) {
          if (ev.action === 'break') {
            soundEngine.playBreak(ev.prevBlockId);
            this.spawnBlockParticles(ev.x, ev.y, ev.z, ev.prevBlockId, 9);
          } else {
            soundEngine.playPlace(ev.blockId);
          }
        }
      },
      (dropEv) => {
        this.spawnDroppedItem(
          dropEv.itemId,
          dropEv.count,
          dropEv.x,
          dropEv.y,
          dropEv.z,
          dropEv.vx,
          dropEv.vy,
          dropEv.vz,
          true
        );
      },
      () => {
        this.clearDroppedItems(true);
      }
    );

    // Composite overlook campfire landmark
    this.campfireRig = createOverlookCampfireGroup();
    this.scene.add(this.campfireRig.group);

    // Chunk-managed animal entity system (pigs, cows & sheep)
    this.entityManager = new EntityManager(this.scene);

    // Axiom-style Builder Studio controller with live 3D TransformControls gizmos
    this.builder = new BuilderController({
      scene: this.scene,
      camera: this.camera,
      domElement: this.renderer.domElement,
      getBlock: (x, y, z) => this.world.getBlock(x, y, z),
      setBlock: (x, y, z, id, markDirty = true) => this.world.setBlock(x, y, z, id, markDirty),
      getModBlock: (x, y, z) => this.modBlockRecords.get(`${x},${y},${z}`),
      setModBlock: (x, y, z, itemId) => {
        if (itemId) this.upsertModBlockOverlay(x, y, z, itemId, true);
        else if (this.modBlockRecords.has(`${x},${y},${z}`)) this.removeModBlockOverlay(x, y, z, true);
      },
      flushDirtyChunks: () => {
        const cx = Math.floor(this.camera.position.x / CHUNK_SIZE);
        const cz = Math.floor(this.camera.position.z / CHUNK_SIZE);
        this.updateChunkStreaming(cx, cz, true);
      },
      getWorldYMax: () => WORLD_Y,
      getFreeCamPos: () => this.freeCamPos,
      getAimDir: (out) => {
        this.getPlayerAimDirection(out);
        return out;
      },
      teleportPlayerTo: (x, y, z) => {
        this.playerPos.set(x, Math.max(2, y), z);
        this.prevPlayerPos.copy(this.playerPos);
        this.playerVel.set(0, 0, 0);
        this.emitHud();
      },
      onDraggingChanged: (dragging) => {
        if (dragging) {
          this.draggingLook = false;
          this.mouseLeftDown = false;
        }
      },
      onOpenChanged: (open) => {
        if (open) {
          this.exitPointerLock();
          this.clearActiveInputs();
          this.freeCamPos.copy(this.camera.position);
          if (this.bbs?.open) this.setBbsOpen(false);
        } else {
          this.clearActiveInputs();
          this.freeCamFwdBtn = 0;
          this.freeCamRightBtn = 0;
          this.freeCamVertBtn = 0;
        }
        this.emitHud();
      },
    });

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
    const packChanged = prev.texturePack !== next.texturePack;
    const shaderChanged = prev.shaderPreset !== next.shaderPreset;

    this.settings = { ...next };
    savePerformanceSettings(this.settings);

    if (packChanged) {
      setActiveTexturePack(next.texturePack || 'classic_hd');
      this.refreshHeldModel(true);
      this.bbs?.refreshHeldItems();
      this.bbs?.refreshPropTextures();
      const pack = getTexturePack(next.texturePack);
      this.showToast(`Texture Pack: ${pack.name}`, 1.8);
    }

    const gammaChanged = prev.gamma !== next.gamma;
    if (shaderChanged || gammaChanged) {
      const sh = getShaderPreset(next.shaderPreset);
      this.renderer.domElement.style.filter = sh.cssFilter;
      this.renderer.toneMappingExposure = sh.exposure * (next.gamma ?? 0.76);
      if (shaderChanged) {
        this.showToast(`Shader: ${sh.name}`, 1.8);
      }
    } else if (this.renderer.domElement.style.filter === '') {
      const sh = getShaderPreset(next.shaderPreset);
      this.renderer.domElement.style.filter = sh.cssFilter;
    }

    const fovChanged = prev.fov !== next.fov;
    if (fovChanged) {
      this.camera.fov = this.computeFovForAspect(this.camera.aspect);
      this.camera.updateProjectionMatrix();
    }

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
    this.steveRig?.setShadowsEnabled(shadowsOn);
    this.bbs?.refreshShadows();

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
      this.scene.fog.near = Math.max(20, viewBlocks * 0.56);
      this.scene.fog.far = Math.max(36, viewBlocks * 0.98);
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

  public setWorldNameIfCurrent(id: string, name: string): void {
    if (this.worldId === id) {
      this.worldName = name;
      this.emitHud();
    }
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
      if (entry.flora) {
        this.scene.remove(entry.flora);
        entry.flora.geometry.dispose();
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
    this.clearDroppedItems(false);

    this.worldId = `world_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    this.worldName = name ?? `World #${seed}`;
    this.lastSavedAt = null;
    this.world = new VoxelWorld(seed);
    this.bbs?.setActiveWorld(this.worldId, this.world.seed);
    this.activeChestCoords = null;
    this.activeChestSlots = null;
    this.statusToast = null;
    this.statusToastTimer = 0;

    this.playerPos.copy(this.world.spawnPoint);
    this.prevPlayerPos.copy(this.world.spawnPoint);
    this.physicsAccum = 0;
    this.playerVel.set(0, 0, 0);
    this.canFly = false;
    this.isFlying = false;
    this.isCreative = false;
    this.creativeBreakCooldown = 0;
    this.lastSpaceTapMs = 0;
    this.lastTouchJumpTapMs = 0;
    this.health = this.maxHealth;
    this.hunger = this.maxHunger;
    this.drownTimer = 0;
    this.starveTimer = 0;
    this.regenTimer = 0;
    this.sprintExhaustTimer = 0;
    this.fallPeakY = this.playerPos.y;
    this.trackingFall = false;
    this.syncLookAngles(-0.35, -0.12);
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');

    const ox = Math.floor(this.world.overlookPoint.x);
    const oz = Math.floor(this.world.overlookPoint.z);
    const oy = this.world.getSurfaceY(ox, oz);
    this.campfireRig.group.position.set(ox + 0.5, oy, oz + 0.5);

    this.inventory.reset();
    this.refreshHeldModel();

    this.dayElapsed = DAY_DURATION_SECONDS * 0.28;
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
    this.loadModBlockPersistence();

    if (autoSave) {
      void this.saveCurrentWorld();
    }
    this.emitHud();
  }

  public loadSavedWorld(record: SavedWorldRecord): void {
    this.clearAllChunkMeshes();
    this.clearDroppedItems(false);

    this.worldId = record.id;
    this.worldName = record.name;
    this.lastSavedAt = record.updatedAt;
    this.world = new VoxelWorld(
      record.seed,
      record.modifiedChunks,
      record.chestInventories,
      record.bedFacings
    );
    this.bbs?.setActiveWorld(this.worldId, this.world.seed);
    this.activeChestCoords = null;
    this.activeChestSlots = null;
    this.statusToast = null;
    this.statusToastTimer = 0;

    const safeX = Number.isFinite(record.playerPos?.[0]) ? record.playerPos[0] : this.world.spawnPoint.x;
    const safeY = Number.isFinite(record.playerPos?.[1]) ? record.playerPos[1] : this.world.spawnPoint.y;
    const safeZ = Number.isFinite(record.playerPos?.[2]) ? record.playerPos[2] : this.world.spawnPoint.z;
    this.playerPos.set(safeX, safeY, safeZ);
    this.prevPlayerPos.set(safeX, safeY, safeZ);
    this.physicsAccum = 0;
    this.playerVel.set(0, 0, 0);
    this.isCreative = Boolean(record.isCreative);
    this.canFly = this.isCreative;
    this.isFlying = false;
    this.creativeBreakCooldown = 0;
    this.lastSpaceTapMs = 0;
    this.lastTouchJumpTapMs = 0;
    const rYaw = Number.isFinite(record.yaw) ? record.yaw : -0.35;
    const rPitch = THREE.MathUtils.clamp(
      Number.isFinite(record.pitch) ? record.pitch : -0.12,
      -Math.PI / 2 + 0.04,
      Math.PI / 2 - 0.04
    );
    this.syncLookAngles(rYaw, rPitch);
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
      : DAY_DURATION_SECONDS * 0.28;
    this.endlessMode = Boolean(record.endlessMode);
    this.health =
      typeof record.health === 'number' && Number.isFinite(record.health)
        ? Math.max(1, Math.min(this.maxHealth, Math.round(record.health)))
        : this.maxHealth;
    this.hunger =
      typeof record.hunger === 'number' && Number.isFinite(record.hunger)
        ? Math.max(0, Math.min(this.maxHunger, Math.round(record.hunger)))
        : this.maxHunger;
    this.drownTimer = 0;
    this.starveTimer = 0;
    this.regenTimer = 0;
    this.sprintExhaustTimer = 0;
    this.fallPeakY = this.playerPos.y;
    this.trackingFall = false;
    this.goals = { ...record.goals };
    this.miningProgress = 0;
    this.miningKey = '';

    const pcx = Math.floor(this.playerPos.x / CHUNK_SIZE);
    const pcz = Math.floor(this.playerPos.z / CHUNK_SIZE);
    this.updateChunkStreaming(pcx, pcz, true);
    this.loadModBlockPersistence();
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
        isCreative: this.isCreative,
        goals: { ...this.goals },
        selectedHotbarIndex: inv.selectedHotbarIndex,
        hotbar: inv.hotbar,
        bag: inv.bag,
        armor: inv.armor,
        chestInventories: this.world.exportChestInventories(),
        bedFacings: this.world.exportBedFacings(),
        modifiedChunks: this.world.getModifiedChunks(),
        health: this.health,
        hunger: this.hunger,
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
      if (existing.flora) {
        this.scene.remove(existing.flora);
        existing.flora.geometry.dispose();
      }
    }

    const built = this.world.buildChunkGeometries(cx, cz);
    const shadowsOn = !this.isSoftwareGl && this.settings.shadows;
    let opMesh: THREE.Mesh | null = null;
    let trMesh: THREE.Mesh | null = null;
    let flMesh: THREE.Mesh | null = null;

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

    if (built.flora.getAttribute('position').count > 0) {
      flMesh = new THREE.Mesh(built.flora, this.floraMaterial);
      flMesh.receiveShadow = shadowsOn;
      this.scene.add(flMesh);
    } else {
      built.flora.dispose();
    }

    this.chunks.set(key, {
      cx,
      cz,
      opaque: opMesh,
      transparent: trMesh,
      flora: flMesh,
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
          if (entry.flora) {
            this.scene.remove(entry.flora);
            entry.flora.geometry.dispose();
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

    const genModOverlays = this.world.consumePendingModOverlays();
    if (genModOverlays.length > 0) {
      for (const ov of genModOverlays) {
        if (!this.modBlockOverlays.has(`${ov.x},${ov.y},${ov.z}`)) {
          this.upsertModBlockOverlay(ov.x, ov.y, ov.z, ov.itemId, false);
        }
      }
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
    canvas.addEventListener('touchstart', this.boundBuilderTouchStart, { passive: false });
    canvas.addEventListener('touchmove', this.boundBuilderTouchMove, { passive: false });
    canvas.addEventListener('touchend', this.boundBuilderTouchEnd);
    canvas.addEventListener('touchcancel', this.boundBuilderTouchEnd);
    canvas.addEventListener('wheel', this.boundWheel, { passive: true });
    canvas.addEventListener('contextmenu', this.boundContextMenu);
    canvas.addEventListener('webglcontextlost', this.boundContextLost);
    canvas.addEventListener('webglcontextrestored', this.boundContextRestored);
    document.addEventListener('pointerlockchange', this.boundPointerLockChange);
  }

  private computeFovForAspect(aspect: number): number {
    const base = THREE.MathUtils.clamp(
      typeof this.settings?.fov === 'number' ? this.settings.fov : 70,
      50,
      120
    );
    if (aspect < 1) {
      return THREE.MathUtils.clamp(base / Math.max(0.76, aspect), base, Math.min(125, base + 18));
    }
    return base;
  }

  public applyCustomSkinModel(model: M2sSkinModelBundle | null): void {
    if (!this.steveRig) return;
    if (!model) {
      this.steveRig.setSkin('steve', '');
      this.steveRig.setSecondLayerVisible(true);
      this.steveRig.setCustomModelParts([]);
      return;
    }
    if (model.skinPngDataUrl) {
      this.steveRig.setSkin('custom', model.skinPngDataUrl, true);
    } else {
      this.steveRig.setSkin(model.skinPreset || 'steve', '', true);
    }
    this.steveRig.setSecondLayerVisible(model.secondLayerVisible !== false);
    this.steveRig.setCustomModelParts(Array.isArray(model.parts) ? model.parts : []);
  }

  private tryEatHeldFood(): boolean {
    if (this.isCreative) return false;
    if (this.eatCooldown > 0) return false;
    const held = this.inventory.getHeldItem();
    if (!held) return false;
    const def = ITEM_DEFS[held.itemId];
    if (!def || def.category !== 'food') return false;
    if (this.hunger >= this.maxHunger && this.health >= this.maxHealth && held.itemId !== 'golden_apple') {
      return false;
    }

    const stats: Record<string, { hunger: number; heal: number }> = {
      apple: { hunger: 4, heal: 2 },
      bread: { hunger: 5, heal: 2 },
      carrot: { hunger: 3, heal: 1 },
      cooked_beef: { hunger: 8, heal: 4 },
      golden_apple: { hunger: 6, heal: 8 },
    };
    const s =
      def.modHunger !== undefined || def.modHealth !== undefined
        ? { hunger: def.modHunger ?? 4, heal: def.modHealth ?? 2 }
        : (stats[held.itemId] ?? { hunger: 4, heal: 2 });
    this.hunger = Math.min(this.maxHunger, this.hunger + s.hunger);
    this.health = Math.min(this.maxHealth, this.health + s.heal);
    if (held.itemId === 'emerald_apple') {
      this.applyEffect('speed', 'Speed', 25, '#38BDF8');
      this.applyEffect('jump', 'Jump Boost', 25, '#4ADE80');
    } else if (held.itemId === 'swift_charm') {
      this.applyEffect('speed', 'Speed', 45, '#38BDF8');
      this.applyEffect('regen', 'Regen', 45, '#EC4899');
    } else if (held.itemId === 'sky_feather') {
      this.applyEffect('jump', 'Jump Boost', 35, '#A78BFA');
      this.playerVel.y = Math.max(this.playerVel.y, 12.5);
      this.onGround = false;
      this.trackingFall = false;
    }
    this.eatCooldown = 0.45;
    this.inventory.consumeHeldItem(1);
    this.refreshHeldModel();
    soundEngine.playItemPop(0.11);
    this.showToast(`Used ${def.name}`, 1.5);
    this.emitHud();
    return true;
  }

  private applyPlayerDamage(amount: number, reason: string): void {
    if (this.isCreative || this.isFlying || amount <= 0) return;
    let effective = amount;
    if (this.shieldBlocking || this.inventory.getHeldItem()?.itemId === 'shield' && this.shieldTimer > 0) {
      effective = Math.max(1, Math.round(amount * 0.25));
      soundEngine.playBell(false);
      this.showToast('Blocked with Shield!', 1.2);
    }
    const rounded = Math.max(1, Math.round(effective));
    this.health = Math.max(0, this.health - rounded);
    soundEngine.playLand(BlockId.STONE, Math.min(18, 8 + rounded * 1.6));
    if (this.health <= 0) {
      if (this.inventory.getItemCount('totem_of_undying') > 0 && !this.isCreative) {
        this.inventory.consumeItemById('totem_of_undying', 1);
        this.health = 12;
        this.hunger = Math.max(this.hunger, 14);
        soundEngine.playBell(true);
        this.showToast('Totem of Undying saved you!', 2.8);
        this.emitHud();
        return;
      }
      this.respawnPlayer(`You died (${reason}) — Respawned!`);
      return;
    }
    this.emitHud();
  }

  public respawnPlayer(message = 'Respawned!'): void {
    this.health = this.maxHealth;
    this.hunger = this.maxHunger;
    this.drownTimer = 0;
    this.starveTimer = 0;
    this.regenTimer = 0;
    this.sprintExhaustTimer = 0;
    this.playerVel.set(0, 0, 0);
    this.playerPos.copy(this.world.spawnPoint);
    this.prevPlayerPos.copy(this.world.spawnPoint);
    this.fallPeakY = this.playerPos.y;
    this.trackingFall = false;
    this.showToast(message, 2.8);
    this.emitHud();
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
    const target = e.target as HTMLElement | null;
    const activeEl = document.activeElement as HTMLElement | null;
    const isInput = (el: HTMLElement | null) =>
      Boolean(
        el &&
          (el.tagName === 'INPUT' ||
            el.tagName === 'TEXTAREA' ||
            el.tagName === 'SELECT' ||
            el.isContentEditable)
      );
    if (isInput(target) || isInput(activeEl)) {
      return;
    }
    if (
      this.commandBarOpen ||
      this.mode !== 'playing' ||
      this.activeStation !== null ||
      this.tradingVillager
    ) {
      return;
    }
    this.keys.add(e.code);

    if (e.code === 'Space' && this.mode === 'playing') {
      if ((this.bbs?.open && this.bbs.freeCam) || (this.builder?.open && this.builder.freeCam)) {
        e.preventDefault();
        return;
      }
      if (!e.repeat && this.canFly) {
        const now = performance.now();
        if (now - this.lastSpaceTapMs < 300) {
          this.lastSpaceTapMs = 0;
          this.isFlying = !this.isFlying;
          this.playerVel.y = 0;
          if (this.isFlying && this.onGround) {
            this.playerPos.y += 0.2;
            this.onGround = false;
          }
          soundEngine.playUiClick(this.isFlying ? 1.25 : 0.85, 0.08);
          this.emitHud();
          e.preventDefault();
          return;
        }
        this.lastSpaceTapMs = now;
      }
      this.jumpBuffer = 0.12;
      e.preventDefault();
    }

    if (e.code === 'KeyW' && !e.repeat && this.mode === 'playing') {
      const now = performance.now();
      if (now - this.lastWTapMs < 280) {
        this.wSprintLatched = true;
      }
      this.lastWTapMs = now;
    }

    if (this.mode === 'playing') {
      if (e.code >= 'Digit1' && e.code <= 'Digit9') {
        const idx = parseInt(e.code.replace('Digit', ''), 10) - 1;
        this.selectHotbarSlot(idx);
      } else if (e.code === 'KeyQ') {
        e.preventDefault();
        this.dropHeldItem(e.shiftKey || e.ctrlKey);
      }
    }
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
    if (e.code === 'KeyW') {
      this.wSprintLatched = false;
    }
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
      if (this.isFlying) this.touchCrouchActive = false;
      this.exitPointerLock();
    }
  }

  public toggleFly(forceState?: boolean): void {
    const next = forceState !== undefined ? forceState : !this.isFlying;
    this.canFly = this.isCreative ? true : next;
    this.isFlying = next;
    this.playerVel.y = 0;
    this.lastSpaceTapMs = 0;
    this.lastTouchJumpTapMs = 0;
    this.touchCrouchActive = false;
    if (next && this.onGround) {
      this.playerPos.y += 0.35;
      this.prevPlayerPos.y = this.playerPos.y;
      this.onGround = false;
    }
    soundEngine.playUiClick(next ? 1.22 : 0.88, 0.1);
    this.showToast(
      next
        ? 'Fly enabled · Jump up · Down/C descend · Double-tap Jump to land'
        : 'Fly disabled',
      2.8
    );
    this.emitHud();
  }

  public setCreativeMode(enabled?: boolean): void {
    const next = enabled !== undefined ? enabled : !this.isCreative;
    this.isCreative = next;
    this.creativeBreakCooldown = 0;
    if (next) {
      this.canFly = true;
      this.health = this.maxHealth;
      this.hunger = this.maxHunger;
      this.drownTimer = 0;
      this.lastAirBubbles = 10;
      this.fireDamageTimer = 0;
      this.starveTimer = 0;
      this.regenTimer = 0;
      this.sprintExhaustTimer = 0;
      this.trackingFall = false;
      soundEngine.playUiClick(1.3, 0.1);
      this.showToast(
        'Creative Mode ON · Instant break · Infinite items · Double-tap Jump to fly',
        3.2
      );
    } else {
      this.canFly = false;
      this.isFlying = false;
      this.playerVel.y = Math.min(0, this.playerVel.y);
      this.touchCrouchActive = false;
      soundEngine.playUiClick(0.86, 0.1);
      this.showToast('Survival Mode ON', 2.2);
    }
    this.emitHud();
  }

  public setTimePreset(preset: TimePreset): void {
    const map: Record<TimePreset, { progress: number; label: string }> = {
      day: { progress: 0.26, label: 'Day' },
      sunrise: { progress: 0.03, label: 'Sunrise' },
      night: { progress: 0.67, label: 'Night' },
      midnight: { progress: 0.75, label: 'Midnight' },
    };
    const target = map[preset];
    this.dayElapsed = DAY_DURATION_SECONDS * target.progress;
    this.updateDaySky(target.progress);
    soundEngine.playUiClick(1.1, 0.1);
    this.showToast(`Time set to ${target.label}`, 2.2);
  }

  public setWeather(weather: WeatherType): void {
    this.weather = weather;
    if (weather === 'thunder') {
      this.lightningFlash = 0.95;
      this.lightningTimer = 4.2 + Math.random() * 4.0;
      soundEngine.playThunder();
      this.showToast('Weather set to Thunder', 2.4);
    } else if (weather === 'rain') {
      this.lightningFlash = 0;
      soundEngine.playUiClick(0.95, 0.1);
      this.showToast('Weather set to Rain', 2.2);
    } else {
      this.lightningFlash = 0;
      soundEngine.setRainLevel(0);
      soundEngine.playUiClick(1.15, 0.1);
      this.showToast('Weather set to Clear', 2.2);
    }
  }

  private updateRain(dt: number): void {
    const activeTarget = this.weather === 'clear' || this.mode === 'title' ? 0 : 1;
    this.weatherIntensity = THREE.MathUtils.damp(
      this.weatherIntensity,
      activeTarget,
      activeTarget > this.weatherIntensity ? 2.6 : 2.0,
      dt
    );

    if (this.mode === 'title' || this.weatherIntensity <= 0.01) {
      soundEngine.setRainLevel(0);
    } else {
      soundEngine.setRainLevel(
        this.weatherIntensity * (this.weather === 'thunder' ? 1.0 : 0.7)
      );
    }

    if (this.weather === 'thunder' && this.mode !== 'title') {
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) {
        this.lightningFlash = 1.0;
        this.lightningTimer = 4.5 + Math.random() * 5.0;
        this.spawnLightningBolt();
        soundEngine.playThunder();
      }
    }
    if (this.lightningBoltTimer > 0) {
      this.lightningBoltTimer -= dt;
      if (this.lightningBoltTimer <= 0 && this.lightningBoltMesh) {
        this.lightningBoltMesh.visible = false;
      }
    }
    if (this.lightningFlash > 0) {
      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 2.8);
    }

    if (!this.rainLines || !this.rainMat) return;
    if (this.weatherIntensity <= 0.02 || this.mode === 'title') {
      this.rainLines.visible = false;
      for (let i = 0; i < this.rainRipples.length; i++) {
        const r = this.rainRipples[i];
        r.active = false;
        r.mesh.visible = false;
      }
      return;
    }

    this.rainLines.visible = true;
    const isThunder = this.weather === 'thunder';
    this.rainMat.opacity = this.weatherIntensity * (isThunder ? 0.68 : 0.5);
    const fallSpeed = isThunder ? 28 : 21;
    const slant = isThunder ? 0.24 : 0.09;
    const streakLen = isThunder ? 0.95 : 0.72;
    const drawCount = isThunder ? RAIN_COUNT : 300;

    const attr = this.rainLines.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    const cx = this.camera.position.x;
    const cy = this.camera.position.y;
    const cz = this.camera.position.z;
    const halfXZ = RAIN_SPAN_XZ * 0.5;
    const halfY = RAIN_SPAN_Y * 0.5;

    for (let i = 0; i < drawCount; i++) {
      const oi = i * 3;
      let ox = this.rainOffsets[oi];
      let oy = this.rainOffsets[oi + 1] - fallSpeed * dt;
      let oz = this.rainOffsets[oi + 2] + slant * fallSpeed * dt * 0.22;

      if (oy < 0) oy += RAIN_SPAN_Y;
      if (ox > halfXZ) ox -= RAIN_SPAN_XZ;
      if (ox < -halfXZ) ox += RAIN_SPAN_XZ;
      if (oz > halfXZ) oz -= RAIN_SPAN_XZ;
      if (oz < -halfXZ) oz += RAIN_SPAN_XZ;

      this.rainOffsets[oi] = ox;
      this.rainOffsets[oi + 1] = oy;
      this.rainOffsets[oi + 2] = oz;

      const x = cx + ox;
      const y = cy + oy - halfY;
      const z = cz + oz;
      const vi = i * 6;
      arr[vi] = x;
      arr[vi + 1] = y;
      arr[vi + 2] = z;
      arr[vi + 3] = x - slant * streakLen * 0.4;
      arr[vi + 4] = y + streakLen;
      arr[vi + 5] = z - slant * streakLen;
    }
    this.rainLines.geometry.setDrawRange(0, drawCount * 2);
    attr.needsUpdate = true;

    // Smooth animated expanding raindrop ripples on nearby ground & water surfaces
    this.rainRippleSpawnAccum += dt * (isThunder ? 46 : 32) * this.weatherIntensity;
    while (this.rainRippleSpawnAccum >= 1) {
      this.rainRippleSpawnAccum -= 1;
      const slot = this.rainRipples.find((r) => !r.active);
      if (!slot) break;
      const rx = cx + (Math.random() - 0.5) * 26;
      const rz = cz + (Math.random() - 0.5) * 26;
      const bx = Math.floor(rx);
      const bz = Math.floor(rz);
      const surfY = this.world.getSurfaceY(rx, rz);
      const blkBelow = this.world.getBlock(bx, Math.floor(surfY - 0.2), bz);
      const isWater =
        blkBelow === BlockId.WATER ||
        this.world.getBlock(bx, Math.floor(surfY), bz) === BlockId.WATER;
      const ry = isWater ? Math.floor(surfY) + 0.03 : surfY + 0.03;
      slot.active = true;
      slot.age = 0;
      slot.life = 0.65 + Math.random() * 0.42;
      slot.maxScale = isWater ? 1.1 + Math.random() * 0.55 : 0.62 + Math.random() * 0.35;
      slot.mesh.position.set(rx, ry, rz);
      slot.mesh.scale.setScalar(0.12);
      slot.mesh.visible = true;
    }

    for (let i = 0; i < this.rainRipples.length; i++) {
      const r = this.rainRipples[i];
      if (!r.active) continue;
      r.age += dt;
      if (r.age >= r.life) {
        r.active = false;
        r.mesh.visible = false;
        continue;
      }
      const p = r.age / r.life;
      const easeOut = 1 - (1 - p) * (1 - p);
      r.mesh.scale.setScalar(0.12 + easeOut * r.maxScale);
      const fade = Math.sin(p * Math.PI);
      r.mat.opacity = fade * this.weatherIntensity * (isThunder ? 0.58 : 0.44);
    }
  }

  public teleportToBiome(biome: BiomeType): { x: number; y: number; z: number } {
    const dest = this.world.findBiomeLocation(
      biome,
      this.playerPos.x,
      this.playerPos.z
    );
    this.playerPos.set(dest.x, dest.y, dest.z);
    this.prevPlayerPos.set(dest.x, dest.y, dest.z);
    this.physicsAccum = 0;
    this.playerVel.set(0, 0, 0);
    this.onGround = false;
    this.clearAllChunkMeshes();
    const pcx = Math.floor(dest.x / CHUNK_SIZE);
    const pcz = Math.floor(dest.z / CHUNK_SIZE);
    this.updateChunkStreaming(pcx, pcz, true);
    // Re-evaluate exact surface height once chunk terrain is guaranteed built
    const safeY = this.world.getSurfaceY(dest.x, dest.z) + 0.15;
    this.playerPos.y = safeY;
    this.prevPlayerPos.y = safeY;
    this.freeCamPos.set(dest.x, safeY + 2.4, dest.z + 3.5);
    soundEngine.playTeleport();
    this.emitHud();
    return { x: Math.floor(dest.x), y: Math.floor(safeY), z: Math.floor(dest.z) };
  }

  public teleportToSettlement(
    type: SettlementType
  ): { x: number; y: number; z: number } {
    const dest = this.world.findSettlementLocation(
      type,
      this.playerPos.x,
      this.playerPos.z
    );
    this.playerPos.set(dest.x, dest.y, dest.z);
    this.prevPlayerPos.set(dest.x, dest.y, dest.z);
    this.physicsAccum = 0;
    this.playerVel.set(0, 0, 0);
    this.onGround = false;
    this.clearAllChunkMeshes();
    const pcx = Math.floor(dest.x / CHUNK_SIZE);
    const pcz = Math.floor(dest.z / CHUNK_SIZE);
    this.updateChunkStreaming(pcx, pcz, true);
    const safeY = this.world.getSurfaceY(dest.x, dest.z) + 0.25;
    this.playerPos.y = safeY;
    this.prevPlayerPos.y = safeY;
    this.freeCamPos.set(dest.x, safeY + 3.0, dest.z + 5.0);
    soundEngine.playTeleport();
    const label =
      type === 'modern_village'
        ? 'Modern Village'
        : type === 'castle'
          ? 'Medieval Castle'
          : type === 'windmill'
            ? 'Medieval Windmill'
            : type === 'pyramid'
              ? 'Desert Pyramid'
              : type === 'tower'
                ? 'Watchtower Outpost'
                : type === 'tavern'
                  ? 'Medieval Tavern'
                  : type === 'shrine'
                    ? 'Ancient Shrine'
                    : 'Village';
    this.showToast(`Teleported to ${label}!`, 2.4);
    this.emitHud();
    return { x: Math.floor(dest.x), y: Math.floor(safeY), z: Math.floor(dest.z) };
  }

  public dropHeldItem(entireStack = false): void {
    const dropped = this.inventory.dropHeldItem(entireStack);
    if (!dropped) return;
    const def = ITEM_DEFS[dropped.itemId];
    soundEngine.playItemPop(0);

    const dirX = -Math.sin(this.yaw) * Math.cos(this.pitch);
    const dirY = -Math.sin(this.pitch);
    const dirZ = -Math.cos(this.yaw) * Math.cos(this.pitch);
    const horizSpeed = 3.8;
    const ox = this.playerPos.x + dirX * 0.48;
    const oy = this.playerPos.y + this.eyeHeight - 0.34;
    const oz = this.playerPos.z + dirZ * 0.48;
    const vx = dirX * horizSpeed + this.playerVel.x * 0.25 + (Math.random() - 0.5) * 0.35;
    const vy = Math.max(1.3, 2.35 + dirY * 1.4);
    const vz = dirZ * horizSpeed + this.playerVel.z * 0.25 + (Math.random() - 0.5) * 0.35;

    this.spawnDroppedItem(dropped.itemId, dropped.count, ox, oy, oz, vx, vy, vz, false);
    if (this.bbs?.recordingReplay) {
      this.bbs.recordDropEvent(dropped.itemId, dropped.count, ox, oy, oz, vx, vy, vz);
    }

    this.swingTimer = 0.7;
    this.refreshHeldModel(true);
    const suffix = dropped.count > 1 ? ` ×${dropped.count}` : '';
    this.showToast(`Dropped ${def?.name ?? dropped.itemId}${suffix}`, 1.2);
    this.emitHud();
  }

  public giveItem(itemId: ItemId, count?: number): void {
    const def = ITEM_DEFS[itemId];
    if (!def) return;
    const qty = count ?? (def.maxStack === 1 ? 1 : 64);
    const added = this.inventory.addItem(itemId, qty);
    soundEngine.playItemPop(0);
    this.refreshHeldModel(true);
    if (added > 0) {
      this.showToast(`Received ${def.name}${added > 1 ? ` ×${added}` : ''}`, 2.0);
    } else {
      this.showToast('Inventory is full!', 1.8);
    }
    this.emitHud();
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
    if (this.mode !== 'playing' || this.activeStation !== null || this.tradingVillager) return;
    if (e.target !== this.renderer.domElement) return;
    if (this.isTouchMouseBlocked(e)) return;
    if (this.boneGizmoDragging || (this.boneGizmo?.enabled && this.boneGizmo.axis !== null)) return;
    if (this.builder?.open && this.builder.isGizmoActive()) return;

    this.mouseDownScreenX = e.clientX;
    this.mouseDownScreenY = e.clientY;

    const canvas = this.renderer.domElement;
    const isLocked = document.pointerLockElement === canvas;
    const bbsOpenNoRec = Boolean(this.bbs?.open && !this.bbs.recordingReplay);
    const builderOpen = Boolean(this.builder?.open);
    const studioNoLock = bbsOpenNoRec || builderOpen;

    if (!isLocked) {
      const isFinePointer = window.matchMedia?.('(pointer: fine)').matches ?? true;
      // Avoid locking the pointer when interacting with BBS or Builder Studio gizmos
      if (isFinePointer && !this.isMobileDevice && !studioNoLock) {
        this.requestPointerLock();
      }
      if (e.button === 0) {
        if (builderOpen && this.builder.inputMode === 'draw' && !this.builder.isGizmoActive()) {
          this.builderMouseDrawing = true;
          this.draggingLook = false;
          this.builder.beginStroke();
          this.builder.strokeAtClient(e.clientX, e.clientY);
          return;
        }
        this.draggingLook = true;
        this.lastDragX = e.clientX;
        this.lastDragY = e.clientY;
        this.mouseLeftDown = !studioNoLock;
        if (!studioNoLock) {
          this.swingTimer = 0.85;
        }
      } else if (e.button === 2 && !studioNoLock) {
        this.mouseRightJustPressed = true;
      } else if (e.button === 2 && builderOpen) {
        this.builder.undo();
      }
      return;
    }

    if (e.button === 0) {
      this.mouseLeftDown = true;
      this.swingTimer = 0.85;
    } else if (e.button === 2) {
      this.mouseRightJustPressed = true;
    }
  }

  private handleMouseUp(e: MouseEvent): void {
    if (e.button === 0) {
      if (this.builderMouseDrawing) {
        this.builderMouseDrawing = false;
        this.builder?.endStroke();
        this.mouseLeftDown = false;
        this.draggingLook = false;
        return;
      }
      const moved = Math.hypot(e.clientX - this.mouseDownScreenX, e.clientY - this.mouseDownScreenY);
      if (
        moved < 6 &&
        this.mode === 'playing' &&
        this.builder?.open &&
        !this.builder.gizmoDragging &&
        this.builder.inputMode === 'draw'
      ) {
        this.builder.applyPrimaryActionAtCursor(false);
      } else if (
        moved < 6 &&
        this.mode === 'playing' &&
        this.bbs?.open &&
        !this.bbs.recordingReplay &&
        !this.boneGizmoDragging
      ) {
        this.tryPickActorBoneAtClient(e.clientX, e.clientY);
      }
      this.mouseLeftDown = false;
      this.draggingLook = false;
      if (!this.touchMineDown) {
        this.miningProgress = 0;
        this.crackBox.visible = false;
      }
    }
  }

  private tryPickActorBoneAtClient(clientX: number, clientY: number): boolean {
    if (!this.bbs) return false;
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;
    this.bonePointerNdc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    this.boneRaycaster.setFromCamera(this.bonePointerNdc, this.camera);
    const actorMeshes = this.bbs.getAllActorRaycastMeshes();
    const propMeshes = this.bbs.getAllPropRaycastMeshes();
    const meshes = [...actorMeshes, ...propMeshes];
    if (meshes.length === 0) return false;
    const hits = this.boneRaycaster.intersectObjects(meshes, false);
    if (hits.length === 0) return false;
    const hitObj = hits[0].object;
    const propId = hitObj.userData?.bbsPropId as string | undefined;
    if (propId) {
      this.bbs.selectProp(propId);
      if (this.bbs.activeTab !== 'props') {
        this.bbs.setTab('props');
      }
      this.syncBoneGizmo();
      const pName = this.bbs.getSelectedProp()?.name ?? 'Prop';
      this.showToast(`Selected ${pName}`, 1.2);
      return true;
    }
    const actorId = hitObj.userData?.bbsActorId as string | undefined;
    const bone = hitObj.userData?.bbsBone as BbsBoneId | undefined;
    if (!actorId || !bone) return false;
    this.bbs.selectActor(actorId);
    this.bbs.setSelectedBone(bone);
    if (this.bbs.activeTab !== 'animation') {
      this.bbs.setTab('animation');
    }
    this.syncBoneGizmo();
    this.showToast(`Selected ${bone}`, 1.2);
    return true;
  }

  private syncLookAngles(yaw: number, pitch: number): void {
    this.yaw = yaw;
    this.pitch = pitch;
    this.targetYaw = yaw;
    this.targetPitch = pitch;
  }

  private handleBuilderTouchStart(e: TouchEvent): void {
    if (this.mode !== 'playing' || !this.builder?.open) return;
    if (e.target !== this.renderer.domElement) return;
    if (this.builder.isGizmoActive()) return;
    if (this.builderTouchId !== null) return;
    const t = e.changedTouches[0];
    if (!t) return;
    this.notifyTouchActivity();
    this.builderTouchId = t.identifier;
    this.builderTouchLastX = t.clientX;
    this.builderTouchLastY = t.clientY;
    if (this.builder.inputMode === 'draw') {
      this.builderTouchMode = 'draw';
      this.builder.beginStroke();
      this.builder.strokeAtClient(t.clientX, t.clientY);
    } else {
      this.builderTouchMode = 'look';
    }
    if (e.cancelable) e.preventDefault();
  }

  private handleBuilderTouchMove(e: TouchEvent): void {
    if (this.builderTouchId === null || !this.builder?.open) return;
    if (this.builder.isGizmoActive()) {
      if (this.builderTouchMode === 'draw') this.builder.endStroke();
      this.builderTouchId = null;
      this.builderTouchMode = 'none';
      return;
    }
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier !== this.builderTouchId) continue;
      this.notifyTouchActivity();
      if (this.builderTouchMode === 'draw') {
        this.builder.strokeAtClient(t.clientX, t.clientY);
      } else if (this.builderTouchMode === 'look') {
        const rawDx = t.clientX - this.builderTouchLastX;
        const rawDy = t.clientY - this.builderTouchLastY;
        this.builderTouchLastX = t.clientX;
        this.builderTouchLastY = t.clientY;
        const dx = this.rotatedLandscape ? rawDy : rawDx;
        const dy = this.rotatedLandscape ? -rawDx : rawDy;
        this.addLookDelta(dx, dy);
      }
      if (e.cancelable) e.preventDefault();
      break;
    }
  }

  private handleBuilderTouchEnd(e: TouchEvent): void {
    if (this.builderTouchId === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier !== this.builderTouchId) continue;
      if (this.builderTouchMode === 'draw') {
        this.builder?.endStroke();
      }
      this.builderTouchId = null;
      this.builderTouchMode = 'none';
      break;
    }
  }

  private handleMouseMove(e: MouseEvent): void {
    if (this.mode !== 'playing') return;
    if (this.builderMouseDrawing && this.builder?.open) {
      if (this.builder.isGizmoActive()) {
        this.builderMouseDrawing = false;
        this.builder.endStroke();
        return;
      }
      this.builder.strokeAtClient(e.clientX, e.clientY);
      return;
    }
    if (this.isTouchMouseBlocked(e)) return;
    if (this.boneGizmoDragging) return;

    const sens = this.settings.lookSensitivity;
    const canvas = this.renderer.domElement;
    const isLocked = document.pointerLockElement === canvas;

    const ySign = this.settings.invertY ? -1 : 1;

    if (isLocked) {
      if (Math.abs(e.movementX) > 150 || Math.abs(e.movementY) > 150) return;
      const mx = THREE.MathUtils.clamp(e.movementX, -65, 65);
      const my = THREE.MathUtils.clamp(e.movementY, -65, 65);
      const nextYaw = this.yaw - mx * 0.0022 * sens;
      const nextPitch = Math.max(
        -Math.PI / 2 + 0.04,
        Math.min(Math.PI / 2 - 0.04, this.pitch - my * 0.0022 * sens * ySign)
      );
      this.syncLookAngles(nextYaw, nextPitch);
    } else if (this.draggingLook) {
      const rawDx = e.clientX - this.lastDragX;
      const rawDy = e.clientY - this.lastDragY;
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
      const dx = THREE.MathUtils.clamp(this.rotatedLandscape ? rawDy : rawDx, -65, 65);
      const dy = THREE.MathUtils.clamp(this.rotatedLandscape ? -rawDx : rawDy, -65, 65);
      const nextYaw = this.yaw - dx * 0.004 * sens;
      const nextPitch = Math.max(
        -Math.PI / 2 + 0.04,
        Math.min(Math.PI / 2 - 0.04, this.pitch - dy * 0.004 * sens * ySign)
      );
      this.syncLookAngles(nextYaw, nextPitch);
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
    // Filter tiny capacitive touch micro-jitter so camera never vibrates when holding thumb still
    const fx = Math.abs(dx) < 0.45 ? 0 : dx;
    const fy = Math.abs(dy) < 0.45 ? 0 : dy;
    if (fx === 0 && fy === 0) return;
    const sens = this.settings.lookSensitivity;
    const ySign = this.settings.invertY ? -1 : 1;
    const cx = THREE.MathUtils.clamp(fx, -60, 60);
    const cy = THREE.MathUtils.clamp(fy, -60, 60);
    const nextYaw = this.yaw - cx * 0.0046 * sens;
    const nextPitch = Math.max(
      -Math.PI / 2 + 0.04,
      Math.min(Math.PI / 2 - 0.04, this.pitch - cy * 0.0040 * sens * ySign)
    );
    this.syncLookAngles(nextYaw, nextPitch);
  }

  public setTouchMine(active: boolean): void {
    this.notifyTouchActivity();
    if (active && !this.touchMineDown && this.mode === 'playing') {
      this.swingTimer = 0.85;
    }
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
      if (this.canFly) {
        const now = performance.now();
        if (now - this.lastTouchJumpTapMs < 320) {
          this.lastTouchJumpTapMs = 0;
          this.isFlying = !this.isFlying;
          this.playerVel.y = 0;
          this.touchCrouchActive = false;
          if (this.isFlying && this.onGround) {
            this.playerPos.y += 0.25;
            this.onGround = false;
          }
          soundEngine.playUiClick(this.isFlying ? 1.25 : 0.85, 0.08);
          this.emitHud();
          this.touchJumpHeld = active;
          return;
        }
        this.lastTouchJumpTapMs = now;
      }
      this.jumpBuffer = 0.14;
    }
    this.touchJumpHeld = active;
  }

  public setTouchCrouch(active: boolean): void {
    this.notifyTouchActivity();
    this.touchCrouchActive = active;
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

  public showToast(msg: string, duration = 2.6): void {
    this.statusToast = msg;
    this.statusToastTimer = duration;
    this.emitHud();
  }

  public openCraftingTable(): void {
    if (this.mode !== 'playing') return;
    soundEngine.playUiClick();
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
      this.dayElapsed = DAY_DURATION_SECONDS * 0.18;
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
    this.touchCrouchActive = false;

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

  public cyclePovMode(): void {
    if (this.povMode === 'first') {
      this.povMode = 'third_back';
      this.showToast('Camera: Third Person Back', 1.6);
    } else if (this.povMode === 'third_back') {
      this.povMode = 'third_front';
      this.showToast('Camera: Third Person Front', 1.6);
    } else {
      this.povMode = 'first';
      this.showToast('Camera: First Person', 1.6);
    }
    soundEngine.playUiClick();
    this.emitHud();
  }

  public playEmote(emote: M2eEmote): void {
    const horizSpeed = Math.hypot(this.playerVel.x, this.playerVel.z);
    if ((emote.emoteType ?? 'idle') === 'idle' && (horizSpeed > 0.35 || !this.onGround)) {
      this.showToast(`Stand still to perform "${emote.name}" (Idle Emote)`, 2.2);
      return;
    }
    this.stopEmote();
    this.activeEmote = emote;
    this.activeEmoteTime = 0;
    if (this.steveRig && emote.props?.length) {
      for (const p of emote.props) {
        let geo: THREE.BufferGeometry;
        if (p.kind === 'pyramid') {
          const cone = new THREE.ConeGeometry(0.28, 0.45, 4);
          cone.rotateY(Math.PI / 4);
          geo = cone;
        } else if (p.kind === 'item') {
          geo = new THREE.BoxGeometry(0.36, 0.36, 0.06);
        } else {
          geo = new THREE.BoxGeometry(0.42, 0.42, 0.42);
        }
        let tex: THREE.Texture | null = null;
        let iconUrl: string | null = null;
        if (p.itemId) iconUrl = getItemIconDataUrl(p.itemId);
        else if (p.blockId !== undefined) {
          const drop = BLOCK_DEFS[p.blockId]?.dropItem;
          if (drop) iconUrl = getItemIconDataUrl(drop);
        }
        if (iconUrl) {
          const img = new Image();
          tex = new THREE.Texture(img);
          tex.magFilter = THREE.NearestFilter;
          tex.minFilter = THREE.NearestFilter;
          tex.colorSpace = THREE.SRGBColorSpace;
          img.onload = () => {
            if (tex) tex.needsUpdate = true;
          };
          img.src = iconUrl;
        }
        const mat = new THREE.MeshStandardMaterial({
          color: tex ? 0xffffff : new THREE.Color(p.color || '#F2B138'),
          map: tex ?? undefined,
          transparent: Boolean(tex && p.kind === 'item'),
          alphaTest: tex && p.kind === 'item' ? 0.1 : 0,
          roughness: 0.72,
          metalness: 0.06,
        });
        const mesh = new THREE.Mesh(geo, mat);
        const parent =
          p.parentBone === 'root'
            ? this.steveRig.root
            : this.steveRig.getBonePivot(p.parentBone, 'rotate');
        parent.add(mesh);
        this.activeEmotePropMeshes.set(p.id, mesh);
      }
    }
    if (this.povMode === 'first') {
      this.povMode = 'third_front';
    }
    this.emitHud();
    this.showToast(`Emote: ${emote.name}`, 2.0);
  }

  public stopEmote(): void {
    this.activeEmote = null;
    this.activeEmoteTime = 0;
    for (const mesh of this.activeEmotePropMeshes.values()) {
      mesh.parent?.remove(mesh);
      mesh.geometry.dispose();
      const mat = mesh.material as THREE.MeshStandardMaterial;
      mat.map?.dispose();
      mat.dispose();
    }
    this.activeEmotePropMeshes.clear();
  }

  public selectHotbarSlot(index: number): void {
    const next = Math.max(0, Math.min(8, index));
    if (this.mode === 'playing' && next !== this.inventory.selectedHotbarIndex) {
      soundEngine.playHotbarClick();
    }
    this.inventory.selectedHotbarIndex = next;
    this.refreshHeldModel();
    this.emitHud();
  }

  public handleInventorySlotClick(
    zone: 'hotbar' | 'bag' | 'craft' | 'armor' | 'chest',
    index: number,
    rightClick: boolean
  ): void {
    const prevCursorItem = this.inventory.cursor?.itemId ?? null;
    const prevCursorCount = this.inventory.cursor?.count ?? 0;
    const prevArmorItem =
      zone === 'armor' ? this.inventory.armor[index]?.itemId ?? null : null;

    this.inventory.clickSlot(
      zone,
      index,
      rightClick,
      this.activeChestSlots ?? undefined
    );

    const nextCursorItem = this.inventory.cursor?.itemId ?? null;
    const nextCursorCount = this.inventory.cursor?.count ?? 0;
    const nextArmorItem =
      zone === 'armor' ? this.inventory.armor[index]?.itemId ?? null : null;

    if (zone === 'armor' && nextArmorItem && nextArmorItem !== prevArmorItem) {
      soundEngine.playArmorEquip();
    } else if (
      nextCursorItem !== prevCursorItem ||
      nextCursorCount !== prevCursorCount
    ) {
      soundEngine.playSlotClick(Boolean(nextCursorItem));
    }

    this.refreshHeldModel();
    this.emitHud();
  }

  public handleTakeAllChest(): void {
    if (!this.activeChestSlots) return;
    const moved = this.inventory.transferAllFromChest(this.activeChestSlots);
    if (moved > 0) {
      soundEngine.playItemPop();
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

  private refreshHeldModel(force = false): void {
    const held = this.inventory.getHeldItem();
    this.steveRig?.setHeldItem(held, this.atlasTexture, force);
    const key = held ? held.itemId : 'empty';
    if (!force && key === this.heldKey && this.heldMesh) return;
    this.heldKey = key;
    if (this.heldMesh) {
      this.handPivot.remove(this.heldMesh);
      this.disposeObject3D(this.heldMesh);
      this.heldMesh = null;
    }
    this.heldMesh = buildHeldItemMesh(
      held,
      this.atlasTexture,
      this.steveRig?.skinTexture
    );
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

  private clearDroppedItems(onlyReplay = false): void {
    const kept: DroppedItemEntity[] = [];
    for (const item of this.droppedItems) {
      if (onlyReplay && !item.isReplayItem) {
        kept.push(item);
        continue;
      }
      this.scene.remove(item.root);
      this.disposeObject3D(item.root);
    }
    this.droppedItems = kept;
  }

  private spawnDroppedItem(
    itemId: ItemId,
    count: number,
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    isReplayItem: boolean
  ): void {
    const def = ITEM_DEFS[itemId];
    if (!def) return;

    // Enforce pool caps so FPS stays rock-solid
    const maxOfKind = isReplayItem ? 32 : 48;
    let sameKindCount = 0;
    let oldestIdx = -1;
    for (let i = 0; i < this.droppedItems.length; i++) {
      if (this.droppedItems[i].isReplayItem === isReplayItem) {
        sameKindCount++;
        if (oldestIdx === -1) oldestIdx = i;
      }
    }
    if (sameKindCount >= maxOfKind && oldestIdx !== -1) {
      const removed = this.droppedItems.splice(oldestIdx, 1)[0];
      this.scene.remove(removed.root);
      this.disposeObject3D(removed.root);
    }

    const root = new THREE.Group();
    const spinPivot = new THREE.Group();
    const mesh = buildHeldItemMesh({ itemId, count: 1 }, this.atlasTexture);
    const isBlockItem = def.placeBlock !== undefined;
    const itemScale = isBlockItem ? 0.34 : 0.44;
    mesh.scale.setScalar(itemScale);
    mesh.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = !this.isSoftwareGl && this.settings.shadows;
      }
    });
    spinPivot.add(mesh);
    root.add(spinPivot);
    root.position.set(x, y, z);
    this.scene.add(root);

    this.droppedItems.push({
      root,
      spinPivot,
      itemId,
      count,
      pos: new THREE.Vector3(x, y, z),
      vel: new THREE.Vector3(vx, vy, vz),
      age: 0,
      pickupDelay: isReplayItem ? 9999 : 1.65,
      bobOffset: Math.random() * Math.PI * 2,
      isReplayItem,
      onGround: false,
    });
  }

  private isSolidAt(bx: number, by: number, bz: number): boolean {
    return Boolean(BLOCK_DEFS[this.world.getBlock(bx, by, bz)]?.solid);
  }

  private updateDroppedItems(dt: number, elapsedSec: number): void {
    if (this.droppedItems.length === 0) return;
    const alive: DroppedItemEntity[] = [];
    const restHeight = 0.24;

    for (const item of this.droppedItems) {
      item.age += dt;

      // Apply gravity and simple voxel collision so items land right on top of the floor
      if (!item.onGround) {
        item.vel.y -= 18 * dt;
        const nextX = item.pos.x + item.vel.x * dt;
        const nextZ = item.pos.z + item.vel.z * dt;
        if (this.isSolidAt(Math.floor(nextX), Math.floor(item.pos.y), Math.floor(item.pos.z))) {
          item.vel.x *= -0.25;
        } else {
          item.pos.x = nextX;
        }
        if (this.isSolidAt(Math.floor(item.pos.x), Math.floor(item.pos.y), Math.floor(nextZ))) {
          item.vel.z *= -0.25;
        } else {
          item.pos.z = nextZ;
        }

        const nextY = item.pos.y + item.vel.y * dt;
        const belowBlockY = Math.floor(nextY - restHeight);
        if (
          item.vel.y <= 0 &&
          this.isSolidAt(Math.floor(item.pos.x), belowBlockY, Math.floor(item.pos.z))
        ) {
          item.pos.y = belowBlockY + 1 + restHeight;
          if (Math.abs(item.vel.y) > 2.2) {
            item.vel.y *= -0.3;
            item.vel.x *= 0.55;
            item.vel.z *= 0.55;
          } else {
            item.vel.set(0, 0, 0);
            item.onGround = true;
          }
        } else {
          item.pos.y = Math.max(0.5, nextY);
          item.vel.x *= Math.pow(0.85, dt * 10);
          item.vel.z *= Math.pow(0.85, dt * 10);
        }
      } else {
        // Re-wake if the floor block underneath gets broken
        const supportY = Math.floor(item.pos.y - restHeight - 0.08);
        if (!this.isSolidAt(Math.floor(item.pos.x), supportY, Math.floor(item.pos.z))) {
          item.onGround = false;
        }
      }

      // Gentle Minecraft bob & Y spin when resting on the floor
      const bob = item.onGround ? Math.sin(elapsedSec * 3.1 + item.bobOffset) * 0.065 : 0;
      item.root.position.set(item.pos.x, item.pos.y + bob, item.pos.z);
      item.spinPivot.rotation.y += dt * 1.65;

      // Auto-collect live player drops when walking close after pickup grace delay
      if (!item.isReplayItem && item.age >= item.pickupDelay && this.mode === 'playing') {
        const dx = item.pos.x - this.playerPos.x;
        const dy = item.pos.y - (this.playerPos.y + 0.9);
        const dz = item.pos.z - this.playerPos.z;
        if (dx * dx + dy * dy + dz * dz < 1.75) {
          const added = this.inventory.addItem(item.itemId, item.count);
          if (added > 0) {
            soundEngine.playItemPop(0.18);
            this.refreshHeldModel(true);
            this.emitHud();
            const leftover = item.count - added;
            if (leftover <= 0) {
              this.scene.remove(item.root);
              this.disposeObject3D(item.root);
              continue;
            }
            item.count = leftover;
          }
        }
      }

      alive.push(item);
    }

    this.droppedItems = alive;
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
    this.lastElapsedSec = elapsedSec;
    const flicker =
      0.85 + Math.sin(elapsedSec * 11) * 0.12 + Math.cos(elapsedSec * 17) * 0.08;
    this.campfireRig.flameMesh.scale.set(1, flicker, 1);
    this.campfireRig.fireLight.intensity = 2.1 * flicker;

    this.updateParticles(dt);
    this.updateRain(dt);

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
      this.steveRig.root.visible = false;
      this.highlightBox.visible = false;
      this.crackBox.visible = false;
      this.updateDaySky(0.28);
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

    this.handPivot.visible = this.povMode === 'first';
    this.steveRig.root.visible = this.povMode !== 'first';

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

    if (this.mode === 'playing' && this.bbs?.open && this.bbs.activeProject.overrideTimeOfDay) {
      this.updateDaySky(this.bbs.activeProject.timeOfDay);
    } else {
      const dayProgress =
        (this.dayElapsed % DAY_DURATION_SECONDS) / DAY_DURATION_SECONDS;
      this.updateDaySky(dayProgress);
    }

    // Look angles are applied directly 1:1 on input so camera rotation is crisp and jitter-free
    this.targetYaw = this.yaw;
    this.targetPitch = this.pitch;

    const bbsOpen = Boolean(this.bbs?.open);
    const builderOpen = Boolean(this.builder?.open);
    const builderFreeCam = builderOpen && this.builder.freeCam;
    const bbsFreeCam = bbsOpen && this.bbs.freeCam;
    const anyFreeCam = bbsFreeCam || builderFreeCam;
    const bbsCameraPathActive =
      bbsOpen &&
      !bbsFreeCam &&
      this.bbs.activeProject.useCameraPath &&
      this.bbs.activeProject.cameraKeyframes.length > 0 &&
      !this.bbs.recordingReplay;

    this.handPivot.visible =
      this.povMode === 'first' && !anyFreeCam && !bbsCameraPathActive && !(bbsOpen && this.bbs.hideUi);
    this.steveRig.root.visible =
      this.povMode !== 'first' || anyFreeCam || bbsCameraPathActive;

    const pcx = Math.floor(this.playerPos.x / CHUNK_SIZE);
    const pcz = Math.floor(this.playerPos.z / CHUNK_SIZE);

    if (this.mode === 'playing') {
      if (anyFreeCam) {
        this.updateFreeCamMovement(dt, builderFreeCam ? this.builder.flySpeed : undefined);
        this.physicsAccum = 0;
        this.prevPlayerPos.copy(this.playerPos);
      } else {
        // Fixed-timestep physics accumulator (60 Hz) eliminates frame-delta stutter & shaking
        this.physicsAccum = Math.min(this.physicsAccum + dt, FIXED_PHYSICS_DT * 4);
        while (this.physicsAccum >= FIXED_PHYSICS_DT) {
          this.prevPlayerPos.copy(this.playerPos);
          this.updatePlayerPhysics(FIXED_PHYSICS_DT);
          this.physicsAccum -= FIXED_PHYSICS_DT;
        }
      }

      if (this.bbs?.recordingReplay) {
        const held = this.inventory.getHeldItem();
        this.bbs.samplePlayerForRecording(dt, {
          x: this.playerPos.x,
          y: this.playerPos.y,
          z: this.playerPos.z,
          yaw: this.yaw,
          pitch: this.pitch,
          horizSpeed: Math.hypot(this.playerVel.x, this.playerVel.z),
          onGround: this.onGround,
          inWater: this.isInWater,
          sprinting: this.isSprinting,
          crouching: this.isCrouching,
          flying: this.isFlying,
          swinging: this.swingTimer > 0.15,
          heldItemId: held?.itemId ?? null,
        });
      }

      const playheadMoved = this.bbs ? this.bbs.update(dt, elapsedSec) : false;

      // Track & auto-finish HD MP4/WebM timeline render exports
      if (this.renderAutoStopActive && this.bbs && this.videoRecorder && this.videoRecorder.state === 'recording') {
        const dur = Math.max(0.5, this.bbs.activeProject.duration);
        const prog = Math.min(1, this.bbs.playhead / dur);
        this.bbs.renderProgress = prog;
        this.renderProgressEmitAccum += dt;
        if (this.renderProgressEmitAccum >= 0.14) {
          this.renderProgressEmitAccum = 0;
          this.bbs.setRecordingVideo(true, prog, this.renderLabel);
        }
        if (!this.bbs.playing || this.bbs.playhead >= dur - 0.04) {
          this.renderAutoStopActive = false;
          try {
            if (typeof this.videoRecorder.requestData === 'function') {
              this.videoRecorder.requestData();
            }
          } catch {
            // ignore flush failure
          }
          try {
            this.videoRecorder.stop();
          } catch {
            this.bbs.setRecordingVideo(false, 0, '');
          }
        }
      }

      if (bbsCameraPathActive || bbsFreeCam) {
        this.highlightBox.visible = false;
        this.crackBox.visible = false;
      } else if (!bbsOpen || this.bbs.recordingReplay) {
        this.updateInteraction(dt);
      } else {
        this.highlightBox.visible = false;
        this.crackBox.visible = false;
      }

      this.updateCameraTransform(dt);
      this.syncBoneGizmo();
      this.updateDroppedItems(dt, elapsedSec);
      const mobTick = this.entityManager.update(dt, this.world, this.playerPos);
      if (mobTick.playerDamage > 0) {
        this.applyPlayerDamage(mobTick.playerDamage, mobTick.attackerName || 'Hostile Mob');
      }
      for (const exp of mobTick.explosions) {
        this.triggerExplosionAt(exp.x, exp.y, exp.z, exp.radius);
      }
      for (const ep of mobTick.enemyProjectiles) {
        this.spawnProjectile(ep.kind === 'fireball' ? 'fireball' : 'enemy_arrow', ep.origin, ep.dir, ep.damage);
      }
      this.updateProjectiles(dt);
      this.updateDimensionAtmosphere(dt);
      this.updateActiveEffects(dt);
      this.updateFishing(dt);
      if (!this.villagerSpawnChecked && this.mode === 'playing') {
        this.villagerSpawnChecked = true;
        const vy = this.world.getSurfaceY(13, 12);
        this.entityManager.ensureSpawnVillager(13.5, Math.max(WATER_Y + 1, vy), 12.5);
      }
      if (this.ridingVehicle && this.vehicleMesh) {
        this.vehicleMesh.position.set(this.playerPos.x, this.playerPos.y + 0.16, this.playerPos.z);
        this.vehicleMesh.rotation.y = this.yaw;
      }
      if (this.shieldTimer > 0) {
        this.shieldTimer = Math.max(0, this.shieldTimer - dt);
        if (this.shieldTimer <= 0) this.shieldBlocking = false;
      }
      if (this.spyglassActive && this.inventory.getHeldItem()?.itemId !== 'spyglass') {
        this.spyglassActive = false;
      }
      const streamCx = anyFreeCam ? Math.floor(this.camera.position.x / CHUNK_SIZE) : pcx;
      const streamCz = anyFreeCam ? Math.floor(this.camera.position.z / CHUNK_SIZE) : pcz;
      this.updateChunkStreaming(streamCx, streamCz);
      this.updateNearestTorchLights();
      if (builderOpen) {
        this.builder.tick(dt);
      }

      if ((bbsOpen || this.bbs?.playing) && (playheadMoved || this.bbs.recordingReplay)) {
        this.bbsUiSyncTimer += dt;
        if (this.bbsUiSyncTimer >= 0.08) {
          this.bbsUiSyncTimer = 0;
          this.bbs.emit();
        }
      }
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
    if (this.skyDome) {
      this.skyDome.position.copy(this.camera.position);
    }
    if (this.cloudGroup) {
      const drift = (this.lastElapsedSec * 1.15) % 120;
      const baseCloudX = Math.floor((this.camera.position.x - drift) / 120) * 120 + drift;
      const baseCloudZ = Math.floor(this.camera.position.z / 120) * 120;
      this.cloudGroup.position.set(baseCloudX, 44, baseCloudZ);
    }

    // Snap shadow target to 1-block grid so directional shadow edges never shimmer while walking
    const snapX = Math.round(this.playerPos.x);
    const snapZ = Math.round(this.playerPos.z);
    if (sunUp) {
      this.sunLight.position.set(
        snapX + sunDirX * 0.65,
        Math.max(8, sunDirY),
        snapZ + sunDirZ * 0.65
      );
    } else {
      this.sunLight.position.set(
        snapX + moonDirX * 0.65,
        Math.max(12, moonDirY),
        snapZ + moonDirZ * 0.65
      );
    }
    this.sunLight.target.position.set(snapX, 12, snapZ);

    let nightStarOpacity = 0;
    let sunGlowStrength = 0;
    if (progress < 0.16) {
      // Morning rise
      const t = progress / 0.16;
      _cFogTarget.copy(_cSkySunset).lerp(_cSkyMorning, t);
      _cZenithTarget.copy(_cSkySunsetZenith).lerp(_cSkyMorningZenith, t);
      _cSunGlowTarget.copy(_cSunGlowSunset).lerp(_cSunGlowDay, t);
      _cCloudTarget.copy(_cCloudSunset).lerp(_cCloudDay, t);
      sunGlowStrength = 0.8 + t * 0.2;
      this.sunLight.color.copy(_cSunSunset).lerp(_cSunWarm, t);
      this.sunLight.intensity = 1.05 + t * 0.43;
      this.hemiLight.color.copy(_cSunSunset).lerp(_cHemiSkyDay, t);
      this.hemiLight.groundColor.copy(_cHemiGndDusk).lerp(_cHemiGndDay, t);
      this.hemiLight.intensity = 0.44 + t * 0.14;
    } else if (progress < 0.50) {
      // Day (balanced slightly darker lighting)
      const t = (progress - 0.16) / 0.34;
      _cFogTarget.copy(_cSkyMorning).lerp(_cSkyNoon, t);
      _cZenithTarget.copy(_cSkyMorningZenith).lerp(_cSkyNoonZenith, t);
      _cSunGlowTarget.copy(_cSunGlowDay);
      _cCloudTarget.copy(_cCloudDay);
      sunGlowStrength = 1.0;
      this.sunLight.color.copy(_cSunWarm);
      this.sunLight.intensity = 1.48;
      this.hemiLight.color.copy(_cHemiSkyDay);
      this.hemiLight.groundColor.copy(_cHemiGndDay);
      this.hemiLight.intensity = 0.56;
    } else if (progress < 0.62) {
      // Sunset into twilight
      const t = (progress - 0.50) / 0.12;
      _cFogTarget.copy(_cSkyNoon).lerp(_cSkySunset, Math.min(1, t * 1.4));
      _cZenithTarget.copy(_cSkyNoonZenith).lerp(_cSkySunsetZenith, Math.min(1, t * 1.4));
      _cSunGlowTarget.copy(_cSunGlowDay).lerp(_cSunGlowSunset, t);
      _cCloudTarget.copy(_cCloudDay).lerp(_cCloudSunset, Math.min(1, t * 1.2));
      if (t > 0.65) {
        const dt2 = (t - 0.65) / 0.35;
        _cFogTarget.lerp(_cSkyDusk, dt2);
        _cZenithTarget.lerp(_cSkyDuskZenith, dt2);
        _cCloudTarget.lerp(_cCloudNight, dt2);
      }
      sunGlowStrength = Math.max(0, 1.0 - t * 0.85);
      this.sunLight.color.copy(_cSunWarm).lerp(_cSunSunset, t);
      this.sunLight.intensity = 1.25 - t * 0.72;
      this.hemiLight.color.copy(_cHemiSkyDay).lerp(_cHemiSkyDusk, t * 0.75);
      this.hemiLight.groundColor.copy(_cHemiGndDay).lerp(_cHemiGndDusk, t);
      this.hemiLight.intensity = 0.48 - t * 0.22;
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
      _cZenithTarget.copy(_cSkyDuskZenith).lerp(_cSkyNightZenith, nightMid);
      _cSunGlowTarget.copy(_cSunNight);
      _cCloudTarget.copy(_cCloudNight);
      sunGlowStrength = 0;
      this.sunLight.color.copy(_cSunNight);
      this.sunLight.intensity = 0.32;
      this.hemiLight.color.copy(_cHemiSkyDusk).lerp(_cHemiSkyNight, nightMid);
      this.hemiLight.groundColor.copy(_cHemiGndNight);
      this.hemiLight.intensity = 0.26;
      nightStarOpacity = 0.55 + nightMid * 0.4;
    } else {
      // Dawn
      const t = (progress - 0.90) / 0.10;
      _cFogTarget.copy(_cSkyDusk).lerp(_cSkySunset, t);
      _cZenithTarget.copy(_cSkyDuskZenith).lerp(_cSkySunsetZenith, t);
      _cSunGlowTarget.copy(_cSunGlowSunset);
      _cCloudTarget.copy(_cCloudNight).lerp(_cCloudSunset, t);
      sunGlowStrength = t * 0.75;
      this.sunLight.color.copy(_cSunDusk).lerp(_cSunSunset, t);
      this.sunLight.intensity = 0.34 + t * 0.54;
      this.hemiLight.color.copy(_cHemiSkyDusk).lerp(_cSunSunset, t * 0.5);
      this.hemiLight.groundColor.copy(_cHemiGndNight).lerp(_cHemiGndDusk, t);
      this.hemiLight.intensity = 0.26 + t * 0.18;
      nightStarOpacity = Math.max(0, (1 - t) * 0.55);
    }

    // Blend sky, clouds, fog & sunlight cleanly during rain or thunderstorm
    if (this.mode !== 'title' && this.weatherIntensity > 0.01) {
      const w = this.weatherIntensity;
      const isThunder = this.weather === 'thunder';
      _cFogTarget.lerp(isThunder ? _cSkyThunder : _cSkyRain, w * (isThunder ? 0.92 : 0.82));
      _cZenithTarget.lerp(
        isThunder ? _cSkyThunderZenith : _cSkyRainZenith,
        w * (isThunder ? 0.95 : 0.86)
      );
      _cCloudTarget.lerp(isThunder ? _cCloudThunder : _cCloudRain, w * 0.94);
      sunGlowStrength *= 1 - w * 0.96;
      this.sunLight.intensity *= 1 - w * (isThunder ? 0.72 : 0.54);
      this.hemiLight.intensity *= 1 - w * (isThunder ? 0.32 : 0.16);
      nightStarOpacity *= 1 - w;
      this.sunDisc.visible = this.sunDisc.visible && w < 0.7;
    }

    // Apply active Shader Preset & Texture Pack roughness/wet reflection tuning
    const shader = getShaderPreset(this.settings.shaderPreset);
    const texPack = getTexturePack(this.settings.texturePack);
    const daylight = Math.max(0, Math.min(1, 1 - nightStarOpacity * 1.15));
    const wetFactor = this.mode !== 'title' ? this.weatherIntensity : 0;
    const rainReflect = Math.min(1, wetFactor * (1 + shader.wetBoost));

    this.renderer.toneMappingExposure = shader.exposure * (this.settings.gamma ?? 0.76);
    if (this.renderer.domElement.style.filter !== shader.cssFilter) {
      this.renderer.domElement.style.filter = shader.cssFilter;
    }
    this.sunLight.color.multiply(new THREE.Color(shader.sunTint));
    this.sunLight.intensity *= shader.sunMult;
    this.hemiLight.intensity *= shader.hemiMult;
    if (shader.fogTint && shader.fogTintMix && shader.fogTintMix > 0) {
      _cFogTarget.lerp(new THREE.Color(shader.fogTint), shader.fogTintMix * (0.4 + daylight * 0.6));
      _cZenithTarget.lerp(new THREE.Color(shader.fogTint), shader.fogTintMix * 0.35);
    }

    // Scale IBL environment light down at night so blocks never glow in the dark!
    this.scene.environmentIntensity = Math.max(0.03, daylight * (0.40 + rainReflect * 0.25));

    // Dynamic glossy damp-surface wetness + pack roughness bias in rain
    if (this.opaqueMaterial) {
      const targetRough = Math.max(0.32, Math.min(1.0, 1.0 + texPack.roughnessBias - rainReflect * 0.44));
      this.opaqueMaterial.roughness = targetRough;
      this.opaqueMaterial.envMapIntensity = daylight * (0.36 + rainReflect * 0.56) + 0.04;
    }
    if (this.transparentMaterial) {
      const shimmer = Math.sin(this.lastElapsedSec * 2.6) * 0.03;
      this.transparentMaterial.roughness = Math.max(0.04, 0.14 - rainReflect * 0.09 + shimmer);
      this.transparentMaterial.envMapIntensity = daylight * (0.85 + rainReflect * 0.45) + 0.06;
    }
    if (this.floraMaterial) {
      this.floraMaterial.envMapIntensity = daylight * (0.22 + rainReflect * 0.18) + 0.02;
    }

    if (this.lightningFlash > 0.02) {
      const f = this.lightningFlash * this.lightningFlash;
      _cFogTarget.lerp(_cLightningFlash, f * 0.82);
      _cZenithTarget.lerp(_cLightningFlash, f * 0.68);
      _cCloudTarget.lerp(_cLightningFlash, f * 0.72);
      this.sunLight.intensity += f * 3.1;
      this.hemiLight.intensity += f * 1.5;
    }

    if (this.skyUniforms) {
      this.skyUniforms.uTopColor.value.copy(_cZenithTarget);
      this.skyUniforms.uHorizonColor.value.copy(_cFogTarget);
      this.skyUniforms.uSunDir.value.set(sunDirX, sunDirY, sunDirZ).normalize();
      this.skyUniforms.uSunColor.value.copy(_cSunGlowTarget);
      this.skyUniforms.uSunStrength.value = sunGlowStrength;
    }
    if (this.cloudMat) {
      this.cloudMat.color.copy(_cCloudTarget);
      this.cloudMat.opacity =
        wetFactor > 0.2 ? 0.94 : nightStarOpacity > 0.4 ? 0.32 : 0.8;
    }

    (this.starField.material as THREE.PointsMaterial).opacity = nightStarOpacity;
    this.starField.visible = nightStarOpacity > 0.02;

    if (this.isUnderwater) {
      _cFogTarget.set('#0a2f56');
      (this.scene.background as THREE.Color).copy(_cFogTarget);
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.copy(_cFogTarget);
        this.scene.fog.near = 1.5;
        this.scene.fog.far = 18;
      }
      return;
    }

    // Crimson dark atmosphere when inside the Nether dimension
    if (isInNetherCoords(this.playerPos.x, this.playerPos.z)) {
      _cFogTarget.set('#3A0D0E');
      _cZenithTarget.set('#1E0607');
      this.sunLight.color.set('#FF6B42');
      this.sunLight.intensity = 0.72;
      this.hemiLight.color.set('#B83D2A');
      this.hemiLight.groundColor.set('#260908');
      this.hemiLight.intensity = 0.58;
      this.sunDisc.visible = false;
      this.starField.visible = false;
      if (this.cloudMat) this.cloudMat.opacity = 0;
      if (this.skyUniforms) {
        this.skyUniforms.uTopColor.value.copy(_cZenithTarget);
        this.skyUniforms.uHorizonColor.value.copy(_cFogTarget);
        this.skyUniforms.uSunStrength.value = 0;
      }
      (this.scene.background as THREE.Color).copy(_cFogTarget);
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.copy(_cFogTarget);
        this.scene.fog.near = 6;
        this.scene.fog.far = Math.max(26, this.settings.renderDistance * CHUNK_SIZE * 0.75);
      }
      return;
    }

    // Custom Dimension Sky / Fog / Time Lock atmosphere override
    const activeCustomDim = findCustomDimensionAt(this.playerPos.x, this.playerPos.z);
    if (activeCustomDim) {
      _cFogTarget.set(activeCustomDim.fogColor || '#1E1B4B');
      _cZenithTarget.set(activeCustomDim.skyColor || '#312E81');
      const lightLevel =
        activeCustomDim.timeLock === 'day'
          ? 1.15
          : activeCustomDim.timeLock === 'sunset'
            ? 0.85
            : activeCustomDim.timeLock === 'night'
              ? 0.55
              : Math.max(0.45, Math.sin(progress * Math.PI * 2) * 0.65 + 0.65);
      this.sunLight.color.set(
        activeCustomDim.timeLock === 'sunset' ? '#FB923C' : activeCustomDim.skyColor || '#E0E7FF'
      );
      this.sunLight.intensity = lightLevel;
      this.hemiLight.color.set(activeCustomDim.skyColor || '#C7D2FE');
      this.hemiLight.groundColor.set(activeCustomDim.fogColor || '#0F172A');
      this.hemiLight.intensity = Math.max(0.45, lightLevel * 0.75);
      this.sunDisc.visible = activeCustomDim.timeLock === 'day' || activeCustomDim.timeLock === 'sunset';
      this.starField.visible = activeCustomDim.timeLock === 'night';
      if (this.cloudMat) {
        this.cloudMat.opacity = activeCustomDim.terrainStyle === 'cavern' ? 0 : 0.45;
      }
      if (this.skyUniforms) {
        this.skyUniforms.uTopColor.value.copy(_cZenithTarget);
        this.skyUniforms.uHorizonColor.value.copy(_cFogTarget);
        this.skyUniforms.uSunStrength.value = activeCustomDim.timeLock === 'night' ? 0 : 0.65;
      }
      (this.scene.background as THREE.Color).copy(_cFogTarget);
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.copy(_cFogTarget);
        const maxFar = Math.max(36, this.settings.renderDistance * CHUNK_SIZE * 1.05);
        const fogPct = Math.max(0, Math.min(100, activeCustomDim.fogPercent ?? 35)) / 100;
        this.scene.fog.near = Math.max(1.5, maxFar * 0.58 * (1 - fogPct * 0.92));
        this.scene.fog.far = Math.max(14, maxFar * (1 - fogPct * 0.84));
      }
      return;
    }

    // Custom Mod Biome sky/fog & fog percentage override when exploring custom biomes
    const activeCustomBiome = findCustomBiomeAt(this.playerPos.x, this.playerPos.z, this.world.seed);
    if (activeCustomBiome) {
      _cFogTarget.set(activeCustomBiome.fogColor || '#334155');
      _cZenithTarget.set(activeCustomBiome.skyColor || '#1E293B');
      if (this.skyUniforms) {
        this.skyUniforms.uTopColor.value.lerp(_cZenithTarget, 0.35);
        this.skyUniforms.uHorizonColor.value.lerp(_cFogTarget, 0.35);
      }
      (this.scene.background as THREE.Color).copy(_cFogTarget);
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.copy(_cFogTarget);
        const maxFar = Math.max(36, this.settings.renderDistance * CHUNK_SIZE * 1.05);
        const fogPct = Math.max(0, Math.min(100, activeCustomBiome.fogPercent ?? 35)) / 100;
        this.scene.fog.near = Math.max(1.5, maxFar * 0.58 * (1 - fogPct * 0.92));
        this.scene.fog.far = Math.max(14, maxFar * (1 - fogPct * 0.84));
      }
      return;
    }

    (this.scene.background as THREE.Color).copy(_cFogTarget);
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.color.copy(_cFogTarget);
      const farMult = shader.fogFarMult ?? 1;
      const baseFar = Math.max(42, this.settings.renderDistance * CHUNK_SIZE * 0.98 * farMult);
      const baseNear = Math.max(22, this.settings.renderDistance * CHUNK_SIZE * 0.56 * farMult);
      // Roll in moody, realistic atmospheric fog during rain & thunderstorms
      const isThunder = this.weather === 'thunder';
      const rainNear = isThunder ? 4.5 : 8.0;
      const rainFar = Math.min(baseFar, isThunder ? 28 : 38);
      this.scene.fog.near = baseNear + (rainNear - baseNear) * wetFactor;
      this.scene.fog.far = baseFar + (rainFar - baseFar) * wetFactor;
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

    // Dynamic Portal Color Tint Light (tints nearest custom portal with its portalColor!)
    if (!this.portalTintLight) {
      this.portalTintLight = new THREE.PointLight('#A855F7', 0, 18, 1.5);
      this.scene.add(this.portalTintLight);
    }
    let bestKey: string | null = null;
    let bestD2 = 225;
    for (const key of this.portalDimMap.keys()) {
      const [kx, ky, kz] = key.split(',').map(Number);
      const d2 = (kx - px) ** 2 + (ky - py) ** 2 + (kz - pz) ** 2;
      if (d2 < bestD2) {
        bestD2 = d2;
        bestKey = key;
      }
    }
    if (bestKey) {
      const dimId = this.portalDimMap.get(bestKey);
      const dim = getEnabledModDimensions().find((d) => d.id === dimId);
      const [kx, ky, kz] = bestKey.split(',').map(Number);
      this.portalTintLight.color.set(dim?.portalColor || '#A855F7');
      this.portalTintLight.position.set(kx + 0.5, ky + 0.5, kz + 0.5);
      this.portalTintLight.intensity = 3.2;
    } else {
      this.portalTintLight.intensity = 0;
    }
  }

  private isBlockSolidAt(x: number, y: number, z: number): boolean {
    const b = this.world.getBlock(x, y, z);
    if (b === BlockId.RAIL || b === BlockId.LEVER) return false;
    if ((b === BlockId.OAK_DOOR || b === BlockId.OAK_TRAPDOOR) && this.openDoors.has(`${x},${y},${z}`)) {
      return false;
    }
    return Boolean(BLOCK_DEFS[b]?.solid);
  }

  private collidesAt(px: number, py: number, pz: number): boolean {
    const hw = 0.29;
    const h = 1.8; // Original player height (fits through 2-block doors)
    const minX = Math.floor(px - hw);
    const maxX = Math.floor(px + hw);
    const minY = Math.floor(py + 0.001);
    const maxY = Math.floor(py + h - 0.001);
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

  private findSupportingBlockTop(
    px: number,
    prevY: number,
    probeY: number,
    pz: number
  ): number | null {
    const hw = 0.29;
    const minX = Math.floor(px - hw);
    const maxX = Math.floor(px + hw);
    const minZ = Math.floor(pz - hw);
    const maxZ = Math.floor(pz + hw);
    const lowY = Math.floor(probeY + 0.001);
    const highY = Math.floor(prevY + 0.001);

    for (let y = highY; y >= lowY; y--) {
      for (let z = minZ; z <= maxZ; z++) {
        for (let x = minX; x <= maxX; x++) {
          if (this.isBlockSolidAt(x, y, z) && y + 1 <= prevY + 0.02) {
            return y + 1;
          }
        }
      }
    }
    return null;
  }

  private hasSolidSupportAt(px: number, py: number, pz: number): boolean {
    const hw = 0.24;
    const minX = Math.floor(px - hw);
    const maxX = Math.floor(px + hw);
    const minZ = Math.floor(pz - hw);
    const maxZ = Math.floor(pz + hw);
    const checkY = Math.floor(py - 0.15);
    for (let z = minZ; z <= maxZ; z++) {
      for (let x = minX; x <= maxX; x++) {
        if (this.isBlockSolidAt(x, checkY, z)) return true;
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

    if (this.eatCooldown > 0) this.eatCooldown = Math.max(0, this.eatCooldown - dt);

    const forwardInput = THREE.MathUtils.clamp(keyForward + this.touchMoveY, -1, 1);
    const strafeInput = THREE.MathUtils.clamp(keyStrafe + this.touchMoveX, -1, 1);
    const crouching = this.keys.has('KeyC') || this.touchCrouchActive;
    this.isCrouching = crouching;
    const movingForward = forwardInput > 0.25;
    const wantsSprint =
      !crouching &&
      movingForward &&
      (this.hunger > 3 || this.isFlying || this.isCreative) &&
      (this.keys.has('ShiftLeft') ||
        this.keys.has('ShiftRight') ||
        this.touchSprint ||
        this.wSprintLatched ||
        Boolean(this.settings.autoSprint));
    const sprinting = wantsSprint;
    this.isSprinting = sprinting;

    const bx = Math.floor(this.playerPos.x);
    const bz = Math.floor(this.playerPos.z);
    const feetBlock = this.world.getBlock(bx, Math.floor(this.playerPos.y + 0.18), bz);
    const waistBlock = this.world.getBlock(bx, Math.floor(this.playerPos.y + 0.85), bz);
    const eyeBlock = this.world.getBlock(bx, Math.floor(this.playerPos.y + this.eyeHeight), bz);
    const inWater = feetBlock === BlockId.WATER || waistBlock === BlockId.WATER;
    const underwater = eyeBlock === BlockId.WATER;
    this.isInWater = inWater;
    this.isUnderwater = underwater;

    _vForward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)).normalize();
    _vRight.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw)).normalize();

    _vMove.set(0, 0, 0);
    _vMove.addScaledVector(_vForward, forwardInput);
    _vMove.addScaledVector(_vRight, strafeInput);
    if (_vMove.lengthSq() > 1) _vMove.normalize();

    const groundBlockUnder = this.world.getBlock(bx, Math.floor(this.playerPos.y - 0.12), bz);
    const speedPathBoost = groundBlockUnder === BlockId.SPEED_PATH ? 1.65 : 1.0;
    const speedBoost = (this.hasEffect('speed') ? 1.52 : 1.0) * speedPathBoost;
    const onRail = feetBlock === BlockId.RAIL || groundBlockUnder === BlockId.RAIL;
    const vehicleBoost =
      this.ridingVehicle === 'boat' && inWater
        ? 2.25
        : this.ridingVehicle === 'minecart' && onRail
          ? 2.15
          : 1.0;
    const targetSpeed = (this.isFlying
      ? sprinting
        ? 21.6
        : 10.8
      : inWater
        ? sprinting
          ? 5.2
          : 3.6
        : crouching
          ? 2.1
          : sprinting
            ? 7.2
            : 4.8) * speedBoost * vehicleBoost;
    const accel = this.isFlying
      ? _vMove.lengthSq() > 0.01
        ? 10
        : 6
      : this.onGround
        ? 20
        : 8;
    const targetVx = _vMove.x * targetSpeed;
    const targetVz = _vMove.z * targetSpeed;

    this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, targetVx, accel, dt);
    this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, targetVz, accel, dt);

    if (this.isFlying) {
      const upHeld = this.keys.has('Space') || this.touchJumpHeld;
      const downHeld = crouching;
      const vertInput = (upHeld ? 1 : 0) - (downHeld ? 1 : 0);
      const vertSpeed = sprinting ? 10.5 : 7.5;
      this.playerVel.y = THREE.MathUtils.damp(
        this.playerVel.y,
        vertInput * vertSpeed,
        vertInput !== 0 ? 14 : 12,
        dt
      );
      this.coyoteTimer = 0;
      this.jumpBuffer = 0;
      this.onGround = false;

      const nextX = this.playerPos.x + this.playerVel.x * dt;
      if (!this.collidesAt(nextX, this.playerPos.y, this.playerPos.z)) {
        this.playerPos.x = nextX;
      } else {
        this.playerVel.x = 0;
      }

      const nextZ = this.playerPos.z + this.playerVel.z * dt;
      if (!this.collidesAt(this.playerPos.x, this.playerPos.y, nextZ)) {
        this.playerPos.z = nextZ;
      } else {
        this.playerVel.z = 0;
      }

      const maxFlyY = WORLD_Y + 96;
      const nextY = Math.min(maxFlyY, this.playerPos.y + this.playerVel.y * dt);
      if (this.playerVel.y < 0) {
        const probeY = Math.min(nextY, this.playerPos.y - 0.002);
        if (this.collidesAt(this.playerPos.x, probeY, this.playerPos.z)) {
          const supportTop = this.findSupportingBlockTop(
            this.playerPos.x,
            this.playerPos.y,
            probeY,
            this.playerPos.z
          );
          if (supportTop !== null) {
            this.playerPos.y = supportTop;
          }
          this.playerVel.y = 0;
          this.onGround = true;
          this.isFlying = false;
          this.touchCrouchActive = false;
          this.emitHud();
        } else {
          this.playerPos.y = nextY;
        }
      } else if (this.playerVel.y > 0) {
        if (!this.collidesAt(this.playerPos.x, nextY, this.playerPos.z)) {
          this.playerPos.y = nextY;
        } else {
          this.playerVel.y = 0;
        }
      }

      if (this.playerPos.y < 1) {
        this.playerPos.y = 1;
        this.playerVel.y = 0;
      }
      this.wasInWater = inWater;
      return;
    }

    if (this.onGround) {
      this.coyoteTimer = 0.11;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }
    if (this.jumpBuffer > 0) this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);

    if (inWater) {
      this.trackingFall = false;
      this.fallPeakY = this.playerPos.y;
      if (!this.wasInWater && (this.playerVel.y < -1.8 || Math.hypot(this.playerVel.x, this.playerVel.z) > 1.0)) {
        soundEngine.playSplash(Math.min(1, Math.max(0.4, Math.abs(this.playerVel.y) / 10)));
      }
      // Smooth Minecraft-like swimming: natural buoyancy, responsive upward swim, crouch to dive
      const swimUp = this.keys.has('Space') || this.touchJumpHeld;
      const swimDown = crouching;
      const waterAbove = this.world.getBlock(bx, Math.floor(this.playerPos.y + 1.05), bz) === BlockId.WATER;
      if (swimUp) {
        const targetVy = waterAbove ? 4.8 : 5.4;
        this.playerVel.y = THREE.MathUtils.damp(this.playerVel.y, targetVy, 12, dt);
      } else if (swimDown) {
        this.playerVel.y = THREE.MathUtils.damp(this.playerVel.y, -3.6, 10, dt);
      } else {
        // Gentle surface float / slow sink
        const buoyancy = waterAbove ? -0.45 : -0.15;
        this.playerVel.y = THREE.MathUtils.damp(this.playerVel.y, buoyancy, 4.5, dt);
      }
    } else {
      const dimGrav = findCustomDimensionAt(this.playerPos.x, this.playerPos.z)?.gravityScale ?? 1.0;
      const hasElytra =
        this.inventory.armor[1]?.itemId === 'elytra' ||
        this.inventory.getHeldItem()?.itemId === 'elytra';
      const gliding = hasElytra && !this.onGround && (this.keys.has('Space') || this.touchJumpHeld) && this.playerVel.y < -0.5;
      if (gliding) {
        this.playerVel.y = Math.max(-2.6, this.playerVel.y - 4.2 * dt);
        const glideBoost = 11.5;
        this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, -Math.sin(this.yaw) * glideBoost, 2.2, dt);
        this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, -Math.cos(this.yaw) * glideBoost, 2.2, dt);
        this.trackingFall = false;
      } else {
        this.playerVel.y -= 24 * dimGrav * dt;
      }
      if (this.jumpBuffer > 0 && this.coyoteTimer > 0) {
        const jumpBoost = this.hasEffect('jump') ? 1.38 : 1.0;
        this.playerVel.y = (dimGrav < 0.7 ? 9.8 : 8.6) * jumpBoost;
        this.onGround = false;
        this.coyoteTimer = 0;
        this.jumpBuffer = 0;
        soundEngine.playJump();
      }
    }
    this.wasInWater = inWater;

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

    // Shoreline auto-hop so player smoothly climbs out of water onto 1-block banks
    const trySwimLedgeHop = (targetX: number, targetZ: number): boolean => {
      if (!inWater || Math.hypot(forwardInput, strafeInput) <= 0.25) return false;
      const stepY = this.playerPos.y + 1.1;
      if (
        !this.collidesAt(this.playerPos.x, stepY, this.playerPos.z) &&
        !this.collidesAt(targetX, stepY, targetZ)
      ) {
        this.playerVel.y = Math.max(this.playerVel.y, 6.2);
        return true;
      }
      return false;
    };

    const ledgeGuard =
      crouching &&
      this.onGround &&
      !inWater &&
      this.hasSolidSupportAt(this.playerPos.x, this.playerPos.y, this.playerPos.z);

    const nextX = this.playerPos.x + this.playerVel.x * dt;
    if (!this.collidesAt(nextX, this.playerPos.y, this.playerPos.z)) {
      if (!ledgeGuard || this.hasSolidSupportAt(nextX, this.playerPos.y, this.playerPos.z)) {
        this.playerPos.x = nextX;
      } else {
        this.playerVel.x = 0;
      }
    } else {
      if (!trySwimLedgeHop(nextX, this.playerPos.z)) {
        tryAutoJump(nextX, this.playerPos.z);
      }
      this.playerVel.x = 0;
    }

    const nextZ = this.playerPos.z + this.playerVel.z * dt;
    if (!this.collidesAt(this.playerPos.x, this.playerPos.y, nextZ)) {
      if (!ledgeGuard || this.hasSolidSupportAt(this.playerPos.x, this.playerPos.y, nextZ)) {
        this.playerPos.z = nextZ;
      } else {
        this.playerVel.z = 0;
      }
    } else {
      if (!trySwimLedgeHop(this.playerPos.x, nextZ)) {
        tryAutoJump(this.playerPos.x, nextZ);
      }
      this.playerVel.z = 0;
    }

    // Move Y with deterministic ground-plane snapping to avoid sub-pixel jitter
    const prevYVel = this.playerVel.y;
    const wasOnGround = this.onGround;
    const nextY = this.playerPos.y + this.playerVel.y * dt;

    if (this.playerVel.y <= 0) {
      const probeY = Math.min(nextY, this.playerPos.y - 0.002);
      if (this.collidesAt(this.playerPos.x, probeY, this.playerPos.z)) {
        const supportTop = this.findSupportingBlockTop(
          this.playerPos.x,
          this.playerPos.y,
          probeY,
          this.playerPos.z
        );
        if (supportTop !== null) {
          this.playerPos.y = supportTop;
        }
        const landBlock = this.world.getBlock(
          Math.floor(this.playerPos.x),
          Math.floor(this.playerPos.y - 0.15),
          Math.floor(this.playerPos.z)
        );
        if (landBlock === BlockId.BOUNCE_PAD && !crouching && !inWater) {
          this.playerVel.y = Math.max(14.5, Math.min(20, Math.abs(prevYVel) * 1.15));
          this.onGround = false;
          this.trackingFall = false;
          soundEngine.playJump();
        } else {
          if (!wasOnGround && prevYVel < -6.5 && !inWater) {
            soundEngine.playLand(landBlock, Math.abs(prevYVel));
          }
          this.onGround = true;
          this.playerVel.y = 0;
        }
      } else {
        this.playerPos.y = nextY;
        this.onGround = false;
      }
    } else {
      if (!this.collidesAt(this.playerPos.x, nextY, this.playerPos.z)) {
        this.playerPos.y = nextY;
      } else {
        this.playerVel.y = 0;
      }
      this.onGround = false;
    }

    // Safety floor recovery
    if (this.playerPos.y < 1) {
      this.playerPos.y = this.world.getSurfaceY(this.playerPos.x, this.playerPos.z) + 0.5;
      this.playerVel.y = 0;
    }

    const horizSpeed = Math.hypot(this.playerVel.x, this.playerVel.z);

    // Track fall damage (reduced by armor defense)
    if (!this.onGround && !inWater && !this.isFlying) {
      if (!this.trackingFall) {
        this.trackingFall = true;
        this.fallPeakY = this.playerPos.y;
      } else if (this.playerPos.y > this.fallPeakY) {
        this.fallPeakY = this.playerPos.y;
      }
    } else if (this.trackingFall) {
      const fallDist = this.fallPeakY - this.playerPos.y;
      this.trackingFall = false;
      if (!inWater && !this.isFlying && !this.isCreative && fallDist > 3.6) {
        const armorMult = 1 - Math.min(0.75, this.inventory.getArmorDefense() * 0.035);
        const dmg = Math.floor((fallDist - 3.0) * armorMult);
        if (dmg > 0) this.applyPlayerDamage(dmg, 'Fall');
      }
    }

    // Portal cooldown & Nether Portal warp check
    if (this.portalCooldown > 0) this.portalCooldown = Math.max(0, this.portalCooldown - dt);
    if (this.mode === 'playing') {
      const feetBlock = this.world.getBlock(
        Math.floor(this.playerPos.x),
        Math.floor(this.playerPos.y + 0.4),
        Math.floor(this.playerPos.z)
      );
      const bodyBlock = this.world.getBlock(
        Math.floor(this.playerPos.x),
        Math.floor(this.playerPos.y + 1.1),
        Math.floor(this.playerPos.z)
      );
      if ((feetBlock === BlockId.NETHER_PORTAL || bodyBlock === BlockId.NETHER_PORTAL) && this.portalCooldown <= 0) {
        this.portalCooldown = 2.4;
        const pbx = Math.floor(this.playerPos.x);
        const pbyFeet = Math.floor(this.playerPos.y + 0.4);
        const pbyBody = Math.floor(this.playerPos.y + 1.1);
        const pbz = Math.floor(this.playerPos.z);
        const linkedDimId =
          this.portalDimMap.get(`${pbx},${pbyFeet},${pbz}`) ??
          this.portalDimMap.get(`${pbx},${pbyBody},${pbz}`);
        const curCustomDim = findCustomDimensionAt(this.playerPos.x, this.playerPos.z);

        if (isInNetherCoords(this.playerPos.x, this.playerPos.z) || curCustomDim) {
          // Return to Overworld
          this.playerPos.set(
            this.lastOverworldPos[0],
            this.lastOverworldPos[1],
            this.lastOverworldPos[2]
          );
          this.playerVel.set(0, 0, 0);
          this.lastStreamChunkX = Number.NaN;
          this.lastStreamChunkZ = Number.NaN;
          this.showToast('Returned to the Overworld', 2.2);
          soundEngine.playBell(true);
          this.emitHud();
        } else if (linkedDimId) {
          const targetDim = getEnabledModDimensions().find((d) => d.id === linkedDimId);
          if (targetDim) {
            this.enterCustomDimension(targetDim);
          }
        } else {
          // Save Overworld position and enter the Nether with a lit return portal!
          this.lastOverworldPos = [this.playerPos.x, this.playerPos.y + 0.5, this.playerPos.z];
          this.playerPos.set(NETHER_CENTER_X + 0.5, 13.1, NETHER_CENTER_Z + 3.5);
          this.playerVel.set(0, 0, 0);
          this.lastStreamChunkX = Number.NaN;
          this.lastStreamChunkZ = Number.NaN;
          this.ensureNetherReturnPortal(NETHER_CENTER_X, 13, NETHER_CENTER_Z);
          this.showToast('Entered the Nether!', 2.4);
          soundEngine.playBell(false);
          this.emitHud();
        }
      }

      // Light contact damage from Fire (immune with Fire Resistance potion)
      if (!this.isCreative && !this.isFlying && !this.hasEffect('fire_res') && (feetBlock === BlockId.FIRE || bodyBlock === BlockId.FIRE)) {
        this.fireDamageTimer += dt;
        if (this.fireDamageTimer >= 0.85) {
          this.fireDamageTimer = 0;
          this.applyPlayerDamage(1, 'Fire');
        }
      } else {
        this.fireDamageTimer = 0;
      }
    }

    // Health, Air Bubbles & Hunger survival simulation
    if (this.mode === 'playing' && !this.isCreative && !this.isFlying) {
      if (this.isUnderwater) {
        this.drownTimer += dt;
        if (this.drownTimer >= 12) {
          this.drownTimer = 10.8;
          this.applyPlayerDamage(2, 'Drowning');
        }
      } else if (this.drownTimer > 0) {
        this.drownTimer = Math.max(0, this.drownTimer - dt * 6);
      }
      const curAir =
        this.isUnderwater || this.drownTimer > 0.01
          ? Math.max(0, Math.ceil(10 - (this.drownTimer / 12) * 10))
          : 10;
      if (curAir !== this.lastAirBubbles) {
        this.lastAirBubbles = curAir;
        this.emitHud();
      }

      if (this.isSprinting && horizSpeed > 1.2) {
        this.sprintExhaustTimer += dt;
        if (this.sprintExhaustTimer >= 7.5) {
          this.sprintExhaustTimer = 0;
          if (this.hunger > 0) {
            this.hunger = Math.max(0, this.hunger - 1);
            this.emitHud();
          }
        }
      }

      if (this.hunger >= 18 && this.health < this.maxHealth) {
        this.regenTimer += dt;
        if (this.regenTimer >= 3.5) {
          this.regenTimer = 0;
          this.health = Math.min(this.maxHealth, this.health + 1);
          this.emitHud();
        }
      } else {
        this.regenTimer = 0;
      }

      if (this.hunger <= 0) {
        this.starveTimer += dt;
        if (this.starveTimer >= 4.0) {
          this.starveTimer = 0;
          if (this.health > 1) {
            this.applyPlayerDamage(1, 'Starvation');
          }
        }
      } else {
        this.starveTimer = 0;
      }
    }

    if ((this.onGround || inWater) && horizSpeed > 0.6) {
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
    }
  }

  private getPlayerAimDirection(out: THREE.Vector3): THREE.Vector3 {
    const cosPitch = Math.cos(this.pitch);
    return out
      .set(
        -Math.sin(this.yaw) * cosPitch,
        Math.sin(this.pitch),
        -Math.cos(this.yaw) * cosPitch
      )
      .normalize();
  }

  private updateFreeCamMovement(dt: number, customSpeed?: number): void {
    const keyForward =
      (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
      (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);
    const keyStrafe =
      (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
      (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);
    const keyVert =
      (this.keys.has('Space') || this.keys.has('KeyE') || this.touchJumpHeld || this.freeCamVertBtn > 0 ? 1 : 0) -
      (this.keys.has('KeyC') || this.keys.has('KeyQ') || this.touchCrouchActive || this.freeCamVertBtn < 0 ? 1 : 0);

    const forwardInput = THREE.MathUtils.clamp(keyForward + this.touchMoveY + this.freeCamFwdBtn, -1, 1);
    const strafeInput = THREE.MathUtils.clamp(keyStrafe + this.touchMoveX + this.freeCamRightBtn, -1, 1);
    const sprinting = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchSprint;
    const baseSpeed = customSpeed ?? 7.5;
    const speed = sprinting ? baseSpeed * 1.9 : baseSpeed;

    this.getPlayerAimDirection(_vRayDir);
    _vRight.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw)).normalize();
    _vFreeMove.set(0, 0, 0);
    _vFreeMove.addScaledVector(_vRayDir, forwardInput);
    _vFreeMove.addScaledVector(_vRight, strafeInput);
    _vFreeMove.y += keyVert;
    if (_vFreeMove.lengthSq() > 1) _vFreeMove.normalize();
    this.freeCamPos.addScaledVector(_vFreeMove, speed * dt);
    if (this.freeCamPos.y < 2) this.freeCamPos.y = 2;
  }

  private updateCameraTransform(dt: number): void {
    if (this.swingTimer > 0) {
      this.swingTimer = Math.max(0, this.swingTimer - dt * 5.6);
    }

    // Interpolate player position between physics ticks for silky-smooth zero-shake motion
    const alpha = THREE.MathUtils.clamp(this.physicsAccum / FIXED_PHYSICS_DT, 0, 1);
    _vRenderPos.lerpVectors(this.prevPlayerPos, this.playerPos, alpha);

    const targetEyeHeight =
      (this.isCrouching && !this.isInWater && !this.isFlying ? 1.27 : 1.62) * CHARACTER_SCALE;
    this.eyeHeight = THREE.MathUtils.damp(this.eyeHeight, targetEyeHeight, 20, dt);

    _vEyeOrigin.set(
      _vRenderPos.x,
      _vRenderPos.y + this.eyeHeight,
      _vRenderPos.z
    );

    if (this.steveRig) {
      this.steveRig.setEquippedArmor(this.inventory.armor);
      const horizSpeed = Math.hypot(this.playerVel.x, this.playerVel.z);
      let emotePose: BbsBonePose | null = null;
      if (this.activeEmote) {
        const isRunningEmote = this.activeEmote.emoteType === 'running';
        // Idle emotes require standing still; running emotes stay active while walking/jumping!
        if (!isRunningEmote && (horizSpeed > 0.45 || (!this.onGround && !this.isFlying))) {
          this.stopEmote();
        } else {
          const em = this.activeEmote;
          const dur = Math.max(0.05, em.duration);
          this.activeEmoteTime += dt;
          if (this.activeEmoteTime >= dur) {
            if (em.loop) {
              this.activeEmoteTime = this.activeEmoteTime % dur;
            } else if (em.statue) {
              // Hold the exact final keyframe pose like a statue until cancelled (or moving if idle)
              this.activeEmoteTime = dur;
            } else {
              this.stopEmote();
            }
          }
          if (this.activeEmote) {
            emotePose = sampleEmotePoseAt(this.activeEmote, this.activeEmoteTime);
            for (const p of this.activeEmote.props) {
              const mesh = this.activeEmotePropMeshes.get(p.id);
              if (!mesh) continue;
              const tr = sampleEmotePropAt(p, this.activeEmoteTime);
              mesh.position.set(tr.px, tr.py, tr.pz);
              mesh.rotation.set(tr.rx, tr.ry, tr.rz);
              mesh.scale.set(Math.max(0.05, tr.sx), Math.max(0.05, tr.sy), Math.max(0.05, tr.sz));
            }
          }
        }
      }
      this.steveRig.update(dt, {
        x: _vRenderPos.x,
        y: _vRenderPos.y,
        z: _vRenderPos.z,
        yaw: this.yaw,
        pitch: this.pitch,
        horizSpeed,
        onGround: this.onGround,
        inWater: this.isInWater,
        sprinting: this.isSprinting,
        crouching: this.isCrouching,
        flying: this.isFlying,
        swingTimer: this.swingTimer,
        elapsedSec: this.lastElapsedSec,
        poseOverride: emotePose,
      });
    }

    const baseFov = this.computeFovForAspect(this.camera.aspect);

    // 1. BBS Camera Path Playback override
    if (
      this.bbs?.open &&
      !this.bbs.freeCam &&
      !this.bbs.recordingReplay &&
      this.bbs.activeProject.useCameraPath &&
      this.bbs.activeProject.cameraKeyframes.length > 0
    ) {
      const sampled = this.bbs.sampleCameraAt(this.bbs.playhead);
      if (sampled) {
        this.camera.position.set(sampled.x, sampled.y, sampled.z);
        this.camera.up.set(0, 1, 0);
        this.camera.rotation.set(sampled.pitch, sampled.yaw, sampled.roll, 'YXZ');
        if (Math.abs(this.camera.fov - sampled.fov) > 0.05) {
          this.camera.fov = sampled.fov;
          this.camera.updateProjectionMatrix();
        }
        return;
      }
    }

    // 2. Builder Studio Free-Cam override
    if (this.builder?.open && this.builder.freeCam) {
      this.camera.position.copy(this.freeCamPos);
      this.camera.up.set(0, 1, 0);
      this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
      return;
    }

    // 3. BBS Free-Cam override
    if (this.bbs?.open && this.bbs.freeCam) {
      this.camera.position.copy(this.freeCamPos);
      this.camera.up.set(0, 1, 0);
      this.camera.rotation.set(this.pitch, this.yaw, this.bbs.cameraRoll, 'YXZ');
      const targetFov = this.bbs.cameraFov;
      if (Math.abs(this.camera.fov - targetFov) > 0.05) {
        this.camera.fov = targetFov;
        this.camera.updateProjectionMatrix();
      }
      return;
    }

    // Apply subtle Minecraft-style FOV boost while sprinting or flying
    const sprintFovBoost =
      this.isSprinting && Math.hypot(this.playerVel.x, this.playerVel.z) > 1.2
        ? 6.5
        : 0;
    const flyFovBoost = this.isFlying ? (this.isSprinting ? 7.5 : 3.5) : 0;
    const desiredFov = this.spyglassActive
      ? 24
      : Math.min(132, baseFov + Math.max(sprintFovBoost, flyFovBoost));
    if (Math.abs(this.camera.fov - desiredFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, desiredFov, this.spyglassActive ? 16 : 12, dt);
      this.camera.updateProjectionMatrix();
    }

    if (this.povMode === 'first') {
      this.camDistCurrent = 0;
      this.camera.position.copy(_vEyeOrigin);
      this.camera.up.set(0, 1, 0);
      this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');

      const horizSpeed = Math.hypot(this.playerVel.x, this.playerVel.z);
      const idleAmt = horizSpeed < 0.2 ? 1 : 0;
      const idleDrift = Math.sin(this.lastElapsedSec * 1.4) * 0.005 * idleAmt;
      const swingPhase = this.swingTimer > 0 ? 1 - this.swingTimer : 0;
      const swingArc = Math.sin(swingPhase * Math.PI);
      this.handPivot.position.set(
        0.36 - swingArc * 0.14,
        -0.31 + idleDrift - swingArc * 0.12,
        -0.52 - swingArc * 0.16
      );
      this.handPivot.rotation.set(
        -swingArc * 1.05,
        swingArc * 0.42,
        swingArc * 0.34
      );
      return;
    }

    this.getPlayerAimDirection(_vRayDir);
    const maxDist = 2.65;
    const isFront = this.povMode === 'third_front';
    _vCamOffsetDir.copy(_vRayDir).multiplyScalar(isFront ? 1 : -1);
    const wallHit = this.world.raycastVoxel(_vEyeOrigin, _vCamOffsetDir, maxDist + 0.4);
    const rawTargetDist = wallHit
      ? Math.max(0.75, wallHit.distance - 0.36)
      : maxDist;

    // Asymmetric hysteresis so passing a leaf/trunk edge never pumps the camera
    if (rawTargetDist < this.camDistCurrent) {
      this.camWallHoldTimer = 0.22;
      this.camDistCurrent = THREE.MathUtils.damp(this.camDistCurrent, rawTargetDist, 22, dt);
    } else if (this.camWallHoldTimer > 0) {
      this.camWallHoldTimer = Math.max(0, this.camWallHoldTimer - dt);
    } else {
      this.camDistCurrent = THREE.MathUtils.damp(this.camDistCurrent, rawTargetDist, 7, dt);
    }

    this.camera.position
      .copy(_vEyeOrigin)
      .addScaledVector(_vCamOffsetDir, this.camDistCurrent);
    this.camera.up.set(0, 1, 0);
    if (isFront) {
      this.camera.lookAt(_vEyeOrigin);
    } else {
      this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    }
  }

  private updateInteraction(dt: number): void {
    _vEyeOrigin.set(this.playerPos.x, this.playerPos.y + this.eyeHeight, this.playerPos.z);
    this.getPlayerAimDirection(_vRayDir);
    const heldItem = this.inventory.getHeldItem();
    const hit = this.world.raycastVoxel(
      _vEyeOrigin,
      _vRayDir,
      5.5,
      heldItem?.itemId === 'lily_pad'
    );
    this.currentHit = hit;

    if (this.hitSoundCooldown > 0) {
      this.hitSoundCooldown = Math.max(0, this.hitSoundCooldown - dt);
    }

    if (this.mouseLeftDown || this.touchMineDown) {
      if (this.hitSoundCooldown <= 0) {
        const itemId = heldItem?.itemId;
        const itemDef = itemId ? ITEM_DEFS[itemId] : undefined;
        const dmg =
          itemDef?.modAttackDamage !== undefined && itemDef.modAttackDamage > 0
            ? itemDef.modAttackDamage
            : itemId === 'diamond_sword' ? 7 :
              itemId === 'iron_sword' ? 6 :
              itemId === 'stone_sword' ? 5 :
              itemId === 'wood_sword' || itemId === 'gold_sword' ? 4 :
              itemId === 'diamond_axe' ? 6 :
              itemId === 'iron_axe' ? 5 :
              itemId === 'stone_axe' ? 4 :
              itemId === 'wood_axe' || itemId === 'gold_axe' ? 3 :
              2;
        const heldEnch = this.inventory.getHeldItem()?.enchantments ?? [];
        const sharpBonus = heldEnch.filter((e) => e.toLowerCase().includes('sharpness')).length * 3;
        const fireBonus = heldEnch.some((e) => e.toLowerCase().includes('fire')) ? 2 : 0;
        const poke = this.entityManager.pokeMobAtRay(_vEyeOrigin, _vRayDir, 4.2, dmg + sharpBonus + fireBonus);
        if (poke.hit) {
          this.swingTimer = 0.85;
          this.hitSoundCooldown = 0.32;
          soundEngine.playMobHit();
          const drops: string[] = [];
          if (poke.woolDropped > 0) {
            this.inventory.addItem('white_wool', poke.woolDropped);
            drops.push(`+${poke.woolDropped} Wool`);
          }
          if (poke.meatDropped > 0) {
            const meatId: ItemId = poke.kind === 'cow' ? 'raw_beef' : 'raw_porkchop';
            this.inventory.addItem(meatId, poke.meatDropped);
            drops.push(`+${poke.meatDropped} ${ITEM_DEFS[meatId]?.name ?? 'Meat'}`);
          }
          if (poke.leatherDropped > 0) {
            this.inventory.addItem('leather', poke.leatherDropped);
            drops.push(`+${poke.leatherDropped} Leather`);
          }
          if (poke.rottenFleshDropped && poke.rottenFleshDropped > 0) {
            this.inventory.addItem('rotten_flesh', poke.rottenFleshDropped);
            drops.push(`+${poke.rottenFleshDropped} Rotten Flesh`);
          }
          if (poke.goldNuggetDropped && poke.goldNuggetDropped > 0) {
            this.inventory.addItem('gold_nugget', poke.goldNuggetDropped);
            drops.push(`+${poke.goldNuggetDropped} Gold Nugget`);
          }
          if (poke.extraDrops && poke.extraDrops.length > 0) {
            for (const ed of poke.extraDrops) {
              this.inventory.addItem(ed.itemId, ed.count);
              drops.push(`+${ed.count} ${ITEM_DEFS[ed.itemId]?.name ?? ed.itemId}`);
            }
          }
          if (poke.killed && poke.pos) {
            this.grantXp(poke.kind === 'dimension_boss' ? 85 : poke.kind === 'blaze' || poke.kind === 'creeper' || poke.kind === 'skeleton' ? 14 : 6);
            this.spawnBlockParticles(
              Math.floor(poke.pos.x),
              Math.floor(poke.pos.y + 0.5),
              Math.floor(poke.pos.z),
              BlockId.WHITE_WOOL,
              10
            );
            soundEngine.playItemPop(0.06);
          }
          if (drops.length > 0) {
            this.refreshHeldModel();
            this.showToast(drops.join(' · '), 2.2);
          }
          return;
        }
        // Check damageable BBS actors in play mode
        if (this.bbs && (!this.bbs.open || this.bbs.recordingReplay)) {
          const actorMeshes = this.bbs.getDamageableActorRaycastMeshes();
          if (actorMeshes.length > 0) {
            this.boneRaycaster.set(_vEyeOrigin, _vRayDir);
            this.boneRaycaster.near = 0.1;
            this.boneRaycaster.far = 4.2;
            const hits = this.boneRaycaster.intersectObjects(actorMeshes, false);
            if (hits.length > 0) {
              const actorId = hits[0].object.userData?.bbsActorId as string | undefined;
              if (actorId) {
                const res = this.bbs.hitActorById(actorId, dmg, _vRayDir.x, _vRayDir.z);
                if (res.hit) {
                  this.swingTimer = 0.85;
                  this.hitSoundCooldown = 0.32;
                  soundEngine.playMobHit();
                  if (res.killed && res.pos) {
                    this.spawnBlockParticles(
                      Math.floor(res.pos.x),
                      Math.floor(res.pos.y + 0.8),
                      Math.floor(res.pos.z),
                      BlockId.WHITE_WOOL,
                      12
                    );
                    soundEngine.playItemPop(0.06);
                    this.showToast(`Defeated ${res.name}!`, 2.0);
                  } else {
                    this.showToast(`${res.name} (${res.hp}/${res.maxHp} HP)`, 1.4);
                  }
                  return;
                }
              }
            }
          }
        }
      }
    }

    if (!hit) {
      this.highlightBox.visible = false;
      this.crackBox.visible = false;
      this.miningProgress = 0;
      this.miningKey = '';
      // Java-style air swing when left-clicking or holding Mine in the air
      if ((this.mouseLeftDown || this.touchMineDown) && this.swingTimer <= 0.05) {
        this.swingTimer = 0.85;
      }
      if (this.mouseRightJustPressed) {
        this.mouseRightJustPressed = false;
        if (this.ridingVehicle) {
          this.dismountVehicle();
        } else {
          this.getPlayerAimDirection(_vRayDir);
          const entHit = this.entityManager.interactEntityAtRay(this.camera.position, _vRayDir, this.inventory.getHeldItem()?.itemId ?? null);
          if (entHit.hit) {
            this.handleEntityInteractResult(entHit);
          } else if (!this.tryUseFunctionalHeldItem()) {
            this.tryEatHeldFood();
          }
        }
      }
      return;
    }

    this.highlightBox.visible = true;
    this.highlightBox.position.set(hit.bx + 0.5, hit.by + 0.5, hit.bz + 0.5);

    const targetKey = `${hit.bx},${hit.by},${hit.bz}`;
    if (targetKey !== this.miningKey) {
      this.miningKey = targetKey;
      this.miningProgress = 0;
    }

    if (this.creativeBreakCooldown > 0) {
      this.creativeBreakCooldown = Math.max(0, this.creativeBreakCooldown - dt);
    }

    if (this.mouseLeftDown || this.touchMineDown) {
      const def = BLOCK_DEFS[hit.blockId];
      if (!def) return;

      if (this.isCreative) {
        this.crackBox.visible = false;
        this.miningProgress = 0;
        if (this.creativeBreakCooldown <= 0) {
          this.swingTimer = 0.85;
          this.breakBlockAt(hit);
          this.creativeBreakCooldown = 0.2;
        }
      } else {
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
      }
    } else {
      this.creativeBreakCooldown = 0;
      this.crackBox.visible = false;
      this.miningProgress = Math.max(0, this.miningProgress - dt * 2.5);
    }

    if (this.mouseRightJustPressed) {
      this.mouseRightJustPressed = false;
      const heldId = this.inventory.getHeldItem()?.itemId ?? null;
      // Check friendly entity interaction (Villager trading, Wolf/Cat taming) first
      this.getPlayerAimDirection(_vRayDir);
      const entHit = this.entityManager.interactEntityAtRay(this.camera.position, _vRayDir, heldId);
      if (entHit.hit) {
        this.handleEntityInteractResult(entHit);
      } else if (this.ridingVehicle) {
        this.dismountVehicle();
      } else if (hit.blockId === BlockId.CRAFTING_TABLE) {
        this.openCraftingTable();
      } else if (hit.blockId === BlockId.CHEST) {
        this.openChestAt(hit.bx, hit.by, hit.bz);
      } else if (hit.blockId === BlockId.ANVIL) {
        this.openStation('anvil');
      } else if (hit.blockId === BlockId.FURNACE) {
        this.openStation('furnace');
      } else if (hit.blockId === BlockId.BREWING_STAND) {
        this.openStation('brewing');
      } else if (hit.blockId === BlockId.BOSS_ALTAR) {
        this.summonDimensionBossAt(hit.bx, hit.by, hit.bz);
      } else if (hit.blockId === BlockId.OAK_DOOR || hit.blockId === BlockId.OAK_TRAPDOOR) {
        this.toggleDoorOrTrapdoorAt(hit.bx, hit.by, hit.bz);
      } else if (hit.blockId === BlockId.LEVER) {
        this.toggleLeverAt(hit.bx, hit.by, hit.bz);
      } else if (hit.blockId === BlockId.TNT && heldId === 'flint_and_steel') {
        this.triggerExplosionAt(hit.bx + 0.5, hit.by + 0.5, hit.bz + 0.5, 3.8);
      } else if (hit.blockId === BlockId.BED || hit.blockId === BlockId.BED_HEAD) {
        this.sleepInBed();
      } else if (heldId === 'wooden_hoe' && (hit.blockId === BlockId.GRASS || hit.blockId === BlockId.DIRT)) {
        this.world.setBlock(hit.bx, hit.by, hit.bz, BlockId.FARMLAND, true);
        soundEngine.playPlace(BlockId.DIRT);
        this.showToast('Tilled Farmland', 1.2);
      } else if (heldId === 'wheat_seeds' && hit.blockId === BlockId.FARMLAND) {
        if (this.world.getBlock(hit.bx, hit.by + 1, hit.bz) === BlockId.AIR) {
          this.world.setBlock(hit.bx, hit.by + 1, hit.bz, BlockId.WHEAT_CROP, true);
          if (!this.isCreative) this.inventory.consumeHeldItem(1);
          soundEngine.playPlace(BlockId.WHEAT_CROP);
          this.refreshHeldModel();
          this.showToast('Planted Wheat!', 1.2);
        }
      } else if (heldId === 'flint_and_steel') {
        this.tryUseFlintAndSteel(hit);
      } else if (this.tryUseFunctionalHeldItem()) {
        // handled (bow/crossbow/ender pearl/spyglass/shield/fire charge/fishing rod/potions/boat/minecart)
      } else if (!this.tryEatHeldFood()) {
        this.tryPlaceBlockAt(hit);
      }
    }
  }

  private ensureNetherReturnPortal(cx: number, floorY: number, cz: number): void {
    // 4x5 Obsidian frame with 2x3 lit Nether Portal interior facing +Z
    for (let dx = -1; dx <= 2; dx++) {
      this.world.setBlock(cx + dx, floorY - 1, cz, BlockId.OBSIDIAN, true);
      this.world.setBlock(cx + dx, floorY + 3, cz, BlockId.OBSIDIAN, true);
    }
    for (let dy = 0; dy <= 2; dy++) {
      this.world.setBlock(cx - 1, floorY + dy, cz, BlockId.OBSIDIAN, true);
      this.world.setBlock(cx + 2, floorY + dy, cz, BlockId.OBSIDIAN, true);
      this.world.setBlock(cx, floorY + dy, cz, BlockId.NETHER_PORTAL, true);
      this.world.setBlock(cx + 1, floorY + dy, cz, BlockId.NETHER_PORTAL, true);
    }
  }

  public enterCustomDimension(dim: CustomModDimension): void {
    const curCustom = findCustomDimensionAt(this.playerPos.x, this.playerPos.z);
    if (!isInNetherCoords(this.playerPos.x, this.playerPos.z) && !curCustom) {
      this.lastOverworldPos = [this.playerPos.x, this.playerPos.y + 0.5, this.playerPos.z];
    }
    const [dimCx, dimCz] = getCustomDimCenter(dim.slotIndex);
    const floorY = Math.max(8, Math.min(28, Math.round(dim.baseHeight || 14))) + 1;
    this.portalCooldown = 2.6;
    this.playerPos.set(dimCx + 0.5, floorY + 0.15, dimCz + 3.5);
    this.playerVel.set(0, 0, 0);
    this.lastStreamChunkX = Number.NaN;
    this.lastStreamChunkZ = Number.NaN;
    this.ensureCustomReturnPortal(dimCx, floorY, dimCz, dim);
    this.showToast(`Entered ${dim.name}!`, 2.6);
    soundEngine.playBell(true);
    this.emitHud();
  }

  private upsertPortalGlowMesh(
    x: number,
    y: number,
    z: number,
    colorHex: string,
    axis: 0 | 1
  ): void {
    const key = `${x},${y},${z}`;
    this.removePortalGlowMesh(x, y, z);
    const geo = new THREE.PlaneGeometry(1.01, 1.01);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(colorHex || '#A855F7'),
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x + 0.5, y + 0.5, z + 0.5);
    if (axis === 1) {
      mesh.rotation.y = Math.PI / 2;
    }
    mesh.renderOrder = 3;
    this.scene.add(mesh);
    this.portalGlowMeshes.set(key, mesh);
  }

  private removePortalGlowMesh(x: number, y: number, z: number): void {
    const key = `${x},${y},${z}`;
    const existing = this.portalGlowMeshes.get(key);
    if (!existing) return;
    this.scene.remove(existing);
    existing.geometry.dispose();
    (existing.material as THREE.Material).dispose();
    this.portalGlowMeshes.delete(key);
  }

  private savePortalPersistence(): void {
    try {
      const list = Array.from(this.portalDimMap.entries()).map(([key, dimId]) => ({
        key,
        dimId,
      }));
      localStorage.setItem(`minecraft2_portals_${this.world.seed}`, JSON.stringify(list));
    } catch {
      // Ignore quota errors
    }
  }

  private loadPortalPersistence(): void {
    try {
      const raw = localStorage.getItem(`minecraft2_portals_${this.world.seed}`);
      if (!raw) return;
      const list = JSON.parse(raw) as Array<{ key: string; dimId: string }>;
      if (!Array.isArray(list)) return;
      const dims = getEnabledModDimensions();
      for (const entry of list) {
        if (!entry?.key || !entry?.dimId) continue;
        const [x, y, z] = entry.key.split(',').map(Number);
        if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) continue;
        this.portalDimMap.set(entry.key, entry.dimId);
        const dim = dims.find((d) => d.id === entry.dimId);
        if (dim) {
          const hasNeighborX =
            this.world.getBlock(x - 1, y, z) === BlockId.NETHER_PORTAL ||
            this.world.getBlock(x + 1, y, z) === BlockId.NETHER_PORTAL;
          const axis: 0 | 1 = hasNeighborX ? 0 : 1;
          this.upsertPortalGlowMesh(x, y, z, dim.portalColor, axis);
        }
      }
    } catch {
      // Ignore parse errors
    }
  }

  private ensureCustomReturnPortal(cx: number, floorY: number, cz: number, dim: CustomModDimension): void {
    const frameId = resolveDimensionBlockId(dim.portalFrameRef);
    const safeFrame = frameId === BlockId.AIR ? BlockId.OBSIDIAN : frameId;
    for (let dx = -1; dx <= 2; dx++) {
      this.world.setBlock(cx + dx, floorY - 1, cz, safeFrame, true);
      this.world.setBlock(cx + dx, floorY + 3, cz, safeFrame, true);
    }
    for (let dy = 0; dy <= 2; dy++) {
      this.world.setBlock(cx - 1, floorY + dy, cz, safeFrame, true);
      this.world.setBlock(cx + 2, floorY + dy, cz, safeFrame, true);
      this.world.setBlock(cx, floorY + dy, cz, BlockId.NETHER_PORTAL, true);
      this.world.setBlock(cx + 1, floorY + dy, cz, BlockId.NETHER_PORTAL, true);
      this.portalDimMap.set(`${cx},${floorY + dy},${cz}`, dim.id);
      this.portalDimMap.set(`${cx + 1},${floorY + dy},${cz}`, dim.id);
      this.upsertPortalGlowMesh(cx, floorY + dy, cz, dim.portalColor, 0);
      this.upsertPortalGlowMesh(cx + 1, floorY + dy, cz, dim.portalColor, 0);
    }
    this.savePortalPersistence();
  }

  private upsertModBlockOverlay(x: number, y: number, z: number, itemId: ItemId, persist = true): void {
    this.removeModBlockOverlay(x, y, z, persist);
    const faces = getModBlockFaces(itemId);
    const fallbackUrl = getModIconDataUrl(itemId);
    if (!faces && !fallbackUrl) return;
    const def = ITEM_DEFS[itemId];
    const makeMat = (url: string | null | undefined) => {
      let tex: THREE.Texture | null = null;
      if (url) {
        const img = new Image();
        tex = new THREE.Texture(img);
        tex.magFilter = THREE.NearestFilter;
        tex.minFilter = THREE.NearestFilter;
        tex.colorSpace = THREE.SRGBColorSpace;
        img.onload = () => {
          if (tex) tex.needsUpdate = true;
        };
        img.src = url;
      }
      return new THREE.MeshStandardMaterial({
        color: tex ? 0xffffff : new THREE.Color(def?.accentColor || '#8B5CF6'),
        map: tex ?? undefined,
        emissive: def?.modGlowing ? new THREE.Color(def.accentColor || '#FACC15') : new THREE.Color(0x000000),
        emissiveIntensity: def?.modGlowing ? 0.35 : 0,
        roughness: 0.78,
        metalness: 0.05,
      });
    };
    // BoxGeometry order: +X east, -X west, +Y top, -Y bottom, +Z south, -Z north
    const mats = [
      makeMat(faces?.east || fallbackUrl),
      makeMat(faces?.west || fallbackUrl),
      makeMat(faces?.top || fallbackUrl),
      makeMat(faces?.bottom || fallbackUrl),
      makeMat(faces?.south || fallbackUrl),
      makeMat(faces?.north || fallbackUrl),
    ];
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1.006, 1.006, 1.006), mats);
    mesh.position.set(x + 0.5, y + 0.5, z + 0.5);
    this.scene.add(mesh);
    this.modBlockOverlays.set(`${x},${y},${z}`, mesh);
    if (persist) {
      this.modBlockRecords.set(`${x},${y},${z}`, itemId);
      this.saveModBlockPersistence();
    }
  }

  private removeModBlockOverlay(x: number, y: number, z: number, persist = true): void {
    const key = `${x},${y},${z}`;
    const existing = this.modBlockOverlays.get(key);
    if (!existing) return;
    this.scene.remove(existing);
    existing.geometry.dispose();
    const mats = Array.isArray(existing.material) ? existing.material : [existing.material];
    mats.forEach((m) => {
      const sm = m as THREE.MeshStandardMaterial;
      sm.map?.dispose();
      sm.dispose();
    });
    this.modBlockOverlays.delete(key);
    if (persist) {
      this.modBlockRecords.delete(key);
      this.saveModBlockPersistence();
    }
  }

  private saveModBlockPersistence(): void {
    try {
      const list = Array.from(this.modBlockRecords.entries()).map(([k, itemId]) => {
        const [x, y, z] = k.split(',').map(Number);
        return { x, y, z, itemId };
      });
      localStorage.setItem(`minecraft2_mod_blocks_${this.world.seed}`, JSON.stringify(list));
    } catch {
      // Ignore quota errors
    }
  }

  private loadModBlockPersistence(): void {
    this.loadPortalPersistence();
    try {
      const raw = localStorage.getItem(`minecraft2_mod_blocks_${this.world.seed}`);
      if (!raw) return;
      const list = JSON.parse(raw) as Array<{ x: number; y: number; z: number; itemId: ItemId }>;
      if (!Array.isArray(list)) return;
      for (const entry of list) {
        if (entry && typeof entry.x === 'number' && typeof entry.y === 'number' && typeof entry.z === 'number' && entry.itemId) {
          this.upsertModBlockOverlay(entry.x, entry.y, entry.z, entry.itemId);
        }
      }
    } catch {
      // Ignore parse errors
    }
  }

  public openStation(station: 'anvil' | 'furnace' | 'brewing'): void {
    this.activeStation = station;
    if (document.pointerLockElement) document.exitPointerLock();
    this.emitHud();
  }

  public closeStation(): void {
    if (!this.activeStation) return;
    this.activeStation = null;
    this.requestPointerLock();
    this.emitHud();
  }

  public closeTrading(): void {
    if (!this.tradingVillager) return;
    this.tradingVillager = false;
    this.requestPointerLock();
    this.emitHud();
  }

  public tradeWithVillager(
    costItem: ItemId,
    costCount: number,
    rewardItem: ItemId,
    rewardCount: number
  ): { ok: boolean; message: string } {
    if (!this.isCreative && this.inventory.getItemCount(costItem) < costCount) {
      return { ok: false, message: `Need ${costCount}× ${ITEM_DEFS[costItem]?.name ?? costItem}.` };
    }
    if (!this.isCreative) this.inventory.consumeItemById(costItem, costCount);
    this.inventory.addItem(rewardItem, rewardCount);
    this.grantXp(4);
    soundEngine.playItemPop(0.08);
    this.refreshHeldModel();
    this.emitHud();
    return { ok: true, message: `Traded for ${rewardCount}× ${ITEM_DEFS[rewardItem]?.name ?? rewardItem}!` };
  }

  public brewPotion(potionId: ItemId): { ok: boolean; message: string } {
    const RECIPES: Record<string, { ingredient: ItemId; label: string }> = {
      potion_speed: { ingredient: 'coal', label: 'Speed' },
      potion_healing: { ingredient: 'apple', label: 'Healing' },
      potion_fire_res: { ingredient: 'magma_block', label: 'Fire Resistance' },
      potion_jump: { ingredient: 'emerald', label: 'Jump Boost' },
      potion_regen: { ingredient: 'golden_apple', label: 'Regeneration' },
    };
    const rec = RECIPES[potionId];
    if (!rec) return { ok: false, message: 'Unknown potion.' };
    if (!this.isCreative) {
      if (this.inventory.getItemCount('glass_bottle') < 1) {
        return { ok: false, message: 'Need a Glass Bottle.' };
      }
      if (this.inventory.getItemCount(rec.ingredient) < 1) {
        return { ok: false, message: `Need ${ITEM_DEFS[rec.ingredient]?.name ?? rec.ingredient}.` };
      }
      this.inventory.consumeItemById('glass_bottle', 1);
      this.inventory.consumeItemById(rec.ingredient, 1);
    }
    this.inventory.addItem(potionId, 1);
    this.grantXp(8);
    soundEngine.playBell(false);
    this.refreshHeldModel();
    this.emitHud();
    return { ok: true, message: `Brewed Potion of ${rec.label}!` };
  }

  private grantXp(amount: number): void {
    if (amount <= 0) return;
    this.xpTotal += amount;
    let remaining = this.xpTotal;
    let lvl = 0;
    let need = 30;
    while (remaining >= need) {
      remaining -= need;
      lvl++;
      need = 30 + lvl * 12;
    }
    if (lvl > this.xpLevel) {
      soundEngine.playBell(true);
      this.showToast(`Level Up! Lv. ${lvl}`, 2.0);
    }
    this.xpLevel = lvl;
    this.xpProgress = remaining / need;
  }

  private hasEffect(id: string): boolean {
    return this.activeEffects.some((e) => e.id === id && e.seconds > 0);
  }

  private applyEffect(id: string, label: string, seconds: number, color: string): void {
    const existing = this.activeEffects.find((e) => e.id === id);
    if (existing) existing.seconds = Math.max(existing.seconds, seconds);
    else this.activeEffects.push({ id, label, seconds, color });
    this.emitHud();
  }

  private updateActiveEffects(dt: number): void {
    if (this.activeEffects.length === 0) return;
    let changed = false;
    for (let i = this.activeEffects.length - 1; i >= 0; i--) {
      this.activeEffects[i].seconds -= dt;
      if (this.activeEffects[i].seconds <= 0) {
        this.activeEffects.splice(i, 1);
        changed = true;
      }
    }
    if (this.hasEffect('regen') && this.health < this.maxHealth) {
      this.effectRegenAccum += dt;
      if (this.effectRegenAccum >= 2.0) {
        this.effectRegenAccum = 0;
        this.health = Math.min(this.maxHealth, this.health + 1);
        changed = true;
      }
    }
    if (changed) this.emitHud();
  }

  private handleEntityInteractResult(res: { hit: boolean; kind?: 'villager' | 'wolf' | 'cat'; tamed?: boolean; alreadyTamed?: boolean; name?: string }): void {
    if (res.kind === 'villager') {
      this.tradingVillager = true;
      if (document.pointerLockElement) document.exitPointerLock();
      this.emitHud();
    } else if (res.tamed) {
      if (!this.isCreative) this.inventory.consumeHeldItem(1);
      this.grantXp(6);
      this.showToast(`Tamed ${res.name}!`, 2.4);
      this.refreshHeldModel();
      this.emitHud();
    } else if (res.alreadyTamed) {
      this.showToast(`${res.name} is already loyal to you!`, 1.4);
    }
  }

  private toggleDoorOrTrapdoorAt(bx: number, by: number, bz: number): void {
    const key = `${bx},${by},${bz}`;
    if (this.openDoors.has(key)) {
      this.openDoors.delete(key);
      this.showToast('Closed', 0.9);
    } else {
      this.openDoors.add(key);
      this.showToast('Opened — walk through!', 1.2);
    }
    soundEngine.playPlace(BlockId.OAK_PLANKS);
  }

  private toggleLeverAt(bx: number, by: number, bz: number): void {
    soundEngine.playUiClick(1.2, 0.14);
    let toggled = 0;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dz = -1; dz <= 1; dz++) {
          const nx = bx + dx;
          const ny = by + dy;
          const nz = bz + dz;
          const b = this.world.getBlock(nx, ny, nz);
          if (b === BlockId.REDSTONE_LAMP) {
            this.world.setBlock(nx, ny, nz, BlockId.REDSTONE_LAMP_ON, true);
            toggled++;
          } else if (b === BlockId.REDSTONE_LAMP_ON) {
            this.world.setBlock(nx, ny, nz, BlockId.REDSTONE_LAMP, true);
            toggled++;
          } else if (b === BlockId.OAK_DOOR || b === BlockId.OAK_TRAPDOOR) {
            this.toggleDoorOrTrapdoorAt(nx, ny, nz);
            toggled++;
          }
        }
      }
    }
    this.showToast(toggled > 0 ? 'Lever flipped!' : 'Lever clicked', 1.2);
  }

  private toggleFishingRod(): void {
    if (!this.fishingActive) {
      this.fishingActive = true;
      this.fishingBite = false;
      this.fishingTimer = 2.6 + Math.random() * 2.2;
      this.getPlayerAimDirection(_vRayDir);
      const target = this.camera.position.clone().addScaledVector(_vRayDir, 6.5);
      target.y = Math.max(WATER_Y + 0.08, this.playerPos.y - 0.2);
      if (!this.fishingBobber) {
        const geo = new THREE.BoxGeometry(0.18, 0.22, 0.18);
        const mat = new THREE.MeshStandardMaterial({ color: '#EF4444', emissive: '#991B1B', emissiveIntensity: 0.35 });
        this.fishingBobber = new THREE.Mesh(geo, mat);
        this.scene.add(this.fishingBobber);
      }
      this.fishingBobber.position.copy(target);
      this.fishingBobber.visible = true;
      if (!this.fishingLine) {
        const lGeo = new THREE.BufferGeometry().setFromPoints([this.camera.position.clone(), target]);
        const lMat = new THREE.LineBasicMaterial({ color: 0xe5e7eb });
        this.fishingLine = new THREE.Line(lGeo, lMat);
        this.scene.add(this.fishingLine);
      }
      this.fishingLine.visible = true;
      soundEngine.playSplash(0.45);
      this.showToast('Cast line — wait for bite!', 1.8);
    } else {
      if (this.fishingBite) {
        const lootPool: ItemId[] = ['raw_fish', 'raw_fish', 'raw_fish', 'emerald', 'diamond', 'gold_ingot', 'ender_pearl', 'bow'];
        const prize = lootPool[Math.floor(Math.random() * lootPool.length)];
        this.inventory.addItem(prize, 1);
        this.grantXp(10);
        soundEngine.playItemPop(0.08);
        this.showToast(`Caught 1× ${ITEM_DEFS[prize]?.name ?? prize}!`, 2.4);
        this.refreshHeldModel();
      } else {
        this.showToast('Reeled in line', 1.1);
      }
      this.fishingActive = false;
      this.fishingBite = false;
      if (this.fishingBobber) this.fishingBobber.visible = false;
      if (this.fishingLine) this.fishingLine.visible = false;
    }
    this.emitHud();
  }

  private updateFishing(dt: number): void {
    if (!this.fishingActive || !this.fishingBobber) return;
    this.fishingTimer -= dt;
    if (!this.fishingBite && this.fishingTimer <= 0) {
      this.fishingBite = true;
      soundEngine.playSplash(0.85);
      this.showToast('Fish bite! Right-click to reel in!', 2.2);
      this.emitHud();
    }
    const bobOffset = this.fishingBite ? Math.sin(performance.now() * 0.025) * 0.14 - 0.14 : Math.sin(performance.now() * 0.004) * 0.04;
    this.fishingBobber.position.y = Math.max(WATER_Y + 0.05, this.playerPos.y - 0.2) + bobOffset;
    if (this.fishingLine) {
      const posAttr = this.fishingLine.geometry.attributes.position as THREE.BufferAttribute;
      posAttr.setXYZ(0, this.playerPos.x, this.playerPos.y + 1.15, this.playerPos.z);
      posAttr.setXYZ(1, this.fishingBobber.position.x, this.fishingBobber.position.y, this.fishingBobber.position.z);
      posAttr.needsUpdate = true;
    }
  }

  private mountVehicle(kind: 'boat' | 'minecart'): void {
    this.ridingVehicle = kind;
    if (this.vehicleMesh) {
      this.scene.remove(this.vehicleMesh);
      this.vehicleMesh = null;
    }
    const g = new THREE.Group();
    const color = kind === 'boat' ? '#8B5A2B' : '#64748B';
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(kind === 'boat' ? 1.25 : 0.96, 0.28, kind === 'boat' ? 1.85 : 1.2),
      new THREE.MeshStandardMaterial({ color, roughness: kind === 'boat' ? 0.8 : 0.35, metalness: kind === 'minecart' ? 0.65 : 0.05 })
    );
    g.add(base);
    this.scene.add(g);
    this.vehicleMesh = g;
    soundEngine.playPlace(kind === 'boat' ? BlockId.OAK_PLANKS : BlockId.IRON_ORE);
    this.showToast(`Mounted ${kind === 'boat' ? 'Boat' : 'Minecart'} — Right-click to dismount`, 2.2);
    this.emitHud();
  }

  private dismountVehicle(): void {
    if (!this.ridingVehicle) return;
    this.ridingVehicle = null;
    if (this.vehicleMesh) {
      this.scene.remove(this.vehicleMesh);
      this.vehicleMesh = null;
    }
    this.showToast('Dismounted', 1.2);
    this.emitHud();
  }

  private spawnLightningBolt(): void {
    const angle = Math.random() * Math.PI * 2;
    const dist = 12 + Math.random() * 22;
    const lx = this.playerPos.x + Math.cos(angle) * dist;
    const lz = this.playerPos.z + Math.sin(angle) * dist;
    if (!this.lightningBoltMesh) {
      const geo = new THREE.BoxGeometry(0.45, 58, 0.45);
      const mat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.95 });
      this.lightningBoltMesh = new THREE.Mesh(geo, mat);
      this.scene.add(this.lightningBoltMesh);
    }
    this.lightningBoltMesh.position.set(lx, this.playerPos.y + 24, lz);
    this.lightningBoltMesh.visible = true;
    this.lightningBoltTimer = 0.28;
  }

  public applyAnvilEdit(customName: string, enchantment: string | null, repair: boolean): boolean {
    const slot = this.inventory.getHeldItem();
    if (!slot) return false;
    if (enchantment && !this.isCreative && this.xpLevel < 1) {
      this.showToast('Need Lv. 1 XP to enchant!', 2.0);
      return false;
    }
    if (customName.trim()) {
      slot.customName = customName.trim().slice(0, 28);
    }
    if (enchantment) {
      const cur = slot.enchantments ?? [];
      if (!cur.includes(enchantment)) {
        slot.enchantments = [...cur, enchantment];
        if (!this.isCreative) {
          this.xpLevel = Math.max(0, this.xpLevel - 1);
          this.xpTotal = Math.max(0, this.xpTotal - 30);
        }
      }
    }
    if (repair) {
      this.showToast(`Forged & repaired ${slot.customName || ITEM_DEFS[slot.itemId]?.name || slot.itemId}!`, 2.2);
    } else {
      this.showToast(`Updated ${slot.customName || ITEM_DEFS[slot.itemId]?.name || slot.itemId}!`, 2.2);
    }
    soundEngine.playBell(true);
    this.emitHud();
    return true;
  }

  public smeltInFurnace(inputId: ItemId, fuelId: ItemId): { ok: boolean; message: string } {
    const SMELT_MAP: Record<string, ItemId> = {
      ancient_debris: 'netherite_scrap',
      raw_iron: 'iron_ingot',
      raw_gold: 'gold_ingot',
      raw_copper: 'copper_ingot',
      sand: 'glass',
      cobblestone: 'stone',
      oak_log: 'charcoal',
      raw_beef: 'cooked_beef',
      raw_porkchop: 'cooked_porkchop',
    };
    const outId = SMELT_MAP[inputId];
    if (!outId) return { ok: false, message: 'Item cannot be smelted.' };
    if (!this.isCreative) {
      if (this.inventory.getItemCount(inputId) < 1) {
        return { ok: false, message: `Need ${ITEM_DEFS[inputId]?.name ?? inputId}.` };
      }
      if (this.inventory.getItemCount(fuelId) < 1) {
        return { ok: false, message: `Need fuel (${ITEM_DEFS[fuelId]?.name ?? fuelId}).` };
      }
      this.inventory.consumeItemById(inputId, 1);
      this.inventory.consumeItemById(fuelId, 1);
    }
    this.inventory.addItem(outId, 1);
    soundEngine.playPlace(BlockId.FIRE);
    this.refreshHeldModel();
    this.emitHud();
    return { ok: true, message: `Smelted 1× ${ITEM_DEFS[outId]?.name ?? outId}!` };
  }

  public craftModRecipe(inputIds: ItemId[], outputId: ItemId, outputCount: number): { ok: boolean; message: string } {
    if (!this.isCreative) {
      const counts = new Map<ItemId, number>();
      for (const id of inputIds) counts.set(id, (counts.get(id) ?? 0) + 1);
      for (const [id, need] of counts.entries()) {
        if (this.inventory.getItemCount(id) < need) {
          return { ok: false, message: `Missing ${ITEM_DEFS[id]?.name ?? id}` };
        }
      }
      for (const [id, need] of counts.entries()) {
        this.inventory.consumeItemById(id, need);
      }
    }
    this.inventory.addItem(outputId, Math.max(1, outputCount));
    soundEngine.playItemPop(0.08);
    this.refreshHeldModel();
    this.emitHud();
    return { ok: true, message: `Crafted ${outputCount}× ${ITEM_DEFS[outputId]?.name ?? outputId}!` };
  }

  private summonDimensionBossAt(x: number, y: number, z: number): void {
    const dim = findCustomDimensionAt(x, z);
    const inNether = isInNetherCoords(x, z);
    const bossName = dim ? `${dim.name} Guardian` : inNether ? 'Infernal Sovereign' : 'Overworld Warden';
    const bossColor = dim?.portalColor || (inNether ? '#F97316' : '#A855F7');
    this.entityManager.spawnBossAt(x + 0.5, y + 1, z + 0.5, bossName, bossColor);
    soundEngine.playBell(true);
    this.showToast(`${bossName} has awakened!`, 3.0);
    this.emitHud();
  }

  private tryUseFunctionalHeldItem(): boolean {
    const held = this.inventory.getHeldItem();
    if (!held) return false;
    const id = held.itemId;
    if (id === 'bow' || id === 'crossbow') {
      if (!this.isCreative && this.inventory.getItemCount('arrow') < 1) {
        this.showToast('Need Arrows to shoot!', 1.5);
        return true;
      }
      if (!this.isCreative) this.inventory.consumeItemById('arrow', 1);
      this.getPlayerAimDirection(_vRayDir);
      const origin = this.camera.position.clone().addScaledVector(_vRayDir, 0.7);
      this.spawnProjectile('arrow', origin, _vRayDir.clone(), id === 'crossbow' ? 11 : 7);
      soundEngine.playItemPop(0.18);
      this.swingTimer = 0.7;
      this.emitHud();
      return true;
    }
    if (id === 'ender_pearl') {
      if (!this.isCreative) this.inventory.consumeHeldItem(1);
      this.getPlayerAimDirection(_vRayDir);
      const origin = this.camera.position.clone().addScaledVector(_vRayDir, 0.7);
      this.spawnProjectile('ender_pearl', origin, _vRayDir.clone(), 0);
      soundEngine.playJump();
      this.refreshHeldModel();
      this.emitHud();
      return true;
    }
    if (id === 'fire_charge') {
      if (!this.isCreative) this.inventory.consumeHeldItem(1);
      this.getPlayerAimDirection(_vRayDir);
      const origin = this.camera.position.clone().addScaledVector(_vRayDir, 0.7);
      this.spawnProjectile('arrow', origin, _vRayDir.clone(), 12);
      soundEngine.playPlace(BlockId.FIRE);
      this.refreshHeldModel();
      this.emitHud();
      return true;
    }
    if (id === 'spyglass') {
      this.spyglassActive = !this.spyglassActive;
      this.showToast(this.spyglassActive ? 'Spyglass Zoom ON' : 'Spyglass Zoom OFF', 1.1);
      this.emitHud();
      return true;
    }
    if (id === 'shield') {
      this.shieldBlocking = true;
      this.shieldTimer = 1.1;
      soundEngine.playBell(false);
      this.emitHud();
      return true;
    }
    if (id === 'fishing_rod') {
      this.toggleFishingRod();
      return true;
    }
    if (id === 'boat' || id === 'minecart') {
      this.mountVehicle(id as 'boat' | 'minecart');
      return true;
    }
    if (id === 'potion_speed' || id === 'potion_healing' || id === 'potion_fire_res' || id === 'potion_jump' || id === 'potion_regen') {
      if (!this.isCreative) this.inventory.consumeHeldItem(1);
      if (id === 'potion_healing') {
        this.health = Math.min(this.maxHealth, this.health + 10);
        this.hunger = Math.min(this.maxHunger, this.hunger + 6);
        this.showToast('Restored +5 Hearts!', 1.8);
      } else if (id === 'potion_speed') {
        this.applyEffect('speed', 'Speed', 45, '#38BDF8');
        this.showToast('Speed Boost (45s)', 1.8);
      } else if (id === 'potion_fire_res') {
        this.applyEffect('fire_res', 'Fire Res', 60, '#F97316');
        this.showToast('Fire Resistance (60s)', 1.8);
      } else if (id === 'potion_jump') {
        this.applyEffect('jump', 'Jump Boost', 45, '#4ADE80');
        this.showToast('Jump Boost (45s)', 1.8);
      } else if (id === 'potion_regen') {
        this.applyEffect('regen', 'Regen', 30, '#EC4899');
        this.showToast('Regeneration (30s)', 1.8);
      }
      soundEngine.playItemPop(0.12);
      this.refreshHeldModel();
      this.emitHud();
      return true;
    }
    return false;
  }

  private spawnProjectile(
    kind: 'arrow' | 'ender_pearl' | 'fireball' | 'enemy_arrow',
    origin: THREE.Vector3,
    dir: THREE.Vector3,
    damage: number
  ): void {
    const geo =
      kind === 'ender_pearl' || kind === 'fireball'
        ? new THREE.SphereGeometry(kind === 'fireball' ? 0.22 : 0.16, 8, 8)
        : new THREE.BoxGeometry(0.08, 0.08, 0.65);
    const mat = new THREE.MeshStandardMaterial({
      color: kind === 'ender_pearl' ? '#14B8A6' : kind === 'fireball' ? '#F97316' : '#CBD5E1',
      emissive: kind === 'ender_pearl' ? '#14B8A6' : kind === 'fireball' ? '#EA580C' : '#000000',
      emissiveIntensity: kind === 'ender_pearl' || kind === 'fireball' ? 0.9 : 0,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(origin);
    mesh.lookAt(origin.clone().add(dir));
    this.scene.add(mesh);
    const speed = kind === 'arrow' ? 28 : kind === 'ender_pearl' ? 20 : kind === 'fireball' ? 14 : 18;
    this.projectiles.push({
      kind,
      mesh,
      pos: origin.clone(),
      vel: dir.clone().normalize().multiplyScalar(speed),
      damage,
      life: 4.5,
    });
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      if (p.kind !== 'fireball') p.vel.y -= 12 * dt;
      p.pos.addScaledVector(p.vel, dt);
      p.mesh.position.copy(p.pos);
      if (p.vel.lengthSq() > 0.1) p.mesh.lookAt(p.pos.clone().add(p.vel));

      const b = this.world.getBlock(Math.floor(p.pos.x), Math.floor(p.pos.y), Math.floor(p.pos.z));
      let remove = p.life <= 0 || Boolean(BLOCK_DEFS[b]?.solid);

      if (p.kind === 'arrow') {
        const drops = this.entityManager.damageMobsInRadius(p.pos, 1.1, p.damage);
        if (drops.length > 0) {
          for (const d of drops) this.inventory.addItem(d.itemId, d.count);
          soundEngine.playMobHit();
          remove = true;
        }
      } else if (p.kind === 'enemy_arrow' || p.kind === 'fireball') {
        if (p.pos.distanceTo(this.playerPos.clone().add(new THREE.Vector3(0, 1.0, 0))) < 1.15) {
          this.applyPlayerDamage(p.damage, p.kind === 'fireball' ? 'Blaze Fireball' : 'Skeleton Arrow');
          remove = true;
        }
      }

      if (remove) {
        if (p.kind === 'ender_pearl' && p.life > 0) {
          this.playerPos.set(p.pos.x, p.pos.y + 0.6, p.pos.z);
          this.playerVel.set(0, 0, 0);
          soundEngine.playBell(true);
          this.showToast('Warped with Ender Pearl!', 1.4);
        }
        this.scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        (p.mesh.material as THREE.Material).dispose();
        this.projectiles.splice(i, 1);
      }
    }
  }

  private triggerExplosionAt(x: number, y: number, z: number, radius: number): void {
    const r = Math.max(1.5, Math.min(4.8, radius));
    const ri = Math.ceil(r);
    const cx = Math.floor(x);
    const cy = Math.floor(y);
    const cz = Math.floor(z);
    for (let dx = -ri; dx <= ri; dx++) {
      for (let dy = -ri; dy <= ri; dy++) {
        for (let dz = -ri; dz <= ri; dz++) {
          if (dx * dx + dy * dy + dz * dz <= r * r && cy + dy > 1) {
            const bid = this.world.getBlock(cx + dx, cy + dy, cz + dz);
            if (bid !== BlockId.AIR && bid !== BlockId.OBSIDIAN && bid !== BlockId.NETHER_PORTAL) {
              this.world.setBlock(cx + dx, cy + dy, cz + dz, BlockId.AIR, true);
              this.removeModBlockOverlay(cx + dx, cy + dy, cz + dz);
            }
          }
        }
      }
    }
    this.spawnBlockParticles(cx, cy, cz, BlockId.TNT, 18);
    soundEngine.playBreak(BlockId.TNT);
    const drops = this.entityManager.damageMobsInRadius(new THREE.Vector3(x, y, z), r + 1.5, 16);
    for (const d of drops) this.inventory.addItem(d.itemId, d.count);
    const pDist = this.playerPos.distanceTo(new THREE.Vector3(x, y, z));
    if (pDist < r + 2.2) {
      this.applyPlayerDamage(Math.round((1 - pDist / (r + 2.5)) * 11), 'Explosion');
    }
    this.emitHud();
  }

  private updateDimensionAtmosphere(dt: number): void {
    this.dimParticleTime += dt;
    // Animate glowing custom portal planes so they shimmer with the exact chosen portalColor
    if (this.portalGlowMeshes.size > 0) {
      const pulse = 0.62 + Math.sin(this.dimParticleTime * 3.8) * 0.16;
      for (const mesh of this.portalGlowMeshes.values()) {
        const m = mesh.material as THREE.MeshBasicMaterial;
        m.opacity = pulse;
      }
    }

    const dim = findCustomDimensionAt(this.playerPos.x, this.playerPos.z);
    const biome = !dim ? findCustomBiomeAt(this.playerPos.x, this.playerPos.z, this.world.seed) : null;
    const pType: DimensionParticleType =
      dim?.particleType ?? biome?.particleType ?? (dim ? 'sparkles' : 'none');

    if ((!dim && !biome) || pType === 'none') {
      if (this.dimParticles) this.dimParticles.visible = false;
      return;
    }

    const preset = DIMENSION_PARTICLE_PRESETS.find((p) => p.id === pType);
    const pColor =
      dim?.particleColor || biome?.particleColor || (pType === 'sparkles' ? dim?.portalColor : undefined) || preset?.defaultColor || '#CBD5E1';
    const density = Math.max(0, Math.min(100, dim?.particleDensity ?? biome?.particleDensity ?? 55));

    if (!this.dimParticles) {
      const count = 260;
      const pos = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        pos[i * 3] = (Math.random() - 0.5) * 34;
        pos[i * 3 + 1] = Math.random() * 20;
        pos[i * 3 + 2] = (Math.random() - 0.5) * 34;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      this.dimParticleMat = new THREE.PointsMaterial({
        size: 0.22,
        transparent: true,
        opacity: 0.85,
        color: pColor,
        depthWrite: false,
      });
      this.dimParticles = new THREE.Points(geo, this.dimParticleMat);
      this.scene.add(this.dimParticles);
    }

    const activeCount = Math.max(12, Math.round((density / 100) * 260));
    this.dimParticles.geometry.setDrawRange(0, activeCount);
    this.dimParticles.visible = density > 0;
    this.dimParticles.position.set(this.playerPos.x, this.playerPos.y - 6, this.playerPos.z);

    if (this.dimParticleMat) {
      this.dimParticleMat.color.set(pColor);
      this.dimParticleMat.size =
        pType === 'ash' ? 0.19 : pType === 'snow' ? 0.25 : pType === 'embers' ? 0.18 : pType === 'spores' ? 0.24 : 0.21;
      this.dimParticleMat.opacity =
        pType === 'ash' ? 0.72 : pType === 'spores' ? 0.82 : pType === 'void' ? 0.65 : 0.88;
    }

    const attr = this.dimParticles.geometry.attributes.position as THREE.BufferAttribute;
    const t = this.dimParticleTime;
    for (let i = 0; i < activeCount; i++) {
      let px = attr.getX(i);
      let py = attr.getY(i);
      let pz = attr.getZ(i);
      if (pType === 'embers') {
        py += dt * (2.8 + (i % 5) * 0.45);
        px += Math.sin(t * 2.1 + i) * dt * 0.9;
        pz += Math.cos(t * 1.8 + i * 0.7) * dt * 0.9;
        if (py > 20) py = 0;
      } else if (pType === 'ash') {
        py -= dt * (0.95 + (i % 4) * 0.22);
        px += Math.sin(t * 0.85 + i * 0.37) * dt * 1.3 + dt * 0.35;
        pz += Math.cos(t * 0.75 + i * 0.51) * dt * 1.1;
        if (py < 0) py = 20;
      } else if (pType === 'snow') {
        py -= dt * (1.25 + (i % 3) * 0.25);
        px += Math.sin(t * 1.1 + i) * dt * 0.7;
        pz += Math.cos(t * 0.9 + i) * dt * 0.65;
        if (py < 0) py = 20;
      } else if (pType === 'spores') {
        py += Math.sin(t * 1.3 + i * 0.9) * dt * 0.65;
        px += Math.cos(t * 0.6 + i * 0.4) * dt * 0.5;
        pz += Math.sin(t * 0.5 + i * 0.6) * dt * 0.5;
        if (py < 0) py = 18;
        if (py > 20) py = 2;
      } else {
        py -= dt * (pType === 'void' ? 1.7 : 2.3);
        if (py < 0) py = 20;
      }
      if (px > 17) px -= 34;
      if (px < -17) px += 34;
      if (pz > 17) pz -= 34;
      if (pz < -17) pz += 34;
      attr.setXYZ(i, px, py, pz);
    }
    attr.needsUpdate = true;
  }

  private tryIgniteNetherPortalAt(sx: number, sy: number, sz: number): boolean {
    // Check custom dimension portal frames first, then Obsidian -> Nether
    const customDims = getEnabledModDimensions();
    const candidates: Array<{ frameBlockId: BlockId; dim: CustomModDimension | null }> = [];
    for (const d of customDims) {
      const fid = resolveDimensionBlockId(d.portalFrameRef);
      if (fid !== BlockId.AIR) {
        candidates.push({ frameBlockId: fid, dim: d });
      }
    }
    candidates.push({ frameBlockId: BlockId.OBSIDIAN, dim: null });

    for (const candidate of candidates) {
      const frameId = candidate.frameBlockId;
      for (const axis of [0, 1] as const) {
        const dx = axis === 0 ? 1 : 0;
        const dz = axis === 1 ? 1 : 0;
        const getAt = (u: number, v: number) => this.world.getBlock(sx + u * dx, sy + v, sz + u * dz);
        const isEmpty = (b: BlockId) => b === BlockId.AIR || b === BlockId.FIRE;
        if (!isEmpty(getAt(0, 0))) continue;

        let minU = 0;
        while (minU > -12 && isEmpty(getAt(minU - 1, 0))) minU--;
        let maxU = 0;
        while (maxU < 12 && isEmpty(getAt(maxU + 1, 0))) maxU++;
        const width = maxU - minU + 1;
        if (width < 2 || width > 12) continue;

        let minV = 0;
        while (minV > -12 && isEmpty(getAt(0, minV - 1))) minV--;
        let maxV = 0;
        while (maxV < 12 && isEmpty(getAt(0, maxV + 1))) maxV++;
        const height = maxV - minV + 1;
        if (height < 3 || height > 12) continue;

        let valid = true;
        for (let u = minU; u <= maxU && valid; u++) {
          if (getAt(u, minV - 1) !== frameId || getAt(u, maxV + 1) !== frameId) {
            valid = false;
          }
        }
        for (let v = minV; v <= maxV && valid; v++) {
          if (getAt(minU - 1, v) !== frameId || getAt(maxU + 1, v) !== frameId) {
            valid = false;
          }
        }
        for (let u = minU; u <= maxU && valid; u++) {
          for (let v = minV; v <= maxV && valid; v++) {
            if (!isEmpty(getAt(u, v))) valid = false;
          }
        }
        if (!valid) continue;

        for (let u = minU; u <= maxU; u++) {
          for (let v = minV; v <= maxV; v++) {
            const tx = sx + u * dx;
            const ty = sy + v;
            const tz = sz + u * dz;
            this.world.setBlock(tx, ty, tz, BlockId.NETHER_PORTAL, true);
            if (candidate.dim) {
              this.portalDimMap.set(`${tx},${ty},${tz}`, candidate.dim.id);
              this.upsertPortalGlowMesh(tx, ty, tz, candidate.dim.portalColor, axis);
            } else {
              this.portalDimMap.delete(`${tx},${ty},${tz}`);
              this.removePortalGlowMesh(tx, ty, tz);
            }
          }
        }
        this.savePortalPersistence();
        this.swingTimer = 0.9;
        soundEngine.playBell(true);
        this.showToast(
          candidate.dim
            ? `${candidate.dim.name} Portal ignited! Step inside!`
            : 'Nether Portal ignited! Step inside!',
          2.6
        );
        this.emitHud();
        return true;
      }
    }
    return false;
  }

  private tryUseFlintAndSteel(hit: VoxelHit): void {
    const px = hit.bx + hit.nx;
    const py = hit.by + hit.ny;
    const pz = hit.bz + hit.nz;
    if (py < 0 || py >= WORLD_Y) return;
    if (this.tryIgniteNetherPortalAt(px, py, pz)) return;
    const existing = this.world.getBlock(px, py, pz);
    if (existing === BlockId.AIR) {
      this.world.setBlock(px, py, pz, BlockId.FIRE, true);
      this.swingTimer = 0.9;
      soundEngine.playPlace(BlockId.TORCH);
      this.emitHud();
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

    if (brokenId === BlockId.BED || brokenId === BlockId.BED_HEAD) {
      this.world.breakBedPair(hit.bx, hit.by, hit.bz, brokenId);
      this.bbs?.recordBlockEvent('break', hit.bx, hit.by, hit.bz, brokenId, BlockId.AIR);
    } else {
      this.world.setBlock(hit.bx, hit.by, hit.bz, BlockId.AIR, true);
      this.removeModBlockOverlay(hit.bx, hit.by, hit.bz);
      this.portalDimMap.delete(`${hit.bx},${hit.by},${hit.bz}`);
      this.removePortalGlowMesh(hit.bx, hit.by, hit.bz);
      this.savePortalPersistence();
      this.bbs?.recordBlockEvent('break', hit.bx, hit.by, hit.bz, brokenId, BlockId.AIR);
    }
    soundEngine.playBreak(brokenId);
    this.spawnBlockParticles(hit.bx, hit.by, hit.bz, brokenId, 11);

    const def = BLOCK_DEFS[brokenId];
    if (!this.isCreative && def?.dropItem) {
      this.inventory.addItem(def.dropItem, def.dropCount);
      soundEngine.playItemPop(0.065);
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
      if (brokenId === BlockId.COAL_ORE) this.grantXp(4);
      else if (brokenId === BlockId.IRON_ORE) this.grantXp(7);
      else if (brokenId === BlockId.DIAMOND_ORE) this.grantXp(18);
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
    if (py < 0 || py >= WORLD_Y) return;

    const targetExisting = this.world.getBlock(px, py, pz);
    if (targetExisting !== BlockId.AIR && targetExisting !== BlockId.WATER) return;

    const placeId = itemDef.placeBlock;
    if (placeId === BlockId.LILY_PAD && targetExisting === BlockId.WATER) return;
    const overlapsPlayerBox = (bx: number, by: number, bz: number): boolean => {
      const hw = 0.29;
      return (
        this.playerPos.x + hw > bx &&
        this.playerPos.x - hw < bx + 1 &&
        this.playerPos.z + hw > bz &&
        this.playerPos.z - hw < bz + 1 &&
        this.playerPos.y + 1.8 > by &&
        this.playerPos.y < by + 1
      );
    };

    if (BLOCK_DEFS[placeId]?.solid && overlapsPlayerBox(px, py, pz)) {
      return;
    }

    if (placeId === BlockId.BED) {
      const dir = this.world.getBedFacingFromYaw(this.yaw);
      const [dx, dz] = BED_DIR_VECTORS[dir];
      const hx = px + dx;
      const hz = pz + dz;
      const headExisting = this.world.getBlock(hx, py, hz);
      if (
        (headExisting !== BlockId.AIR && headExisting !== BlockId.WATER) ||
        overlapsPlayerBox(hx, py, hz)
      ) {
        this.showToast('Need 2 free blocks to place a bed', 2.0);
        return;
      }
      this.world.placeBedPair(px, py, pz, dir);
      this.bbs?.recordBlockEvent('place', px, py, pz, targetExisting, BlockId.BED);
      this.bbs?.recordBlockEvent('place', hx, py, hz, headExisting, BlockId.BED_HEAD);
    } else {
      if (placeId === BlockId.CHEST) {
        this.world.initEmptyChest(px, py, pz);
      }
      this.world.setBlock(px, py, pz, placeId, true);
      if (itemDef.isModEntry && itemDef.modKind === 'block') {
        this.upsertModBlockOverlay(px, py, pz, held.itemId);
      } else {
        this.removeModBlockOverlay(px, py, pz);
      }
      this.bbs?.recordBlockEvent('place', px, py, pz, targetExisting, placeId);
    }

    if (!this.isCreative) {
      this.inventory.consumeHeldItem(1);
    }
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

  // ---- BBS / Blockbuster Studio Public API ----
  public setBbsListener(cb: ((snap: BbsStudioSnapshot) => void) | null): void {
    this.onBbsUpdate = cb;
    if (cb && this.bbs) {
      cb(this.bbs.getSnapshot());
    }
  }

  private clearActiveInputs(): void {
    this.keys.clear();
    this.mouseLeftDown = false;
    this.mouseRightJustPressed = false;
    this.draggingLook = false;
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.touchSprint = false;
    this.touchMineDown = false;
    this.touchJumpHeld = false;
    this.touchCrouchActive = false;
  }

  public setBuilderListener(fn: ((snap: BuilderSnapshot) => void) | null): void {
    this.onBuilderUpdate = fn;
    this.builder?.setListener(fn);
  }

  public setBuilderOpen(open: boolean): void {
    this.builder?.setOpen(open);
    if (open && this.onBuilderUpdate) {
      this.builder?.emit();
    }
  }

  public setBuilderFreeCamMove(fwd: number, right: number, up: number): void {
    this.freeCamFwdBtn = fwd;
    this.freeCamRightBtn = right;
    this.freeCamVertBtn = up;
  }

  public setBuilderJoyMove(fwd: number, right: number): void {
    this.freeCamFwdBtn = THREE.MathUtils.clamp(fwd, -1, 1);
    this.freeCamRightBtn = THREE.MathUtils.clamp(right, -1, 1);
  }

  public setBuilderVertMove(up: number): void {
    this.freeCamVertBtn = THREE.MathUtils.clamp(up, -1, 1);
  }

  public setBbsOpen(open: boolean): void {
    if (!this.bbs) return;
    if (open) {
      this.exitPointerLock();
      this.clearActiveInputs();
      this.freeCamPos.copy(this.camera.position);
      if (this.builder?.open) this.builder.setOpen(false);
    } else {
      this.clearActiveInputs();
      if (this.videoRecorder && this.videoRecorder.state !== 'inactive') {
        this.bbsToggleVideoRecording();
      }
    }
    this.bbs.setOpen(open);
    this.emitHud();
  }

  public setBbsTab(tab: BbsTab): void {
    this.bbs?.setTab(tab);
    this.syncBoneGizmo();
  }

  public setBbsDrawerExpanded(expanded: boolean): void {
    this.bbs?.setDrawerExpanded(expanded);
  }

  public setBbsHideUi(hide: boolean): void {
    this.bbs?.setHideUi(hide);
  }

  public setBbsFreeCam(active: boolean): void {
    if (!this.bbs) return;
    this.clearActiveInputs();
    if (active) {
      this.freeCamPos.copy(this.camera.position);
      this.syncLookAngles(this.camera.rotation.y, this.camera.rotation.x);
    }
    this.bbs.setFreeCam(active);
  }

  public setBbsPlaying(playing: boolean): void {
    this.bbs?.setPlaying(playing);
  }

  public toggleBbsPlayback(): void {
    if (!this.bbs) return;
    if (!this.bbs.hasProjects) {
      this.setBbsOpen(true);
      this.showToast('Name your first project to start', 2.2);
      return;
    }
    const p = this.bbs.activeProject;
    const hasContent =
      p.actors.length > 0 || p.replays.length > 0 || p.cameraKeyframes.length > 0;
    if (!hasContent) {
      this.setBbsOpen(true);
      this.showToast('Add an actor or Demo Scene in Studio first', 2.4);
      return;
    }
    const next = !this.bbs.playing;
    this.bbs.setPlaying(next);
    this.showToast(next ? `Playing "${p.name}"` : 'Animation paused', 1.8);
  }

  public setBbsPlayhead(time: number): void {
    this.bbs?.setPlayhead(time);
  }

  public setBbsPlaybackSpeed(speed: number): void {
    this.bbs?.setPlaybackSpeed(speed);
  }

  public setBbsShowPathPreview(show: boolean): void {
    this.bbs?.setShowPathPreview(show);
  }

  public setBbsCameraRoll(rad: number): void {
    this.bbs?.setCameraRoll(rad);
  }

  public setBbsCameraFov(deg: number): void {
    this.bbs?.setCameraFov(deg);
  }

  public bbsCreateProject(name: string): void {
    this.bbs?.createProject(name, this.world.seed);
  }

  public bbsSelectProject(id: string): void {
    this.bbs?.selectProject(id);
  }

  public bbsRenameProject(name: string): void {
    this.bbs?.renameActiveProject(name);
  }

  public bbsDuplicateProject(): void {
    this.bbs?.duplicateActiveProject();
  }

  public bbsDeleteProject(id: string): void {
    this.bbs?.deleteProject(id);
  }

  public bbsUpdateProjectSettings(
    partial: Partial<
      Pick<
        BbsProject,
        | 'duration'
        | 'fps'
        | 'loop'
        | 'cameraInterp'
        | 'useCameraPath'
        | 'aspectGuide'
        | 'overrideTimeOfDay'
        | 'timeOfDay'
      >
    >
  ): void {
    this.bbs?.updateProjectSettings(partial);
  }

  public bbsExportProjectJson(): void {
    if (!this.bbs) return;
    const json = this.bbs.exportActiveProjectJson();
    const safeName = this.bbs.activeProject.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'bbs-project';
    void saveDeviceFile(json, `${safeName}.bbs.json`, {
      mimeType: 'application/octet-stream',
      label: 'project',
    }).then((res) => {
      this.showToast(res.message, 2.8);
    });
  }

  public bbsImportProjectJson(raw: string): void {
    if (!this.bbs) return;
    const res = this.bbs.importProjectJson(raw);
    this.showToast(res.message, 2.4);
  }

  private bytesToBase64(bytes: Uint8Array): string {
    const step = 0x8000;
    let bin = '';
    for (let i = 0; i < bytes.length; i += step) {
      bin += String.fromCharCode(...bytes.subarray(i, Math.min(bytes.length, i + step)));
    }
    return btoa(bin);
  }

  private base64ToBytes(b64: string): Uint8Array {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      out[i] = bin.charCodeAt(i);
    }
    return out;
  }

  public async exportBm2Film(): Promise<void> {
    if (!this.bbs || !this.world) return;
    this.inventory.returnCraftingAndCursorToBag();
    const inv = this.inventory.cloneState(this.usingCraftingTable);
    const modifiedChunks = this.world.getModifiedChunks().map((c) => ({
      key: c.key,
      dataBase64: this.bytesToBase64(c.data),
    }));

    const bundle: Bm2FilmBundle = {
      format: 'minecraft2-bm2',
      version: 1,
      savedAt: Date.now(),
      world: {
        id: this.worldId,
        name: this.worldName,
        seed: this.world.seed,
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
        bedFacings: this.world.exportBedFacings(),
        modifiedChunks,
        isFlying: this.isFlying,
        canFly: this.canFly,
        povMode: this.povMode,
      },
      project: this.bbs.activeProject,
      studio: {
        playhead: this.bbs.playhead,
        freeCam: this.bbs.freeCam,
        freeCamPos: [this.freeCamPos.x, this.freeCamPos.y, this.freeCamPos.z],
        cameraRoll: this.bbs.cameraRoll,
        cameraFov: this.bbs.cameraFov,
      },
    };

    const baseName = `${this.worldName || 'world'}-${this.bbs.activeProject.name || 'film'}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'minecraft2-film';
    const filename = `${baseName}.bm2`;
    const json = JSON.stringify(bundle);
    const res = await saveBm2FilmFile(json, filename);
    this.showToast(res.message, 2.8);
  }

  public async importBm2Film(raw: string): Promise<{ ok: boolean; message: string }> {
    try {
      const parsed = JSON.parse(raw) as Partial<Bm2FilmBundle>;
      if (
        !parsed ||
        parsed.format !== 'minecraft2-bm2' ||
        !parsed.world ||
        !parsed.project ||
        typeof parsed.world.seed !== 'number'
      ) {
        return { ok: false, message: 'Invalid .bm2 film file' };
      }

      const w = parsed.world;
      const newWorldId = `world_bm2_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
      const decodedChunks = Array.isArray(w.modifiedChunks)
        ? w.modifiedChunks
            .filter((c) => c && typeof c.key === 'string' && typeof c.dataBase64 === 'string')
            .map((c) => ({
              key: c.key,
              data: this.base64ToBytes(c.dataBase64),
            }))
        : [];

      const sanitizeSlots = (arr: unknown, len: number): NullableSlot[] => {
        const list = Array.isArray(arr) ? arr : [];
        return Array.from({ length: len }, (_, i) => {
          const item = list[i] as { itemId?: string; count?: number } | null;
          if (
            item &&
            typeof item.itemId === 'string' &&
            ITEM_DEFS[item.itemId as ItemId] &&
            Number(item.count) > 0
          ) {
            return { itemId: item.itemId as ItemId, count: Math.floor(Number(item.count)) };
          }
          return null;
        });
      };

      const record: SavedWorldRecord = {
        id: newWorldId,
        name: (typeof w.name === 'string' && w.name.trim()) ? w.name.trim().slice(0, 40) : 'Imported Film World',
        seed: Math.trunc(w.seed),
        updatedAt: Date.now(),
        playerPos: [
          Number.isFinite(w.playerPos?.[0]) ? w.playerPos[0] : 0,
          Number.isFinite(w.playerPos?.[1]) ? w.playerPos[1] : 20,
          Number.isFinite(w.playerPos?.[2]) ? w.playerPos[2] : 0,
        ],
        yaw: Number.isFinite(w.yaw) ? w.yaw : -0.35,
        pitch: Number.isFinite(w.pitch) ? w.pitch : -0.12,
        dayElapsed: Number.isFinite(w.dayElapsed) ? w.dayElapsed : DAY_DURATION_SECONDS * 0.28,
        endlessMode: Boolean(w.endlessMode ?? true),
        goals: w.goals ?? {
          logsGathered: 0,
          logsTarget: 4,
          stoneMined: 0,
          stoneTarget: 4,
          itemsCrafted: 0,
          craftTarget: 2,
          shelterPlaced: 0,
          shelterTarget: 8,
        },
        selectedHotbarIndex: Math.max(0, Math.min(8, Number(w.selectedHotbarIndex ?? 0))),
        hotbar: sanitizeSlots(w.hotbar, 9),
        bag: sanitizeSlots(w.bag, 27),
        armor: sanitizeSlots(w.armor, 4),
        chestInventories: Array.isArray(w.chestInventories)
          ? w.chestInventories.map((ch) => ({
              key: String(ch.key),
              slots: sanitizeSlots(ch.slots, 27),
            }))
          : [],
        bedFacings: Array.isArray(w.bedFacings) ? w.bedFacings : [],
        modifiedChunks: decodedChunks,
      };

      await saveWorldToDB(record);
      this.loadSavedWorld(record);
      this.canFly = Boolean(w.canFly || w.isFlying);
      this.isFlying = Boolean(w.isFlying);
      if (w.povMode === 'first' || w.povMode === 'third_back' || w.povMode === 'third_front') {
        this.povMode = w.povMode;
      }

      if (this.bbs) {
        const st = parsed.studio;
        this.bbs.importFilmBundleProject(
          parsed.project,
          newWorldId,
          record.seed,
          st?.playhead ?? 0,
          st?.cameraRoll ?? 0,
          st?.cameraFov ?? 70
        );
        if (st && Array.isArray(st.freeCamPos) && st.freeCamPos.every((n) => Number.isFinite(n))) {
          this.freeCamPos.set(st.freeCamPos[0], st.freeCamPos[1], st.freeCamPos[2]);
        } else {
          this.freeCamPos.copy(this.playerPos).add(new THREE.Vector3(0, 2.2, 0));
        }
        this.bbs.setFreeCam(Boolean(st?.freeCam));
      }

      this.startGame();
      this.setBbsOpen(true);
      this.showToast(`Imported "${record.name}" + film!`, 3.0);
      return { ok: true, message: `Imported "${record.name}"` };
    } catch {
      return { ok: false, message: 'Could not read .bm2 film file' };
    }
  }

  public bbsCreateDemoScene(): void {
    if (!this.bbs) return;
    this.bbs.createDemoScene(
      this.playerPos.x,
      this.playerPos.y,
      this.playerPos.z,
      this.yaw,
      (x, z) => this.world.getSurfaceY(x, z)
    );
    this.showToast('Demo scene created & playing!', 2.4);
  }

  public bbsSpawnActorHere(skin: BbsSkinPreset, name?: string): void {
    if (!this.bbs) return;
    const dist = 3.2;
    const sx = this.playerPos.x - Math.sin(this.yaw) * dist;
    const sz = this.playerPos.z - Math.cos(this.yaw) * dist;
    const sy = this.world.getSurfaceY(sx, sz);
    const faceYaw = this.yaw + Math.PI;
    this.bbs.spawnActor(sx, sy, sz, faceYaw, skin, name);
  }

  public bbsSelectActor(id: string | null): void {
    this.bbs?.selectActor(id);
  }

  public bbsUpdateActor(id: string, patch: Partial<BbsActor>): void {
    this.bbs?.updateActor(id, patch);
  }

  public bbsApplyEmote(emote: BbsEmotePreset): void {
    this.bbs?.applyEmoteToSelected(emote);
  }

  public bbsUpdateBone(key: keyof BbsBonePose, value: number): void {
    this.bbs?.updateSelectedBone(key, value);
  }

  public bbsAddPoseKeyframe(): void {
    this.bbs?.addPoseKeyframeForSelected();
    this.showToast('Pose keyframe saved', 1.6);
  }

  public bbsDeletePoseKeyframe(id: string): void {
    this.bbs?.deletePoseKeyframeForSelected(id);
  }

  public bbsClearPoseKeyframes(): void {
    this.bbs?.clearPoseKeyframesForSelected();
  }

  public bbsSetSelectedBone(bone: BbsBoneId): void {
    this.bbs?.setSelectedBone(bone);
    this.syncBoneGizmo();
  }

  public bbsSetGizmoMode(mode: BbsGizmoMode): void {
    this.bbs?.setGizmoMode(mode);
    this.syncBoneGizmo();
  }

  public bbsResetBone(bone: BbsBoneId): void {
    this.bbs?.resetBoneForSelected(bone);
    this.syncBoneGizmo();
  }

  public bbsUpdateBoneVector(kind: 'pos' | 'scale', bone: BbsBoneId, vec: [number, number, number]): void {
    this.bbs?.updateSelectedBoneVector(kind, bone, vec);
  }

  public bbsSpawnProp(kind: BbsPropKind): void {
    if (!this.bbs) return;
    const dist = 3.2;
    const sx = this.playerPos.x - Math.sin(this.yaw) * dist;
    const sz = this.playerPos.z - Math.cos(this.yaw) * dist;
    const sy = this.world.getSurfaceY(sx, sz) + (kind === 'cube' ? 0.5 : 1.0);
    const faceYaw = this.yaw + Math.PI;
    this.bbs.spawnProp(kind, sx, sy, sz, faceYaw);
    this.syncBoneGizmo();
    this.showToast(kind === 'cube' ? 'Spawned Cube' : 'Spawned Flat Plane', 1.4);
  }

  public bbsSelectProp(id: string | null): void {
    this.bbs?.selectProp(id);
    this.syncBoneGizmo();
  }

  public bbsUpdateProp(id: string, patch: Partial<BbsProp>): void {
    this.bbs?.updateProp(id, patch);
    this.syncBoneGizmo();
  }

  public bbsDuplicateProp(id: string): void {
    this.bbs?.duplicateProp(id);
    this.syncBoneGizmo();
  }

  public bbsDeleteProp(id: string): void {
    this.bbs?.deleteProp(id);
    this.syncBoneGizmo();
  }

  public bbsAddPropKeyframe(): void {
    this.bbs?.addPropKeyframeForSelected();
    this.showToast('Prop keyframe saved', 1.5);
  }

  public bbsDeletePropKeyframe(id: string): void {
    this.bbs?.deletePropKeyframeForSelected(id);
  }

  public bbsClearPropKeyframes(): void {
    this.bbs?.clearPropKeyframesForSelected();
  }

  public setFreeCamVertButton(dir: -1 | 0 | 1): void {
    this.freeCamVertBtn = dir;
  }

  public notifyStatusToast(message: string, duration = 2.0): void {
    this.showToast(message, duration);
  }

  private getBoneRestPos(
    bone: BbsBoneId,
    pose: BbsBonePose,
    mode: BbsGizmoMode = 'rotate'
  ): [number, number, number] {
    const PX = 1.8 / 32;
    const torsoPitch = pose.torsoPitch ?? 0;
    const crouchHipShift = Math.max(0, -torsoPitch) * 3.8 * PX;
    switch (bone) {
      case 'torso':
        // Translating torso moves bodyTiltGroup (whole body including legs)
        if (mode === 'translate') {
          return [0, 12 * PX + pose.bodyY, 0];
        }
        return [0, -Math.abs(torsoPitch) * 0.9 * PX, crouchHipShift];
      case 'head':
        return [0, (12 - Math.max(0, -torsoPitch) * 1.4) * PX, 0];
      case 'rightArm':
        return [6 * PX, 10 * PX, 0];
      case 'leftArm':
        return [-6 * PX, 10 * PX, 0];
      case 'rightLeg':
        return [2 * PX, 0, crouchHipShift];
      case 'leftLeg':
        return [-2 * PX, 0, crouchHipShift];
    }
  }

  private syncBoneGizmo(): void {
    if (!this.boneGizmo || !this.bbs) return;
    const helper = this.boneGizmo.getHelper();
    const editingProps =
      this.mode === 'playing' &&
      this.bbs.open &&
      this.bbs.activeTab === 'props' &&
      !this.bbs.playing &&
      !this.bbs.recordingReplay &&
      Boolean(this.bbs.selectedPropId);

    if (editingProps) {
      const propMesh = this.bbs.getPropMesh(this.bbs.selectedPropId);
      if (!propMesh || !propMesh.visible) {
        if (this.boneGizmo.object) this.boneGizmo.detach();
        this.boneGizmo.enabled = false;
        helper.visible = false;
        return;
      }
      this.applyingGizmoChange = true;
      if (this.lastGizmoMode !== this.bbs.gizmoMode) {
        this.lastGizmoMode = this.bbs.gizmoMode;
        this.boneGizmo.setMode(this.bbs.gizmoMode);
      }
      if (this.boneGizmo.space !== 'world') {
        this.boneGizmo.setSpace('world');
      }
      if (!this.boneGizmoDragging && this.boneGizmo.object !== propMesh) {
        this.boneGizmo.attach(propMesh);
      }
      this.boneGizmo.enabled = true;
      helper.visible = true;
      this.applyingGizmoChange = false;
      return;
    }

    const show =
      this.mode === 'playing' &&
      this.bbs.open &&
      this.bbs.activeTab === 'animation' &&
      !this.bbs.playing &&
      !this.bbs.recordingReplay &&
      Boolean(this.bbs.selectedActorId);

    if (!show) {
      if (this.boneGizmo.object) this.boneGizmo.detach();
      this.boneGizmo.enabled = false;
      helper.visible = false;
      return;
    }

    const rig = this.bbs.getActorRig(this.bbs.selectedActorId);
    const pivot = rig?.getBonePivot(this.bbs.selectedBone, this.bbs.gizmoMode) ?? null;
    if (!pivot) {
      if (this.boneGizmo.object) this.boneGizmo.detach();
      this.boneGizmo.enabled = false;
      helper.visible = false;
      return;
    }

    this.applyingGizmoChange = true;
    if (this.lastGizmoMode !== this.bbs.gizmoMode) {
      this.lastGizmoMode = this.bbs.gizmoMode;
      this.boneGizmo.setMode(this.bbs.gizmoMode);
    }
    if (this.boneGizmo.space !== 'local') {
      this.boneGizmo.setSpace('local');
    }
    if (!this.boneGizmoDragging && this.boneGizmo.object !== pivot) {
      this.boneGizmo.attach(pivot);
    }
    this.boneGizmo.enabled = true;
    helper.visible = true;
    this.applyingGizmoChange = false;
  }

  private handleBoneGizmoChange(): void {
    if (this.applyingGizmoChange || !this.bbs || !this.boneGizmo.object) return;
    const obj = this.boneGizmo.object;
    if (this.bbs.activeTab === 'props' && this.bbs.selectedPropId) {
      this.bbs.updateSelectedPropTransform(
        [obj.position.x, obj.position.y, obj.position.z],
        [obj.rotation.x, obj.rotation.y, obj.rotation.z],
        [obj.scale.x, obj.scale.y, obj.scale.z],
        false
      );
      const now = performance.now();
      if (now - this.gizmoUiEmitAccum > 75) {
        this.gizmoUiEmitAccum = now;
        this.bbs.emit();
      }
      return;
    }
    const actor = this.bbs.getSelectedActor();
    if (!actor) return;
    const bone = this.bbs.selectedBone;
    const mode = this.bbs.gizmoMode;

    if (mode === 'rotate') {
      const rx = THREE.MathUtils.clamp(obj.rotation.x, -Math.PI, Math.PI);
      const ry = THREE.MathUtils.clamp(obj.rotation.y, -Math.PI, Math.PI);
      const rz = THREE.MathUtils.clamp(obj.rotation.z, -Math.PI, Math.PI);
      if (bone === 'head') {
        this.bbs.updateSelectedBonePoseDirect({ headPitch: rx, headYaw: ry, headRoll: rz });
      } else if (bone === 'torso') {
        this.bbs.updateSelectedBonePoseDirect({ torsoPitch: rx, torsoYaw: ry, torsoRoll: rz });
      } else if (bone === 'rightArm') {
        this.bbs.updateSelectedBonePoseDirect({ rArmX: rx, rArmY: ry, rArmZ: rz });
      } else if (bone === 'leftArm') {
        this.bbs.updateSelectedBonePoseDirect({ lArmX: rx, lArmY: ry, lArmZ: rz });
      } else if (bone === 'rightLeg') {
        this.bbs.updateSelectedBonePoseDirect({ rLegX: rx, rLegZ: rz });
      } else if (bone === 'leftLeg') {
        this.bbs.updateSelectedBonePoseDirect({ lLegX: rx, lLegZ: rz });
      }
    } else if (mode === 'translate') {
      const [bx, by, bz] = this.getBoneRestPos(bone, actor.customPose, mode);
      const dx = Number.isFinite(obj.position.x - bx) ? obj.position.x - bx : 0;
      const dy = Number.isFinite(obj.position.y - by) ? obj.position.y - by : 0;
      const dz = Number.isFinite(obj.position.z - bz) ? obj.position.z - bz : 0;
      this.bbs.updateSelectedBoneVector('pos', bone, [dx, dy, dz], false);
    } else if (mode === 'scale') {
      const sx = Number.isFinite(obj.scale.x) ? Math.max(0.05, obj.scale.x) : 1;
      const sy = Number.isFinite(obj.scale.y) ? Math.max(0.05, obj.scale.y) : 1;
      const sz = Number.isFinite(obj.scale.z) ? Math.max(0.05, obj.scale.z) : 1;
      this.bbs.updateSelectedBoneVector('scale', bone, [sx, sy, sz], false);
    }

    // Throttled live UI sync so Animate sliders/values track the 3D gizmo smoothly
    const now = performance.now();
    if (now - this.gizmoUiEmitAccum > 75) {
      this.gizmoUiEmitAccum = now;
      this.bbs.emit();
    }
  }

  public bbsDuplicateActor(id: string): void {
    this.bbs?.duplicateActor(id);
  }

  public bbsDeleteActor(id: string): void {
    this.bbs?.deleteActor(id);
  }

  public bbsTeleportToActor(id: string): void {
    const actor = this.bbs?.activeProject.actors.find((a) => a.id === id);
    if (!actor) return;
    this.playerPos.set(actor.x, actor.y + 0.05, actor.z + 2.2);
    this.prevPlayerPos.copy(this.playerPos);
    this.playerVel.set(0, 0, 0);
    if (this.bbs.freeCam) {
      this.freeCamPos.set(actor.x, actor.y + 2.1, actor.z + 3.8);
      const yaw = Math.atan2(-(actor.x - this.freeCamPos.x), -(actor.z - this.freeCamPos.z));
      this.syncLookAngles(yaw, -0.14);
    }
  }

  public bbsStartReplayRecording(actorId: string | null): void {
    if (!this.bbs) return;
    this.clearActiveInputs();
    this.bbs.startReplayRecording(actorId);
    this.showToast('Recording replay — move & act!', 2.2);
  }

  public bbsStopReplayRecording(): void {
    if (!this.bbs) return;
    const clip = this.bbs.stopReplayRecording();
    if (clip) {
      const blockCount = clip.blockEvents?.length ?? 0;
      const suffix = blockCount > 0 ? ` · ${blockCount} block ${blockCount === 1 ? 'edit' : 'edits'}` : '';
      this.showToast(`Saved "${clip.name}" (${clip.duration.toFixed(1)}s${suffix})`, 2.6);
    } else {
      this.showToast('Take too short to save', 1.8);
    }
  }

  public bbsDeleteReplay(id: string): void {
    this.bbs?.deleteReplay(id);
  }

  public bbsAddCameraKeyframe(): void {
    if (!this.bbs) return;
    this.bbs.addCameraKeyframe({
      x: this.camera.position.x,
      y: this.camera.position.y,
      z: this.camera.position.z,
      yaw: this.yaw,
      pitch: this.pitch,
      roll: this.bbs.cameraRoll,
      fov: this.camera.fov,
    });
    this.showToast('Camera keyframe added', 1.6);
  }

  public bbsSelectKeyframe(id: string | null): void {
    if (!this.bbs) return;
    const kf = this.bbs.selectKeyframe(id);
    if (kf && this.bbs.freeCam) {
      this.freeCamPos.set(kf.x, kf.y, kf.z);
      this.syncLookAngles(kf.yaw, kf.pitch);
    }
  }

  public bbsDeleteKeyframe(id: string): void {
    this.bbs?.deleteKeyframe(id);
  }

  public bbsClearCameraKeyframes(): void {
    this.bbs?.clearCameraKeyframes();
  }

  public bbsGenerateCameraMove(kind: 'orbit' | 'dolly' | 'crane'): void {
    if (!this.bbs) return;
    const selected = this.bbs.getSelectedActor();
    const tx = selected ? selected.x : this.playerPos.x - Math.sin(this.yaw) * 3.5;
    const ty = selected ? selected.y : this.playerPos.y;
    const tz = selected ? selected.z : this.playerPos.z - Math.cos(this.yaw) * 3.5;
    const baseYaw = selected ? selected.yaw : this.yaw;
    this.bbs.generateCameraMove(kind, tx, ty, tz, baseYaw);
    this.bbs.setFreeCam(false);
    this.showToast(`Generated ${kind} camera path`, 2.0);
  }

  public bbsTakeSnapshot(): void {
    try {
      this.renderer.render(this.scene, this.camera);
      const dataUrl = this.renderer.domElement.toDataURL('image/png');
      void savePngDataUrlFile(dataUrl, `bbs-shot-${Date.now()}.png`).then((res) => {
        this.showToast(res.message, 2.4);
      });
    } catch {
      this.showToast('Snapshot failed on this device', 2.2);
    }
  }

  public setRenderReadyListener(cb: ((result: RenderedVideoResult) => void) | null): void {
    this.onRenderReady = cb;
  }

  private stopActiveMediaStream(): void {
    if (this.videoStream) {
      this.videoStream.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {
          // ignore track stop error
        }
      });
      this.videoStream = null;
    }
  }

  private restoreViewportAfterRender(): void {
    if (!this.renderSizeRestore) return;
    this.renderSizeRestore = false;
    const rw = Math.max(1, this.container.clientWidth || window.innerWidth);
    const rh = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.renderer.setPixelRatio(this.resolvePixelRatio());
    this.renderer.setSize(rw, rh, false);
    this.camera.aspect = rw / rh;
    this.camera.updateProjectionMatrix();
  }

  private triggerSafeDownload(url: string, filename: string): void {
    try {
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.rel = 'noopener';
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      window.setTimeout(() => a.remove(), 250);
    } catch {
      // Preview modal provides direct user-gesture download/share fallback
    }
  }

  public bbsStartRenderExport(opts: {
    format: 'mp4' | 'webm';
    res: '720p' | '1080p';
    fps: 30 | 60;
    autoPlay: boolean;
  }): void {
    if (!this.bbs) return;
    if (this.videoRecorder && this.videoRecorder.state !== 'inactive') {
      this.renderAutoStopActive = false;
      try {
        if (typeof this.videoRecorder.requestData === 'function') {
          this.videoRecorder.requestData();
        }
      } catch {
        // ignore flush error
      }
      try {
        this.videoRecorder.stop();
      } catch {
        this.stopActiveMediaStream();
        this.restoreViewportAfterRender();
        this.bbs.setRecordingVideo(false, 0, '');
        this.videoRecorder = null;
      }
      return;
    }

    const canvas = this.renderer.domElement as HTMLCanvasElement & {
      captureStream?: (frameRate?: number) => MediaStream;
    };
    if (typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
      this.showToast('Video render is not supported here', 2.4);
      return;
    }

    const mp4Types = [
      'video/mp4;codecs=avc1.42E01E',
      'video/mp4;codecs=avc1.4D4028',
      'video/mp4;codecs=avc1.640028',
      'video/mp4;codecs=avc1',
      'video/mp4',
    ];
    const webmTypes = [
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm',
    ];
    const orderedCandidates =
      opts.format === 'mp4' ? [...mp4Types, ...webmTypes] : [...webmTypes, ...mp4Types];
    const supportedCandidates: string[] = [];
    for (const t of orderedCandidates) {
      try {
        if (MediaRecorder.isTypeSupported(t)) supportedCandidates.push(t);
      } catch {
        // ignore probe error
      }
    }
    if (supportedCandidates.length === 0) supportedCandidates.push('');

    // Temporarily render at true HD (1280x720) or Full HD (1920x1080)
    const targetW = opts.res === '1080p' ? 1920 : 1280;
    const targetH = opts.res === '1080p' ? 1080 : 720;
    this.renderSizeRestore = true;
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(targetW, targetH, false);
    this.camera.aspect = targetW / targetH;
    this.camera.updateProjectionMatrix();
    // Draw one crisp frame at the target resolution before starting captureStream
    this.renderer.render(this.scene, this.camera);

    const safeBitrate =
      opts.res === '1080p'
        ? opts.fps === 60
          ? 8_000_000
          : 5_000_000
        : opts.fps === 60
          ? 5_500_000
          : 3_500_000;

    try {
      const stream = canvas.captureStream(opts.fps);
      this.videoStream = stream;

      let chosenMime = '';
      let recorder: MediaRecorder | null = null;
      for (const candidate of supportedCandidates) {
        const attempts: MediaRecorderOptions[] = candidate
          ? [{ mimeType: candidate, videoBitsPerSecond: safeBitrate }, { mimeType: candidate }]
          : [{ videoBitsPerSecond: safeBitrate }, {}];
        for (const recOptions of attempts) {
          try {
            recorder = new MediaRecorder(stream, recOptions);
            chosenMime = recorder.mimeType || candidate;
            break;
          } catch {
            recorder = null;
          }
        }
        if (recorder) break;
      }

      if (!recorder) {
        throw new Error('No compatible MediaRecorder codec available');
      }

      const finalMime = chosenMime || (opts.format === 'mp4' ? 'video/mp4' : 'video/webm');
      const isMp4 = finalMime.toLowerCase().includes('mp4');
      this.renderMimeExt = isMp4 ? 'mp4' : 'webm';
      this.renderLabel = `${isMp4 ? 'MP4' : 'WebM'} · ${opts.res.toUpperCase()} ${opts.fps}fps`;
      this.videoChunks = [];
      this.renderProgressEmitAccum = 0;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) this.videoChunks.push(ev.data);
      };

      recorder.onerror = () => {
        this.stopActiveMediaStream();
        this.restoreViewportAfterRender();
        this.videoRecorder = null;
        this.videoChunks = [];
        this.renderAutoStopActive = false;
        if (this.bbs) {
          if (this.renderSavedLoop !== null) {
            this.bbs.activeProject.loop = this.renderSavedLoop;
            this.renderSavedLoop = null;
          }
          if (this.renderSavedHideUi !== null) {
            this.bbs.hideUi = this.renderSavedHideUi;
            this.renderSavedHideUi = null;
          }
          this.bbs.setRecordingVideo(false, 0, '');
        }
        this.showToast('Render failed — try WebM or 720p', 3.0);
      };

      recorder.onstop = () => {
        const blobType = this.videoChunks[0]?.type || finalMime || (isMp4 ? 'video/mp4' : 'video/webm');
        const blob = new Blob(this.videoChunks, { type: blobType });
        this.videoChunks = [];
        this.videoRecorder = null;
        this.renderAutoStopActive = false;
        this.stopActiveMediaStream();
        this.restoreViewportAfterRender();

        if (this.bbs) {
          if (this.renderSavedLoop !== null) {
            this.bbs.activeProject.loop = this.renderSavedLoop;
            this.renderSavedLoop = null;
          }
          if (this.renderSavedHideUi !== null) {
            this.bbs.hideUi = this.renderSavedHideUi;
            this.renderSavedHideUi = null;
          }
          this.bbs.setRecordingVideo(false, 0, '');
        }

        if (blob.size > 0) {
          if (this.lastRenderBlobUrl) {
            try {
              URL.revokeObjectURL(this.lastRenderBlobUrl);
            } catch {
              // ignore revoke error
            }
          }
          const url = URL.createObjectURL(blob);
          this.lastRenderBlobUrl = url;
          const actualExt = blobType.toLowerCase().includes('mp4') ? 'mp4' : 'webm';
          const filename = `minecraft2-${opts.res}-${opts.fps}fps-${Date.now()}.${actualExt}`;
          const isFallbackWebm = opts.format === 'mp4' && actualExt !== 'mp4';

          // Notify UI to display Save/Preview/Share dialog (guaranteed user-gesture save)
          this.onRenderReady?.({
            url,
            filename,
            mimeType: blobType,
            sizeBytes: blob.size,
            label: this.renderLabel,
            isFallbackWebm,
            blob,
          });

          // Inside the Android APK, the Render Ready modal auto-saves via MediaStore to Gallery.
          if (!hasNativeGalleryBridge()) {
            this.triggerSafeDownload(url, filename);
          }
          const fallbackNote = isFallbackWebm ? ' (WebM fallback)' : '';
          this.showToast(`Render ready: ${this.renderLabel}${fallbackNote}`, 3.0);
        } else {
          this.showToast('Render was empty — try WebM or 720p', 3.2);
        }
      };

      if (opts.autoPlay) {
        this.renderSavedLoop = this.bbs.activeProject.loop;
        this.renderSavedHideUi = this.bbs.hideUi;
        this.bbs.activeProject.loop = false;
        this.bbs.hideUi = true;
        this.bbs.setPlayhead(0);
        this.bbs.setPlaying(true);
        this.renderAutoStopActive = true;
      } else {
        this.renderSavedLoop = null;
        this.renderSavedHideUi = null;
        this.renderAutoStopActive = false;
      }

      this.videoRecorder = recorder;
      recorder.start(500);
      this.bbs.setRecordingVideo(true, 0, this.renderLabel);
      this.showToast(
        opts.autoPlay
          ? `Rendering ${this.renderLabel}…`
          : `Recording ${this.renderLabel}… tap Stop when done`,
        2.6
      );
    } catch {
      this.stopActiveMediaStream();
      this.restoreViewportAfterRender();
      this.bbs.setRecordingVideo(false, 0, '');
      this.videoRecorder = null;
      this.renderAutoStopActive = false;
      this.showToast('Could not start video render — try WebM 720p', 2.8);
    }
  }

  public bbsToggleVideoRecording(): void {
    if (this.videoRecorder && this.videoRecorder.state !== 'inactive') {
      this.renderAutoStopActive = false;
      try {
        if (typeof this.videoRecorder.requestData === 'function') {
          this.videoRecorder.requestData();
        }
      } catch {
        // ignore flush error
      }
      try {
        this.videoRecorder.stop();
      } catch {
        this.stopActiveMediaStream();
        this.restoreViewportAfterRender();
        this.bbs?.setRecordingVideo(false, 0, '');
        this.videoRecorder = null;
      }
      return;
    }
    this.bbsStartRenderExport({
      format: 'mp4',
      res: '1080p',
      fps: 60,
      autoPlay: false,
    });
  }

  public getSnapshot(): HudSnapshot {
    const inv = this.inventory.cloneState(this.usingCraftingTable);
    const dayProgress =
      (this.dayElapsed % DAY_DURATION_SECONDS) / DAY_DURATION_SECONDS;
    return {
      worldId: this.worldId,
      worldName: this.worldName,
      mode: this.mode,
      povMode: this.povMode,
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
      isFlying: this.isFlying,
      isCreative: this.isCreative,
      isSprinting: this.isSprinting,
      isUnderwater: this.isUnderwater,
      health: this.health,
      maxHealth: this.maxHealth,
      hunger: this.hunger,
      maxHunger: this.maxHunger,
      air:
        this.isUnderwater || this.drownTimer > 0.01
          ? Math.max(0, Math.ceil(10 - (this.drownTimer / 12) * 10))
          : 10,
      maxAir: 10,
      inNether: isInNetherCoords(this.playerPos.x, this.playerPos.z),
      statusToast: this.statusToast,
      textureRevision: this.textureRevision,
      activeStation: this.activeStation,
      spyglassActive: this.spyglassActive,
      shieldBlocking: this.shieldBlocking,
      activeBoss: this.entityManager.getActiveBossSnapshot(),
      xpLevel: this.xpLevel,
      xpProgress: this.xpProgress,
      activeEffects: this.activeEffects.map((e) => ({ ...e, seconds: Math.ceil(e.seconds) })),
      tradingVillager: this.tradingVillager,
      ridingVehicle: this.ridingVehicle,
      fishingActive: this.fishingActive,
      fishingBite: this.fishingBite,
    };
  }

  private emitHud(): void {
    this.onHudUpdate(this.getSnapshot());
  }

  public dispose(): void {
    this.disposed = true;
    this.builder?.dispose();
    this.unsubWebTex?.();
    this.unsubWebTex = null;
    if (this.boundSkinModelUpdated) {
      window.removeEventListener('minecraft2-skin-model-updated', this.boundSkinModelUpdated);
      this.boundSkinModelUpdated = null;
    }
    if (this.boundEnterDimension) {
      window.removeEventListener('minecraft2-enter-dimension', this.boundEnterDimension);
      this.boundEnterDimension = null;
    }
    for (const key of Array.from(this.modBlockOverlays.keys())) {
      const [ox, oy, oz] = key.split(',').map(Number);
      this.removeModBlockOverlay(ox, oy, oz, false);
    }
    for (const key of Array.from(this.portalGlowMeshes.keys())) {
      const [px, py, pz] = key.split(',').map(Number);
      this.removePortalGlowMesh(px, py, pz);
    }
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
    canvas.removeEventListener('touchstart', this.boundBuilderTouchStart);
    canvas.removeEventListener('touchmove', this.boundBuilderTouchMove);
    canvas.removeEventListener('touchend', this.boundBuilderTouchEnd);
    canvas.removeEventListener('touchcancel', this.boundBuilderTouchEnd);
    canvas.removeEventListener('wheel', this.boundWheel);
    canvas.removeEventListener('contextmenu', this.boundContextMenu);
    canvas.removeEventListener('webglcontextlost', this.boundContextLost);
    canvas.removeEventListener('webglcontextrestored', this.boundContextRestored);
    document.removeEventListener('pointerlockchange', this.boundPointerLockChange);

    this.clearAllChunkMeshes();
    this.clearDroppedItems(false);
    this.boneGizmo?.dispose();
    this.entityManager?.dispose();
    this.steveRig?.dispose();
    this.bbs?.dispose();
    if (this.videoRecorder && this.videoRecorder.state !== 'inactive') {
      try {
        this.videoRecorder.stop();
      } catch {
        // Ignore stop errors on unmount
      }
      this.videoRecorder = null;
    }
    this.stopActiveMediaStream();
    if (this.lastRenderBlobUrl) {
      try {
        URL.revokeObjectURL(this.lastRenderBlobUrl);
      } catch {
        // ignore revoke errors
      }
      this.lastRenderBlobUrl = null;
    }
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
    this.skyDome?.geometry.dispose();
    (this.skyDome?.material as THREE.Material)?.dispose();
    if (this.cloudGroup) {
      this.cloudGroup.children.forEach((child) => {
        if (child instanceof THREE.Mesh) {
          child.geometry.dispose();
        }
      });
    }
    this.cloudMat?.dispose();
    this.rainLines?.geometry.dispose();
    this.rainMat?.dispose();
    this.rainRipples.forEach((r) => r.mat.dispose());
    this.rainRipples = [];
    this.rainRippleGeo?.dispose();
    this.rainRippleGeo = null;
    this.rainRippleTex?.dispose();
    this.rainRippleTex = null;
    soundEngine.setRainLevel(0);
    this.starField?.geometry.dispose();
    (this.starField?.material as THREE.Material)?.dispose();
    this.pbrAtlases?.albedo.dispose();
    this.pbrAtlases?.normal.dispose();
    this.pbrAtlases?.roughness.dispose();
    this.pbrAtlases?.emissive.dispose();
    this.crackTextures.forEach((t) => t.dispose());
    this.opaqueMaterial.dispose();
    this.transparentMaterial.dispose();
    this.floraMaterial.dispose();
    this.crackMaterial.dispose();
    this.scene.environment?.dispose();
    this.renderer.dispose();
    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}
