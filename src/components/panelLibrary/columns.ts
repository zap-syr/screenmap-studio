/** Which columns the list has: the view of one manufacturer, all of them, or all on less room. */
export type Columns = 'brand' | 'all' | 'compact';

export const GRID_CLASS: Record<Columns, string> = {
  // The size column holds "609.92 x 343.08"
  brand: 'grid grid-cols-[minmax(0,1fr)_3.25rem_7rem_3rem_3rem] items-center gap-x-2 px-2',
  all: 'grid grid-cols-[6.25rem_minmax(0,1fr)_3.25rem_7rem_2.5rem_3rem_3rem_2.75rem] items-center gap-x-2 px-2',
  compact: 'grid grid-cols-[6.25rem_minmax(0,1fr)_3.25rem_7rem_3rem_3rem] items-center gap-x-2 px-2',
};
