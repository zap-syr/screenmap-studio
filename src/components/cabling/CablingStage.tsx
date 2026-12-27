import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { readDocumentCablingColors } from '../../lib/cabling/colors';
import { drawStage, type LabelBox } from '../../lib/cabling/draw';
import { drawChain, extendPath, getNeighbor, type Direction } from '../../lib/cabling/edit';
import { getFirstFree } from '../../lib/cabling/fix';
import { getPresentMask, getUnfedPanels, isPresent } from '../../lib/cabling/grid';
import { getChainAt, getChainPoint, getPanelAt, type StageLayout } from '../../lib/cabling/layout';
import { formatTaken } from '../../lib/cabling/text';
import type { StageChain } from '../../lib/cabling/view';
import { isModalOpen, isTextInput } from '../../lib/domFocus';
import { setPanCursor } from '../../lib/panCursor';
import type { ViewTransform } from '../../lib/viewZoom';
import { useUnits } from '../../store/appSettingsStore';
import { beginGesture, endGesture, runHeld } from '../../store/historyStamp';
import type { PanelKey, RouteSettings } from '../../types/cabling';
import type { Size } from '../../types/canvas';
import type { PatternConfig } from '../../types/pattern';
import { formatShortcut, isMacPlatform } from '../ui/textHelpers';

export interface CablingStageProps {
  screen: PatternConfig;
  layout: StageLayout;
  view: ViewTransform;
  size: Size;
  chains: readonly StageChain[];
  unconnected: readonly PanelKey[];
  picked: number | null;
  /** What a new chain is drawn as: the port or number of "Next"; null when no port is free. */
  created: Omit<StageChain, 'panels'> | null;
  /** The panel offered as the start of the next chain. Nothing is stored for it. */
  pending: PanelKey | null;
  onPending: (panel: PanelKey | null) => void;
  settings: RouteSettings;
  onPick: (index: number | null) => void;
  /** A finished drawing: the path of the chain at `index`, or of a new chain with null. */
  onDraw: (index: number | null, path: PanelKey[]) => void;
  onDelete: (index: number) => void;
  onPan: (dx: number, dy: number) => void;
  /** Whether a chain is being drawn, and what the last drawing took from other chains. */
  onStatus: (status: { drawing: boolean; note: string | null }) => void;
  /** Called when a drawing changed what had no room, or how far its labels reach above and below the screen. */
  onDrawn: (drawn: { labels: boolean; lengths: boolean; top: number; bottom: number }) => void;
}

/** The pointer has this long a reach around the handle at the end of the picked chain. */
const HANDLE_REACH_PX = 11;

interface Drawing {
  index: number | null;
  path: PanelKey[];
}

type Gesture =
  | { kind: 'pan'; pointer: number; x: number; y: number }
  /** Pressed on a panel: a click until the pointer draws a second panel. */
  | { kind: 'press'; pointer: number; panel: PanelKey; x: number; y: number }
  | { kind: 'draw'; pointer: number; drawing: Drawing; x: number; y: number };

const ARROWS: Record<string, Direction> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
const MIRRORED: Record<Direction, Direction> = { up: 'up', down: 'down', left: 'right', right: 'left' };

/**
 * The drawing of one screen and the editing of its chains by hand. A click on a free panel offers it as the start
 * of the next chain, from where the arrows route. A drag from the end of the picked chain takes it on, any other
 * drag draws a new chain, so none is replaced without being asked; Shift jumps to a panel that does not touch.
 * Nothing is written while only a start is offered, or until the button of a drag is released.
 */
