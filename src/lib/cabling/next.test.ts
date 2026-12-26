import { describe, expect, it } from 'vitest';
import { getNextCircuit, getNextPort } from './next';

const units = (...free: number[][]) => free.map((freePorts, i) => ({ unit: i + 1, freePorts }));
const chain = (unit: number, port: number) => ({ port: { unit, port } });

describe('next port', () => {
  it('takes the first free port of the unit of the last chain, then of the next units', () => {
    expect(getNextPort(units([2, 3], [1]), [chain(1, 1)], null, null)).toEqual({ unit: 1, port: 2 });
    expect(getNextPort(units([], [3], [1]), [chain(2, 2)], null, null)).toEqual({ unit: 2, port: 3 });
    expect(getNextPort(units([4], [], [1]), [chain(2, 2)], null, null)).toEqual({ unit: 3, port: 1 });
    expect(getNextPort(units([4], []), [chain(2, 2)], null, null)).toEqual({ unit: 1, port: 4 });
  });

  it('starts on the start unit before the first chain', () => {
    expect(getNextPort(units([1], [1]), [], 2, null)).toEqual({ unit: 2, port: 1 });
    expect(getNextPort(units([1], [1]), [{ port: null }], null, null)).toEqual({ unit: 1, port: 1 });
  });

  it('holds a picked port until a chain uses it, and counts on from there', () => {
    const picked = { unit: 2, port: 5 };
    expect(getNextPort(units([1], [1, 5, 6]), [], null, picked)).toEqual(picked);
    expect(getNextPort(units([1], [1, 6]), [chain(2, 5)], null, picked)).toEqual({ unit: 2, port: 6 });
    // Nothing above it on the unit, so the next units come first
    expect(getNextPort(units([1], [1]), [chain(2, 5)], null, picked)).toEqual({ unit: 1, port: 1 });
  });

  it('drops a picked port that another screen took', () => {
    expect(getNextPort(units([1], [6]), [], null, { unit: 2, port: 5 })).toEqual({ unit: 1, port: 1 });
    expect(getNextPort(units([1]), [], null, { unit: 2, port: 1 })).toEqual({ unit: 1, port: 1 });
  });

  it('is null without a free port', () => {
    expect(getNextPort(units([], []), [chain(1, 1)], null, null)).toBeNull();
  });
});

describe('next circuit', () => {
  it('takes the lowest free number, or counts on from a picked one', () => {
    const chains = [{ circuit: 1 }, { circuit: 3 }, { circuit: 7 }];
    expect(getNextCircuit(chains, null)).toBe(2);
    expect(getNextCircuit(chains, 7)).toBe(8);
    expect(getNextCircuit(chains, 12)).toBe(12);
  });
});
