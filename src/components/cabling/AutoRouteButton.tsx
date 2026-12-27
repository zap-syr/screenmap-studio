import { useState } from 'react';
import { createPortal } from 'react-dom';
import Button from '../ui/Button';
import Dialog from '../ui/Dialog';

interface AutoRouteButtonProps {
  screenName: string;
  /** The plan was made by hand: it is asked before it is replaced. */
  edited: boolean;
  disabled?: boolean;
  className?: string;
  onRoute: () => void;
}

/** Asked before a plan made by hand is replaced by an automatic one. */
export function RouteAgainDialog({ screenName, onCancel, onRoute }: {
  screenName: string;
  onCancel: () => void;
  onRoute: () => void;
}) {
  // The sidebar would clip it, and the bar on the stage lets the pointer through
  return createPortal(
    <Dialog
      title={`Route ${screenName} again?`}
      description="The chains drawn by hand are replaced by automatic ones. Undo brings them back."
      onCancel={onCancel}
      onEnter={onRoute}
    >
      <div className="flex justify-end gap-2">
        <Button onClick={onCancel}>Cancel</Button>
        <Button variant="primary" onClick={onRoute}>
          Route again
        </Button>
      </div>
    </Dialog>,
    document.body,
  );
}

export default function AutoRouteButton({ screenName, edited, disabled, className, onRoute }: AutoRouteButtonProps) {
  const [asking, setAsking] = useState(false);
  const route = () => {
    setAsking(false);
    onRoute();
  };
  return (
    <>
      <Button size="sm" disabled={disabled} className={className} onClick={() => (edited ? setAsking(true) : onRoute())}>
        Auto route
      </Button>
      {asking && <RouteAgainDialog screenName={screenName} onCancel={() => setAsking(false)} onRoute={route} />}
    </>
  );
}
