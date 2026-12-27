import { useState } from 'react';
import type { NextPick } from '../../lib/cabling/ui';
import type { NextChain } from '../../lib/cabling/view';
import type { CablingSetup } from '../../types/cabling';
import SegmentedControl from '../ui/SegmentedControl';
import { RouteAgainDialog } from './AutoRouteButton';
import type { getScreenView } from './getScreenView';
import NextPicker from './NextPicker';

const PLANS = [
  { value: 'auto' as const, label: 'Auto' },
  { value: 'manual' as const, label: 'Manual' },
];

interface StageBarProps {
  view: ReturnType<typeof getScreenView>;
  cabling: CablingSetup;
  next: NextChain;
  /** A narrow stage, whose bar has no room for the word "Next". */
  compact: boolean;
  /** The plan is made by hand, or there is none yet. */
  manual: boolean;
  onAuto: () => void;
  onManual: () => void;
  onPickNext: (patch: NextPick) => void;
  onPickChain: (index: number) => void;
}

/**
 * The plan of the screen, under Data | Power: computed or by hand, and by hand the port or circuit the next chain
 * gets. It stays as it is whatever is picked on the stage.
 */
export default function StageBar({
  view, cabling, next, compact, manual, onAuto, onManual, onPickNext, onPickChain,
}: StageBarProps) {
  const [asking, setAsking] = useState(false);
  // Without the limit of a port there is no port to name
  const ready = next.circuit !== null || !!view.data.result.capacity;

  return (
    <div className="pointer-events-none absolute top-13 left-3 flex items-center gap-2">
      <SegmentedControl
        aria-label="Plan"
        size="sm"
        equalWidth
        value={manual ? 'manual' : 'auto'}
        options={PLANS}
        onChange={(plan) => {
          if (plan === 'manual') onManual();
          else if (view.edited && view.chains.length > 0) setAsking(true);
          else onAuto();
        }}
        className="pointer-events-auto"
      />
      {manual && ready && (
        <NextPicker
          view={view}
          cabling={cabling}
          next={next}
          compact={compact}
          onPick={onPickNext}
          onPickChain={onPickChain}
        />
      )}
      {asking && (
        <RouteAgainDialog
          screenName={view.screen.screenName}
          onCancel={() => setAsking(false)}
          onRoute={() => {
            setAsking(false);
            onAuto();
          }}
        />
      )}
    </div>
  );
}
