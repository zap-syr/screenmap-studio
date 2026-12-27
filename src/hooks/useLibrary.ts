import { useEffect, useState } from 'react';
import type { PanelEntry } from '../lib/cabling/panelLibrary/catalog';

// Built once, so that a field mounted again has the panels at its first drawing
let loaded: PanelEntry[] | null = null;

/** The panels of the library, loaded on demand: null until they are here or while nothing asks for them. */
export function useLibrary(wanted: boolean): PanelEntry[] | null {
  const [library, setLibrary] = useState(loaded);
  useEffect(() => {
    if (!wanted || library) return;
    let live = true;
    void Promise.all([
      import('../lib/cabling/panelLibrary'),
      import('../lib/cabling/panelLibrary/catalog'),
    ]).then(([data, catalog]) => {
      loaded ??= catalog.libraryEntries(data.PANEL_LIBRARY);
      if (live) setLibrary(loaded);
    });
    return () => {
      live = false;
    };
  }, [wanted, library]);
  return library;
}
