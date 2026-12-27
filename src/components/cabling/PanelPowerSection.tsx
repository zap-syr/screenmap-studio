import { Suspense, lazy, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ChevronDown } from 'lucide-react';
import type { PanelEntry } from '../../lib/cabling/panelLibrary/catalog';
import {
  BUILT_IN_PANEL_PRESETS, CHANGED_PRESET_TEXT, OWN_PRESET_TEXT, OWN_VALUES_TEXT, PRESET_STATUS_TEXT,
  connectorChoices, dropPresetSource, matchPanelPreset,
} from '../../lib/cabling/panelPresets';
import { formatPanelSummary } from '../../lib/cabling/text';
import { leaveField } from '../../lib/domFocus';
import { weightCodec } from '../../lib/fieldCodecs';
import { formatDecimal } from '../../lib/projectionLayout';
import { useUnits } from '../../store/appSettingsStore';
import { markRevert } from '../../store/historyStamp';
import { useCabling } from '../../store/useCabling';
import { useCanvases } from '../../store/useCanvases';
import type { PanelPower, PanelPowerPreset } from '../../types/cabling';
import NumberField from '../NumberField';
import TextField from '../TextField';
import Select from '../ui/Select';
import { fieldClass, labelClass } from '../ui/styles';
import Tooltip from '../ui/Tooltip';
import CablingSection from './CablingSection';
import { PANEL_NUMBERS } from './choices';
import { getScreenView } from './getScreenView';
import type { CablingViewProps } from './types';

// The window, and with it the data of the library, is only downloaded when it is opened
const PanelLibraryDialog = lazy(() => import('../panelLibrary/PanelLibraryDialog'));

/** The panels of the library, loaded on demand: null until they are here or while nothing asks for them. */
function useLibrary(wanted: boolean): PanelEntry[] | null {
  const [library, setLibrary] = useState<PanelEntry[] | null>(null);
  useEffect(() => {
    if (!wanted || library) return;
    let live = true;
    void Promise.all([
      import('../../lib/cabling/panelLibrary'),
      import('../../lib/cabling/panelLibrary/catalog'),
    ]).then(([data, catalog]) => {
      if (live) setLibrary(catalog.libraryEntries(data.PANEL_LIBRARY));
    });
    return () => {
      live = false;
    };
  }, [wanted, library]);
  return library;
}

export interface PanelPowerSectionProps extends CablingViewProps {
  /** The user's own presets; they are made and edited in Settings. */
  presets: readonly PanelPowerPreset[];
  /** Opens Settings at the presets; without it the window has no such entry. */
  onManagePresets?: () => void;
}

