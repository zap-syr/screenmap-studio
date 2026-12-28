import type { Ref } from 'react';
import { Info } from 'lucide-react';
import { useElementSize } from '../../hooks/useElementSize';
import { getReservedCaptions, type CaptionScreen } from '../../lib/cabling/captions';
import { placeCard, type CardPlaceInput } from '../../lib/cabling/cardPlace';
import { PLANNING_NOTICE, PLANNING_SHORT, REAR_NUMBERS_CAPTION, type Caption } from '../../lib/cabling/text';
import type { EmptyStage } from '../../lib/cabling/view';
import Tooltip from '../ui/Tooltip';

/** The message of a stage without chains; framed, as it lies over the screen. */
function EmptyMessage({ title, text, lines }: EmptyStage) {
  if (lines) {
    return (
      <div className="flex max-w-84 flex-col gap-1.5 rounded-panel border border-line bg-panel/95 px-4 py-3 shadow-popover">
        <p className="text-title font-semibold text-fg">{title}</p>
        {[text, ...lines].map((line) => (
          <p key={line} className="text-body text-fg-muted">
            {line}
          </p>
        ))}
      </div>
    );
  }
  return (
    <div className="max-w-84 rounded-control border border-line bg-panel/90 px-4 py-1.5 text-center">
      <p className="text-title font-semibold text-fg">{title}</p>
      <p className="text-body text-fg-muted">{text}</p>
    </div>
  );
}

interface PlacedCardProps extends Omit<CardPlaceInput, 'card'> {
  message: EmptyStage;
  /** The stage is measured, so the screen has its place. */
  ready: boolean;
}

/** The message printed on the screen. It lets the pointer through to the panels under it. */
export function PlacedCard({ message, ready, ...screen }: PlacedCardProps) {
  const [ref, card] = useElementSize<HTMLDivElement>();
  const shown = ready && card.width > 0;
  const { x, y, scale } = placeCard({ ...screen, card });
  return (
    <div
      ref={ref}
      className="pointer-events-none absolute top-0 left-0 w-max origin-top-left"
      // Not transformed until it is measured: the first measurement must be of its natural size
      style={
        shown
          ? { transform: `translate(${x}px, ${y}px) scale(${scale}) translate(-50%, -50%)` }
          : { visibility: 'hidden' }
      }
    >
      <EmptyMessage {...message} />
    </div>
  );
}

/**
 * The planning notice of the power side, in its own corner left of the zoom toolbar. It ends under the Undo toast.
 * A narrow stage says it short, with the whole sentence in its tooltip.
 */
export function PlanningNotice({ short }: { short: boolean }) {
  const text = (
    <p tabIndex={short ? 0 : undefined} className="flex items-start gap-1.5 rounded-control-sm bg-app/85 px-1 text-caption text-fg-subtle">
      <Info size={14} aria-hidden className="mt-px shrink-0" />
      <span className="line-clamp-3">{short ? PLANNING_SHORT : PLANNING_NOTICE}</span>
    </p>
  );
  return (
    <div className="absolute bottom-2 left-2 right-[calc(50%+7.5rem)] flex justify-start">
      {short ? (
        <Tooltip content={PLANNING_NOTICE} maxWidth={360} side="top" className="min-w-0">
          {text}
        </Tooltip>
      ) : (
        text
      )}
    </div>
  );
}

interface Stack {
  lines: readonly Caption[];
}

function CaptionStack({ lines, className }: Stack & { className: string }) {
  return (
    <div aria-hidden={className === 'invisible' || undefined} className={`flex flex-col items-center gap-1 ${className}`}>
      {lines.map(({ full }) => (
        <p key={full} className="rounded-control-sm bg-app/85 px-2 text-caption text-fg-muted">
          {full}
        </p>
      ))}
    </div>
  );
}

/** All captions in one line that is cut off where the stage ends, with the whole texts in its tooltip. */
function CaptionLine({ lines }: Stack) {
  if (lines.length === 0) return null;
  // The line is cut at its end: the mirrored view goes first
  const ordered = [...lines].sort((a, b) => Number(b === REAR_NUMBERS_CAPTION) - Number(a === REAR_NUMBERS_CAPTION));
  const short = ordered.map((line) => line.short).join(' | ');
  const full = ordered.map((line) => line.full).join(' ');
  return (
    <Tooltip content={full} maxWidth={360} className="pointer-events-auto min-w-0">
      <p tabIndex={0} className="flex min-w-0 items-center gap-1.5 rounded-control-sm bg-app/85 px-2 text-caption text-fg-muted">
        <Info size={14} aria-hidden className="shrink-0" />
        <span className="truncate">{short}</span>
      </p>
    </Tooltip>
  );
}

interface StageCaptionsProps extends Stack {
  /** Measures the block of the high stage, whose height depends on the screen and the width of the stage only. */
  ref: Ref<HTMLDivElement>;
  screen: CaptionScreen;
  /** A low stage: one line of short texts. */
  short: boolean;
}

/**
 * The captions under the stage. The screen is fitted above them, so nothing that appears there may move the drawing:
 * a high stage keeps the height of the longest they can be for this screen, a low one says them in one line.
 */
export default function StageCaptions({ ref, screen, lines, short }: StageCaptionsProps) {
  return (
    <>
      {/*
        What is measured is never what is shown. It is measured on a low stage too: a height that comes late after
        the switch would move the drawing twice
      */}
      <div ref={ref} className="pointer-events-none absolute inset-x-6 bottom-14 grid grid-cols-1 text-center">
        {getReservedCaptions(screen).map((stack, i) => (
          <CaptionStack key={i} {...stack} className="invisible [grid-area:1/1]" />
        ))}
      </div>
      <div
        className={`pointer-events-none absolute inset-x-6 bottom-14 text-center ${
          short ? 'flex h-6 items-center justify-center' : ''
        }`}
      >
        {short ? <CaptionLine lines={lines} /> : <CaptionStack lines={lines} className="" />}
      </div>
    </>
  );
}