export default function CablingStage({
  screen,
  layout,
  view,
  size,
  chains,
  unconnected,
  picked,
  created,
  pending,
  onPending,
  settings,
  onPick,
  onDraw,
  onDelete,
  onPan,
  onStatus,
  onDrawn,
}: CablingStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const unitSystem = useUnits();
  const [colors] = useState(() => readDocumentCablingColors());
  const [drawing, setDrawing] = useState<Drawing | null>(null);
  const gesture = useRef<Gesture | null>(null);
  const boxes = useRef<LabelBox[]>([]);
  const reported = useRef('');

  // Without a free port a new chain still needs a color while it is drawn
  const used = new Set(chains.map((chain) => chain.color));
  let color = 0;
  while (used.has(color)) color++;
  const fallback: Omit<StageChain, 'panels'> =
    created ?? { label: 'new', endLabel: null, endMark: false, level: 'ok', color };
  const preview = drawing ? drawChain(chains, drawing.index, drawing.path, fallback) : null;
  const offered = !preview && picked === null && pending !== null && created !== null;
  const shown = preview
    ? preview.chains
    : offered
      ? [...chains, { ...created, endMark: false, panels: [pending] }]
      : chains;
  const before = drawing?.index == null ? undefined : chains[drawing.index];
  const fresh = drawing ? drawing.path.filter((key) => !before?.panels.includes(key)) : null;
  // Taking panels off an existing chain shows at once which ones are then fed by none
  const loose = preview && before ? getUnfedPanels(screen, preview.chains) : unconnected;

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || size.width === 0) return;
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(size.width * ratio);
    const height = Math.round(size.height * ratio);
    if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const scene = {
      screen,
      chains: shown,
      unconnected: loose,
      picked: preview ? preview.index : picked,
      drawing: fresh,
      pending: offered ? chains.length : null,
      unitSystem,
    };
    const drawn = drawStage(ctx, scene, layout, view, size, colors);
    boxes.current = drawn.boxes;
    const top = Math.ceil(drawn.beyond.top);
    const bottom = Math.ceil(drawn.beyond.bottom);
    const report = `${drawn.hiddenLabels}|${drawn.hiddenLengths}|${top}|${bottom}`;
    if (report === reported.current) return;
    reported.current = report;
    onDrawn({ labels: drawn.hiddenLabels, lengths: drawn.hiddenLengths, top, bottom });
  });

  const screenPoint = (e: { clientX: number; clientY: number }) => {
    const box = canvasRef.current!.getBoundingClientRect();
    return { x: e.clientX - box.left, y: e.clientY - box.top };
  };
  const panelAt = (x: number, y: number) => {
    const key = getPanelAt(layout, (x - view.x) / view.scale, (y - view.y) / view.scale);
    return key && isPresent(key, screen, getPresentMask(screen)) ? key : null;
  };

  /** The hint after a drawing: what it took from other chains. */
  const describe = (index: number | null, taken: { chain: number; count: number }[]) => {
    if (taken.length === 0) return null;
    const name = index === null ? 'The new chain' : chains[index]!.label;
    const takes = taken.map(({ chain, count }) => ({ count, from: chains[chain]!.label }));
    return `${formatTaken(name, takes)} ${formatShortcut('Ctrl+Z', isMacPlatform())} undoes.`;
  };

  const commit = ({ index, path }: Drawing) => {
    const current = index === null ? null : chains[index]?.panels;
    if (current && current.length === path.length && current.every((key, i) => key === path[i])) return;
    const result = drawChain(chains, index, path, fallback);
    onPending(null);
    onDraw(index, path);
    onPick(result.index);
    onStatus({ drawing: false, note: describe(index, result.taken) });
  };

  const end = () => {
    const current = gesture.current;
    if (!current) return;
    gesture.current = null;
    if (current.kind === 'pan') setPanCursor(false);
    if (current.kind === 'draw') {
      endGesture();
      setDrawing(null);
      onStatus({ drawing: false, note: null });
    }
  };
  // Another window taking over, or the stage going away, ends a gesture without its effect
  const endRef = useRef(end);
  useLayoutEffect(() => {
    endRef.current = end;
  });
  useEffect(() => {
    const cancel = () => endRef.current();
    window.addEventListener('blur', cancel);
    return () => {
      window.removeEventListener('blur', cancel);
      cancel();
    };
  }, []);

  const startDrawing = (pointer: number, next: Drawing, x: number, y: number) => {
    gesture.current = { kind: 'draw', pointer, drawing: next, x, y };
    // Nothing is undone under a chain that is being drawn
    beginGesture();
    onPending(null);
    setDrawing(next);
    onStatus({ drawing: true, note: null });
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    // A second button does not replace a running gesture
    if (gesture.current) return;
    const { x, y } = screenPoint(e);
    if (e.button === 1) {
      gesture.current = { kind: 'pan', pointer: e.pointerId, x: e.clientX, y: e.clientY };
      setPanCursor(true);
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const chain = picked === null ? undefined : chains[picked];
    if (chain) {
      const handle = getChainPoint(layout, chain.panels[chain.panels.length - 1]!);
      if (Math.hypot(view.x + handle.x * view.scale - x, view.y + handle.y * view.scale - y) <= HANDLE_REACH_PX) {
        startDrawing(e.pointerId, { index: picked, path: [...chain.panels] }, x, y);
        return;
      }
    }
    const label = boxes.current.findLast((b) => x >= b.x && x <= b.x + b.width && y >= b.y && y <= b.y + b.height);
    // The label of an offered start is no chain yet
    if (label && label.chain < chains.length) {
      onPick(label.chain);
      onPending(null);
      return;
    }
    const panel = panelAt(x, y);
    if (panel) gesture.current = { kind: 'press', pointer: e.pointerId, panel, x, y };
    else {
      onPick(null);
      onPending(null);
    }
  };

  /** What a drag from this panel draws: the picked chain goes on from its end, anywhere else a new one begins. */
  const startOf = (panel: PanelKey): Drawing => {
    const chain = picked === null ? undefined : chains[picked];
    return chain?.panels[chain.panels.length - 1] === panel
      ? { index: picked, path: [...chain.panels] }
      : { index: null, path: [panel] };
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const current = gesture.current;
    if (!current || current.pointer !== e.pointerId) return;
    // A release that was not reported
    if ((e.buttons & (current.kind === 'pan' ? 4 : 1)) === 0) {
      end();
      return;
    }
    if (current.kind === 'pan') {
      onPan(e.clientX - current.x, e.clientY - current.y);
      current.x = e.clientX;
      current.y = e.clientY;
      return;
    }
    const { x, y } = screenPoint(e);
    const origin = current.kind === 'draw' ? current.drawing : startOf(current.panel);
    let path = origin.path;
    if (e.shiftKey) {
      // A jump goes to where the pointer is, not to everything it passed
      const panel = panelAt(x, y);
      if (panel) path = extendPath(path, panel, screen, true);
    } else {
      // A fast drag: every panel on the way counts
      const step = (Math.min(layout.cellWidth, layout.cellHeight) * view.scale) / 3;
      const count = Math.min(500, Math.max(1, Math.ceil(Math.hypot(x - current.x, y - current.y) / step)));
      for (let i = 1; i <= count; i++) {
        const panel = panelAt(current.x + ((x - current.x) * i) / count, current.y + ((y - current.y) * i) / count);
        if (panel && panel !== path[path.length - 1]) path = extendPath(path, panel, screen);
      }
    }
    current.x = x;
    current.y = y;
    if (path.join() === origin.path.join()) return;
    const next = { index: origin.index, path };
    if (current.kind === 'draw') {
      current.drawing = next;
      setDrawing(next);
    } else startDrawing(e.pointerId, next, x, y);
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const current = gesture.current;
    if (!current || current.pointer !== e.pointerId) return;
    // Only the button that started the gesture ends it
    if (e.button !== (current.kind === 'pan' ? 1 : 0)) return;
    if (current.kind === 'press') {
      // A wired panel picks its chain, a free one is offered as the next start
      const at = getChainAt(chains, current.panel);
      onPick(at < 0 ? null : at);
      onPending(at < 0 && created ? current.panel : null);
    }
    end();
    if (current.kind === 'draw') commit(current.drawing);
  };

  // Esc cancels a drawing, drops an offered start, then leaves the picked chain; Enter keeps a start, or closes the
  // chain and offers the next one; Delete removes the picked chain; arrows route from the start or the end
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || isModalOpen() || isTextInput(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Escape') {
        if (gesture.current?.kind === 'draw') end();
        else if (offered) onPending(null);
        else if (picked !== null) onPick(null);
        return;
      }
      if (gesture.current) return;
      // Keys pressed in the sidebar are not meant for the drawing, apart from the row of the picked chain. Tab can put
      // the focus on the row of another one, and nothing may then change the picked chain
      const stage = canvasRef.current?.parentElement;
      const onStage = e.target === document.body || e.target === canvasRef.current;
      const row = e.target instanceof Element ? e.target.closest('[data-chain-row]') : null;
      if (row && row.getAttribute('aria-pressed') !== 'true') return;
      if (e.key === 'Enter') {
        // Enter on a button or a row presses that one
        if (!onStage || e.repeat || !created) return;
        e.preventDefault();
        if (offered) commit({ index: null, path: [pending] });
        else {
          const free = getFirstFree(screen, chains, settings);
          onPick(null);
          onPending(free);
        }
        return;
      }
      if (!onStage && !row && !(e.target instanceof Node && stage?.contains(e.target))) return;
      const chain = picked === null ? undefined : chains[picked];
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (!chain) return;
        e.preventDefault();
        onDelete(picked!);
        onPick(null);
        return;
      }
      const arrow = ARROWS[e.key];
      const path = chain ? chain.panels : offered ? [pending] : null;
      if (!arrow || !path) return;
      e.preventDefault();
      const direction = layout.rear ? MIRRORED[arrow] : arrow;
      let panel = getNeighbor(path[path.length - 1]!, direction, screen);
      if (!panel && e.shiftKey) {
        // Over a gap: the next panel that way
        let at = path[path.length - 1]!;
        const open = { ...screen, removedPanels: [] };
        for (let next = getNeighbor(at, direction, open); next && !panel; next = getNeighbor(at, direction, open)) {
          at = next;
          if (!screen.removedPanels.includes(next)) panel = next;
        }
      }
      // A held arrow is one step of the history
      if (panel) {
        const index = chain ? picked : null;
        runHeld(e.repeat, () => commit({ index, path: extendPath(path, panel, screen, e.shiftKey) }));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={`Cabling of ${screen.screenName}, ${chains.length} chains`}
      className="absolute inset-0 h-full w-full touch-none select-none"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={end}
      // No autoscroll of a middle press
      onMouseDown={(e) => e.button === 1 && e.preventDefault()}
    />
  );
}
