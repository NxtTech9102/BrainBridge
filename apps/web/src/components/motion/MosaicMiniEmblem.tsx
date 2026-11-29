export interface MosaicMiniEmblemProps {
  size?: 'sm' | 'md';
}

export default function MosaicMiniEmblem({
  size = 'md',
}: MosaicMiniEmblemProps) {
  const tileClass =
    size === 'sm' ? 'h-2 w-2 rounded-[2px]' : 'h-3 w-3 rounded-[3px]';
  const gapClass = size === 'sm' ? 'gap-1' : 'gap-1.5';

  return (
    <span className={`inline-grid grid-cols-2 ${gapClass}`} aria-hidden="true">
      <span
        className={`${tileClass} mosaic-mini-tile bg-indigo-600 dark:bg-indigo-400`}
        style={{ animationDelay: '0ms' }}
      />
      <span
        className={`${tileClass} mosaic-mini-tile bg-violet-600 dark:bg-violet-400`}
        style={{ animationDelay: '150ms' }}
      />
      <span
        className={`${tileClass} mosaic-mini-tile bg-emerald-500 dark:bg-emerald-400`}
        style={{ animationDelay: '300ms' }}
      />
      <span
        className={`${tileClass} mosaic-mini-tile bg-indigo-400/80 dark:bg-indigo-300/80`}
        style={{ animationDelay: '450ms' }}
      />
    </span>
  );
}
