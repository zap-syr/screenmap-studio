/**
 * What the bar of the selected screens holds: their position (top-left, measured from the top-left of the canvas,
 * as in the `TL:x,y` label). With several screens it is that of the whole selection, and typing moves the group.
 * The target is solved against the screens that are not selected, because the canvas bounds move with the
 * selection. Removing is done in the Project screens library.
 */
import { getMoveForPosition, getPositionOffset } from '../../lib/canvasCalc';
import type { Rect } from '../../types/canvas';
import { ObjectBarField, ObjectBarGroup, type FieldStatus } from '../ui/ObjectBar';

export const POSITION_TITLE = 'Position from the top-left of the canvas';
export const FIXED_POSITION_TITLE = 'The position is always 0, 0 here';

interface ScreenBarProps {
  /** Box of the selection, canvas px. */
  selection: Rect;
  /** The screens that are not selected; without any, the position cannot change. */
  others: readonly Rect[];
  onMove: (dx: number, dy: number) => void;
  /** A negative position was typed. */
  onClamped: () => void;
  onStatus: (status: FieldStatus | null) => void;
}

export default function ScreenBar({ selection, others, onMove, onClamped, onStatus }: ScreenBarProps) {
  const editable = others.length > 0;
  const offset = getPositionOffset(selection, others);

  return (
    <ObjectBarGroup>
      {(['X', 'Y'] as const).map((axis) => {
        const x = axis === 'X';
        return (
          <ObjectBarField
            key={axis}
            axis={axis}
            title={editable ? POSITION_TITLE : FIXED_POSITION_TITLE}
            minNote={`, from the ${x ? 'left' : 'top'} of the canvas`}
            value={x ? offset.x : offset.y}
            position={x ? selection.x : selection.y}
            disabled={!editable}
            // A typed position moves its own axis only
            onCommit={(next) => {
              const move = getMoveForPosition(selection, others, x ? next : offset.x, x ? offset.y : next);
              onMove(x ? move.dx : 0, x ? 0 : move.dy);
            }}
            onNudge={(d) => onMove(x ? d : 0, x ? 0 : d)}
            onClamped={onClamped}
            onStatus={onStatus}
          />
        );
      })}
    </ObjectBarGroup>
  );
}
