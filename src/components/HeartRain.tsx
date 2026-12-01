import { useEffect, useMemo, type CSSProperties } from 'react'

const COLORS = ['#f2a7bf', '#f6c9d8', '#fbd3e0', '#e8b7d4', '#f9c5b8']
const COUNT = 36
const LONGEST_MS = 5200

type Props = { onDone: () => void }

/**
 * A short shower of small pastel hearts falling from the top of the screen. Purely
 * decorative: it never blocks taps and removes itself when the last heart has fallen.
 * Skipped for people who turned on "Reduce Motion".
 */
export default function HeartRain({ onDone }: Props) {
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

  const hearts = useMemo(
    () =>
      Array.from({ length: COUNT }, (_, i) => ({
        id: i,
        left: Math.random() * 100, // vw
        size: 10 + Math.random() * 16, // px
        delay: Math.random() * 1.6, // s
        duration: 2.6 + Math.random() * 1.8, // s
        sway: (Math.random() - 0.5) * 80, // px drift sideways
        spin: (Math.random() - 0.5) * 60, // deg
        color: COLORS[i % COLORS.length],
      })),
    [],
  )

  useEffect(() => {
    const timer = setTimeout(onDone, reduced ? 0 : LONGEST_MS)
    return () => clearTimeout(timer)
  }, [onDone, reduced])

  if (reduced) return null

  return (
    <div className="heart-rain" aria-hidden="true">
      {hearts.map((h) => (
        <svg
          key={h.id}
          className="heart-drop"
          viewBox="0 0 32 29"
          width={h.size}
          height={h.size}
          style={
            {
              left: `${h.left}vw`,
              animationDelay: `${h.delay}s`,
              animationDuration: `${h.duration}s`,
              '--sway': `${h.sway}px`,
              '--spin': `${h.spin}deg`,
            } as CSSProperties
          }
        >
          <path
            fill={h.color}
            d="M16 29S2 20.3 2 10.2C2 5.6 5.4 2 9.6 2c2.6 0 4.8 1.3 6.4 3.4C17.6 3.3 19.8 2 22.4 2 26.6 2 30 5.6 30 10.2 30 20.3 16 29 16 29z"
          />
        </svg>
      ))}
    </div>
  )
}
