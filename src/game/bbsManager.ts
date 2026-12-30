import * as THREE from 'three';
import {
  deleteBbsProject,
  getActiveBbsProjectId,
  loadAllBbsProjects,
  saveBbsProject,
  setActiveBbsProjectId,
} from './bbsStorage';
import {
  BBS_POSE_PRESETS,
  BbsActor,
  BbsAspectGuide,
  BbsBlockEvent,
  BbsBoneId,
  BbsBonePose,
  BbsCameraInterp,
  BbsCameraKeyframe,
  BbsDropEvent,
  BbsEmotePreset,
  BbsGizmoMode,
  BbsProject,
  BbsProp,
  BbsPropKind,
  BbsReplayClip,
  BbsReplayFrame,
  BbsSkinPreset,
  BbsStudioSnapshot,
  BbsTab,
  createEmptyProject,
  DEFAULT_BONE_POSE,
  lerpAngleRad,
  makeBbsId,
  samplePoseKeyframes,
  samplePropKeyframes,
} from './bbsTypes';
import { SteveCharacterRig } from './steve';
import { ATLAS_TILES_PER_ROW, FaceDir, getBlockTile } from './textures';
import { BlockId, ItemId } from './types';

function applyCubeBlockUVs(geo: THREE.BoxGeometry, blockId: BlockId): void {
  const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
  const faces: FaceDir[] = ['side', 'side', 'top', 'bottom', 'side', 'side'];
  const eps = 0.001;
  for (let f = 0; f < 6; f++) {
    const tile = getBlockTile(blockId, faces[f]);
    const col = tile % ATLAS_TILES_PER_ROW;
    const row = Math.floor(tile / ATLAS_TILES_PER_ROW);
    const u0 = col / ATLAS_TILES_PER_ROW + eps;
    const u1 = (col + 1) / ATLAS_TILES_PER_ROW - eps;
    const v1 = 1 - row / ATLAS_TILES_PER_ROW - eps;
    const v0 = 1 - (row + 1) / ATLAS_TILES_PER_ROW + eps;
    const base = f * 4;
    uv.setXY(base + 0, u0, v1);
    uv.setXY(base + 1, u1, v1);
    uv.setXY(base + 2, u0, v0);
    uv.setXY(base + 3, u1, v0);
  }
  uv.needsUpdate = true;
}

function applyPlaneBlockUVs(geo: THREE.PlaneGeometry, blockId: BlockId): void {
  const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
  const eps = 0.001;
  const tile = getBlockTile(blockId, 'side');
  const col = tile % ATLAS_TILES_PER_ROW;
  const row = Math.floor(tile / ATLAS_TILES_PER_ROW);
  const u0 = col / ATLAS_TILES_PER_ROW + eps;
  const u1 = (col + 1) / ATLAS_TILES_PER_ROW - eps;
  const v1 = 1 - row / ATLAS_TILES_PER_ROW - eps;
  const v0 = 1 - (row + 1) / ATLAS_TILES_PER_ROW + eps;
  uv.setXY(0, u0, v1);
  uv.setXY(1, u1, v1);
  uv.setXY(2, u0, v0);
  uv.setXY(3, u1, v0);
  uv.needsUpdate = true;
}

export interface SampledCameraState {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  roll: number;
  fov: number;
}

export interface PlayerRecordSample {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  horizSpeed: number;
  onGround: boolean;
  inWater: boolean;
  sprinting: boolean;
  crouching: boolean;
  flying?: boolean;
  swinging: boolean;
  heldItemId: ItemId | null;
}

export interface ReplayBlockChangeEvent {
  x: number;
  y: number;
  z: number;
  blockId: BlockId;
  prevBlockId: BlockId;
  action: 'break' | 'place';
  withFx: boolean;
}

export interface ReplayDropItemEvent extends BbsDropEvent {
  actorId: string;
}

function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

function sampleReplayFrame(clip: BbsReplayClip, time: number): BbsReplayFrame | null {
  const frames = clip.frames;
  if (!frames || frames.length === 0) return null;
  if (frames.length === 1 || time <= frames[0].t) return frames[0];
  const last = frames[frames.length - 1];
  if (time >= last.t) return last;

  // Binary search for bracketing frames
  let lo = 0;
  let hi = frames.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (frames[mid].t <= time) lo = mid;
    else hi = mid;
  }
  const a = frames[lo];
  const b = frames[hi];
  const span = Math.max(0.0001, b.t - a.t);
  const u = (time - a.t) / span;

  return {
    t: time,
    x: a.x + (b.x - a.x) * u,
    y: a.y + (b.y - a.y) * u,
    z: a.z + (b.z - a.z) * u,
    yaw: lerpAngleRad(a.yaw, b.yaw, u),
    pitch: a.pitch + (b.pitch - a.pitch) * u,
    horizSpeed: a.horizSpeed + (b.horizSpeed - a.horizSpeed) * u,
    onGround: u < 0.5 ? a.onGround : b.onGround,
    inWater: u < 0.5 ? a.inWater : b.inWater,
    sprinting: u < 0.5 ? a.sprinting : b.sprinting,
    crouching: u < 0.5 ? a.crouching : b.crouching,
    flying: u < 0.5 ? a.flying : b.flying,
    swinging: a.swinging || (u > 0.5 && b.swinging),
    heldItemId: u < 0.5 ? a.heldItemId : b.heldItemId,
  };
}

export class BbsStudioManager {
  private readonly scene: THREE.Scene;
  private readonly getAtlasTexture: () => THREE.Texture;
  private readonly getShadowsEnabled: () => boolean;
  private readonly onSnapshot: (snapshot: BbsStudioSnapshot) => void;
  private readonly onReplayBlockChange?: (ev: ReplayBlockChangeEvent) => void;
  private readonly onReplayDropItem?: (ev: ReplayDropItemEvent) => void;
  private readonly onClearReplayDrops?: () => void;

  private allProjects: BbsProject[] = [];
  private projects: BbsProject[] = [];
  private currentWorldId = 'world_default';
  private currentWorldSeed = 4219;
  public activeProject: BbsProject;
  public hasLoadedDb = false;
  private actorRigs = new Map<string, SteveCharacterRig>();
  private propMeshes = new Map<string, THREE.Mesh>();
  private propMeshMeta = new Map<string, { kind: BbsPropKind; textureKey: string }>();
  private propCustomTextures = new Map<string, { dataUrl: string; tex: THREE.Texture }>();
  private readonly propSelectMat = new THREE.LineBasicMaterial({ color: 0x56d8ff });
  private propSelectBox: THREE.LineSegments | null = null;
  private selectedPropBoxId: string | null = null;

  // Camera path visualization group
  private readonly pathGroup = new THREE.Group();
  private pathLine: THREE.Line | null = null;
  private pathMarkers: THREE.Mesh[] = [];
  private readonly markerGeo = new THREE.OctahedronGeometry(0.18, 0);
  private readonly markerMat = new THREE.MeshBasicMaterial({ color: 0xf2b138 });
  private readonly markerActiveMat = new THREE.MeshBasicMaterial({ color: 0x56d8ff });
  private readonly lineMat = new THREE.LineBasicMaterial({ color: 0xf2b138, transparent: true, opacity: 0.85 });

  // UI & playback state
  public open = false;
  public activeTab: BbsTab = 'projects';
  public drawerExpanded = true;
  public hideUi = false;
  public playing = false;
  public playhead = 0;
  public playbackSpeed = 1;
  public freeCam = false;
  public cameraRoll = 0;
  public cameraFov = 70;
  public showPathPreview = true;
  public selectedActorId: string | null = null;
  public selectedPropId: string | null = null;
  public selectedBone: BbsBoneId = 'rightArm';
  public gizmoMode: BbsGizmoMode = 'rotate';
  public selectedKeyframeId: string | null = null;
  public recordingVideo = false;
  public renderProgress = 0;
  public renderFormatLabel = '';

  // Replay recording state
  public recordingReplay = false;
  public recordingActorId: string | null = null;
  private recordingFrames: BbsReplayFrame[] = [];
  private recordingBlockEvents: BbsBlockEvent[] = [];
  private recordingDropEvents: BbsDropEvent[] = [];
  private actorAppliedBlockStep = new Map<string, number>();
  private actorAppliedDropStep = new Map<string, number>();
  private editingPoseActorId: string | null = null;
  private editingPropId: string | null = null;
  private replayBlocksActive = false;
  private recordingElapsed = 0;
  private recordSampleAccum = 0;
  private saveDebounceTimer: number | null = null;
  private disposed = false;

  public get hasProjects(): boolean {
    return this.projects.length > 0;
  }

  constructor(
    scene: THREE.Scene,
    getAtlasTexture: () => THREE.Texture,
    getShadowsEnabled: () => boolean,
    initialSeed: number,
    onSnapshot: (snapshot: BbsStudioSnapshot) => void,
    onReplayBlockChange?: (ev: ReplayBlockChangeEvent) => void,
    onReplayDropItem?: (ev: ReplayDropItemEvent) => void,
    onClearReplayDrops?: () => void
  ) {
    this.scene = scene;
    this.getAtlasTexture = getAtlasTexture;
    this.getShadowsEnabled = getShadowsEnabled;
    this.currentWorldSeed = initialSeed;
    this.onSnapshot = onSnapshot;
    this.onReplayBlockChange = onReplayBlockChange;
    this.onReplayDropItem = onReplayDropItem;
    this.onClearReplayDrops = onClearReplayDrops;

    // Keep an unsaved in-memory placeholder until the user names their first project
    this.activeProject = createEmptyProject('', initialSeed, this.currentWorldId);
    this.projects = [];
    this.pathGroup.visible = false;
    this.scene.add(this.pathGroup);

    void this.hydrateFromDB();
  }

  private filterProjectsForCurrentWorld(): BbsProject[] {
    return this.allProjects.filter((p) => p.worldId === this.currentWorldId);
  }

