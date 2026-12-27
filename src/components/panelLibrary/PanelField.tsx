import { Suspense, lazy, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { fieldClass } from '../ui/styles';
import Tooltip from '../ui/Tooltip';
import type { PanelLibraryDialogProps } from './PanelLibraryDialog';

// The window, and with it the data of the library, is only downloaded when it is opened
const PanelLibraryDialog = lazy(() => import('./PanelLibraryDialog'));

interface PanelFieldProps extends Omit<PanelLibraryDialogProps, 'onClose'> {
  /** What the field is called, for its accessible name. */
  label: string;
}

/** The button that names the panel of a screen and opens the Panel library. */
export default function PanelField({ label, ...dialog }: PanelFieldProps) {
  const [open, setOpen] = useState(false);
  const fieldRef = useRef<HTMLButtonElement | null>(null);
  const { preset, maxW } = dialog.panel;
  const shown = preset || (maxW === null ? 'Choose a panel' : 'Own values');

  const close = () => {
    setOpen(false);
    fieldRef.current?.focus();
  };

  return (
    <>
      <Tooltip content={shown} onlyWhenTruncated className="w-full min-w-0">
        <button
          ref={fieldRef}
          type="button"
          aria-label={`${label}: ${shown}`}
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key !== 'ArrowDown') return;
            e.preventDefault();
            setOpen(true);
          }}
          className={`flex h-control min-w-0 cursor-pointer items-center gap-2 pr-2 text-left ${fieldClass}`}
        >
          <span className={`min-w-0 flex-1 truncate ${preset ? '' : 'text-fg-subtle'}`}>{shown}</span>
          <ChevronDown size={16} aria-hidden className="shrink-0 text-fg-muted" />
        </button>
      </Tooltip>
      {open && (
        <Suspense fallback={null}>
          <PanelLibraryDialog {...dialog} onClose={close} />
        </Suspense>
      )}
    </>
  );
}
