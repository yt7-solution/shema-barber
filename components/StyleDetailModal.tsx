'use client';

import { useEffect } from 'react';
import Image from 'next/image';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Check, Clock, X } from 'lucide-react';
import type { BarbershopStyle } from '@/lib/styles-data';
import { CLIPPED_REVEAL_EASE } from '@/components/ClippedHeadline';

interface StyleDetailModalProps {
  styleItem: BarbershopStyle | null;
  onClose: () => void;
  onBookStyle: (style: BarbershopStyle) => void;
}

export default function StyleDetailModal({
  styleItem,
  onClose,
  onBookStyle,
}: StyleDetailModalProps) {
  useEffect(() => {
    if (!styleItem) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [styleItem, onClose]);

  return (
    <AnimatePresence>
      {styleItem ? (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="style-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={onClose}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#0a0a0a]/65 p-4 backdrop-blur-sm sm:p-6"
        >
          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.98 }}
            transition={{ duration: 0.35, ease: CLIPPED_REVEAL_EASE }}
            onClick={(event) => event.stopPropagation()}
            className="relative grid w-full max-w-3xl grid-cols-1 overflow-hidden rounded-[20px] bg-white text-[#111110] shadow-[0_36px_90px_-20px_rgba(0,0,0,0.45)] md:grid-cols-2"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="ዝጋ"
              className="absolute top-4 right-4 z-10 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/95 text-[#111110] shadow-[0_8px_24px_-6px_rgba(0,0,0,0.22)] transition-transform duration-200 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111110]"
            >
              <X className="h-4 w-4" strokeWidth={2} />
            </button>

            <div className="relative aspect-[4/3] w-full bg-[#1a1a18] md:aspect-auto md:min-h-[420px]">
              <Image
                src={styleItem.image}
                alt={styleItem.imageAlt}
                fill
                sizes="(max-width: 768px) 100vw, 420px"
                referrerPolicy="no-referrer"
                className="object-cover object-top"
              />
            </div>

            <div className="flex flex-col justify-between p-6 sm:p-8">
              <div>
                <div className="flex items-center gap-2 text-xs text-[#111110]/55">
                  <span className="tabular-nums">{styleItem.order}</span>
                  <span aria-hidden="true">·</span>
                  <span>{styleItem.tag}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Clock className="h-3.5 w-3.5" strokeWidth={1.75} />
                    {styleItem.durationMinutes} ደቂቃ
                  </span>
                </div>

                <h2
                  id="style-modal-title"
                  className="mt-3 text-2xl font-black tracking-[-0.015em] text-[#111110] sm:text-3xl"
                >
                  {styleItem.name}
                </h2>

                <p className="mt-1.5 text-lg font-bold text-[#111110] tabular-nums">
                  {styleItem.priceBirr} ብር
                </p>

                <p className="mt-4 text-[15px] leading-relaxed text-[#111110]/75">
                  {styleItem.fullDescription}
                </p>

                <div className="mt-6 border-t border-[#111110]/10 pt-5">
                  <p className="text-xs font-semibold tracking-[0.08em] text-[#111110]/55">
                    አገልግሎቱ የሚያካትተው
                  </p>
                  <ul className="mt-3 space-y-2.5">
                    {styleItem.includes.map((item) => (
                      <li
                        key={item}
                        className="flex items-center gap-2.5 text-sm text-[#111110]/85"
                      >
                        <Check
                          className="h-4 w-4 shrink-0 text-[#111110]"
                          strokeWidth={2.2}
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-8 flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => onBookStyle(styleItem)}
                  className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#111110] px-6 text-sm font-semibold text-white transition-all duration-200 hover:bg-[#2a2a28] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111110] focus-visible:ring-offset-2"
                >
                  <span>ይህን ስታይል ይያዙ</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={2} />
                </button>
                <p className="text-center text-xs text-[#111110]/55">
                  የሙከራ ዋጋና አገልግሎት (ናሙና)
                </p>
              </div>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
