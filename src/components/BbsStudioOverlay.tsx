import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Circle,
  Copy,
  Download,
  Eye,
  EyeOff,
  Film,
  FolderOpen,
  LocateFixed,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Square,
  Trash2,
  Upload,
  UserPlus,
  Users,
  Video,
  X,
} from 'lucide-react';
import {
  BBS_HELD_ITEMS,
  BBS_POSE_PRESETS,
  BBS_SKIN_PRESETS,
  BbsActor,
  BbsAspectGuide,
  BbsBonePose,
  BbsCameraInterp,
  BbsEmotePreset,
  BbsProject,
  BbsSkinPreset,
  BbsStudioSnapshot,
  BbsTab,
  formatTimecode,
} from '../game/bbsTypes';
import { ItemId } from '../game/types';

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
  onCreateDemoScene: () => void;
  onSpawnActor: (skin: BbsSkinPreset, name?: string) => void;
  onSelectActor: (id: string | null) => void;
  onUpdateActor: (id: string, patch: Partial<BbsActor>) => void;
  onApplyEmote: (emote: BbsEmotePreset) => void;
  onUpdateBone: (key: keyof BbsBonePose, value: number) => void;
  onAddPoseKeyframe: () => void;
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
}

interface BbsStudioOverlayProps {
  bbs: BbsStudioSnapshot;
  statusToast: string | null;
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
  { key: 'bodyY', label: 'Body Y', min: -0.9, max: 1.2, step: 0.02 },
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

export const BbsStudioOverlay: React.FC<BbsStudioOverlayProps> = ({
  bbs,
  statusToast,
  actions,
}) => {
  const project = bbs.activeProject;
  const selectedActor =
    project.actors.find((a) => a.id === bbs.selectedActorId) ?? null;

  const [newProjectName, setNewProjectName] = useState('');
  const [firstProjectName, setFirstProjectName] = useState('');
  const [renameDraft, setRenameDraft] = useState(project.name);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const skinInputRef = useRef<HTMLInputElement | null>(null);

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

  const handleSkinUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!selectedActor) return;
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        actions.onUpdateActor(selectedActor.id, {
          skin: 'custom',
          customSkinDataUrl: reader.result,
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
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
              <button
                type="button"
                onClick={actions.onToggleVideoRecording}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#3A1619] border border-[#E45252] text-[11px] font-mono font-bold text-[#FFD5D5] cursor-pointer"
              >
                <Square className="w-3 h-3 fill-current" />
                <span>Stop Video</span>
              </button>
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
      </>
    );
  }

  // Minimal Replay Recording mode (keeps mobile controls clear)
  if (bbs.recordingReplay) {
    return (
      <>
        <AspectGuideOverlay guide={project.aspectGuide} />
        <div
          className="fixed inset-x-0 top-0 pointer-events-none z-30 flex justify-center"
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
        </div>
      </>
    );
  }

