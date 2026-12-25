'use client';

import { motion } from 'motion/react';

export const CLIPPED_REVEAL_EASE = [0.77, 0, 0.18, 1] as const;

interface ClippedHeadlineProps {
  id?: string;
  label?: string;
  title: string;
  as?: 'h1' | 'h2' | 'h3';
  tone?: 'dark' | 'light';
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
  tone = 'dark',
  align = 'left',
  size = 'section',
  triggerInView = true,
  className = '',
}: ClippedHeadlineProps) {
  const isLightText = tone === 'light';
  const alignClass =
    align === 'center'
      ? 'items-center text-center'
      : 'items-start text-left';

  const headingSize =
    size === 'hero'
      ? 'text-[clamp(2.4rem,6.5vw,5.4rem)] leading-[1.12] tracking-[-0.025em]'
      : 'text-[clamp(2rem,4.5vw,3.75rem)] leading-[1.14] tracking-[-0.02em]';

  const HeadingTag = motion[as];

  return (
    <div className={`flex flex-col ${alignClass} ${className}`}>
      {label ? (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          {...(triggerInView
            ? {
                whileInView: { opacity: 1, y: 0 },
                viewport: { once: true, amount: 0.4 },
              }
            : { animate: { opacity: 1, y: 0 } })}
          transition={{ duration: 0.65, ease: CLIPPED_REVEAL_EASE }}
          className={`mb-3 flex items-center gap-3 text-xs font-semibold tracking-[0.18em] transition-colors duration-500 sm:text-[13px] ${
            isLightText ? 'text-[#f7f5f0]/80' : 'text-[#111110]/65'
          }`}
        >
          <span
            aria-hidden="true"
            className={`h-px w-8 shrink-0 transition-colors duration-500 sm:w-10 ${
              isLightText ? 'bg-[#f7f5f0]/60' : 'bg-[#111110]/45'
            }`}
          />
          <span className="whitespace-nowrap">{label}</span>
          {align === 'center' ? (
            <span
              aria-hidden="true"
              className={`h-px w-8 shrink-0 transition-colors duration-500 sm:w-10 ${
                isLightText ? 'bg-[#f7f5f0]/60' : 'bg-[#111110]/45'
              }`}
            />
          ) : null}
        </motion.div>
      ) : null}

      <div className="overflow-hidden py-1">
        <HeadingTag
          id={id}
          initial={{ y: '110%' }}
          {...(triggerInView
            ? {
                whileInView: { y: '0%' },
                viewport: { once: true, amount: 0.35 },
              }
            : { animate: { y: '0%' } })}
          transition={{ duration: 0.8, ease: CLIPPED_REVEAL_EASE }}
          className={`font-black [text-wrap:balance] transition-colors duration-500 ${headingSize} ${
            isLightText ? 'text-[#f7f5f0]' : 'text-[#111110]'
          }`}
        >
          {title}
        </HeadingTag>
      </div>
    </div>
  );
}
