import {
  useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject,
} from 'react';
import { ChevronDown } from 'lucide-react';
import { getChainColor } from '../../lib/cabling/colors';
import { getDevice, getPortSlots } from '../../lib/cabling/controllers';
import { LINE_NAMES, getPhaseNames } from '../../lib/cabling/power';
import { getUnitLetter } from '../../lib/cabling/text';
import type { NextPick } from '../../lib/cabling/ui';
import type { NextChain } from '../../lib/cabling/view';
import { formatCount } from '../../lib/names';
import type { CablingSetup, PortRef } from '../../types/cabling';
import FloatingLayer from '../ui/FloatingLayer';
import { stepInGrids } from '../ui/listNav';
import type { Side } from '../ui/placement';
import { numberInputProps } from '../ui/numberInputProps';
import SegmentedControl from '../ui/SegmentedControl';
import { fieldClass, labelClass } from '../ui/styles';
import Tooltip from '../ui/Tooltip';
import type { getScreenView } from './getScreenView';

/** Ports in one line of the grid, main and backup ones, also the 20 of the larger controllers; more wrap. */
const PER_LINE = 20;
const CIRCUIT_CHIPS = 16;
const MAX_CIRCUIT = 999;
const PHASES = [0, 1, 2] as const;

interface NextPickerProps {
  view: ReturnType<typeof getScreenView>;
  cabling: CablingSetup;
  next: NextChain;
  /** A narrow stage: the word "Next" gives its room to the view caption and moves into a tooltip. */
  compact: boolean;
  onPick: (patch: NextPick) => void;
  /** A port or number that the screen already uses picks its chain. */
  onPickChain: (index: number) => void;
}

/** The "Next" button of the stage: the port or circuit the next chain gets, and the choice of another one. */
export default function NextPicker({ view, cabling, next, compact, onPick, onPickChain }: NextPickerProps) {
  const id = useId();
  const data = next.circuit === null;
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const [open, setOpen] = useState(false);
  const what = data ? 'port' : 'circuit';

  const close = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <>
      <Tooltip content={compact && !open ? `Next ${what}` : ''} side="bottom" passThrough>
        <button
          ref={triggerRef}
          type="button"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={open ? id : undefined}
          aria-label={`Next ${what}: ${next.label ?? 'none free'}`}
          onClick={() => setOpen((o) => !o)}
          // One width for every label; the compact one ends before the view caption of a 1024 window
          className={`pointer-events-auto flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-popover bg-panel text-caption hover:bg-raised ${
            compact ? 'w-28 px-2' : 'w-37 px-2.5'
          }`}
        >
          {!compact && <span className="text-fg-muted">Next</span>}
          {/* Room for "None free" and "AA-P20" */}
          <span className="flex min-w-0 flex-1 justify-center">
            <span
              className="min-w-10 rounded-full px-2 text-center font-semibold whitespace-nowrap tabular"
              style={
                next.label
                  ? { background: getChainColor(next.color), color: 'var(--bg-app)' }
                  : { color: 'var(--warning)' }
              }
            >
              {next.label ?? 'None free'}
            </span>
          </span>
          <ChevronDown size={14} aria-hidden className="shrink-0 text-fg-muted" />
        </button>
      </Tooltip>
      {open && (
        <ChoiceLayer anchorRef={triggerRef} id={id} label={`Next ${what}`} onClose={setOpen}>
          {data ? (
            <PortGrid
              view={view}
              cabling={cabling}
              next={next.port}
              onPick={(port) => {
                onPick({ port });
                close();
              }}
              onPickChain={(index) => {
                onPickChain(index);
                close();
              }}
            />
          ) : (
            <CircuitChoice
              view={view}
              cabling={cabling}
              next={next}
              onPick={onPick}
              onDone={close}
              onPickChain={(index) => {
                onPickChain(index);
                close();
              }}
            />
          )}
        </ChoiceLayer>
      )}
    </>
  );
}

interface ChoiceLayerProps {
  anchorRef: RefObject<HTMLElement | null>;
  id: string;
  label: string;
  side?: Side;
  /** A press outside or Escape; Escape gives the focus back to the trigger. */
  onClose: (open: false) => void;
  children: ReactNode;
}

/** The popover of a choice of the next port or circuit, beside its trigger. */
export function ChoiceLayer({ anchorRef, id, label, side, onClose, children }: ChoiceLayerProps) {
  const layerRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (anchorRef.current?.contains(target) || layerRef.current?.contains(target)) return;
      onClose(false);
    };
    // Capture phase: Escape closes this list and nothing behind it
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      onClose(false);
      anchorRef.current?.focus();
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown, true);
    };
  }, [anchorRef, onClose]);

  return (
    <FloatingLayer
      ref={layerRef}
      anchorRef={anchorRef}
      id={id}
      role="dialog"
      aria-label={label}
      side={side}
      offset={6}
      className="rounded-panel border border-popover bg-raised p-3 shadow-popover outline-none"
    >
      {children}
    </FloatingLayer>
  );
}

