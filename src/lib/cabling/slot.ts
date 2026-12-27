// The one message over the table of Ports and Circuits. It has one height in every state, so the table never moves:
// an overload with its fix, else another error, else the free panels, else the limit line. Pure.
import type { CablingSetup } from '../../types/cabling';
import { createDataRouting, createPowerRouting } from './defaults';
import { fixDataChains, fixPowerChains, routeRestData, routeRestPower } from './fix';
import type { ScreenCablingState } from './screenState';
import {
  PANEL_OVER_CIRCUIT_FIX_TEXT, PANEL_OVER_PORT_FIX_TEXT, formatAllOverloads, formatCircuit, formatCircuitOverload,
  formatFreePanels, formatLimit, formatNoPortToFix, formatPortLimit, getUnitLetter,
} from './text';
import { MAX_UNITS } from './validate';
import type { MessageAction, ViewMessage } from './view';

export type SlotAction = MessageAction | 'fix' | 'route-rest' | 'add-unit';

export interface MessageSlot {
  tone: 'error' | 'free' | 'limit';
  text: string;
  actions: SlotAction[];
  /** The chains that "Fix" cuts. */
  indices: number[];
}

interface Overload {
  chain: number;
  excess: number;
  name: string;
  /** The sentence that says it alone. */
  text: string;
}

export function getMessageSlot(
  state: ScreenCablingState,
  cabling: CablingSetup,
  mode: 'data' | 'power',
): { slot: MessageSlot; rest: ViewMessage[] } {
  const { screen, data, own, dataResult, powerResult, chains, findings, messages, unconnected } = state;
  const { capacity, units } = data.result;
  const { limit } = powerResult;
  const canAdd = cabling.controller.units < MAX_UNITS;
  const slot = (tone: MessageSlot['tone'], text: string, actions: SlotAction[] = [], indices: number[] = []) =>
    ({ tone, text, actions, indices });

  const overIds = new Set<string>();
  const overloads = findings.flatMap((finding, i): Overload[] => {
    if (finding.kind !== 'overload' || finding.level !== 'over') return [];
    const id = `${finding.kind}-${i}`;
    overIds.add(id);
    const { chain, excess } = finding;
    if (mode === 'data') {
      const name = chains[chain]!.label;
      return [{ chain, excess, name, text: messages.find((m) => m.id === id)?.text ?? '' }];
    }
    const name = formatCircuit(powerResult.chains[chain]!.circuit);
    return [{ chain, excess, name, text: formatCircuitOverload(name, finding) }];
  });

  if (overloads.length > 0) {
    const indices = overloads.map((o) => o.chain);
    const fixed =
      mode === 'data'
        ? capacity && fixDataChains(dataResult.chains, indices, screen, capacity, units)
        : limit && fixPowerChains(powerResult.chains, indices, limit.panels);
    const rest = messages.filter((m) => !overIds.has(m.id));
    const names = overloads.map((o) => o.name);
    const said =
      overloads.length === 1 ? overloads[0]!.text : formatAllOverloads(mode === 'data' ? 'port' : 'circuit', overloads);
    if (fixed?.chains) return { slot: slot('error', said, ['fix'], indices), rest };
    if (fixed?.problem === 'no-port') {
      const port = dataResult.chains[indices[0]!]?.port;
      const unit = port && units.length > 1 ? getUnitLetter(port.unit) : null;
      return { slot: slot('error', formatNoPortToFix(names, unit, canAdd), canAdd ? ['add-unit'] : []), rest };
    }
    if (fixed?.problem === 'panel-too-large') {
      const text = mode === 'data' ? PANEL_OVER_PORT_FIX_TEXT : PANEL_OVER_CIRCUIT_FIX_TEXT;
      return { slot: slot('error', text), rest };
    }
    return { slot: slot('error', said), rest };
  }

  const error = messages.find((m) => m.tone === 'error');
  if (error) {
    const tooLarge = error.id === 'problem' && (mode === 'data' ? dataResult.problem : powerResult.problem) === 'panel-too-large';
    const text = !tooLarge ? error.text : mode === 'data' ? PANEL_OVER_PORT_FIX_TEXT : PANEL_OVER_CIRCUIT_FIX_TEXT;
    return { slot: slot('error', text, error.actions), rest: messages.filter((m) => m !== error) };
  }

  // Also before anything is routed: "up to 0 panels" says nothing
  if (mode === 'power' && limit && limit.panels < 1) {
    return { slot: slot('error', PANEL_OVER_CIRCUIT_FIX_TEXT), rest: [...messages] };
  }

  const ready = mode === 'data' ? !!capacity : !!limit;
  if (ready && unconnected.length > 0) {
    const { settings, startUnit } = own.data ?? createDataRouting();
    const routed =
      mode === 'data'
        ? routeRestData(dataResult.chains, screen, settings, capacity!, units, startUnit)
        : routeRestPower(powerResult.chains, screen, (own.power ?? createPowerRouting()).settings, limit!.panels);
    // No result means one panel is too large, which no further unit changes
    const noPort = mode === 'data' && routed !== null && units.every((unit) => unit.freePorts.length === 0);
    const actions: SlotAction[] = routed && routed.added > 0 ? ['route-rest'] : noPort && canAdd ? ['add-unit'] : [];
    return { slot: slot('free', formatFreePanels(unconnected.length), actions), rest: [...messages] };
  }

  const line =
    mode === 'data'
      ? capacity
        ? formatPortLimit(capacity.portPx, capacity.maxPanels)
        : 'No result without the limit of a port.'
      : limit
        ? formatLimit(limit, cabling.supply)
        : 'No result without the maximum power.';
  return { slot: slot('limit', line), rest: [...messages] };
}