  private syncActiveProjectForCurrentWorld(): void {
    const worldProjects = this.filterProjectsForCurrentWorld();
    this.projects = worldProjects;
    if (worldProjects.length > 0) {
      const savedActive = getActiveBbsProjectId(this.currentWorldId);
      this.activeProject =
        worldProjects.find((p) => p.id === savedActive) ?? worldProjects[0];
    } else {
      this.activeProject = createEmptyProject('', this.currentWorldSeed, this.currentWorldId);
    }
    this.selectedActorId = this.activeProject.actors[0]?.id ?? null;
    this.selectedPropId = this.activeProject.props?.[0]?.id ?? null;
    this.selectedKeyframeId = this.activeProject.cameraKeyframes[0]?.id ?? null;
    this.rebuildActorRigs();
    this.rebuildPropMeshes();
    this.rebuildPathPreview();
  }

  public setActiveWorld(worldId: string, worldSeed: number): void {
    if (this.saveDebounceTimer !== null) {
      window.clearTimeout(this.saveDebounceTimer);
      this.saveDebounceTimer = null;
      if (this.projects.length > 0) {
        void saveBbsProject(this.activeProject);
      }
    }
    if (this.currentWorldId === worldId && this.currentWorldSeed === worldSeed) {
      return;
    }
    this.currentWorldId = worldId;
    this.currentWorldSeed = worldSeed;
    this.playing = false;
    this.playhead = 0;
    this.freeCam = false;
    this.recordingReplay = false;
    this.recordingActorId = null;
    this.recordingFrames = [];
    this.recordingBlockEvents = [];
    this.recordingDropEvents = [];
    this.actorAppliedBlockStep.clear();
    this.actorAppliedDropStep.clear();
    this.editingPoseActorId = null;
    this.editingPropId = null;
    this.onClearReplayDrops?.();
    this.replayBlocksActive = false;
    this.recordingElapsed = 0;
    this.syncActiveProjectForCurrentWorld();
    this.emit();
  }

  private async hydrateFromDB(): Promise<void> {
    const loaded = await loadAllBbsProjects();
    if (this.disposed) return;
    this.hasLoadedDb = true;
    this.allProjects = loaded;
    this.syncActiveProjectForCurrentWorld();
    this.emit();
  }

  private scheduleSave(): void {
    if (this.projects.length === 0) return;
    this.activeProject.updatedAt = Date.now();
    if (this.saveDebounceTimer !== null) {
      window.clearTimeout(this.saveDebounceTimer);
    }
    this.saveDebounceTimer = window.setTimeout(() => {
      this.saveDebounceTimer = null;
      if (this.projects.length > 0) {
        void saveBbsProject(this.activeProject);
      }
    }, 300);
  }

  public getSnapshot(): BbsStudioSnapshot {
    return {
      open: this.open,
      activeTab: this.activeTab,
      drawerExpanded: this.drawerExpanded,
      hideUi: this.hideUi,
      recordingReplay: this.recordingReplay,
      recordingActorId: this.recordingActorId,
      recordingElapsed: this.recordingElapsed,
      recordingVideo: this.recordingVideo,
      renderProgress: this.renderProgress,
      renderFormatLabel: this.renderFormatLabel,
      playing: this.playing,
      playhead: this.playhead,
      playbackSpeed: this.playbackSpeed,
      freeCam: this.freeCam,
      cameraRoll: this.cameraRoll,
      cameraFov: this.cameraFov,
      selectedActorId: this.selectedActorId,
      selectedPropId: this.selectedPropId,
      selectedBone: this.selectedBone,
      gizmoMode: this.gizmoMode,
      selectedKeyframeId: this.selectedKeyframeId,
      hasLoadedDb: this.hasLoadedDb,
      showPathPreview: this.showPathPreview,
      projects: this.projects
        .slice()
        .sort((a, b) => b.updatedAt - a.updatedAt)
        .map((p) => ({
          id: p.id,
          name: p.name,
          actorCount: p.actors.length,
          replayCount: p.replays.length,
          keyframeCount: p.cameraKeyframes.length,
          duration: p.duration,
          updatedAt: p.updatedAt,
        })),
      activeProject: {
        ...this.activeProject,
        actors: this.activeProject.actors.map((a) => ({
          ...a,
          customPose: this.cloneBonePose(a.customPose),
          poseKeyframes: a.poseKeyframes.map((k) => ({ ...k, pose: this.cloneBonePose(k.pose) })),
        })),
        props: (this.activeProject.props ?? []).map((p) => ({
          ...p,
          keyframes: p.keyframes.map((k) => ({ ...k })),
        })),
        replays: this.activeProject.replays.map((r) => ({ ...r })),
        cameraKeyframes: this.activeProject.cameraKeyframes.map((k) => ({ ...k })),
      },
    };
  }

  public emit(): void {
    this.onSnapshot(this.getSnapshot());
  }

  public setOpen(open: boolean): void {
    this.open = open;
    if (open) {
      this.drawerExpanded = true;
      this.hideUi = false;
      this.resetActorHealth();
      this.rebuildActorRigs();
      this.rebuildPropMeshes();
      this.rebuildPathPreview();
    } else {
      if (!this.playing) {
        this.restoreAllReplayBlocksToEnd();
      }
      this.freeCam = false;
      this.hideUi = false;
      this.cameraRoll = 0;
      this.cameraFov = 70;
      this.pathGroup.visible = false;
      this.editingPoseActorId = null;
      this.editingPropId = null;
      if (!this.playing) {
        this.actorAppliedDropStep.clear();
        this.onClearReplayDrops?.();
      }
    }
    this.syncBoneHighlights();
    this.emit();
  }

  public setTab(tab: BbsTab): void {
    this.activeTab = tab;
    this.drawerExpanded = true;
    if (tab !== 'animation') {
      this.editingPoseActorId = null;
    }
    if (tab !== 'props') {
      this.editingPropId = null;
    }
    this.syncBoneHighlights();
    this.emit();
  }

  public setDrawerExpanded(expanded: boolean): void {
    this.drawerExpanded = expanded;
    this.emit();
  }

  public setHideUi(hide: boolean): void {
    this.hideUi = hide;
    this.emit();
  }

  public setShowPathPreview(show: boolean): void {
    this.showPathPreview = show;
    this.rebuildPathPreview();
    this.emit();
  }

  public setRecordingVideo(active: boolean, progress = 0, label = ''): void {
    this.recordingVideo = active;
    this.renderProgress = progress;
    this.renderFormatLabel = label;
    this.emit();
  }

  public setFreeCam(active: boolean): void {
    this.freeCam = active;
    if (active && this.playing && this.activeProject.useCameraPath) {
      this.playing = false;
    }
    this.emit();
  }

  public setCameraRoll(rollRad: number): void {
    this.cameraRoll = THREE.MathUtils.clamp(rollRad, -0.7, 0.7);
    this.emit();
  }

  public setCameraFov(fovDeg: number): void {
    this.cameraFov = THREE.MathUtils.clamp(fovDeg, 30, 110);
    this.emit();
  }

  public setPlaybackSpeed(speed: number): void {
    this.playbackSpeed = THREE.MathUtils.clamp(speed, 0.25, 2.5);
    this.emit();
  }

  public setPlaying(playing: boolean): void {
    if (playing && (this.recordingReplay || this.projects.length === 0)) return;
    if (playing && this.playhead >= this.activeProject.duration) {
      this.playhead = 0;
      this.actorAppliedDropStep.clear();
      this.onClearReplayDrops?.();
    }
    if (playing) {
      this.editingPoseActorId = null;
      this.editingPropId = null;
      this.resetActorHealth();
      this.replayBlocksActive = true;
      if (this.playhead <= 0.02) {
        this.actorAppliedDropStep.clear();
        this.onClearReplayDrops?.();
      }
    }
    this.playing = playing;
    this.emit();
  }

  public setPlayhead(time: number): void {
    const prev = this.playhead;
    this.playhead = THREE.MathUtils.clamp(time, 0, Math.max(1, this.activeProject.duration));
    this.editingPoseActorId = null;
    this.editingPropId = null;
    this.replayBlocksActive = true;
    this.syncReplayBlocks(false);
    if (this.playhead < prev - 0.001) {
      this.actorAppliedDropStep.clear();
      this.onClearReplayDrops?.();
    }
    this.syncReplayDrops();
    this.emit();
  }

  // ---- Project CRUD ----
  public createProject(name: string, seed: number): void {
    const clean = name.trim() || `Film #${this.projects.length + 1}`;
    const proj = createEmptyProject(clean, seed, this.currentWorldId);
    this.allProjects.unshift(proj);
    this.projects.unshift(proj);
    this.activeProject = proj;
    this.selectedActorId = null;
    this.selectedPropId = null;
    this.selectedKeyframeId = null;
    this.playhead = 0;
    this.playing = false;
    setActiveBbsProjectId(proj.id, this.currentWorldId);
    this.rebuildActorRigs();
    this.rebuildPropMeshes();
    this.rebuildPathPreview();
    void saveBbsProject(proj);
    this.emit();
  }

  public selectProject(id: string): void {
    const found = this.projects.find((p) => p.id === id);
    if (!found) return;
    this.restoreAllReplayBlocksToEnd();
    this.activeProject = found;
    this.selectedActorId = found.actors[0]?.id ?? null;
    this.selectedPropId = found.props?.[0]?.id ?? null;
    this.selectedKeyframeId = found.cameraKeyframes[0]?.id ?? null;
    this.playhead = 0;
    this.playing = false;
    this.actorAppliedBlockStep.clear();
    setActiveBbsProjectId(found.id, this.currentWorldId);
    this.rebuildActorRigs();
    this.rebuildPropMeshes();
    this.rebuildPathPreview();
    this.emit();
  }

  public renameActiveProject(name: string): void {
    const clean = name.trim();
    if (!clean) return;
    this.activeProject.name = clean;
    this.scheduleSave();
    this.emit();
  }

  public duplicateActiveProject(): void {
    const clone: BbsProject = JSON.parse(JSON.stringify(this.activeProject)) as BbsProject;
    clone.id = makeBbsId('proj');
    clone.worldId = this.currentWorldId;
    clone.worldSeed = this.currentWorldSeed;
    clone.name = `${this.activeProject.name} Copy`;
    clone.createdAt = Date.now();
    clone.updatedAt = Date.now();
    this.allProjects.unshift(clone);
    this.projects.unshift(clone);
    this.activeProject = clone;
    setActiveBbsProjectId(clone.id, this.currentWorldId);
    void saveBbsProject(clone);
    this.emit();
  }

