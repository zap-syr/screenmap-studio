import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useEditTarget } from '../../hooks/useEditTarget';
import { useElementSize } from '../../hooks/useElementSize';
import { useViewportCommands } from '../../hooks/useViewportCommands';
import { useWheelGestures } from '../../hooks/useWheelGestures';
import { getCaptions } from '../../lib/cabling/captions';
import { fitsPort } from '../../lib/cabling/data';
import { createDataRouting } from '../../lib/cabling/defaults';
import { EDGE_NUMBER_ROOM, hasPanelLabels } from '../../lib/cabling/draw';
import { isChainFull } from '../../lib/cabling/fix';
import {
  SHORT_CAPTIONS, STAGE_ROOM, fitStage, getStageLayout, getUnitGroups, isShortStage,
} from '../../lib/cabling/layout';
import { getPhaseNames } from '../../lib/cabling/power';
import type { Fits } from '../../lib/cabling/route';
import { getNextPick, setNextPick, setPicked, type StageSide } from '../../lib/cabling/ui';
import {
  formatLoadCell, getEmptyStage, getNextDataChain, getNextPowerChain, getPortsMetric, getPowerMetrics, getStageHint,
  type StageChain,
} from '../../lib/cabling/view';
import { getScreenMetrics } from '../../lib/screenLabels';
import {
  BUTTON_ZOOM_STEP, applyViewGesture, setViewScaleAround, zoomViewAround, type ViewTransform,
} from '../../lib/viewZoom';
import { useUnits } from '../../store/appSettingsStore';
import { useCablingUi } from '../../store/useCablingUi';
import type { CablingMode, CablingSetup, PanelKey } from '../../types/cabling';
import type { PatternConfig } from '../../types/pattern';
import SegmentedControl from '../ui/SegmentedControl';
import { CABLING_SHORTCUTS } from '../viewport/shortcutRows';
import { NARROW_STAGE } from '../viewport/stageWidth';
import ViewportStatusBar from '../viewport/ViewportStatusBar';
import ZoomToolbar from '../viewport/ZoomToolbar';
import CablingStage from './CablingStage';
import ChainBar from './ChainBar';
import { getScreenView } from './getScreenView';
import StageBar from './StageBar';
import StageCaptions, { EmptyMessage, PlacedCard, PlanningNotice } from './StageCaptions';
import { useCablingViewProps } from './useCablingViewProps';

const MIN_ZOOM = 0.05;
const MAX_ZOOM = 4;
/** Between the screen and the message of an empty stage below it. */
const EMPTY_GAP = 16;
/** The title ends above this. */
const BELOW_TITLE = 56;
/** A window under 1440 px: the planning notice then says itself short. */
const SHORT_NOTICE_STAGE = 1100;

/** What the controls over the stage take up, for the bar of a picked chain to keep off. */
const BAR_LEFT = { width: 320, height: 90 };
const BAR_RIGHT = { width: 132, height: 90 };
const TITLE = { width: 260, height: 60 };

/** The settings of a screen that is not routed yet. */
const DEFAULT_ROUTING = createDataRouting();

const MODES = [
  { value: 'data' as const, label: 'Data' },
  { value: 'power' as const, label: 'Power' },
];
const SIDES = [
  { value: 'front' as const, label: 'Front' },
  { value: 'rear' as const, label: 'Rear' },
];

/** What a note or an offered start speaks of: any change of it, an undo included, ends them. */
interface NoteAt {
  cabling: CablingSetup;
  patterns: readonly PatternConfig[];
  id: string;
}

interface Offer extends NoteAt {
  panel: PanelKey;
  mode: CablingMode;
  side: StageSide;
}

