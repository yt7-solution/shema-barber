'use client';

import { motion } from 'motion/react';

export const CLIPPED_REVEAL_EASE = [0.77, 0, 0.18, 1] as const;

interface ClippedHeadlineProps {
  id?: string;
  label?: string;
  title: string;
  as?: 'h1' | 'h2' | 'h3';
  tone?: 'dark-surface' | 'light-surface';
  align?: 'center' | 'left';
  size?: 'hero' | 'section';
  triggerInView?: boolean;
  className?: string;
}

export default function ClippedHeadline({
  id,
  label,
  title,
  as = 'h2',
  tone = 'dark-surface',
  align = 'left',
  size = 'section',
  triggerInView = true,
  className = '',
}: ClippedHeadlineProps) {
  const isOnDark = tone === 'dark-surface';
  const alignClass =
    align === 'center'
      ? 'items-center text-center'
      : 'items-start text-left';

  const headingSize =
    size === 'hero'
      ? 'text-[clamp(2.5rem,6.8vw,5.5rem)] leading-[1.12] tracking-[-0.025em]'
      : 'text-[clamp(2.2rem,4.8vw,4.25rem)] leading-[1.14] tracking-[-0.022em]';

  const HeadingTag = motion[as];

  return (
    <div className={`flex flex-col ${alignClass} ${className}`}>
      {label ? (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          {...(triggerInView
            ? {
                whileInView: { opacity: 1, y: 0 },
                viewport: { once: true, amount: 'some' },
              }
            : { animate: { opacity: 1, y: 0 } })}
          transition={{ duration: 0.55, ease: CLIPPED_REVEAL_EASE }}
          className={`mb-2.5 flex items-center gap-3 text-xs font-bold tracking-[0.18em] sm:text-sm ${
            isOnDark ? 'text-[#C8994A]' : 'text-[#8A6220]'
          }`}
        >
          <span
            aria-hidden="true"
            className={`h-px w-8 shrink-0 sm:w-10 ${
              isOnDark ? 'bg-[#C8994A]/80' : 'bg-[#8A6220]/70'
            }`}
          />
          <span className="whitespace-nowrap">{label}</span>
          {align === 'center' ? (
            <span
              aria-hidden="true"
              className={`h-px w-8 shrink-0 sm:w-10 ${
                isOnDark ? 'bg-[#C8994A]/80' : 'bg-[#8A6220]/70'
              }`}
            />
          ) : null}
        </motion.div>
      ) : null}

      <div className="overflow-hidden py-1">
        <HeadingTag
          id={id}
          initial={{ opacity: 0, y: '65%' }}
          {...(triggerInView
            ? {
                whileInView: { opacity: 1, y: '0%' },
                viewport: { once: true, amount: 'some' },
              }
            : { animate: { opacity: 1, y: '0%' } })}
          transition={{ duration: 0.72, ease: CLIPPED_REVEAL_EASE }}
          className={`font-black [text-wrap:balance] ${headingSize} ${
            isOnDark ? 'text-[#F1EEE8]' : 'text-[#17110D]'
          }`}
        >
          {title}
        </HeadingTag>
      </div>
    </div>
  );
}
