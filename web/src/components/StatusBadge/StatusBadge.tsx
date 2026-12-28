export function StatusBadge({ phase = 'Unknown' }: { phase?: string }) {
  return <span className={'cat-status pill ' + phase}>{phase}</span>;
}
