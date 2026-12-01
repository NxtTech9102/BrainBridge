export interface MosaicMiniEmblemProps {
  size?: 'sm' | 'md';
  tone?: 'brand' | 'onGradient';
}

const TILE_TONES: Record<
  NonNullable<MosaicMiniEmblemProps['tone']>,
  readonly [string, string, string, string]
> = {
  brand: [
    'bg-indigo-600 dark:bg-indigo-400',
    'bg-violet-600 dark:bg-violet-400',
    'bg-emerald-500 dark:bg-emerald-400',
    'bg-indigo-400/80 dark:bg-indigo-300/80',
  ],
  onGradient: [
    'bg-white/95',
    'bg-indigo-200',
    'bg-emerald-300',
    'bg-violet-200/90',
  ],
};

const TILE_DELAYS = ['0ms', '150ms', '300ms', '450ms'] as const;

export default function MosaicMiniEmblem({
  size = 'md',
  tone = 'brand',
}: MosaicMiniEmblemProps) {
  const tileClass =
    size === 'sm' ? 'h-2 w-2 rounded-[2px]' : 'h-3 w-3 rounded-[3px]';
  const gapClass = size === 'sm' ? 'gap-1' : 'gap-1.5';
  const palette = TILE_TONES[tone];

  return (
    <span className={`inline-grid grid-cols-2 ${gapClass}`} aria-hidden="true">
      {palette.map((colorClass, idx) => (
        <span
          key={TILE_DELAYS[idx]}
          className={`${tileClass} mosaic-mini-tile ${colorClass}`}
          style={{ animationDelay: TILE_DELAYS[idx] }}
        />
      ))}
    </span>
  );
}
