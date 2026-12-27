/**
 * The 28 px bar of the object selected on a stage (a slice, a screen, a chain): groups of icon buttons, position
 * fields and free content. It is placed outside the object (lib/objectBar.ts). Put it inside the positioned stage
 * container, whose px `target`, `own` and `avoid` are.
 */
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { MAX_POSITION_PX, limitNudge } from '../../lib/canvasCalc';
import { isModalOpen } from '../../lib/domFocus';
import { clampNotice, getKeyStep, stepNumber, validateNumberInput } from '../../lib/numberInput';
import { placeHeldBar, placeObjectBar, type HeldPlacement } from '../../lib/objectBar';
import { markRevert, startFieldPart } from '../../store/historyStamp';
import type { Rect } from '../../types/canvas';
import IconButton, { type IconButtonProps } from './IconButton';
import Tooltip from './Tooltip';
import { numberInputProps } from './numberInputProps';
import { isInObjectBar } from './objectBarDom';

interface ObjectBarProps {
  /** Accessible name, for example "Selected slice". */
  label: string;
  target: Rect;
  view: { width: number; height: number };
  own?: readonly Rect[];
  avoid?: readonly Rect[];
  /** During a drag or a marquee. */
  hidden?: boolean;
  /** Changes with every zoom and pan of the stage: a bar with a focused field then follows its object. */
  viewKey?: string;
  /** From the stage (nothing focused) Enter goes into the first field and Tab to the first control. */
  keyboardEntry?: boolean;
  children: ReactNode;
}

