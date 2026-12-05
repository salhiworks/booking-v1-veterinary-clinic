import { useId } from 'react'

/**
 * The clinic's mark: a square split by one diagonal — marigold over ink, with a small pin.
 * Abstract on purpose (no paw prints or clip-art). Decorative.
 */
export function BrandMark({ className = 'h-9 w-9', onDark = false }: { className?: string; onDark?: boolean }) {
  const clip = `bm${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" focusable="false">
      <defs>
        <clipPath id={clip}>
          <rect width="64" height="64" rx="12" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        <rect width="64" height="64" fill={onDark ? '#F6F1E7' : '#1F2622'} />
        <path d="M0 0H64L0 64Z" fill="#E3A21A" />
      </g>
      <circle cx="44" cy="44" r="5.5" fill={onDark ? '#1F2622' : '#F6F1E7'} />
    </svg>
  )
}
