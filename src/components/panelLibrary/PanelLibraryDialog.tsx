// The Panel library window: every panel of the research and the user's own presets, searched and filtered. The
// default export of a lazy chunk, which takes the data with it.
import { useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { ArrowDown, ArrowUp, ChevronDown, Search, X } from 'lucide-react';
import {
  OWN_BRAND, PITCH_RANGES, filterEntries, libraryEntries, ownEntry, sortEntries,
  type LibrarySort, type PanelEntry, type PitchRangeKey, type SortKey, type UseFilter,
} from '../../lib/cabling/panelLibrary/catalog';
import { PANEL_LIBRARY } from '../../lib/cabling/panelLibrary';
import { matchPanelPreset } from '../../lib/cabling/panelPresets';
import { differsFromSize, fullPanelSize, panelEffects } from '../../lib/cabling/panelUse';
import type { ScreenPanel } from '../../store/projectReducer';
import type { CanvasProject } from '../../types/canvas';
import type { CablingSetup, PanelPower, PanelPowerPreset } from '../../types/cabling';
import type { PatternConfig } from '../../types/pattern';
import Button from '../ui/Button';
import Checkbox from '../ui/Checkbox';
import Dialog from '../ui/Dialog';
import IconButton from '../ui/IconButton';
import Menu from '../ui/Menu';
import SegmentedControl from '../ui/SegmentedControl';
import Select from '../ui/Select';
import { fieldClass } from '../ui/styles';
import { GRID_CLASS, type Columns } from './columns';
import PanelFacts from './PanelFacts';
import PanelRow from './PanelRow';

const LIBRARY = libraryEntries(PANEL_LIBRARY);
const BRANDS = [...new Set(LIBRARY.map((e) => e.brand))].sort((a, b) => a.localeCompare(b));
const OWN_TITLE = 'Your presets';

type View = 'brand' | 'all';
/** Kept for the session; search and filters start empty each time, so that nothing stays hidden unnoticed. */
const session: { view: View; brand: string | null } = { view: 'brand', brand: null };
const remember = (patch: Partial<typeof session>) => Object.assign(session, patch);

interface Group {
  title: string | null;
  rows: PanelEntry[];
}

/** Consecutive entries under the same title. */
function groupBy(entries: readonly PanelEntry[], title: (entry: PanelEntry) => string | null): Group[] {
  const groups: Group[] = [];
  for (const entry of entries) {
    const name = title(entry);
    const last = groups[groups.length - 1];
    if (last && last.title === name) last.rows.push(entry);
    else groups.push({ title: name, rows: [entry] });
  }
  return groups;
}

export interface PanelLibraryDialogProps {
  screen: PatternConfig;
  /** The panel data of the screen: the window opens at it. */
  panel: PanelPower;
  presets: readonly PanelPowerPreset[];
  /** What the effects of another panel size are counted over. */
  cabling: CablingSetup;
  canvases: readonly CanvasProject[];
  /**
   * The checked screens when opened from the screen settings, where the panel always sets size and resolution.
   * Absent when opened from Cabling, where that is a choice.
   */
  checked?: readonly PatternConfig[];
  onUse: (preset: PanelPowerPreset, size: ScreenPanel | undefined, ids: string[]) => void;
  onManage?: () => void;
  onClose: () => void;
}

/**
 * From the screen settings a panel that states its full size can be used without a maximum power; for the power
 * calculation alone it cannot.
 */
const unusable = (entry: PanelEntry, sets: boolean) => entry.maxW === null && !(sets && fullPanelSize(entry));

export default function PanelLibraryDialog({
  screen, panel, presets, cabling, canvases, checked, onUse, onManage, onClose,
}: PanelLibraryDialogProps) {
  const fromScreen = checked !== undefined;
  const listId = useId();
  const searchRef = useRef<HTMLInputElement | null>(null);
  const entries = useMemo(() => [...presets.map(ownEntry), ...LIBRARY], [presets]);
  const [current] = useState(() => {
    const match = matchPanelPreset(panel, entries.map((e) => e.preset));
    return match ? entries.find((e) => e.preset === match)! : null;
  });

  const [view, setView] = useState<View>(session.view);
  const [brand, setBrand] = useState(
    () => current?.brand ?? session.brand ?? (presets.length > 0 ? OWN_BRAND : BRANDS[0]!),
  );
  const [narrow, setNarrow] = useState<string | null>(null); // A manufacturer chosen among the hits of a search
  const [query, setQuery] = useState('');
  const [pitch, setPitch] = useState<PitchRangeKey>('any');
  const [use, setUse] = useState<UseFilter>('any');
  const [sort, setSort] = useState<LibrarySort | null>(null);
  const [picked, setPicked] = useState<readonly string[]>([]); // Manufacturers of "All"; none: every one
  const [menuOpen, setMenuOpen] = useState(false);
  const [selected, setSelected] = useState<string | null>(current?.preset.id ?? null);
  // The tick is for one panel: another one highlighted starts without it
  const [sizeFor, setSizeFor] = useState<string | null>(null);
  // The same for the checked screens: several are never changed by a tick made for another panel
  const [allFor, setAllFor] = useState<string | null>(null);
  const [compact] = useState(() => document.documentElement.dataset.density === 'compact');

  const searching = query.trim() !== '';
  const filtering = searching || pitch !== 'any' || use !== 'any';
  const { hits, unstated } = useMemo(
    () => filterEntries(entries, { query, pitch, use }),
    [entries, query, pitch, use],
  );
  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of hits) map.set(e.brand, (map.get(e.brand) ?? 0) + 1);
    return map;
  }, [hits]);

  const groups = useMemo((): Group[] => {
    if (view === 'brand') {
      const wanted = searching ? narrow : brand;
      const shown = wanted === null ? hits : hits.filter((e) => e.brand === wanted);
      return groupBy(shown, (e) =>
        e.own ? OWN_TITLE : searching && narrow === null ? e.brand : e.series,
      );
    }
    const own = sortEntries(hits.filter((e) => e.own), sort);
    const rest = sortEntries(hits.filter((e) => !e.own && (picked.length === 0 || picked.includes(e.brand))), sort);
    return [
      ...(own.length > 0 ? [{ title: OWN_TITLE, rows: own }] : []),
      // Without own presets above there is nothing to set the others apart from
      ...(rest.length > 0 ? [{ title: own.length > 0 ? 'Library' : null, rows: rest }] : []),
    ];
  }, [view, searching, narrow, brand, hits, sort, picked]);

  const rows = useMemo(() => groups.flatMap((g) => g.rows), [groups]);
  const active = rows.find((e) => e.preset.id === selected) ?? rows[0] ?? null;
  const activeId = active?.preset.id;
  const rowId = (presetId: string) => `${listId}-${presetId}`;

  const opened = useRef(false);
  useLayoutEffect(() => {
    if (activeId === undefined) return;
    // At the opening the panel of the screen stands in the middle of the list
    document.getElementById(`${listId}-${activeId}`)?.scrollIntoView({ block: opened.current ? 'nearest' : 'center' });
    opened.current = true;
  }, [activeId, listId]);

  const many = checked !== undefined && checked.length >= 2;
  const all = many && allFor === activeId;
  const targets = all ? checked : [screen];
  const fullSize = active && fullPanelSize(active);
  const differs = !!fullSize && targets.some((target) => differsFromSize(target, fullSize));
  const canUse = active !== null && !unusable(active, fromScreen);
  const withSize = differs && sizeFor === activeId;
  const effects =
    differs && (fromScreen || withSize)
      ? panelEffects({ screens: targets, size: fullSize, cabling, canvases, sayMm: fromScreen })
      : [];

  const take = (entry: PanelEntry | null | undefined) => {
    if (!entry || unusable(entry, fromScreen)) return;
    const size = fromScreen || withSize ? fullPanelSize(entry) : null;
    onUse(entry.preset, size ?? undefined, targets.map((target) => target.id));
    onClose();
  };
  // Stable, so that only the rows the highlight leaves and reaches are drawn again
  const latest = useRef({ rows, take });
  useLayoutEffect(() => {
    latest.current = { rows, take };
  });
  const [takeRow] = useState(
    () => (presetId: string) => latest.current.take(latest.current.rows.find((e) => e.preset.id === presetId)),
  );

  const search = (text: string) => {
    setQuery(text);
    setNarrow(null);
    // The first hit is highlighted
    setSelected(null);
  };
  const changeView = (next: View) => {
    remember({ view: next });
    setView(next);
  };
  const chooseBrand = (name: string) => {
    if (searching) setNarrow((was) => (was === name ? null : name));
    else {
      remember({ brand: name });
      setBrand(name);
    }
    setSelected(null);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    // The stage behind the window has keys of its own
    e.stopPropagation();
    const target = e.target as HTMLElement;
    if (!target.matches('[data-panel-keys]') || rows.length === 0) return;
    const at = active ? rows.indexOf(active) : 0;
    const to =
      e.key === 'ArrowDown' ? at + 1
        : e.key === 'ArrowUp' ? at - 1
          : e.key === 'Home' ? 0
            : e.key === 'End' ? rows.length - 1
              : null;
    if (to === null) return;
    e.preventDefault();
    setSelected(rows[Math.max(0, Math.min(rows.length - 1, to))]!.preset.id);
  };

  const cancel = () => {
    if (menuOpen) setMenuOpen(false);
    else if (query !== '') search('');
    else onClose();
  };

  const columns: Columns = view === 'brand' ? 'brand' : compact ? 'compact' : 'all';
  const sortHead = (key: SortKey, label: string, end = false) => (
    <button
      type="button"
      onClick={() => setSort((was) => ({ key, down: was?.key === key && !was.down }))}
      className={`flex min-w-0 cursor-pointer items-center gap-0.5 rounded-control-sm hover:text-fg ${
        end ? 'justify-end' : ''
      } ${sort?.key === key ? 'font-semibold text-fg' : ''}`}
    >
      {label}
      {sort?.key === key && (sort.down ? <ArrowDown size={12} aria-hidden /> : <ArrowUp size={12} aria-hidden />)}
    </button>
  );
  const head = (key: SortKey, label: string, end = false) =>
    view === 'all' ? sortHead(key, label, end) : <span className={end ? 'text-right' : ''}>{label}</span>;

  const brandList = [
    { name: OWN_BRAND, label: OWN_TITLE },
    ...BRANDS.map((name) => ({ name, label: name })),
  ];
  const shownBrand = searching ? narrow : brand;
  const onBrandKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const buttons = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('button'));
    const from = buttons.indexOf(document.activeElement as HTMLButtonElement);
    const next = buttons[from + (e.key === 'ArrowDown' ? 1 : -1)];
    e.preventDefault();
    if (!next) return;
    next.focus();
    next.click();
  };

  const size = `${screen.physicalWidthMm} x ${screen.physicalHeightMm} mm, ${screen.panelResX} x ${screen.panelResY} px`;

  return createPortal(
    <Dialog
      title="Panel library"
      frame="h-160 max-h-full w-240 max-w-full overflow-hidden"
      onCancel={cancel}
      onEnter={() => take(active)}
      initialFocusRef={searchRef}
    >
      <div className="flex min-h-0 flex-1 flex-col" onKeyDown={onKeyDown}>
        {/* The search comes first for the keyboard; the title bar stands above it */}
        <div className="order-2 flex shrink-0 items-center gap-2 border-b border-line px-4 pb-2">
          <div className="relative min-w-0 flex-1">
            <Search size={14} aria-hidden className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-fg-subtle" />
            <input
              ref={searchRef}
              type="text"
              value={query}
              onChange={(e) => search(e.target.value)}
              placeholder="Search manufacturer, model or pitch"
              aria-label="Search manufacturer, model or pitch"
              aria-controls={listId}
              aria-activedescendant={activeId === undefined ? undefined : rowId(activeId)}
              spellCheck={false}
              autoComplete="off"
              data-panel-keys=""
              data-dialog-enter=""
              className={`h-control pr-20 pl-8 ${fieldClass}`}
            />
            {filtering && (
              <span className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-caption text-fg-subtle tabular">
                {hits.length} of {entries.length}
              </span>
            )}
          </div>
          <div className="w-36 shrink-0">
            <Select
              aria-label="Pitch"
              value={pitch}
              options={PITCH_RANGES.map((r) => ({ value: r.key, label: r.label }))}
              onChange={(key) => {
                setPitch(key as PitchRangeKey);
                setSelected(null);
              }}
            />
          </div>
          <SegmentedControl<UseFilter>
            field
            aria-label="Indoor or outdoor"
            value={use}
            options={[
              { value: 'any', label: 'Any' },
              { value: 'in', label: 'Indoor' },
              { value: 'out', label: 'Outdoor' },
            ]}
            onChange={(next) => {
              setUse(next);
              setSelected(null);
            }}
          />
        </div>

        <div className="order-1 flex h-12 shrink-0 items-center gap-3 pr-3 pl-4">
          <h2 className="text-title font-semibold text-fg">Panel library</h2>
          <span className="min-w-0 flex-1 truncate text-caption text-fg-muted">
            {LIBRARY.length} panels{presets.length > 0 && `, ${presets.length} of yours`}
          </span>
          <SegmentedControl<View>
            aria-label="View"
            size="sm"
            value={view}
            options={[
              { value: 'brand', label: 'By manufacturer' },
              { value: 'all', label: 'All' },
            ]}
            onChange={changeView}
          />
          <IconButton label="Close" icon={<X size={16} aria-hidden />} onClick={onClose} />
        </div>

        <div className="order-3 flex min-h-0 flex-1">
          {view === 'brand' && (
            <div
              role="group"
              aria-label="Manufacturers"
              onKeyDown={onBrandKey}
              className="scroll-stable flex w-44 shrink-0 flex-col gap-0.5 border-r border-line p-1.5"
            >
              {brandList.map(({ name, label }) => {
                const count = counts.get(name) ?? 0;
                const on = shownBrand === name;
                return (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={on}
                    tabIndex={name === (shownBrand ?? brandList[0]!.name) ? 0 : -1}
                    onClick={() => chooseBrand(name)}
                    className={`flex h-control-sm shrink-0 cursor-pointer items-center justify-between gap-2 rounded-control-sm px-2 text-left text-body ${
                      on ? 'bg-selected font-semibold text-fg' : count === 0 ? 'text-fg-subtle hover:bg-hover' : 'text-fg hover:bg-hover'
                    } ${name === OWN_BRAND ? 'mb-1' : ''}`}
                  >
                    <span className="truncate">{label}</span>
                    <span className="text-caption font-normal text-fg-subtle tabular">{count}</span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex min-w-0 flex-1 flex-col px-1.5">
            <div
              className={`${GRID_CLASS[columns]} h-control-sm shrink-0 border-b border-line text-caption font-medium text-fg-muted`}
              style={{ scrollbarGutter: 'stable' }}
            >
              {view === 'all' && (
                <Menu
                  open={menuOpen}
                  onOpenChange={setMenuOpen}
                  align="start"
                  label="Manufacturers"
                  items={[
                    {
                      type: 'item', id: 'all', label: 'All manufacturers', kind: 'checkbox',
                      checked: picked.length === 0, onSelect: () => setPicked([]),
                    },
                    ...BRANDS.map((name) => ({
                      type: 'item' as const, id: name, label: name, kind: 'checkbox' as const,
                      checked: picked.includes(name),
                      onSelect: () =>
                        setPicked((was) => (was.includes(name) ? was.filter((b) => b !== name) : [...was, name])),
                    })),
                  ]}
                  renderTrigger={(props) => (
                    <button
                      {...props}
                      type="button"
                      className={`flex min-w-0 cursor-pointer items-center gap-0.5 rounded-control-sm hover:text-fg ${
                        picked.length > 0 ? 'font-semibold text-fg' : ''
                      }`}
                    >
                      <span className="truncate">Manufacturer</span>
                      <ChevronDown size={12} aria-hidden className="shrink-0" />
                    </button>
                  )}
                />
              )}
              {head('model', 'Model')}
              {head('pitch', 'Pitch', true)}
              <span>Size, mm</span>
              {columns === 'all' && <span className="text-right">kg</span>}
              {head('maxW', 'Max W', true)}
              {columns === 'all' && <span className="text-right">Avg W</span>}
              <span>In / Out</span>
            </div>
            <div
              id={listId}
              role="listbox"
              aria-label="Panels"
              aria-activedescendant={activeId === undefined ? undefined : rowId(activeId)}
              tabIndex={0}
              data-panel-keys=""
              className="scroll-stable flex min-h-0 flex-1 flex-col py-1 outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
            >
              {groups.map((group) => (
                <div key={group.title ?? ''} role="group" aria-label={group.title ?? undefined} className="flex shrink-0 flex-col">
                  {group.title !== null && (
                    <p role="presentation" className="truncate px-2 pt-2 pb-0.5 text-caption font-medium text-fg-subtle">
                      {group.title}
                    </p>
                  )}
                  {group.rows.map((entry) => (
                    <PanelRow
                      key={entry.preset.id}
                      id={rowId(entry.preset.id)}
                      entry={entry}
                      columns={columns}
                      selected={entry.preset.id === activeId}
                      off={unusable(entry, fromScreen)}
                      onSelect={setSelected}
                      onUse={takeRow}
                    />
                  ))}
                </div>
              ))}
              {rows.length === 0 && (
                <div className="flex flex-1 flex-col items-center justify-center gap-1 px-8 text-center">
                  <p className="text-body font-semibold text-fg">No panel matches</p>
                  <p className="text-caption text-fg-subtle">
                    Try the manufacturer, a part of the model or the pitch, or clear a filter. Or type the figures in
                    the fields and save them as your own preset in Settings.
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="scroll-stable w-60 shrink-0 border-l border-line p-4">
            {active ? <PanelFacts entry={active} /> : <p className="text-caption text-fg-subtle">Nothing highlighted.</p>}
            {active && !fromScreen && (
              <div className="mt-3">
                <Checkbox checked={withSize} disabled={!differs} onChange={(on) => setSizeFor(on ? activeId! : null)}>
                  <span className="text-caption">Also set size and resolution</span>
                </Checkbox>
                <ul className="flex flex-col gap-0.5 pl-6 text-caption break-words text-fg-subtle">
                  {!fullSize ? (
                    <li>This panel does not state both.</li>
                  ) : !differs ? (
                    <li>{screen.screenName} already has them.</li>
                  ) : withSize ? (
                    effects.map((effect) => <li key={effect}>{effect}</li>)
                  ) : (
                    <li>
                      On {screen.screenName}, now {size}.
                    </li>
                  )}
                </ul>
              </div>
            )}
            {active && fromScreen && (
              <div className="mt-3 flex flex-col gap-1">
                {many && (
                  <Checkbox checked={all} disabled={!canUse} onChange={(on) => setAllFor(on ? activeId! : null)}>
                    <span className="text-caption">Apply to {checked.length} checked screens</span>
                  </Checkbox>
                )}
                <ul className="flex flex-col gap-0.5 text-caption break-words text-fg-subtle">
                  {!canUse ? (
                    <li>This panel states neither a maximum power nor its full size.</li>
                  ) : !fullSize ? (
                    <li>This panel does not state its size: only its power data is taken.</li>
                  ) : !differs ? (
                    <li>{all ? `All ${targets.length} screens already have` : `${screen.screenName} already has`} them.</li>
                  ) : (
                    effects.map((effect) => <li key={effect}>{effect}</li>)
                  )}
                  {canUse && active.maxW === null && <li>It states no maximum power: enter it in Cabling.</li>}
                </ul>
              </div>
            )}
          </div>
        </div>

        <div className="order-4 flex h-14 shrink-0 items-center gap-3 border-t border-line px-3">
          {onManage && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                onClose();
                onManage();
              }}
            >
              Manage presets...
            </Button>
          )}
          <p role="status" className="min-w-0 flex-1 truncate text-center text-caption text-fg-subtle">
            {unstated > 0
              ? `${unstated} panels do not state indoor or outdoor and are hidden`
              : 'Up, Down, Enter to use, Esc to close'}
          </p>
          <Button className="w-20" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" className="w-24" disabled={!canUse} onClick={() => take(active)}>
            Use panel
          </Button>
        </div>
      </div>
    </Dialog>,
    document.body,
  );
}
