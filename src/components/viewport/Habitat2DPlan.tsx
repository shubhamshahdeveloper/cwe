import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Copy, Lock, RotateCw, Trash2, Unlock } from 'lucide-react';
import {
  type AlignmentGuide2D,
  compute2DConflicts,
  snapZonePosition2D,
  validateZoneCandidate2D,
  type Zone2DValidationResult,
} from '../../engine/plan2dHelpers';
import { EXIT_HATCH_COLOR, HABITAT_RULES, ZONE_META } from '../../engine/rulesEngine';
import { useHabiForgeStore } from '../../store/useHabiForgeStore';
import type { HabitatZone, Vec3 } from '../../types/habitat';
import { getZoneSeverityMap } from './habitatThreeBuilder';

interface Camera2D {
  cx: number;
  cz: number;
  pxPerMeter: number;
}

interface ContextMenuState {
  zoneId: string;
  x: number;
  y: number;
}

interface SwapPromptState {
  movedId: string;
  movedName: string;
  targetId: string;
  targetName: string;
  prevPos: Vec3;
  prevModuleId: string;
}

type DragInteraction =
  | {
      mode: 'move';
      primaryId: string;
      offsetX: number;
      offsetZ: number;
      startClientX: number;
      startClientY: number;
      hasMoved: boolean;
      initialZones: Record<string, { position: Vec3; moduleId: string }>;
    }
  | {
      mode: 'resize';
      zoneId: string;
      sxSign: -1 | 1;
      szSign: -1 | 1;
      oppWorldX: number;
      oppWorldZ: number;
      yaw: number;
      height: number;
      hasResized: boolean;
      startPos: Vec3;
      startDims: Vec3;
    }
  | {
      mode: 'pan';
      startClientX: number;
      startClientY: number;
      startCx: number;
      startCz: number;
    }
  | {
      mode: 'marquee';
      startWx: number;
      startWz: number;
      curWx: number;
      curWz: number;
      additive: boolean;
    };