function Heading({ title, note }: { title: string; note?: string }) {
  return (
    <p className="mb-2 flex justify-between gap-6 text-caption">
      <span className="font-semibold text-fg">{title}</span>
      {note && <span className="text-fg-muted">{note}</span>}
    </p>
  );
}

/** Arrows move the focus through the cells of `grids` equal grids of `columns` per line, one under the other. */
function moveFocus(e: KeyboardEvent<HTMLDivElement>, columns: number, grids = 1) {
  const cells = [...e.currentTarget.querySelectorAll<HTMLButtonElement>('[data-cell]')];
  const at = cells.indexOf(e.target as HTMLButtonElement);
  const to = stepInGrids(e.key, at, { grids, count: cells.length / grids, columns });
  if (to === null) return;
  e.preventDefault();
  e.stopPropagation();
  cells[to]?.focus();
}

function LegendItem({ className, children }: { className: string; children: ReactNode }) {
  return (
    <span className="flex items-center gap-1.5">
      <span aria-hidden className={`size-3 rounded-[3px] ${className}`} />
      {children}
    </span>
  );
}

const CELL = 'flex h-7 w-6 items-center justify-center rounded-control-sm border text-caption tabular';
const FREE = 'cursor-pointer border-control text-fg shadow-[inset_0_-3px_0_var(--chain)] hover:bg-hover';
const CHOSEN = 'ring-2 ring-fg';

export interface PortGridProps {
  view: ReturnType<typeof getScreenView>;
  cabling: CablingSetup;
  next: PortRef | null;
  onPick: (port: PortRef) => void;
  onPickChain: (index: number) => void;
}

