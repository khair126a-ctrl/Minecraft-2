import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Box,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Circle,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileImage,
  Film,
  FolderOpen,
  Hand,
  ImagePlus,
  LocateFixed,
  Maximize2,
  Move,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  RotateCw,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Square,
  Swords,
  Trash2,
  Upload,
  UserPlus,
  Users,
  Video,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  BBS_BONE_LIST,
  BBS_HELD_ITEMS,
  BBS_POSE_PRESETS,
  BBS_PROP_BLOCK_PRESETS,
  BBS_SKIN_PRESETS,
  BbsActor,
  BbsAspectGuide,
  BbsBoneId,
  BbsBonePose,
  BbsCameraInterp,
  BbsEmotePreset,
  BbsGizmoMode,
  BbsProject,
  BbsProp,
  BbsPropKind,
  BbsSkinPreset,
  BbsStudioSnapshot,
  BbsTab,
  formatTimecode,
  RenderedVideoResult,
} from '../game/bbsTypes';
import {
  hasNativeGalleryBridge,
  saveVideoToGalleryOrDevice,
  shareRenderedVideoFile,
} from '../game/saveMedia';
import { ITEM_DEFS, ItemId, NullableSlot } from '../game/types';
import { SlotCell } from './SlotCell';

export interface BbsStudioActions {
  onClose: () => void;
  onSetTab: (tab: BbsTab) => void;
  onSetDrawerExpanded: (expanded: boolean) => void;
  onSetHideUi: (hide: boolean) => void;
  onSetFreeCam: (active: boolean) => void;
  onSetPlaying: (playing: boolean) => void;
  onSetPlayhead: (time: number) => void;
  onSetPlaybackSpeed: (speed: number) => void;
  onSetShowPathPreview: (show: boolean) => void;
  onSetCameraRoll: (rad: number) => void;
  onSetCameraFov: (deg: number) => void;
  onCreateProject: (name: string) => void;
  onSelectProject: (id: string) => void;
  onRenameProject: (name: string) => void;
  onDuplicateProject: () => void;
  onDeleteProject: (id: string) => void;
  onUpdateProjectSettings: (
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
  ) => void;
  onExportProjectJson: () => void;
  onImportProjectJson: (raw: string) => void;
  onSaveFilm?: () => void;
  onCreateDemoScene: () => void;
  onSpawnActor: (skin: BbsSkinPreset, name?: string) => void;
  onSelectActor: (id: string | null) => void;
  onUpdateActor: (id: string, patch: Partial<BbsActor>) => void;
  onApplyEmote: (emote: BbsEmotePreset) => void;
  onUpdateBone: (key: keyof BbsBonePose, value: number) => void;
  onSetSelectedBone: (bone: BbsBoneId) => void;
  onSetGizmoMode: (mode: BbsGizmoMode) => void;
  onUpdateBoneVector: (kind: 'pos' | 'scale', bone: BbsBoneId, vec: [number, number, number]) => void;
  onResetBone: (bone: BbsBoneId) => void;
  onAddPoseKeyframe: () => void;
  onDeletePoseKeyframe: (id: string) => void;
  onClearPoseKeyframes: () => void;
  onDuplicateActor: (id: string) => void;
  onDeleteActor: (id: string) => void;
  onTeleportToActor: (id: string) => void;
  onStartReplayRecording: (actorId: string | null) => void;
  onStopReplayRecording: () => void;
  onDeleteReplay: (id: string) => void;
  onAddCameraKeyframe: () => void;
  onSelectKeyframe: (id: string | null) => void;
  onDeleteKeyframe: (id: string) => void;
  onClearCameraKeyframes: () => void;
  onGenerateCameraMove: (kind: 'orbit' | 'dolly' | 'crane') => void;
  onTakeSnapshot: () => void;
  onToggleVideoRecording: () => void;
  onStartRenderExport?: (opts: {
    format: 'mp4' | 'webm';
    res: '720p' | '1080p';
    fps: 30 | 60;
    autoPlay: boolean;
  }) => void;
  onFreeCamVert: (dir: -1 | 0 | 1) => void;
  onNotifyToast: (msg: string) => void;
  onSpawnProp: (kind: BbsPropKind) => void;
  onSelectProp: (id: string | null) => void;
  onUpdateProp: (id: string, patch: Partial<BbsProp>) => void;
  onDuplicateProp: (id: string) => void;
  onDeleteProp: (id: string) => void;
  onAddPropKeyframe: () => void;
  onDeletePropKeyframe: (id: string) => void;
  onClearPropKeyframes: () => void;
}

interface BbsStudioOverlayProps {
  bbs: BbsStudioSnapshot;
  statusToast: string | null;
  hotbar?: NullableSlot[];
  selectedHotbarIndex?: number;
  touchControlsEnabled?: boolean;
  compactHeight?: boolean;
  animateLookMode?: boolean;
  onToggleAnimateLookMode?: () => void;
  onSelectHotbar?: (idx: number) => void;
  onDropItem?: (entireStack?: boolean) => void;
  renderedVideo?: RenderedVideoResult | null;
  onDismissRenderedVideo?: () => void;
  actions: BbsStudioActions;
}

const SPEED_OPTIONS = [0.5, 1, 1.5, 2];

const BONE_SLIDERS: Array<{
  key: keyof BbsBonePose;
  label: string;
  min: number;
  max: number;
  step: number;
}> = [
  { key: 'bodyY', label: 'Body Y', min: -20, max: 60, step: 0.1 },
  { key: 'bodyPitch', label: 'Body Pitch', min: -1.6, max: 1.6, step: 0.04 },
  { key: 'bodyYaw', label: 'Body Yaw', min: -3.14, max: 3.14, step: 0.05 },
  { key: 'torsoPitch', label: 'Torso Lean', min: -1.2, max: 0.9, step: 0.04 },
  { key: 'headYaw', label: 'Head Yaw', min: -1.5, max: 1.5, step: 0.04 },
  { key: 'headPitch', label: 'Head Pitch', min: -1.2, max: 1.2, step: 0.04 },
  { key: 'headRoll', label: 'Head Roll', min: -0.8, max: 0.8, step: 0.04 },
  { key: 'rArmX', label: 'R Arm X', min: -3.14, max: 3.14, step: 0.05 },
  { key: 'rArmY', label: 'R Arm Y', min: -1.6, max: 1.6, step: 0.05 },
  { key: 'rArmZ', label: 'R Arm Z', min: -1.2, max: 3.14, step: 0.05 },
  { key: 'lArmX', label: 'L Arm X', min: -3.14, max: 3.14, step: 0.05 },
  { key: 'lArmY', label: 'L Arm Y', min: -1.6, max: 1.6, step: 0.05 },
  { key: 'lArmZ', label: 'L Arm Z', min: -3.14, max: 1.2, step: 0.05 },
  { key: 'rLegX', label: 'R Leg X', min: -1.8, max: 1.8, step: 0.05 },
  { key: 'rLegZ', label: 'R Leg Z', min: -0.8, max: 0.8, step: 0.04 },
  { key: 'lLegX', label: 'L Leg X', min: -1.8, max: 1.8, step: 0.05 },
  { key: 'lLegZ', label: 'L Leg Z', min: -0.8, max: 0.8, step: 0.04 },
];

const ASPECT_OPTIONS: Array<{ id: BbsAspectGuide; label: string }> = [
  { id: 'none', label: 'None' },
  { id: 'thirds', label: 'Thirds' },
  { id: '16:9', label: '16:9' },
  { id: '2.39:1', label: '2.39:1' },
];

const INTERP_OPTIONS: Array<{ id: BbsCameraInterp; label: string }> = [
  { id: 'catmull', label: 'Smooth' },
  { id: 'ease', label: 'Ease' },
  { id: 'linear', label: 'Linear' },
  { id: 'step', label: 'Cut' },
];

function AspectGuideOverlay({ guide }: { guide: BbsAspectGuide }) {
  if (guide === 'none') return null;

  if (guide === 'thirds') {
    return (
      <div className="absolute inset-0 pointer-events-none z-10">
        <div className="absolute top-0 bottom-0 left-1/3 w-px bg-white/35" />
        <div className="absolute top-0 bottom-0 left-2/3 w-px bg-white/35" />
        <div className="absolute left-0 right-0 top-1/3 h-px bg-white/35" />
        <div className="absolute left-0 right-0 top-2/3 h-px bg-white/35" />
      </div>
    );
  }

  if (guide === '2.39:1') {
    return (
      <div className="absolute inset-0 pointer-events-none z-10 flex flex-col justify-between">
        <div className="w-full h-[13%] bg-black/85 border-b border-white/20" />
        <div className="w-full h-[13%] bg-black/85 border-t border-white/20" />
      </div>
    );
  }

  // 16:9 subtle safe-area frame
  return (
    <div className="absolute inset-0 pointer-events-none z-10 flex items-center justify-center p-2">
      <div
        className="w-full max-h-full border border-white/45"
        style={{ aspectRatio: '16 / 9' }}
      />
    </div>
  );
}

interface ZoomableKfMarker {
  id: string;
  time: number;
  title: string;
  active: boolean;
  onClick: () => void;
}

