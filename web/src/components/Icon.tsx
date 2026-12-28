const paths = {
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
  plus: 'M12 5v14M5 12h14',
  refresh: 'M20 5v6h-6M4 19v-6h6M20 11a8 8 0 0 0-14-4M4 13a8 8 0 0 0 14 4',
  branch: 'M6 3v12M6 21a3 3 0 1 1 0-6 3 3 0 1 1 0 6M18 9a3 3 0 1 1 0-6 3 3 0 1 1 0 6M18 9q0 8-9 9',
  box: 'M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5M12 12v10M8 5l9 5',
  layers: 'M12 3 2 8l10 5 10-5zM2 12l10 5 10-5M2 16l10 5 10-5',
  settings:
    'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
  moon: 'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11',
  sun: 'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
  table: 'M3 4h18v16H3zM3 9h18M3 14h18M10 9v11',
  timeline: 'M4 3v18M8 6h12M8 12h6M8 18h9',
  copy: 'M9 9h12v12H9zM5 15H3V3h12v2',
  check: 'M4 12l5 5 11-11',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  error: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v6m0 3v.1',
  close: 'M6 6l12 12M6 18 18 6',
};
export type SymbolName = keyof typeof paths;
export function Icon({ name, size = 16 }: { name: SymbolName; size?: number }) {
  return (
    <svg
      className="glyph"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