export function PortGrid({ view, cabling, next, onPick, onPickChain }: PortGridProps) {
  const { units, screens } = view.data.result;
  const setup = cabling.controller;
  const device = getDevice(setup);
  const count = device?.ports ?? setup.custom.ports;
  const slots = getPortSlots(count, device?.pairing ?? 'half', setup.backup);
  const mains = new Set(slots.map((slot) => slot.port));
  const backups = new Set(slots.flatMap((slot) => (slot.backup === null ? [] : [slot.backup])));
  const ports = Array.from({ length: count }, (_, i) => i + 1).filter((p) => mains.has(p) || backups.has(p));
  const columns = Math.min(PER_LINE, ports.length);
  const holders = new Map(
    screens.flatMap((screen) =>
      screen.chains.flatMap((chain, index) =>
        chain.port ? [[`${chain.port.unit}:${chain.port.port}`, { screen, index }] as const] : [],
      ),
    ),
  );
  const listRef = useRef<HTMLDivElement | null>(null);
  // The list opens at the unit of the next port, which takes the focus
  useLayoutEffect(() => {
    const frame = requestAnimationFrame(() => {
      const list = listRef.current;
      const target = list?.querySelector<HTMLButtonElement>('[data-next]') ?? list?.querySelector('button');
      target?.scrollIntoView({ block: 'nearest' });
      target?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  const controller = device?.name ?? 'Custom';

  return (
    <>
      <Heading title={`Next port, ${view.screen.screenName}`} note={`${controller}, ${formatCount(units.length, 'unit')}`} />
      <div
        ref={listRef}
        className="flex max-h-72 flex-col gap-1 overflow-y-auto p-1"
        onKeyDown={(e) => moveFocus(e, columns, units.length)}
      >
        {units.map((unit) => (
          <div key={unit.unit} className="flex items-start gap-2">
            {units.length > 1 && (
              <span className="w-3 text-caption leading-7 text-fg-muted">{getUnitLetter(unit.unit)}</span>
            )}
            <div
              role="group"
              aria-label={units.length > 1 ? `Unit ${getUnitLetter(unit.unit)}` : 'Ports'}
              className="grid gap-1"
              style={{ gridTemplateColumns: `repeat(${columns}, 1.5rem)` }}
            >
              {ports.map((port) => {
                const held = holders.get(`${unit.unit}:${port}`);
                const own = held?.screen.id === view.screen.id ? held : null;
                const other = held && !own ? held.screen.name : null;
                const backup = backups.has(port);
                const chosen = next?.unit === unit.unit && next.port === port;
                const label = `${units.length > 1 ? `${getUnitLetter(unit.unit)}-` : ''}${backup ? 'B' : 'P'}${port}`;
                const cell = (
                  <button
                    key={port}
                    type="button"
                    data-cell
                    data-next={chosen || undefined}
                    aria-label={label}
                    aria-pressed={chosen}
                    aria-disabled={backup || !!other || undefined}
                    onClick={() => {
                      if (backup || other) return;
                      if (own) onPickChain(own.index);
                      else onPick({ unit: unit.unit, port });
                    }}
                    style={{
                      ['--chain' as string]: getChainColor(port - 1),
                      ...(own ? { background: getChainColor(port - 1), color: 'var(--bg-app)' } : {}),
                    }}
                    className={`${CELL} ${
                      own
                        ? 'cursor-pointer border-transparent font-semibold'
                        : other
                          ? 'cursor-not-allowed border-line bg-panel text-fg-disabled'
                          : backup
                            ? 'cursor-not-allowed border-dashed border-line text-[10px] text-fg-disabled'
                            : FREE
                    } ${chosen ? CHOSEN : ''}`}
                  >
                    {backup ? `B${port}` : port}
                  </button>
                );
                return other ? (
                  <Tooltip key={port} content={`${other} uses it`} passThrough>
                    {cell}
                  </Tooltip>
                ) : (
                  cell
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 border-t border-line pt-2 text-caption text-fg-muted">
        <LegendItem className="border border-control border-b-2 border-b-accent">free</LegendItem>
        <LegendItem className="bg-accent">this screen: picks its chain</LegendItem>
        <LegendItem className="border border-line bg-panel">other screen</LegendItem>
        {backups.size > 0 && <LegendItem className="border border-dashed border-control">backup port</LegendItem>}
      </div>
    </>
  );
}

interface CircuitChoiceProps {
  view: ReturnType<typeof getScreenView>;
  cabling: CablingSetup;
  next: NextChain;
  onPick: (patch: NextPick) => void;
  onDone: () => void;
  onPickChain: (index: number) => void;
}

function CircuitChoice({ view, cabling, next, onPick, onDone, onPickChain }: CircuitChoiceProps) {
  const { supply } = cabling;
  const chains = view.powerResult.chains;
  const used = new Map(chains.map((chain, index) => [chain.circuit, index]));
  const [other, setOther] = useState('');
  const gridRef = useRef<HTMLDivElement | null>(null);
  useLayoutEffect(() => {
    const frame = requestAnimationFrame(() => {
      const grid = gridRef.current;
      (grid?.querySelector<HTMLButtonElement>('[data-next]') ?? grid?.querySelector('button'))?.focus({
        preventScroll: true,
      });
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  const pick = (circuit: number) => {
    const at = used.get(circuit);
    if (at !== undefined) onPickChain(at);
    else {
      onPick({ circuit });
      onDone();
    }
  };
  const typed = () => {
    if (Number(other) >= 1) pick(Number(other));
  };
  // What "Auto" would take: the line that carries least in the project
  const loads = view.power.project.phases?.amps ?? [0, 0, 0];
  const least = loads.indexOf(Math.min(...loads));
  const names = getPhaseNames(supply);

  return (
    <div className="flex w-72 flex-col gap-3">
      <div>
        <Heading title={`Next circuit, ${view.screen.screenName}`} />
        <div
          ref={gridRef}
          role="group"
          aria-label="Circuits"
          className="grid grid-cols-8 gap-1"
          onKeyDown={(e) => moveFocus(e, 8)}
        >
          {Array.from({ length: CIRCUIT_CHIPS }, (_, i) => i + 1).map((circuit) => {
            const own = used.has(circuit);
            const chosen = next.circuit === circuit;
            return (
              <button
                key={circuit}
                type="button"
                data-cell
                data-next={chosen || undefined}
                aria-label={`C${circuit}`}
                aria-pressed={chosen}
                onClick={() => pick(circuit)}
                style={{
                  ['--chain' as string]: getChainColor(circuit - 1),
                  ...(own ? { background: getChainColor(circuit - 1), color: 'var(--bg-app)' } : {}),
                }}
                className={`${CELL} w-full! ${own ? 'cursor-pointer border-transparent font-semibold' : FREE} ${
                  chosen ? CHOSEN : ''
                }`}
              >
                C{circuit}
              </button>
            );
          })}
        </div>
      </div>
      <label className="flex items-center justify-between gap-3">
        <span className={labelClass}>Other number</span>
        <input
          {...numberInputProps(Number(other) || 0, { min: 1, max: MAX_CIRCUIT, integer: true })}
          aria-label="Other number"
          value={other}
          onChange={(e) => setOther(e.target.value.replace(/\D/g, '').slice(0, 3))}
          onKeyDown={(e) => {
            if (e.key === 'Enter') typed();
          }}
          className={`${fieldClass} h-control-sm w-20!`}
        />
      </label>
      {supply.phases === 3 && (
        <div className="flex flex-col gap-1.5">
          <span className={labelClass}>Phase</span>
          <SegmentedControl
            aria-label="Phase"
            size="sm"
            fullWidth
            value={next.phase === null ? 'auto' : String(next.phase)}
            options={[
              { value: 'auto', label: 'Auto' },
              ...PHASES.map((phase) => ({ value: String(phase), label: names[phase]! })),
            ]}
            onChange={(value) => onPick({ phase: value === 'auto' ? undefined : (Number(value) as 0 | 1 | 2) })}
          />
          <p className="grid grid-cols-4 text-center text-caption text-fg-muted tabular">
            <span>takes {names[least]}</span>
            {loads.map((amps, i) => (
              <span key={LINE_NAMES[i]}>{amps.toFixed(1)} A</span>
            ))}
          </p>
        </div>
      )}
    </div>
  );
}
