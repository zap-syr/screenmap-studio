// All panels of the library. Imported on demand only: the data must stay out of the initial bundle.
import absen from './absen';
import adj from './adj';
import aoto from './aoto';
import barco from './barco';
import chauvet from './chauvet';
import dicolor from './dicolor';
import elation from './elation';
import esdlumen from './esdlumen';
import gloshine from './gloshine';
import infiled from './infiled';
import leyard from './leyard';
import lg from './lg';
import martin from './martin';
import { parsePanels, type LibraryPanel } from './parse';
import pixelflex from './pixelflex';
import roe from './roe';
import unilumin from './unilumin';
import vuepix from './vuepix';

export const PANEL_LIBRARY: readonly LibraryPanel[] = parsePanels(
  [
    absen, adj, aoto, barco, chauvet, dicolor, elation, esdlumen, gloshine, infiled, leyard, lg, martin, pixelflex,
    roe, unilumin, vuepix,
  ].join(''),
);
