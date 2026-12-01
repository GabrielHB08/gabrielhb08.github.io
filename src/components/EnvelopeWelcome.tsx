import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'

type Props = {
  title: string
  body: string | null
  onDone: () => void
}

/**
 * One-time welcome: a pastel envelope on the gradient. Tap it, the flap opens, a card
 * slides out with the greeting, and "Come in" fades into the site.
 */
export default function EnvelopeWelcome({ title, body, onDone }: Props) {
  const [stage, setStage] = useState<'closed' | 'open' | 'leaving'>('closed')

  return (
    <AnimatePresence onExitComplete={onDone}>
      {stage !== 'leaving' && (
        <motion.div
          className="welcome gradient-bg"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.8 } }}
        >
          <motion.p
            className="welcome-hint"
            animate={{ opacity: stage === 'closed' ? 1 : 0 }}
            transition={{ duration: 0.4 }}
          >
            Tap to open
          </motion.p>

          <motion.button
            type="button"
            className="envelope"
            aria-label="Open the envelope"
            onClick={() => stage === 'closed' && setStage('open')}
            initial={{ y: 30, opacity: 0, scale: 0.96 }}
            animate={{ y: stage === 'open' ? 90 : 0, opacity: 1, scale: 1 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            whileTap={stage === 'closed' ? { scale: 0.97 } : undefined}
          >
            {/* The card sits inside the envelope and slides up when it opens. */}
            <motion.div
              className="envelope-card"
              initial={false}
              animate={stage === 'open' ? { y: -210, zIndex: 3 } : { y: 0, zIndex: 1 }}
              transition={{ delay: stage === 'open' ? 0.55 : 0, duration: 1, ease: [0.22, 1, 0.36, 1] }}
            >
              <h1 className="envelope-title">{title}</h1>
              {body && <p className="envelope-body">{body}</p>}
              {stage === 'open' && (
                <motion.span
                  className="button envelope-enter"
                  role="button"
                  tabIndex={0}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 1.6, duration: 0.6 }}
                  onClick={(e) => {
                    e.stopPropagation()
                    setStage('leaving')
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') setStage('leaving')
                  }}
                >
                  Come in
                </motion.span>
              )}
            </motion.div>
            <span className="envelope-back" />
            <span className="envelope-front" />
            <motion.span
              className="envelope-flap"
              initial={false}
              animate={{ rotateX: stage === 'open' ? 180 : 0, zIndex: stage === 'open' ? 0 : 4 }}
              transition={{ duration: 0.6, ease: 'easeInOut' }}
            />
            <motion.span
              className="envelope-seal"
              animate={{ opacity: stage === 'open' ? 0 : 1, scale: stage === 'open' ? 0.6 : 1 }}
              transition={{ duration: 0.3 }}
            />
          </motion.button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
