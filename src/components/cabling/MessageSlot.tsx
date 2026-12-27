import { useLayoutEffect, useRef, useState } from 'react';
import { getUnitsNeeded } from '../../lib/cabling/data';
import type { MessageSlot as Slot, SlotAction } from '../../lib/cabling/slot';
import { setPicked } from '../../lib/cabling/ui';
import { MAX_UNITS } from '../../lib/cabling/validate';
import { formatCount } from '../../lib/names';
import Button from '../ui/Button';
import Tooltip from '../ui/Tooltip';
import { getScreenView } from './getScreenView';
import type { CablingViewProps } from './types';

const BOX = {
  error: 'border-danger/40 bg-(--danger-bg) text-danger',
  free: 'border-line text-warning',
  // No frame: with one it reads as an empty field
  limit: 'border-transparent text-fg-muted',
} as const;

/** Three lines at most; a longer text is whole in its tooltip. */
function SlotText({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [cut, setCut] = useState(false);
  useLayoutEffect(() => {
    const element = ref.current;
    if (element) setCut(element.scrollHeight > element.clientHeight);
  }, [text]);
  const line = (
    <p ref={ref} tabIndex={cut ? 0 : undefined} className="line-clamp-3 leading-[15px]">
      {text}
    </p>
  );
  return (
    <div className="min-w-0 flex-1">
      {cut ? (
        <Tooltip content={text} maxWidth={320} passThrough className="w-full">
          {line}
        </Tooltip>
      ) : (
        line
      )}
    </div>
  );
}

/** The one message over the table of a section, with what can be done about it. */
export default function MessageSlot({ slot, ...props }: CablingViewProps & { slot: Slot }) {
  const { patterns, cabling, dispatch, ui, onUiChange } = props;
  const { screen, chains } = getScreenView(props);

  const button = (action: SlotAction): { label: string; run: () => void } | null => {
    if (action === 'fix') {
      const count = slot.indices.length;
      return {
        label: count > 1 ? `Fix all (${count})` : 'Fix',
        run: () => {
          dispatch({ type: 'cabling/fix', mode: ui.mode, id: screen.id, indices: slot.indices });
          // The first of the new chains comes after all there were
          onUiChange((current) => setPicked(current, screen.id, chains.length));
        },
      };
    }
    if (action === 'route-rest') {
      return { label: 'Route the rest', run: () => dispatch({ type: 'cabling/routeRest', mode: ui.mode, id: screen.id }) };
    }
    if (action === 'add-unit') {
      return {
        label: 'Add 1 unit',
        run: () => dispatch({ type: 'cabling/controller', patch: { units: cabling.controller.units + 1 } }),
      };
    }
    if (action === 'accept-ports') {
      return { label: 'Use the new ports', run: () => dispatch({ type: 'cabling/acceptPorts', id: screen.id }) };
    }
    if (action === 'backup-off') {
      return {
        label: 'Turn backup off',
        run: () => dispatch({ type: 'cabling/controller', patch: { backup: false } }),
      };
    }
    const needed = Math.min(MAX_UNITS, getUnitsNeeded(patterns, cabling));
    const more = needed - cabling.controller.units;
    if (more <= 0) return null;
    return {
      label: `Add ${formatCount(more, 'unit')}`,
      run: () => dispatch({ type: 'cabling/controller', patch: { units: needed } }),
    };
  };

  const buttons = slot.actions.flatMap((action) => {
    const found = button(action);
    return found ? [{ action, ...found }] : [];
  });

  return (
    // One height in every state, so that the table under it never moves
    <div
      role={slot.tone === 'error' ? 'alert' : 'status'}
      className={`flex h-12 shrink-0 items-center gap-2 rounded-control border px-2 text-caption ${BOX[slot.tone]}`}
    >
      <SlotText text={slot.text} />
      {buttons.length > 0 && (
        <div className="flex shrink-0 flex-col gap-0.5">
          {buttons.map(({ action, label, run }, i) => (
            <Button
              key={action}
              size="sm"
              variant={slot.tone === 'error' && i === 0 ? 'primary' : 'secondary'}
              className={buttons.length > 1 ? 'h-[21px]!' : ''}
              onClick={run}
            >
              {label}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