export const Habitat2DPlan: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [viewSize, setViewSize] = useState({ width: 960, height: 560 });
  const [cam, setCam] = useState<Camera2D>({ cx: 0, cz: 0, pxPerMeter: 36 });
  const [spaceDown, setSpaceDown] = useState(false);

  const layout = useHabiForgeStore((s) => s.layout);
  const validation = useHabiForgeStore((s) => s.validation);
  const selectedId = useHabiForgeStore((s) => s.selectedId);
  const selectedKind = useHabiForgeStore((s) => s.selectedKind);
  const selectedZoneIds = useHabiForgeStore((s) => s.selectedZoneIds);
  const hoveredId = useHabiForgeStore((s) => s.hoveredId);
  const hiddenZoneTypes = useHabiForgeStore((s) => s.hiddenZoneTypes);
  const snapEnabled = useHabiForgeStore((s) => s.snapEnabled);
  const showGrid = useHabiForgeStore((s) => s.showGrid);
  const showLabels = useHabiForgeStore((s) => s.showLabels);
  const showMeasurements = useHabiForgeStore((s) => s.showMeasurements);
  const noiseHeatmap = useHabiForgeStore((s) => s.noiseHeatmap);
  const emergencyMode = useHabiForgeStore((s) => s.emergencyMode);
  const dragPaletteZoneType = useHabiForgeStore((s) => s.dragPaletteZoneType);
  const flyInTrigger = useHabiForgeStore((s) => s.flyInTrigger);
  const optimizationCandidates = useHabiForgeStore((s) => s.optimizationCandidates);
  const previewCandidateId = useHabiForgeStore((s) => s.previewCandidateId);

  const selectItem = useHabiForgeStore((s) => s.selectItem);
  const selectZones = useHabiForgeStore((s) => s.selectZones);
  const toggleZoneSelection = useHabiForgeStore((s) => s.toggleZoneSelection);
  const setHoveredId = useHabiForgeStore((s) => s.setHoveredId);
  const setDragPaletteZoneType = useHabiForgeStore((s) => s.setDragPaletteZoneType);
  const pushHistorySnapshot = useHabiForgeStore((s) => s.pushHistorySnapshot);
  const moveZonesBatch = useHabiForgeStore((s) => s.moveZonesBatch);
  const updateZone = useHabiForgeStore((s) => s.updateZone);
  const addZone = useHabiForgeStore((s) => s.addZone);
  const duplicateZones = useHabiForgeStore((s) => s.duplicateZones);
  const rotateSelectedZones = useHabiForgeStore((s) => s.rotateSelectedZones);
  const toggleZonesLock = useHabiForgeStore((s) => s.toggleZonesLock);
  const deleteZones = useHabiForgeStore((s) => s.deleteZones);
  const swapZones = useHabiForgeStore((s) => s.swapZones);

  const [interaction, setInteraction] = useState<DragInteraction | null>(null);
  const [guides, setGuides] = useState<AlignmentGuide2D[]>([]);
  const [liveValidity, setLiveValidity] = useState<{
    zoneId: string;
    result: Zone2DValidationResult;
    dims: Vec3;
    pos: Vec3;
  } | null>(null);
  const [dropPreview, setDropPreview] = useState<{
    type: keyof typeof ZONE_META;
    x: number;
    z: number;
    dims: Vec3;
    result: Zone2DValidationResult;
  } | null>(null);
  const [dropToast, setDropToast] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [swapPrompt, setSwapPrompt] = useState<SwapPromptState | null>(null);

  const sevMap = useMemo(() => getZoneSeverityMap(validation), [validation]);
  const conflicts2D = useMemo(
    () => compute2DConflicts(layout, validation),
    [layout, validation]
  );

  const previewCandidate = useMemo(
    () => optimizationCandidates.find((c) => c.id === previewCandidateId) || null,
    [optimizationCandidates, previewCandidateId]
  );

  // Measure container size via ResizeObserver
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 20 && r.height > 20) {
        setViewSize({ width: r.width, height: r.height });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Compute fit-to-screen camera for current habitat modules
  const fitToScreen = useCallback(() => {
    const el = containerRef.current;
    const width = el?.clientWidth || viewSize.width || 960;
    const height = el?.clientHeight || viewSize.height || 560;
    if (layout.modules.length === 0) {
      setCam({ cx: 0, cz: 0, pxPerMeter: 36 });
      return;
    }
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const m of layout.modules) {
      const yaw = m.rotation[1] || 0;
      const cos = Math.abs(Math.cos(yaw));
      const sin = Math.abs(Math.sin(yaw));
      const halfX = (m.length / 2) * cos + m.radius * sin;
      const halfZ = (m.length / 2) * sin + m.radius * cos;
      minX = Math.min(minX, m.position[0] - halfX);
      maxX = Math.max(maxX, m.position[0] + halfX);
      minZ = Math.min(minZ, m.position[2] - halfZ);
      maxZ = Math.max(maxZ, m.position[2] + halfZ);
    }
    const spanX = Math.max(6, maxX - minX + 3.2);
    const spanZ = Math.max(4, maxZ - minZ + 3.0);
    const px = Math.max(16, Math.min(72, Math.min(width / spanX, height / spanZ)));
    setCam({
      cx: (minX + maxX) / 2,
      cz: (minZ + maxZ) / 2,
      pxPerMeter: Number(px.toFixed(1)),
    });
  }, [layout.modules, viewSize.width, viewSize.height]);

  useEffect(() => {
    fitToScreen();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flyInTrigger]);

  // Listen for global Fit (F) and Cancel (Esc) events + Space pan key
  useEffect(() => {
    const onFit = () => fitToScreen();
    const onCancel = () => {
      setContextMenu(null);
      setSwapPrompt(null);
      setGuides([]);
      setLiveValidity(null);
      setDropPreview(null);
      setInteraction(null);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.code === 'Space' && !e.repeat) {
        setSpaceDown(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setSpaceDown(false);
      }
    };
    window.addEventListener('habiforge:fit2d', onFit);
    window.addEventListener('habiforge:cancel2d', onCancel);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('habiforge:fit2d', onFit);
      window.removeEventListener('habiforge:cancel2d', onCancel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [fitToScreen]);

  // Auto-clear transient drop toast
  useEffect(() => {
    if (!dropToast) return;
    const t = window.setTimeout(() => setDropToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [dropToast]);

  // Native non-passive wheel zoom toward pointer
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      setCam((prev) => {
        const wx = prev.cx + (sx - rect.width / 2) / prev.pxPerMeter;
        const wz = prev.cz + (sy - rect.height / 2) / prev.pxPerMeter;
        const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
        const nextPx = Math.max(14, Math.min(115, prev.pxPerMeter * factor));
        const nextCx = wx - (sx - rect.width / 2) / nextPx;
        const nextCz = wz - (sy - rect.height / 2) / nextPx;
        return { cx: nextCx, cz: nextCz, pxPerMeter: nextPx };
      });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const clientToWorld = useCallback(
    (clientX: number, clientY: number): [number, number] => {
      const el = containerRef.current;
      if (!el) return [0, 0];
      const rect = el.getBoundingClientRect();
      const sx = clientX - rect.left;
      const sy = clientY - rect.top;
      return [
        cam.cx + (sx - rect.width / 2) / cam.pxPerMeter,
        cam.cz + (sy - rect.height / 2) / cam.pxPerMeter,
      ];
    },
    [cam]
  );

  const worldToScreen = useCallback(
    (wx: number, wz: number): [number, number] => [
      viewSize.width / 2 + (wx - cam.cx) * cam.pxPerMeter,
      viewSize.height / 2 + (wz - cam.cz) * cam.pxPerMeter,
    ],
    [cam, viewSize]
  );

  // Pointer Move handling for move, resize, pan, marquee
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interaction) return;

    if (interaction.mode === 'pan') {
      const dxPx = e.clientX - interaction.startClientX;
      const dyPx = e.clientY - interaction.startClientY;
      setCam((prev) => ({
        ...prev,
        cx: interaction.startCx - dxPx / prev.pxPerMeter,
        cz: interaction.startCz - dyPx / prev.pxPerMeter,
      }));
      return;
    }

    const [wx, wz] = clientToWorld(e.clientX, e.clientY);

    if (interaction.mode === 'marquee') {
      setInteraction((prev) =>
        prev && prev.mode === 'marquee' ? { ...prev, curWx: wx, curWz: wz } : prev
      );
      return;
    }

    if (interaction.mode === 'move') {
      const primary = layout.zones.find((z) => z.id === interaction.primaryId);
      if (!primary) return;

      const distPx = Math.hypot(
        e.clientX - interaction.startClientX,
        e.clientY - interaction.startClientY
      );
      if (!interaction.hasMoved) {
        if (distPx < 3) return;
        pushHistorySnapshot();
      }

      const rawX = wx + interaction.offsetX;
      const rawZ = wz + interaction.offsetZ;
      const dragIds = Object.keys(interaction.initialZones);
      const isSingle = dragIds.length === 1;

      const snapped = isSingle
        ? snapZonePosition2D(rawX, rawZ, primary.dimensions, primary.rotation[1] || 0, layout, {
            snapEnabled,
            gridStep: 0.25,
            excludeIds: dragIds,
          })
        : {
            x: Number(
              (
                (snapEnabled ? Math.round(rawX / 0.25) * 0.25 : rawX)
              ).toFixed(2)
            ),
            z: Number(
              (
                (snapEnabled ? Math.round(rawZ / 0.25) * 0.25 : rawZ)
              ).toFixed(2)
            ),
            guides: [] as AlignmentGuide2D[],
          };

      const startPrimary = interaction.initialZones[interaction.primaryId];
      const dx = snapped.x - startPrimary.position[0];
      const dz = snapped.z - startPrimary.position[2];

      const updates = dragIds.map((id) => {
        const init = interaction.initialZones[id];
        return {
          id,
          position: [
            Number((init.position[0] + dx).toFixed(2)),
            init.position[1],
            Number((init.position[2] + dz).toFixed(2)),
          ] as Vec3,
        };
      });

      const primaryPos: Vec3 = [snapped.x, primary.position[1], snapped.z];
      const val = validateZoneCandidate2D(
        primary,
        primaryPos,
        primary.dimensions,
        primary.rotation[1] || 0,
        layout,
        dragIds
      );

      setGuides(snapped.guides);
      setLiveValidity({
        zoneId: primary.id,
        result: val,
        dims: primary.dimensions,
        pos: primaryPos,
      });

      setInteraction((prev) =>
        prev && prev.mode === 'move' ? { ...prev, hasMoved: true } : prev
      );
      moveZonesBatch(updates, false);
      return;
    }

    if (interaction.mode === 'resize') {
      const zone = layout.zones.find((z) => z.id === interaction.zoneId);
      if (!zone) return;

      if (!interaction.hasResized) {
        pushHistorySnapshot();
      }

      const dx = wx - interaction.oppWorldX;
      const dz = wz - interaction.oppWorldZ;
      const cos = Math.cos(interaction.yaw);
      const sin = Math.sin(interaction.yaw);
      const localSpanX = dx * cos - dz * sin;
      const localSpanZ = dx * sin + dz * cos;

      const rawLen = interaction.sxSign * localSpanX;
      const rawWid = interaction.szSign * localSpanZ;
      const step = snapEnabled ? 0.1 : 0.05;
      const newL = Math.max(0.6, Math.min(6.0, Number((Math.round(rawLen / step) * step).toFixed(2))));
      const newW = Math.max(0.6, Math.min(6.0, Number((Math.round(rawWid / step) * step).toFixed(2))));

      const halfLx = interaction.sxSign * (newL / 2);
      const halfLz = interaction.szSign * (newW / 2);
      const newCx = Number((interaction.oppWorldX + halfLx * cos + halfLz * sin).toFixed(2));
      const newCz = Number((interaction.oppWorldZ - halfLx * sin + halfLz * cos).toFixed(2));

      const nextPos: Vec3 = [newCx, interaction.startPos[1], newCz];
      const nextDims: Vec3 = [newL, interaction.height, newW];

      const val = validateZoneCandidate2D(zone, nextPos, nextDims, interaction.yaw, layout, [zone.id]);
      setLiveValidity({
        zoneId: zone.id,
        result: val,
        dims: nextDims,
        pos: nextPos,
      });
      setInteraction((prev) =>
        prev && prev.mode === 'resize' ? { ...prev, hasResized: true } : prev
      );
      updateZone(zone.id, { position: nextPos, dimensions: nextDims }, false);
    }
  };

  const handlePointerUp = () => {
    if (!interaction) return;

    if (interaction.mode === 'marquee') {
      const minX = Math.min(interaction.startWx, interaction.curWx);
      const maxX = Math.max(interaction.startWx, interaction.curWx);
      const minZ = Math.min(interaction.startWz, interaction.curWz);
      const maxZ = Math.max(interaction.startWz, interaction.curWz);
      const dragSize = Math.hypot(maxX - minX, maxZ - minZ);

      if (dragSize > 0.15) {
        const hits = layout.zones
          .filter((z) => {
            if (hiddenZoneTypes[z.type]) return false;
            const hx = z.dimensions[0] / 2;
            const hz = z.dimensions[2] / 2;
            return (
              z.position[0] + hx >= minX &&
              z.position[0] - hx <= maxX &&
              z.position[2] + hz >= minZ &&
              z.position[2] - hz <= maxZ
            );
          })
          .map((z) => z.id);
        if (interaction.additive) {
          const merged = Array.from(new Set([...selectedZoneIds, ...hits]));
          selectZones(merged);
        } else {
          selectZones(hits);
        }
      } else if (!interaction.additive) {
        selectItem(null, null);
      }
    }

    if (
      interaction.mode === 'move' &&
      interaction.hasMoved &&
      Object.keys(interaction.initialZones).length === 1 &&
      liveValidity &&
      liveValidity.result.overlappingZoneIds.length > 0
    ) {
      const targetId = liveValidity.result.overlappingZoneIds[0];
      const movedZone = layout.zones.find((z) => z.id === interaction.primaryId);
      const targetZone = layout.zones.find((z) => z.id === targetId);
      const init = interaction.initialZones[interaction.primaryId];
      if (movedZone && targetZone && !targetZone.locked && init) {
        setSwapPrompt({
          movedId: movedZone.id,
          movedName: movedZone.name,
          targetId: targetZone.id,
          targetName: targetZone.name,
          prevPos: init.position,
          prevModuleId: init.moduleId,
        });
      }
    }

    setInteraction(null);
    setGuides([]);
    setLiveValidity(null);
  };

  // Drag-and-drop from Left Sidebar Zone Palette
  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    const zType = dragPaletteZoneType;
    if (!zType) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';

    const [wx, wz] = clientToWorld(e.clientX, e.clientY);
    const meta = ZONE_META[zType];
    const dims: Vec3 = [...meta.defaultDimensions];
    const snapped = snapZonePosition2D(wx, wz, dims, 0, layout, { snapEnabled, gridStep: 0.25 });
    const probe: HabitatZone = {
      id: '__drop_probe__',
      name: meta.label,
      type: zType,
      moduleId: layout.modules[0]?.id || '',
      position: [snapped.x, 0, snapped.z],
      rotation: [0, 0, 0],
      dimensions: dims,
      volume: Number((dims[0] * dims[1] * dims[2]).toFixed(2)),
      noiseClass: meta.noiseClass,
    };
    const result = validateZoneCandidate2D(probe, [snapped.x, 0, snapped.z], dims, 0, layout);
    setGuides(snapped.guides);
    setDropPreview({ type: zType, x: snapped.x, z: snapped.z, dims, result });
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const fallbackType = e.dataTransfer.getData('text/plain') as keyof typeof ZONE_META | '';
    const zType = dragPaletteZoneType || (fallbackType && ZONE_META[fallbackType] ? fallbackType : null);
    if (!zType) {
      setDropPreview(null);
      setGuides([]);
      return;
    }

    const [wx, wz] = clientToWorld(e.clientX, e.clientY);
    const meta = ZONE_META[zType];
    const dims: Vec3 = [...meta.defaultDimensions];
    const snapped = snapZonePosition2D(wx, wz, dims, 0, layout, { snapEnabled, gridStep: 0.25 });
    const probe: HabitatZone = {
      id: '__drop_probe__',
      name: meta.label,
      type: zType,
      moduleId: layout.modules[0]?.id || '',
      position: [snapped.x, 0, snapped.z],
      rotation: [0, 0, 0],
      dimensions: dims,
      volume: Number((dims[0] * dims[1] * dims[2]).toFixed(2)),
      noiseClass: meta.noiseClass,
    };
    const result = validateZoneCandidate2D(probe, [snapped.x, 0, snapped.z], dims, 0, layout);

    if (!result.valid) {
      setDropToast(`Cannot place ${meta.shortLabel}: ${result.reason}`);
    } else {
      addZone(zType, result.moduleId, [snapped.x, 0, snapped.z]);
    }

    setDragPaletteZoneType(null);
    setDropPreview(null);
    setGuides([]);
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    setContextMenu(null);
    if (e.button === 1 || (spaceDown && e.button === 0)) {
      e.preventDefault();
      setInteraction({
        mode: 'pan',
        startClientX: e.clientX,
        startClientY: e.clientY,
        startCx: cam.cx,
        startCz: cam.cz,
      });
      return;
    }
    if (e.button !== 0) return;

    const [wx, wz] = clientToWorld(e.clientX, e.clientY);
    setInteraction({
      mode: 'marquee',
      startWx: wx,
      startWz: wz,
      curWx: wx,
      curWz: wz,
      additive: e.shiftKey,
    });
  };

  // Start dragging a zone (supports multi-select move together)
  const startZoneMove = (e: React.PointerEvent, zone: HabitatZone) => {
    if (spaceDown || e.button === 1) return; // Allow Space+drag pan even over zones
    if (e.button !== 0) return;
    e.stopPropagation();
    setContextMenu(null);
    setSwapPrompt(null);

    if (e.shiftKey) {
      toggleZoneSelection(zone.id);
      return;
    }

    const alreadyMulti = selectedZoneIds.includes(zone.id);
    const activeIds = alreadyMulti && selectedZoneIds.length > 1 ? selectedZoneIds : [zone.id];
    if (!alreadyMulti) {
      selectItem(zone.id, 'zone');
    }

    const unlockedGroup = layout.zones.filter((z) => activeIds.includes(z.id) && !z.locked);
    if (unlockedGroup.length === 0) {
      setDropToast(`${zone.name} is locked. Right-click to unlock.`);
      return;
    }

    const initialZones: Record<string, { position: Vec3; moduleId: string }> = {};
    for (const item of unlockedGroup) {
      initialZones[item.id] = { position: [...item.position], moduleId: item.moduleId };
    }

    const [wx, wz] = clientToWorld(e.clientX, e.clientY);
    setInteraction({
      mode: 'move',
      primaryId: zone.id,
      offsetX: zone.position[0] - wx,
      offsetZ: zone.position[2] - wz,
      startClientX: e.clientX,
      startClientY: e.clientY,
      hasMoved: false,
      initialZones,
    });
  };

  const startCornerResize = (
    e: React.PointerEvent,
    zone: HabitatZone,
    sxSign: -1 | 1,
    szSign: -1 | 1
  ) => {
    e.stopPropagation();
    if (zone.locked) {
      setDropToast(`${zone.name} is locked.`);
      return;
    }
    const yaw = zone.rotation[1] || 0;
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    const oppLx = -sxSign * (zone.dimensions[0] / 2);
    const oppLz = -szSign * (zone.dimensions[2] / 2);
    const oppWorldX = zone.position[0] + oppLx * cos + oppLz * sin;
    const oppWorldZ = zone.position[2] - oppLx * sin + oppLz * cos;

    setInteraction({
      mode: 'resize',
      zoneId: zone.id,
      sxSign,
      szSign,
      oppWorldX,
      oppWorldZ,
      yaw,
      height: zone.dimensions[1],
      hasResized: false,
      startPos: [...zone.position],
      startDims: [...zone.dimensions],
    });
  };

  // Dynamic world-space SVG viewBox matching pan & zoom
  const vbWidth = viewSize.width / cam.pxPerMeter;
  const vbHeight = viewSize.height / cam.pxPerMeter;
  const vbX = cam.cx - vbWidth / 2;
  const vbY = cam.cz - vbHeight / 2;

  // Screen-constant scale factor (1 screen px in world meters)
  const pxUnit = 1 / cam.pxPerMeter;
  const singleSelectedZone =
    selectedZoneIds.length === 1
      ? layout.zones.find((z) => z.id === selectedZoneIds[0])
      : selectedKind === 'zone' && selectedId
      ? layout.zones.find((z) => z.id === selectedId)
      : undefined;

  const contextZone = contextMenu
    ? layout.zones.find((z) => z.id === contextMenu.zoneId)
    : undefined;

  const swapHighlightId =
    interaction?.mode === 'move' &&
    Object.keys(interaction.initialZones).length === 1 &&
    liveValidity &&
    liveValidity.result.overlappingZoneIds.length > 0
      ? liveValidity.result.overlappingZoneIds[0]
      : null;

  return (
    <div
      ref={containerRef}
      onPointerDown={handleCanvasPointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={() => {
        if (interaction) handlePointerUp();
      }}
      onDragOver={handleDragOver}
      onDragLeave={() => {
        setDropPreview(null);
        setGuides([]);
      }}
      onDrop={handleDrop}
      onContextMenu={(e) => e.preventDefault()}
      className={`relative w-full h-full bg-[var(--bg)] select-none overflow-hidden ${
        interaction?.mode === 'pan'
          ? 'cursor-grabbing'
          : spaceDown
          ? 'cursor-grab'
          : 'cursor-default'
      }`}
    >
      <svg
        viewBox={`${vbX} ${vbY} ${vbWidth} ${vbHeight}`}
        className="w-full h-full block"
      >
        <defs>
          <pattern
            id="grid2d-minor"
            width={0.25}
            height={0.25}
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 0.25 0 L 0 0 0 0.25"
              fill="none"
              stroke="rgba(152, 149, 140, 0.06)"
              strokeWidth={pxUnit}
            />
          </pattern>
          <pattern id="grid2d-major" width={1} height={1} patternUnits="userSpaceOnUse">
            <rect width="1" height="1" fill="url(#grid2d-minor)" />
            <path
              d="M 1 0 L 0 0 0 1"
              fill="none"
              stroke="rgba(152, 149, 140, 0.14)"
              strokeWidth={pxUnit}
            />
          </pattern>
        </defs>

        {/* World Grid */}
        {showGrid && (
          <rect x={vbX} y={vbY} width={vbWidth} height={vbHeight} fill="url(#grid2d-major)" />
        )}

        {/* Origin Crosshair */}
        <line
          x1={vbX}
          y1={0}
          x2={vbX + vbWidth}
          y2={0}
          stroke="rgba(152, 149, 140, 0.16)"
          strokeWidth={pxUnit}
          strokeDasharray={`${4 * pxUnit} ${4 * pxUnit}`}
        />
        <line
          x1={0}
          y1={vbY}
          x2={0}
          y2={vbY + vbHeight}
          stroke="rgba(152, 149, 140, 0.16)"
          strokeWidth={pxUnit}
          strokeDasharray={`${4 * pxUnit} ${4 * pxUnit}`}
        />

        {/* Modules */}
        {layout.modules.map((mod) => {
          const mx = mod.position[0];
          const mz = mod.position[2];
          const rotDeg = ((mod.rotation[1] || 0) * 180) / Math.PI;
          const w = mod.length;
          const h = mod.shape === 'node' ? mod.length : mod.radius * 2;
          const isSel = selectedKind === 'module' && selectedId === mod.id;
          const innerWidth = Math.max(0.4, (mod.radius - HABITAT_RULES.hullWallThicknessM) * 2);

          return (
            <g
              key={mod.id}
              transform={`translate(${mx}, ${mz}) rotate(${-rotDeg})`}
              onPointerDown={(e) => {
                if (spaceDown || e.button !== 0) return;
                e.stopPropagation();
                setContextMenu(null);
                selectItem(mod.id, 'module');
              }}
              className="cursor-pointer"
            >
              {/* Outer hull */}
              <rect
                x={-w / 2}
                y={-h / 2}
                width={w}
                height={h}
                rx={4 * pxUnit}
                fill="#1A1A18"
                fillOpacity={0.96}
                stroke={isSel ? '#C8B88A' : '#353531'}
                strokeWidth={(isSel ? 2 : 1.25) * pxUnit}
              />
              {/* Inner habitable wall boundary */}
              {mod.shape === 'cylinder' && (
                <rect
                  x={-w / 2 + HABITAT_RULES.hullWallThicknessM}
                  y={-innerWidth / 2}
                  width={w - HABITAT_RULES.hullWallThicknessM * 2}
                  height={innerWidth}
                  fill="none"
                  stroke="rgba(152, 149, 140, 0.2)"
                  strokeWidth={pxUnit}
                />
              )}
              {/* Central Translation Corridor */}
              {mod.shape === 'cylinder' && (
                <rect
                  x={-w / 2 + HABITAT_RULES.hullWallThicknessM}
                  y={-HABITAT_RULES.minCorridorWidthM / 2}
                  width={w - HABITAT_RULES.hullWallThicknessM * 2}
                  height={HABITAT_RULES.minCorridorWidthM}
                  fill="rgba(152, 149, 140, 0.06)"
                  stroke="rgba(152, 149, 140, 0.25)"
                  strokeWidth={pxUnit}
                  strokeDasharray={`${4 * pxUnit} ${3 * pxUnit}`}
                />
              )}

              {/* Module Label */}
              {showLabels && (
                <text
                  x={-w / 2 + 6 * pxUnit}
                  y={-h / 2 - 6 * pxUnit}
                  fill={isSel ? '#C8B88A' : '#98958C'}
                  fontSize={11 * pxUnit}
                  fontWeight="500"
                  className="pointer-events-none"
                >
                  {mod.name}
                </text>
              )}

              {/* Module Dimensions (M) */}
              {showMeasurements && (
                <g className="pointer-events-none">
                  <line
                    x1={-w / 2}
                    y1={h / 2 + 12 * pxUnit}
                    x2={w / 2}
                    y2={h / 2 + 12 * pxUnit}
                    stroke="#C8B88A"
                    strokeWidth={pxUnit}
                  />
                  <line
                    x1={-w / 2}
                    y1={h / 2 + 8 * pxUnit}
                    x2={-w / 2}
                    y2={h / 2 + 16 * pxUnit}
                    stroke="#C8B88A"
                    strokeWidth={pxUnit}
                  />
                  <line
                    x1={w / 2}
                    y1={h / 2 + 8 * pxUnit}
                    x2={w / 2}
                    y2={h / 2 + 16 * pxUnit}
                    stroke="#C8B88A"
                    strokeWidth={pxUnit}
                  />
                  <text
                    x={0}
                    y={h / 2 + 24 * pxUnit}
                    textAnchor="middle"
                    fill="#C8B88A"
                    fontSize={10 * pxUnit}
                    className="font-mono"
                  >
                    {mod.length.toFixed(1)} m × {innerWidth.toFixed(1)} m
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {/* Acoustic Noise Map Overlay (N) */}
        {noiseHeatmap &&
          layout.zones.map((z) => {
            if (hiddenZoneTypes[z.type]) return null;
            if (z.noiseClass === 'loud' || z.noiseClass === 'moderate') {
              const r = z.noiseClass === 'loud' ? 3.2 : 1.9;
              const col = z.noiseClass === 'loud' ? '#D0675A' : '#C99A4B';
              return (
                <g key={`noise-${z.id}`} className="pointer-events-none">
                  <circle
                    cx={z.position[0]}
                    cy={z.position[2]}
                    r={r}
                    fill={col}
                    fillOpacity={0.11}
                    stroke={col}
                    strokeOpacity={0.45}
                    strokeWidth={pxUnit}
                    strokeDasharray={`${4 * pxUnit} ${3 * pxUnit}`}
                  />
                  <circle
                    cx={z.position[0]}
                    cy={z.position[2]}
                    r={r * 0.52}
                    fill={col}
                    fillOpacity={0.14}
                  />
                </g>
              );
            }
            return null;
          })}

        {/* Emergency Exit Paths (E) */}
        {emergencyMode &&
          validation.exitPaths.map(
            (ep) =>
              ep.reachable &&
              ep.pathPoints.length >= 2 && (
                <polyline
                  key={`bfs-${ep.zoneId}`}
                  fill="none"
                  stroke={EXIT_HATCH_COLOR}
                  strokeWidth={2 * pxUnit}
                  strokeDasharray={`${6 * pxUnit} ${4 * pxUnit}`}
                  points={ep.pathPoints.map((p) => `${p[0]},${p[2]}`).join(' ')}
                  className="pointer-events-none"
                />
              )
          )}

        {/* Auto-arrange Candidate Ghost Preview */}
        {previewCandidate &&
          previewCandidate.proposedLayout.zones.map((pz) => {
            const changed = previewCandidate.changedZoneIds.includes(pz.id);
            if (!changed) return null;
            const cur = layout.zones.find((z) => z.id === pz.id);
            const rotDeg = ((pz.rotation[1] || 0) * 180) / Math.PI;
            return (
              <g key={`opt-ghost-${pz.id}`} className="pointer-events-none">
                {cur && (
                  <line
                    x1={cur.position[0]}
                    y1={cur.position[2]}
                    x2={pz.position[0]}
                    y2={pz.position[2]}
                    stroke="#48A878"
                    strokeWidth={1.5 * pxUnit}
                    strokeDasharray={`${4 * pxUnit} ${3 * pxUnit}`}
                  />
                )}
                <g transform={`translate(${pz.position[0]}, ${pz.position[2]}) rotate(${-rotDeg})`}>
                  <rect
                    x={-pz.dimensions[0] / 2}
                    y={-pz.dimensions[2] / 2}
                    width={pz.dimensions[0]}
                    height={pz.dimensions[2]}
                    rx={3 * pxUnit}
                    fill="#48A878"
                    fillOpacity={0.16}
                    stroke="#48A878"
                    strokeWidth={1.75 * pxUnit}
                    strokeDasharray={`${5 * pxUnit} ${3 * pxUnit}`}
                  />
                  <text
                    x={0}
                    y={3 * pxUnit}
                    textAnchor="middle"
                    fill="#48A878"
                    fontSize={10 * pxUnit}
                    fontWeight="600"
                  >
                    {ZONE_META[pz.type].shortLabel} (New)
                  </text>
                </g>
              </g>
            );
          })}

        {/* Zones */}
        {layout.zones.map((z) => {
          if (hiddenZoneTypes[z.type]) return null;
          const meta = ZONE_META[z.type];
          const sev = sevMap.get(z.id);
          const isSel = selectedZoneIds.includes(z.id) || (selectedKind === 'zone' && selectedId === z.id);
          const isHovered = hoveredId === z.id;
          const isLiveTarget = liveValidity?.zoneId === z.id;
          const isSwapTarget = swapHighlightId === z.id;
          const zx = z.position[0];
          const zz = z.position[2];
          const rotDeg = ((z.rotation[1] || 0) * 180) / Math.PI;
          const w = z.dimensions[0];
          const h = z.dimensions[2];

          let strokeColor = meta.color;
          if (isLiveTarget) {
            strokeColor = liveValidity.result.valid ? '#48A878' : '#D0675A';
          } else if (isSwapTarget) {
            strokeColor = '#C8B88A';
          } else if (sev === 'critical') {
            strokeColor = '#D0675A';
          } else if (sev === 'warning') {
            strokeColor = '#C99A4B';
          } else if (isSel) {
            strokeColor = '#C8B88A';
          }

          const showSingleHandles = Boolean(
            singleSelectedZone && singleSelectedZone.id === z.id && !z.locked
          );
          const handleHalf = 4.5 * pxUnit;

          return (
            <g
              key={z.id}
              transform={`translate(${zx}, ${zz}) rotate(${-rotDeg})`}
              onPointerDown={(e) => startZoneMove(e, z)}
              onPointerEnter={() => setHoveredId(z.id)}
              onPointerLeave={() => setHoveredId(null)}
              onContextMenu={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (!selectedZoneIds.includes(z.id)) {
                  selectItem(z.id, 'zone');
                }
                const rect = containerRef.current?.getBoundingClientRect();
                if (rect) {
                  setContextMenu({
                    zoneId: z.id,
                    x: Math.min(rect.width - 175, Math.max(8, e.clientX - rect.left)),
                    y: Math.min(rect.height - 170, Math.max(8, e.clientY - rect.top)),
                  });
                }
              }}
              onClick={(e) => e.stopPropagation()}
              className={z.locked ? 'cursor-not-allowed' : 'cursor-grab active:cursor-grabbing'}
            >
              <rect
                x={-w / 2}
                y={-h / 2}
                width={w}
                height={h}
                rx={3 * pxUnit}
                fill={
                  isLiveTarget
                    ? liveValidity.result.valid
                      ? '#48A878'
                      : '#D0675A'
                    : isSel || isHovered
                    ? meta.color
                    : '#262624'
                }
                fillOpacity={isLiveTarget ? 0.28 : isSel ? 0.34 : isHovered ? 0.24 : 0.84}
                stroke={strokeColor}
                strokeWidth={(isSel || sev || isLiveTarget || isSwapTarget ? 2.2 : 1.2) * pxUnit}
                strokeDasharray={isSwapTarget ? `${4 * pxUnit} ${3 * pxUnit}` : undefined}
              />

              {/* Swap indicator ring */}
              {isSwapTarget && (
                <text
                  x={0}
                  y={-h / 2 - 5 * pxUnit}
                  textAnchor="middle"
                  fill="#C8B88A"
                  fontSize={10 * pxUnit}
                  fontWeight="600"
                  className="pointer-events-none"
                >
                  Drop to swap
                </text>
              )}

              {/* Zone Labels */}
              {showLabels && (
                <>
                  <text
                    x={0}
                    y={-2 * pxUnit}
                    textAnchor="middle"
                    fill="#ECEAE4"
                    fontSize={11 * pxUnit}
                    fontWeight="600"
                    className="pointer-events-none"
                  >
                    {meta.shortLabel}
                    {z.locked ? ' [L]' : ''}
                  </text>
                  <text
                    x={0}
                    y={10 * pxUnit}
                    textAnchor="middle"
                    fill="#98958C"
                    fontSize={9.5 * pxUnit}
                    className="font-mono pointer-events-none"
                  >
                    {showMeasurements
                      ? `${z.dimensions[0].toFixed(1)}×${z.dimensions[2].toFixed(1)}m (${z.volume.toFixed(1)}m³)`
                      : meta.ncLabel}
                  </text>
                </>
              )}

              {/* 4 Corner Resize Handles when single unlocked zone is selected */}
              {showSingleHandles &&
                ([
                  [-1, -1],
                  [1, -1],
                  [1, 1],
                  [-1, 1],
                ] as const).map(([sxSign, szSign]) => (
                  <rect
                    key={`h-${sxSign}-${szSign}`}
                    x={sxSign * (w / 2) - handleHalf}
                    y={szSign * (h / 2) - handleHalf}
                    width={handleHalf * 2}
                    height={handleHalf * 2}
                    fill="#ECEAE4"
                    stroke="#141413"
                    strokeWidth={1.2 * pxUnit}
                    className="cursor-nwse-resize"
                    onPointerDown={(e) => startCornerResize(e, z, sxSign, szSign)}
                  />
                ))}
            </g>
          );
        })}

        {/* Hatches & Exits */}
        {layout.hatches.map((h) => {
          const hx = h.position[0];
          const hz = h.position[2];
          const isSel = selectedKind === 'hatch' && selectedId === h.id;
          const fill = h.blocked
            ? '#D0675A'
            : h.isExit
            ? EXIT_HATCH_COLOR
            : '#7C7A74';
          const sz = 5 * pxUnit;
          return (
            <g
              key={h.id}
              transform={`translate(${hx}, ${hz})`}
              onPointerDown={(e) => {
                if (spaceDown || e.button !== 0) return;
                e.stopPropagation();
                selectItem(h.id, 'hatch');
              }}
              className="cursor-pointer"
            >
              <rect
                x={-sz}
                y={-sz}
                width={sz * 2}
                height={sz * 2}
                rx={2 * pxUnit}
                fill={fill}
                stroke={isSel ? '#C8B88A' : '#141413'}
                strokeWidth={(isSel ? 2 : 1) * pxUnit}
              />
              {h.isExit && (
                <text
                  x={0}
                  y={-9 * pxUnit}
                  textAnchor="middle"
                  fill={EXIT_HATCH_COLOR}
                  fontSize={10 * pxUnit}
                  fontWeight="600"
                  className="pointer-events-none"
                >
                  EXIT
                </text>
              )}
            </g>
          );
        })}

        {/* Pairwise Validation Conflict Connectors */}
        {conflicts2D.map((c) => {
          const mx = (c.from[0] + c.to[0]) / 2;
          const mz = (c.from[1] + c.to[1]) / 2;
          const col = c.severity === 'critical' ? '#D0675A' : '#C99A4B';
          return (
            <g key={`conf-${c.id}`} className="pointer-events-none">
              <line
                x1={c.from[0]}
                y1={c.from[1]}
                x2={c.to[0]}
                y2={c.to[1]}
                stroke={col}
                strokeWidth={1.6 * pxUnit}
                strokeDasharray={`${4 * pxUnit} ${3 * pxUnit}`}
              />
              <circle cx={mx} cy={mz} r={3.5 * pxUnit} fill={col} />
              <text
                x={mx}
                y={mz - 6 * pxUnit}
                textAnchor="middle"
                fill={col}
                fontSize={9.5 * pxUnit}
                fontWeight="600"
                className="font-mono"
              >
                {c.label}
              </text>
            </g>
          );
        })}

        {/* Alignment Guides (Wall, Corridor, Zone Edges/Centers) */}
        {guides.map((g, idx) => {
          const col =
            g.kind === 'wall' ? '#C8B88A' : g.kind === 'corridor' ? '#6E8FA8' : '#48A878';
          return g.axis === 'x' ? (
            <line
              key={`guide-${idx}`}
              x1={g.coord}
              y1={g.from}
              x2={g.coord}
              y2={g.to}
              stroke={col}
              strokeWidth={1.25 * pxUnit}
              strokeDasharray={`${4 * pxUnit} ${3 * pxUnit}`}
              className="pointer-events-none"
            />
          ) : (
            <line
              key={`guide-${idx}`}
              x1={g.from}
              y1={g.coord}
              x2={g.to}
              y2={g.coord}
              stroke={col}
              strokeWidth={1.25 * pxUnit}
              strokeDasharray={`${4 * pxUnit} ${3 * pxUnit}`}
              className="pointer-events-none"
            />
          );
        })}

        {/* Sidebar Drag-and-Drop Ghost Preview */}
        {dropPreview && (
          <g
            transform={`translate(${dropPreview.x}, ${dropPreview.z})`}
            className="pointer-events-none"
          >
            <rect
              x={-dropPreview.dims[0] / 2}
              y={-dropPreview.dims[2] / 2}
              width={dropPreview.dims[0]}
              height={dropPreview.dims[2]}
              rx={3 * pxUnit}
              fill={dropPreview.result.valid ? '#48A878' : '#D0675A'}
              fillOpacity={0.28}
              stroke={dropPreview.result.valid ? '#48A878' : '#D0675A'}
              strokeWidth={2 * pxUnit}
              strokeDasharray={`${5 * pxUnit} ${3 * pxUnit}`}
            />
            <text
              x={0}
              y={0}
              textAnchor="middle"
              fill="#ECEAE4"
              fontSize={11 * pxUnit}
              fontWeight="600"
            >
              {ZONE_META[dropPreview.type].shortLabel}
            </text>
          </g>
        )}

        {/* Marquee Box Selection Rectangle */}
        {interaction?.mode === 'marquee' &&
          Math.hypot(
            interaction.curWx - interaction.startWx,
            interaction.curWz - interaction.startWz
          ) > 0.12 && (
            <rect
              x={Math.min(interaction.startWx, interaction.curWx)}
              y={Math.min(interaction.startWz, interaction.curWz)}
              width={Math.abs(interaction.curWx - interaction.startWx)}
              height={Math.abs(interaction.curWz - interaction.startWz)}
              fill="#C8B88A"
              fillOpacity={0.12}
              stroke="#C8B88A"
              strokeWidth={1.2 * pxUnit}
              strokeDasharray={`${4 * pxUnit} ${3 * pxUnit}`}
              className="pointer-events-none"
            />
          )}
      </svg>

      {/* Live Green/Red Validity + Size/Volume Readout during Move, Resize, or Drop */}
      {(liveValidity || dropPreview) && (() => {
        const active = dropPreview
          ? {
              result: dropPreview.result,
              dims: dropPreview.dims,
              pos: [dropPreview.x, 0, dropPreview.z] as Vec3,
              label: ZONE_META[dropPreview.type].shortLabel,
            }
          : liveValidity
          ? {
              result: liveValidity.result,
              dims: liveValidity.dims,
              pos: liveValidity.pos,
              label:
                layout.zones.find((z) => z.id === liveValidity.zoneId)?.name || 'Zone',
            }
          : null;
        if (!active) return null;
        const [sx, sy] = worldToScreen(active.pos[0], active.pos[2]);
        const vol = active.dims[0] * active.dims[1] * active.dims[2];
        return (
          <div
            style={{
              left: `${Math.min(viewSize.width - 230, Math.max(8, sx - 90))}px`,
              top: `${Math.max(44, sy - (active.dims[2] * cam.pxPerMeter) / 2 - 44)}px`,
            }}
            className={`pointer-events-none absolute z-30 px-2.5 py-1.5 rounded-[3px] border text-[11px] bg-[var(--panel)] ${
              active.result.valid
                ? 'border-[#48A878] text-[#ECEAE4]'
                : 'border-[#D0675A] text-[#ECEAE4]'
            }`}
          >
            <div className="flex items-center gap-2 font-mono tabular-nums">
              <span
                className={active.result.valid ? 'text-[#48A878]' : 'text-[#D0675A]'}
              >
                {active.result.valid ? 'VALID' : 'INVALID'}
              </span>
              <span className="text-[var(--muted)]">
                {active.dims[0].toFixed(1)}×{active.dims[1].toFixed(1)}×{active.dims[2].toFixed(1)} m ·{' '}
                {vol.toFixed(1)} m³
              </span>
            </div>
            <div className="text-[11px] text-[var(--muted)]">{active.result.reason}</div>
          </div>
        );
      })()}

      {/* Swap Confirmation Banner when dropping one zone onto another */}
      {swapPrompt && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute top-12 left-1/2 -translate-x-1/2 z-30 bg-[var(--panel)] border border-[var(--accent)] rounded-[3px] px-3 py-2 flex items-center gap-3 text-[12px]"
        >
          <span className="text-[var(--text)]">
            Swap <strong className="font-medium">{swapPrompt.movedName}</strong> and{' '}
            <strong className="font-medium">{swapPrompt.targetName}</strong>?
          </span>
          <button
            type="button"
            onClick={() => {
              // First restore movedId back to its pre-drag coordinates, then swap
              moveZonesBatch(
                [{ id: swapPrompt.movedId, position: swapPrompt.prevPos, moduleId: swapPrompt.prevModuleId }],
                false
              );
              swapZones(swapPrompt.movedId, swapPrompt.targetId);
              setSwapPrompt(null);
            }}
            className="px-2.5 py-1 rounded-[3px] bg-[var(--accent)] text-[var(--bg)] font-semibold hover:opacity-90"
          >
            Swap
          </button>
          <button
            type="button"
            onClick={() => setSwapPrompt(null)}
            className="px-2 py-1 rounded-[3px] bg-[var(--bg)] border border-[var(--line)] text-[var(--muted)] hover:text-[var(--text)]"
          >
            Keep Overlap
          </button>
          <button
            type="button"
            onClick={() => {
              moveZonesBatch(
                [{ id: swapPrompt.movedId, position: swapPrompt.prevPos, moduleId: swapPrompt.prevModuleId }],
                false
              );
              setSwapPrompt(null);
            }}
            className="px-2 py-1 rounded-[3px] text-[var(--muted)] hover:text-[var(--text)]"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Drop Rejected Toast */}
      {dropToast && (
        <div className="pointer-events-none absolute top-12 left-1/2 -translate-x-1/2 z-30 px-3 py-1.5 rounded-[3px] bg-[var(--panel)] border border-[var(--danger)] text-[12px] text-[var(--danger)]">
          {dropToast}
        </div>
      )}

      {/* Right-Click Zone Context Menu */}
      {contextMenu && contextZone && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          style={{ left: contextMenu.x, top: contextMenu.y }}
          className="absolute z-40 w-44 bg-[var(--panel)] border border-[var(--line)] rounded-[3px] py-1 text-[12px]"
        >
          <div className="px-3 py-1 text-[11px] text-[var(--muted)] border-b border-[var(--line)] truncate">
            {contextZone.name}
          </div>
          <button
            type="button"
            onClick={() => {
              duplicateZones([contextZone.id]);
              setContextMenu(null);
            }}
            className="w-full px-3 py-1.5 text-left text-[var(--text)] hover:bg-[var(--bg)] flex items-center justify-between"
          >
            <span className="flex items-center gap-2">
              <Copy className="w-3.5 h-3.5 text-[var(--muted)]" />
              Duplicate
            </span>
            <span className="text-[11px] font-mono text-[var(--muted)]">Ctrl+D</span>
          </button>
          <button
            type="button"
            onClick={() => {
              rotateSelectedZones([contextZone.id]);
              setContextMenu(null);
            }}
            disabled={Boolean(contextZone.locked)}
            className="w-full px-3 py-1.5 text-left text-[var(--text)] hover:bg-[var(--bg)] disabled:opacity-40 flex items-center justify-between"
          >
            <span className="flex items-center gap-2">
              <RotateCw className="w-3.5 h-3.5 text-[var(--muted)]" />
              Rotate 90°
            </span>
            <span className="text-[11px] font-mono text-[var(--muted)]">R</span>
          </button>
          <button
            type="button"
            onClick={() => {
              toggleZonesLock([contextZone.id]);
              setContextMenu(null);
            }}
            className="w-full px-3 py-1.5 text-left text-[var(--text)] hover:bg-[var(--bg)] flex items-center justify-between"
          >
            <span className="flex items-center gap-2">
              {contextZone.locked ? (
                <Unlock className="w-3.5 h-3.5 text-[var(--accent)]" />
              ) : (
                <Lock className="w-3.5 h-3.5 text-[var(--muted)]" />
              )}
              {contextZone.locked ? 'Unlock' : 'Lock'}
            </span>
          </button>
          <div className="my-1 border-t border-[var(--line)]" />
          <button
            type="button"
            onClick={() => {
              deleteZones([contextZone.id]);
              setContextMenu(null);
            }}
            disabled={Boolean(contextZone.locked)}
            className="w-full px-3 py-1.5 text-left text-[var(--danger)] hover:bg-[var(--bg)] disabled:opacity-40 flex items-center justify-between"
          >
            <span className="flex items-center gap-2">
              <Trash2 className="w-3.5 h-3.5" />
              Delete
            </span>
            <span className="text-[11px] font-mono text-[var(--muted)]">Del</span>
          </button>
        </div>
      )}

      {/* Bottom Status Strip inside 2D Plan */}
      <div className="pointer-events-none absolute bottom-2 left-2 right-2 flex items-center justify-between gap-2 text-[11px] text-[var(--muted)]">
        <div className="px-2.5 py-1 rounded-[3px] bg-[var(--panel)] border border-[var(--line)]">
          2D Plan (X–Z) · Drag zone or corner · Shift+click / box multi-select · Space+drag pan · Wheel zoom
        </div>
        <div className="px-2.5 py-1 rounded-[3px] bg-[var(--panel)] border border-[var(--line)] font-mono tabular-nums text-[var(--text)]">
          {Math.round((cam.pxPerMeter / 36) * 100)}%
        </div>
      </div>
    </div>
  );
};