export default function ObjectBar({
  label,
  target,
  view,
  own,
  avoid,
  hidden = false,
  keyboardEntry = false,
  viewKey = '',
  children,
}: ObjectBarProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(0);
  // Where it stood when a field got the focus: it does not move under the typing
  const [held, setHeld] = useState<HeldPlacement | null>(null);

  // The content sets the width; measured before the first paint, then followed
  const measure = useCallback((el: HTMLDivElement | null) => {
    ref.current = el;
    if (!el) return;
    setWidth(el.offsetWidth);
    const observer = new ResizeObserver(() => setWidth(el.offsetWidth));
    observer.observe(el);
    return () => {
      observer.disconnect();
      ref.current = null;
    };
  }, []);

  useEffect(() => {
    if (!keyboardEntry || hidden) return;
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      const enter = e.key === 'Enter' && !e.repeat;
      const tab = e.key === 'Tab' && !e.shiftKey;
      if ((!enter && !tab) || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || isModalOpen()) return;
      if (document.activeElement && document.activeElement !== document.body) return;
      const control = ref.current?.querySelector<HTMLElement>(
        enter ? 'input:not(:disabled)' : 'input:not(:disabled), button:not(:disabled)',
      );
      control?.focus();
      // A bar that is out of sight takes no focus, and the key stays what it was
      if (control && document.activeElement === control) e.preventDefault();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [keyboardEntry, hidden]);

  // A field that goes away with the bar reports no blur
  if (hidden && held !== null) setHeld(null);
  if (hidden) return null;
  const input = { target, view, width, own, avoid };
  const viewNow = `${viewKey} ${view.width} ${view.height}`;
  const kept = held && placeHeldBar(held, viewNow, input);
  if (kept && kept.held !== held) setHeld(kept.held);
  const place = kept ? kept.place : placeObjectBar(input);
  return (
    <div
      ref={measure}
      role="toolbar"
      aria-label={label}
      data-object-bar
      className="absolute z-[2] flex h-7 w-max items-center rounded-control border border-popover bg-panel p-0.5 whitespace-nowrap shadow-popover"
      // Until it is measured it has no right place
      style={{ left: place?.x ?? 0, top: place?.y ?? 0, visibility: place && width > 0 ? 'visible' : 'hidden' }}
      onFocus={(e) => {
        if (e.target instanceof HTMLInputElement && held === null && place) setHeld({ place, view: viewNow });
      }}
      onBlur={(e) => {
        if (!isInObjectBar(e.relatedTarget)) setHeld(null);
      }}
    >
      {children}
    </div>
  );
}

/** Controls that belong together; groups are divided by a line. */
export function ObjectBarGroup({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-0.5 not-first:ml-1 not-first:border-l not-first:border-line not-first:pl-1">
      {children}
    </div>
  );
}

/** Icon button of the bar (22 px, a 14 px icon). `danger` colors it red at rest too. */
export function ObjectBarButton({ className = '', danger, ...props }: IconButtonProps) {
  return (
    <IconButton
      {...props}
      danger={danger}
      className={`size-5.5! ${danger ? 'text-danger! disabled:text-fg-disabled!' : ''} ${className}`}
    />
  );
}

/** What the status bar says about a field that has the focus or has just clamped its text. */
export interface FieldStatus {
  tone: 'info' | 'warning' | 'error';
  text: string;
}

interface ObjectBarFieldProps {
  axis: 'X' | 'Y';
  /** Shown position in px (not below `min`). */
  value: number;
  /** Where the selection really is on this axis, for Escape to go back to. */
  position: number;
  /** What the position is measured from, for the tooltip and the status bar. */
  title: string;
  min?: number;
  /** Says in the status bar what `min` is measured from, for example ", from the left of the canvas". */
  minNote?: string;
  disabled?: boolean;
  /** Shows a dash: the value of a dimmed field that means nothing. */
  blank?: boolean;
  /** Moves to a typed position, a whole number from `min` to `MAX_POSITION_PX` that differs from `value`. */
  onCommit: (value: number) => void;
  /** Moves the selection by `delta` px on this axis. */
  onNudge: (delta: number) => void;
  /** Called when a number below `min` was typed (it is clamped to it). */
  onClamped?: () => void;
  /** Must be stable (a state setter). */
  onStatus?: (status: FieldStatus | null) => void;
}

/** How long the notice about a clamped value stays. */
const NOTICE_MS = 2000;

/**
 * Whole-number px field of the bar. Typed text commits once, on Enter or blur, and is an absolute position; arrow
 * keys nudge the selection at once (Shift 10). A red border says the text cannot be used (it goes back on blur), an
 * amber one that it will be clamped; `onStatus` gives the reason. Escape reverts the text and the steps made since
 * the focus.
 */
export function ObjectBarField({
  axis,
  value,
  position,
  title,
  min = 0,
  minNote = '',
  disabled = false,
  blank = false,
  onCommit,
  onNudge,
  onClamped,
  onStatus,
}: ObjectBarFieldProps) {
  const id = useId();
  // Typed text that is not committed yet; null shows the current value
  const [draft, setDraft] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  // "max N" after a commit that was clamped; a new object restarts the timer
  const [notice, setNotice] = useState<{ text: string } | null>(null);
  // Set by Escape and the wheel so the blur they cause does not commit
  const reverting = useRef(false);
  const origin = useRef(position);

  useEffect(() => {
    if (notice === null) return;
    const timer = window.setTimeout(() => setNotice(null), NOTICE_MS);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const stepRules = { min, max: MAX_POSITION_PX, integer: true };
  const text = draft ?? String(value);
  const check = validateNumberInput(text, { min: null, max: MAX_POSITION_PX, integer: true });
  let live: FieldStatus | null = null;
  if (check.kind === 'error') live = { tone: 'error', text: check.message };
  else if (check.kind === 'clamped') live = { tone: 'warning', text: clampNotice(MAX_POSITION_PX) };
  else if (check.value < min) live = { tone: 'warning', text: `min ${min}` };
  // A text equal to the committed value is never flagged
  if (!focused || text === String(value)) live = null;
  const problem: FieldStatus | null = live ?? (notice ? { tone: 'warning', text: notice.text } : null);

  const tone = problem?.tone ?? null;
  // While typing it also says what becomes of the text
  let outcome = '';
  if (live?.tone === 'error') outcome = `. Esc goes back to ${value}.`;
  else if (live && check.kind !== 'error') {
    const low = check.value < min;
    outcome = `${low ? minNote : ''}. Enter applies ${low ? min : MAX_POSITION_PX}.`;
  }
  const statusText = problem ? `${axis}: ${problem.text}${outcome}` : focused ? title : null;
  useEffect(() => {
    if (statusText === null) return;
    onStatus?.({ tone: tone ?? 'info', text: statusText });
    return () => onStatus?.(null);
  }, [statusText, tone, onStatus]);

  /** A text equal to the shown value is applied too: a shown 0 can be a clamped one. */
  const commit = () => {
    if (draft === null || check.kind === 'error') return;
    if (check.kind === 'clamped') setNotice({ text: clampNotice(MAX_POSITION_PX) });
    else if (check.value < min) {
      setNotice({ text: `min ${min}` });
      onClamped?.();
    }
    setDraft(null);
    onCommit(Math.max(min, check.value));
  };

  const step = (delta: number) => {
    // A step from a text not committed yet goes to that position plus or minus the step
    const pending = draft !== null ? validateNumberInput(draft, stepRules) : null;
    setDraft(null);
    setNotice(null);
    if (pending?.kind === 'ok') onCommit(stepNumber(pending.value, delta, stepRules));
    else {
      const nudge = limitNudge(value, delta);
      if (nudge !== 0) onNudge(nudge);
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    const delta = getKeyStep(e);
    if (delta !== null) {
      e.preventDefault();
      // A held key is one step of the history
      if (!e.repeat) startFieldPart();
      step(delta);
    } else if (e.key === 'Enter') {
      // Leaving the field commits (lib/fieldKeys.ts); an unusable text stays on screen with its reason
      if (draft !== null && check.kind === 'error') e.preventDefault();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      reverting.current = true;
      markRevert();
      if (origin.current !== position) onNudge(origin.current - position);
      e.currentTarget.blur();
    }
  };

  return (
    <Tooltip content={focused ? '' : disabled ? title : `${title}, px`} passThrough>
      <span className="relative inline-flex">
        <label htmlFor={id} className="pointer-events-none absolute inset-y-0 left-1.5 flex items-center text-caption text-fg-subtle">
          {axis}
        </label>
        <input
          id={id}
          {...numberInputProps(value, stepRules)}
          aria-label={`${axis}, ${title}, px`}
          disabled={disabled}
          value={blank ? '-' : text}
          {...(blank && { 'aria-valuenow': undefined })}
          // Not onChange: React drops it when the typed text equals the shown one ("0" over a selected "0")
          onInput={(e) => setDraft(e.currentTarget.value)}
          onFocus={(e) => {
            setDraft(null);
            setFocused(true);
            origin.current = position;
            e.currentTarget.select();
          }}
          onBlur={() => {
            if (reverting.current) reverting.current = false;
            else commit();
            setDraft(null);
            setFocused(false);
          }}
          onKeyDown={onKeyDown}
          onKeyUp={(e) => getKeyStep(e) !== null && startFieldPart()}
          // Scrolling must not change the value under the pointer; an uncommitted text is dropped
          onWheel={(e) => {
            if (document.activeElement !== e.currentTarget) return;
            reverting.current = true;
            e.currentTarget.blur();
          }}
          aria-invalid={tone === 'error'}
          className={`h-5.5 w-18 rounded-control-sm border bg-field pr-1.5 pl-5 text-caption text-fg tabular disabled:cursor-not-allowed disabled:text-fg-disabled ${
            tone === 'error'
              ? 'border-danger'
              : tone === 'warning'
                ? 'border-warning'
                : 'border-field-line hover:border-control-hover focus:border-accent'
          }`}
        />
      </span>
    </Tooltip>
  );
}