/** The stage of the Cabling view with its controls and the status bar. */
export default function CablingViewport() {
  const props = useCablingViewProps();
  const unitSystem = useUnits();
  const { patterns, cabling, dispatch, ui, onUiChange } = props;
  const view = getScreenView(props);
  const { screen, chains, picked } = view;
  const isData = ui.mode === 'data';
  const rear = ui.side === 'rear';
  const layout = getStageLayout(screen, rear);
  const [containerRef, size] = useElementSize<HTMLDivElement>();
  // `at`: the project the note speaks of, null until the render that has it
  const [status, setStatus] = useState<{ drawing: boolean; note: string | null; at?: NoteAt | null }>({
    drawing: false,
    note: null,
  });
  // The hint after a drawing goes with the next change of any kind, an undo included
  const { at } = status;
  if (status.note && (at?.cabling !== cabling || at.patterns !== patterns || at.id !== screen.id)) {
    setStatus(at === null ? { ...status, at: { cabling, patterns, id: screen.id } } : { drawing: false, note: null });
  }
  // An offered start is no part of the project: it goes with any change of it, of the screen, mode or side
  const [offer, setOffer] = useState<Offer | null>(null);
  const offered =
    offer && offer.cabling === cabling && offer.patterns === patterns && offer.id === screen.id &&
    offer.mode === ui.mode && offer.side === ui.side && picked === null
      ? offer.panel
      : null;
  if (offer && offered === null) setOffer(null);
  const onPending = (panel: PanelKey | null) =>
    setOffer(panel === null ? null : { panel, cabling, patterns, id: screen.id, mode: ui.mode, side: ui.side });
  useEffect(() => {
    const drop = () => setOffer(null);
    window.addEventListener('blur', drop);
    return () => window.removeEventListener('blur', drop);
  }, []);

  // Fitted until the user moves it; the zoom then stays with the screen and its grid, also over a view switch
  const { getView, setView: keepView } = useCablingUi();
  const fitKey = `${screen.id}|${layout.width}x${layout.height}`;
  const [zoom, setZoom] = useState(() => ({ key: fitKey, view: getView(fitKey) }));
  if (zoom.key !== fitKey) setZoom({ key: fitKey, view: getView(fitKey) });
  useEffect(() => keepView(zoom.key, zoom.view), [zoom, keepView]);
  // The block of captions of a high stage keeps one height per screen and width of the stage, whatever it says
  const [captionsRef, captionsSize] = useElementSize<HTMLDivElement>();
  const { units } = cabling.controller;
  const fitTo = (max: number) =>
    fitStage(layout, size, { captions: captionsSize.height, units }, { min: MIN_ZOOM, max });
  const fitted = size.width > 0 ? fitTo(1) : { x: 0, y: 0, scale: 1 };
  const transform = zoom.view ?? fitted;
  const fittedRef = useRef(fitted);
  useLayoutEffect(() => {
    fittedRef.current = fitted;
  });
  const setView = useCallback(
    (update: (v: ViewTransform) => ViewTransform) =>
      setZoom((z) => ({ ...z, view: update(z.view ?? fittedRef.current) })),
    [],
  );

  const center = { x: size.width / 2, y: size.height / 2 };
  const zoomBy = (factor: number) => setView((v) => zoomViewAround(v, factor, center, MIN_ZOOM, MAX_ZOOM));
  const zoomTo = (scale: number) => setView((v) => setViewScaleAround(v, scale, center, MIN_ZOOM, MAX_ZOOM));
  const fit = () => setView(() => fitTo(MAX_ZOOM));
  const canZoomIn = transform.scale < MAX_ZOOM;
  const canZoomOut = transform.scale > MIN_ZOOM;
  useWheelGestures(containerRef, (gesture, pointer) => {
    // A chain is being drawn: the screen must not slide away under the pointer
    if (pointer.buttons & 1) return;
    const box = containerRef.current?.getBoundingClientRect();
    if (!box) return;
    const anchor = { x: pointer.clientX - box.left, y: pointer.clientY - box.top };
    setView((v) => applyViewGesture(v, gesture, anchor, MIN_ZOOM, MAX_ZOOM));
  });
  useViewportCommands({
    zoomIn: () => zoomBy(BUTTON_ZOOM_STEP),
    zoomOut: () => zoomBy(1 / BUTTON_ZOOM_STEP),
    fit,
    actualSize: () => zoomTo(1),
    zoomable: true,
    canZoomIn,
    canZoomOut,
  });

  const pickChain = (index: number | null) => {
    setStatus((s) => (s.note ? { ...s, note: null } : s));
    onUiChange((current) => setPicked(current, screen.id, index));
  };
  const deleteChain = (index: number) => dispatch({ type: 'cabling/deleteChain', mode: ui.mode, id: screen.id, index });

  useEditTarget(() => ({
    chain: picked !== null && isData,
    circuit: picked !== null && !isData,
    delete:
      picked === null
        ? null
        : () => {
            deleteChain(picked);
            onUiChange((current) => setPicked(current, screen.id, null));
          },
    selectAll: () => onUiChange((current) => ({ ...current, checked: patterns.map((p) => p.id) })),
  }));

  // A plan not made yet is one to make by hand, as much as one that was
  const manual = !view.routed || view.edited;
  const pick = getNextPick(ui, screen.id);
  const next = isData
    ? getNextDataChain(view.data.result, view.dataResult, pick.port ?? null)
    : getNextPowerChain(view.powerResult, pick);
  const { capacity } = view.data.result;
  const ready = !isData || !!capacity;
  const phase = next.phase === null || cabling.supply.phases !== 3 ? null : getPhaseNames(cabling.supply)[next.phase]!;
  const created: Omit<StageChain, 'panels'> | null =
    !ready || next.label === null
      ? null
      : {
          label: phase ? `${next.label} ${phase}` : next.label,
          endLabel: null,
          endMark: !isData,
          level: 'ok',
          color: next.color,
          ...(next.port && view.data.result.units.length > 1 ? { unit: next.port.unit } : {}),
        };

  const chain = picked === null ? undefined : chains[picked];
  const dataLoad = picked === null ? null : view.dataResult.chains[picked]?.load;
  const { limit } = view.powerResult;
  const fits: Fits | null = isData
    ? capacity && ((extent) => fitsPort(extent, screen, capacity))
    : limit && ((extent) => extent.count <= limit.panels);
  const hint = getStageHint({
    drawing: status.drawing,
    note: status.note,
    offered: offered !== null && created !== null,
    picked: chain
      ? {
          name: chain.label.split(' ')[0]!,
          over: chain.level === 'over',
          full: !!fits && isChainFull(chain.panels, screen, fits),
        }
      : null,
    manual,
    ready,
    next: created ? next.label : null,
    mode: ui.mode,
  });

  const empty =
    offered === null
      ? getEmptyStage(ui.mode, view.data.result, view.powerResult, chains.length, created ? next.label : null)
      : null;
  // The message of an empty stage: under the screen, and where there is no room for it, over the screen, above the
  // captions. The card of wiring by hand takes a free side of the screen
  const short = isShortStage(size);
  const captionsHeight = short ? SHORT_CAPTIONS : captionsSize.height;
  const emptyTop = transform.y + layout.height * transform.scale + EMPTY_GAP;
  const [hidden, setHidden] = useState({ labels: false, lengths: false, top: 0, bottom: 0 });
  const captions = getCaptions({
    power: !isData,
    backup: chains.some((c) => c.endLabel),
    chains: chains.length > 0,
    hiddenLabels: hidden.labels,
    gaps: view.findings.some((f) => f.kind === 'gap-jumpers'),
    hiddenLengths: hidden.lengths,
    edgeNumbers: !hasPanelLabels(layout, transform.scale),
    unitLines: getUnitGroups(layout, chains) !== null,
    rear,
  });
  // The bar of the picked chain stands clear of the screen with its labels, and of the controls around it
  const screenBox = {
    x: transform.x,
    y: transform.y - hidden.top,
    width: layout.width * transform.scale,
    height: layout.height * transform.scale + hidden.top + hidden.bottom,
  };
  const bottomBand = STAGE_ROOM.toolbar + captionsHeight;
  const controls = [
    { x: 0, y: 0, ...BAR_LEFT },
    { x: size.width / 2 - TITLE.width / 2, y: 0, ...TITLE },
    { x: size.width - BAR_RIGHT.width, y: 0, ...BAR_RIGHT },
    { x: 0, y: size.height - bottomBand, width: size.width, height: bottomBand },
  ];
  const narrow = size.width > 0 && size.width < NARROW_STAGE;
  const screenMetrics = getScreenMetrics(screen, unitSystem);
  const metrics = [
    ...screenMetrics,
    ...(isData
      ? [getPortsMetric(view.data.result, cabling.controller.backup)].filter((m): m is string => m !== null)
      : getPowerMetrics(view.powerResult, unitSystem)),
  ];

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col">
      <div ref={containerRef} className="relative min-h-0 flex-1 overflow-hidden bg-app">
        <CablingStage
          // A gesture does not outlive the screen or the mode it began on
          key={`${screen.id}|${ui.mode}`}
          screen={screen}
          layout={layout}
          view={transform}
          size={size}
          chains={chains}
          unconnected={view.unconnected}
          picked={picked}
          created={created}
          pending={offered}
          onPending={onPending}
          settings={(view.own[ui.mode] ?? DEFAULT_ROUTING).settings}
          onPick={pickChain}
          onDraw={(index, path) => {
            const chosen = index === null ? { port: next.port, circuit: next.circuit, phase: next.phase } : {};
            dispatch({ type: 'cabling/drawChain', mode: ui.mode, id: screen.id, index, path, ...chosen });
            // A chosen phase is for one circuit, the port and number count on
            if (index === null && !isData) onUiChange((current) => setNextPick(current, screen.id, { phase: undefined }));
          }}
          onDelete={deleteChain}
          onPan={(dx, dy) => setView((v) => ({ ...v, x: v.x + dx, y: v.y + dy }))}
          onStatus={(value) => setStatus({ ...value, at: null })}
          onDrawn={setHidden}
        />
        {chain && (
          <ChainBar
            chain={chain}
            load={isData
              ? (dataLoad ? `${dataLoad.percent}%` : '-')
              : formatLoadCell(view.powerResult.chains[picked!]?.load ?? null)}
            target={screenBox}
            view={size}
            avoid={controls}
            hidden={status.drawing}
            manual={manual}
            onReverse={() => dispatch({ type: 'cabling/reverse', mode: ui.mode, id: screen.id, index: picked! })}
            onRemove={() => {
              deleteChain(picked!);
              pickChain(null);
            }}
          />
        )}

        <SegmentedControl<CablingMode>
          aria-label="Cabling"
          value={ui.mode}
          options={MODES}
          onChange={(mode) => {
            setStatus({ drawing: false, note: null });
            onUiChange((current) => ({ ...current, mode }));
          }}
          equalWidth
          size="sm"
          className="absolute! top-3 left-3"
        />
        <StageBar
          view={view}
          cabling={cabling}
          next={next}
          compact={narrow}
          manual={manual}
          onAuto={() => {
            dispatch({ type: 'cabling/autoRoute', mode: ui.mode, id: screen.id });
            pickChain(null);
          }}
          onManual={() => dispatch({ type: 'cabling/manual', mode: ui.mode, id: screen.id })}
          onPickNext={(patch) => onUiChange((current) => setNextPick(current, screen.id, patch))}
          onPickChain={(index) => {
            onPending(null);
            pickChain(index);
          }}
        />
        <SegmentedControl<StageSide>
          aria-label="Side of the screen"
          value={ui.side}
          options={SIDES}
          onChange={(side) => onUiChange((current) => ({ ...current, side }))}
          equalWidth
          size="sm"
          className="absolute! top-3 right-3"
        />
        {manual && (
          <button
            type="button"
            aria-disabled={chains.length === 0 || undefined}
            onClick={() => {
              if (chains.length === 0) return;
              dispatch({ type: 'cabling/clear', mode: ui.mode, id: screen.id });
              pickChain(null);
            }}
            className="absolute top-13 right-3 flex h-8 cursor-pointer items-center rounded-full border border-popover px-3 text-caption text-danger hover:bg-(--danger-bg) aria-disabled:cursor-not-allowed aria-disabled:border-line aria-disabled:text-fg-disabled aria-disabled:hover:bg-transparent"
          >
            Clear screen
          </button>
        )}
        {/* The backgrounds keep the title readable over a grid that was moved under it */}
        <div className="pointer-events-none absolute inset-x-40 top-3 flex justify-center text-center">
          <div
            className={`flex flex-col items-center rounded-control bg-app/85 ${narrow ? '' : 'px-3'} ${
              rear ? `${narrow ? '' : 'min-w-56'} border-2 border-fg pt-1 pb-1.5` : 'border-2 border-transparent pt-1 pb-1.5'
            }`}
          >
            <p className={`text-body font-semibold text-fg ${rear ? 'uppercase' : ''}`}>
              {rear ? 'Rear view' : 'Front view'}
            </p>
            <p className="text-caption text-fg-muted">{rear ? 'from behind the screen' : 'as seen by the audience'}</p>
          </div>
        </div>

        <StageCaptions
          ref={captionsRef}
          screen={{ units: units > 1 }}
          lines={captions}
          short={short}
        />
        {empty &&
          (empty.lines ? (
            <PlacedCard
              message={empty}
              screen={screenBox}
              numbers={hasPanelLabels(layout, transform.scale) ? { top: 0, left: 0 } : EDGE_NUMBER_ROOM}
              view={size}
              controls={controls}
              bottom={bottomBand}
              gap={EMPTY_GAP}
            />
          ) : (
            // A spacer that gives way keeps the message inside the stage, whatever its height
            <div
              className="pointer-events-none absolute inset-x-6 flex flex-col items-center"
              style={{ top: BELOW_TITLE, bottom: STAGE_ROOM.toolbar + captionsHeight }}
            >
              <div className="min-h-0 shrink" style={{ flexBasis: Math.max(0, emptyTop - BELOW_TITLE) }} />
              <div className="shrink-0">
                <EmptyMessage {...empty} />
              </div>
            </div>
          ))}
        {!isData && <PlanningNotice short={size.width < SHORT_NOTICE_STAGE} />}

        <ZoomToolbar
          scale={transform.scale}
          onZoomIn={() => zoomBy(BUTTON_ZOOM_STEP)}
          onZoomOut={() => zoomBy(1 / BUTTON_ZOOM_STEP)}
          onFit={fit}
          onActualSize={() => zoomTo(1)}
          onZoomTo={zoomTo}
          canZoomIn={canZoomIn}
          canZoomOut={canZoomOut}
          fitTooltip="Fit the screen"
        />
      </div>
      <ViewportStatusBar
        // In a narrow window the size, the panel count and the ports make room for the hint
        metrics={narrow ? screenMetrics.slice(0, 1) : metrics}
        notices={view.notices}
        noticesFirst
        hint={hint}
        shortcutsTitle="Cabling shortcuts"
        shortcuts={CABLING_SHORTCUTS}
      />
    </div>
  );
}
