import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Copy,
  Eye,
  EyeOff,
  HelpCircle,
  Lock,
  Maximize2,
  MousePointer2,
  Move,
  Plus,
  Redo2,
  RotateCw,
  ShieldAlert,
  Sparkles,
  Trash2,
  Undo2,
  Unlock,
  X,
} from 'lucide-react';
import { STARTER_TEMPLATES } from '../../engine/plan2dHelpers';
import { ALL_ZONE_TYPES, EXIT_HATCH_COLOR, HABITAT_RULES, ZONE_META } from '../../engine/rulesEngine';
import {
  type AppScreen,
  useHabiForgeStore,
  ZONE_SHORTCUT_ORDER,
} from '../../store/useHabiForgeStore';
import type { HabitatZone, IssueSeverity, ValidationIssue } from '../../types/habitat';
import { Habitat2DPlan } from '../viewport/Habitat2DPlan';
import { Habitat3DViewport } from '../viewport/Habitat3DViewport';
import { SimulationChecksDrawer } from '../viewport/SimulationChecksDrawer';

interface RuleGroup {
  ruleName: string;
  severity: IssueSeverity;
  category: string;
  items: ValidationIssue[];
}

const EDITOR_NAV_TABS: { id: AppScreen; label: string }[] = [
  { id: 'landing', label: 'Overview' },
  { id: 'mission', label: 'Mission' },
  { id: 'generate', label: 'Generate' },
  { id: 'editor', label: 'Editor' },
  { id: 'compare', label: 'Compare' },
  { id: 'report', label: 'Report' },
  { id: 'references', label: 'References' },
];

