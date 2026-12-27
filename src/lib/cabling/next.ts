// Which port or circuit number the next chain drawn by hand gets. Pure.
import type { PortRef } from '../../types/cabling';
import type { UnitResult } from './data';

/** The main ports of a unit that no chain of the project holds. */
export type UnitFree = Pick<UnitResult, 'unit' | 'freePorts'>;

/** The units in the order a new chain looks for a port: `first`, the ones after it, then the ones before. */
export function fromUnit<U extends Pick<UnitResult, 'unit'>>(units: readonly U[], first: number): U[] {
  const at = units.findIndex((u) => u.unit === first);
  return at <= 0 ? [...units] : [...units.slice(at), ...units.slice(0, at)];
}

/**
 * The port of the next chain of a screen, null when no port is free. By itself it is the first free port of the
 * unit of the last finished chain (of the start unit before the first), then of the next unit. A port picked by
 * hand holds until a chain of this screen uses it, and the count goes on from there; one taken by another
 * screen is dropped.
 */
export function getNextPort(
  units: readonly UnitFree[],
  chains: readonly { port: PortRef | null }[],
  startUnit: number | null,
  picked: PortRef | null,
): PortRef | null {
  const find = (first: number, least: number): PortRef | null => {
    for (const unit of fromUnit(units, first)) {
      const port = unit.freePorts.find((free) => unit.unit !== first || free >= least);
      if (port !== undefined) return { unit: unit.unit, port };
    }
    // Nothing from there on: the ports of the first unit below it
    const port = units.find((u) => u.unit === first)?.freePorts[0];
    return port === undefined ? null : { unit: first, port };
  };

  if (picked) {
    const unit = units.find((u) => u.unit === picked.unit);
    const own = chains.some((c) => c.port?.unit === picked.unit && c.port.port === picked.port);
    if (unit && (own || unit.freePorts.includes(picked.port))) return find(picked.unit, picked.port);
  }
  const last = chains.findLast((chain) => chain.port)?.port;
  return find(last?.unit ?? startUnit ?? 1, 1);
}

/** The lowest circuit number the screen does not use, counted on from a picked one. Numbers have no end. */
export function getNextCircuit(chains: readonly { circuit: number | null }[], picked: number | null): number {
  const used = new Set(chains.map((chain) => chain.circuit));
  let next = picked ?? 1;
  while (used.has(next)) next++;
  return next;
}
