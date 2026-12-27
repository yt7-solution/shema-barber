'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ExternalLink, Mic, X } from 'lucide-react';
import { CLIPPED_REVEAL_EASE } from '@/components/ClippedHeadline';

const VOICE_AGENT_URL = 'https://shema-barber-shop.vercel.app/';

export default function VoiceAgentWidget() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    const previousOverflow = document.body.style.overflow;
    if (window.innerWidth < 768) {
      document.body.style.overflow = 'hidden';
    }
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <>
      {/* Floating gold voice button (bottom-right) */}
      <AnimatePresence>
        {!isOpen ? (
          <motion.div
            key="voice-fab"
            initial={{ opacity: 0, y: 18, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.9 }}
            transition={{ duration: 0.28, ease: CLIPPED_REVEAL_EASE }}
            className="fixed right-4 bottom-4 z-[60] sm:right-6 sm:bottom-6"
          >
            {/* Soft compositor-only pulse ring */}
            <span
              aria-hidden="true"
              className="shema-voice-pulse pointer-events-none absolute inset-0 rounded-full bg-[#C8994A]"
            />

            <button
              type="button"
              onClick={() => setIsOpen(true)}
              aria-label="በድምፅ ያናግሩን"
              className="relative flex cursor-pointer items-center gap-2.5 rounded-full bg-[#C8994A] px-4 py-3 text-sm font-bold text-[#070707] transition-transform duration-200 hover:-translate-y-0.5 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F1EEE8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#070707] sm:px-5 sm:py-3.5 md:shadow-[0_14px_34px_-10px_rgba(200,153,74,0.6)]"
            >
              <Mic className="h-5 w-5 shrink-0" strokeWidth={2.4} />
              <span className="whitespace-nowrap">በድምፅ ያናግሩን</span>
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Voice Agent Panel (420x640 on desktop, full-height bottom sheet on phones) */}
      <AnimatePresence>
        {isOpen ? (
          <motion.div
            key="voice-panel"
            role="dialog"
            aria-modal="true"
            aria-label="ሸማ ባርበር የድምፅ ወኪል"
            initial={{ opacity: 0, y: 28, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.97 }}
            transition={{ duration: 0.3, ease: CLIPPED_REVEAL_EASE }}
            className="fixed inset-0 z-[75] flex h-[100dvh] w-full flex-col overflow-hidden bg-[#070707] text-[#F1EEE8] md:inset-auto md:right-6 md:bottom-6 md:h-[640px] md:max-h-[calc(100dvh-3rem)] md:w-[420px] md:rounded-2xl md:border md:border-[#C8994A]/45 md:shadow-[0_28px_72px_-16px_rgba(0,0,0,0.8)]"
          >
            {/* Panel header */}
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#C8994A]/30 bg-[#0d0d0d] px-4 py-3.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#C8994A] text-[#070707]">
                  <Mic className="h-4 w-4" strokeWidth={2.4} />
                </span>
                <p className="truncate text-sm font-black text-[#F1EEE8]">
                  በድምፅ ያናግሩን
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <a
                  href={VOICE_AGENT_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-bold text-[#C8994A] underline-offset-4 transition-opacity hover:opacity-80 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8994A]"
                >
                  <span>በአዲስ ገጽ ክፈት</span>
                  <ExternalLink className="h-3.5 w-3.5" strokeWidth={2.2} />
                </a>

                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="ዝጋ"
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#C8994A]/40 text-[#F1EEE8] transition-colors hover:bg-[#C8994A] hover:text-[#070707] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8994A]"
                >
                  <X className="h-4 w-4" strokeWidth={2.4} />
                </button>
              </div>
            </div>

            {/* Iframe mounts ONLY while open; unmounting stops the voice agent */}
            <div className="relative min-h-0 flex-1 bg-[#070707]">
              <iframe
                src={VOICE_AGENT_URL}
                allow="microphone; autoplay"
                title="ሸማ ባርበር የድምፅ ወኪል"
                className="h-full w-full border-0 bg-[#070707]"
              />
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