  public deleteProject(id: string): void {
    if (this.projects.length === 0) return;
    this.allProjects = this.allProjects.filter((p) => p.id !== id);
    this.projects = this.projects.filter((p) => p.id !== id);
    void deleteBbsProject(id);
    if (this.projects.length === 0) {
      this.activeProject = createEmptyProject('', this.currentWorldSeed, this.currentWorldId);
      this.selectedActorId = null;
      this.selectedPropId = null;
      this.selectedKeyframeId = null;
      this.playhead = 0;
      this.playing = false;
      setActiveBbsProjectId('', this.currentWorldId);
      this.rebuildActorRigs();
      this.rebuildPropMeshes();
      this.rebuildPathPreview();
      this.emit();
      return;
    }
    if (this.activeProject.id === id) {
      this.activeProject = this.projects[0];
      setActiveBbsProjectId(this.activeProject.id, this.currentWorldId);
      this.selectedActorId = this.activeProject.actors[0]?.id ?? null;
      this.selectedPropId = this.activeProject.props?.[0]?.id ?? null;
      this.selectedKeyframeId = this.activeProject.cameraKeyframes[0]?.id ?? null;
      this.rebuildActorRigs();
      this.rebuildPropMeshes();
      this.rebuildPathPreview();
    }
    this.emit();
  }

  public updateProjectSettings(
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
    Object.assign(this.activeProject, partial);
    if (partial.duration !== undefined) {
      const cleanDur = Number.isFinite(partial.duration) ? Math.max(1, Math.round(partial.duration * 10) / 10) : 12;
      this.activeProject.duration = cleanDur;
      this.playhead = Math.min(this.playhead, this.activeProject.duration);
    }
    this.rebuildPathPreview();
    this.scheduleSave();
    this.emit();
  }

  public setAspectGuide(guide: BbsAspectGuide): void {
    this.updateProjectSettings({ aspectGuide: guide });
  }

  public exportActiveProjectJson(): string {
    return JSON.stringify(this.activeProject, null, 2);
  }

  public importProjectJson(raw: string): { ok: boolean; message: string } {
    try {
      const parsed = JSON.parse(raw) as Partial<BbsProject>;
      if (!parsed || typeof parsed.name !== 'string' || !Array.isArray(parsed.actors)) {
        return { ok: false, message: 'Invalid BBS project JSON file' };
      }
      const imported: BbsProject = {
        ...createEmptyProject(parsed.name, this.currentWorldSeed, this.currentWorldId),
        ...parsed,
        id: makeBbsId('proj'),
        worldId: this.currentWorldId,
        worldSeed: this.currentWorldSeed,
        updatedAt: Date.now(),
        createdAt: Date.now(),
        actors: parsed.actors ?? [],
        replays: Array.isArray(parsed.replays) ? parsed.replays : [],
        cameraKeyframes: Array.isArray(parsed.cameraKeyframes) ? parsed.cameraKeyframes : [],
      };
      this.allProjects.unshift(imported);
      this.projects.unshift(imported);
      this.activeProject = imported;
      this.selectedActorId = imported.actors[0]?.id ?? null;
      this.selectedKeyframeId = imported.cameraKeyframes[0]?.id ?? null;
      setActiveBbsProjectId(imported.id, this.currentWorldId);
      this.rebuildActorRigs();
      this.rebuildPathPreview();
      void saveBbsProject(imported);
      this.emit();
      return { ok: true, message: `Imported "${imported.name}"` };
    } catch {
      return { ok: false, message: 'Could not parse JSON project' };
    }
  }

  public importFilmBundleProject(
    projectData: BbsProject,
    worldId: string,
    worldSeed: number,
    playhead = 0,
    cameraRoll = 0,
    cameraFov = 70
  ): BbsProject {
    const now = Date.now();
    const imported: BbsProject = {
      ...createEmptyProject(projectData.name || 'Imported Film', worldSeed, worldId),
      ...projectData,
      id: makeBbsId('proj'),
      worldId,
      worldSeed,
      createdAt: now,
      updatedAt: now,
      actors: Array.isArray(projectData.actors) ? projectData.actors : [],
      props: Array.isArray(projectData.props) ? projectData.props : [],
      replays: Array.isArray(projectData.replays) ? projectData.replays : [],
      cameraKeyframes: Array.isArray(projectData.cameraKeyframes)
        ? projectData.cameraKeyframes
        : [],
    };
    this.allProjects.unshift(imported);
    this.currentWorldId = worldId;
    this.currentWorldSeed = worldSeed;
    this.projects = this.allProjects.filter((p) => (p.worldId ?? 'world_default') === worldId);
    if (!this.projects.some((p) => p.id === imported.id)) {
      this.projects.unshift(imported);
    }
    this.activeProject = imported;
    this.selectedActorId = imported.actors[0]?.id ?? null;
    this.selectedPropId = imported.props?.[0]?.id ?? null;
    this.selectedKeyframeId = imported.cameraKeyframes[0]?.id ?? null;
    this.playing = false;
    this.playhead = THREE.MathUtils.clamp(
      Number.isFinite(playhead) ? playhead : 0,
      0,
      Math.max(1, imported.duration)
    );
    this.cameraRoll = Number.isFinite(cameraRoll)
      ? THREE.MathUtils.clamp(cameraRoll, -0.7, 0.7)
      : 0;
    this.cameraFov = Number.isFinite(cameraFov)
      ? THREE.MathUtils.clamp(cameraFov, 30, 110)
      : 70;
    setActiveBbsProjectId(imported.id, worldId);
    this.rebuildActorRigs();
    this.rebuildPropMeshes();
    this.rebuildPathPreview();
    this.replayBlocksActive = true;
    this.syncReplayBlocks(false);
    this.syncReplayDrops();
    this.update(0, 0);
    void saveBbsProject(imported);
    this.emit();
    return imported;
  }

  // ---- Instant Demo Scene (Zero Setup Showcase) ----
  public createDemoScene(
    originX: number,
    originY: number,
    originZ: number,
    forwardYaw: number,
    surfaceYFn: (x: number, z: number) => number
  ): void {
    const dirX = -Math.sin(forwardYaw);
    const dirZ = -Math.cos(forwardYaw);
    const rightX = Math.cos(forwardYaw);
    const rightZ = -Math.sin(forwardYaw);

    const cx = originX + dirX * 5;
    const cz = originZ + dirZ * 5;

    const steveFrames: BbsReplayFrame[] = [];
    const duration = 8;
    const steps = 40;
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * duration;
      const sx = cx - rightX * 3.2 + rightX * (i / steps) * 6.4;
      const sz = cz - rightZ * 3.2 + rightZ * (i / steps) * 6.4;
      const sy = surfaceYFn(sx, sz);
      steveFrames.push({
        t,
        x: sx,
        y: sy,
        z: sz,
        yaw: forwardYaw + Math.PI * 0.5,
        pitch: Math.sin(t * 2) * 0.08,
        horizSpeed: 2.2,
        onGround: true,
        inWater: false,
        sprinting: false,
        crouching: false,
        swinging: i > 18 && i < 24,
        heldItemId: 'diamond_pickaxe',
      });
    }

    const replayId = makeBbsId('rep');
    const replayClip: BbsReplayClip = {
      id: replayId,
      name: 'Steve Walk & Swing',
      duration,
      createdAt: Date.now(),
      frames: steveFrames,
    };

    const steveActor: BbsActor = {
      id: makeBbsId('act'),
      name: 'Steve',
      skin: 'steve',
      scale: 1,
      visible: true,
      x: steveFrames[0].x,
      y: steveFrames[0].y,
      z: steveFrames[0].z,
      yaw: steveFrames[0].yaw,
      pitch: 0,
      heldItemId: 'diamond_pickaxe',
      wearArmor: false,
      emote: 'stand',
      useCustomPose: false,
      customPose: { ...DEFAULT_BONE_POSE },
      poseKeyframes: [],
      replayId,
      replayOffset: 0,
      replayLoop: true,
    };

    const heroX = cx + dirX * 2.2;
    const heroZ = cz + dirZ * 2.2;
    const heroActor: BbsActor = {
      id: makeBbsId('act'),
      name: 'Herobrine',
      skin: 'herobrine',
      scale: 1.05,
      visible: true,
      x: heroX,
      y: surfaceYFn(heroX, heroZ),
      z: heroZ,
      yaw: forwardYaw + Math.PI,
      pitch: 0,
      heldItemId: 'torch',
      wearArmor: false,
      emote: 'wave',
      useCustomPose: true,
      customPose: { ...BBS_POSE_PRESETS.wave.pose },
      poseKeyframes: [],
      replayId: null,
      replayOffset: 0,
      replayLoop: false,
    };

    // Cinematic arc camera keyframes around center
    const centerY = surfaceYFn(cx, cz) + 1.5;
    const kfs: BbsCameraKeyframe[] = [0, 0.33, 0.67, 1].map((u, idx) => {
      const ang = forwardYaw + Math.PI - 0.95 + u * 1.9;
      const dist = 6.2 - Math.sin(u * Math.PI) * 1.4;
      const kx = cx + Math.sin(ang) * dist;
      const kz = cz + Math.cos(ang) * dist;
      const ky = centerY + 1.2 + (idx === 0 ? 1.5 : idx === 3 ? 0.8 : 0.1);
      const yaw = Math.atan2(-(cx - kx), -(cz - kz));
      const horiz = Math.hypot(cx - kx, cz - kz);
      const pitch = Math.atan2(centerY - ky, horiz);
      return {
        id: makeBbsId('kf'),
        time: u * duration,
        x: kx,
        y: ky,
        z: kz,
        yaw,
        pitch,
        roll: 0,
        fov: 62 - Math.sin(u * Math.PI) * 8,
      };
    });