  const tabs: Array<{ id: BbsTab; label: string; icon: React.ReactNode }> = [
    { id: 'projects', label: 'Projects', icon: <FolderOpen className="w-3.5 h-3.5" /> },
    { id: 'actors', label: 'Actors', icon: <Users className="w-3.5 h-3.5" /> },
    { id: 'model', label: 'Model', icon: <Sparkles className="w-3.5 h-3.5" /> },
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
      <input
        ref={skinInputRef}
        type="file"
        accept="image/png"
        className="hidden"
        onChange={handleSkinUpload}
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
            onClick={() => actions.onStartReplayRecording(bbs.selectedActorId)}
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
            onClick={() => actions.onSetFreeCam(!bbs.freeCam)}
            className={`inline-flex items-center gap-1 px-2 py-1.5 rounded border text-[11px] font-semibold cursor-pointer shrink-0 ${
              bbs.freeCam
                ? 'bg-[#2A3328] border-[#5B9A47] text-[#8DE276]'
                : 'bg-[#1D222B] hover:bg-[#272D38] border-[#3A4250] text-[#D7DDE6]'
            }`}
            title="Toggle Free Camera"
          >
            <Video className="w-3.5 h-3.5" />
            <span className="hidden @xl:inline">FreeCam</span>
          </button>

          <button
            type="button"
            onClick={actions.onToggleVideoRecording}
            className={`inline-flex items-center gap-1 px-2 py-1.5 rounded border text-[11px] font-semibold cursor-pointer shrink-0 ${
              bbs.recordingVideo
                ? 'bg-[#3A1619] border-[#E45252] text-[#FFD5D5]'
                : 'bg-[#1D222B] hover:bg-[#272D38] border-[#3A4250] text-[#D7DDE6]'
            }`}
            title="Record Canvas Video (.webm)"
          >
            {bbs.recordingVideo ? (
              <Square className="w-3 h-3 fill-current" />
            ) : (
              <Film className="w-3.5 h-3.5 text-[#F2B138]" />
            )}
            <span className="hidden @2xl:inline">{bbs.recordingVideo ? 'Stop' : 'Film'}</span>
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

      {/* Toast message */}
      {statusToast && (
        <div
          className="fixed left-1/2 -translate-x-1/2 z-40 pointer-events-none px-3 py-1 rounded-lg bg-[#121418]/95 border border-[#F2B138]/70 text-[11px] font-medium text-[#F4F1EA] whitespace-nowrap"
          style={{ top: 'calc(var(--sa-top) + 48px)' }}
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
                    <button
                      type="button"
                      onClick={actions.onToggleVideoRecording}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded border text-[11px] font-semibold cursor-pointer ${
                        bbs.recordingVideo
                          ? 'bg-[#3A1619] border-[#E45252] text-[#FFD5D5]'
                          : 'bg-[#1D222B] hover:bg-[#28303D] border-[#3A4250] text-[#F4F1EA]'
                      }`}
                    >
                      <Film className="w-3.5 h-3.5 text-[#F2B138]" />
                      <span>{bbs.recordingVideo ? 'Stop WebM' : 'Rec WebM'}</span>
                    </button>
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

                    <div className="flex items-center gap-3">
                      <label className="flex-1 flex items-center gap-2 text-[10px] text-[#B8C0CC]">
                        <span className="shrink-0">Len {project.duration}s</span>
                        <input
                          type="range"
                          min={2}
                          max={60}
                          step={1}
                          value={project.duration}
                          onChange={(e) =>
                            actions.onUpdateProjectSettings({ duration: Number(e.target.value) })
                          }
                          className="w-full accent-[#F2B138]"
                        />
                      </label>
                      <label className="inline-flex items-center gap-1.5 text-[10px] text-[#B8C0CC] cursor-pointer shrink-0">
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
                        return (
                          <div
                            key={a.id}
                            className={`flex items-center justify-between gap-1 px-2 py-1 rounded border ${
                              sel
                                ? 'bg-[#2C2518] border-[#F2B138]/80'
                                : 'bg-[#1A1E25] border-[#2C3340]'
                            }`}
                          >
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
                          onClick={() => actions.onStartReplayRecording(selectedActor.id)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#3A1619] border border-[#E45252] text-[10px] font-bold text-[#FFD5D5] cursor-pointer shrink-0"
                        >
                          <Circle className="w-2.5 h-2.5 fill-[#E45252] text-[#E45252]" />
                          <span>Rec Take</span>
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-1">
                        {BBS_SKIN_PRESETS.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => {
                              if (s.id === 'custom') {
                                skinInputRef.current?.click();
                              } else {
                                actions.onUpdateActor(selectedActor.id, { skin: s.id });
                              }
                            }}
                            className={`px-2 py-0.5 rounded border text-[10px] font-semibold cursor-pointer ${
                              selectedActor.skin === s.id
                                ? 'bg-[#362E1D] border-[#F2B138] text-[#F2B138]'
                                : 'bg-[#121418] border-[#343A46] text-[#B8C0CC]'
                            }`}
                          >
                            {s.id === 'custom' ? 'Upload PNG' : s.label}
                          </button>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-[10px] text-[#B8C0CC]">
                        <label className="flex-1 min-w-[110px] flex items-center gap-1.5">
                          <span className="shrink-0">Scale {selectedActor.scale.toFixed(1)}x</span>
                          <input
                            type="range"
                            min={0.5}
                            max={2.0}
                            step={0.1}
                            value={selectedActor.scale}
                            onChange={(e) =>
                              actions.onUpdateActor(selectedActor.id, {
                                scale: Number(e.target.value),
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
                            onClick={actions.onClearPoseKeyframes}
                            className="p-1 rounded bg-[#1D222B] border border-[#3A4250] text-[#9BA5B4] hover:text-[#FF8585] cursor-pointer"
                            title="Clear Pose Keyframes"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 @2xl:grid-cols-4 gap-1.5">
                      {BONE_SLIDERS.map((s) => (
                        <label
                          key={s.key}
                          className="flex flex-col gap-0.5 px-2 py-1 rounded bg-[#1A1E25] border border-[#2C3340]"
                        >
                          <div className="flex items-center justify-between text-[9px] font-mono text-[#B8C0CC]">
                            <span>{s.label}</span>
                            <span>{(selectedActor.customPose[s.key] ?? 0).toFixed(2)}</span>
                          </div>
                          <input
                            type="range"
                            min={s.min}
                            max={s.max}
                            step={s.step}
                            value={selectedActor.customPose[s.key] ?? 0}
                            onChange={(e) => actions.onUpdateBone(s.key, Number(e.target.value))}
                            className="w-full accent-[#F2B138]"
                          />
                        </label>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* CAMERA & SCENE TAB */}
            {bbs.activeTab === 'camera' && (
              <div className="space-y-2">
                {/* Timeline scrubber with keyframe markers */}
                <div className="px-2 py-1.5 rounded bg-[#1A1E25] border border-[#2C3340] space-y-1">
                  <div className="relative h-5 flex items-center">
                    <div className="absolute inset-x-0 h-1 bg-[#2D3542] rounded" />
                    {project.cameraKeyframes.map((kf) => {
                      const pct = (kf.time / Math.max(0.1, project.duration)) * 100;
                      const sel = kf.id === bbs.selectedKeyframeId;
                      return (
                        <button
                          key={kf.id}
                          type="button"
                          onClick={() => actions.onSelectKeyframe(kf.id)}
                          style={{ left: `${Math.min(100, Math.max(0, pct))}%` }}
                          className={`absolute -translate-x-1/2 w-2.5 h-2.5 rotate-45 cursor-pointer border ${
                            sel
                              ? 'bg-[#56D8FF] border-white'
                              : 'bg-[#F2B138] border-[#121418]'
                          }`}
                          title={`KF ${kf.time.toFixed(1)}s`}
                        />
                      );
                    })}
                    <input
                      type="range"
                      min={0}
                      max={project.duration}
                      step={0.05}
                      value={bbs.playhead}
                      onChange={(e) => actions.onSetPlayhead(Number(e.target.value))}
                      className="relative w-full accent-[#F2B138] opacity-90 cursor-pointer"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex flex-wrap items-center gap-1">
                      <button
                        type="button"
                        onClick={actions.onAddCameraKeyframe}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#F2B138] hover:bg-[#F7C35C] text-[#121418] text-[10px] font-bold cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Add KF</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => actions.onGenerateCameraMove('orbit')}
                        className="px-2 py-1 rounded bg-[#1D222B] hover:bg-[#28303D] border border-[#3A4250] text-[10px] font-semibold text-[#F4F1EA] cursor-pointer"
                      >
                        Orbit
                      </button>
                      <button
                        type="button"
                        onClick={() => actions.onGenerateCameraMove('dolly')}
                        className="px-2 py-1 rounded bg-[#1D222B] hover:bg-[#28303D] border border-[#3A4250] text-[10px] font-semibold text-[#F4F1EA] cursor-pointer"
                      >
                        Dolly
                      </button>
                      <button
                        type="button"
                        onClick={() => actions.onGenerateCameraMove('crane')}
                        className="px-2 py-1 rounded bg-[#1D222B] hover:bg-[#28303D] border border-[#3A4250] text-[10px] font-semibold text-[#F4F1EA] cursor-pointer"
                      >
                        Crane
                      </button>
                    </div>
                    <div className="flex items-center gap-2 text-[10px] text-[#B8C0CC]">
                      <label className="inline-flex items-center gap-1 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={project.useCameraPath}
                          onChange={(e) =>
                            actions.onUpdateProjectSettings({ useCameraPath: e.target.checked })
                          }
                          className="accent-[#F2B138]"
                        />
                        <span>Use Path</span>
                      </label>
                      <label className="inline-flex items-center gap-1 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={bbs.showPathPreview}
                          onChange={(e) => actions.onSetShowPathPreview(e.target.checked)}
                          className="accent-[#F2B138]"
                        />
                        <span>Spline</span>
                      </label>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 @2xl:grid-cols-3 gap-1.5">
                  {/* Lens & Interp */}
                  <div className="px-2 py-1.5 rounded bg-[#1A1E25] border border-[#2C3340] space-y-1">
                    <div className="flex items-center justify-between gap-1 text-[10px] text-[#B8C0CC]">
                      <span>FOV {Math.round(bbs.cameraFov)}°</span>
                      <span>Roll {Math.round((bbs.cameraRoll * 180) / Math.PI)}°</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <input
                        type="range"
                        min={30}
                        max={110}
                        step={1}
                        value={bbs.cameraFov}
                        onChange={(e) => actions.onSetCameraFov(Number(e.target.value))}
                        className="w-full accent-[#F2B138]"
                      />
                      <input
                        type="range"
                        min={-0.6}
                        max={0.6}
                        step={0.02}
                        value={bbs.cameraRoll}
                        onChange={(e) => actions.onSetCameraRoll(Number(e.target.value))}
                        className="w-full accent-[#F2B138]"
                      />
                    </div>
                    <div className="flex items-center gap-1">
                      {INTERP_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => actions.onUpdateProjectSettings({ cameraInterp: opt.id })}
                          className={`flex-1 py-0.5 rounded border text-[9px] font-semibold cursor-pointer ${
                            project.cameraInterp === opt.id
                              ? 'bg-[#362E1D] border-[#F2B138] text-[#F2B138]'
                              : 'bg-[#121418] border-[#343A46] text-[#9BA5B4]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Lighting & Aspect */}
                  <div className="px-2 py-1.5 rounded bg-[#1A1E25] border border-[#2C3340] space-y-1">
                    <div className="flex items-center justify-between text-[10px] text-[#B8C0CC]">
                      <label className="inline-flex items-center gap-1 cursor-pointer">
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
                        <span>Time Override</span>
                      </label>
                      <span className="font-mono">{Math.round(project.timeOfDay * 24)}:00</span>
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
                      className="w-full accent-[#F2B138]"
                    />
                    <div className="flex items-center gap-1">
                      {ASPECT_OPTIONS.map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => actions.onUpdateProjectSettings({ aspectGuide: g.id })}
                          className={`flex-1 py-0.5 rounded border text-[9px] font-semibold cursor-pointer ${
                            project.aspectGuide === g.id
                              ? 'bg-[#362E1D] border-[#F2B138] text-[#F2B138]'
                              : 'bg-[#121418] border-[#343A46] text-[#9BA5B4]'
                          }`}
                        >
                          {g.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Keyframes list */}
                  <div className="px-2 py-1.5 rounded bg-[#1A1E25] border border-[#2C3340] space-y-1">
                    <div className="flex items-center justify-between text-[10px] text-[#B8C0CC]">
                      <span>Keyframes ({project.cameraKeyframes.length})</span>
                      {project.cameraKeyframes.length > 0 && (
                        <button
                          type="button"
                          onClick={actions.onClearCameraKeyframes}
                          className="text-[9px] text-[#FF8585] hover:underline cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1 max-h-14 overflow-y-auto">
                      {project.cameraKeyframes.map((kf, idx) => (
                        <span
                          key={kf.id}
                          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[9px] font-mono ${
                            kf.id === bbs.selectedKeyframeId
                              ? 'bg-[#17303A] border-[#56D8FF] text-[#8EE6FF]'
                              : 'bg-[#121418] border-[#343A46] text-[#D7DDE6]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => actions.onSelectKeyframe(kf.id)}
                            className="cursor-pointer"
                          >
                            #{idx + 1} {kf.time.toFixed(1)}s
                          </button>
                          <button
                            type="button"
                            onClick={() => actions.onDeleteKeyframe(kf.id)}
                            className="text-[#9BA5B4] hover:text-[#FF8585] cursor-pointer"
                          >
                            <X className="w-2.5 h-2.5" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
