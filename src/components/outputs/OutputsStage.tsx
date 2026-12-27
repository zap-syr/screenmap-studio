import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent as ReactDragEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
} from 'react';
import Konva from 'konva';
import type { KonvaEventObject } from 'konva/lib/Node';
import { flushSync } from 'react-dom';
import { Layer, Line, Rect as KonvaRect, Stage, Text } from 'react-konva';
import { Plus, RotateCw, Rows2, Columns2, X } from 'lucide-react';
import { useCanvasColors } from '../../hooks/useCanvasColors';
import { isSnapping } from '../../lib/appSettings';
import { appSettings, useAppSettings } from '../../store/appSettingsStore';
import { useEditTarget } from '../../hooks/useEditTarget';
import { useElementSize } from '../../hooks/useElementSize';
import { useLogoImagesVersion } from '../../hooks/useLogoImagesVersion';
import { useMapAnalysis } from '../../hooks/useMapAnalysis';
import { useViewportCommands } from '../../hooks/useViewportCommands';
import { useWheelGestures } from '../../hooks/useWheelGestures';
import { getSelectionBounds } from '../../lib/canvasCalc';
import { getUnplacedMembers, layoutGroupRow } from '../../lib/canvasLibrary';
import { GROUP_DRAG_TYPE, PATTERN_DRAG_TYPE } from '../../lib/dnd';
import { isModalOpen, isTextEntry, isTextInput, leaveField } from '../../lib/domFocus';
import { sequentialIds, randomId } from '../../lib/id';
import { formatCount, joinList } from '../../lib/names';
import { getCompleteScreensText, getRegionText, type OutputCheck } from '../../lib/outputMap/checks';
import { getCoverage, getScreenSlices } from '../../lib/outputMap/coverage';
import { getKeyStep } from '../../lib/numberInput';
import { NUDGE_BIG_PX, NUDGE_PX, getDefaultSplit, getSplitRange, type Split, type SplitAxis } from '../../lib/outputMap/edit';
import {
  MAX_MAP_SLICES,
  MAX_OUTPUTS,
  SLICE_LIMIT_MESSAGE,
  countSlices,
} from '../../lib/outputMap/formats';
import {
  findPlacedSlices,
  getOutsideRects,
  getOverlapRects,
  getPlacedSlice,
  getPlacedSlices,
  getScreenLabel,
  getSliceDetails,
  getSliceLabel,
  getSliceTitle,
  getSpanRect,
  rotateSubRect,
  type PlacedSlice,
  type Side,
} from '../../lib/outputMap/geometry';
import { getDropFrame, toOutputPoint, toStageRect, type OutputFrame } from '../../lib/outputMap/layout';
import { autoPlace, getUnplacedSpans } from '../../lib/outputMap/place';
import { getLineStep, isColumnEdge, moveEdge, withRegion } from '../../lib/outputMap/region';
import { getDropPosition, snapSlicePosition } from '../../lib/outputMap/snap';
import { applyOutputGesture } from '../../lib/outputMap/view';
import { setPanCursor } from '../../lib/panCursor';
import { getPatternTexture, keepPatternTextures } from '../../lib/patternTexture';
import { matchesModShortcut } from '../../lib/shortcuts';
import { beginGesture, endGesture, runHeld } from '../../store/historyStamp';
import { useOutputs } from '../../store/useOutputs';
import { useOutputsUi } from '../../store/useOutputsUi';
import { usePatterns } from '../../store/usePatterns';
import { useProject } from '../../store/useProject';
import type { Rect } from '../../types/canvas';
import type { MediaOutput, PanelSpan } from '../../types/outputMap';
import Button from '../ui/Button';
import Menu from '../ui/Menu';
import ObjectBar, { type FieldStatus } from '../ui/ObjectBar';
import { isInObjectBar } from '../ui/objectBarDom';
import { isMacPlatform } from '../ui/textHelpers';
import Tooltip from '../ui/Tooltip';
import { NARROW_STAGE } from '../viewport/stageWidth';
import ViewportStatusBar, { type StatusNotice } from '../viewport/ViewportStatusBar';
import ZoomToolbar from '../viewport/ZoomToolbar';
import { OUTPUTS_SHORTCUTS } from '../viewport/shortcutRows';
import ChecksPanel from './ChecksPanel';
import FrameHeader from './FrameHeader';
import OutputForm, { AddOutputsForm } from './OutputForm';
import { createHatch } from './hatch';
import RegionHandles from './RegionHandles';
import { SliceBar, SplitBar } from './SliceBar';
import { getPartMark, getTopMark, type TopMark } from '../../lib/outputMap/sliceLabel';
import { getLabelLayout } from './sliceLabelLayout';
import { Hatch, SliceLabel, SliceShape } from './SliceNodes';
import StagePopover from './StagePopover';
import { SNAP_SCREEN_PX, getDragState, type DragSource, type DragState } from './stageDrag';
import { useOutputView } from './useOutputView';

/** A press moves a slice only after this many px, so a click does not nudge it. */
const DRAG_START_PX = 3;
/** How long the hint about screens that found no room stays. */
const NOTICE_MS = 6000;
const NO_OUTPUTS: MediaOutput[] = [];
/** Wide enough for the label of a snap guide, such as "x 15360". */
const GUIDE_LABEL_ROOM = 48;
/** What a frame header that reaches past its frame leaves free before the next one. */
const HEADER_CLEARANCE = 4;

/** A region handle being dragged. */
interface RegionSource {
  placed: PlacedSlice;
  /** The side of the slice in the output, and the edge of the screen that stands there. */
  side: Side;
  edge: Side;
}

/** Pointer gesture in progress on the stage. */
type Gesture =
  | { kind: 'pan'; x: number; y: number }
  | { kind: 'slice'; source: DragSource; x: number; y: number; moved: boolean; state: DragState | null }
  | { kind: 'region'; source: RegionSource; x: number; y: number; moved: boolean; span: PanelSpan | null };

/** Room the stage buttons and the zoom toolbar take, which the bar of the selection keeps off. */
const ADD_BUTTON = { x: 16, y: 12, width: 130, height: 28 };
const AUTO_PLACE_WIDTH = 100;
const ZOOM_TOOLBAR = { width: 230, height: 36, bottom: 12 };

type Popover = { kind: 'add' } | { kind: 'edit'; outputId: string };

interface SliceMenu {
  x: number;
  y: number;
  ids: string[];
}