    if (this.projects.length === 0) {
      this.activeProject = createEmptyProject('Demo Film', this.currentWorldSeed, this.currentWorldId);
      this.allProjects.unshift(this.activeProject);
      this.projects = [this.activeProject];
      setActiveBbsProjectId(this.activeProject.id, this.currentWorldId);
    }
    this.activeProject.duration = duration;
    this.activeProject.replays = [replayClip];
    this.activeProject.actors = [steveActor, heroActor];
    this.activeProject.cameraKeyframes = kfs;
    this.activeProject.useCameraPath = true;
    this.activeProject.cameraInterp = 'catmull';
    this.selectedActorId = steveActor.id;
    this.selectedKeyframeId = kfs[0].id;
    this.playhead = 0;
    this.playing = true;
    this.freeCam = false;
    this.rebuildActorRigs();
    this.rebuildPathPreview();
    void saveBbsProject(this.activeProject);
    this.emit();
  }

  // ---- Actor Management ----
  public spawnActor(
    x: number,
    y: number,
    z: number,
    yaw: number,
    skin: BbsSkinPreset = 'steve',
    name?: string
  ): BbsActor {
    const actor: BbsActor = {
      id: makeBbsId('act'),
      name: name ?? `Actor ${this.activeProject.actors.length + 1}`,
      skin,
      scale: 1,
      visible: true,
      x,
      y,
      z,
      yaw,
      pitch: 0,
      heldItemId: null,
      wearArmor: false,
      emote: 'stand',
      useCustomPose: false,
      customPose: { ...DEFAULT_BONE_POSE },
      poseKeyframes: [],
      replayId: null,
      replayOffset: 0,
      replayLoop: true,
    };
    this.activeProject.actors.push(actor);
    this.selectedActorId = actor.id;
    this.rebuildActorRigs();
    this.scheduleSave();
    this.emit();
    return actor;
  }

  private cloneBonePose(p: BbsBonePose): BbsBonePose {
    const bonePos = p.bonePos
      ? Object.fromEntries(
          Object.entries(p.bonePos).map(([k, v]) => [k, v ? [...v] : undefined])
        )
      : undefined;
    const boneScale = p.boneScale
      ? Object.fromEntries(
          Object.entries(p.boneScale).map(([k, v]) => [k, v ? [...v] : undefined])
        )
      : undefined;
    return {
      ...p,
      bonePos: bonePos as BbsBonePose['bonePos'],
      boneScale: boneScale as BbsBonePose['boneScale'],
    };
  }

  public setSelectedBone(bone: BbsBoneId): void {
    this.selectedBone = bone;
    this.syncBoneHighlights();
    this.emit();
  }

  public setGizmoMode(mode: BbsGizmoMode): void {
    this.gizmoMode = mode;
    this.emit();
  }

  public getActorRig(id: string | null): SteveCharacterRig | null {
    if (!id) return null;
    return this.actorRigs.get(id) ?? null;
  }

  public getAllActorRaycastMeshes(): THREE.Mesh[] {
    const out: THREE.Mesh[] = [];
    for (const actor of this.activeProject.actors) {
      if (!actor.visible) continue;
      const rig = this.actorRigs.get(actor.id);
      if (rig) out.push(...rig.getRaycastMeshes(actor.id));
    }
    return out;
  }

  public getDamageableActorRaycastMeshes(): THREE.Mesh[] {
    const out: THREE.Mesh[] = [];
    for (const actor of this.activeProject.actors) {
      if (!actor.visible || !actor.damageable) continue;
      if (this.recordingReplay && actor.id === this.recordingActorId) continue;
      const rig = this.actorRigs.get(actor.id);
      if (!rig || rig.dying) continue;
      out.push(...rig.getRaycastMeshes(actor.id));
    }
    return out;
  }

  public hitActorById(
    actorId: string,
    dmg: number,
    knockX = 0,
    knockZ = 0
  ): { hit: boolean; killed: boolean; name: string; hp: number; maxHp: number; pos: THREE.Vector3 | null } {
    const actor = this.activeProject.actors.find((a) => a.id === actorId);
    const rig = this.actorRigs.get(actorId);
    if (!actor || !actor.damageable || !rig || rig.dying) {
      return { hit: false, killed: false, name: actor?.name ?? 'Actor', hp: 0, maxHp: 20, pos: null };
    }
    const res = rig.triggerHurt(dmg, knockX, knockZ);
    return {
      hit: true,
      killed: res.killed,
      name: actor.name,
      hp: res.hp,
      maxHp: res.maxHp,
      pos: rig.root.position.clone(),
    };
  }

  public resetActorHealth(actorId?: string): void {
    if (actorId) {
      this.actorRigs.get(actorId)?.resetHealth();
      return;
    }
    for (const rig of this.actorRigs.values()) {
      rig.resetHealth();
    }
  }

  public syncBoneHighlights(): void {
    const show = this.open && this.activeTab === 'animation';
    for (const [id, rig] of this.actorRigs.entries()) {
      rig.setSelectedBoneHighlight(show && id === this.selectedActorId ? this.selectedBone : null);
    }
  }

  public selectActor(id: string | null): void {
    this.selectedActorId = id;
    this.syncBoneHighlights();
    this.emit();
  }

  public getSelectedActor(): BbsActor | null {
    return (
      this.activeProject.actors.find((a) => a.id === this.selectedActorId) ?? null
    );
  }

  public updateActor(id: string, patch: Partial<BbsActor>): void {
    const actor = this.activeProject.actors.find((a) => a.id === id);
    if (!actor) return;
    const forceSkin = patch.customSkinDataUrl !== undefined || patch.skin !== undefined;
    Object.assign(actor, patch);
    if (patch.damageable !== undefined) {
      this.resetActorHealth(id);
    }
    if (patch.customPose) {
      actor.customPose = this.cloneBonePose(patch.customPose);
    }
    this.syncActorRigVisuals(actor, forceSkin);
    this.scheduleSave();
    this.emit();
  }

  // ---- Cube & Plane Props CRUD + Texture Management ----
  private getPropsList(): BbsProp[] {
    if (!this.activeProject.props) {
      this.activeProject.props = [];
    }
    return this.activeProject.props;
  }

  public getSelectedProp(): BbsProp | null {
    return this.getPropsList().find((p) => p.id === this.selectedPropId) ?? null;
  }

  public getPropMesh(id: string | null): THREE.Mesh | null {
    if (!id) return null;
    return this.propMeshes.get(id) ?? null;
  }

  public getAllPropRaycastMeshes(): THREE.Mesh[] {
    const out: THREE.Mesh[] = [];
    for (const prop of this.getPropsList()) {
      if (!prop.visible) continue;
      const mesh = this.propMeshes.get(prop.id);
      if (mesh && mesh.visible) out.push(mesh);
    }
    return out;
  }

  public selectProp(id: string | null): void {
    this.selectedPropId = id;
    this.emit();
  }

  public spawnProp(
    kind: BbsPropKind,
    x: number,
    y: number,
    z: number,
    yaw = 0
  ): BbsProp {
    const list = this.getPropsList();
    const count = list.filter((p) => p.kind === kind).length + 1;
    const prop: BbsProp = {
      id: makeBbsId('prop'),
      name: kind === 'cube' ? `Cube ${count}` : `Plane ${count}`,
      kind,
      visible: true,
      x: Math.round(x * 100) / 100,
      y: Math.round(y * 100) / 100,
      z: Math.round(z * 100) / 100,
      rx: 0,
      ry: Math.round(yaw * 100) / 100,
      rz: 0,
      sx: 1,
      sy: 1,
      sz: 1,
      color: kind === 'cube' ? '#ffffff' : '#f4f1ea',
      textureSource: kind === 'cube' ? 'block' : 'color',
      blockId: kind === 'cube' ? BlockId.OAK_PLANKS : BlockId.WHITE_WOOL,
      keyframes: [],
    };
    list.push(prop);
    this.selectedPropId = prop.id;
    this.editingPropId = prop.id;
    this.rebuildPropMeshes();
    this.scheduleSave();
    this.emit();
    return prop;
  }

  public updateProp(id: string, patch: Partial<BbsProp>): void {
    const prop = this.getPropsList().find((p) => p.id === id);
    if (!prop) return;
    Object.assign(prop, patch);
    this.editingPropId = id;
    this.rebuildPropMeshes();
    this.scheduleSave();
    this.emit();
  }

  public updateSelectedPropTransform(
    pos: [number, number, number],
    rot: [number, number, number],
    scale: [number, number, number],
    emitUi = true
  ): void {
    const prop = this.getSelectedProp();
    if (!prop) return;
    prop.x = Number.isFinite(pos[0]) ? pos[0] : prop.x;
    prop.y = Number.isFinite(pos[1]) ? pos[1] : prop.y;
    prop.z = Number.isFinite(pos[2]) ? pos[2] : prop.z;
    prop.rx = Number.isFinite(rot[0]) ? rot[0] : prop.rx;
    prop.ry = Number.isFinite(rot[1]) ? rot[1] : prop.ry;
    prop.rz = Number.isFinite(rot[2]) ? rot[2] : prop.rz;
    prop.sx = Number.isFinite(scale[0]) ? Math.max(0.05, scale[0]) : prop.sx;
    prop.sy = Number.isFinite(scale[1]) ? Math.max(0.05, scale[1]) : prop.sy;
    prop.sz = Number.isFinite(scale[2]) ? Math.max(0.05, scale[2]) : prop.sz;
    this.editingPropId = prop.id;
    this.scheduleSave();
    if (emitUi) this.emit();
  }

  public duplicateProp(id: string): void {
    const src = this.getPropsList().find((p) => p.id === id);
    if (!src) return;
    const copy: BbsProp = {
      ...src,
      id: makeBbsId('prop'),
      name: `${src.name} Copy`,
      x: src.x + 1.25,
      keyframes: src.keyframes.map((k) => ({ ...k, id: makeBbsId('pkf') })),
    };
    this.getPropsList().push(copy);
    this.selectedPropId = copy.id;
    this.editingPropId = copy.id;
    this.rebuildPropMeshes();
    this.scheduleSave();
    this.emit();
  }

  public deleteProp(id: string): void {
    this.activeProject.props = this.getPropsList().filter((p) => p.id !== id);
    if (this.selectedPropId === id) {
      this.selectedPropId = this.activeProject.props[0]?.id ?? null;
    }
    if (this.editingPropId === id) this.editingPropId = null;
    this.rebuildPropMeshes();
    this.scheduleSave();
    this.emit();
  }

  public addPropKeyframeForSelected(): void {
    const prop = this.getSelectedProp();
    if (!prop) return;
    const t = Math.round(this.playhead * 100) / 100;
    const kf = {
      id: makeBbsId('pkf'),
      time: t,
      x: prop.x,
      y: prop.y,
      z: prop.z,
      rx: prop.rx,
      ry: prop.ry,
      rz: prop.rz,
      sx: prop.sx,
      sy: prop.sy,
      sz: prop.sz,
    };
    const existing = prop.keyframes.findIndex((k) => Math.abs(k.time - t) < 0.08);
    if (existing >= 0) {
      prop.keyframes[existing] = kf;
    } else {
      prop.keyframes.push(kf);
      prop.keyframes.sort((a, b) => a.time - b.time);
    }
    this.scheduleSave();
    this.emit();
  }

  public deletePropKeyframeForSelected(id: string): void {
    const prop = this.getSelectedProp();
    if (!prop) return;
    prop.keyframes = prop.keyframes.filter((k) => k.id !== id);
    this.scheduleSave();
    this.emit();
  }

  public clearPropKeyframesForSelected(): void {
    const prop = this.getSelectedProp();
    if (!prop) return;
    prop.keyframes = [];
    this.scheduleSave();
    this.emit();
  }

  private getOrCreatePropTexture(propId: string, dataUrl: string): THREE.Texture {
    const cached = this.propCustomTextures.get(propId);
    if (cached && cached.dataUrl === dataUrl) return cached.tex;
    if (cached) cached.tex.dispose();

    const canvas = document.createElement('canvas');
    canvas.width = 4;
    canvas.height = 4;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;

    const applyImage = (img: HTMLImageElement) => {
      const w = Math.max(1, img.naturalWidth || img.width || 64);
      const h = Math.max(1, img.naturalHeight || img.height || 64);
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
      }
      tex.needsUpdate = true;
    };

    const img = new Image();
    img.onload = () => {
      if (!this.disposed) applyImage(img);
    };
    img.src = dataUrl;
    if (img.complete && img.naturalWidth > 0) {
      applyImage(img);
    }
    this.propCustomTextures.set(propId, { dataUrl, tex });
    return tex;
  }

  public rebuildPropMeshes(): void {
    const props = this.getPropsList();
    const keepIds = new Set(props.map((p) => p.id));

    for (const [id, mesh] of this.propMeshes.entries()) {
      if (!keepIds.has(id)) {
        this.scene.remove(mesh);
        mesh.geometry.dispose();
        if (mesh.material instanceof THREE.Material) mesh.material.dispose();
        this.propMeshes.delete(id);
        this.propMeshMeta.delete(id);
        const texEntry = this.propCustomTextures.get(id);
        if (texEntry) {
          texEntry.tex.dispose();
          this.propCustomTextures.delete(id);
        }
      }
    }

    const atlas = this.getAtlasTexture();
    const shadows = this.getShadowsEnabled();

    for (const prop of props) {
      const textureKey =
        prop.textureSource === 'block'
          ? `block:${prop.blockId ?? BlockId.OAK_PLANKS}`
          : prop.textureSource === 'custom'
            ? `custom:${prop.customTextureDataUrl?.length ?? 0}:${(prop.customTextureDataUrl ?? '').slice(-24)}`
            : `color:${prop.color}`;
      const existing = this.propMeshes.get(prop.id);
      const prevMeta = this.propMeshMeta.get(prop.id);
      if (existing && prevMeta && prevMeta.kind === prop.kind && prevMeta.textureKey === textureKey) {
        existing.castShadow = shadows;
        existing.receiveShadow = shadows;
        existing.userData.bbsPropId = prop.id;
        continue;
      }

      if (existing) {
        this.scene.remove(existing);
        existing.geometry.dispose();
        if (existing.material instanceof THREE.Material) existing.material.dispose();
      }

      const geo =
        prop.kind === 'cube'
          ? new THREE.BoxGeometry(1, 1, 1)
          : new THREE.PlaneGeometry(1, 1);

      let mat: THREE.MeshStandardMaterial;
      if (prop.textureSource === 'block') {
        const blkId = prop.blockId ?? BlockId.OAK_PLANKS;
        if (prop.kind === 'cube') {
          applyCubeBlockUVs(geo as THREE.BoxGeometry, blkId);
        } else {
          applyPlaneBlockUVs(geo as THREE.PlaneGeometry, blkId);
        }
        mat = new THREE.MeshStandardMaterial({
          map: atlas,
          roughness: 0.85,
          metalness: 0.04,
          side: prop.kind === 'plane' ? THREE.DoubleSide : THREE.FrontSide,
          transparent: blkId === BlockId.GLASS || blkId === BlockId.ICE || prop.kind === 'plane',
          alphaTest: blkId === BlockId.GLASS || blkId === BlockId.BLUE_LEAVES ? 0.2 : 0,
        });
      } else if (prop.textureSource === 'custom' && prop.customTextureDataUrl) {
        const tex = this.getOrCreatePropTexture(prop.id, prop.customTextureDataUrl);
        mat = new THREE.MeshStandardMaterial({
          map: tex,
          roughness: 0.78,
          metalness: 0.02,
          side: prop.kind === 'plane' ? THREE.DoubleSide : THREE.FrontSide,
          transparent: prop.kind === 'plane',
          alphaTest: prop.kind === 'plane' ? 0.05 : 0,
        });
      } else {
        mat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(prop.color || '#ffffff'),
          roughness: 0.82,
          metalness: 0.04,
          side: prop.kind === 'plane' ? THREE.DoubleSide : THREE.FrontSide,
        });
      }

      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = shadows;
      mesh.receiveShadow = shadows;
      mesh.frustumCulled = false;
      mesh.userData.bbsPropId = prop.id;
      this.scene.add(mesh);
      this.propMeshes.set(prop.id, mesh);
      this.propMeshMeta.set(prop.id, { kind: prop.kind, textureKey });
    }
  }

  public refreshPropTextures(): void {
    const atlas = this.getAtlasTexture();
    for (const prop of this.getPropsList()) {
      if (prop.textureSource === 'block') {
        const mesh = this.propMeshes.get(prop.id);
        if (mesh && mesh.material instanceof THREE.MeshStandardMaterial) {
          mesh.material.map = atlas;
          mesh.material.needsUpdate = true;
        }
      }
    }
  }

  public applyEmoteToSelected(emote: BbsEmotePreset): void {
    const actor = this.getSelectedActor();
    if (!actor) return;
    const preset = BBS_POSE_PRESETS[emote];
    actor.emote = emote;
    actor.useCustomPose = emote !== 'stand';
    actor.customPose = this.cloneBonePose(preset.pose);
    this.editingPoseActorId = actor.id;
    this.scheduleSave();
    this.emit();
  }

  public updateSelectedBone(key: keyof BbsBonePose, value: number): void {
    const actor = this.getSelectedActor();
    if (!actor) return;
    actor.useCustomPose = true;
    actor.customPose = { ...actor.customPose, [key]: value };
    this.editingPoseActorId = actor.id;
    this.scheduleSave();
    this.emit();
  }

  public updateSelectedBoneVector(
    kind: 'pos' | 'scale',
    bone: BbsBoneId,
    vec: [number, number, number],
    emitUi = true
  ): void {
    const actor = this.getSelectedActor();
    if (!actor) return;
    actor.useCustomPose = true;
    const next = this.cloneBonePose(actor.customPose);
    if (kind === 'pos') {
      const sx = Number.isFinite(vec[0]) ? vec[0] : 0;
      const sy = Number.isFinite(vec[1]) ? vec[1] : 0;
      const sz = Number.isFinite(vec[2]) ? vec[2] : 0;
      next.bonePos = { ...(next.bonePos ?? {}), [bone]: [sx, sy, sz] };
    } else {
      const sx = Number.isFinite(vec[0]) ? Math.max(0.05, vec[0]) : 1;
      const sy = Number.isFinite(vec[1]) ? Math.max(0.05, vec[1]) : 1;
      const sz = Number.isFinite(vec[2]) ? Math.max(0.05, vec[2]) : 1;
      next.boneScale = { ...(next.boneScale ?? {}), [bone]: [sx, sy, sz] };
    }
    actor.customPose = next;
    actor.visible = true;
    this.editingPoseActorId = actor.id;
    this.scheduleSave();
    if (emitUi) this.emit();
  }

  public updateSelectedBonePoseDirect(patch: Partial<BbsBonePose>, emitUi = false): void {
    const actor = this.getSelectedActor();
    if (!actor) return;
    actor.useCustomPose = true;
    actor.visible = true;
    actor.customPose = this.cloneBonePose({ ...actor.customPose, ...patch });
    this.editingPoseActorId = actor.id;
    this.scheduleSave();
    if (emitUi) this.emit();
  }

  public resetBoneForSelected(bone: BbsBoneId): void {
    const actor = this.getSelectedActor();
    if (!actor) return;
    actor.useCustomPose = true;
    const next = this.cloneBonePose(actor.customPose);
    if (next.bonePos) delete next.bonePos[bone];
    if (next.boneScale) delete next.boneScale[bone];
    if (bone === 'head') {
      next.headPitch = 0; next.headYaw = 0; next.headRoll = 0;
    } else if (bone === 'torso') {
      next.torsoPitch = 0; next.torsoYaw = 0; next.torsoRoll = 0;
    } else if (bone === 'rightArm') {
      next.rArmX = 0; next.rArmY = 0; next.rArmZ = 0.04;
    } else if (bone === 'leftArm') {
      next.lArmX = 0; next.lArmY = 0; next.lArmZ = -0.04;
    } else if (bone === 'rightLeg') {
      next.rLegX = 0; next.rLegZ = 0;
    } else if (bone === 'leftLeg') {
      next.lLegX = 0; next.lLegZ = 0;
    }
    actor.customPose = next;
    this.editingPoseActorId = actor.id;
    this.scheduleSave();
    this.emit();
  }

  public addPoseKeyframeForSelected(): void {
    const actor = this.getSelectedActor();
    if (!actor) return;
    const t = Math.round(this.playhead * 100) / 100;
    const poseCopy = this.cloneBonePose(actor.customPose);
    const existing = actor.poseKeyframes.find((k) => Math.abs(k.time - t) < 0.08);
    if (existing) {
      existing.pose = poseCopy;
    } else {
      actor.poseKeyframes.push({
        id: makeBbsId('pkf'),
        time: t,
        pose: poseCopy,
      });
      actor.poseKeyframes.sort((a, b) => a.time - b.time);
    }
    actor.useCustomPose = true;
    actor.visible = true;
    this.editingPoseActorId = actor.id;
    this.scheduleSave();
    this.emit();
  }

  public deletePoseKeyframeForSelected(id: string): void {
    const actor = this.getSelectedActor();
    if (!actor) return;
    actor.poseKeyframes = actor.poseKeyframes.filter((k) => k.id !== id);
    this.scheduleSave();
    this.emit();
  }

  public clearPoseKeyframesForSelected(): void {
    const actor = this.getSelectedActor();
    if (!actor) return;
    actor.poseKeyframes = [];
    this.scheduleSave();
    this.emit();
  }

  public duplicateActor(id: string): void {
    const src = this.activeProject.actors.find((a) => a.id === id);
    if (!src) return;
    const copy: BbsActor = {
      ...JSON.parse(JSON.stringify(src)),
      id: makeBbsId('act'),
      name: `${src.name} 2`,
      x: src.x + 1.2,
    };
    this.activeProject.actors.push(copy);
    this.selectedActorId = copy.id;
    this.rebuildActorRigs();
    this.scheduleSave();
    this.emit();
  }

  public deleteActor(id: string): void {
    this.activeProject.actors = this.activeProject.actors.filter((a) => a.id !== id);
    const rig = this.actorRigs.get(id);
    if (rig) {
      this.scene.remove(rig.root);
      rig.dispose();
      this.actorRigs.delete(id);
    }
    if (this.selectedActorId === id) {
      this.selectedActorId = this.activeProject.actors[0]?.id ?? null;
    }
    this.scheduleSave();
    this.emit();
  }

  // ---- Replay Recording ----
  public startReplayRecording(targetActorId: string | null): void {
    this.restoreAllReplayBlocksToEnd();
    this.playing = false;
    this.freeCam = false;
    this.recordingReplay = true;
    this.recordingActorId = targetActorId;
    this.recordingFrames = [];
    this.recordingBlockEvents = [];
    this.recordingDropEvents = [];
    this.replayBlocksActive = false;
    this.actorAppliedBlockStep.clear();
    this.actorAppliedDropStep.clear();
    this.onClearReplayDrops?.();
    this.recordingElapsed = 0;
    this.recordSampleAccum = 0.05; // record first frame immediately
    this.drawerExpanded = false;
    this.emit();
  }

  public recordBlockEvent(
    action: 'break' | 'place',
    x: number,
    y: number,
    z: number,
    prevBlockId: BlockId,
    nextBlockId: BlockId
  ): void {
    if (!this.recordingReplay) return;
    this.recordingBlockEvents.push({
      t: Math.round(this.recordingElapsed * 1000) / 1000,
      action,
      x,
      y,
      z,
      prevBlockId,
      nextBlockId,
    });
  }

  public recordDropEvent(
    itemId: ItemId,
    count: number,
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number
  ): void {
    if (!this.recordingReplay) return;
    this.recordingDropEvents.push({
      t: Math.round(this.recordingElapsed * 1000) / 1000,
      itemId,
      count,
      x: Math.round(x * 1000) / 1000,
      y: Math.round(y * 1000) / 1000,
      z: Math.round(z * 1000) / 1000,
      vx: Math.round(vx * 1000) / 1000,
      vy: Math.round(vy * 1000) / 1000,
      vz: Math.round(vz * 1000) / 1000,
    });
  }

  public samplePlayerForRecording(dt: number, sample: PlayerRecordSample): void {
    if (!this.recordingReplay) return;
    this.recordingElapsed += dt;
    this.recordSampleAccum += dt;
    if (this.recordSampleAccum < 0.04) return; // 25 Hz crisp recording
    this.recordSampleAccum = 0;
    this.recordingFrames.push({
      t: Math.round(this.recordingElapsed * 1000) / 1000,
      ...sample,
    });
  }

  public stopReplayRecording(): BbsReplayClip | null {
    if (!this.recordingReplay) return null;
    this.recordingReplay = false;
    const frames = this.recordingFrames;
    const blockEvents = this.recordingBlockEvents;
    const dropEvents = this.recordingDropEvents;
    this.recordingFrames = [];
    this.recordingBlockEvents = [];
    this.recordingDropEvents = [];
    const duration = Math.max(0.5, this.recordingElapsed);
    this.recordingElapsed = 0;
    this.drawerExpanded = true;

    if (frames.length < 2) {
      this.recordingActorId = null;
      this.emit();
      return null;
    }

    const clip: BbsReplayClip = {
      id: makeBbsId('rep'),
      name: `Take ${this.activeProject.replays.length + 1}`,
      duration,
      createdAt: Date.now(),
      frames,
      blockEvents: blockEvents.length > 0 ? blockEvents : undefined,
      dropEvents: dropEvents.length > 0 ? dropEvents : undefined,
    };
    this.activeProject.replays.unshift(clip);

    if (duration > this.activeProject.duration) {
      this.activeProject.duration = Math.ceil(duration);
    }

    // Bind to target actor or create a new Classic Steve actor automatically
    const target = this.activeProject.actors.find((a) => a.id === this.recordingActorId);
    let boundActor: BbsActor;
    if (target) {
      target.replayId = clip.id;
      target.replayOffset = 0;
      target.useCustomPose = false;
      this.selectedActorId = target.id;
      boundActor = target;
    } else {
      const f0 = frames[0];
      const actor = this.spawnActor(f0.x, f0.y, f0.z, f0.yaw, 'steve', `Steve Take ${this.activeProject.replays.length}`);
      actor.replayId = clip.id;
      actor.replayLoop = true;
      boundActor = actor;
    }

    // Live world already holds all edits from this recording take
    if (clip.blockEvents && clip.blockEvents.length > 0) {
      this.actorAppliedBlockStep.set(boundActor.id, clip.blockEvents.length - 1);
    }
    this.replayBlocksActive = false;

    this.recordingActorId = null;
    this.playhead = 0;
    this.rebuildActorRigs();
    this.scheduleSave();
    this.emit();
    return clip;
  }

  private getActorLocalTime(actor: BbsActor, clip: BbsReplayClip): number {
    let localT = this.playhead - actor.replayOffset;
    if (localT < 0) return 0;
    if (actor.replayLoop && clip.duration > 0.05) {
      return localT % clip.duration;
    }
    return Math.min(localT, clip.duration);
  }

  private syncReplayBlocks(withFx: boolean): void {
    if (!this.onReplayBlockChange || !this.replayBlocksActive || this.recordingReplay) return;
    for (const actor of this.activeProject.actors) {
      if (!actor.visible || !actor.replayId) continue;
      const clip = this.activeProject.replays.find((r) => r.id === actor.replayId);
      const events = clip?.blockEvents;
      if (!clip || !events || events.length === 0) continue;

      const localT = this.getActorLocalTime(actor, clip);
      // Assume freshly loaded worlds start with all recorded edits already applied
      let applied = this.actorAppliedBlockStep.has(actor.id)
        ? this.actorAppliedBlockStep.get(actor.id)!
        : events.length - 1;

      let target = -1;
      for (let i = 0; i < events.length; i++) {
        if (events[i].t <= localT) {
          target = i;
        } else {
          break;
        }
      }

      if (target < applied) {
        for (let i = applied; i > target; i--) {
          const ev = events[i];
          this.onReplayBlockChange({
            x: ev.x,
            y: ev.y,
            z: ev.z,
            blockId: ev.prevBlockId,
            prevBlockId: ev.nextBlockId,
            action: ev.action === 'break' ? 'place' : 'break',
            withFx: false,
          });
        }
        applied = target;
      } else if (target > applied) {
        for (let i = applied + 1; i <= target; i++) {
          const ev = events[i];
          this.onReplayBlockChange({
            x: ev.x,
            y: ev.y,
            z: ev.z,
            blockId: ev.nextBlockId,
            prevBlockId: ev.prevBlockId,
            action: ev.action,
            withFx,
          });
        }
        applied = target;
      }
      this.actorAppliedBlockStep.set(actor.id, applied);
    }
  }

  private restoreAllReplayBlocksToEnd(): void {
    if (!this.onReplayBlockChange || !this.replayBlocksActive) return;
    for (const actor of this.activeProject.actors) {
      if (!actor.replayId) continue;
      const clip = this.activeProject.replays.find((r) => r.id === actor.replayId);
      const events = clip?.blockEvents;
      if (!events || events.length === 0) continue;
      const applied = this.actorAppliedBlockStep.get(actor.id);
      if (applied === undefined || applied >= events.length - 1) continue;
      for (let i = applied + 1; i < events.length; i++) {
        const ev = events[i];
        this.onReplayBlockChange({
          x: ev.x,
          y: ev.y,
          z: ev.z,
          blockId: ev.nextBlockId,
          prevBlockId: ev.prevBlockId,
          action: ev.action,
          withFx: false,
        });
      }
      this.actorAppliedBlockStep.set(actor.id, events.length - 1);
    }
    this.replayBlocksActive = false;
  }

  private syncReplayDrops(): void {
    if (!this.onReplayDropItem || this.recordingReplay) return;
    for (const actor of this.activeProject.actors) {
      if (!actor.visible || !actor.replayId) continue;
      const clip = this.activeProject.replays.find((r) => r.id === actor.replayId);
      const drops = clip?.dropEvents;
      if (!clip || !drops || drops.length === 0) continue;

      const localT = this.getActorLocalTime(actor, clip);
      const applied = this.actorAppliedDropStep.get(actor.id) ?? -1;
      let target = -1;
      for (let i = 0; i < drops.length; i++) {
        if (drops[i].t <= localT) target = i;
        else break;
      }

      if (target < applied) {
        // Rewound or looped — reset this actor's drops by clearing and respawning up to target
        this.actorAppliedDropStep.set(actor.id, -1);
        this.onClearReplayDrops?.();
        for (let i = 0; i <= target; i++) {
          this.onReplayDropItem({ ...drops[i], actorId: actor.id });
        }
        this.actorAppliedDropStep.set(actor.id, target);
      } else if (target > applied) {
        for (let i = applied + 1; i <= target; i++) {
          this.onReplayDropItem({ ...drops[i], actorId: actor.id });
        }
        this.actorAppliedDropStep.set(actor.id, target);
      }
    }
  }

  public deleteReplay(id: string): void {
    this.activeProject.replays = this.activeProject.replays.filter((r) => r.id !== id);
    for (const actor of this.activeProject.actors) {
      if (actor.replayId === id) actor.replayId = null;
    }
    this.scheduleSave();
    this.emit();
  }

  // ---- Camera Keyframe Path ----
  public addCameraKeyframe(cam: SampledCameraState): BbsCameraKeyframe {
    const t = Math.round(this.playhead * 100) / 100;
    const kf: BbsCameraKeyframe = {
      id: makeBbsId('kf'),
      time: t,
      x: cam.x,
      y: cam.y,
      z: cam.z,
      yaw: cam.yaw,
      pitch: cam.pitch,
      roll: cam.roll,
      fov: cam.fov,
    };
    // Replace if very close to existing keyframe
    const existingIdx = this.activeProject.cameraKeyframes.findIndex(
      (k) => Math.abs(k.time - t) < 0.08
    );
    if (existingIdx >= 0) {
      this.activeProject.cameraKeyframes[existingIdx] = kf;
    } else {
      this.activeProject.cameraKeyframes.push(kf);
      this.activeProject.cameraKeyframes.sort((a, b) => a.time - b.time);
    }
    this.selectedKeyframeId = kf.id;
    this.activeProject.useCameraPath = true;
    this.rebuildPathPreview();
    this.scheduleSave();
    this.emit();
    return kf;
  }

  public selectKeyframe(id: string | null): BbsCameraKeyframe | null {
    this.selectedKeyframeId = id;
    const kf = this.activeProject.cameraKeyframes.find((k) => k.id === id) ?? null;
    if (kf) {
      this.playhead = kf.time;
      this.cameraRoll = kf.roll;
      this.cameraFov = kf.fov;
    }
    this.rebuildPathPreview();
    this.emit();
    return kf;
  }

  public deleteKeyframe(id: string): void {
    this.activeProject.cameraKeyframes = this.activeProject.cameraKeyframes.filter(
      (k) => k.id !== id
    );
    if (this.selectedKeyframeId === id) {
      this.selectedKeyframeId = this.activeProject.cameraKeyframes[0]?.id ?? null;
    }
    this.rebuildPathPreview();
    this.scheduleSave();
    this.emit();
  }

  public clearCameraKeyframes(): void {
    this.activeProject.cameraKeyframes = [];
    this.activeProject.useCameraPath = false;
    this.selectedKeyframeId = null;
    this.rebuildPathPreview();
    this.scheduleSave();
    this.emit();
  }

  public generateCameraMove(
    kind: 'orbit' | 'dolly' | 'crane',
    targetX: number,
    targetY: number,
    targetZ: number,
    baseYaw: number
  ): void {
    const dur = Math.max(4, this.activeProject.duration);
    const lookY = targetY + 1.35;
    const kfs: BbsCameraKeyframe[] = [];
    const count = kind === 'orbit' ? 5 : 3;

    for (let i = 0; i < count; i++) {
      const u = i / (count - 1);
      let kx = targetX;
      let ky = lookY + 1;
      let kz = targetZ + 5;
      let fov = 66;
      if (kind === 'orbit') {
        const ang = baseYaw + Math.PI + u * Math.PI * 2;
        kx = targetX + Math.sin(ang) * 5.6;
        kz = targetZ + Math.cos(ang) * 5.6;
        ky = lookY + 1.1 + Math.sin(u * Math.PI * 2) * 0.5;
        fov = 62;
      } else if (kind === 'dolly') {
        const dist = 8.2 - u * 5.2;
        kx = targetX - Math.sin(baseYaw) * -dist;
        kz = targetZ - Math.cos(baseYaw) * -dist;
        ky = lookY + 0.6;
        fov = 48 + u * 28; // Vertigo dolly-zoom feel
      } else {
        // Crane reveal
        const dist = 6.5 - u * 1.4;
        kx = targetX + Math.sin(baseYaw + Math.PI + u * 0.45) * dist;
        kz = targetZ + Math.cos(baseYaw + Math.PI + u * 0.45) * dist;
        ky = lookY + 0.2 + u * 4.8;
        fov = 65;
      }
      const yaw = Math.atan2(-(targetX - kx), -(targetZ - kz));
      const horiz = Math.hypot(targetX - kx, targetZ - kz);
      const pitch = Math.atan2(lookY - ky, Math.max(0.01, horiz));
      kfs.push({
        id: makeBbsId('kf'),
        time: Math.round(u * dur * 100) / 100,
        x: kx,
        y: ky,
        z: kz,
        yaw,
        pitch,
        roll: 0,
        fov,
      });
    }

    this.activeProject.cameraKeyframes = kfs;
    this.activeProject.useCameraPath = true;
    this.activeProject.cameraInterp = 'catmull';
    this.selectedKeyframeId = kfs[0].id;
    this.playhead = 0;
    this.rebuildPathPreview();
    this.scheduleSave();
    this.emit();
  }

  public sampleCameraAt(time: number): SampledCameraState | null {
    const kfs = this.activeProject.cameraKeyframes;
    if (!kfs || kfs.length === 0) return null;
    if (kfs.length === 1 || time <= kfs[0].time) {
      const k = kfs[0];
      return { x: k.x, y: k.y, z: k.z, yaw: k.yaw, pitch: k.pitch, roll: k.roll, fov: k.fov };
    }
    const last = kfs[kfs.length - 1];
    if (time >= last.time) {
      return { x: last.x, y: last.y, z: last.z, yaw: last.yaw, pitch: last.pitch, roll: last.roll, fov: last.fov };
    }

    let i = 0;
    for (; i < kfs.length - 1; i++) {
      if (time >= kfs[i].time && time <= kfs[i + 1].time) break;
    }
    const k1 = kfs[i];
    const k2 = kfs[i + 1];
    const span = Math.max(0.0001, k2.time - k1.time);
    const rawU = THREE.MathUtils.clamp((time - k1.time) / span, 0, 1);
    const interp: BbsCameraInterp = this.activeProject.cameraInterp;

    if (interp === 'step') {
      return { x: k1.x, y: k1.y, z: k1.z, yaw: k1.yaw, pitch: k1.pitch, roll: k1.roll, fov: k1.fov };
    }
    if (interp === 'linear' || interp === 'ease' || kfs.length < 3) {
      const u = interp === 'ease' ? rawU * rawU * (3 - 2 * rawU) : rawU;
      return {
        x: k1.x + (k2.x - k1.x) * u,
        y: k1.y + (k2.y - k1.y) * u,
        z: k1.z + (k2.z - k1.z) * u,
        yaw: lerpAngleRad(k1.yaw, k2.yaw, u),
        pitch: k1.pitch + (k2.pitch - k1.pitch) * u,
        roll: k1.roll + (k2.roll - k1.roll) * u,
        fov: k1.fov + (k2.fov - k1.fov) * u,
      };
    }

    // Catmull-Rom smooth cinematic spline
    const k0 = kfs[Math.max(0, i - 1)];
    const k3 = kfs[Math.min(kfs.length - 1, i + 2)];
    const u = rawU;
    // Unwrap yaw angles relative to k1 so Catmull-Rom never flips 360°
    const y0 = k1.yaw + (lerpAngleRad(k1.yaw, k0.yaw, 1) - k1.yaw);
    const y2 = k1.yaw + (lerpAngleRad(k1.yaw, k2.yaw, 1) - k1.yaw);
    const y3 = y2 + (lerpAngleRad(y2, k3.yaw, 1) - y2);

    return {
      x: catmullRom(k0.x, k1.x, k2.x, k3.x, u),
      y: catmullRom(k0.y, k1.y, k2.y, k3.y, u),
      z: catmullRom(k0.z, k1.z, k2.z, k3.z, u),
      yaw: catmullRom(y0, k1.yaw, y2, y3, u),
      pitch: catmullRom(k0.pitch, k1.pitch, k2.pitch, k3.pitch, u),
      roll: catmullRom(k0.roll, k1.roll, k2.roll, k3.roll, u),
      fov: THREE.MathUtils.clamp(catmullRom(k0.fov, k1.fov, k2.fov, k3.fov, u), 28, 112),
    };
  }

  // ---- Rig Management & Frame Update ----
  private rebuildActorRigs(): void {
    const keepIds = new Set(this.activeProject.actors.map((a) => a.id));
    for (const [id, rig] of this.actorRigs.entries()) {
      if (!keepIds.has(id)) {
        this.scene.remove(rig.root);
        rig.dispose();
        this.actorRigs.delete(id);
      }
    }
    for (const actor of this.activeProject.actors) {
      let rig = this.actorRigs.get(actor.id);
      if (!rig) {
        rig = new SteveCharacterRig(this.getShadowsEnabled());
        this.scene.add(rig.root);
        this.actorRigs.set(actor.id, rig);
      }
      this.syncActorRigVisuals(actor);
    }
  }

  private syncActorRigVisuals(actor: BbsActor, forceSkin = false): void {
    const rig = this.actorRigs.get(actor.id);
    if (!rig) return;
    rig.root.scale.setScalar(Math.max(0.05, Number.isFinite(actor.scale) ? actor.scale : 1));
    rig.setSkin(actor.skin, actor.customSkinDataUrl, forceSkin);
    rig.setArmorVisible(actor.wearArmor);
    rig.setLabel(actor.name);
    rig.setShadowsEnabled(this.getShadowsEnabled());
    rig.setHeldItem(
      actor.heldItemId ? { itemId: actor.heldItemId, count: 1 } : null,
      this.getAtlasTexture()
    );
    this.syncBoneHighlights();
  }

  public refreshShadows(): void {
    const on = this.getShadowsEnabled();
    for (const rig of this.actorRigs.values()) {
      rig.setShadowsEnabled(on);
    }
    for (const mesh of this.propMeshes.values()) {
      mesh.castShadow = on;
      mesh.receiveShadow = on;
    }
  }

  public refreshHeldItems(): void {
    const atlas = this.getAtlasTexture();
    for (const actor of this.activeProject.actors) {
      const rig = this.actorRigs.get(actor.id);
      if (rig) {
        rig.setHeldItem(
          actor.heldItemId ? { itemId: actor.heldItemId, count: 1 } : null,
          atlas,
          true
        );
      }
    }
  }

  private rebuildPathPreview(): void {
    if (this.pathLine) {
      this.pathGroup.remove(this.pathLine);
      this.pathLine.geometry.dispose();
      this.pathLine = null;
    }
    for (const m of this.pathMarkers) {
      this.pathGroup.remove(m);
    }
    this.pathMarkers = [];

    const kfs = this.activeProject.cameraKeyframes;
    if (kfs.length === 0) return;

    for (const k of kfs) {
      const mat = k.id === this.selectedKeyframeId ? this.markerActiveMat : this.markerMat;
      const marker = new THREE.Mesh(this.markerGeo, mat);
      marker.position.set(k.x, k.y, k.z);
      this.pathGroup.add(marker);
      this.pathMarkers.push(marker);
    }

    if (kfs.length >= 2) {
      const pts: THREE.Vector3[] = [];
      const minT = kfs[0].time;
      const maxT = kfs[kfs.length - 1].time;
      const steps = Math.max(24, kfs.length * 16);
      for (let i = 0; i <= steps; i++) {
        const t = minT + (maxT - minT) * (i / steps);
        const s = this.sampleCameraAt(t);
        if (s) pts.push(new THREE.Vector3(s.x, s.y, s.z));
      }
      const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
      this.pathLine = new THREE.Line(lineGeo, this.lineMat);
      this.pathGroup.add(this.pathLine);
    }
  }

  public update(dt: number, elapsedSec: number): boolean {
    let playheadMoved = false;
    if (this.playing && !this.recordingReplay) {
      const next = this.playhead + dt * this.playbackSpeed;
      if (next >= this.activeProject.duration) {
        if (this.activeProject.loop) {
          this.playhead = next % Math.max(0.5, this.activeProject.duration);
          this.actorAppliedDropStep.clear();
          this.onClearReplayDrops?.();
        } else {
          this.playhead = this.activeProject.duration;
          this.playing = false;
        }
      } else {
        this.playhead = next;
      }
      playheadMoved = true;
    }

    // Show path spline only when Studio open, preview enabled, and not hidden/playing
    this.pathGroup.visible =
      this.open && this.showPathPreview && !this.hideUi && !this.playing && !this.recordingReplay;

    const showLabels = this.open && !this.hideUi && !this.playing;
    const atlas = this.getAtlasTexture();

    // Show actors whenever Studio is open, during replay recording, playing live, OR when damageable in play mode
    const showActors = this.open || this.recordingReplay || this.playing;

    for (const actor of this.activeProject.actors) {
      const rig = this.actorRigs.get(actor.id);
      if (!rig) continue;

      const visibleInMode = showActors || Boolean(actor.damageable);
      if (!visibleInMode || !actor.visible) {
        rig.root.visible = false;
        continue;
      }
      // Hide the actor currently being recorded so it doesn't overlap the player
      if (this.recordingReplay && actor.id === this.recordingActorId) {
        rig.root.visible = false;
        continue;
      }

      rig.root.visible = true;
      rig.setLabelVisible(showLabels);

      const clip = actor.replayId
        ? this.activeProject.replays.find((r) => r.id === actor.replayId) ?? null
        : null;

      const isActivelyEditingPose =
        this.open &&
        this.activeTab === 'animation' &&
        !this.playing &&
        actor.id === this.editingPoseActorId;

      if (clip && clip.frames.length > 0) {
        const localT = this.getActorLocalTime(actor, clip);
        const f = sampleReplayFrame(clip, localT);
        if (f) {
          rig.setHeldItem(f.heldItemId ? { itemId: f.heldItemId, count: 1 } : null, atlas);
          const replayPoseOverride = isActivelyEditingPose
            ? actor.customPose
            : actor.poseKeyframes.length > 0
              ? samplePoseKeyframes(actor.poseKeyframes, this.playhead, actor.customPose)
              : actor.useCustomPose && this.open && this.activeTab === 'animation' && !this.playing
                ? actor.customPose
                : null;
          rig.update(dt, {
            x: f.x,
            y: f.y,
            z: f.z,
            yaw: f.yaw,
            pitch: f.pitch,
            horizSpeed: this.playing ? f.horizSpeed : 0,
            onGround: f.onGround,
            inWater: f.inWater,
            sprinting: f.sprinting,
            crouching: f.crouching,
            flying: f.flying,
            swingTimer: f.swinging ? 0.5 : 0,
            elapsedSec,
            poseOverride: replayPoseOverride,
          });
          continue;
        }
      }

      // Static or posed/keyframed actor
      const pose = isActivelyEditingPose
        ? actor.customPose
        : actor.poseKeyframes.length > 0
          ? samplePoseKeyframes(actor.poseKeyframes, this.playhead, actor.customPose)
          : actor.useCustomPose
            ? actor.customPose
            : null;

      rig.update(dt, {
        x: actor.x,
        y: actor.y,
        z: actor.z,
        yaw: actor.yaw,
        pitch: actor.pitch,
        horizSpeed: 0,
        onGround: true,
        inWater: false,
        sprinting: false,
        crouching: false,
        swingTimer: 0,
        elapsedSec,
        poseOverride: pose,
      });
    }

    // Update Cube & Plane Props (visible whenever prop.visible is true, animated smoothly by keyframes)
    let activeSelectMesh: THREE.Mesh | null = null;
    for (const prop of this.getPropsList()) {
      const mesh = this.propMeshes.get(prop.id);
      if (!mesh) continue;
      if (!prop.visible) {
        mesh.visible = false;
        continue;
      }
      mesh.visible = true;
      const isActivelyEditingProp =
        this.open &&
        this.activeTab === 'props' &&
        !this.playing &&
        prop.id === this.editingPropId;
      const tr = isActivelyEditingProp
        ? prop
        : samplePropKeyframes(prop.keyframes, this.playhead, prop);
      mesh.position.set(tr.x, tr.y, tr.z);
      mesh.rotation.set(tr.rx, tr.ry, tr.rz);
      mesh.scale.set(
        Math.max(0.05, tr.sx),
        Math.max(0.05, tr.sy),
        Math.max(0.05, tr.sz)
      );
      if (this.open && this.activeTab === 'props' && !this.hideUi && !this.playing && prop.id === this.selectedPropId) {
        activeSelectMesh = mesh;
      }
    }

    if (activeSelectMesh && this.selectedPropId) {
      if (!this.propSelectBox || this.selectedPropBoxId !== this.selectedPropId) {
        if (this.propSelectBox) {
          this.scene.remove(this.propSelectBox);
          this.propSelectBox.geometry.dispose();
        }
        const edges = new THREE.EdgesGeometry(activeSelectMesh.geometry);
        this.propSelectBox = new THREE.LineSegments(edges, this.propSelectMat);
        this.scene.add(this.propSelectBox);
        this.selectedPropBoxId = this.selectedPropId;
      }
      this.propSelectBox.visible = true;
      this.propSelectBox.position.copy(activeSelectMesh.position);
      this.propSelectBox.rotation.copy(activeSelectMesh.rotation);
      this.propSelectBox.scale.copy(activeSelectMesh.scale).multiplyScalar(1.02);
    } else if (this.propSelectBox) {
      this.propSelectBox.visible = false;
    }

    if (playheadMoved && this.replayBlocksActive) {
      this.syncReplayBlocks(true);
    }
    if (playheadMoved) {
      this.syncReplayDrops();
    }

    return playheadMoved;
  }

  public dispose(): void {
    this.disposed = true;
    if (this.saveDebounceTimer !== null) {
      window.clearTimeout(this.saveDebounceTimer);
      this.saveDebounceTimer = null;
    }
    if (this.projects.length > 0) {
      void saveBbsProject(this.activeProject);
    }
    for (const rig of this.actorRigs.values()) {
      this.scene.remove(rig.root);
      rig.dispose();
    }
    this.actorRigs.clear();
    for (const mesh of this.propMeshes.values()) {
      this.scene.remove(mesh);
      mesh.geometry.dispose();
      if (mesh.material instanceof THREE.Material) mesh.material.dispose();
    }
    this.propMeshes.clear();
    this.propMeshMeta.clear();
    for (const entry of this.propCustomTextures.values()) {
      entry.tex.dispose();
    }
    this.propCustomTextures.clear();
    if (this.propSelectBox) {
      this.scene.remove(this.propSelectBox);
      this.propSelectBox.geometry.dispose();
      this.propSelectBox = null;
    }
    this.propSelectMat.dispose();
    if (this.pathLine) {
      this.pathGroup.remove(this.pathLine);
      this.pathLine.geometry.dispose();
      this.pathLine = null;
    }
    this.scene.remove(this.pathGroup);
    this.markerGeo.dispose();
    this.markerMat.dispose();
    this.markerActiveMat.dispose();
    this.lineMat.dispose();
  }
}