export const EditorWorkspace: React.FC = () => {
  const layout = useHabiForgeStore((s) => s.layout);
  const validation = useHabiForgeStore((s) => s.validation);
  const history = useHabiForgeStore((s) => s.history);
  const future = useHabiForgeStore((s) => s.future);
  const selectedId = useHabiForgeStore((s) => s.selectedId);
  const selectedKind = useHabiForgeStore((s) => s.selectedKind);
  const selectedZoneIds = useHabiForgeStore((s) => s.selectedZoneIds);
  const lastAutosavedAt = useHabiForgeStore((s) => s.lastAutosavedAt);
  const viewMode = useHabiForgeStore((s) => s.viewMode);
  const editorTool = useHabiForgeStore((s) => s.editorTool);
  const cameraPreset = useHabiForgeStore((s) => s.cameraPreset);

  const snapEnabled = useHabiForgeStore((s) => s.snapEnabled);
  const showGrid = useHabiForgeStore((s) => s.showGrid);
  const showLabels = useHabiForgeStore((s) => s.showLabels);
  const showMeasurements = useHabiForgeStore((s) => s.showMeasurements);
  const showAstronaut = useHabiForgeStore((s) => s.showAstronaut);
  const cutawayView = useHabiForgeStore((s) => s.cutawayView);
  const cameraFov = useHabiForgeStore((s) => s.cameraFov);
  const explodedView = useHabiForgeStore((s) => s.explodedView);
  const noiseHeatmap = useHabiForgeStore((s) => s.noiseHeatmap);
  const emergencyMode = useHabiForgeStore((s) => s.emergencyMode);
  const reduceMotion = useHabiForgeStore((s) => s.reduceMotion);
  const hiddenZoneTypes = useHabiForgeStore((s) => s.hiddenZoneTypes);

  const optimizerOpen = useHabiForgeStore((s) => s.optimizerOpen);
  const optimizationCandidates = useHabiForgeStore((s) => s.optimizationCandidates);
  const previewCandidateId = useHabiForgeStore((s) => s.previewCandidateId);
  const scoreAnimation = useHabiForgeStore((s) => s.scoreAnimation);
  const firstPersonMode = useHabiForgeStore((s) => s.firstPersonMode);
  const cinematicPhase = useHabiForgeStore((s) => s.cinematicPhase);
  const activeSimTool = useHabiForgeStore((s) => s.activeSimTool);

  const selectItem = useHabiForgeStore((s) => s.selectItem);
  const setDragPaletteZoneType = useHabiForgeStore((s) => s.setDragPaletteZoneType);
  const setViewMode = useHabiForgeStore((s) => s.setViewMode);
  const setEditorTool = useHabiForgeStore((s) => s.setEditorTool);
  const setActiveSimTool = useHabiForgeStore((s) => s.setActiveSimTool);
  const startCinematicEnter = useHabiForgeStore((s) => s.startCinematicEnter);
  const startCinematicExit = useHabiForgeStore((s) => s.startCinematicExit);
  const setCameraPreset = useHabiForgeStore((s) => s.setCameraPreset);
  const focusPosition = useHabiForgeStore((s) => s.focusPosition);
  const toggleSnap = useHabiForgeStore((s) => s.toggleSnap);
  const toggleGrid = useHabiForgeStore((s) => s.toggleGrid);
  const toggleLabels = useHabiForgeStore((s) => s.toggleLabels);
  const toggleMeasurements = useHabiForgeStore((s) => s.toggleMeasurements);
  const toggleAstronaut = useHabiForgeStore((s) => s.toggleAstronaut);
  const toggleCutawayView = useHabiForgeStore((s) => s.toggleCutawayView);
  const setCameraFov = useHabiForgeStore((s) => s.setCameraFov);
  const toggleExplodedView = useHabiForgeStore((s) => s.toggleExplodedView);
  const toggleNoiseHeatmap = useHabiForgeStore((s) => s.toggleNoiseHeatmap);
  const toggleEmergencyMode = useHabiForgeStore((s) => s.toggleEmergencyMode);
  const toggleReduceMotion = useHabiForgeStore((s) => s.toggleReduceMotion);
  const toggleZoneVisibility = useHabiForgeStore((s) => s.toggleZoneVisibility);

  const pushHistorySnapshot = useHabiForgeStore((s) => s.pushHistorySnapshot);
  const updateMissionLive = useHabiForgeStore((s) => s.updateMissionLive);
  const updateZone = useHabiForgeStore((s) => s.updateZone);
  const updateModule = useHabiForgeStore((s) => s.updateModule);
  const nudgeSelectedZones = useHabiForgeStore((s) => s.nudgeSelectedZones);
  const rotateSelectedZones = useHabiForgeStore((s) => s.rotateSelectedZones);
  const addZone = useHabiForgeStore((s) => s.addZone);
  const deleteZones = useHabiForgeStore((s) => s.deleteZones);
  const duplicateZones = useHabiForgeStore((s) => s.duplicateZones);
  const copySelectedZones = useHabiForgeStore((s) => s.copySelectedZones);
  const pasteClipboardZones = useHabiForgeStore((s) => s.pasteClipboardZones);
  const toggleZonesLock = useHabiForgeStore((s) => s.toggleZonesLock);
  const applyStarterTemplate = useHabiForgeStore((s) => s.applyStarterTemplate);
  const addModule = useHabiForgeStore((s) => s.addModule);
  const toggleHatchBlocked = useHabiForgeStore((s) => s.toggleHatchBlocked);
  const toggleHatchExit = useHabiForgeStore((s) => s.toggleHatchExit);
  const undo = useHabiForgeStore((s) => s.undo);
  const redo = useHabiForgeStore((s) => s.redo);

  const runOptimizer = useHabiForgeStore((s) => s.runOptimizer);
  const closeOptimizer = useHabiForgeStore((s) => s.closeOptimizer);
  const setPreviewCandidate = useHabiForgeStore((s) => s.setPreviewCandidate);
  const acceptOptimization = useHabiForgeStore((s) => s.acceptOptimization);
  const saveAutosaveDraft = useHabiForgeStore((s) => s.saveAutosaveDraft);
  const saveCurrentLayout = useHabiForgeStore((s) => s.saveCurrentLayout);
  const setScreen = useHabiForgeStore((s) => s.setScreen);

  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [issuesOpen, setIssuesOpen] = useState(false);
  const [issueFilter, setIssueFilter] = useState<'all' | 'critical' | 'warning' | 'pass'>('all');
  const [expandedRules, setExpandedRules] = useState<Record<string, boolean>>({});
  const [openMenu, setOpenMenu] = useState<'add' | 'view' | 'simulate' | 'templates' | null>(null);
  const [displayedScore, setDisplayedScore] = useState(validation.totalScore);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [saveName, setSaveName] = useState('');
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  const addMenuRef = useRef<HTMLDivElement>(null);
  const stripMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      const inAdd = addMenuRef.current?.contains(t);
      const inStrip = stripMenuRef.current?.contains(t);
      if (!inAdd && !inStrip) {
        setOpenMenu(null);
      }
    };
    window.addEventListener('mousedown', onDown);
    return () => window.removeEventListener('mousedown', onDown);
  }, []);

  // Debounced autosave draft whenever layout changes
  useEffect(() => {
    const timer = window.setTimeout(() => {
      saveAutosaveDraft();
    }, 450);
    return () => window.clearTimeout(timer);
  }, [layout, saveAutosaveDraft]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (cinematicPhase !== 'idle') return;
      const el = e.target as HTMLElement | null;
      if (
        el &&
        (el.tagName === 'INPUT' ||
          el.tagName === 'TEXTAREA' ||
          el.tagName === 'SELECT' ||
          el.isContentEditable)
      ) {
        return;
      }

      const mod = e.metaKey || e.ctrlKey;
      const lower = e.key.toLowerCase();

      // Undo / Redo / Save work globally when not typing in an input
      if (mod && !e.altKey) {
        if (lower === 'z' && !e.shiftKey) {
          e.preventDefault();
          undo();
          return;
        }
        if (lower === 'y' || (lower === 'z' && e.shiftKey)) {
          e.preventDefault();
          redo();
          return;
        }
        if (lower === 's') {
          e.preventDefault();
          saveCurrentLayout();
          return;
        }
        if (!firstPersonMode) {
          if (lower === 'd') {
            e.preventDefault();
            duplicateZones();
            return;
          }
          if (lower === 'c') {
            e.preventDefault();
            copySelectedZones();
            return;
          }
          if (lower === 'v') {
            e.preventDefault();
            pasteClipboardZones();
            return;
          }
        }
      }

      if (firstPersonMode) return;

      // '?' Shortcuts Help Modal
      if (e.key === '?' && !mod && !e.altKey) {
        e.preventDefault();
        setShortcutsOpen((v) => !v);
        return;
      }

      // Esc closes modals/menus/drags or deselects
      if (e.key === 'Escape') {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('habiforge:cancel2d'));
        if (shortcutsOpen) {
          setShortcutsOpen(false);
          return;
        }
        if (saveDialogOpen) {
          setSaveDialogOpen(false);
          return;
        }
        if (openMenu) {
          setOpenMenu(null);
          return;
        }
        selectItem(null, null);
        return;
      }

      if (mod || e.altKey) return;

      // 1-7 Quick Add Zones
      if (e.key >= '1' && e.key <= '7') {
        const idx = Number(e.key) - 1;
        const zt = ZONE_SHORTCUT_ORDER[idx];
        if (zt) {
          e.preventDefault();
          addZone(zt);
        }
        return;
      }

      // Arrow keys: nudge 0.1m (Shift: 0.5m)
      if (
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowRight' ||
        e.key === 'ArrowUp' ||
        e.key === 'ArrowDown'
      ) {
        if (selectedZoneIds.length > 0 || (selectedKind === 'zone' && selectedId)) {
          e.preventDefault();
          const step = e.shiftKey ? 0.5 : 0.1;
          const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
          const dz = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
          nudgeSelectedZones(dx, dz);
        }
        return;
      }

      if (lower === 'r') {
        e.preventDefault();
        rotateSelectedZones();
        return;
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        deleteZones();
        return;
      }
      if (lower === 'f') {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('habiforge:fit2d'));
        setCameraPreset('reset');
        return;
      }
      if (lower === 'g') {
        e.preventDefault();
        toggleGrid();
        return;
      }
      if (lower === 'm') {
        e.preventDefault();
        toggleMeasurements();
        return;
      }
      if (lower === 'n') {
        e.preventDefault();
        toggleNoiseHeatmap();
        return;
      }
      if (lower === 'e') {
        e.preventDefault();
        toggleEmergencyMode();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    cinematicPhase,
    firstPersonMode,
    undo,
    redo,
    saveCurrentLayout,
    duplicateZones,
    copySelectedZones,
    pasteClipboardZones,
    shortcutsOpen,
    saveDialogOpen,
    openMenu,
    selectItem,
    addZone,
    selectedZoneIds.length,
    selectedKind,
    selectedId,
    nudgeSelectedZones,
    rotateSelectedZones,
    deleteZones,
    setCameraPreset,
    toggleGrid,
    toggleMeasurements,
    toggleNoiseHeatmap,
    toggleEmergencyMode,
  ]);

  useEffect(() => {
    if (!scoreAnimation || reduceMotion) {
      setDisplayedScore(validation.totalScore);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const duration = 600;
    const step = () => {
      const p = Math.min(1, (performance.now() - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplayedScore(
        Math.round(scoreAnimation.from + (scoreAnimation.to - scoreAnimation.from) * eased)
      );
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [scoreAnimation, validation.totalScore, reduceMotion]);

  const selectedZone =
    selectedKind === 'zone' ? layout.zones.find((z) => z.id === selectedId) : undefined;
  const selectedModule =
    selectedKind === 'module' ? layout.modules.find((m) => m.id === selectedId) : undefined;
  const selectedHatch =
    selectedKind === 'hatch' ? layout.hatches.find((h) => h.id === selectedId) : undefined;

  const groupedIssues = useMemo(() => {
    const filtered = validation.issues.filter((i) =>
      issueFilter === 'all' ? true : i.severity === issueFilter
    );
    const map = new Map<string, RuleGroup>();
    for (const item of filtered) {
      const key = `${item.severity}::${item.ruleName}`;
      const existing = map.get(key);
      if (existing) {
        existing.items.push(item);
      } else {
        map.set(key, {
          ruleName: item.ruleName,
          severity: item.severity,
          category: item.category,
          items: [item],
        });
      }
    }
    const rank: Record<IssueSeverity, number> = { critical: 0, warning: 1, pass: 2 };
    return Array.from(map.values()).sort((a, b) => rank[a.severity] - rank[b.severity]);
  }, [validation.issues, issueFilter]);

  const toggleRuleGroup = (ruleKey: string) => {
    setExpandedRules((prev) => ({ ...prev, [ruleKey]: !prev[ruleKey] }));
  };

  const handleIssueClick = (affectedIds: string[]) => {
    const z = layout.zones.find((item) => affectedIds.includes(item.id));
    if (z) {
      focusPosition(z.position, [z.id]);
      return;
    }
    const m = layout.modules.find((item) => affectedIds.includes(item.id));
    if (m) {
      focusPosition(m.position, [m.id]);
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify({ layout, validation }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${layout.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setOpenMenu(null);
  };

  const handleQuickSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveCurrentLayout(saveName || `${layout.name} (v${(layout.version || 1) + 1})`);
    setSaveDialogOpen(false);
    setSaveName('');
  };

  const handleDimensionChange = (zone: HabitatZone, axisIdx: 0 | 1 | 2, val: number) => {
    const nextDims: [number, number, number] = [...zone.dimensions] as [number, number, number];
    nextDims[axisIdx] = Math.max(0.5, Math.min(8, Number(val.toFixed(2))));
    updateZone(zone.id, { dimensions: nextDims });
  };

  const handlePositionChange = (zone: HabitatZone, axisIdx: 0 | 1 | 2, val: number) => {
    const nextPos: [number, number, number] = [...zone.position] as [number, number, number];
    nextPos[axisIdx] = Number(val.toFixed(2));
    updateZone(zone.id, { position: nextPos });
  };

  const handleRotateSelectedZone = () => {
    setEditorTool('rotate');
    rotateSelectedZones();
  };

  const autosavedLabel = useMemo(() => {
    if (!lastAutosavedAt) return null;
    try {
      const d = new Date(lastAutosavedAt);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return null;
    }
  }, [lastAutosavedAt]);

  const isCinematic = cinematicPhase !== 'idle';

  return (
    <div className="h-screen flex flex-col bg-[var(--bg)] text-[var(--text)] overflow-hidden">
      {/* 44px CAD Top Bar: logo, page tabs, mission name, Save (hidden during cinema sequence) */}
      {!isCinematic && (
        <header className="no-print h-[44px] px-4 bg-[var(--panel)] border-b border-[var(--line)] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-6 min-w-0">
            <button
              type="button"
              onClick={() => setScreen('landing')}
              className="text-[16px] font-semibold tracking-tight text-[var(--text)] hover:text-[var(--accent)] transition-colors whitespace-nowrap shrink-0"
            >
              HabiForge
            </button>

            <nav className="flex items-center gap-4 min-w-0">
              {EDITOR_NAV_TABS.map((tab) => {
                const isActive = tab.id === 'editor';
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setScreen(tab.id)}
                    className={`h-[44px] flex items-center border-b-2 text-[13px] transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'border-[var(--accent)] text-[var(--text)] font-medium'
                        : 'border-transparent text-[var(--muted)] hover:text-[var(--text)]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <span
              title={layout.name}
              className="text-[13px] text-[var(--muted)] truncate max-w-[200px]"
            >
              {layout.name}
            </span>
            {autosavedLabel && (
              <span className="text-[11px] font-mono tabular-nums text-[var(--muted)] whitespace-nowrap">
                Autosaved {autosavedLabel}
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                setSaveName(`${layout.name} v${(layout.version || 1) + 1}`);
                setSaveDialogOpen(true);
              }}
              className="px-4 py-1 h-7 rounded-[3px] bg-[var(--accent)] text-[var(--bg)] text-[12px] font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
            >
              Save
            </button>
          </div>
        </header>
      )}

      {/* Main 3-Pane CAD Workspace */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Left Sidebar (220px): Zone List + "Add" Menu for Modules */}
        {!isCinematic && leftOpen && (
          <aside className="w-[220px] bg-[var(--panel)] border-r border-[var(--line)] flex flex-col overflow-y-auto overflow-x-hidden shrink-0">
            <div
              ref={addMenuRef}
              className="px-4 py-2 border-b border-[var(--line)] flex items-center justify-between gap-2 relative"
            >
              <span className="text-[13px] font-semibold text-[var(--text)]">Zones</span>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenMenu(openMenu === 'add' ? null : 'add')}
                  title="Add habitat module"
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-[3px] border text-[12px] transition-colors ${
                    openMenu === 'add'
                      ? 'bg-[var(--bg)] border-[var(--accent)] text-[var(--accent)]'
                      : 'bg-[var(--bg)] border-[var(--line)] text-[var(--text)] hover:border-[var(--muted)]'
                  }`}
                >
                  <span>Add</span>
                  <ChevronDown className="w-3 h-3" />
                </button>

                {openMenu === 'add' && (
                  <div className="absolute right-0 mt-1 w-44 bg-[var(--panel)] border border-[var(--line)] rounded-[3px] py-1 z-40">
                    <div className="px-2 py-1 text-[12px] text-[var(--muted)]">Add Module</div>
                    {(
                      [
                        { shape: 'cylinder', label: 'Cylinder' },
                        { shape: 'node', label: 'Hub Node' },
                        { shape: 'docking_port', label: 'Dock Exit' },
                        { shape: 'life_support', label: 'ECLSS Unit' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.shape}
                        type="button"
                        onClick={() => {
                          addModule(m.shape);
                          setOpenMenu(null);
                        }}
                        className="w-full px-2 py-2 text-left text-[12px] text-[var(--text)] hover:bg-[var(--bg)] flex items-center justify-between"
                      >
                        <span>{m.label}</span>
                        <Plus className="w-3.5 h-3.5 text-[var(--muted)]" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="divide-y divide-[var(--line)]">
              {ALL_ZONE_TYPES.map((zt) => {
                const meta = ZONE_META[zt];
                const hidden = hiddenZoneTypes[zt];
                const keyIdx = ZONE_SHORTCUT_ORDER.indexOf(zt);
                const keyHint = keyIdx >= 0 ? keyIdx + 1 : null;
                return (
                  <div
                    key={zt}
                    draggable
                    onDragStart={(e) => {
                      setDragPaletteZoneType(zt);
                      e.dataTransfer.setData('text/plain', zt);
                      e.dataTransfer.effectAllowed = 'copy';
                    }}
                    onDragEnd={() => setDragPaletteZoneType(null)}
                    title={`Drag onto 2D plan or click to add ${meta.label} (Shortcut: ${keyHint})`}
                    className="px-3 py-2 flex items-center justify-between gap-1.5 cursor-grab active:cursor-grabbing hover:bg-[var(--bg)]/60 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => addZone(zt)}
                      className="flex items-center gap-2 text-left flex-1 min-w-0 hover:text-[var(--accent)] text-[var(--text)] transition-colors"
                    >
                      <span
                        className="w-2 h-2 rounded-[2px] shrink-0"
                        style={{ backgroundColor: meta.color }}
                      />
                      <span className="text-[13px] truncate">{meta.shortLabel}</span>
                    </button>
                    <div className="flex items-center gap-1 shrink-0">
                      {keyHint && (
                        <span className="text-[10px] font-mono tabular-nums text-[var(--muted)] border border-[var(--line)] px-1 rounded-[2px]">
                          {keyHint}
                        </span>
                      )}
                      <span className="text-[11px] font-mono tabular-nums text-[var(--muted)]">
                        {meta.ncLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() => addZone(zt)}
                        title={`Add ${meta.shortLabel}`}
                        className="p-1 rounded-[3px] text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--bg)]"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleZoneVisibility(zt)}
                        title={hidden ? `Show ${meta.shortLabel}` : `Hide ${meta.shortLabel}`}
                        className="p-1 rounded-[3px] text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--bg)]"
                      >
                        {hidden ? (
                          <EyeOff className="w-3.5 h-3.5 opacity-50" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}

              <div className="px-3 py-2 flex items-center justify-between gap-2 text-[var(--muted)]">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2 h-2 rounded-[2px] shrink-0"
                    style={{ backgroundColor: EXIT_HATCH_COLOR }}
                  />
                  <span className="text-[13px] truncate">Exits</span>
                </div>
                <span className="text-[12px] shrink-0">Egress</span>
              </div>
            </div>

            <div className="mt-auto p-4 border-t border-[var(--line)] text-[12px] text-[var(--muted)] leading-relaxed">
              Drag any zone onto the 2D plan or press <span className="font-mono text-[var(--text)]">1–7</span>. Press{' '}
              <span className="font-mono text-[var(--text)]">?</span> for shortcuts.
            </div>
          </aside>
        )}

        {/* Center Viewport + Floating Tool Strip + Bottom Issues Bar */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0 relative">
          <div className="flex-1 min-h-0 relative flex">
            {isCinematic || firstPersonMode ? (
              <Habitat3DViewport />
            ) : (
              <>
                {viewMode === '3d' && <Habitat3DViewport />}
                {viewMode === '2d' && <Habitat2DPlan />}
                {viewMode === 'split' && (
                  <div className="w-full h-full flex divide-x divide-[var(--line)] min-w-0 min-h-0">
                    <div className="flex-[1.45] min-w-0 min-h-0">
                      <Habitat2DPlan />
                    </div>
                    <div className="flex-1 min-w-0 min-h-0">
                      <Habitat3DViewport />
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Small Floating Tool Strip: Select, Move, Rotate, Undo, Redo + View & Simulate Menus */}
            {!firstPersonMode && !isCinematic && (
              <div
                ref={stripMenuRef}
                className="absolute top-2 left-2 z-20 bg-[var(--panel)] border border-[var(--line)] rounded-[3px] p-1 flex items-center gap-1"
              >
                <button
                  type="button"
                  onClick={() => setEditorTool('select')}
                  title="Select tool"
                  className={`p-1.5 rounded-[3px] transition-colors ${
                    editorTool === 'select'
                      ? 'bg-[var(--bg)] text-[var(--accent)]'
                      : 'text-[var(--muted)] hover:text-[var(--text)]'
                  }`}
                >
                  <MousePointer2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setEditorTool('move')}
                  title="Move zone (drag on deck)"
                  className={`p-1.5 rounded-[3px] transition-colors ${
                    editorTool === 'move'
                      ? 'bg-[var(--bg)] text-[var(--accent)]'
                      : 'text-[var(--muted)] hover:text-[var(--text)]'
                  }`}
                >
                  <Move className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleRotateSelectedZone}
                  title="Rotate 90° (click zone)"
                  className={`p-1.5 rounded-[3px] transition-colors ${
                    editorTool === 'rotate'
                      ? 'bg-[var(--bg)] text-[var(--accent)]'
                      : 'text-[var(--muted)] hover:text-[var(--text)]'
                  }`}
                >
                  <RotateCw className="w-3.5 h-3.5" />
                </button>

                <span className="h-4 w-[1px] bg-[var(--line)] mx-1" />

                <button
                  type="button"
                  onClick={undo}
                  disabled={history.length === 0}
                  title="Undo"
                  className="p-1.5 rounded-[3px] text-[var(--muted)] hover:text-[var(--text)] disabled:opacity-35 transition-colors"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={redo}
                  disabled={future.length === 0}
                  title="Redo"
                  className="p-1.5 rounded-[3px] text-[var(--muted)] hover:text-[var(--text)] disabled:opacity-35 transition-colors"
                >
                  <Redo2 className="w-3.5 h-3.5" />
                </button>

                <span className="h-4 w-[1px] bg-[var(--line)] mx-1" />

                {(
                  [
                    { id: '2d', label: '2D' },
                    { id: 'split', label: '2D+3D' },
                    { id: '3d', label: '3D' },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setViewMode(mode.id)}
                    className={`px-2 py-1 rounded-[3px] text-[12px] transition-colors whitespace-nowrap ${
                      viewMode === mode.id
                        ? 'bg-[var(--bg)] text-[var(--accent)] border border-[var(--line)]'
                        : 'text-[var(--muted)] hover:text-[var(--text)] border border-transparent'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => {
                    window.dispatchEvent(new CustomEvent('habiforge:fit2d'));
                    setCameraPreset('reset');
                  }}
                  title="Fit to screen (F)"
                  className="p-1.5 rounded-[3px] text-[var(--muted)] hover:text-[var(--text)] transition-colors"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>

                <span className="h-4 w-[1px] bg-[var(--line)] mx-0.5" />

                <button
                  type="button"
                  onClick={toggleGrid}
                  title="Toggle Grid (G)"
                  className={`px-1.5 py-1 rounded-[3px] text-[11px] font-mono transition-colors ${
                    showGrid
                      ? 'bg-[var(--bg)] text-[var(--accent)]'
                      : 'text-[var(--muted)] hover:text-[var(--text)]'
                  }`}
                >
                  G
                </button>
                <button
                  type="button"
                  onClick={toggleMeasurements}
                  title="Toggle Measurements (M)"
                  className={`px-1.5 py-1 rounded-[3px] text-[11px] font-mono transition-colors ${
                    showMeasurements
                      ? 'bg-[var(--bg)] text-[var(--accent)]'
                      : 'text-[var(--muted)] hover:text-[var(--text)]'
                  }`}
                >
                  M
                </button>
                <button
                  type="button"
                  onClick={toggleNoiseHeatmap}
                  title="Toggle Noise Map (N)"
                  className={`px-1.5 py-1 rounded-[3px] text-[11px] font-mono transition-colors ${
                    noiseHeatmap
                      ? 'bg-[var(--bg)] text-[var(--accent)]'
                      : 'text-[var(--muted)] hover:text-[var(--text)]'
                  }`}
                >
                  N
                </button>
                <button
                  type="button"
                  onClick={toggleEmergencyMode}
                  title="Toggle Exit Paths (E)"
                  className={`px-1.5 py-1 rounded-[3px] text-[11px] font-mono transition-colors ${
                    emergencyMode
                      ? 'bg-[var(--bg)] text-[var(--danger)]'
                      : 'text-[var(--muted)] hover:text-[var(--text)]'
                  }`}
                >
                  E
                </button>

                <span className="h-4 w-[1px] bg-[var(--line)] mx-0.5" />

                {/* Starter Templates Menu */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setOpenMenu(openMenu === 'templates' ? null : 'templates')}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-[3px] text-[12px] transition-colors whitespace-nowrap ${
                      openMenu === 'templates'
                        ? 'bg-[var(--bg)] text-[var(--accent)]'
                        : 'text-[var(--text)] hover:bg-[var(--bg)]'
                    }`}
                  >
                    <span>Templates</span>
                    <ChevronDown className="w-3 h-3 text-[var(--muted)]" />
                  </button>

                  {openMenu === 'templates' && (
                    <div className="absolute left-0 mt-2 w-72 bg-[var(--panel)] border border-[var(--line)] rounded-[3px] py-1 z-40">
                      <div className="px-3 py-1.5 text-[11px] text-[var(--muted)] border-b border-[var(--line)]">
                        Starter Habitat Templates
                      </div>
                      {STARTER_TEMPLATES.map((tpl) => (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => {
                            applyStarterTemplate(tpl.id);
                            setOpenMenu(null);
                          }}
                          className="w-full px-3 py-2 text-left hover:bg-[var(--bg)] border-b border-[var(--line)] last:border-b-0 space-y-0.5"
                        >
                          <div className="text-[12px] font-medium text-[var(--text)]">
                            {tpl.name}
                          </div>
                          <div className="text-[11px] text-[var(--muted)] leading-snug">
                            {tpl.summary}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={runOptimizer}
                  title="Auto-arrange zones with live preview"
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-[3px] text-[12px] transition-colors whitespace-nowrap ${
                    optimizerOpen
                      ? 'bg-[var(--bg)] text-[var(--accent)] border border-[var(--accent)]'
                      : 'text-[var(--accent)] hover:bg-[var(--bg)] border border-transparent'
                  }`}
                >
                  <Sparkles className="w-3 h-3" />
                  <span>Auto-arrange</span>
                </button>

                <button
                  type="button"
                  onClick={() => startCinematicEnter()}
                  title="Cinematic approach and docking hatch entry inside station"
                  className="px-2 py-1 rounded-[3px] text-[12px] font-medium text-[var(--text)] hover:bg-[var(--bg)] border border-[var(--line)] transition-colors whitespace-nowrap"
                >
                  Enter
                </button>

                <span className="h-4 w-[1px] bg-[var(--line)] mx-0.5" />

                {/* View Menu */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setOpenMenu(openMenu === 'view' ? null : 'view')}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-[3px] text-[12px] transition-colors whitespace-nowrap ${
                      openMenu === 'view'
                        ? 'bg-[var(--bg)] text-[var(--accent)]'
                        : 'text-[var(--text)] hover:bg-[var(--bg)]'
                    }`}
                  >
                    <span>View</span>
                    <ChevronDown className="w-3 h-3 text-[var(--muted)]" />
                  </button>

                  {openMenu === 'view' && (
                    <div className="absolute left-0 mt-2 w-56 bg-[var(--panel)] border border-[var(--line)] rounded-[3px] py-1 z-40">
                      <div className="px-4 py-1 text-[12px] text-[var(--muted)]">Viewport</div>
                      {(
                        [
                          { id: '3d', label: '3D View' },
                          { id: 'split', label: 'Split 3D / 2D' },
                          { id: '2d', label: '2D Plan' },
                        ] as const
                      ).map((v) => (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => {
                            setViewMode(v.id);
                            setOpenMenu(null);
                          }}
                          className="w-full px-4 py-2 text-left text-[12px] text-[var(--text)] hover:bg-[var(--bg)] flex items-center justify-between"
                        >
                          <span>{v.label}</span>
                          {viewMode === v.id && <Check className="w-3.5 h-3.5 text-[var(--accent)]" />}
                        </button>
                      ))}

                      <div className="my-1 border-t border-[var(--line)]" />
                      <div className="px-4 py-1 text-[12px] text-[var(--muted)]">Camera</div>
                      {(
                        [
                          { id: 'perspective', label: 'Perspective' },
                          { id: 'front', label: 'Front View' },
                          { id: 'side', label: 'Side View' },
                          { id: 'orthographic', label: 'Orthographic' },
                          { id: 'top', label: 'Top View' },
                          { id: 'reset', label: 'Reset Camera' },
                        ] as const
                      ).map((cam) => (
                        <button
                          key={cam.id}
                          type="button"
                          onClick={() => {
                            setCameraPreset(cam.id);
                            setOpenMenu(null);
                          }}
                          className="w-full px-4 py-2 text-left text-[12px] text-[var(--text)] hover:bg-[var(--bg)] flex items-center justify-between"
                        >
                          <span>{cam.label}</span>
                          {cameraPreset === cam.id && cam.id !== 'reset' && (
                            <Check className="w-3.5 h-3.5 text-[var(--accent)]" />
                          )}
                        </button>
                      ))}

                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          if (firstPersonMode) startCinematicExit();
                          else startCinematicEnter();
                        }}
                        className="w-full px-4 py-2 text-left text-[12px] text-[var(--accent)] hover:bg-[var(--bg)] flex items-center justify-between"
                      >
                        <span>{firstPersonMode ? 'Exit Habitat' : 'Enter Habitat (Walk / 6-DOF)'}</span>
                      </button>

                      <div className="px-4 py-1.5 flex items-center justify-between gap-2 text-[12px]">
                        <span className="text-[var(--muted)]">FOV</span>
                        <div className="flex items-center gap-1">
                          {[60, 70, 80].map((fov) => (
                            <button
                              key={fov}
                              type="button"
                              onClick={() => setCameraFov(fov)}
                              className={`px-1.5 py-0.5 rounded-[3px] font-mono tabular-nums text-[11px] border ${
                                cameraFov === fov
                                  ? 'bg-[var(--bg)] border-[var(--accent)] text-[var(--accent)]'
                                  : 'bg-transparent border-[var(--line)] text-[var(--muted)] hover:text-[var(--text)]'
                              }`}
                            >
                              {fov}°
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="my-1 border-t border-[var(--line)]" />
                      <div className="px-4 py-1 text-[12px] text-[var(--muted)]">Display &amp; Panels</div>

                      {[
                        { label: 'Cutaway Hull', active: cutawayView, onClick: toggleCutawayView },
                        { label: '1.7 m Astronaut', active: showAstronaut, onClick: toggleAstronaut },
                        { label: 'Snap 0.25 m', active: snapEnabled, onClick: toggleSnap },
                        { label: 'Editing Grid', active: showGrid, onClick: toggleGrid },
                        { label: 'Hover Labels', active: showLabels, onClick: toggleLabels },
                        { label: 'Dimensions', active: showMeasurements, onClick: toggleMeasurements },
                        { label: 'Exploded View', active: explodedView, onClick: toggleExplodedView },
                        { label: 'Reduce Motion', active: reduceMotion, onClick: toggleReduceMotion },
                        {
                          label: 'Zones Panel',
                          active: leftOpen,
                          onClick: () => setLeftOpen((v) => !v),
                        },
                        {
                          label: 'Inspector Panel',
                          active: rightOpen,
                          onClick: () => setRightOpen((v) => !v),
                        },
                      ].map((item) => (
                        <button
                          key={item.label}
                          type="button"
                          onClick={item.onClick}
                          className="w-full px-4 py-2 text-left text-[12px] text-[var(--text)] hover:bg-[var(--bg)] flex items-center justify-between"
                        >
                          <span>{item.label}</span>
                          {item.active && <Check className="w-3.5 h-3.5 text-[var(--accent)]" />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Simulate Menu */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setOpenMenu(openMenu === 'simulate' ? null : 'simulate')}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-[3px] text-[12px] transition-colors whitespace-nowrap ${
                      openMenu === 'simulate' || noiseHeatmap || emergencyMode || activeSimTool
                        ? 'bg-[var(--bg)] text-[var(--accent)]'
                        : 'text-[var(--text)] hover:bg-[var(--bg)]'
                    }`}
                  >
                    <span>Simulate</span>
                    <ChevronDown className="w-3 h-3 text-[var(--muted)]" />
                  </button>

                  {openMenu === 'simulate' && (
                    <div className="absolute left-0 mt-2 w-60 bg-[var(--panel)] border border-[var(--line)] rounded-[3px] py-1 z-40">
                      <div className="px-4 py-1 text-[12px] text-[var(--muted)]">Checks</div>
                      {(
                        [
                          { id: 'hatch_failure', label: 'Hatch failure test' },
                          { id: 'crew_day', label: 'Crew day simulation' },
                          { id: 'emergency_drill', label: 'Emergency drill' },
                          { id: 'stress_test', label: 'Mission stress test' },
                          { id: 'body_clearance', label: 'Body clearance check' },
                        ] as const
                      ).map((tool) => (
                        <button
                          key={tool.id}
                          type="button"
                          onClick={() => {
                            setActiveSimTool(activeSimTool === tool.id ? null : tool.id);
                            setOpenMenu(null);
                          }}
                          className="w-full px-4 py-2 text-left text-[12px] text-[var(--text)] hover:bg-[var(--bg)] flex items-center justify-between"
                        >
                          <span>{tool.label}</span>
                          {activeSimTool === tool.id && (
                            <Check className="w-3.5 h-3.5 text-[var(--accent)]" />
                          )}
                        </button>
                      ))}
                      <div className="my-1 border-t border-[var(--line)]" />
                      <button
                        type="button"
                        onClick={toggleNoiseHeatmap}
                        className="w-full px-4 py-2 text-left text-[12px] text-[var(--text)] hover:bg-[var(--bg)] flex items-center justify-between"
                      >
                        <span>Acoustic noise map</span>
                        {noiseHeatmap && <Check className="w-3.5 h-3.5 text-[var(--accent)]" />}
                      </button>
                      <button
                        type="button"
                        onClick={toggleEmergencyMode}
                        className="w-full px-4 py-2 text-left text-[12px] text-[var(--text)] hover:bg-[var(--bg)] flex items-center justify-between"
                      >
                        <span>Emergency egress flow</span>
                        {emergencyMode && <Check className="w-3.5 h-3.5 text-[var(--danger)]" />}
                      </button>
                      <div className="my-1 border-t border-[var(--line)]" />
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          runOptimizer();
                        }}
                        className="w-full px-4 py-2 text-left text-[12px] text-[var(--accent)] hover:bg-[var(--bg)]"
                      >
                        Auto-arrange
                      </button>
                      <button
                        type="button"
                        onClick={handleExportJson}
                        className="w-full px-4 py-2 text-left text-[12px] text-[var(--text)] hover:bg-[var(--bg)]"
                      >
                        Export JSON
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          setScreen('report');
                        }}
                        className="w-full px-4 py-2 text-left text-[12px] text-[var(--text)] hover:bg-[var(--bg)]"
                      >
                        Engineering report
                      </button>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setShortcutsOpen(true)}
                  title="Keyboard shortcuts (?)"
                  className="p-1.5 rounded-[3px] text-[var(--muted)] hover:text-[var(--text)] transition-colors"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Stage 3 Preliminary Simulation Drawer */}
            {!firstPersonMode && !isCinematic && activeSimTool && !optimizerOpen && (
              <div className="absolute top-2 right-2 z-20 flex max-h-[calc(100%-16px)]">
                <SimulationChecksDrawer />
              </div>
            )}

            {/* Auto-arrange Drawer */}
            {!isCinematic && optimizerOpen && (
              <div className="absolute top-2 right-2 z-20 w-[280px] max-w-[calc(100%-16px)] bg-[var(--panel)] border border-[var(--line)] rounded-[3px] overflow-hidden">
                <div className="px-4 py-2 border-b border-[var(--line)] flex items-center justify-between">
                  <h3 className="text-[13px] font-semibold text-[var(--text)]">Auto-arrange</h3>
                  <button
                    type="button"
                    onClick={closeOptimizer}
                    title="Close"
                    className="p-1 text-[var(--muted)] hover:text-[var(--text)]"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="divide-y divide-[var(--line)] max-h-[60vh] overflow-y-auto">
                  {optimizationCandidates.length === 0 ? (
                    <div className="p-4 text-[12px] text-[var(--muted)]">
                      No higher-scoring valid swaps or moves found. Score:{' '}
                      <span className="font-mono tabular-nums text-[var(--text)]">
                        {validation.totalScore}/100
                      </span>
                    </div>
                  ) : (
                    optimizationCandidates.map((cand) => {
                      const isPreview = previewCandidateId === cand.id;
                      return (
                        <div
                          key={cand.id}
                          onMouseEnter={() => setPreviewCandidate(cand.id)}
                          onClick={() => setPreviewCandidate(cand.id)}
                          className={`p-4 cursor-pointer transition-colors ${
                            isPreview ? 'bg-[var(--bg)]' : 'hover:bg-[var(--bg)]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-[13px] font-medium text-[var(--text)]">
                              {cand.title}
                            </span>
                            <span className="text-[12px] font-mono tabular-nums text-[var(--accent)] shrink-0">
                              {cand.previousScore} → {cand.newScore}
                            </span>
                          </div>
                          <p className="text-[12px] text-[var(--muted)] mt-2 leading-relaxed">
                            {cand.reason}
                          </p>
                          <div className="mt-2 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                acceptOptimization(cand.id);
                              }}
                              className="flex-1 py-1.5 bg-[var(--accent)] text-[var(--bg)] font-semibold text-[12px] rounded-[3px] hover:opacity-90"
                            >
                              Apply
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                closeOptimizer();
                              }}
                              className="px-3 py-1.5 bg-[var(--bg)] border border-[var(--line)] text-[var(--muted)] hover:text-[var(--text)] text-[12px] rounded-[3px]"
                            >
                              Dismiss
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Bottom Collapsed Issues Bar -> Compact Table Grouped by Rule */}
          {!isCinematic && (
            <div className="bg-[var(--panel)] border-t border-[var(--line)] shrink-0">
            <div className="h-8 px-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                <button
                  type="button"
                  onClick={() => setIssuesOpen(!issuesOpen)}
                  className="inline-flex items-center gap-2 text-[12px] font-semibold text-[var(--text)] hover:text-[var(--accent)] whitespace-nowrap"
                >
                  {issuesOpen ? (
                    <ChevronDown className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronUp className="w-3.5 h-3.5" />
                  )}
                  <span>Issues</span>
                </button>
                <span className="text-[12px] text-[var(--muted)] whitespace-nowrap">
                  <span className="font-mono tabular-nums text-[var(--danger)]">
                    {validation.criticalCount}
                  </span>{' '}
                  critical ·{' '}
                  <span className="font-mono tabular-nums text-[var(--warning)]">
                    {validation.warningCount}
                  </span>{' '}
                  warning ·{' '}
                  <span className="font-mono tabular-nums text-[var(--text)]">
                    {validation.passedCount}
                  </span>{' '}
                  passed
                </span>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {(['all', 'critical', 'warning', 'pass'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => {
                      setIssueFilter(f);
                      setIssuesOpen(true);
                    }}
                    className={`px-2 py-1 text-[12px] rounded-[3px] capitalize whitespace-nowrap ${
                      issueFilter === f
                        ? 'bg-[var(--bg)] text-[var(--accent)] border border-[var(--line)]'
                        : 'text-[var(--muted)] hover:text-[var(--text)]'
                    }`}
                  >
                    {f === 'pass' ? 'Passed' : f}
                  </button>
                ))}
              </div>
            </div>

            {issuesOpen && (
              <div className="max-h-48 overflow-y-auto border-t border-[var(--line)]">
                {groupedIssues.length === 0 ? (
                  <div className="px-4 py-4 text-[12px] text-[var(--muted)]">
                    No checks match the selected filter.
                  </div>
                ) : (
                  <table className="w-full border-collapse text-left text-[12px]">
                    <thead className="bg-[var(--bg)] border-b border-[var(--line)] text-[var(--muted)] sticky top-0">
                      <tr>
                        <th className="py-1.5 px-4 font-medium">Rule</th>
                        <th className="py-1.5 px-4 font-medium w-32">Category</th>
                        <th className="py-1.5 px-4 font-medium text-right w-20">Count</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--line)]">
                      {groupedIssues.map((group) => {
                        const groupKey = `${group.severity}::${group.ruleName}`;
                        const isExpanded = Boolean(expandedRules[groupKey]);
                        return (
                          <React.Fragment key={groupKey}>
                            <tr
                              onClick={() => toggleRuleGroup(groupKey)}
                              className="cursor-pointer hover:bg-[var(--bg)] transition-colors"
                            >
                              <td className="py-2 px-4">
                                <div className="flex items-center gap-2 min-w-0">
                                  {isExpanded ? (
                                    <ChevronDown className="w-3.5 h-3.5 text-[var(--muted)] shrink-0" />
                                  ) : (
                                    <ChevronRight className="w-3.5 h-3.5 text-[var(--muted)] shrink-0" />
                                  )}
                                  {group.severity === 'critical' ? (
                                    <ShieldAlert className="w-3.5 h-3.5 text-[var(--danger)] shrink-0" />
                                  ) : group.severity === 'warning' ? (
                                    <AlertTriangle className="w-3.5 h-3.5 text-[var(--warning)] shrink-0" />
                                  ) : (
                                    <CheckCircle2 className="w-3.5 h-3.5 text-[var(--muted)] shrink-0" />
                                  )}
                                  <span className="font-medium text-[var(--text)] truncate">
                                    {group.ruleName}
                                  </span>
                                </div>
                              </td>
                              <td className="py-2 px-4 text-[var(--muted)] capitalize">
                                {group.category}
                              </td>
                              <td className="py-2 px-4 text-right font-mono tabular-nums text-[var(--text)]">
                                {group.items.length}
                              </td>
                            </tr>

                            {isExpanded && (
                              <tr>
                                <td colSpan={3} className="p-0 bg-[var(--bg)]">
                                  <div className="divide-y divide-[var(--line)]">
                                    {group.items.map((issue) => (
                                      <button
                                        key={issue.id}
                                        type="button"
                                        onClick={() => handleIssueClick(issue.affectedIds)}
                                        className="w-full text-left pl-10 pr-4 py-2 hover:bg-[var(--panel)] transition-colors flex items-start justify-between gap-4"
                                      >
                                        <div className="min-w-0 flex-1 space-y-1">
                                          <p className="text-[12px] text-[var(--text)]">
                                            {issue.reason}
                                          </p>
                                          {issue.severity !== 'pass' && (
                                            <p className="text-[12px] text-[var(--accent)]">
                                              Fix: {issue.suggestedFix}
                                            </p>
                                          )}
                                        </div>
                                        <div className="text-right font-mono tabular-nums text-[12px] shrink-0">
                                          <div className="text-[var(--text)]">
                                            {issue.measuredValue}
                                          </div>
                                          <div className="text-[var(--muted)]">{issue.limit}</div>
                                        </div>
                                      </button>
                                    ))}
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </div>
          )}
        </div>

        {/* Right Sidebar (280px): Score + Categories + Properties */}
        {!isCinematic && rightOpen && (
          <aside className="w-[280px] bg-[var(--panel)] border-l border-[var(--line)] flex flex-col overflow-y-auto overflow-x-hidden shrink-0">
            {/* Score & Categories */}
            <div className="p-4 border-b border-[var(--line)] space-y-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] text-[var(--muted)]">Layout Score</span>
                  <button
                    type="button"
                    onClick={runOptimizer}
                    className="text-[12px] text-[var(--accent)] hover:underline"
                  >
                    Auto-arrange
                  </button>
                </div>
                <div className="flex items-baseline gap-2 mt-2 flex-wrap">
                  <span
                    className={`text-[28px] leading-none font-mono font-semibold tabular-nums ${
                      validation.cappedByCriticalSafety
                        ? 'text-[var(--danger)]'
                        : validation.warningCount > 0 && displayedScore < 75
                        ? 'text-[var(--warning)]'
                        : 'text-[var(--text)]'
                    }`}
                  >
                    {displayedScore}
                  </span>
                  <span className="text-[12px] font-mono tabular-nums text-[var(--muted)]">
                    / 100
                  </span>
                  {validation.cappedByCriticalSafety && (
                    <span className="text-[12px] text-[var(--danger)]">Capped at 50</span>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                {(
                  [
                    { label: 'Safety', val: validation.categoryScores.safety, max: 35 },
                    {
                      label: 'Space Efficiency',
                      val: validation.categoryScores.spaceEfficiency,
                      max: 25,
                    },
                    { label: 'Crew Comfort', val: validation.categoryScores.crewComfort, max: 20 },
                    {
                      label: 'Accessibility',
                      val: validation.categoryScores.accessibility,
                      max: 10,
                    },
                    {
                      label: 'Functional Flow',
                      val: validation.categoryScores.functionalArrangement,
                      max: 10,
                    },
                  ] as const
                ).map((cat) => (
                  <div key={cat.label} className="space-y-1">
                    <div className="flex justify-between text-[12px]">
                      <span className="text-[var(--text)]">{cat.label}</span>
                      <span className="font-mono tabular-nums text-[var(--muted)]">
                        {cat.val}/{cat.max}
                      </span>
                    </div>
                    <div className="h-1 bg-[var(--line)] rounded-[3px] overflow-hidden">
                      <div
                        className="h-full bg-[var(--accent)] transition-all duration-300"
                        style={{ width: `${(cat.val / cat.max) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[var(--line)] text-[12px]">
                <span className="text-[var(--muted)]">NHV / Crew</span>
                <span className="font-mono tabular-nums text-[var(--text)]">
                  {validation.volumeStats.volumePerCrew.toFixed(1)} /{' '}
                  {validation.volumeStats.targetVolumePerCrew.toFixed(1)} m³
                </span>
              </div>

              {validation.issues.some((i) => i.severity !== 'pass') && (
                <div className="pt-2 border-t border-[var(--line)] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] text-[var(--muted)]">Suggestions</span>
                    <button
                      type="button"
                      onClick={() => setIssuesOpen(true)}
                      className="text-[11px] text-[var(--accent)] hover:underline"
                    >
                      View all ({validation.criticalCount + validation.warningCount})
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {validation.issues
                      .filter((i) => i.severity !== 'pass')
                      .slice(0, 2)
                      .map((issue) => (
                        <button
                          key={`sug-${issue.id}`}
                          type="button"
                          onClick={() => handleIssueClick(issue.affectedIds)}
                          className="w-full text-left p-2 rounded-[3px] bg-[var(--bg)] border border-[var(--line)] hover:border-[var(--accent)] transition-colors space-y-0.5"
                        >
                          <div className="text-[11px] font-medium text-[var(--text)] flex items-center gap-1.5">
                            <span
                              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                issue.severity === 'critical'
                                  ? 'bg-[var(--danger)]'
                                  : 'bg-[var(--warning)]'
                              }`}
                            />
                            <span className="truncate">{issue.ruleName}</span>
                          </div>
                          <p className="text-[11px] text-[var(--muted)] line-clamp-2 leading-snug">
                            {issue.suggestedFix}
                          </p>
                        </button>
                      ))}
                  </div>
                </div>
              )}
            </div>

            {/* Properties Inspector */}
            <div className="p-4 flex-1 space-y-4">
              <div className="text-[13px] font-semibold text-[var(--text)]">Properties</div>

              {selectedZoneIds.length > 1 ? (
                (() => {
                  const selList = layout.zones.filter((z) => selectedZoneIds.includes(z.id));
                  const allLocked = selList.every((z) => Boolean(z.locked));
                  const totalVol = selList.reduce((acc, z) => acc + z.volume, 0);
                  return (
                    <div className="space-y-4 text-[12px]">
                      <div className="flex items-center justify-between pb-2 border-b border-[var(--line)]">
                        <span className="text-[13px] font-medium text-[var(--text)]">
                          {selList.length} zones selected
                        </span>
                        <span className="font-mono tabular-nums text-[var(--muted)]">
                          {totalVol.toFixed(1)} m³
                        </span>
                      </div>

                      <div className="space-y-1 max-h-36 overflow-y-auto">
                        {selList.map((z) => (
                          <div
                            key={z.id}
                            className="flex items-center justify-between py-1 px-2 bg-[var(--bg)] border border-[var(--line)] rounded-[3px]"
                          >
                            <span className="truncate text-[var(--text)]">{z.name}</span>
                            {z.locked && <Lock className="w-3 h-3 text-[var(--accent)] shrink-0" />}
                          </div>
                        ))}
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => duplicateZones()}
                          className="py-1.5 px-2 bg-[var(--bg)] border border-[var(--line)] hover:border-[var(--muted)] rounded-[3px] text-[var(--text)] inline-flex items-center justify-center gap-1.5"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>Duplicate</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => rotateSelectedZones()}
                          className="py-1.5 px-2 bg-[var(--bg)] border border-[var(--line)] hover:border-[var(--muted)] rounded-[3px] text-[var(--text)] inline-flex items-center justify-center gap-1.5"
                        >
                          <RotateCw className="w-3.5 h-3.5" />
                          <span>Rotate 90°</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleZonesLock()}
                          className="py-1.5 px-2 bg-[var(--bg)] border border-[var(--line)] hover:border-[var(--muted)] rounded-[3px] text-[var(--text)] inline-flex items-center justify-center gap-1.5"
                        >
                          {allLocked ? (
                            <Unlock className="w-3.5 h-3.5 text-[var(--accent)]" />
                          ) : (
                            <Lock className="w-3.5 h-3.5" />
                          )}
                          <span>{allLocked ? 'Unlock' : 'Lock'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteZones()}
                          className="py-1.5 px-2 bg-[var(--bg)] border border-[var(--line)] hover:border-[var(--danger)] rounded-[3px] text-[var(--danger)] inline-flex items-center justify-center gap-1.5"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  );
                })()
              ) : selectedZone ? (
                <div className="space-y-4 text-[12px]">
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--line)]">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2 h-2 rounded-[2px] shrink-0"
                        style={{ backgroundColor: ZONE_META[selectedZone.type].color }}
                      />
                      <span className="text-[13px] font-medium text-[var(--text)] truncate">
                        {selectedZone.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleZonesLock([selectedZone.id])}
                        title={selectedZone.locked ? 'Unlock Zone' : 'Lock Zone'}
                        className={`p-1 rounded-[3px] ${
                          selectedZone.locked
                            ? 'text-[var(--accent)] bg-[var(--bg)]'
                            : 'text-[var(--muted)] hover:text-[var(--text)]'
                        }`}
                      >
                        {selectedZone.locked ? (
                          <Lock className="w-3.5 h-3.5" />
                        ) : (
                          <Unlock className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => duplicateZones([selectedZone.id])}
                        title="Duplicate Zone (Ctrl+D)"
                        className="p-1 text-[var(--muted)] hover:text-[var(--text)]"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteZones([selectedZone.id])}
                        disabled={Boolean(selectedZone.locked)}
                        title="Delete Zone (Del)"
                        className="p-1 text-[var(--muted)] hover:text-[var(--danger)] disabled:opacity-35"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[12px] text-[var(--muted)] mb-2">
                      Parent Module
                    </label>
                    <select
                      value={selectedZone.moduleId}
                      disabled={Boolean(selectedZone.locked)}
                      onChange={(e) => {
                        const mod = layout.modules.find((m) => m.id === e.target.value);
                        if (mod) {
                          updateZone(selectedZone.id, {
                            moduleId: mod.id,
                            position: [
                              mod.position[0],
                              mod.position[1],
                              mod.position[2] + mod.radius * 0.5,
                            ],
                            rotation: [0, mod.rotation[1] || 0, 0],
                          });
                        }
                      }}
                      className="w-full px-2 py-1.5 bg-[var(--bg)] border border-[var(--line)] rounded-[3px] text-[12px] text-[var(--text)] disabled:opacity-50 focus:outline-none focus:border-[var(--accent)]"
                    >
                      {layout.modules.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <div className="text-[12px] text-[var(--muted)] mb-2">Position (m)</div>
                    <div className="grid grid-cols-3 gap-2">
                      {(['X', 'Y', 'Z'] as const).map((axis, idx) => (
                        <label key={axis} className="block">
                          <span className="text-[12px] text-[var(--muted)]">{axis}</span>
                          <input
                            type="number"
                            disabled={Boolean(selectedZone.locked)}
                            step={snapEnabled ? 0.25 : 0.1}
                            value={selectedZone.position[idx as 0 | 1 | 2]}
                            onChange={(e) =>
                              handlePositionChange(
                                selectedZone,
                                idx as 0 | 1 | 2,
                                parseFloat(e.target.value || '0')
                              )
                            }
                            className="w-full mt-1 px-2 py-1 bg-[var(--bg)] border border-[var(--line)] rounded-[3px] font-mono tabular-nums text-[12px] text-[var(--text)] disabled:opacity-50 focus:outline-none focus:border-[var(--accent)]"
                          />
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[12px] text-[var(--muted)] mb-2">
                      Dimensions L × H × W (m)
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {(['L', 'H', 'W'] as const).map((dimLabel, idx) => (
                        <label key={dimLabel} className="block">
                          <span className="text-[12px] text-[var(--muted)]">{dimLabel}</span>
                          <input
                            type="number"
                            disabled={Boolean(selectedZone.locked)}
                            min={0.5}
                            max={8}
                            step={0.1}
                            value={selectedZone.dimensions[idx as 0 | 1 | 2]}
                            onChange={(e) =>
                              handleDimensionChange(
                                selectedZone,
                                idx as 0 | 1 | 2,
                                parseFloat(e.target.value || '1')
                              )
                            }
                            className="w-full mt-1 px-2 py-1 bg-[var(--bg)] border border-[var(--line)] rounded-[3px] font-mono tabular-nums text-[12px] text-[var(--text)] disabled:opacity-50 focus:outline-none focus:border-[var(--accent)]"
                          />
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-[var(--line)]">
                    <span className="text-[var(--muted)]">Volume &amp; Noise</span>
                    <span className="font-mono tabular-nums text-[var(--text)]">
                      {selectedZone.volume.toFixed(2)} m³ · {ZONE_META[selectedZone.type].ncLabel}
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={Boolean(selectedZone.locked)}
                    onClick={() => rotateSelectedZones([selectedZone.id])}
                    className="w-full py-1.5 bg-[var(--bg)] border border-[var(--line)] hover:border-[var(--muted)] rounded-[3px] text-[12px] font-medium text-[var(--text)] disabled:opacity-40 transition-colors"
                  >
                    Rotate 90° (R)
                  </button>
                </div>
              ) : selectedModule ? (
                (() => {
                  const wall = HABITAT_RULES.hullWallThicknessM;
                  const innerWidthM = Number(
                    Math.max(0.5, (selectedModule.radius - wall) * 2).toFixed(2)
                  );
                  return (
                    <div className="space-y-4 text-[12px]">
                      <div className="text-[13px] font-medium text-[var(--text)] pb-2 border-b border-[var(--line)]">
                        {selectedModule.name}
                      </div>

                      <div className="flex justify-between">
                        <span className="text-[var(--muted)]">Shape</span>
                        <span className="text-[var(--text)] capitalize">
                          {selectedModule.shape.replace('_', ' ')}
                        </span>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="text-[12px] text-[var(--muted)]">
                            Inner Width (m)
                          </label>
                          <span className="font-mono tabular-nums text-[var(--accent)]">
                            {innerWidthM.toFixed(2)} m
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="range"
                            min={2.6}
                            max={8.2}
                            step={0.1}
                            value={innerWidthM}
                            onPointerDown={() => pushHistorySnapshot()}
                            onChange={(e) => {
                              const nextInner = parseFloat(e.target.value);
                              updateModule(
                                selectedModule.id,
                                { radius: nextInner / 2 + wall },
                                false
                              );
                            }}
                            className="flex-1 accent-[var(--accent)]"
                          />
                          <input
                            type="number"
                            min={2.6}
                            max={8.2}
                            step={0.1}
                            value={innerWidthM}
                            onChange={(e) => {
                              const nextInner = parseFloat(e.target.value || '4.2');
                              updateModule(selectedModule.id, {
                                radius: nextInner / 2 + wall,
                              });
                            }}
                            className="w-16 px-2 py-1 bg-[var(--bg)] border border-[var(--line)] rounded-[3px] font-mono tabular-nums text-[12px] text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[12px] text-[var(--muted)] mb-1.5">
                          Length (m)
                        </label>
                        <input
                          type="number"
                          min={2.0}
                          max={16.0}
                          step={0.2}
                          value={selectedModule.length}
                          onChange={(e) =>
                            updateModule(selectedModule.id, {
                              length: parseFloat(e.target.value || '8.0'),
                            })
                          }
                          className="w-full px-2 py-1 bg-[var(--bg)] border border-[var(--line)] rounded-[3px] font-mono tabular-nums text-[12px] text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                        />
                      </div>

                      <div className="pt-2 border-t border-[var(--line)] space-y-1.5">
                        <div className="flex justify-between">
                          <span className="text-[var(--muted)]">Outer Radius</span>
                          <span className="font-mono tabular-nums text-[var(--text)]">
                            {selectedModule.radius.toFixed(2)} m
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[var(--muted)]">Hull Wall</span>
                          <span className="font-mono tabular-nums text-[var(--muted)]">
                            {wall.toFixed(2)} m
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })()
              ) : selectedHatch ? (
                <div className="space-y-4 text-[12px]">
                  <div className="text-[13px] font-medium text-[var(--text)]">
                    {selectedHatch.label}
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-[var(--line)]">
                    <span className="text-[var(--muted)]">Exit Hatch</span>
                    <button
                      type="button"
                      onClick={() => toggleHatchExit(selectedHatch.id)}
                      className="px-2 py-1 rounded-[3px] bg-[var(--bg)] border border-[var(--line)] text-[12px] text-[var(--text)] hover:border-[var(--muted)]"
                    >
                      {selectedHatch.isExit ? 'Active Exit' : 'Internal'}
                    </button>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--muted)]">BFS Blockage</span>
                    <button
                      type="button"
                      onClick={() => toggleHatchBlocked(selectedHatch.id)}
                      className={`px-2 py-1 rounded-[3px] border text-[12px] ${
                        selectedHatch.blocked
                          ? 'bg-[var(--bg)] border-[var(--danger)] text-[var(--danger)]'
                          : 'bg-[var(--bg)] border-[var(--line)] text-[var(--text)]'
                      }`}
                    >
                      {selectedHatch.blocked ? 'Blocked' : 'Open'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4 text-[12px]">
                  <p className="text-[var(--muted)] leading-relaxed">
                    Select a zone, module, or hatch in the viewport to edit placement, or adjust
                    mission rules below to see live target updates.
                  </p>

                  <div className="pt-3 border-t border-[var(--line)] space-y-3">
                    <div className="text-[12px] font-medium text-[var(--text)]">
                      Mission Rules (Live)
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="block">
                        <span className="text-[11px] text-[var(--muted)]">Crew Size</span>
                        <input
                          type="number"
                          min={1}
                          max={16}
                          step={1}
                          value={layout.mission.crewSize}
                          onChange={(e) =>
                            updateMissionLive({
                              crewSize: parseInt(e.target.value || '1', 10),
                            })
                          }
                          className="w-full mt-1 px-2 py-1 bg-[var(--bg)] border border-[var(--line)] rounded-[3px] font-mono tabular-nums text-[12px] text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[11px] text-[var(--muted)]">Days</span>
                        <input
                          type="number"
                          min={1}
                          max={1500}
                          step={1}
                          value={layout.mission.missionDays}
                          onChange={(e) =>
                            updateMissionLive({
                              missionDays: parseInt(e.target.value || '1', 10),
                            })
                          }
                          className="w-full mt-1 px-2 py-1 bg-[var(--bg)] border border-[var(--line)] rounded-[3px] font-mono tabular-nums text-[12px] text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                        />
                      </label>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-[var(--muted)]">
                      <span>Shape</span>
                      <span className="text-[var(--text)]">
                        {layout.mission.habitatShape === 'single_cylinder'
                          ? 'Single Cylinder'
                          : 'Modular Station'}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </aside>
        )}
      </div>

      {/* Save Snapshot Modal */}
      {saveDialogOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form
            onSubmit={handleQuickSave}
            className="w-full max-w-md bg-[var(--panel)] border border-[var(--line)] rounded-[3px] p-4 space-y-4"
          >
            <h3 className="text-[16px] font-semibold text-[var(--text)]">Save Layout Snapshot</h3>
            <p className="text-[12px] text-[var(--muted)]">
              Saves current layout (
              <span className="font-mono tabular-nums text-[var(--text)]">
                {validation.totalScore}/100
              </span>
              ) for comparison.
            </p>
            <div>
              <label className="block text-[12px] text-[var(--muted)] mb-2">Version Name</label>
              <input
                type="text"
                value={saveName}
                onChange={(e) => setSaveName(e.target.value)}
                autoFocus
                className="w-full px-2 py-2 bg-[var(--bg)] border border-[var(--line)] rounded-[3px] text-[13px] text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--line)]">
              <button
                type="button"
                onClick={() => setSaveDialogOpen(false)}
                className="px-4 py-1.5 text-[12px] text-[var(--muted)] bg-[var(--bg)] border border-[var(--line)] rounded-[3px] hover:text-[var(--text)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-[12px] font-semibold bg-[var(--accent)] text-[var(--bg)] rounded-[3px] hover:opacity-90"
              >
                Save Snapshot
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Keyboard Shortcuts Cheat-Sheet Modal (?) */}
      {shortcutsOpen && (
        <div
          onClick={() => setShortcutsOpen(false)}
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-[var(--panel)] border border-[var(--line)] rounded-[3px] overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-[var(--line)] flex items-center justify-between">
              <h3 className="text-[15px] font-semibold text-[var(--text)]">
                Keyboard Shortcuts &amp; 2D Controls
              </h3>
              <button
                type="button"
                onClick={() => setShortcutsOpen(false)}
                className="p-1 text-[var(--muted)] hover:text-[var(--text)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-[12px] max-h-[75vh] overflow-y-auto">
              <div className="space-y-2">
                <div className="text-[11px] font-semibold text-[var(--accent)] uppercase tracking-wider">
                  Add &amp; Edit Zones
                </div>
                {[
                  ['1 – 7', 'Add Sleep, Exercise, Hygiene, Food, Work, Medical, Storage'],
                  ['Arrows', 'Nudge selected zone(s) 0.1 m'],
                  ['Shift + Arrows', 'Nudge selected zone(s) 0.5 m'],
                  ['R', 'Rotate selected zone(s) 90°'],
                  ['Del / Backspace', 'Remove selected unlocked zone(s)'],
                  ['Ctrl/Cmd + D', 'Duplicate selected zone(s)'],
                  ['Ctrl/Cmd + C / V', 'Copy and paste zone(s)'],
                ].map(([k, desc]) => (
                  <div key={k} className="flex items-start justify-between gap-3 py-1 border-b border-[var(--line)]">
                    <span className="font-mono text-[var(--text)] shrink-0">{k}</span>
                    <span className="text-[var(--muted)] text-right">{desc}</span>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <div className="text-[11px] font-semibold text-[var(--accent)] uppercase tracking-wider">
                  Canvas, Overlays &amp; Files
                </div>
                {[
                  ['Space + Drag', 'Pan 2D plan'],
                  ['Mouse Wheel', 'Zoom 2D plan toward cursor'],
                  ['F', 'Fit layout to screen'],
                  ['G / M / N / E', 'Toggle Grid, Measurements, Noise Map, Exit Paths'],
                  ['Ctrl/Cmd + Z / Y', 'Undo and Redo'],
                  ['Ctrl/Cmd + S', 'Save layout snapshot'],
                  ['Esc / ?', 'Cancel / Deselect  ·  Toggle this guide'],
                ].map(([k, desc]) => (
                  <div key={k} className="flex items-start justify-between gap-3 py-1 border-b border-[var(--line)]">
                    <span className="font-mono text-[var(--text)] shrink-0">{k}</span>
                    <span className="text-[var(--muted)] text-right">{desc}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