const ZoomableKfTrack: React.FC<{
  duration: number;
  playhead: number;
  accentHex: string;
  markers: ZoomableKfMarker[];
  onSeek: (t: number) => void;
}> = ({ duration, playhead, accentHex, markers, onSeek }) => {
  const safeDur = Math.max(0.5, duration);
  const [zoom, setZoom] = useState(1);
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const pinchRef = useRef<{ active: boolean; startDist: number; startZoom: number }>({
    active: false,
    startDist: 1,
    startZoom: 1,
  });

  const maxZoom = Math.min(32, Math.max(12, Math.ceil(safeDur * 2)));

  const clampZ = (z: number) =>
    Math.round(Math.max(1, Math.min(maxZoom, z)) * 100) / 100;

  const setZoomWithFocal = (nextZ: number, focalRatio?: number) => {
    const scroller = scrollerRef.current;
    const clamped = clampZ(nextZ);
    if (scroller && scroller.clientWidth > 0) {
      const ratio =
        focalRatio ??
        (scroller.scrollWidth > 0
          ? (scroller.scrollLeft + scroller.clientWidth * 0.5) / scroller.scrollWidth
          : 0);
      setZoom(clamped);
      window.requestAnimationFrame(() => {
        if (!scrollerRef.current) return;
        const newW = scrollerRef.current.clientWidth * clamped;
        scrollerRef.current.scrollLeft = Math.max(
          0,
          ratio * newW - scrollerRef.current.clientWidth * 0.5
        );
      });
    } else {
      setZoom(clamped);
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchRef.current = {
        active: true,
        startDist: Math.max(12, Math.hypot(dx, dy)),
        startZoom: zoom,
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && pinchRef.current.active) {
      e.preventDefault();
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.max(12, Math.hypot(dx, dy));
      const scale = dist / pinchRef.current.startDist;
      const scroller = scrollerRef.current;
      let focalRatio = 0.5;
      if (scroller && scroller.scrollWidth > 0) {
        const midX = (e.touches[0].clientX + e.touches[1].clientX) * 0.5;
        const rect = scroller.getBoundingClientRect();
        focalRatio = (scroller.scrollLeft + (midX - rect.left)) / scroller.scrollWidth;
      }
      setZoomWithFocal(pinchRef.current.startZoom * scale, focalRatio);
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length < 2) {
      pinchRef.current.active = false;
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.22 : 0.82;
      const scroller = scrollerRef.current;
      let focalRatio = 0.5;
      if (scroller && scroller.scrollWidth > 0) {
        const rect = scroller.getBoundingClientRect();
        focalRatio = (scroller.scrollLeft + (e.clientX - rect.left)) / scroller.scrollWidth;
      }
      setZoomWithFocal(zoom * factor, focalRatio);
    }
  };

  const pxPerSec = (zoom * 360) / safeDur;
  const tickStep =
    pxPerSec >= 180 ? 0.1 : pxPerSec >= 90 ? 0.2 : pxPerSec >= 40 ? 0.5 : pxPerSec >= 18 ? 1.0 : 2.0;
  const ticks: Array<{ t: number; major: boolean }> = [];
  const count = Math.min(260, Math.floor(safeDur / tickStep));
  for (let i = 0; i <= count; i++) {
    const t = Math.round(i * tickStep * 100) / 100;
    if (t > safeDur + 0.001) break;
    const major =
      Math.abs(t - Math.round(t)) < 0.01 ||
      (tickStep >= 0.5 && Math.abs(t * 2 - Math.round(t * 2)) < 0.01);
    ticks.push({ t, major });
  }

  const nudge = (delta: number) => {
    const next = Math.max(0, Math.min(safeDur, Math.round((playhead + delta) * 100) / 100));
    onSeek(next);
  };

  return (
    <div className="space-y-1">
      {/* Compact zoom + 0.1s precision bar */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 text-[9px] font-mono text-[#8B95A5]">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => nudge(-0.1)}
            className="px-1.5 py-0.5 rounded bg-[#1A1F29] border border-[#343A46] text-[#D7DDE6] hover:text-white cursor-pointer"
            title="Step -0.1s"
          >
            -0.1
          </button>
          <button
            type="button"
            onClick={() => nudge(0.1)}
            className="px-1.5 py-0.5 rounded bg-[#1A1F29] border border-[#343A46] text-[#D7DDE6] hover:text-white cursor-pointer"
            title="Step +0.1s"
          >
            +0.1
          </button>
          <span style={{ color: accentHex }} className="font-bold ml-1">
            {playhead.toFixed(2)}s
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setZoomWithFocal(zoom / 1.4)}
            className="p-0.5 rounded bg-[#1A1F29] border border-[#343A46] text-[#B8C0CC] hover:text-white cursor-pointer"
            title="Zoom out timeline"
          >
            <ZoomOut className="w-3 h-3" />
          </button>
          <input
            type="range"
            min={1}
            max={maxZoom}
            step={0.1}
            value={zoom}
            onChange={(e) => setZoomWithFocal(Number(e.target.value))}
            className="w-16 sm:w-20 cursor-pointer accent-[#56D8FF]"
            aria-label="Timeline zoom"
          />
          <button
            type="button"
            onClick={() => setZoomWithFocal(zoom * 1.4)}
            className="p-0.5 rounded bg-[#1A1F29] border border-[#343A46] text-[#B8C0CC] hover:text-white cursor-pointer"
            title="Zoom in timeline"
          >
            <ZoomIn className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => setZoomWithFocal(1, 0)}
            className="px-1 py-0.5 rounded bg-[#1A1F29] border border-[#343A46] text-[#B8C0CC] hover:text-white cursor-pointer"
            title="Reset zoom (or pinch with 2 fingers)"
          >
            {zoom.toFixed(1)}×
          </button>
        </div>
      </div>

      {/* Scrollable, pinch-zoomable sub-second ruler + scrubber track */}
      <div
        ref={scrollerRef}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        onWheel={handleWheel}
        className="overflow-x-auto touch-pan-x pb-0.5"
      >
        <div style={{ width: `${zoom * 100}%`, minWidth: '100%' }} className="relative px-1">
          {/* Sub-second ruler ticks (0.1s when zoomed in) */}
          <div className="relative h-4 select-none border-b border-[#252D3B]">
            {ticks.map(({ t, major }) => {
              const pct = (t / safeDur) * 100;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => onSeek(t)}
                  style={{ left: `${pct}%` }}
                  className="absolute bottom-0 -translate-x-1/2 flex flex-col items-center cursor-pointer group"
                  title={`Jump to ${t.toFixed(1)}s`}
                >
                  <span
                    className={`text-[8px] font-mono leading-none mb-0.5 whitespace-nowrap ${
                      major
                        ? 'text-[#B8C0CC] group-hover:text-white'
                        : 'text-[#687488] group-hover:text-[#D7DDE6]'
                    }`}
                  >
                    {t.toFixed(tickStep < 1 ? 1 : 0)}
                  </span>
                  <span
                    className={`w-px ${major ? 'h-1.5 bg-[#55637A]' : 'h-1 bg-[#2F394B]'}`}
                  />
                </button>
              );
            })}
          </div>

          {/* Scrubber Track & Keyframe Diamonds */}
          <div className="relative h-7 flex items-center">
            <div className="absolute inset-x-0 h-2 bg-[#0E1116] rounded-full border border-[#343E50]" />
            <div
              className="absolute left-0 h-2 rounded-full pointer-events-none"
              style={{
                width: `${Math.min(100, Math.max(0, (playhead / safeDur) * 100))}%`,
                backgroundColor: `${accentHex}40`,
              }}
            />
            {ticks.map(({ t, major }) => (
              <div
                key={`g-${t}`}
                style={{ left: `${(t / safeDur) * 100}%` }}
                className={`absolute top-1 bottom-1 w-px pointer-events-none ${
                  major ? 'bg-[#354155]' : 'bg-[#202735]'
                }`}
              />
            ))}
            {markers.map((m) => {
              const pct = (m.time / safeDur) * 100;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={m.onClick}
                  style={{
                    left: `${Math.min(100, Math.max(0, pct))}%`,
                    backgroundColor: m.active ? '#F2B138' : accentHex,
                  }}
                  className={`absolute -translate-x-1/2 w-3 h-3 rotate-45 cursor-pointer border transition-transform z-10 ${
                    m.active
                      ? 'border-white scale-115 shadow'
                      : 'border-[#121418] hover:scale-110'
                  }`}
                  title={m.title}
                />
              );
            })}
            <input
              type="range"
              min={0}
              max={safeDur}
              step={0.01}
              value={playhead}
              onChange={(e) => onSeek(Number(e.target.value))}
              className="relative w-full cursor-pointer z-20 opacity-85"
              style={{ accentColor: accentHex }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export const BbsStudioOverlay: React.FC<BbsStudioOverlayProps> = ({
  bbs,
  statusToast,
  hotbar = [],
  selectedHotbarIndex = 0,
  touchControlsEnabled = false,
  compactHeight = false,
  animateLookMode = false,
  onToggleAnimateLookMode,
  onSelectHotbar,
  onDropItem,
  renderedVideo = null,
  onDismissRenderedVideo,
  actions,
}) => {
  const project = bbs.activeProject;
  const projectProps = project.props ?? [];
  const selectedActor =
    project.actors.find((a) => a.id === bbs.selectedActorId) ?? null;
  const selectedProp =
    projectProps.find((p) => p.id === bbs.selectedPropId) ?? null;

  const [newProjectName, setNewProjectName] = useState('');
  const [firstProjectName, setFirstProjectName] = useState('');
  const [renameDraft, setRenameDraft] = useState(project.name);
  const [renamingActorId, setRenamingActorId] = useState<string | null>(null);
  const [actorRenameDraft, setActorRenameDraft] = useState('');
  const [renamingPropId, setRenamingPropId] = useState<string | null>(null);
  const [propRenameDraft, setPropRenameDraft] = useState('');
  const [renderMenuOpen, setRenderMenuOpen] = useState(false);
  const [renderFormat, setRenderFormat] = useState<'mp4' | 'webm'>('mp4');
  const [renderRes, setRenderRes] = useState<'720p' | '1080p'>('1080p');
  const [renderFps, setRenderFps] = useState<30 | 60>(60);
  const [recConfirmOpen, setRecConfirmOpen] = useState(false);
  const [recConfirmActorId, setRecConfirmActorId] = useState<string | null>(null);
  const [recConfirmText, setRecConfirmText] = useState('');
  const [clearConfirmTarget, setClearConfirmTarget] = useState<'pose' | 'prop' | 'camera' | null>(null);
  const [clearConfirmText, setClearConfirmText] = useState('');
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const requestClearKeyframes = (target: 'pose' | 'prop' | 'camera') => {
    setClearConfirmTarget(target);
    setClearConfirmText('');
  };

  const isClearConfirmed = clearConfirmText.trim().toLowerCase() === 'confirm';

  const confirmAndClearKeyframes = () => {
    if (!isClearConfirmed || !clearConfirmTarget) return;
    const t = clearConfirmTarget;
    setClearConfirmTarget(null);
    setClearConfirmText('');
    if (t === 'pose') actions.onClearPoseKeyframes();
    else if (t === 'prop') actions.onClearPropKeyframes();
    else if (t === 'camera') actions.onClearCameraKeyframes();
  };

  const requestStartReplayRecording = (actorId: string | null) => {
    setRecConfirmActorId(actorId);
    setRecConfirmText('');
    setRecConfirmOpen(true);
  };

  const isRecConfirmed = recConfirmText.trim().toLowerCase() === 'confirm';

  const confirmAndStartReplayRecording = () => {
    if (!isRecConfirmed) return;
    const targetId = recConfirmActorId;
    setRecConfirmOpen(false);
    setRecConfirmText('');
    actions.onStartReplayRecording(targetId);
  };

  const [saveVideoBusy, setSaveVideoBusy] = useState(false);
  const [saveVideoPct, setSaveVideoPct] = useState(0);
  const [savedVideoUrl, setSavedVideoUrl] = useState<string | null>(null);
  const [saveVideoMessage, setSaveVideoMessage] = useState<string | null>(null);

  const handleSaveRenderedVideo = async (video: RenderedVideoResult) => {
    if (saveVideoBusy) return;
    setSaveVideoBusy(true);
    setSaveVideoPct(0);
    setSaveVideoMessage(null);
    const res = await saveVideoToGalleryOrDevice(video, (pct) => {
      setSaveVideoPct(pct);
    });
    setSaveVideoBusy(false);
    setSaveVideoMessage(res.message);
    if (res.ok) {
      setSavedVideoUrl(video.url);
    }
    actions.onNotifyToast(res.message);
  };

  useEffect(() => {
    if (!renderedVideo) {
      setSaveVideoBusy(false);
      setSaveVideoPct(0);
      setSavedVideoUrl(null);
      setSaveVideoMessage(null);
      return;
    }
    // Automatically save directly into Android Gallery (Movies/Minecraft2) when running in APK
    if (hasNativeGalleryBridge() && savedVideoUrl !== renderedVideo.url) {
      void handleSaveRenderedVideo(renderedVideo);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [renderedVideo?.url]);

  const handleShareRenderedVideo = async () => {
    if (!renderedVideo) return;
    const alreadySaved = savedVideoUrl === renderedVideo.url;
    const res = await shareRenderedVideoFile(renderedVideo, alreadySaved);
    if (res.ok && hasNativeGalleryBridge() && !alreadySaved) {
      setSavedVideoUrl(renderedVideo.url);
    }
    if (res.message) {
      setSaveVideoMessage(res.message);
      actions.onNotifyToast(res.message);
    }
  };

  const renderedVideoModal = renderedVideo ? (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 pointer-events-auto"
      onClick={() => onDismissRenderedVideo?.()}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-xl bg-[#14171D] border-2 border-[#F2B138]/80 p-4 text-[#F4F1EA] shadow-2xl space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Film className="w-4 h-4 text-[#F2B138] shrink-0" />
            <div className="min-w-0">
              <div className="text-sm font-bold text-[#F4F1EA] truncate">
                Render Ready!
              </div>
              <div className="text-[10px] font-mono text-[#9BA5B4] truncate">
                {renderedVideo.label} · {(renderedVideo.sizeBytes / (1024 * 1024)).toFixed(2)} MB
                {renderedVideo.isFallbackWebm ? ' · WebM fallback' : ''}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onDismissRenderedVideo?.()}
            className="p-1.5 rounded-lg bg-[#1E232D] hover:bg-[#2A313E] text-[#9BA5B4] hover:text-white cursor-pointer shrink-0"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <video
          src={renderedVideo.url}
          controls
          playsInline
          className="w-full max-h-52 rounded-lg bg-black border border-[#2C3340]"
        />

        {renderedVideo.isFallbackWebm && (
          <div className="text-[10px] text-[#F2B138] bg-[#2D2415] border border-[#6E5324] rounded-md px-2.5 py-1.5">
            This device cannot encode MP4 directly, so it rendered as a playable HD WebM file.
          </div>
        )}

        {saveVideoMessage && (
          <div
            className={`text-[10px] font-semibold rounded-md px-2.5 py-1.5 border ${
              savedVideoUrl === renderedVideo.url
                ? 'bg-[#1A2E1A] border-[#5B9A47] text-[#9AF082]'
                : 'bg-[#2B1F16] border-[#A86B32] text-[#FFD7A3]'
            }`}
          >
            {saveVideoMessage}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={saveVideoBusy}
            onClick={() => void handleSaveRenderedVideo(renderedVideo)}
            className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg text-xs font-extrabold cursor-pointer text-center ${
              savedVideoUrl === renderedVideo.url
                ? 'bg-[#5B9A47] hover:bg-[#69AD53] text-white'
                : 'bg-[#F2B138] hover:bg-[#F7C35C] text-[#121418]'
            } disabled:opacity-70`}
          >
            {savedVideoUrl === renderedVideo.url ? (
              <Check className="w-4 h-4" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>
              {saveVideoBusy
                ? `Saving ${saveVideoPct}%`
                : savedVideoUrl === renderedVideo.url
                  ? 'Saved to Gallery'
                  : 'Save to Gallery'}
            </span>
          </button>
          <button
            type="button"
            disabled={saveVideoBusy}
            onClick={() => void handleShareRenderedVideo()}
            className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg bg-[#17303A] hover:bg-[#1E404D] border border-[#56D8FF]/80 text-[#8EE6FF] text-xs font-bold cursor-pointer disabled:opacity-60"
          >
            <Share2 className="w-4 h-4" />
            <span>Share</span>
          </button>
        </div>

        <div className="text-[10px] text-[#8B95A5] text-center">
          {hasNativeGalleryBridge()
            ? 'Videos save straight to Gallery → Movies / Minecraft2.'
            : 'In a browser, tap Save to Gallery (Downloads) or Share → Save Video.'}
        </div>
      </div>
    </div>
  ) : null;

  const triggerRender = (autoPlay: boolean) => {
    setRenderMenuOpen(false);
    if (actions.onStartRenderExport) {
      actions.onStartRenderExport({
        format: renderFormat,
        res: renderRes,
        fps: renderFps,
        autoPlay,
      });
    } else {
      actions.onToggleVideoRecording();
    }
  };

  const jumpTimelineKf = (
    times: number[],
    dir: -1 | 1,
    onJump?: (time: number) => void
  ) => {
    if (times.length === 0) return;
    const sorted = [...times].sort((a, b) => a - b);
    const eps = 0.04;
    let target = sorted[0];
    if (dir > 0) {
      target = sorted.find((t) => t > bbs.playhead + eps) ?? sorted[0];
    } else {
      const prev = [...sorted].reverse().find((t) => t < bbs.playhead - eps);
      target = prev ?? sorted[sorted.length - 1];
    }
    if (onJump) onJump(target);
    else actions.onSetPlayhead(target);
  };

  useEffect(() => {
    setRenameDraft(project.name);
  }, [project.id, project.name]);

  const cycleSpeed = () => {
    const idx = SPEED_OPTIONS.indexOf(bbs.playbackSpeed);
    const next = SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length];
    actions.onSetPlaybackSpeed(next);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        actions.onImportProjectJson(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSkinUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    actorId: string,
    actorName: string
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onerror = () => actions.onNotifyToast('Could not read skin file');
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const rawDataUrl = reader.result;
      const img = new Image();
      img.onerror = () => {
        // Fallback: try raw data URL directly if canvas decoding fails
        actions.onUpdateActor(actorId, {
          skin: 'custom',
          customSkinDataUrl: rawDataUrl,
        });
        actions.onNotifyToast(`Applied skin for ${actorName}`);
      };
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = 64;
          canvas.height = 64;
          const ctx = canvas.getContext('2d');
          if (!ctx) throw new Error('no ctx');
          ctx.imageSmoothingEnabled = false;
          const w = img.naturalWidth || img.width || 64;
          const h = img.naturalHeight || img.height || 64;
          if (Math.abs(w / Math.max(1, h) - 2) < 0.15) {
            // Convert legacy 64x32 Minecraft skin layout to 64x64
            ctx.drawImage(img, 0, 0, w, h, 0, 0, 64, 32);
            ctx.drawImage(img, 0, h * 0.5, w * 0.25, h * 0.5, 16, 48, 16, 16);
            ctx.drawImage(img, w * (40 / 64), h * 0.5, w * 0.25, h * 0.5, 32, 48, 16, 16);
          } else {
            ctx.drawImage(img, 0, 0, w, h, 0, 0, 64, 64);
          }
          const normalizedUrl = canvas.toDataURL('image/png');
          actions.onUpdateActor(actorId, {
            skin: 'custom',
            customSkinDataUrl: normalizedUrl,
          });
          actions.onNotifyToast(`Skin uploaded for ${actorName}!`);
        } catch {
          actions.onUpdateActor(actorId, {
            skin: 'custom',
            customSkinDataUrl: rawDataUrl,
          });
          actions.onNotifyToast(`Skin uploaded for ${actorName}!`);
        }
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

  const commitActorRename = (actorId: string) => {
    const clean = actorRenameDraft.trim().slice(0, 28);
    if (clean) {
      actions.onUpdateActor(actorId, { name: clean });
    }
    setRenamingActorId(null);
  };

  const commitPropRename = (propId: string) => {
    const clean = propRenameDraft.trim().slice(0, 28);
    if (clean) {
      actions.onUpdateProp(propId, { name: clean });
    }
    setRenamingPropId(null);
  };

  const handlePropTextureUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    propId: string,
    propName: string
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onerror = () => actions.onNotifyToast('Could not read image file');
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const rawDataUrl = reader.result;
      const img = new Image();
      img.onerror = () => {
        actions.onUpdateProp(propId, {
          textureSource: 'custom',
          customTextureDataUrl: rawDataUrl,
        });
        actions.onNotifyToast(`Applied texture to ${propName}`);
      };
      img.onload = () => {
        try {
          const maxDim = 512;
          const nw = img.naturalWidth || img.width || 256;
          const nh = img.naturalHeight || img.height || 256;
          const scale = Math.min(1, maxDim / Math.max(nw, nh));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(nw * scale));
          canvas.height = Math.max(1, Math.round(nh * scale));
          const ctx = canvas.getContext('2d');
          if (!ctx) throw new Error('no ctx');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const pngUrl = canvas.toDataURL('image/png');
          actions.onUpdateProp(propId, {
            textureSource: 'custom',
            customTextureDataUrl: pngUrl,
          });
          actions.onNotifyToast(`Texture applied to ${propName}!`);
        } catch {
          actions.onUpdateProp(propId, {
            textureSource: 'custom',
            customTextureDataUrl: rawDataUrl,
          });
          actions.onNotifyToast(`Texture applied to ${propName}!`);
        }
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

  // First-project onboarding prompt when Studio has no saved projects yet
  if (bbs.projects.length === 0) {
    const handleCreateFirst = () => {
      actions.onCreateProject(firstProjectName.trim() || 'My First Film');
      setFirstProjectName('');
    };

    return (
      <div
        className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/55"
        style={{
          paddingTop: 'calc(var(--sa-top) + 12px)',
          paddingBottom: 'calc(var(--sa-bottom) + 12px)',
          paddingLeft: 'calc(var(--sa-left) + 12px)',
          paddingRight: 'calc(var(--sa-right) + 12px)',
        }}
      >
        <div className="relative w-full max-w-sm rounded-xl bg-[#14171D] border border-[#343A46] p-5 text-[#F4F1EA] shadow-2xl space-y-4">
          <button
            type="button"
            onClick={actions.onClose}
            className="absolute top-3 right-3 p-1.5 rounded-lg bg-[#1E232D] hover:bg-[#2A313E] border border-[#343A46] text-[#9BA5B4] hover:text-[#F4F1EA] cursor-pointer"
            title="Close Studio"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-3 pr-8">
            <div className="w-10 h-10 rounded-lg bg-[#2C2518] border border-[#F2B138]/70 flex items-center justify-center shrink-0">
              <Film className="w-5 h-5 text-[#F2B138]" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#F4F1EA]">BBS Studio</h2>
              <p className="text-xs text-[#9BA5B4]">
                Enter the name of your first project
              </p>
            </div>
          </div>

          <input
            type="text"
            value={firstProjectName}
            onChange={(e) => setFirstProjectName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleCreateFirst();
            }}
            placeholder="e.g. Steve's Adventure"
            className="w-full px-3 py-2.5 rounded-lg bg-[#0E1116] border border-[#3A4250] focus:border-[#F2B138] focus:outline-none text-sm text-[#F4F1EA] placeholder-[#6B7586]"
          />

          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={handleCreateFirst}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#F2B138] hover:bg-[#F7C35C] text-[#121418] text-xs font-bold cursor-pointer transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Create First Project</span>
            </button>

            <button
              type="button"
              onClick={actions.onCreateDemoScene}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#243622] hover:bg-[#2F472C] border border-[#5B9A47] text-[#9AF082] text-xs font-semibold cursor-pointer transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Or Start with 1-Tap Demo Scene</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Minimal Cinema Hide-UI mode
  if (bbs.hideUi) {
    return (
      <>
        <AspectGuideOverlay guide={project.aspectGuide} />
        <div
          className="fixed inset-0 pointer-events-none z-30"
          style={{ paddingTop: 'calc(var(--sa-top) + 8px)', paddingRight: 'calc(var(--sa-right) + 8px)' }}
        >
          <div className="flex justify-end gap-1.5 pointer-events-auto">
            {bbs.recordingVideo && (
              <div className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[#2B1215]/95 border border-[#E45252] text-[11px] font-mono font-bold text-[#FFD5D5]">
                <span className="truncate max-w-[140px]">
                  {bbs.renderFormatLabel || 'HD'} · {Math.round((bbs.renderProgress ?? 0) * 100)}%
                </span>
                <div className="w-20 h-1.5 rounded-full bg-[#4A1F24] overflow-hidden">
                  <div
                    className="h-full bg-[#F2B138] transition-all duration-100"
                    style={{ width: `${Math.min(100, Math.round((bbs.renderProgress ?? 0) * 100))}%` }}
                  />
                </div>
                <button
                  type="button"
                  onClick={actions.onToggleVideoRecording}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#E45252] text-[#140B0C] text-[10px] font-bold cursor-pointer"
                >
                  <Square className="w-2.5 h-2.5 fill-current" />
                  <span>Stop</span>
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={() => actions.onSetHideUi(false)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#121418]/90 border border-[#343A46] text-[11px] font-semibold text-[#F4F1EA] cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-[#F2B138]" />
              <span>Show UI</span>
            </button>
          </div>
        </div>
        {renderedVideoModal}
      </>
    );
  }

  // Replay Recording mode — minimal top REC badge + full interactive Hotbar & Q Drop
  if (bbs.recordingReplay) {
    const heldSlot = hotbar[selectedHotbarIndex] ?? null;
    const heldDef = heldSlot ? ITEM_DEFS[heldSlot.itemId] : null;
    const useCompactSlots = touchControlsEnabled || compactHeight;

    return (
      <>
        <AspectGuideOverlay guide={project.aspectGuide} />
        <div
          className="fixed inset-x-0 top-0 pointer-events-none z-30 flex flex-col items-center gap-1.5"
          style={{ paddingTop: 'calc(var(--sa-top) + 8px)' }}
        >
          <div className="pointer-events-auto inline-flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-[#2B1215]/95 border border-[#E45252] text-[#FFF1F1] shadow-lg">
            <Circle className="w-3 h-3 fill-[#E45252] text-[#E45252]" />
            <span className="text-xs font-mono font-bold tracking-wide">
              REC {formatTimecode(bbs.recordingElapsed)}
            </span>
            <button
              type="button"
              onClick={actions.onStopReplayRecording}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#E45252] text-[#140B0C] text-[11px] font-bold cursor-pointer"
            >
              <Square className="w-3 h-3 fill-current" />
              <span>Stop</span>
            </button>
          </div>
          {statusToast && (
            <div className="px-2.5 py-1 rounded bg-[#121418]/92 border border-[#F2B138]/60 text-[11px] font-medium text-[#F4F1EA] shadow-lg">
              {statusToast}
            </div>
          )}
        </div>

        {/* Center Crosshair while recording */}
        <div className="fixed inset-0 pointer-events-none z-10 flex items-center justify-center">
          <div className="relative w-5 h-5 flex items-center justify-center">
            <div className="w-3.5 h-0.5 bg-white/85 shadow-[0_0_2px_rgba(0,0,0,0.9)]" />
            <div className="absolute w-0.5 h-3.5 bg-white/85 shadow-[0_0_2px_rgba(0,0,0,0.9)]" />
          </div>
        </div>

        {/* Interactive Hotbar + Drop (Q) during recording */}
        {hotbar.length > 0 && onSelectHotbar && (
          <div
            className="fixed inset-x-0 bottom-0 pointer-events-none z-30 flex flex-col items-center gap-1"
            style={{ paddingBottom: 'max(8px, var(--sa-bottom))' }}
          >
            <div className="h-4 flex items-center">
              {heldDef && (
                <span className="px-2 py-0.5 rounded bg-[#121418]/85 border border-[#2C313B] text-[10px] font-medium text-[#F4F1EA]">
                  {heldDef.name}
                </span>
              )}
            </div>
            <div className="pointer-events-auto flex items-center gap-1.5">
              <div className="flex items-center gap-1 @3xl:gap-1.5 p-1 @3xl:p-1.5 rounded-xl bg-[#121418]/90 border border-[#363C48] shadow-2xl">
                {hotbar.map((slot, idx) => (
                  <SlotCell
                    key={idx}
                    slot={slot}
                    selected={idx === selectedHotbarIndex}
                    hotkeyLabel={touchControlsEnabled ? undefined : `${idx + 1}`}
                    size={useCompactSlots ? 'xs' : 'md'}
                    onClick={() => onSelectHotbar(idx)}
                  />
                ))}
              </div>
              {onDropItem && (
                <button
                  type="button"
                  disabled={!heldSlot}
                  onClick={(e) => onDropItem(e.shiftKey)}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    if (heldSlot) onDropItem(true);
                  }}
                  className={`flex flex-col items-center justify-center rounded-xl border font-mono font-bold shadow-2xl transition-colors ${
                    useCompactSlots ? 'w-9 h-10 text-xs' : 'w-11 h-12 text-sm'
                  } ${
                    heldSlot
                      ? 'bg-[#261A1A]/92 hover:bg-[#3A2222] active:scale-95 border-[#8F4343] text-[#FFADAD] cursor-pointer'
                      : 'bg-[#121418]/75 border-[#2A2F3A] text-[#5C6472] cursor-default opacity-65'
                  }`}
                  title="Drop Held Item onto floor (Q)"
                  aria-label="Drop Held Item (Q)"
                >
                  <span>Q</span>
                </button>
              )}
            </div>
          </div>
        )}
      </>
    );
  }

  const tabs: Array<{ id: BbsTab; label: string; icon: React.ReactNode }> = [
    { id: 'projects', label: 'Projects', icon: <FolderOpen className="w-3.5 h-3.5" /> },
    { id: 'actors', label: 'Actors', icon: <Users className="w-3.5 h-3.5" /> },
    { id: 'props', label: 'Props', icon: <Box className="w-3.5 h-3.5" /> },
    { id: 'model', label: 'Model', icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: 'animation', label: 'Animate', icon: <SlidersHorizontal className="w-3.5 h-3.5" /> },
    { id: 'camera', label: 'Camera', icon: <Camera className="w-3.5 h-3.5" /> },
  ];

  return (
    <>
      <AspectGuideOverlay guide={project.aspectGuide} />

      <input
        ref={importInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={handleImportFile}
      />

      {/* Top Transport Bar */}
      <div
        className="fixed inset-x-0 top-0 z-30 pointer-events-none flex items-center justify-between gap-1.5"
        style={{
          paddingTop: 'calc(var(--sa-top) + 6px)',
          paddingLeft: 'calc(var(--sa-left) + 8px)',
          paddingRight: 'calc(var(--sa-right) + 8px)',
        }}
      >
        <div className="pointer-events-auto flex items-center gap-1 px-1.5 py-1 rounded-lg bg-[#121418]/95 border border-[#343A46] shadow-lg overflow-x-auto max-w-full">
          <button
            type="button"
            onClick={() => requestStartReplayRecording(bbs.selectedActorId)}
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded bg-[#3A1619] hover:bg-[#4E1D21] border border-[#E45252]/80 text-[11px] font-bold text-[#FFD5D5] cursor-pointer shrink-0"
            title="Record live player movement replay"
          >
            <Circle className="w-2.5 h-2.5 fill-[#E45252] text-[#E45252]" />
            <span>REC</span>
          </button>

          <button
            type="button"
            onClick={() => actions.onSetPlaying(!bbs.playing)}
            className={`inline-flex items-center gap-1 px-2 py-1.5 rounded border text-[11px] font-bold cursor-pointer shrink-0 ${
              bbs.playing
                ? 'bg-[#362E1D] border-[#F2B138] text-[#F2B138]'
                : 'bg-[#1D222B] hover:bg-[#272D38] border-[#3A4250] text-[#F4F1EA]'
            }`}
            title="Play / Pause"
          >
            {bbs.playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => actions.onSetPlayhead(0)}
            className="p-1.5 rounded bg-[#1D222B] hover:bg-[#272D38] border border-[#3A4250] text-[#E4E8EE] cursor-pointer shrink-0"
            title="Rewind to start"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <span className="px-1.5 text-[11px] font-mono text-[#F4F1EA] whitespace-nowrap shrink-0">
            {formatTimecode(bbs.playhead)}
            <span className="text-[#8893A4]">/{formatTimecode(project.duration)}</span>
          </span>

          <button
            type="button"
            onClick={cycleSpeed}
            className="px-1.5 py-1 rounded bg-[#1D222B] hover:bg-[#272D38] border border-[#3A4250] text-[10px] font-mono font-bold text-[#F2B138] cursor-pointer shrink-0"
            title="Playback Speed"
          >
            {bbs.playbackSpeed}x
          </button>

          <button
            type="button"
            onClick={() => {
              const next = !bbs.freeCam;
              actions.onSetFreeCam(next);
              if (next && bbs.drawerExpanded && (window.matchMedia?.('(pointer: coarse)').matches || window.innerWidth < 900)) {
                actions.onSetDrawerExpanded(false);
              }
            }}
            className={`inline-flex items-center gap-1 px-2 py-1.5 rounded border text-[11px] font-semibold cursor-pointer shrink-0 ${
              bbs.freeCam
                ? 'bg-[#2A3328] border-[#5B9A47] text-[#8DE276]'
                : 'bg-[#1D222B] hover:bg-[#272D38] border-[#3A4250] text-[#D7DDE6]'
            }`}
            title="Toggle Free Camera (WASD move, E/Space up, Q/C down)"
          >
            <Video className="w-3.5 h-3.5" />
            <span className="hidden @xl:inline">FreeCam</span>
          </button>

          {(bbs.activeTab === 'animation' || bbs.activeTab === 'props') && onToggleAnimateLookMode && (
            <button
              type="button"
              onClick={onToggleAnimateLookMode}
              className={`inline-flex items-center gap-1 px-2 py-1.5 rounded border text-[11px] font-semibold cursor-pointer shrink-0 ${
                animateLookMode
                  ? 'bg-[#17303A] border-[#56D8FF] text-[#8EE6FF]'
                  : 'bg-[#1D222B] hover:bg-[#272D38] border-[#3A4250] text-[#D7DDE6]'
              }`}
              title={animateLookMode ? 'Drag screen to look around (tap to switch to Gizmo)' : 'Tap to look around while animating'}
            >
              <Hand className="w-3.5 h-3.5" />
              <span>{animateLookMode ? 'Look ON' : 'Look'}</span>
            </button>
          )}

          {bbs.freeCam && (
            <div className="inline-flex items-center gap-0.5 shrink-0" data-no-ui-sound="true">
              <button
                type="button"
                onMouseDown={() => actions.onFreeCamVert(1)}
                onMouseUp={() => actions.onFreeCamVert(0)}
                onMouseLeave={() => actions.onFreeCamVert(0)}
                onTouchStart={(e) => { e.preventDefault(); actions.onFreeCamVert(1); }}
                onTouchEnd={() => actions.onFreeCamVert(0)}
                className="p-1.5 rounded bg-[#152836] hover:bg-[#1E3B50] border border-[#5BAFE0]/70 text-[#8FD8FF] cursor-pointer"
                title="Fly Up (Space / E)"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onMouseDown={() => actions.onFreeCamVert(-1)}
                onMouseUp={() => actions.onFreeCamVert(0)}
                onMouseLeave={() => actions.onFreeCamVert(0)}
                onTouchStart={(e) => { e.preventDefault(); actions.onFreeCamVert(-1); }}
                onTouchEnd={() => actions.onFreeCamVert(0)}
                className="p-1.5 rounded bg-[#152836] hover:bg-[#1E3B50] border border-[#5BAFE0]/70 text-[#8FD8FF] cursor-pointer"
                title="Fly Down (C / Q)"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              if (bbs.recordingVideo) {
                actions.onToggleVideoRecording();
              } else {
                setRenderMenuOpen((v) => !v);
              }
            }}
            className={`inline-flex items-center gap-1 px-2 py-1.5 rounded border text-[11px] font-semibold cursor-pointer shrink-0 ${
              bbs.recordingVideo
                ? 'bg-[#3A1619] border-[#E45252] text-[#FFD5D5]'
                : renderMenuOpen
                ? 'bg-[#362E1D] border-[#F2B138] text-[#F2B138]'
                : 'bg-[#1D222B] hover:bg-[#272D38] border-[#3A4250] text-[#D7DDE6]'
            }`}
            title="Render Video (MP4 / WebM · HD 60 FPS)"
          >
            {bbs.recordingVideo ? (
              <Square className="w-3 h-3 fill-current" />
            ) : (
              <Film className="w-3.5 h-3.5 text-[#F2B138]" />
            )}
            <span className="hidden @2xl:inline">
              {bbs.recordingVideo
                ? `Stop ${Math.round((bbs.renderProgress ?? 0) * 100)}%`
                : 'Render'}
            </span>
          </button>
        </div>

        <div className="pointer-events-auto flex items-center gap-1 px-1.5 py-1 rounded-lg bg-[#121418]/95 border border-[#343A46] shadow-lg shrink-0">
          <button
            type="button"
            onClick={() => actions.onSetHideUi(true)}
            className="p-1.5 rounded bg-[#1D222B] hover:bg-[#272D38] border border-[#3A4250] text-[#D7DDE6] cursor-pointer"
            title="Hide Studio UI"
          >
            <EyeOff className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => actions.onSetDrawerExpanded(!bbs.drawerExpanded)}
            className="p-1.5 rounded bg-[#1D222B] hover:bg-[#272D38] border border-[#3A4250] text-[#F2B138] cursor-pointer"
            title={bbs.drawerExpanded ? 'Collapse Panel' : 'Expand Panel'}
          >
            {bbs.drawerExpanded ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronUp className="w-3.5 h-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={actions.onClose}
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded bg-[#272D38] hover:bg-[#343C4A] border border-[#454E5E] text-[11px] font-semibold text-[#F4F1EA] cursor-pointer"
            title="Exit Studio"
          >
            <X className="w-3.5 h-3.5" />
            <span className="hidden @xl:inline">Done</span>
          </button>
        </div>
      </div>

      {/* Compact Floating Render Popover */}
      {renderMenuOpen && !bbs.recordingVideo && (
        <div
          className="fixed left-1/2 -translate-x-1/2 z-40 w-[300px] rounded-xl bg-[#14171D]/98 border border-[#F2B138]/70 p-3 shadow-2xl space-y-2.5 text-[#F4F1EA]"
          style={{ top: 'calc(var(--sa-top) + 46px)' }}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#F2B138]">
              <Film className="w-3.5 h-3.5" />
              <span>Render Export · HD 60 FPS</span>
            </div>
            <button
              type="button"
              onClick={() => setRenderMenuOpen(false)}
              className="p-0.5 rounded hover:bg-[#272D38] text-[#9BA5B4] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-3 gap-1.5 text-[10px]">
            <div className="flex rounded overflow-hidden border border-[#343A46]">
              {(['mp4', 'webm'] as const).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setRenderFormat(fmt)}
                  className={`flex-1 py-1 font-mono font-bold uppercase cursor-pointer ${
                    renderFormat === fmt
                      ? 'bg-[#362E1D] text-[#F2B138]'
                      : 'bg-[#0E1116] text-[#9BA5B4]'
                  }`}
                >
                  {fmt}
                </button>
              ))}
            </div>
            <div className="flex rounded overflow-hidden border border-[#343A46]">
              {(['720p', '1080p'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRenderRes(r)}
                  className={`flex-1 py-1 font-mono font-bold cursor-pointer ${
                    renderRes === r
                      ? 'bg-[#17303A] text-[#8EE6FF]'
                      : 'bg-[#0E1116] text-[#9BA5B4]'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
            <div className="flex rounded overflow-hidden border border-[#343A46]">
              {([30, 60] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setRenderFps(f)}
                  className={`flex-1 py-1 font-mono font-bold cursor-pointer ${
                    renderFps === f
                      ? 'bg-[#243622] text-[#9AF082]'
                      : 'bg-[#0E1116] text-[#9BA5B4]'
                  }`}
                >
                  {f}f
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => triggerRender(true)}
              className="inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-[#F2B138] hover:bg-[#F7C35C] text-[#121418] text-[11px] font-bold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Render Clip</span>
            </button>
            <button
              type="button"
              onClick={() => triggerRender(false)}
              className="inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-[#2B1215] hover:bg-[#3B181C] border border-[#E45252]/80 text-[#FFD5D5] text-[11px] font-bold cursor-pointer"
            >
              <Circle className="w-3 h-3 fill-current" />
              <span>Live Record</span>
            </button>
          </div>
        </div>
      )}

      {/* Toast message */}
      {statusToast && (
        <div
          className="fixed left-1/2 -translate-x-1/2 z-40 pointer-events-none px-3 py-1 rounded-lg bg-[#121418]/95 border border-[#F2B138]/70 text-[11px] font-medium text-[#F4F1EA] whitespace-nowrap"
          style={{ top: renderMenuOpen ? 'calc(var(--sa-top) + 168px)' : 'calc(var(--sa-top) + 48px)' }}
        >
          {statusToast}
        </div>
      )}

      {/* Collapsible Bottom Studio Drawer */}
      {bbs.drawerExpanded && (
        <div
          className="fixed inset-x-0 bottom-0 z-30 flex flex-col bg-[#121418]/95 border-t border-[#343A46] text-[#F4F1EA] shadow-2xl"
          style={{
            maxHeight: '44%',
            paddingBottom: 'var(--sa-bottom)',
            paddingLeft: 'var(--sa-left)',
            paddingRight: 'var(--sa-right)',
          }}
        >
          {/* Tab bar */}
          <div className="flex items-center justify-between border-b border-[#292F3B] px-2 py-1 gap-1 shrink-0">
            <div className="flex items-center gap-1 overflow-x-auto">
              {tabs.map((tab) => {
                const active = bbs.activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => actions.onSetTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded text-[11px] font-semibold cursor-pointer transition-colors shrink-0 ${
                      active
                        ? 'bg-[#362E1D] border border-[#F2B138] text-[#F2B138]'
                        : 'bg-transparent border border-transparent text-[#9BA5B4] hover:bg-[#1D222B] hover:text-[#F4F1EA]'
                    }`}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
            <span className="hidden @xl:inline text-[10px] font-mono text-[#7C8798] truncate max-w-[180px]">
              {project.name}
            </span>
          </div>

          {/* Scrollable tab body */}
          <div className="flex-1 overflow-y-auto px-2.5 py-2 text-xs">
            {/* PROJECTS TAB */}
            {bbs.activeTab === 'projects' && (
              <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-2.5">
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={actions.onCreateDemoScene}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-[#2A3328] hover:bg-[#354133] border border-[#5B9A47] text-[11px] font-bold text-[#9AF082] cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>1-Tap Demo Scene</span>
                    </button>
                    <button
                      type="button"
                      onClick={actions.onTakeSnapshot}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#1D222B] hover:bg-[#28303D] border border-[#3A4250] text-[11px] font-semibold text-[#F4F1EA] cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5 text-[#F2B138]" />
                      <span>PNG</span>
                    </button>
                    {actions.onSaveFilm && (
                      <button
                        type="button"
                        onClick={actions.onSaveFilm}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#17303A] hover:bg-[#1E404D] border border-[#56D8FF]/80 text-[11px] font-bold text-[#8EE6FF] cursor-pointer"
                        title="Save complete world + inventory + positions + film as .bm2"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Save Film (.bm2)</span>
                      </button>
                    )}
                  </div>

                  {/* Render Export Card (MP4 / WebM · HD 60 FPS) */}
                  <div className="p-2 rounded bg-[#1A1E25] border border-[#343A46] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#F2B138]">
                        <Film className="w-3.5 h-3.5" />
                        <span>Render Video (HD 60 FPS)</span>
                      </span>
                      {bbs.recordingVideo && (
                        <span className="text-[10px] font-mono font-bold text-[#FFD5D5]">
                          {Math.round((bbs.renderProgress ?? 0) * 100)}%
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                      <div className="flex rounded overflow-hidden border border-[#343A46]">
                        {(['mp4', 'webm'] as const).map((fmt) => (
                          <button
                            key={fmt}
                            type="button"
                            onClick={() => setRenderFormat(fmt)}
                            className={`flex-1 py-1 font-mono font-bold uppercase cursor-pointer ${
                              renderFormat === fmt
                                ? 'bg-[#362E1D] text-[#F2B138]'
                                : 'bg-[#0E1116] text-[#9BA5B4]'
                            }`}
                          >
                            {fmt}
                          </button>
                        ))}
                      </div>
                      <div className="flex rounded overflow-hidden border border-[#343A46]">
                        {(['720p', '1080p'] as const).map((r) => (
                          <button
                            key={r}
                            type="button"
                            onClick={() => setRenderRes(r)}
                            className={`flex-1 py-1 font-mono font-bold cursor-pointer ${
                              renderRes === r
                                ? 'bg-[#17303A] text-[#8EE6FF]'
                                : 'bg-[#0E1116] text-[#9BA5B4]'
                            }`}
                          >
                            {r}
                          </button>
                        ))}
                      </div>
                      <div className="flex rounded overflow-hidden border border-[#343A46]">
                        {([30, 60] as const).map((f) => (
                          <button
                            key={f}
                            type="button"
                            onClick={() => setRenderFps(f)}
                            className={`flex-1 py-1 font-mono font-bold cursor-pointer ${
                              renderFps === f
                                ? 'bg-[#243622] text-[#9AF082]'
                                : 'bg-[#0E1116] text-[#9BA5B4]'
                            }`}
                          >
                            {f} fps
                          </button>
                        ))}
                      </div>
                    </div>
                    {bbs.recordingVideo ? (
                      <div className="space-y-1.5">
                        <div className="h-1.5 w-full rounded-full bg-[#2C1619] overflow-hidden">
                          <div
                            className="h-full bg-[#F2B138] transition-all duration-100"
                            style={{
                              width: `${Math.min(100, Math.round((bbs.renderProgress ?? 0) * 100))}%`,
                            }}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={actions.onToggleVideoRecording}
                          className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 rounded bg-[#E45252] text-[#140B0C] text-[11px] font-bold cursor-pointer"
                        >
                          <Square className="w-3 h-3 fill-current" />
                          <span>Stop &amp; Save {bbs.renderFormatLabel || 'Video'}</span>
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => triggerRender(true)}
                          className="inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded bg-[#F2B138] hover:bg-[#F7C35C] text-[#121418] text-[11px] font-bold cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Render Clip (0→End)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => triggerRender(false)}
                          className="inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded bg-[#1D222B] hover:bg-[#28303D] border border-[#3A4250] text-[#F4F1EA] text-[11px] font-semibold cursor-pointer"
                        >
                          <Circle className="w-3 h-3 text-[#E45252] fill-current" />
                          <span>Live Record</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Active project rename & controls */}
                  <div className="p-2 rounded bg-[#1A1E25] border border-[#2C3340] space-y-2">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={renameDraft}
                        onChange={(e) => setRenameDraft(e.target.value)}
                        onBlur={() => actions.onRenameProject(renameDraft)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') actions.onRenameProject(renameDraft);
                        }}
                        className="flex-1 min-w-0 px-2 py-1 rounded bg-[#111419] border border-[#343A46] text-[11px] text-[#F4F1EA]"
                        placeholder="Project name"
                      />
                      <button
                        type="button"
                        onClick={actions.onDuplicateProject}
                        className="p-1.5 rounded bg-[#232934] hover:bg-[#2E3645] border border-[#3A4250] text-[#E4E8EE] cursor-pointer"
                        title="Duplicate Project"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={actions.onExportProjectJson}
                        className="p-1.5 rounded bg-[#232934] hover:bg-[#2E3645] border border-[#3A4250] text-[#F2B138] cursor-pointer"
                        title="Export .bbs.json"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => importInputRef.current?.click()}
                        className="p-1.5 rounded bg-[#232934] hover:bg-[#2E3645] border border-[#3A4250] text-[#8DE276] cursor-pointer"
                        title="Import .bbs.json"
                      >
                        <Upload className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <label className="flex items-center gap-1.5 text-[10px] text-[#B8C0CC]">
                          <span className="shrink-0">Length (s)</span>
                          <input
                            type="number"
                            min={1}
                            step={1}
                            value={project.duration}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              if (Number.isFinite(val) && val >= 1) {
                                actions.onUpdateProjectSettings({ duration: val });
                              }
                            }}
                            className="w-20 px-1.5 py-0.5 rounded bg-[#0E1117] border border-[#343B48] text-[11px] font-mono text-[#F4F1EA] focus:outline-none focus:border-[#F2B138]"
                            title="Enter any timeline length in seconds (unlimited)"
                          />
                        </label>
                        {[12, 60, 300, 1800].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => actions.onUpdateProjectSettings({ duration: preset })}
                            className={`px-1.5 py-0.5 rounded text-[9px] font-mono border cursor-pointer ${
                              project.duration === preset
                                ? 'bg-[#362E1D] border-[#F2B138] text-[#F2B138]'
                                : 'bg-[#171B24] border-[#303746] text-[#A8B2C2] hover:bg-[#222836]'
                            }`}
                          >
                            {preset >= 60 ? `${preset / 60}m` : `${preset}s`}
                          </button>
                        ))}
                        <label className="ml-auto inline-flex items-center gap-1.5 text-[10px] text-[#B8C0CC] cursor-pointer shrink-0">
                          <input
                            type="checkbox"
                            checked={project.loop}
                            onChange={(e) =>
                              actions.onUpdateProjectSettings({ loop: e.target.checked })
                            }
                            className="accent-[#F2B138]"
                          />
                          <span>Loop</span>
                        </label>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={Math.max(120, Math.ceil(project.duration * 1.25))}
                        step={1}
                        value={project.duration}
                        onChange={(e) =>
                          actions.onUpdateProjectSettings({ duration: Number(e.target.value) })
                        }
                        className="w-full accent-[#F2B138]"
                      />
                    </div>
                  </div>
                </div>

                {/* Project creator & saved list */}
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={newProjectName}
                      onChange={(e) => setNewProjectName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          actions.onCreateProject(newProjectName);
                          setNewProjectName('');
                        }
                      }}
                      placeholder="New BBS project name..."
                      className="flex-1 min-w-0 px-2 py-1 rounded bg-[#1A1E25] border border-[#343A46] text-[11px] text-[#F4F1EA]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        actions.onCreateProject(newProjectName);
                        setNewProjectName('');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#F2B138] hover:bg-[#F7C35C] text-[#121418] text-[11px] font-bold cursor-pointer shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>New</span>
                    </button>
                  </div>

                  <div className="space-y-1 max-h-28 overflow-y-auto pr-0.5">
                    {bbs.projects.map((p) => {
                      const isCurrent = p.id === project.id;
                      return (
                        <div
                          key={p.id}
                          className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded border ${
                            isCurrent
                              ? 'bg-[#2C2518] border-[#F2B138]/80'
                              : 'bg-[#1A1E25] border-[#2C3340] hover:bg-[#222731]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => actions.onSelectProject(p.id)}
                            className="flex-1 min-w-0 text-left cursor-pointer"
                          >
                            <div className="text-[11px] font-semibold text-[#F4F1EA] truncate">
                              {p.name}
                            </div>
                            <div className="text-[9px] font-mono text-[#8B95A5]">
                              {p.actorCount} actors · {p.replayCount} takes · {p.keyframeCount} KF · {p.duration}s
                            </div>
                          </button>
                          {bbs.projects.length > 0 && (
                            <button
                              type="button"
                              onClick={() => actions.onDeleteProject(p.id)}
                              className="p-1 rounded hover:bg-[#3A1619] text-[#9BA5B4] hover:text-[#FF8585] cursor-pointer"
                              title="Delete Project"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* ACTORS TAB */}
            {bbs.activeTab === 'actors' && (
              <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-2.5">
                <div className="space-y-2">
                  {/* Spawn strip */}
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="text-[10px] font-semibold text-[#8B95A5] mr-1">Spawn:</span>
                    {BBS_SKIN_PRESETS.filter((s) => s.id !== 'custom').map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => actions.onSpawnActor(s.id, s.label)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#1D222B] hover:bg-[#28303D] border border-[#3A4250] text-[10px] font-semibold text-[#F4F1EA] cursor-pointer"
                      >
                        <UserPlus className="w-3 h-3" style={{ color: s.swatch }} />
                        <span>{s.label}</span>
                      </button>
                    ))}
                  </div>

                  {/* Actor list */}
                  <div className="space-y-1 max-h-28 overflow-y-auto pr-0.5">
                    {project.actors.length === 0 ? (
                      <div className="px-2 py-3 rounded bg-[#1A1E25] border border-[#2C3340] text-[11px] text-[#8B95A5] text-center">
                        Spawn Steve above or tap REC to record a take.
                      </div>
                    ) : (
                      project.actors.map((a) => {
                        const sel = a.id === bbs.selectedActorId;
                        const isRenaming = renamingActorId === a.id;
                        return (
                          <div
                            key={a.id}
                            className={`flex items-center justify-between gap-1 px-2 py-1 rounded border ${
                              sel
                                ? 'bg-[#2C2518] border-[#F2B138]/80'
                                : 'bg-[#1A1E25] border-[#2C3340]'
                            }`}
                          >
                            {isRenaming ? (
                              <div className="flex-1 min-w-0 flex items-center gap-1">
                                <input
                                  type="text"
                                  autoFocus
                                  value={actorRenameDraft}
                                  maxLength={28}
                                  onChange={(e) => setActorRenameDraft(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') commitActorRename(a.id);
                                    if (e.key === 'Escape') setRenamingActorId(null);
                                  }}
                                  className="flex-1 min-w-0 px-1.5 py-0.5 rounded bg-[#101318] border border-[#F2B138] text-[11px] text-[#F4F1EA]"
                                />
                                <button
                                  type="button"
                                  onClick={() => commitActorRename(a.id)}
                                  className="p-1 rounded bg-[#2A3B26] border border-[#5B9A47] text-[#8DE276] cursor-pointer"
                                  title="Save Name"
                                >
                                  <Check className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setRenamingActorId(null)}
                                  className="p-1 rounded bg-[#272D38] text-[#9BA5B4] cursor-pointer"
                                  title="Cancel"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => actions.onSelectActor(a.id)}
                                  className="flex-1 min-w-0 text-left cursor-pointer"
                                >
                                  <div className="text-[11px] font-semibold text-[#F4F1EA] truncate">
                                    {a.name}
                                  </div>
                                  <div className="text-[9px] font-mono text-[#8B95A5]">
                                    {a.skin} · {a.scale.toFixed(1)}x{a.replayId ? ' · replay' : ''}
                                  </div>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    actions.onSelectActor(a.id);
                                    setActorRenameDraft(a.name);
                                    setRenamingActorId(a.id);
                                  }}
                                  className="p-1 rounded hover:bg-[#2A313E] text-[#F2B138] cursor-pointer"
                                  title="Rename Actor"
                                >
                                  <Pencil className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => actions.onUpdateActor(a.id, { visible: !a.visible })}
                                  className="p-1 rounded hover:bg-[#2A313E] text-[#9BA5B4] cursor-pointer"
                                  title="Toggle Visibility"
                                >
                                  {a.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => actions.onTeleportToActor(a.id)}
                                  className="p-1 rounded hover:bg-[#2A313E] text-[#F2B138] cursor-pointer"
                                  title="Go to Actor"
                                >
                                  <LocateFixed className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => actions.onDuplicateActor(a.id)}
                                  className="p-1 rounded hover:bg-[#2A313E] text-[#9BA5B4] cursor-pointer"
                                  title="Duplicate"
                                >
                                  <Copy className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => actions.onDeleteActor(a.id)}
                                  className="p-1 rounded hover:bg-[#3A1619] text-[#9BA5B4] hover:text-[#FF8585] cursor-pointer"
                                  title="Delete"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Actor Inspector + Replays */}
                <div className="space-y-2">
                  {selectedActor ? (
                    <div className="p-2 rounded bg-[#1A1E25] border border-[#2C3340] space-y-1.5">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={selectedActor.name}
                          onChange={(e) =>
                            actions.onUpdateActor(selectedActor.id, { name: e.target.value })
                          }
                          className="flex-1 min-w-0 px-2 py-1 rounded bg-[#111419] border border-[#343A46] text-[11px] text-[#F4F1EA]"
                        />
                        <button
                          type="button"
                          onClick={() => requestStartReplayRecording(selectedActor.id)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#3A1619] border border-[#E45252] text-[10px] font-bold text-[#FFD5D5] cursor-pointer shrink-0"
                        >
                          <Circle className="w-2.5 h-2.5 fill-[#E45252] text-[#E45252]" />
                          <span>Rec Take</span>
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-1">
                        {BBS_SKIN_PRESETS.map((s) =>
                          s.id === 'custom' ? (
                            <div
                              key={s.id}
                              className={`relative overflow-hidden inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-semibold cursor-pointer ${
                                selectedActor.skin === 'custom'
                                  ? 'bg-[#362E1D] border-[#F2B138] text-[#F2B138]'
                                  : 'bg-[#121418] hover:bg-[#1E222A] border-[#343A46] text-[#B8C0CC]'
                              }`}
                            >
                              {selectedActor.customSkinDataUrl ? (
                                <img
                                  src={selectedActor.customSkinDataUrl}
                                  alt="Skin"
                                  className="w-3.5 h-3.5 rounded-[2px] border border-[#5A6270] object-cover"
                                  style={{ imageRendering: 'pixelated' }}
                                />
                              ) : (
                                <Upload className="w-2.5 h-2.5" />
                              )}
                              <span>{selectedActor.skin === 'custom' && selectedActor.customSkinDataUrl ? 'Change Skin' : 'Upload Skin'}</span>
                              <input
                                type="file"
                                accept="image/*"
                                aria-label="Upload custom skin image"
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                onChange={(e) =>
                                  handleSkinUpload(e, selectedActor.id, selectedActor.name)
                                }
                              />
                            </div>
                          ) : (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() =>
                                actions.onUpdateActor(selectedActor.id, { skin: s.id })
                              }
                              className={`px-2 py-0.5 rounded border text-[10px] font-semibold cursor-pointer ${
                                selectedActor.skin === s.id
                                  ? 'bg-[#362E1D] border-[#F2B138] text-[#F2B138]'
                                  : 'bg-[#121418] border-[#343A46] text-[#B8C0CC]'
                              }`}
                            >
                              {s.label}
                            </button>
                          )
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-[10px] text-[#B8C0CC]">
                        <label className="flex-1 min-w-[110px] flex items-center gap-1.5">
                          <span className="shrink-0">Scale {selectedActor.scale.toFixed(1)}x</span>
                          <input
                            type="range"
                            min={0.1}
                            max={Math.max(8, Math.ceil(selectedActor.scale + 2))}
                            step={0.1}
                            value={selectedActor.scale}
                            onChange={(e) =>
                              actions.onUpdateActor(selectedActor.id, {
                                scale: Math.max(0.05, Number(e.target.value)),
                              })
                            }
                            className="w-full accent-[#F2B138]"
                          />
                        </label>
                        <label className="inline-flex items-center gap-1 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={selectedActor.wearArmor}
                            onChange={(e) =>
                              actions.onUpdateActor(selectedActor.id, {
                                wearArmor: e.target.checked,
                              })
                            }
                            className="accent-[#F2B138]"
                          />
                          <span>Armor</span>
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            actions.onUpdateActor(selectedActor.id, {
                              damageable: !selectedActor.damageable,
                            })
                          }
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-bold cursor-pointer ${
                            selectedActor.damageable
                              ? 'bg-[#3A1619] border-[#E45252] text-[#FFD5D5]'
                              : 'bg-[#1D222B] border-[#3A4250] text-[#B8C0CC] hover:bg-[#28303D]'
                          }`}
                          title="Allow player to hit & defeat this actor in Play Mode"
                        >
                          <Swords className="w-3 h-3" />
                          <span>{selectedActor.damageable ? 'Hit ON' : 'Hit OFF'}</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5">
                        <select
                          value={selectedActor.heldItemId ?? ''}
                          onChange={(e) =>
                            actions.onUpdateActor(selectedActor.id, {
                              heldItemId: (e.target.value || null) as ItemId | null,
                            })
                          }
                          className="px-1.5 py-1 rounded bg-[#111419] border border-[#343A46] text-[10px] text-[#F4F1EA]"
                        >
                          {BBS_HELD_ITEMS.map((item) => (
                            <option key={item.label} value={item.id ?? ''}>
                              Item: {item.label}
                            </option>
                          ))}
                        </select>

                        <select
                          value={selectedActor.replayId ?? ''}
                          onChange={(e) =>
                            actions.onUpdateActor(selectedActor.id, {
                              replayId: e.target.value || null,
                            })
                          }
                          className="px-1.5 py-1 rounded bg-[#111419] border border-[#343A46] text-[10px] text-[#F4F1EA]"
                        >
                          <option value="">Replay: None</option>
                          {project.replays.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.name} ({r.duration.toFixed(1)}s{r.blockEvents?.length ? ` · ${r.blockEvents.length} blk` : ''})
                            </option>
                          ))}
                        </select>
                      </div>

                      {selectedActor.replayId && (
                        <div className="flex items-center gap-2 text-[10px] text-[#B8C0CC]">
                          <label className="flex-1 flex items-center gap-1.5">
                            <span className="shrink-0">Delay {selectedActor.replayOffset.toFixed(1)}s</span>
                            <input
                              type="range"
                              min={0}
                              max={project.duration}
                              step={0.1}
                              value={selectedActor.replayOffset}
                              onChange={(e) =>
                                actions.onUpdateActor(selectedActor.id, {
                                  replayOffset: Number(e.target.value),
                                })
                              }
                              className="w-full accent-[#F2B138]"
                            />
                          </label>
                          <label className="inline-flex items-center gap-1 cursor-pointer shrink-0">
                            <input
                              type="checkbox"
                              checked={selectedActor.replayLoop}
                              onChange={(e) =>
                                actions.onUpdateActor(selectedActor.id, {
                                  replayLoop: e.target.checked,
                                })
                              }
                              className="accent-[#F2B138]"
                            />
                            <span>Loop</span>
                          </label>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="p-2.5 rounded bg-[#1A1E25] border border-[#2C3340] text-[11px] text-[#8B95A5]">
                      Select an actor to customize skin, item, armor, or replay take.
                    </div>
                  )}

                  {project.replays.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {project.replays.map((r) => (
                        <span
                          key={r.id}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#1D222B] border border-[#343A46] text-[10px] text-[#D7DDE6]"
                        >
                          <span className="font-mono">
                            {r.name} ({r.duration.toFixed(1)}s{r.blockEvents?.length ? ` · ${r.blockEvents.length} blk` : ''})
                          </span>
                          <button
                            type="button"
                            onClick={() => actions.onDeleteReplay(r.id)}
                            className="text-[#9BA5B4] hover:text-[#FF8585] cursor-pointer"
                            title="Delete Replay"
                          >
                            <X className="w-2.5 h-2.5" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* PROPS TAB — 3D Cubes (Block/Gallery textures) & Flat Sheet Planes (Gallery/Color textures) + Keyframes */}
            {bbs.activeTab === 'props' && (
              <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-2.5">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => actions.onSpawnProp('cube')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#2A3328] hover:bg-[#354133] border border-[#5B9A47] text-[11px] font-bold text-[#9AF082] cursor-pointer"
                    >
                      <Box className="w-3.5 h-3.5" />
                      <span>+ Cube</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => actions.onSpawnProp('plane')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#17303A] hover:bg-[#1E404D] border border-[#56D8FF]/80 text-[11px] font-bold text-[#8EE6FF] cursor-pointer"
                      title="Flat paper-sheet quad (not an airplane) — great for posters, cutouts, and images"
                    >
                      <FileImage className="w-3.5 h-3.5" />
                      <span>+ Flat Plane</span>
                    </button>
                    <span className="text-[10px] text-[#8B95A5]">
                      Paper-flat sheet or textured 3D cube
                    </span>
                  </div>

                  {projectProps.length === 0 ? (
                    <div className="p-3 rounded bg-[#1A1E25] border border-[#2C3340] text-[11px] text-[#8B95A5]">
                      Spawn a Cube (apply Minecraft block or gallery textures) or a Flat Plane (paper sheet with any image from your gallery).
                    </div>
                  ) : (
                    <div className="space-y-1 max-h-36 overflow-y-auto pr-0.5">
                      {projectProps.map((prop) => {
                        const active = prop.id === bbs.selectedPropId;
                        const isRenaming = renamingPropId === prop.id;
                        return (
                          <div
                            key={prop.id}
                            className={`flex items-center gap-1.5 px-2 py-1.5 rounded border ${
                              active
                                ? 'bg-[#172830] border-[#56D8FF]'
                                : 'bg-[#1A1E25] border-[#2C3340]'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => actions.onSelectProp(prop.id)}
                              className="flex-1 flex items-center gap-1.5 text-left min-w-0 cursor-pointer"
                            >
                              {prop.kind === 'cube' ? (
                                <Box className="w-3 h-3 text-[#F2B138] shrink-0" />
                              ) : (
                                <FileImage className="w-3 h-3 text-[#56D8FF] shrink-0" />
                              )}
                              {isRenaming ? (
                                <input
                                  type="text"
                                  value={propRenameDraft}
                                  autoFocus
                                  onClick={(e) => e.stopPropagation()}
                                  onChange={(e) => setPropRenameDraft(e.target.value)}
                                  onBlur={() => commitPropRename(prop.id)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') commitPropRename(prop.id);
                                    if (e.key === 'Escape') setRenamingPropId(null);
                                  }}
                                  className="w-full px-1 py-0.5 rounded bg-[#0E1116] border border-[#56D8FF] text-[11px] text-[#F4F1EA] focus:outline-none"
                                />
                              ) : (
                                <span className="truncate text-[11px] font-semibold text-[#F4F1EA]">
                                  {prop.name}
                                </span>
                              )}
                              <span className="text-[9px] font-mono text-[#7C8798] shrink-0">
                                {prop.keyframes.length}kf
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRenamingPropId(prop.id);
                                setPropRenameDraft(prop.name);
                              }}
                              className="p-1 rounded hover:bg-[#272D38] text-[#B8C0CC] cursor-pointer"
                              title="Rename Prop"
                            >
                              <Pencil className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                actions.onUpdateProp(prop.id, { visible: !prop.visible })
                              }
                              className="p-1 rounded hover:bg-[#272D38] text-[#B8C0CC] cursor-pointer"
                              title={prop.visible ? 'Hide' : 'Show'}
                            >
                              {prop.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => actions.onDuplicateProp(prop.id)}
                              className="p-1 rounded hover:bg-[#272D38] text-[#B8C0CC] cursor-pointer"
                              title="Duplicate"
                            >
                              <Copy className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => actions.onDeleteProp(prop.id)}
                              className="p-1 rounded hover:bg-[#3A1619] text-[#FF8585] cursor-pointer"
                              title="Delete"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Transform mode + Keyframes bar */}
                  {selectedProp && (
                    <div className="p-2 rounded bg-[#1A1E25] border border-[#2C3340] space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1">
                          {([
                            { id: 'translate' as BbsGizmoMode, label: 'Move', icon: <Move className="w-3 h-3" /> },
                            { id: 'rotate' as BbsGizmoMode, label: 'Rotate', icon: <RotateCw className="w-3 h-3" /> },
                            { id: 'scale' as BbsGizmoMode, label: 'Scale', icon: <Maximize2 className="w-3 h-3" /> },
                          ]).map((t) => (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => actions.onSetGizmoMode(t.id)}
                              className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-[10px] font-semibold cursor-pointer ${
                                bbs.gizmoMode === t.id
                                  ? 'bg-[#17303A] border-[#56D8FF] text-[#8EE6FF]'
                                  : 'bg-[#121418] border-[#343A46] text-[#B8C0CC]'
                              }`}
                            >
                              {t.icon}
                              <span>{t.label}</span>
                            </button>
                          ))}
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={actions.onAddPropKeyframe}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#2A3328] border border-[#5B9A47] text-[10px] font-bold text-[#9AF082] cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Set KF ({selectedProp.keyframes.length})</span>
                          </button>
                          {selectedProp.keyframes.length > 0 && (
                            <button
                              type="button"
                              onClick={() => requestClearKeyframes('prop')}
                              className="p-1 rounded bg-[#121418] border border-[#343A46] text-[#FF8585] cursor-pointer"
                              title="Clear Keyframes"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Numeric Position / Rotation / Scale inputs (zero limits!) */}
                      {bbs.gizmoMode === 'translate' && (
                        <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                          {(['x', 'y', 'z'] as const).map((axis) => (
                            <label key={axis} className="flex flex-col gap-0.5 text-[#9BA5B4]">
                              <span className="uppercase font-mono">{axis} Pos</span>
                              <input
                                type="number"
                                step={0.1}
                                value={Number(selectedProp[axis].toFixed(2))}
                                onChange={(e) => {
                                  const v = parseFloat(e.target.value);
                                  if (Number.isFinite(v)) actions.onUpdateProp(selectedProp.id, { [axis]: v });
                                }}
                                className="px-1.5 py-1 rounded bg-[#0E1116] border border-[#343A46] text-[#F4F1EA] font-mono text-[10px]"
                              />
                            </label>
                          ))}
                        </div>
                      )}
                      {bbs.gizmoMode === 'rotate' && (
                        <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                          {(['rx', 'ry', 'rz'] as const).map((axis) => {
                            const deg = Math.round((selectedProp[axis] * 180) / Math.PI);
                            return (
                              <label key={axis} className="flex flex-col gap-0.5 text-[#9BA5B4]">
                                <span className="uppercase font-mono">{axis[1]} Deg</span>
                                <input
                                  type="number"
                                  step={5}
                                  value={deg}
                                  onChange={(e) => {
                                    const d = parseFloat(e.target.value);
                                    if (Number.isFinite(d)) {
                                      actions.onUpdateProp(selectedProp.id, {
                                        [axis]: (d * Math.PI) / 180,
                                      });
                                    }
                                  }}
                                  className="px-1.5 py-1 rounded bg-[#0E1116] border border-[#343A46] text-[#F4F1EA] font-mono text-[10px]"
                                />
                              </label>
                            );
                          })}
                        </div>
                      )}
                      {bbs.gizmoMode === 'scale' && (
                        <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                          {(['sx', 'sy', 'sz'] as const).map((axis) => (
                            <label key={axis} className="flex flex-col gap-0.5 text-[#9BA5B4]">
                              <span className="uppercase font-mono">{axis[1]} Scale</span>
                              <input
                                type="number"
                                step={0.1}
                                min={0.05}
                                value={Number(selectedProp[axis].toFixed(2))}
                                onChange={(e) => {
                                  const v = parseFloat(e.target.value);
                                  if (Number.isFinite(v) && v >= 0.05) {
                                    actions.onUpdateProp(selectedProp.id, { [axis]: v });
                                  }
                                }}
                                className="px-1.5 py-1 rounded bg-[#0E1116] border border-[#343A46] text-[#F4F1EA] font-mono text-[10px]"
                              />
                            </label>
                          ))}
                        </div>
                      )}

                      {/* Visual Interactive Prop Keyframe Timeline */}
                      <div className="p-2 rounded bg-[#121418] border border-[#2C3340] space-y-1.5">
                        <div className="flex items-center justify-between text-[10px] font-mono text-[#8B95A5]">
                          <span>0.0s</span>
                          <span className="text-[#56D8FF] font-bold">
                            {formatTimecode(bbs.playhead)} / {project.duration.toFixed(1)}s
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                jumpTimelineKf(
                                  selectedProp.keyframes.map((k) => k.time),
                                  -1
                                )
                              }
                              disabled={selectedProp.keyframes.length === 0}
                              className="p-0.5 rounded bg-[#1D222B] border border-[#343A46] text-[#C7CED8] disabled:opacity-35 cursor-pointer"
                              title="Previous Keyframe"
                            >
                              <ChevronLeft className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                jumpTimelineKf(
                                  selectedProp.keyframes.map((k) => k.time),
                                  1
                                )
                              }
                              disabled={selectedProp.keyframes.length === 0}
                              className="p-0.5 rounded bg-[#1D222B] border border-[#343A46] text-[#C7CED8] disabled:opacity-35 cursor-pointer"
                              title="Next Keyframe"
                            >
                              <ChevronRight className="w-3 h-3" />
                            </button>
                          </div>
                        </div>

                        <ZoomableKfTrack
                          duration={project.duration}
                          playhead={bbs.playhead}
                          accentHex="#56D8FF"
                          onSeek={(t) => actions.onSetPlayhead(t)}
                          markers={selectedProp.keyframes.map((kf, idx) => ({
                            id: kf.id,
                            time: kf.time,
                            title: `KF #${idx + 1} · ${kf.time.toFixed(2)}s`,
                            active: Math.abs(kf.time - bbs.playhead) < 0.08,
                            onClick: () => actions.onSetPlayhead(kf.time),
                          }))}
                        />

                        {selectedProp.keyframes.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-0.5 max-h-14 overflow-y-auto">
                            {selectedProp.keyframes.map((kf, idx) => (
                              <span
                                key={kf.id}
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#1A1E25] border border-[#343A46] text-[9px] font-mono text-[#D7DDE6]"
                              >
                                <button
                                  type="button"
                                  onClick={() => actions.onSetPlayhead(kf.time)}
                                  className="cursor-pointer hover:text-[#56D8FF]"
                                >
                                  #{idx + 1} · {formatTimecode(kf.time)}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => actions.onDeletePropKeyframe(kf.id)}
                                  className="text-[#9BA5B4] hover:text-[#FF8585] cursor-pointer"
                                  title="Delete Keyframe"
                                >
                                  <X className="w-2.5 h-2.5" />
                                </button>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Right Column: Prop Textures (Gallery Upload / Minecraft Block / Color) */}
                <div className="space-y-2">
                  {selectedProp ? (
                    <div className="p-2 rounded bg-[#1A1E25] border border-[#2C3340] space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-[#F4F1EA]">
                          Texture — {selectedProp.name}
                        </span>
                        <div className="flex items-center gap-1">
                          {(['custom', 'block', 'color'] as const).map((src) => (
                            <button
                              key={src}
                              type="button"
                              onClick={() =>
                                actions.onUpdateProp(selectedProp.id, { textureSource: src })
                              }
                              className={`px-1.5 py-0.5 rounded border text-[9px] font-semibold uppercase cursor-pointer ${
                                selectedProp.textureSource === src
                                  ? 'bg-[#362E1D] border-[#F2B138] text-[#F2B138]'
                                  : 'bg-[#121418] border-[#343A46] text-[#9BA5B4]'
                              }`}
                            >
                              {src === 'custom' ? 'Gallery' : src}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Gallery Image Upload (direct overlay input for Android WebView compatibility) */}
                      <div className="flex items-center gap-2">
                        <div className="relative overflow-hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-[#2A3328] hover:bg-[#354133] border border-[#5B9A47] text-[10px] font-bold text-[#9AF082] cursor-pointer">
                          <ImagePlus className="w-3.5 h-3.5" />
                          <span>Upload From Gallery</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) =>
                              handlePropTextureUpload(e, selectedProp.id, selectedProp.name)
                            }
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                          />
                        </div>
                        {selectedProp.customTextureDataUrl && (
                          <img
                            src={selectedProp.customTextureDataUrl}
                            alt="Prop texture"
                            className="w-8 h-8 rounded border border-[#5B9A47] object-cover bg-[#0E1116]"
                          />
                        )}
                      </div>

                      {/* Minecraft Block Textures grid */}
                      <div className="space-y-1">
                        <span className="text-[10px] font-semibold text-[#9BA5B4]">
                          Block Textures
                        </span>
                        <div className="flex flex-wrap gap-1 max-h-28 overflow-y-auto pr-0.5">
                          {BBS_PROP_BLOCK_PRESETS.map((blk) => {
                            const active =
                              selectedProp.textureSource === 'block' &&
                              selectedProp.blockId === blk.id;
                            return (
                              <button
                                key={blk.id}
                                type="button"
                                onClick={() =>
                                  actions.onUpdateProp(selectedProp.id, {
                                    textureSource: 'block',
                                    blockId: blk.id,
                                  })
                                }
                                className={`px-2 py-0.5 rounded border text-[10px] font-medium cursor-pointer ${
                                  active
                                    ? 'bg-[#362E1D] border-[#F2B138] text-[#F2B138]'
                                    : 'bg-[#121418] border-[#343A46] text-[#B8C0CC] hover:bg-[#232934]'
                                }`}
                              >
                                {blk.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Solid color picker */}
                      <div className="flex items-center gap-2 text-[10px] text-[#9BA5B4]">
                        <span>Solid Color:</span>
                        <input
                          type="color"
                          value={selectedProp.color || '#ffffff'}
                          onChange={(e) =>
                            actions.onUpdateProp(selectedProp.id, {
                              textureSource: 'color',
                              color: e.target.value,
                            })
                          }
                          className="w-7 h-5 rounded border border-[#343A46] bg-transparent cursor-pointer"
                        />
                        <span className="font-mono text-[#D7DDE6]">
                          {selectedProp.color}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="p-2.5 rounded bg-[#1A1E25] border border-[#2C3340] text-[11px] text-[#8B95A5]">
                      Select or spawn a Cube or Flat Plane to apply gallery images, block textures, or animate keyframes.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* MODEL & POSE TAB */}
            {bbs.activeTab === 'model' && (
              <div className="space-y-2">
                {!selectedActor ? (
                  <div className="p-3 rounded bg-[#1A1E25] border border-[#2C3340] text-[11px] text-[#8B95A5] flex items-center justify-between gap-2">
                    <span>No actor selected. Spawn a Classic Steve to pose bones and emotes.</span>
                    <button
                      type="button"
                      onClick={() => actions.onSpawnActor('steve', 'Steve')}
                      className="px-2.5 py-1 rounded bg-[#F2B138] text-[#121418] font-bold text-[11px] cursor-pointer shrink-0"
                    >
                      Spawn Steve
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex flex-wrap items-center gap-1">
                        {(Object.keys(BBS_POSE_PRESETS) as BbsEmotePreset[]).map((emoteKey) => {
                          const p = BBS_POSE_PRESETS[emoteKey];
                          const active = selectedActor.emote === emoteKey;
                          return (
                            <button
                              key={emoteKey}
                              type="button"
                              onClick={() => actions.onApplyEmote(emoteKey)}
                              className={`px-2 py-1 rounded border text-[10px] font-semibold cursor-pointer ${
                                active
                                  ? 'bg-[#362E1D] border-[#F2B138] text-[#F2B138]'
                                  : 'bg-[#1D222B] hover:bg-[#28303D] border-[#3A4250] text-[#E4E8EE]'
                              }`}
                            >
                              {p.label}
                            </button>
                          );
                        })}
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={actions.onAddPoseKeyframe}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#2A3328] border border-[#5B9A47] text-[10px] font-bold text-[#9AF082] cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Pose KF ({selectedActor.poseKeyframes.length})</span>
                        </button>
                        {selectedActor.poseKeyframes.length > 0 && (
                          <button
                            type="button"
                            onClick={() => requestClearKeyframes('pose')}
                            className="p-1 rounded bg-[#1D222B] border border-[#3A4250] text-[#9BA5B4] hover:text-[#FF8585] cursor-pointer"
                            title="Clear Pose Keyframes"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 @2xl:grid-cols-4 gap-1.5">
                      {BONE_SLIDERS.map((s) => {
                        const raw = selectedActor.customPose[s.key];
                        const numVal = typeof raw === 'number' ? raw : 0;
                        return (
                          <label
                            key={s.key}
                            className="flex flex-col gap-0.5 px-2 py-1 rounded bg-[#1A1E25] border border-[#2C3340]"
                          >
                            <div className="flex items-center justify-between text-[9px] font-mono text-[#B8C0CC]">
                              <span>{s.label}</span>
                              <span>{numVal.toFixed(2)}</span>
                            </div>
                            <input
                              type="range"
                              min={s.min}
                              max={s.max}
                              step={s.step}
                              value={numVal}
                              onChange={(e) => actions.onUpdateBone(s.key, Number(e.target.value))}
                              className="w-full accent-[#F2B138]"
                            />
                          </label>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* ANIMATE TAB — Click any body part in 3D to attach Rotate / Move / Scale gizmo + Keyframes */}
            {bbs.activeTab === 'animation' && (
              <div className="space-y-2">
                {!selectedActor ? (
                  <div className="p-3 rounded bg-[#1A1E25] border border-[#2C3340] text-[11px] text-[#9BA5B4] text-center">
                    Spawn or select an actor first, then click any body part to animate it.
                  </div>
                ) : (() => {
                  const bone = bbs.selectedBone;
                  const mode = bbs.gizmoMode;
                  const pose = selectedActor.customPose;
                  const posVec = pose.bonePos?.[bone] ?? [0, 0, 0];
                  const scaleVec = pose.boneScale?.[bone] ?? [1, 1, 1];
                  const radToDeg = (r: number) => Math.round((r * 180) / Math.PI);
                  const degToRad = (d: number) => (d * Math.PI) / 180;

                  const rotConfig: Array<{ axis: string; key: keyof BbsBonePose; val: number }> =
                    bone === 'head'
                      ? [
                          { axis: 'X Pitch', key: 'headPitch', val: pose.headPitch },
                          { axis: 'Y Yaw', key: 'headYaw', val: pose.headYaw },
                          { axis: 'Z Roll', key: 'headRoll', val: pose.headRoll },
                        ]
                      : bone === 'torso'
                        ? [
                            { axis: 'X Pitch', key: 'torsoPitch', val: pose.torsoPitch ?? 0 },
                            { axis: 'Y Yaw', key: 'torsoYaw', val: pose.torsoYaw ?? 0 },
                            { axis: 'Z Roll', key: 'torsoRoll', val: pose.torsoRoll ?? 0 },
                          ]
                        : bone === 'rightArm'
                          ? [
                              { axis: 'X Swing', key: 'rArmX', val: pose.rArmX },
                              { axis: 'Y Twist', key: 'rArmY', val: pose.rArmY },
                              { axis: 'Z Spread', key: 'rArmZ', val: pose.rArmZ },
                            ]
                          : bone === 'leftArm'
                            ? [
                                { axis: 'X Swing', key: 'lArmX', val: pose.lArmX },
                                { axis: 'Y Twist', key: 'lArmY', val: pose.lArmY },
                                { axis: 'Z Spread', key: 'lArmZ', val: pose.lArmZ },
                              ]
                            : bone === 'rightLeg'
                              ? [
                                  { axis: 'X Swing', key: 'rLegX', val: pose.rLegX },
                                  { axis: 'Z Spread', key: 'rLegZ', val: pose.rLegZ },
                                ]
                              : [
                                  { axis: 'X Swing', key: 'lLegX', val: pose.lLegX },
                                  { axis: 'Z Spread', key: 'lLegZ', val: pose.lLegZ },
                                ];

                  return (
                    <>
                      {/* Body Part selector + 3D Tool Mode bar */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1">
                          {BBS_BONE_LIST.map((b) => (
                            <button
                              key={b.id}
                              type="button"
                              onClick={() => actions.onSetSelectedBone(b.id)}
                              className={`px-2 py-1 rounded border text-[10px] font-semibold cursor-pointer ${
                                bone === b.id
                                  ? 'bg-[#362E1D] border-[#F2B138] text-[#F2B138]'
                                  : 'bg-[#1A1E25] border-[#2C3340] text-[#B8C0CC] hover:bg-[#232934]'
                              }`}
                            >
                              {b.label}
                            </button>
                          ))}
                        </div>

                        <div className="flex items-center gap-1">
                          {([
                            { id: 'rotate' as BbsGizmoMode, label: 'Rotate', icon: <RotateCw className="w-3 h-3" /> },
                            { id: 'translate' as BbsGizmoMode, label: 'Move', icon: <Move className="w-3 h-3" /> },
                            { id: 'scale' as BbsGizmoMode, label: 'Scale', icon: <Maximize2 className="w-3 h-3" /> },
                          ]).map((t) => (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => actions.onSetGizmoMode(t.id)}
                              className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-[10px] font-semibold cursor-pointer ${
                                mode === t.id
                                  ? 'bg-[#17303A] border-[#56D8FF] text-[#8EE6FF]'
                                  : 'bg-[#1D222B] border-[#3A4250] text-[#B8C0CC] hover:bg-[#28303D]'
                              }`}
                            >
                              {t.icon}
                              <span>{t.label}</span>
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() => actions.onResetBone(bone)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#272D38] hover:bg-[#343C4A] border border-[#454E5E] text-[10px] font-semibold text-[#F4F1EA] cursor-pointer"
                            title="Reset Selected Bone"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Reset</span>
                          </button>
                        </div>
                      </div>

                      {/* Aligned X / Y / Z sliders for active gizmo mode */}
                      <div className="grid grid-cols-1 @xl:grid-cols-3 gap-2">
                        {mode === 'rotate' &&
                          rotConfig.map((r) => {
                            const deg = radToDeg(r.val);
                            return (
                              <label
                                key={r.key}
                                className="flex flex-col gap-1 px-2.5 py-1.5 rounded bg-[#1A1E25] border border-[#2C3340] text-[10px] text-[#D7DDE6]"
                              >
                                <div className="flex items-center justify-between">
                                  <span className="font-semibold">{r.axis}</span>
                                  <span className="font-mono text-[#F2B138]">{deg}°</span>
                                </div>
                                <input
                                  type="range"
                                  min={-180}
                                  max={180}
                                  step={1}
                                  value={deg}
                                  onChange={(e) =>
                                    actions.onUpdateBone(r.key, degToRad(Number(e.target.value)))
                                  }
                                  className="w-full accent-[#F2B138] cursor-pointer"
                                />
                              </label>
                            );
                          })}

                        {mode === 'translate' &&
                          (['X', 'Y', 'Z'] as const).map((axis, idx) => {
                            const val = posVec[idx];
                            const sliderMin = Math.min(-25, Math.floor(val - 10));
                            const sliderMax = Math.max(60, Math.ceil(val + 10));
                            return (
                              <div
                                key={axis}
                                className="flex flex-col gap-1 px-2.5 py-1.5 rounded bg-[#1A1E25] border border-[#2C3340] text-[10px] text-[#D7DDE6]"
                              >
                                <div className="flex items-center justify-between gap-1.5">
                                  <span className="font-semibold">
                                    {axis} {bone === 'torso' ? 'Body' : 'Offset'}
                                  </span>
                                  <input
                                    type="number"
                                    step={0.1}
                                    value={Number(val.toFixed(2))}
                                    onChange={(e) => {
                                      const parsed = Number(e.target.value);
                                      if (!Number.isFinite(parsed)) return;
                                      const next: [number, number, number] = [posVec[0], posVec[1], posVec[2]];
                                      next[idx] = parsed;
                                      actions.onUpdateBoneVector('pos', bone, next);
                                    }}
                                    className="w-16 px-1.5 py-0.5 rounded bg-[#101318] border border-[#343A46] font-mono text-right text-[#56D8FF]"
                                  />
                                </div>
                                <input
                                  type="range"
                                  min={sliderMin}
                                  max={sliderMax}
                                  step={0.05}
                                  value={val}
                                  onChange={(e) => {
                                    const next: [number, number, number] = [posVec[0], posVec[1], posVec[2]];
                                    next[idx] = Number(e.target.value);
                                    actions.onUpdateBoneVector('pos', bone, next);
                                  }}
                                  className="w-full accent-[#56D8FF] cursor-pointer"
                                />
                              </div>
                            );
                          })}

                        {mode === 'scale' &&
                          (['X', 'Y', 'Z'] as const).map((axis, idx) => {
                            const val = scaleVec[idx];
                            const sliderMax = Math.max(8, Math.ceil(val + 2));
                            return (
                              <div
                                key={axis}
                                className="flex flex-col gap-1 px-2.5 py-1.5 rounded bg-[#1A1E25] border border-[#2C3340] text-[10px] text-[#D7DDE6]"
                              >
                                <div className="flex items-center justify-between gap-1.5">
                                  <span className="font-semibold">{axis} Scale</span>
                                  <input
                                    type="number"
                                    min={0.05}
                                    step={0.1}
                                    value={Number(val.toFixed(2))}
                                    onChange={(e) => {
                                      const parsed = Number(e.target.value);
                                      if (!Number.isFinite(parsed)) return;
                                      const next: [number, number, number] = [scaleVec[0], scaleVec[1], scaleVec[2]];
                                      next[idx] = Math.max(0.05, parsed);
                                      actions.onUpdateBoneVector('scale', bone, next);
                                    }}
                                    className="w-16 px-1.5 py-0.5 rounded bg-[#101318] border border-[#343A46] font-mono text-right text-[#8DE276]"
                                  />
                                </div>
                                <input
                                  type="range"
                                  min={0.1}
                                  max={sliderMax}
                                  step={0.05}
                                  value={val}
                                  onChange={(e) => {
                                    const next: [number, number, number] = [scaleVec[0], scaleVec[1], scaleVec[2]];
                                    next[idx] = Math.max(0.05, Number(e.target.value));
                                    actions.onUpdateBoneVector('scale', bone, next);
                                  }}
                                  className="w-full accent-[#8DE276] cursor-pointer"
                                />
                              </div>
                            );
                          })}
                      </div>

                      {/* Pose Keyframe Timeline */}
                      <div className="px-2.5 py-2 rounded bg-[#1A1E25] border border-[#2C3340] space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="text-[10px] font-semibold text-[#B8C0CC]">
                            Pose Timeline · {selectedActor.name} ({selectedActor.poseKeyframes.length} KF)
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={actions.onAddPoseKeyframe}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#F2B138] hover:bg-[#F7C35C] text-[#121418] text-[10px] font-bold cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                              <span>Set Keyframe</span>
                            </button>
                            {selectedActor.poseKeyframes.length > 0 && (
                              <button
                                type="button"
                                onClick={() => requestClearKeyframes('pose')}
                                className="px-2 py-1 rounded bg-[#3A1619] hover:bg-[#4E1D21] border border-[#E45252]/60 text-[10px] font-semibold text-[#FFB5B5] cursor-pointer"
                              >
                                Clear
                              </button>
                            )}
                          </div>
                        </div>

                        <ZoomableKfTrack
                          duration={project.duration}
                          playhead={bbs.playhead}
                          accentHex="#F2B138"
                          onSeek={(t) => actions.onSetPlayhead(t)}
                          markers={selectedActor.poseKeyframes.map((pkf) => ({
                            id: pkf.id,
                            time: pkf.time,
                            title: `Pose KF at ${pkf.time.toFixed(2)}s`,
                            active: Math.abs(pkf.time - bbs.playhead) < 0.09,
                            onClick: () => actions.onSetPlayhead(pkf.time),
                          }))}
                        />

                        {selectedActor.poseKeyframes.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 max-h-14 overflow-y-auto">
                            {selectedActor.poseKeyframes.map((pkf, i) => (
                              <span
                                key={pkf.id}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#121418] border border-[#343A46] text-[10px] font-mono text-[#D7DDE6]"
                              >
                                <button
                                  type="button"
                                  onClick={() => actions.onSetPlayhead(pkf.time)}
                                  className="hover:text-[#F2B138] cursor-pointer"
                                >
                                  #{i + 1} · {pkf.time.toFixed(1)}s
                                </button>
                                <button
                                  type="button"
                                  onClick={() => actions.onDeletePoseKeyframe(pkf.id)}
                                  className="text-[#8B95A5] hover:text-[#FF8585] cursor-pointer"
                                  title="Delete Keyframe"
                                >
                                  <X className="w-2.5 h-2.5" />
                                </button>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </>
                  );
                })()}
              </div>
            )}

            {/* PRO CAMERA ANIMATION EDITOR */}
            {bbs.activeTab === 'camera' && (
              <div className="space-y-2">
                {/* Compact Telemetry Header + Ruler Timeline */}
                <div className="p-2.5 rounded-lg bg-[#161A22] border border-[#2D3645] space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[10px] font-mono">
                      <span className="px-2 py-0.5 rounded bg-[#0E1116] border border-[#343A46] text-[#F2B138] font-bold">
                        {formatTimecode(bbs.playhead)} / {project.duration.toFixed(1)}s
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-[#0E1116] border border-[#2B313D] text-[#C7CED8]">
                        FOV <strong className="text-[#F2B138]">{Math.round(bbs.cameraFov)}°</strong>
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-[#0E1116] border border-[#2B313D] text-[#C7CED8]">
                        ROLL <strong className="text-[#56D8FF]">{Math.round((bbs.cameraRoll * 180) / Math.PI)}°</strong>
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-[#0E1116] border border-[#2B313D] text-[#C7CED8]">
                        KF <strong className="text-[#9AF082]">{project.cameraKeyframes.length}</strong>
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          jumpTimelineKf(
                            project.cameraKeyframes.map((k) => k.time),
                            -1,
                            (t) => {
                              const hit = project.cameraKeyframes.find((k) => Math.abs(k.time - t) < 0.01);
                              if (hit) actions.onSelectKeyframe(hit.id);
                              else actions.onSetPlayhead(t);
                            }
                          )
                        }
                        disabled={project.cameraKeyframes.length === 0}
                        className="p-1 rounded bg-[#1D222B] hover:bg-[#28303D] border border-[#343A46] text-[#D7DDE6] disabled:opacity-35 cursor-pointer"
                        title="Previous Keyframe"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={actions.onAddCameraKeyframe}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#F2B138] hover:bg-[#F7C35C] text-[#121418] text-[11px] font-bold cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add KF</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          jumpTimelineKf(
                            project.cameraKeyframes.map((k) => k.time),
                            1,
                            (t) => {
                              const hit = project.cameraKeyframes.find((k) => Math.abs(k.time - t) < 0.01);
                              if (hit) actions.onSelectKeyframe(hit.id);
                              else actions.onSetPlayhead(t);
                            }
                          )
                        }
                        disabled={project.cameraKeyframes.length === 0}
                        className="p-1 rounded bg-[#1D222B] hover:bg-[#28303D] border border-[#343A46] text-[#D7DDE6] disabled:opacity-35 cursor-pointer"
                        title="Next Keyframe"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <ZoomableKfTrack
                    duration={project.duration}
                    playhead={bbs.playhead}
                    accentHex="#56D8FF"
                    onSeek={(t) => actions.onSetPlayhead(t)}
                    markers={project.cameraKeyframes.map((kf, idx) => ({
                      id: kf.id,
                      time: kf.time,
                      title: `KF #${idx + 1} · ${kf.time.toFixed(2)}s`,
                      active: kf.id === bbs.selectedKeyframeId,
                      onClick: () => actions.onSelectKeyframe(kf.id),
                    }))}
                  />
                </div>

                {/* Compact 3-Column Inspector Grid */}
                <div className="grid grid-cols-1 @xl:grid-cols-3 gap-2">
                  {/* Column 1: Shot Presets & Path Toggles */}
                  <div className="p-2 rounded-lg bg-[#1A1E25] border border-[#2C3340] space-y-2">
                    <span className="text-[10px] font-bold uppercase tracking-wide text-[#9BA5B4]">
                      Shot Presets
                    </span>
                    <div className="grid grid-cols-3 gap-1">
                      <button
                        type="button"
                        onClick={() => actions.onGenerateCameraMove('orbit')}
                        className="py-1.5 rounded bg-[#121418] hover:bg-[#232A36] border border-[#3A4250] text-[10px] font-semibold text-[#F4F1EA] cursor-pointer"
                      >
                        Orbit
                      </button>
                      <button
                        type="button"
                        onClick={() => actions.onGenerateCameraMove('dolly')}
                        className="py-1.5 rounded bg-[#121418] hover:bg-[#232A36] border border-[#3A4250] text-[10px] font-semibold text-[#F4F1EA] cursor-pointer"
                      >
                        Dolly
                      </button>
                      <button
                        type="button"
                        onClick={() => actions.onGenerateCameraMove('crane')}
                        className="py-1.5 rounded bg-[#121418] hover:bg-[#232A36] border border-[#3A4250] text-[10px] font-semibold text-[#F4F1EA] cursor-pointer"
                      >
                        Crane
                      </button>
                    </div>
                    <div className="flex items-center justify-between pt-0.5 text-[10px] text-[#D7DDE6]">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={project.useCameraPath}
                          onChange={(e) =>
                            actions.onUpdateProjectSettings({ useCameraPath: e.target.checked })
                          }
                          className="accent-[#F2B138]"
                        />
                        <span>Play Path</span>
                      </label>
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={bbs.showPathPreview}
                          onChange={(e) => actions.onSetShowPathPreview(e.target.checked)}
                          className="accent-[#56D8FF]"
                        />
                        <span>Show Line</span>
                      </label>
                    </div>
                  </div>

                  {/* Column 2: Lens & Curve */}
                  <div className="p-2 rounded-lg bg-[#1A1E25] border border-[#2C3340] space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wide text-[#9BA5B4]">
                        Lens &amp; Curve
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          actions.onSetCameraFov(70);
                          actions.onSetCameraRoll(0);
                        }}
                        className="text-[9px] text-[#8B95A5] hover:text-[#F2B138] cursor-pointer"
                      >
                        Reset
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="flex flex-col gap-0.5 text-[9px] text-[#B8C0CC]">
                        <div className="flex justify-between font-mono">
                          <span>FOV</span>
                          <span className="text-[#F2B138]">{Math.round(bbs.cameraFov)}°</span>
                        </div>
                        <input
                          type="range"
                          min={30}
                          max={110}
                          step={1}
                          value={bbs.cameraFov}
                          onChange={(e) => actions.onSetCameraFov(Number(e.target.value))}
                          className="w-full accent-[#F2B138] cursor-pointer"
                        />
                      </label>
                      <label className="flex flex-col gap-0.5 text-[9px] text-[#B8C0CC]">
                        <div className="flex justify-between font-mono">
                          <span>Roll</span>
                          <span className="text-[#56D8FF]">
                            {Math.round((bbs.cameraRoll * 180) / Math.PI)}°
                          </span>
                        </div>
                        <input
                          type="range"
                          min={-0.6}
                          max={0.6}
                          step={0.02}
                          value={bbs.cameraRoll}
                          onChange={(e) => actions.onSetCameraRoll(Number(e.target.value))}
                          className="w-full accent-[#56D8FF] cursor-pointer"
                        />
                      </label>
                    </div>
                    <div className="flex items-center gap-1">
                      {INTERP_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => actions.onUpdateProjectSettings({ cameraInterp: opt.id })}
                          className={`flex-1 py-1 rounded border text-[9px] font-semibold cursor-pointer ${
                            project.cameraInterp === opt.id
                              ? 'bg-[#362E1D] border-[#F2B138] text-[#F2B138]'
                              : 'bg-[#121418] border-[#343A46] text-[#9BA5B4] hover:text-[#F4F1EA]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Column 3: Scene Time & Aspect Frame */}
                  <div className="p-2 rounded-lg bg-[#1A1E25] border border-[#2C3340] space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-[#9BA5B4] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={project.overrideTimeOfDay}
                          onChange={(e) =>
                            actions.onUpdateProjectSettings({
                              overrideTimeOfDay: e.target.checked,
                            })
                          }
                          className="accent-[#F2B138]"
                        />
                        <span>Scene Time</span>
                      </label>
                      <span className="text-[10px] font-mono font-bold text-[#F2B138]">
                        {String(Math.floor(project.timeOfDay * 24)).padStart(2, '0')}:00
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.01}
                      value={project.timeOfDay}
                      onChange={(e) =>
                        actions.onUpdateProjectSettings({
                          overrideTimeOfDay: true,
                          timeOfDay: Number(e.target.value),
                        })
                      }
                      className="w-full accent-[#F2B138] cursor-pointer"
                    />
                    <div className="flex items-center gap-1">
                      {ASPECT_OPTIONS.map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => actions.onUpdateProjectSettings({ aspectGuide: g.id })}
                          className={`flex-1 py-1 rounded border text-[9px] font-semibold cursor-pointer ${
                            project.aspectGuide === g.id
                              ? 'bg-[#362E1D] border-[#F2B138] text-[#F2B138]'
                              : 'bg-[#121418] border-[#343A46] text-[#9BA5B4] hover:text-[#F4F1EA]'
                          }`}
                        >
                          {g.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Readable Keyframe Strip */}
                <div className="p-2 rounded-lg bg-[#1A1E25] border border-[#2C3340] space-y-1.5">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-bold uppercase tracking-wide text-[#9BA5B4]">
                      Camera Keyframes ({project.cameraKeyframes.length})
                    </span>
                    {project.cameraKeyframes.length > 0 && (
                      <button
                        type="button"
                        onClick={() => requestClearKeyframes('camera')}
                        className="text-[10px] text-[#FF8585] hover:underline cursor-pointer"
                      >
                        Clear All
                      </button>
                    )}
                  </div>
                  {project.cameraKeyframes.length === 0 ? (
                    <div className="text-[11px] text-[#8B95A5] py-1">
                      Frame your shot and tap Add KF, or generate Orbit / Dolly / Crane.
                    </div>
                  ) : (
                    <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                      {project.cameraKeyframes.map((kf, idx) => {
                        const sel = kf.id === bbs.selectedKeyframeId;
                        return (
                          <div
                            key={kf.id}
                            className={`shrink-0 flex items-center gap-2 px-2 py-1.5 rounded-md border ${
                              sel
                                ? 'bg-[#17303A] border-[#56D8FF] text-[#EAF9FF]'
                                : 'bg-[#121418] border-[#343A46] text-[#D7DDE6]'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => actions.onSelectKeyframe(kf.id)}
                              className="text-left cursor-pointer"
                            >
                              <div className="text-[10px] font-bold font-mono">
                                #{idx + 1} · {kf.time.toFixed(1)}s
                              </div>
                              <div className="text-[9px] font-mono text-[#9BA5B4]">
                                {Math.round(kf.fov)}° · {Math.round((kf.roll * 180) / Math.PI)}° · ({kf.x.toFixed(0)},{kf.y.toFixed(0)},{kf.z.toFixed(0)})
                              </div>
                            </button>
                            <button
                              type="button"
                              onClick={() => actions.onDeleteKeyframe(kf.id)}
                              className="p-0.5 rounded hover:bg-[#3A1619] text-[#8B95A5] hover:text-[#FF8585] cursor-pointer"
                              title="Delete Keyframe"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Actor Recording Type-to-Confirm Dialog */}
      {recConfirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 pointer-events-auto"
          onClick={() => {
            setRecConfirmOpen(false);
            setRecConfirmText('');
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-xl bg-[#14171D] border-2 border-[#E45252]/80 p-4 text-[#F4F1EA] shadow-2xl space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-[#3A1619] border border-[#E45252] flex items-center justify-center shrink-0">
                  <Circle className="w-3.5 h-3.5 fill-[#E45252] text-[#E45252]" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-[#F4F1EA]">
                    Confirm Actor Recording
                  </h3>
                  <p className="text-[11px] text-[#9BA5B4]">
                    {(() => {
                      const target = project.actors.find((a) => a.id === recConfirmActorId);
                      return target ? `Actor: ${target.name}` : 'Record a new replay take';
                    })()}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setRecConfirmOpen(false);
                  setRecConfirmText('');
                }}
                className="p-1 rounded hover:bg-[#272D38] text-[#9BA5B4] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#C7CED8] leading-snug">
              Type <strong className="font-mono text-[#F2B138]">confirm</strong> below to start recording this actor take.
            </p>

            <input
              type="text"
              value={recConfirmText}
              autoFocus
              onChange={(e) => setRecConfirmText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && isRecConfirmed) confirmAndStartReplayRecording();
                if (e.key === 'Escape') {
                  setRecConfirmOpen(false);
                  setRecConfirmText('');
                }
              }}
              placeholder="Type confirm"
              className="w-full px-3 py-2 rounded-lg bg-[#0E1116] border border-[#3A4250] focus:border-[#E45252] text-sm font-mono text-[#F4F1EA] placeholder-[#6B7586] focus:outline-none"
            />

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setRecConfirmOpen(false);
                  setRecConfirmText('');
                }}
                className="px-3.5 py-2 rounded-lg bg-[#1E232D] hover:bg-[#2A313E] border border-[#343A46] text-xs font-semibold text-[#C7CED8] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!isRecConfirmed}
                onClick={confirmAndStartReplayRecording}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-colors ${
                  isRecConfirmed
                    ? 'bg-[#E45252] hover:bg-[#EF6666] text-[#140B0C] cursor-pointer'
                    : 'bg-[#2C1A1D] border border-[#4A282D] text-[#7D575C] cursor-not-allowed'
                }`}
              >
                <Circle className="w-2.5 h-2.5 fill-current" />
                <span>Start Recording</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Clear Keyframes Type-to-Confirm Dialog */}
      {clearConfirmTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 pointer-events-auto"
          onClick={() => {
            setClearConfirmTarget(null);
            setClearConfirmText('');
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-xl bg-[#14171D] border-2 border-[#E45252]/80 p-4 text-[#F4F1EA] shadow-2xl space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-[#3A1619] border border-[#E45252] flex items-center justify-center shrink-0">
                  <Trash2 className="w-4 h-4 text-[#FF8585]" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-[#F4F1EA]">
                    Clear{' '}
                    {clearConfirmTarget === 'pose'
                      ? 'Pose Keyframes'
                      : clearConfirmTarget === 'prop'
                        ? 'Prop Keyframes'
                        : 'Camera Keyframes'}
                    ?
                  </h3>
                  <p className="text-[11px] text-[#9BA5B4]">
                    This cannot be undone.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setClearConfirmTarget(null);
                  setClearConfirmText('');
                }}
                className="p-1 rounded hover:bg-[#272D38] text-[#9BA5B4] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#C7CED8] leading-snug">
              Type <strong className="font-mono text-[#F2B138]">confirm</strong> below to clear all{' '}
              {clearConfirmTarget === 'pose'
                ? 'actor pose'
                : clearConfirmTarget === 'prop'
                  ? 'prop'
                  : 'camera'}{' '}
              keyframes.
            </p>

            <input
              type="text"
              value={clearConfirmText}
              autoFocus
              onChange={(e) => setClearConfirmText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && isClearConfirmed) confirmAndClearKeyframes();
                if (e.key === 'Escape') {
                  setClearConfirmTarget(null);
                  setClearConfirmText('');
                }
              }}
              placeholder="Type confirm"
              className="w-full px-3 py-2 rounded-lg bg-[#0E1116] border border-[#3A4250] focus:border-[#E45252] text-sm font-mono text-[#F4F1EA] placeholder-[#6B7586] focus:outline-none"
            />

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setClearConfirmTarget(null);
                  setClearConfirmText('');
                }}
                className="px-3.5 py-2 rounded-lg bg-[#1E232D] hover:bg-[#2A313E] border border-[#343A46] text-xs font-semibold text-[#C7CED8] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!isClearConfirmed}
                onClick={confirmAndClearKeyframes}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-colors ${
                  isClearConfirmed
                    ? 'bg-[#E45252] hover:bg-[#EF6666] text-[#140B0C] cursor-pointer'
                    : 'bg-[#2C1A1D] border border-[#4A282D] text-[#7D575C] cursor-not-allowed'
                }`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear Keyframes</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {renderedVideoModal}
    </>
  );
};
