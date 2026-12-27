import { ArrowLeftRight, X } from 'lucide-react';
import { getChainColor } from '../../lib/cabling/colors';
import type { StageChain } from '../../lib/cabling/view';
import { formatCount } from '../../lib/names';
import type { Rect } from '../../types/canvas';
import ObjectBar, { ObjectBarButton, ObjectBarGroup } from '../ui/ObjectBar';

const LEVEL_TEXT = { ok: '', near: 'text-warning', over: 'text-danger' } as const;

interface ChainBarProps {
  chain: StageChain;
  /** As its row of the list says it: "13%", "14/13" at the maker's own limit, "-" without one. */
  load: string;
  /** The screen with the labels that stand outside it, in px of the stage. */
  target: Rect;
  view: { width: number; height: number };
  /** The controls and captions of the stage. */
  avoid: readonly Rect[];
  /** While a chain is being drawn. */
  hidden: boolean;
  /** A computed plan is only read, the bar of a plan made by hand also changes the chain. */
  manual: boolean;
  onReverse: () => void;
  onRemove: () => void;
}

/** The facts and commands of the picked chain, above the screen. */
export default function ChainBar({
  chain, load, target, view, avoid, hidden, manual, onReverse, onRemove,
}: ChainBarProps) {
  const name = chain.label.split(' ')[0]!;
  return (
    <ObjectBar label={`Chain ${name}`} target={target} view={view} avoid={avoid} hidden={hidden} keyboardEntry>
      <ObjectBarGroup>
        <span
          className="min-w-9 rounded-full px-2 text-center text-caption font-semibold tabular"
          style={chain.loose ? { color: 'var(--warning)' } : { background: getChainColor(chain.color), color: 'var(--bg-app)' }}
        >
          {name}
        </span>
        <span className="px-1 text-caption text-fg tabular">
          {formatCount(chain.panels.length, 'panel')}, <span className={LEVEL_TEXT[chain.level]}>{load}</span>
        </span>
      </ObjectBarGroup>
      {manual && (
        <ObjectBarGroup>
          <ObjectBarButton
            label="Reverse"
            icon={<ArrowLeftRight size={14} />}
            disabled={chain.panels.length < 2}
            onClick={onReverse}
          />
          <ObjectBarButton label="Remove" shortcut="Del" danger icon={<X size={14} />} onClick={onRemove} />
        </ObjectBarGroup>
      )}
    </ObjectBar>
  );
}