export default function OutputsStage() {
  // Re-render when a custom logo has been decoded, so the textures are rebuilt with it
  const logoVersion = useLogoImagesVersion();
  const { patterns, screenGroups } = usePatterns();
  const {
    activeMap,
    selectedSliceIds,
    addMap,
    addOutputs,
    updateOutput,
    moveOutput,
    removeOutput,
    placeScreens,
    autoPlace: autoPlaceSlices,
    moveSlice,
    moveSlices,
    rotate,
    removeSlices,
    setRegion,
    split: splitSlice,
    acceptGrid,
    select,
    toggle,
    selectAll,
  } = useOutputs();
  const { split: splitRequest, openSplit, closeSplit } = useOutputsUi();
  const { projectEpoch } = useProject();
  const { snapping } = useAppSettings();
  const colors = useCanvasColors();
  const hatch = useMemo(() => createHatch(colors), [colors]);
  const [containerRef, size] = useElementSize<HTMLDivElement>();
  const outputs = activeMap?.outputs ?? NO_OUTPUTS;
  const hasOutputs = outputs.length > 0;
  const { view, layout, spacing, layoutAt, update, fit, zoomIn, zoomOut, zoomTo, canZoomIn, canZoomOut } = useOutputView(
    `${projectEpoch}|${activeMap?.id ?? ''}`,
    outputs,
    size,
  );
  const analysis = useMapAnalysis(activeMap);

  const [drag, setDrag] = useState<DragState | null>(null);
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const [popover, setPopover] = useState<Popover | null>(null);
  const [menu, setMenu] = useState<SliceMenu | null>(null);
  const [checksOpen, setChecksOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [splitDraft, setSplitDraft] = useState<{ request: object; split: Split | null } | null>(null);
  // The region a handle drag is at; nothing is stored before the release
  const [regionDrag, setRegionDrag] = useState<{ id: string; span: PanelSpan | null } | null>(null);
  const [fieldStatus, setFieldStatus] = useState<FieldStatus | null>(null);
  // A slice is held by the button that pressed it
  const [pressed, setPressed] = useState(false);
  const gestureRef = useRef<Gesture | null>(null);
  const stageRef = useRef<Konva.Stage | null>(null);
  const addButtonRef = useRef<HTMLButtonElement | null>(null);
  const editAnchorRef = useRef<HTMLElement | null>(null);

  const placed = useMemo(
    () => new Map(outputs.map((o) => [o.id, getPlacedSlices(o, patterns)])),
    [outputs, patterns],
  );
  const sliceCount = activeMap ? countSlices(activeMap) : 0;
  const slicesFull = sliceCount >= MAX_MAP_SLICES;

  useEffect(() => keepPatternTextures(patterns), [patterns]);
  // Looked up when a screen changes, not at every move of a drag. The logo version is part of the key, so a
  // custom logo that has been decoded draws them again.
  const usedKey = [logoVersion, ...new Set(outputs.flatMap((o) => o.slices.map((s) => s.patternId)))].join(' ');
  const textures = useMemo(() => {
    const used = new Set(usedKey.split(' ').slice(1));
    return new Map(patterns.filter((p) => used.has(p.id)).map((p) => [p.id, getPatternTexture(p)]));
  }, [usedKey, patterns]);

  // Everything below is in stage px
  const stageLayout = useMemo(() => {
    const shift = (r: Rect): Rect => ({ ...r, x: r.x + view.x, y: r.y + view.y });
    return { ...layout, frames: layout.frames.map((f) => ({ ...f, rect: shift(f.rect), header: shift(f.header) })) };
  }, [layout, view.x, view.y]);
  const frames = new Map(stageLayout.frames.map((f) => [f.outputId, f]));
  const { scale } = stageLayout;
  const selectedSet = new Set(selectedSliceIds);
  const selected = activeMap ? findPlacedSlices(activeMap, patterns, selectedSliceIds) : [];

  // ---- Split ----
  const splitTarget = splitRequest && activeMap ? findPlacedSlices(activeMap, patterns, [splitRequest.sliceId])[0] : undefined;
  let split: Split | null = null;
  if (splitRequest && splitTarget) {
    split =
      splitDraft?.request === splitRequest
        ? splitDraft.split
        : getDefaultSplit(splitTarget.output, splitTarget, splitRequest.axis);
    const range = split && getSplitRange(splitTarget.span, split.axis);
    split = split && range ? { axis: split.axis, after: Math.min(range.max, Math.max(range.min, split.after)) } : null;
  }
  // The split is part of the bar of its slice, so it goes with the selection
  const splitLost = splitRequest !== null && (!split || selected.length !== 1 || !selectedSet.has(splitRequest.sliceId));
  useEffect(() => {
    if (splitLost) closeSplit();
  }, [splitLost, closeSplit]);
  // It does not come back after a view switch
  useEffect(() => closeSplit, [closeSplit]);
  const splitting = splitRequest !== null && !splitLost;

  const applySplit = () => {
    if (splitTarget && split) splitSlice(splitTarget.slice.id, split);
    closeSplit();
  };

  /** Enter, Escape and the arrows of an open split, from its bar or with the focus on the stage. */
  const onSplitKey = (e: ReactKeyboardEvent | KeyboardEvent) => {
    if (!splitting || !splitTarget || !split || !splitRequest || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closeSplit();
    } else if (e.key === 'Enter') {
      // Enter on a button presses it; on the chosen direction there is nothing to press, so it splits
      const { target } = e;
      if (e.repeat || (target instanceof HTMLButtonElement && target.ariaPressed !== 'true')) return;
      e.preventDefault();
      applySplit();
    } else if (e.key.startsWith('Arrow')) {
      e.preventDefault();
      const range = getSplitRange(splitTarget.span, split.axis);
      const way = getLineStep(e.key, split.axis, splitTarget.slice.rotation);
      // An arrow along the line counts as in a number field
      const delta = way !== 0 ? way * (e.shiftKey ? NUDGE_BIG_PX : 1) : (getKeyStep(e) ?? 0);
      if (!range || delta === 0) return;
      const after = Math.min(range.max, Math.max(range.min, split.after + delta));
      setSplitDraft({ request: splitRequest, split: { axis: split.axis, after } });
    }
  };
  const splitKeyRef = useRef(onSplitKey);
  useLayoutEffect(() => {
    splitKeyRef.current = onSplitKey;
  });

  // ---- Notices and popovers ----
  useEffect(() => {
    if (notice === null) return;
    const timer = window.setTimeout(() => setNotice(null), NOTICE_MS);
    return () => window.clearTimeout(timer);
  }, [notice]);

  // What was open belongs to the map it was opened on
  const [openFor, setOpenFor] = useState(activeMap?.id);
  if (openFor !== activeMap?.id) {
    setOpenFor(activeMap?.id);
    setPopover(null);
    setMenu(null);
    setNotice(null);
  }

  const editOutput = popover?.kind === 'edit' ? outputs.find((o) => o.id === popover.outputId) : undefined;
  // Closed for good with its output or its button (an undo), so a redo does not bring it back without them
  if ((popover?.kind === 'edit' && !editOutput) || (popover?.kind === 'add' && !hasOutputs)) setPopover(null);
  const checks = sliceCount > 0 ? (analysis?.checks ?? []) : [];
  const checksShown = checksOpen && checks.length > 0;
  // An emptied list closes for good, so that a later check does not make it pop up by itself
  if (checksOpen && checks.length === 0) setChecksOpen(false);

  const canAutoPlace =
    analysis !== null &&
    ([...analysis.screens.values()].includes('partly') || analysis.checks.some((c) => c.kind === 'not-placed'));

  const runAutoPlace = () => {
    if (!activeMap) return;
    const { map, unplaced } = autoPlace(activeMap, patterns, sequentialIds(randomId()));
    if (countSlices(map) > MAX_MAP_SLICES) {
      setNotice(SLICE_LIMIT_MESSAGE);
      return;
    }
    autoPlaceSlices();
    const names = unplaced.flatMap((u) => {
      const pattern = patterns.find((p) => p.id === u.patternId);
      return pattern ? [getScreenLabel(pattern)] : [];
    });
    setNotice(names.length > 0 ? `No room for ${joinList(names)}` : null);
  };

  // ---- Commands ----
  useEditTarget(() => ({
    output: selectedSliceIds.length > 0,
    delete: selectedSliceIds.length > 0 ? () => removeSlices(selectedSliceIds) : null,
    selectAll: sliceCount > 0 ? selectAll : null,
  }));
  // A view switch in the middle of a drag
  useEffect(() => endGesture, []);

  useViewportCommands({
    zoomIn,
    zoomOut,
    fit,
    actualSize: () => zoomTo(1),
    zoomable: hasOutputs,
    canZoomIn,
    canZoomOut,
  });

  // Latest values for the window-level pointer listeners
  const latest = useRef({ stageLayout, outputs, placed, update, moveSlice, moveSlices, setRegion });
  useLayoutEffect(() => {
    latest.current = { stageLayout, outputs, placed, update, moveSlice, moveSlices, setRegion };
  });

  /** Ends the gesture; `commit` stores where the slices were dropped. */
  const endPointerGesture = useCallback((commit: boolean) => {
    const gesture = gestureRef.current;
    if (!gesture) return;
    gestureRef.current = null;
    setPressed(false);
    if (gesture.kind === 'pan') {
      setPanCursor(false);
      return;
    }
    if (gesture.kind === 'region') {
      setRegionDrag(null);
      if (!gesture.moved) return;
      // One action, so the whole drag is one step of the history
      if (commit && gesture.span) latest.current.setRegion(gesture.source.placed.slice.id, gesture.span);
      endGesture();
      return;
    }
    setDrag(null);
    if (!gesture.moved) return;
    // The dragged node is drawn anew and reports no leave
    const box = stageRef.current?.container();
    if (box) box.style.cursor = 'default';
    const { source, state } = gesture;
    if (commit && state?.target) {
      // One action, so the whole drag is one step of the history
      if (source.ids.length > 1) {
        if (state.dx !== 0 || state.dy !== 0) latest.current.moveSlices(source.ids, state.dx, state.dy);
      } else if (state.target !== source.origin || state.x !== source.primary.rect.x || state.y !== source.primary.rect.y) {
        latest.current.moveSlice(source.primary.slice.id, state.target, state.x, state.y);
      }
    }
    endGesture();
  }, []);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const g = gestureRef.current;
      const box = containerRef.current?.getBoundingClientRect();
      if (!g || !box) return;
      // A release that was not reported: the button of the gesture is no longer down
      if ((e.buttons & (g.kind === 'pan' ? 4 : 1)) === 0) {
        endPointerGesture(true);
        return;
      }
      if (g.kind === 'pan') {
        const dx = e.clientX - g.x;
        const dy = e.clientY - g.y;
        g.x = e.clientX;
        g.y = e.clientY;
        latest.current.update((v) => ({ ...v, x: v.x + dx, y: v.y + dy }));
        return;
      }
      const pointer = { x: e.clientX - box.left, y: e.clientY - box.top };
      if (!g.moved) {
        if (Math.hypot(e.clientX - g.x, e.clientY - g.y) < DRAG_START_PX) return;
        g.moved = true;
        beginGesture();
      }
      if (g.kind === 'region') {
        const { placed: held, side, edge } = g.source;
        const { pattern, slice } = held;
        const dx = e.clientX - g.x;
        const dy = e.clientY - g.y;
        const outward = { left: -dx, right: dx, top: -dy, bottom: dy }[side];
        const panel = isColumnEdge(edge) ? pattern.panelResX : pattern.panelResY;
        g.span = moveEdge(slice, pattern, edge, Math.round(outward / (panel * latest.current.stageLayout.scale)));
        setRegionDrag({ id: slice.id, span: g.span });
        return;
      }
      const { stageLayout: at, outputs: list, placed: slices } = latest.current;
      g.state = getDragState(g.source, pointer, at, list, slices, isSnapping(appSettings.getState().snapping, e.altKey));
      setDrag(g.state);
    };
    // Only the button that started the gesture ends it
    const onUp = (e: MouseEvent) => {
      if (e.button === (gestureRef.current?.kind === 'pan' ? 1 : 0)) endPointerGesture(true);
    };
    const onCancel = () => endPointerGesture(false);
    // Releasing Alt must not move the focus to the menu of the browser in the middle of a drag
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Alt' && gestureRef.current) e.preventDefault();
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      window.removeEventListener('keyup', onKeyUp);
      // A view switch in the middle of a gesture
      endPointerGesture(false);
    };
  }, [containerRef, endPointerGesture]);

  // Keyboard: Ctrl+A, Esc, Delete, arrows (Shift = 10 px) and R to rotate, as on the canvas
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || isModalOpen()) return;
      // Nothing else happens in the middle of a drag
      if (gestureRef.current && gestureRef.current.kind !== 'pan' && gestureRef.current.moved) {
        e.preventDefault();
        if (e.key === 'Escape') endPointerGesture(false);
        return;
      }
      if (isTextInput(e.target)) return;

      // An open split takes Enter, Escape and the arrows
      if (splitRequest && (e.key === 'Escape' || e.key === 'Enter' || e.key.startsWith('Arrow'))) {
        splitKeyRef.current(e);
        return;
      }

      if (matchesModShortcut(e, 'a', isMacPlatform())) {
        e.preventDefault();
        selectAll();
        return;
      }
      if (selectedSliceIds.length === 0) return;
      if (e.key === 'Escape') {
        select([]);
        return;
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        removeSlices(selectedSliceIds);
        return;
      }
      // The physical key, so that it works on any keyboard layout
      if (e.code === 'KeyR' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) {
        e.preventDefault();
        if (!e.repeat) rotate(selectedSliceIds);
        return;
      }
      const step = e.shiftKey ? NUDGE_BIG_PX : NUDGE_PX;
      const delta: Record<string, [number, number]> = {
        ArrowLeft: [-step, 0],
        ArrowRight: [step, 0],
        ArrowUp: [0, -step],
        ArrowDown: [0, step],
      };
      const d = delta[e.key];
      if (!d) return;
      e.preventDefault();
      // A held arrow is one step of the history
      runHeld(e.repeat, () => moveSlices(selectedSliceIds, d[0], d[1]));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedSliceIds, selectAll, select, removeSlices, rotate, moveSlices, endPointerGesture, splitRequest]);

  useWheelGestures(containerRef, (gesture, pointer) => {
    // A slice is held: it must not slide away under the pointer
    if (pointer.buttons & 1) return;
    const box = containerRef.current?.getBoundingClientRect();
    if (!box || !hasOutputs) return;
    const anchor = { x: pointer.clientX - box.left, y: pointer.clientY - box.top };
    update((v) => applyOutputGesture(v, gesture, anchor, layoutAt));
  });

  // ---- Pointer ----
  const stagePoint = (clientX: number, clientY: number) => {
    const box = containerRef.current?.getBoundingClientRect();
    return box ? { x: clientX - box.left, y: clientY - box.top } : { x: 0, y: 0 };
  };

  /** A press on a slice: Shift or Ctrl toggles it, else it is selected and can be dragged. */
  const pressSlice = (e: KonvaEventObject<MouseEvent>, current: PlacedSlice, frame: OutputFrame) => {
    if (e.evt.button !== 0) return; // other buttons bubble (the middle one pans)
    e.cancelBubble = true;
    const { id } = current.slice;
    if (e.evt.shiftKey || e.evt.ctrlKey || e.evt.metaKey) {
      toggle(id);
      return;
    }
    if (!selectedSet.has(id)) select([id]);
    if (gestureRef.current) return;
    const start = stagePoint(e.evt.clientX, e.evt.clientY);
    const point = toOutputPoint(frame, scale, start);
    const others = selectedSet.has(id) ? selectedSliceIds.filter((other) => other !== id) : [];
    gestureRef.current = {
      kind: 'slice',
      x: e.evt.clientX,
      y: e.evt.clientY,
      moved: false,
      state: null,
      source: {
        ids: [id, ...others],
        primary: current,
        origin: frame.outputId,
        grab: { x: point.x - current.rect.x, y: point.y - current.rect.y },
        start,
      },
    };
    // The bar comes on release, so that it never lands under the pointer
    setPressed(true);
  };

  const openMenu = (e: KonvaEventObject<PointerEvent>, sliceId: string) => {
    e.evt.preventDefault();
    if (gestureRef.current) return;
    const ids = selectedSet.has(sliceId) ? selectedSliceIds : [sliceId];
    if (!selectedSet.has(sliceId)) select([sliceId]);
    setMenu({ ...stagePoint(e.evt.clientX, e.evt.clientY), ids });
  };

  /**
   * A press on the stage first ends an open field edit: Konva acts on mousedown, before the browser blurs the
   * field (see InteractiveCanvas).
   */
  const endFieldEdit = (e: ReactMouseEvent) => {
    // A press in the bar of the selection is part of the edit
    if (isInObjectBar(e.target)) return;
    const field = document.activeElement;
    if (field instanceof HTMLElement && isTextEntry(field)) flushSync(() => leaveField(field));
  };

  // ---- Region handles ----
  const startRegionDrag = (placedSlice: PlacedSlice) => (side: Side, edge: Side, e: ReactMouseEvent) => {
    if (gestureRef.current) return;
    gestureRef.current = {
      kind: 'region',
      source: { placed: placedSlice, side, edge },
      x: e.clientX,
      y: e.clientY,
      moved: false,
      span: null,
    };
  };
  const stepRegion = (placedSlice: PlacedSlice) => (edge: Side, steps: number, repeat: boolean) => {
    const span = moveEdge(placedSlice.slice, placedSlice.pattern, edge, steps);
    // A held key is one step of the history
    if (span) runHeld(repeat, () => setRegion(placedSlice.slice.id, span));
  };

  // ---- Drop from the screens list ----
  const isScreenDrag = (e: ReactDragEvent) =>
    e.dataTransfer.types.includes(PATTERN_DRAG_TYPE) || e.dataTransfer.types.includes(GROUP_DRAG_TYPE);

  const dropFrameAt = (point: { x: number; y: number }) => getDropFrame(stageLayout, point, { ...point, width: 0, height: 0 });

  const handleDrop = (e: ReactDragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDropTarget(null);
    if (!activeMap) return;
    const point = stagePoint(e.clientX, e.clientY);
    const frame = dropFrameAt(point);
    const output = outputs.find((o) => o.id === frame?.outputId);
    if (!frame || !output) return;
    const at = toOutputPoint(frame, scale, point);
    // What is left to place of a screen is what gets dropped
    let added = 0;
    const sizeOf = (patternId: string) => {
      const pattern = patterns.find((p) => p.id === patternId);
      if (!pattern) return [];
      const spans = getUnplacedSpans(getCoverage(pattern, getScreenSlices(activeMap, patternId)));
      const [span] = spans;
      if (!span) return [];
      added += spans.length;
      const { width, height } = getSpanRect(span, pattern);
      return [{ patternId, width, height }];
    };

    const group = screenGroups.find((g) => g.id === e.dataTransfer.getData(GROUP_DRAG_TYPE));
    const complete = new Set(
      [...(analysis?.screens ?? [])].flatMap(([id, state]) => (state === 'placed' || state === 'check' ? [id] : [])),
    );
    const ids = group
      ? getUnplacedMembers(group, patterns, complete).map((p) => p.id)
      : [e.dataTransfer.getData(PATTERN_DRAG_TYPE)];
    const sizes = ids.flatMap(sizeOf);
    if (sizes.length === 0) return;
    if (sliceCount + added > MAX_MAP_SLICES) {
      setNotice(SLICE_LIMIT_MESSAGE);
      return;
    }
    const row = layoutGroupRow(sizes, { x: 0, y: 0 });
    const dropped = { ...getDropPosition(at, row, output), width: row.width, height: row.height };
    const others = (placed.get(output.id) ?? []).map((p) => p.rect);
    const snap = isSnapping(appSettings.getState().snapping, e.altKey);
    const snapped = snapSlicePosition(dropped, output, others, SNAP_SCREEN_PX / scale, snap);
    placeScreens(output.id, layoutGroupRow(sizes, { x: snapped.x, y: snapped.y }).entries);
  };

  // ---- What is drawn ----
  const dragged = new Set(drag?.ids ?? []);
  const targetId = drag?.target ?? dropTarget;

  /** Where a slice is now, also in the middle of a drag, and whether its screen top is marked. */
  const items = outputs.flatMap((output) => {
    const frame = frames.get(output.id);
    if (!frame) return [];
    const slices = placed.get(output.id) ?? [];
    const turned = slices.some((p) => p.slice.rotation !== 0);
    return slices.map((original) => {
      const id = original.slice.id;
      let current = original;
      let at = output;
      let stageRect: Rect | null = null;
      // What the slice gives up while a region handle is dragged, in stage px
      let left: Rect[] = [];
      if (regionDrag?.id === id && regionDrag.span) {
        current = getPlacedSlice(withRegion(original.slice, original.pattern, regionDrag.span), original.pattern) ?? original;
        const { x, y } = current.rect;
        left = getOutsideRects({ ...original.rect, x: original.rect.x - x, y: original.rect.y - y }, current.rect).map(
          (r) => toStageRect(frame, scale, { ...r, x: r.x + x, y: r.y + y }),
        );
      }
      if (drag && dragged.has(id)) {
        if (drag.ids.length > 1) {
          current = { ...original, rect: { ...original.rect, x: original.rect.x + drag.dx, y: original.rect.y + drag.dy } };
        } else if (drag.target) {
          current = { ...original, rect: { ...original.rect, x: drag.x, y: drag.y } };
          at = outputs.find((o) => o.id === drag.target) ?? output;
        } else {
          stageRect = drag.ghost;
        }
      }
      const atFrame = frames.get(at.id) ?? frame;
      const rect = stageRect ?? toStageRect(atFrame, scale, current.rect);
      const outside = stageRect ? [] : getOutsideRects(current.rect, at).map((r) => toStageRect(atFrame, scale, r));
      return {
        id,
        output: at,
        original,
        originRect: toStageRect(frame, scale, original.rect),
        origin: frame,
        current,
        rect,
        /** Dragged where no output is, so it is in none for now. */
        loose: stageRect !== null,
        outside,
        left,
        showTop: current.slice.rotation !== 0 || turned,
        mark: current.slice.rotation !== 0 || turned ? getTopMark(rect, current.slice.rotation) : undefined,
      };
    });
  });

  // ---- The bar of the selection ----
  const selectedItems = items.filter((item) => selectedSet.has(item.id));
  const single = selectedItems.length === 1 ? selectedItems[0] : undefined;
  const barTarget = getSelectionBounds(selectedItems.map((item) => item.rect));
  const barHidden = pressed || drag !== null || regionDrag !== null;
  const selectedOutputs = new Set(selectedItems.map((item) => item.output.id));
  const barOwn = stageLayout.frames.filter((f) => selectedOutputs.has(f.outputId)).map((f) => f.header);
  const barAvoid: Rect[] = [
    ...stageLayout.frames.filter((f) => !selectedOutputs.has(f.outputId)).map((f) => f.header),
    ...items.filter((item) => !selectedSet.has(item.id)).map((item) => item.rect),
    ADD_BUTTON,
    { ...ADD_BUTTON, x: size.width - 16 - AUTO_PLACE_WIDTH, width: AUTO_PLACE_WIDTH },
    {
      x: (size.width - ZOOM_TOOLBAR.width) / 2,
      y: size.height - ZOOM_TOOLBAR.bottom - ZOOM_TOOLBAR.height,
      width: ZOOM_TOOLBAR.width,
      height: ZOOM_TOOLBAR.height,
    },
  ];

  /** The bar shows the position of a selected slice, so its label leaves it out. */
  const detailsOf = (item: (typeof items)[number]) =>
    getSliceDetails(item.current, !selectedSet.has(item.id) || drag !== null);
  // What the label of the selected slice has no room for stands in the status bar
  let unlabelled: string | null = null;
  if (single && !drag) {
    const { span, pattern, rect, slice } = single.current;
    const details = detailsOf(single);
    const layout = getLabelLayout(single.rect, getSliceLabel(span, pattern), details, single.mark);
    if (!layout?.wholeName || layout.line !== details[0]) {
      const turned = slice.rotation !== 0 ? `, rotated ${slice.rotation}` : '';
      unlabelled = `${getSliceTitle(span, pattern)}: ${rect.width} x ${rect.height} px${turned}`;
    }
  }
  const resting = items.filter((item) => !dragged.has(item.id));
  const moving = items.filter((item) => dragged.has(item.id));
  // Where slices of one output lie on each other, also in the middle of a drag
  const overlaps = outputs.flatMap((output) => {
    const frame = frames.get(output.id);
    if (!frame) return [];
    const own = items.filter((item) => item.output.id === output.id && !item.loose);
    return getOverlapRects(own.map((item) => item.current.rect)).map((r) => toStageRect(frame, scale, r));
  });

  const shape = (item: (typeof items)[number], opacity?: number) => (
    <SliceShape
      key={item.id}
      placed={item.current}
      texture={textures.get(item.current.pattern.id) ?? null}
      rect={item.rect}
      outside={item.outside}
      showTop={item.showTop}
      opacity={opacity}
      colors={colors}
      hatch={hatch}
      onMouseDown={(e) => pressSlice(e, item.original, item.origin)}
      onContextMenu={(e) => openMenu(e, item.id)}
    />
  );

  // The split line and the two ranges, over the slice that is being cut
  let preview: { line: number[]; labels: { rect: Rect; text: string; mark?: TopMark }[] } | null = null;
  const splitItem = splitTarget && items.find((item) => item.id === splitTarget.slice.id);
  if (split && splitItem) {
    const { span, pattern, source, slice } = splitItem.current;
    const column = split.axis === 'column';
    const first = column ? span.col : span.row;
    const count = column ? span.cols : span.rows;
    const near = split.after - first + 1;
    const cut = near * (column ? pattern.panelResX : pattern.panelResY);
    const full = { width: source.width, height: source.height };
    const parts = [
      column ? { x: 0, y: 0, width: cut, height: full.height } : { x: 0, y: 0, width: full.width, height: cut },
      column
        ? { x: cut, y: 0, width: full.width - cut, height: full.height }
        : { x: 0, y: cut, width: full.width, height: full.height - cut },
    ].map((part) => {
      const turnedPart = rotateSubRect(part, full, slice.rotation);
      return toStageRect(splitItem.origin, scale, {
        ...turnedPart,
        x: turnedPart.x + splitItem.current.rect.x,
        y: turnedPart.y + splitItem.current.rect.y,
      });
    });
    const [a, b] = parts as [Rect, Rect];
    const vertical = a.width < splitItem.rect.width - 0.5;
    const x = Math.max(a.x, b.x);
    const y = Math.max(a.y, b.y);
    const range = (from: number, lines: number) =>
      `${column ? '' : 'rows '}${lines === 1 ? from : `${from}-${from + lines - 1}`}`;
    preview = {
      line: vertical ? [x, a.y - 8, x, a.y + a.height + 8] : [a.x - 8, y, a.x + a.width + 8, y],
      labels: [
        { rect: a, text: range(first, near), mark: getPartMark(splitItem.mark, a, splitItem.rect) },
        { rect: b, text: range(split.after + 1, count - near), mark: getPartMark(splitItem.mark, b, splitItem.rect) },
      ],
    };
  }

  // ---- Status bar ----
  const metrics: string[] = [];
  if (activeMap) {
    metrics.push(formatCount(sliceCount, 'slice'));
    // In a narrow window the facts about several selected slices give their room to the hint
    const short = size.width < NARROW_STAGE && selected.length > 1;
    if (sliceCount > 0 && !short) {
      const screens = [...new Set(selected.map((s) => s.pattern))];
      metrics.push((screens.length > 0 && getCompleteScreensText(activeMap, screens)) || 'pixel for pixel, 1:1');
    }
    if (selected.length > 1) metrics.push(`${selected.length} selected`);
    if (unlabelled && !short) metrics.push(unlabelled);
  }
  const toggleChecks = () => setChecksOpen((open) => !open);
  const chip = (level: 'error' | 'warning' | 'note'): StatusNotice[] => {
    const found = checks.filter((c) => c.level === level);
    const [first] = found;
    if (!first) return [];
    const single = found.length === 1;
    const text = single ? first.text : formatCount(found.length, level);
    // A count of errors or warnings stays whole in a narrow bar; a text and the notes may be cut
    const keep = !single && level !== 'note';
    return [{ id: level, text, details: 'Show the checks', tone: level, keep, onClick: toggleChecks }];
  };
  // The output a drag is over, of a slice or of a row from the screens list
  const targetName = outputs.find((o) => o.id === targetId)?.name;
  let hint: string | undefined;
  let hintTone: 'warning' | 'error' | undefined;
  if (regionDrag) {
    const item = items.find((i) => i.id === regionDrag.id);
    const change =
      activeMap && item && regionDrag.span
        ? getRegionText(activeMap, item.current.pattern, regionDrag.id, regionDrag.span)
        : null;
    hint = change ? `Release: ${change}. Esc cancels.` : 'Drag to whole columns or rows. Esc cancels.';
  } else if (drag) {
    if (!drag.target) hint = 'Release outside an output to cancel.';
    // At 0, 0 with a guide: snapped there, not just put there with snapping off
    else if (drag.x === 0 && drag.y === 0 && drag.ids.length === 1 && drag.vertical.length > 0) {
      hint = `Release to place. It snaps to the corner of ${targetName}.`;
    } else hint = `Release to place in ${targetName}.`;
  } else if (targetName !== undefined) hint = `Release to place in ${targetName}.`;
  else if (fieldStatus && !barHidden) {
    hint = fieldStatus.text;
    if (fieldStatus.tone !== 'info') hintTone = fieldStatus.tone;
  } else if (splitting && split) {
    hint = `${split.axis === 'column' ? 'Left / Right' : 'Up / Down'} move the line. Enter splits, Esc cancels.`;
  } else if (checksShown) hint = 'Click a check to select its slice';
  else if (notice) hint = notice;
  else if (selected.length > 1) hint = `Arrows move ${selected.length === 2 ? 'both' : 'them'}. R rotates, Del removes.`;
  else if (selected.length === 1) {
    hint = `Alt ${snapping ? 'disables snapping' : 'turns snapping on'}. Enter: type X and Y.`;
  } else if (hasOutputs) {
    hint = sliceCount > 0 ? 'Click a slice to edit it, or drag a screen into an output.' : 'Drag a screen into an output';
  }

  const selectCheck = (check: OutputCheck) => {
    const [sliceId] = check.sliceIds;
    if (sliceId !== undefined) select([sliceId]);
  };

  const menuPlaced = menu && activeMap ? findPlacedSlices(activeMap, patterns, menu.ids) : [];
  const menuSingle = menuPlaced.length === 1 ? menuPlaced[0] : undefined;
  const splitFrom = (axis: SplitAxis) => ({
    disabled: slicesFull || !menuSingle || !getSplitRange(menuSingle.span, axis),
    onSelect: () => menuSingle && openSplit({ sliceId: menuSingle.slice.id, axis }),
  });

  return (
    <div className="flex h-full w-full flex-col">
      <div className="relative min-h-0 flex-1">
        {/* Before the stage in the DOM, so that Tab comes to them before the frame menus */}
        {hasOutputs && (
          <>
            <Button
              ref={addButtonRef}
              size="sm"
              icon={<Plus size={14} aria-hidden />}
              aria-haspopup="dialog"
              aria-expanded={popover?.kind === 'add'}
              onClick={() => setPopover((p) => (p?.kind === 'add' ? null : { kind: 'add' }))}
              className="absolute! top-3 left-4 z-[1] rounded-full! aria-expanded:border-(--focus)"
            >
              Add outputs
            </Button>
            <Tooltip content={slicesFull ? SLICE_LIMIT_MESSAGE : ''} className="absolute! top-3 right-4 z-[1]">
              <Button size="sm" disabled={!canAutoPlace || slicesFull} onClick={runAutoPlace} className="rounded-full!">
                Auto place
              </Button>
            </Tooltip>
          </>
        )}
        <div
          ref={containerRef}
          className="absolute inset-0 overflow-clip"
          style={{ backgroundColor: colors.background }}
          // Pointer down comes before the mousedown that Konva acts on
          onPointerDownCapture={endFieldEdit}
          onMouseDown={(e) => {
            if (e.button !== 1) return;
            // Also prevents the autoscroll of the browser
            e.preventDefault();
            if (gestureRef.current || !hasOutputs) return;
            gestureRef.current = { kind: 'pan', x: e.clientX, y: e.clientY };
            setPanCursor(true);
          }}
          onDragOver={(e) => {
            if (!hasOutputs || !isScreenDrag(e)) return;
            e.preventDefault();
            const frame = dropFrameAt(stagePoint(e.clientX, e.clientY));
            e.dataTransfer.dropEffect = frame ? 'copy' : 'none';
            setDropTarget(frame?.outputId ?? null);
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDropTarget(null);
          }}
          onDrop={handleDrop}
        >
          {size.width > 0 && size.height > 0 && (
            <Stage
              ref={stageRef}
              width={size.width}
              height={size.height}
              onMouseDown={(e) => {
                if (e.evt.button !== 0 || e.target !== e.target.getStage()) return;
                setChecksOpen(false);
                if (!e.evt.shiftKey && !e.evt.ctrlKey && !e.evt.metaKey) select([]);
              }}
              onContextMenu={(e) => e.evt.preventDefault()}
            >
              <Layer listening={false}>
                {outputs.map((output) => {
                  const frame = frames.get(output.id);
                  if (!frame) return null;
                  const { x, y, width, height } = frame.rect;
                  const failed = analysis?.checks.some((c) => c.level === 'error' && c.outputId === output.id);
                  const stroke = output.id === targetId ? colors.selection : failed ? colors.error : colors.frame;
                  const border = output.id === targetId || failed ? 2 : 1;
                  return [
                    <KonvaRect
                      key={output.id}
                      x={x - border / 2}
                      y={y - border / 2}
                      width={width + border}
                      height={height + border}
                      fill={colors.raster}
                      stroke={stroke}
                      strokeWidth={border}
                    />,
                    output.slices.length === 0 && (
                      <Text
                        key={`${output.id}-empty`}
                        x={x}
                        y={y}
                        width={width}
                        height={height}
                        align="center"
                        verticalAlign="middle"
                        text={width >= 40 && height >= 16 ? 'Empty' : ''}
                        fontSize={12}
                        fill={colors.caption}
                      />
                    ),
                  ];
                })}
              </Layer>
              <Layer>{resting.map((item) => shape(item))}</Layer>
              <Layer listening={false}>
                {items.map((item) =>
                  item.left.map((part, i) => (
                    <KonvaRect
                      key={`left-${item.id}-${i}`}
                      {...part}
                      fillPatternImage={hatch}
                      opacity={0.6}
                      stroke={colors.outline}
                      strokeWidth={1}
                      dash={[4, 3]}
                    />
                  )),
                )}
                {moving.map((item) => (
                  <KonvaRect
                    key={`origin-${item.id}`}
                    {...item.originRect}
                    stroke={colors.caption}
                    strokeWidth={1.5}
                    dash={[6, 4]}
                  />
                ))}
                {moving.map((item) => shape(item, 0.85))}
                <Hatch rects={overlaps} hatch={hatch} colors={colors} />
                {items.map((item) => {
                  if (item.id === splitItem?.id && preview) return null;
                  // While several move, each keeps its own label
                  return (
                    <SliceLabel
                      key={`label-${item.id}`}
                      rect={item.rect}
                      name={getSliceLabel(item.current.span, item.current.pattern)}
                      details={detailsOf(item)}
                      mark={item.mark}
                      colors={colors}
                    />
                  );
                })}
                {items
                  .filter((item) => selectedSet.has(item.id))
                  .map((item) => (
                    <KonvaRect
                      key={`selected-${item.id}`}
                      x={item.rect.x - 2}
                      y={item.rect.y - 2}
                      width={item.rect.width + 4}
                      height={item.rect.height + 4}
                      stroke={colors.outline}
                      strokeWidth={2}
                    />
                  ))}
                {outputs.map((output) => {
                  const frame = frames.get(output.id);
                  if (!frame) return null;
                  const over = items
                    .filter((item) => item.output.id === output.id && item.outside.length > 0)
                    .map((item) => {
                      const { rect } = item.current;
                      return {
                        px: Math.max(-rect.x, -rect.y, rect.x + rect.width - output.width, rect.y + rect.height - output.height),
                        bottom: item.rect.y + item.rect.height,
                      };
                    });
                  if (over.length === 0) return null;
                  return (
                    <Text
                      key={`over-${output.id}`}
                      x={frame.rect.x + frame.rect.width - 160}
                      y={Math.max(frame.rect.y + frame.rect.height, ...over.map((o) => o.bottom)) + 6}
                      width={160}
                      align="right"
                      text={`${Math.max(...over.map((o) => o.px))} px outside`}
                      fontSize={11}
                      fill={colors.error}
                    />
                  );
                })}
                {preview && (
                  <>
                    <Line points={preview.line} stroke={colors.outline} strokeWidth={2} dash={[6, 4]} />
                    {preview.labels.map((label) => (
                      <SliceLabel key={label.text} rect={label.rect} name={label.text} details={[]} mark={label.mark} colors={colors} />
                    ))}
                  </>
                )}
                {drag?.target &&
                  (() => {
                    const frame = frames.get(drag.target);
                    if (!frame) return null;
                    const { x, y, width, height } = frame.rect;
                    // A label beside a frame at the right edge of the stage comes in over the frame
                    const inStage = (left: number) => Math.min(left, size.width - GUIDE_LABEL_ROOM);
                    return (
                      <>
                        {drag.vertical.map((at) => (
                          <Line key={`v${at}`} points={[x + at * scale, y - 20, x + at * scale, y + height + 28]} stroke={colors.guide} strokeWidth={1} />
                        ))}
                        {drag.horizontal.map((at) => (
                          <Line key={`h${at}`} points={[x - 20, y + at * scale, x + width + 28, y + at * scale]} stroke={colors.guide} strokeWidth={1} />
                        ))}
                        {drag.vertical.map((at) => (
                          <Text key={`vt${at}`} x={inStage(x + at * scale + 6)} y={y + height + 12} text={`x ${at}`} fontSize={11} fill={colors.guide} />
                        ))}
                        {drag.horizontal.map((at) => (
                          <Text key={`ht${at}`} x={inStage(x + width + 12)} y={y + at * scale + 4} text={`y ${at}`} fontSize={11} fill={colors.guide} />
                        ))}
                      </>
                    );
                  })()}
              </Layer>
            </Stage>
          )}

          {outputs.map((output, index) => {
            const frame = frames.get(output.id);
            if (!frame) return null;
            const own = analysis?.checks.filter((c) => c.level === 'error' && c.outputId === output.id) ?? [];
            return (
              <FrameHeader
                key={output.id}
                output={output}
                rect={frame.header}
                spill={spacing.gap - HEADER_CLEARANCE}
                flag={own.some((c) => c.kind === 'outside') ? 'Outside' : own.length > 0 ? 'Overlap' : null}
                first={index === 0}
                last={index === outputs.length - 1}
                onEdit={(anchor) => {
                  editAnchorRef.current = anchor;
                  setPopover({ kind: 'edit', outputId: output.id });
                }}
                onMove={(step) => moveOutput(output.id, step)}
                onRemove={() => removeOutput(output.id)}
              />
            );
          })}

          {barTarget && (
            // Keyed by the selection: nothing held for one carries over to another. The region handles beside it
            // are keyed by the same slice, so each key names its element
            <ObjectBar
              key={`bar ${selectedSliceIds.join(' ')}`}
              label={selectedItems.length === 1 ? 'Selected slice' : 'Selected slices'}
              target={barTarget}
              view={size}
              own={barOwn}
              avoid={barAvoid}
              hidden={barHidden}
              viewKey={`${view.x} ${view.y} ${view.scale}`}
              keyboardEntry={!splitting}
            >
              {splitting && split && splitTarget && splitRequest ? (
                <SplitBar
                  placed={splitTarget}
                  split={split}
                  onAxis={(axis) =>
                    setSplitDraft({ request: splitRequest, split: getDefaultSplit(splitTarget.output, splitTarget, axis) })
                  }
                  onAfter={(after) => setSplitDraft({ request: splitRequest, split: { axis: split.axis, after } })}
                  onApply={applySplit}
                  onClose={closeSplit}
                  onKey={onSplitKey}
                />
              ) : (
                <SliceBar selected={selected} onStatus={setFieldStatus} />
              )}
            </ObjectBar>
          )}
          {single && !splitting && !drag && !pressed && (
            <RegionHandles
              key={`region ${single.current.slice.id}`}
              placed={single.current}
              rect={single.rect}
              onDragStart={startRegionDrag(single.original)}
              onStep={stepRegion(single.original)}
            />
          )}

          <ZoomToolbar
            scale={view.scale}
            onZoomIn={zoomIn}
            onZoomOut={zoomOut}
            onFit={fit}
            onActualSize={() => zoomTo(1)}
            onZoomTo={zoomTo}
            canZoomIn={canZoomIn}
            canZoomOut={canZoomOut}
            fitTooltip="Fit all outputs"
            disabled={!hasOutputs}
          />
        </div>

        {!activeMap && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1 px-6 text-center">
            <h2 className="text-title font-semibold text-fg">No output map</h2>
            <p className="max-w-sm text-body text-fg-muted">An output map shows how the screens sit in the outputs of the media server.</p>
            <Button variant="primary" icon={<Plus size={16} aria-hidden />} onClick={addMap} className="pointer-events-auto mt-3">
              New map
            </Button>
          </div>
        )}

        {activeMap && !hasOutputs && (
          // Scrolls in a short window, above the zoom toolbar
          <div className="absolute inset-x-0 top-0 bottom-14 flex overflow-y-auto p-4">
            <section aria-label="Add outputs" className="m-auto rounded-panel border border-popover bg-panel p-4 shadow-popover">
              <h2 className="mb-3 text-title font-semibold text-fg">Add outputs</h2>
              <AddOutputsForm key={activeMap.id} onSubmit={addOutputs} enterToButton />
            </section>
          </div>
        )}

        {popover?.kind === 'add' && hasOutputs && (
          <StagePopover anchorRef={addButtonRef} label="Add outputs" onClose={() => setPopover(null)}>
            <AddOutputsForm
              room={MAX_OUTPUTS - outputs.length}
              onSubmit={(request) => {
                addOutputs(request);
                setPopover(null);
              }}
            />
          </StagePopover>
        )}
        {editOutput && (
          <StagePopover anchorRef={editAnchorRef} label={`Edit ${editOutput.name}`} onClose={() => setPopover(null)}>
            <OutputForm
              key={editOutput.id}
              mode="edit"
              initial={{ ...editOutput, count: 1 }}
              onSubmit={({ name, width, height, refreshHz }) => {
                updateOutput(editOutput.id, { name, width, height, refreshHz });
                setPopover(null);
              }}
              onCancel={() => setPopover(null)}
            />
          </StagePopover>
        )}

        {checksShown && activeMap && (
          <ChecksPanel
            mapName={activeMap.name || 'Untitled'}
            checks={checks}
            onSelect={selectCheck}
            onAccept={acceptGrid}
            onClose={() => setChecksOpen(false)}
          />
        )}

        {/* Always there, so that its point exists before the menu is placed at it */}
        <Menu
          label="Slice actions"
          align="start"
          open={menu !== null}
          onOpenChange={(open) => !open && setMenu(null)}
          renderTrigger={(props) => (
            <button
              ref={props.ref}
              type="button"
              tabIndex={-1}
              aria-hidden
              className="pointer-events-none absolute size-0 opacity-0"
              style={{ left: menu?.x ?? 0, top: menu?.y ?? 0 }}
            />
          )}
          items={[
            { type: 'item', id: 'rotate', label: 'Rotate by 90', icon: <RotateCw size={16} aria-hidden />, shortcut: 'R', onSelect: () => menu && rotate(menu.ids) },
            { type: 'item', id: 'column', label: 'Split by column...', icon: <Columns2 size={16} aria-hidden />, ...splitFrom('column') },
            { type: 'item', id: 'row', label: 'Split by row...', icon: <Rows2 size={16} aria-hidden />, ...splitFrom('row') },
            { type: 'separator', id: 'sep' },
            { type: 'item', id: 'remove', label: 'Remove from output', icon: <X size={16} aria-hidden />, shortcut: 'Del', danger: true, onSelect: () => menu && removeSlices(menu.ids) },
          ]}
        />
      </div>
      <ViewportStatusBar
        metrics={metrics}
        notices={[...chip('error'), ...chip('warning'), ...chip('note')]}
        hint={hint}
        hintTone={hintTone}
        shortcutsTitle="Outputs shortcuts"
        shortcuts={OUTPUTS_SHORTCUTS}
      />
    </div>
  );
}
