'use client';

import { motion } from 'motion/react';
import { CLIPPED_REVEAL_EASE } from '@/components/ClippedHeadline';

interface ToolIconItem {
  id: string;
  label: string;
  svg: React.ReactNode;
}

const TOOLS: readonly ToolIconItem[] = [
  {
    id: 'scissors',
    label: 'መቀስ',
    svg: (
      <svg
        viewBox="0 0 48 48"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="h-9 w-9 sm:h-11 sm:w-11"
      >
        <circle cx="14" cy="34" r="5" />
        <circle cx="34" cy="34" r="5" />
        <path d="M17.5 30.5L31 10" />
        <path d="M30.5 30.5L17 10" />
        <circle cx="24" cy="21" r="1.5" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    id: 'comb',
    label: 'ማበጠሪያ',
    svg: (
      <svg
        viewBox="0 0 48 48"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="h-9 w-9 sm:h-11 sm:w-11"
      >
        <path d="M8 20h32a2 2 0 0 1 2 2v4H6v-4a2 2 0 0 1 2-2Z" />
        <path d="M9 26v7" />
        <path d="M13 26v7" />
        <path d="M17 26v7" />
        <path d="M21 26v7" />
        <path d="M25 26v7" />
        <path d="M29 26v7" />
        <path d="M33 26v7" />
        <path d="M37 26v7" />
        <path d="M6 22.5h36" />
      </svg>
    ),
  },
  {
    id: 'razor',
    label: 'ምላጭ',
    svg: (
      <svg
        viewBox="0 0 48 48"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="h-9 w-9 sm:h-11 sm:w-11"
      >
        <path d="M9 22l19-11 4 4-18 11-5-4Z" />
        <path d="M12 24.5L36 33a3.5 3.5 0 0 1-2.2 6.6L11.5 29" />
        <circle cx="11.5" cy="24.5" r="1.4" fill="currentColor" stroke="none" />
        <path d="M17 17.5l10.5-6" />
      </svg>
    ),
  },
  {
    id: 'clipper',
    label: 'ማሽን',
    svg: (
      <svg
        viewBox="0 0 48 48"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="h-9 w-9 sm:h-11 sm:w-11"
      >
        <path d="M17 16h14l-1.8 20a5 5 0 0 1-5 4.5h-.4a5 5 0 0 1-5-4.5L17 16Z" />
        <path d="M16 12h16v4H16z" />
        <path d="M18 8v4M22 8v4M26 8v4M30 8v4" />
        <path d="M24 23v8" />
        <circle cx="24" cy="25" r="1.5" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    id: 'pole',
    label: 'ምልክት',
    svg: (
      <svg
        viewBox="0 0 48 48"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="h-9 w-9 sm:h-11 sm:w-11"
      >
        <circle cx="24" cy="8.5" r="3" />
        <path d="M17 14h14M17 36h14" />
        <rect x="19" y="14" width="10" height="22" rx="1" />
        <path d="M19 20l10-5M19 27l10-5M19 34l10-5" />
        <path d="M20 39h8" />
        <path d="M18 11.5h12" />
      </svg>
    ),
  },
] as const;

export default function BarberToolsStrip() {
  return (
    <div
      aria-label="የባርበር መሣሪያዎች"
      className="mx-auto flex w-full max-w-[1280px] flex-col items-center pt-10 pb-8 sm:pt-14 sm:pb-10"
    >
      <div className="flex w-full items-center justify-center gap-4 sm:gap-8">
        <span
          aria-hidden="true"
          className="hidden h-px flex-1 bg-gradient-to-r from-transparent to-[#C8994A]/55 md:block"
        />

        <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-10 lg:gap-12">
          {TOOLS.map((tool, index) => (
            <motion.div
              key={tool.id}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{
                duration: 0.55,
                delay: index * 0.08,
                ease: CLIPPED_REVEAL_EASE,
              }}
              className="flex flex-col items-center gap-2 text-[#C8994A]"
            >
              {tool.svg}
              <span className="text-[11px] font-bold tracking-[0.14em] text-[#C8994A]/80">
                {tool.label}
              </span>
            </motion.div>
          ))}
        </div>

        <span
          aria-hidden="true"
          className="hidden h-px flex-1 bg-gradient-to-l from-transparent to-[#C8994A]/55 md:block"
        />
      </div>
    </div>
  );
}
