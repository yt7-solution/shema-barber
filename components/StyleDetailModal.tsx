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
          transition={{ duration: 0.22 }}
          onClick={onClose}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/82 p-4 sm:p-6 md:backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.3, ease: CLIPPED_REVEAL_EASE }}
            onClick={(event) => event.stopPropagation()}
            className="relative grid w-full max-w-3xl grid-cols-1 overflow-hidden rounded-[20px] bg-[#F1EEE8] text-[#17110D] md:grid-cols-2 md:shadow-[0_36px_90px_-20px_rgba(0,0,0,0.75)]"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="ዝጋ"
              className="absolute top-4 right-4 z-10 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-[#070707] text-[#F1EEE8] transition-transform duration-200 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8994A]"
            >
              <X className="h-4 w-4" strokeWidth={2.5} />
            </button>

            <div className="relative aspect-[4/3] w-full bg-[#1a1a18] md:aspect-auto md:min-h-[420px]">
              <Image
                src={styleItem.image}
                alt={styleItem.imageAlt}
                fill
                loading="lazy"
                sizes="(max-width: 768px) 100vw, 420px"
                referrerPolicy="no-referrer"
                className="object-cover object-top"
              />
            </div>

            <div className="flex flex-col justify-between p-6 sm:p-8">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold text-[#4B3E34]">
                  <span className="tabular-nums">{styleItem.order}</span>
                  <span aria-hidden="true">·</span>
                  <span>{styleItem.tag}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Clock className="h-3.5 w-3.5" strokeWidth={2.2} />
                    {styleItem.durationMinutes} ደቂቃ
                  </span>
                </div>

                <h2
                  id="style-modal-title"
                  className="mt-3 text-3xl font-black tracking-[-0.02em] text-[#17110D] sm:text-4xl"
                >
                  {styleItem.name}
                </h2>

                <p className="mt-2 text-2xl font-black text-[#8A6220] tabular-nums">
                  {styleItem.priceBirr} ብር
                </p>

                <p className="mt-4 text-[15px] font-bold leading-relaxed text-[#4B3E34]">
                  {styleItem.fullDescription}
                </p>

                <div className="mt-6 border-t border-[#17110D]/12 pt-5">
                  <p className="text-xs font-bold tracking-[0.08em] text-[#4B3E34]">
                    አገልግሎቱ የሚያካትተው
                  </p>
                  <ul className="mt-3 space-y-2.5">
                    {styleItem.includes.map((item) => (
                      <li
                        key={item}
                        className="flex items-center gap-2.5 text-sm font-bold text-[#17110D]"
                      >
                        <Check
                          className="h-4 w-4 shrink-0 text-[#8A6220]"
                          strokeWidth={2.6}
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-8">
                <button
                  type="button"
                  onClick={() => onBookStyle(styleItem)}
                  className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#C8994A] px-6 text-sm font-bold text-[#070707] transition-transform duration-200 hover:-translate-y-0.5 hover:bg-[#d6aa5f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#17110D] focus-visible:ring-offset-2"
                >
                  <span>ይህን ስታይል ይያዙ</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