/** The power data of one panel of this screen: a copy of a preset, or entered here. */
export default function PanelPowerSection(props: PanelPowerSectionProps) {
  const { dispatch, ui, onUiChange, presets, onManagePresets } = props;
  const { screen, own } = getScreenView(props);
  const { cabling, applyPanel } = useCabling();
  const { canvases } = useCanvases();
  const units = useUnits();
  const panel = own.panelPower;
  const [open, setOpen] = useState(false);
  const fieldRef = useRef<HTMLButtonElement | null>(null);
  // Says which panel of the library the values are a copy of
  const library = useLibrary(panel.preset !== '');
  const listed = library?.map((entry) => entry.preset) ?? BUILT_IN_PANEL_PRESETS;
  const all = [...presets, ...listed];
  const entry = library?.find((e) => e.preset === matchPanelPreset(panel, listed));
  const builtIn = library ? null : matchPanelPreset(panel, BUILT_IN_PANEL_PRESETS);
  const status = entry?.status ?? builtIn?.status;
  const note = status
    ? `${PRESET_STATUS_TEXT[status]} ${entry?.note ?? builtIn?.note ?? ''}`
    : matchPanelPreset(panel, presets)
      ? OWN_PRESET_TEXT
      : panel.preset === ''
        ? panel.maxW === null ? '' : OWN_VALUES_TEXT
        : library ? CHANGED_PRESET_TEXT : '';

  // What the window says before the size of the screen is changed with the panel
  const routing = cabling.screens[screen.id];
  const onCanvases = canvases.filter((c) => c.items.some((item) => item.patternId === screen.id));
  const effects = [
    'Columns and rows stay, the size of the screen in pixels changes.',
    routing?.data?.edited || routing?.power?.edited
      ? 'Chains drawn by hand stay as drawn: check their load.'
      : 'The routing is computed again.',
    ...(screen.removedPanels.length > 0 ? ['Removed panels stay removed.'] : []),
    ...(onCanvases.length > 0
      ? [
          `On ${onCanvases.length === 1 ? onCanvases[0]!.name : `${onCanvases.length} canvases`} it takes its new ` +
            'size where it stands.',
        ]
      : []),
  ];

  const close = () => {
    setOpen(false);
    fieldRef.current?.focus();
  };

  const change = (patch: Partial<Omit<PanelPower, 'preset'>>) =>
    dispatch({ type: 'cabling/panelPower', id: screen.id, patch: dropPresetSource(panel, patch, all) });
  const optional = (key: 'maxW' | 'avgW' | 'weightKg' | 'makerChain230' | 'makerChain120', placeholder: string) => ({
    value: panel[key] ?? 0,
    optional: { empty: panel[key] === null, onClear: () => change({ [key]: null }), placeholder },
  });
  // A change of any value drops the preset, so Escape puts back the whole panel, not only the value
  const atFocus = useRef({ id: screen.id, panelPower: panel });
  const revertible = {
    onFocus: () => {
      atFocus.current = { id: screen.id, panelPower: panel };
    },
    onRevert: () => dispatch({ type: 'cabling/panelRestore', ...atFocus.current }),
  };
  const putBack = () => {
    // Nothing of the edit stays to undo
    markRevert();
    revertible.onRevert();
  };
  const onSourceKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Escape') return;
    // Claimed only when there is something to put back, as in the number fields
    if (panel !== atFocus.current.panelPower) {
      e.preventDefault();
      putBack();
    }
    leaveField(e.target as HTMLElement);
  };

  const connectors = connectorChoices(panel.connectorA);
  const maxW = optional('maxW', 'Required');
  const shown = panel.preset || (panel.maxW === null ? 'Choose a panel' : 'Own values');

  return (
    <CablingSection
      id="panel"
      title="Panel power"
      summary={formatPanelSummary(panel)}
      required={panel.maxW === null}
      ui={ui}
      onUiChange={onUiChange}
    >
      <div className="flex flex-col gap-1.5">
        <span className={labelClass}>Preset</span>
        <Tooltip content={shown} onlyWhenTruncated className="w-full min-w-0">
          <button
            ref={fieldRef}
            type="button"
            aria-label={`Preset: ${shown}`}
            aria-haspopup="dialog"
            onClick={() => setOpen(true)}
            onKeyDown={(e) => {
              if (e.key !== 'ArrowDown') return;
              e.preventDefault();
              setOpen(true);
            }}
            className={`flex h-control min-w-0 cursor-pointer items-center gap-2 pr-2 text-left ${fieldClass}`}
          >
            <span className={`min-w-0 flex-1 truncate ${panel.preset ? '' : 'text-fg-subtle'}`}>{shown}</span>
            <ChevronDown size={16} aria-hidden className="shrink-0 text-fg-muted" />
          </button>
        </Tooltip>
        {/* Of one height whatever it says: the fields below must stay where they are */}
        <p className="scroll-stable h-[4lh] text-caption break-words text-fg-subtle">{note}</p>
        {open && (
          <Suspense fallback={null}>
            <PanelLibraryDialog
              screen={screen}
              panel={panel}
              presets={presets}
              effects={effects}
              onUse={(preset, size) => applyPanel(screen.id, preset, size)}
              onManage={onManagePresets}
              onClose={close}
            />
          </Suspense>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <NumberField
          {...PANEL_NUMBERS.maxW}
          {...revertible}
          value={maxW.value}
          onChange={(value) => change({ maxW: value })}
          optional={{ ...maxW.optional, warn: panel.maxW === null }}
        />
        {panel.maxW === null && (
          <p className="text-caption text-warning">Required. Take the maximum from the data sheet.</p>
        )}
      </div>
      <div className="grid grid-cols-2 gap-field">
        <NumberField
          {...PANEL_NUMBERS.avgW}
          {...revertible}
          onChange={(value) => change({ avgW: value })}
          {...optional('avgW', 'Not given')}
        />
        <NumberField
          {...PANEL_NUMBERS.weightKg}
          {...revertible}
          codec={weightCodec(units)}
          onChange={(value) => change({ weightKg: value })}
          {...optional('weightKg', 'Not given')}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <span className={labelClass}>{"Manufacturer's panels per circuit (optional)"}</span>
        <div className="grid grid-cols-2 gap-field">
          <NumberField
            {...PANEL_NUMBERS.makerChain230}
            {...revertible}
            onChange={(value) => change({ makerChain230: value })}
            {...optional('makerChain230', 'Not given')}
          />
          <NumberField
            {...PANEL_NUMBERS.makerChain120}
            {...revertible}
            onChange={(value) => change({ makerChain120: value })}
            {...optional('makerChain120', 'Not given')}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-field">
        <div className="flex min-w-0 flex-col gap-1.5">
          <span className={labelClass}>Connector</span>
          <Select
            aria-label="Connector"
            value={String(panel.connectorA)}
            options={connectors.map((a) => ({ value: String(a), label: `${formatDecimal(a)} A` }))}
            onChange={(value) => change({ connectorA: Number(value) })}
          />
        </div>
        <NumberField
          {...PANEL_NUMBERS.powerFactor}
          {...revertible}
          value={panel.powerFactor}
          onChange={(powerFactor) => change({ powerFactor })}
        />
      </div>
      <div onFocus={revertible.onFocus} onKeyDown={onSourceKey}>
        <TextField
          label="Source, printed"
          value={panel.source}
          maxLength={100}
          // The old text typed again is no change: the preset it came with is back
          onChange={(source) => (source === atFocus.current.panelPower.source ? putBack() : change({ source }))}
        />
      </div>
    </CablingSection>
  );
}
