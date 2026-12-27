import { useScreenSelection } from '../hooks/useScreenSelection';
import { useLibrary } from '../hooks/useLibrary';
import { differsFromSize, knownPanelSize } from '../lib/cabling/panelUse';
import { getScreenCabling } from '../store/cablingReducer';
import { usePanelPresets } from '../store/panelPresetStore';
import { useCabling } from '../store/useCabling';
import { useCanvases } from '../store/useCanvases';
import { usePatterns } from '../store/usePatterns';
import { managePanelPresets } from '../store/viewStore';
import type { PatternConfig } from '../types/pattern';
import PanelField from './panelLibrary/PanelField';
import { labelClass } from './ui/styles';

/** The panel of a screen, the same one that Cabling names: a real panel sets size and resolution. */
export default function ScreenPanelField({ screen, onUsed }: { screen: PatternConfig; onUsed: () => void }) {
  const { cabling, applyPanel } = useCabling();
  const { canvases } = useCanvases();
  const { patterns } = usePatterns();
  const { selectedIds } = useScreenSelection();
  const presets = usePanelPresets();
  const panel = getScreenCabling(cabling, screen.id).panelPower;
  const library = useLibrary(panel.preset !== '');
  const size = knownPanelSize(panel, presets, library);

  return (
    <div className="flex flex-col gap-1.5">
      {/* Of the height of the label alone: the chip must not move what is below */}
      <div className="flex h-[1lh] items-center justify-between gap-2 text-caption">
        <span className={labelClass}>Panel</span>
        {size && differsFromSize(screen, size) && (
          <span className="rounded-full bg-raised px-2 text-caption text-fg-muted">Other size</span>
        )}
      </div>
      <PanelField
        label="Panel"
        screen={screen}
        panel={panel}
        presets={presets}
        cabling={cabling}
        canvases={canvases}
        checked={patterns.filter((p) => selectedIds.includes(p.id))}
        onUse={(preset, panelSize, ids) => {
          applyPanel(ids, preset, panelSize);
          onUsed();
        }}
        onManage={managePanelPresets}
      />
    </div>
  );
}
