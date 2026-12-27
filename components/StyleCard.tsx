'use client';

import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';
import type { BarbershopStyle } from '@/lib/styles-data';

interface StyleCardProps {
  styleItem: BarbershopStyle;
  variant: 'floating' | 'grid';
  onLearnMore: (style: BarbershopStyle) => void;
}

export default function StyleCard({
  styleItem,
  variant,
  onLearnMore,
}: StyleCardProps) {
  const isFloating = variant === 'floating';

  return (
    <article
      className={`group flex flex-col overflow-hidden rounded-[20px] bg-[#F1EEE8] text-[#17110D] transition-transform duration-300 ease-out hover:-translate-y-1.5 ${
        isFloating
          ? 'ring-1 ring-[#17110D]/10 md:shadow-[0_24px_60px_-14px_rgba(0,0,0,0.48)]'
          : 'md:shadow-[0_20px_48px_-18px_rgba(0,0,0,0.55)]'
      }`}
    >
      {/* Portrait thumbnail (desktop floating + all grid cards) */}
      <div
        className={`relative w-full overflow-hidden bg-[#1a1a18] ${
          isFloating ? 'hidden aspect-[4/3] md:block' : 'aspect-[4/3]'
        }`}
      >
        <Image
          src={styleItem.image}
          alt={styleItem.imageAlt}
          fill
          loading="lazy"
          sizes={
            isFloating
              ? '(max-width: 760px) 76px, 300px'
              : '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw'
          }
          referrerPolicy="no-referrer"
          className="object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.04]"
        />
      </div>

      <div className={isFloating ? 'p-3.5 md:p-4 lg:p-5' : 'flex flex-1 flex-col p-6'}>
        {/* Compact horizontal card on phones (< 760px) so it sits cleanly below the frame */}
        {isFloating ? (
          <div className="flex items-center gap-3 md:hidden">
            <div className="relative h-[68px] w-[68px] shrink-0 overflow-hidden rounded-[12px] bg-[#1a1a18]">
              <Image
                src={styleItem.image}
                alt={styleItem.imageAlt}
                fill
                loading="lazy"
                sizes="68px"
                referrerPolicy="no-referrer"
                className="object-cover object-top"
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#4B3E34]">
                <span className="tabular-nums">{styleItem.order}</span>
                <span aria-hidden="true">·</span>
                <span>{styleItem.tag}</span>
              </div>
              <h3 className="mt-0.5 truncate text-base font-black text-[#17110D]">
                {styleItem.name}
              </h3>
              <p className="mt-0.5 text-sm font-black text-[#8A6220] tabular-nums">
                {styleItem.priceBirr} ብር
              </p>
            </div>
            <button
              type="button"
              onClick={() => onLearnMore(styleItem)}
              aria-label={`${styleItem.name} — ተጨማሪ ይወቁ`}
              className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#C8994A] text-[#070707] transition-transform duration-200 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#17110D]"
            >
              <ArrowUpRight className="h-4 w-4" strokeWidth={2.5} />
            </button>
          </div>
        ) : null}

        {/* Desktop floating & grid card body */}
        <div className={isFloating ? 'hidden md:block' : 'flex-1'}>
          <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#4B3E34]">
            <div className="flex items-center gap-2">
              <span className="tabular-nums">{styleItem.order}</span>
              <span aria-hidden="true">·</span>
              <span>{styleItem.tag}</span>
            </div>
            <span
              className={`font-black text-[#8A6220] tabular-nums ${
                isFloating ? 'text-base' : 'text-xl'
              }`}
            >
              {styleItem.priceBirr} ብር
            </span>
          </div>

          <h3
            className={`mt-2.5 font-black tracking-[-0.015em] text-[#17110D] ${
              isFloating ? 'text-lg lg:text-xl' : 'text-[26px] leading-tight'
            }`}
          >
            {styleItem.name}
          </h3>

          <p
            className={`mt-2 font-bold leading-relaxed text-[#4B3E34] ${
              isFloating ? 'line-clamp-2 text-xs lg:text-[13px]' : 'text-[15px]'
            }`}
          >
            {styleItem.shortDescription}
          </p>
        </div>

        {/* Action row with brass gold arrow button */}
        <div
          className={`flex items-center justify-between gap-3 ${
            isFloating
              ? 'hidden border-t border-[#17110D]/10 pt-3.5 md:mt-4 md:flex'
              : 'mt-6 border-t border-[#17110D]/10 pt-4'
          }`}
        >
          <button
            type="button"
            onClick={() => onLearnMore(styleItem)}
            className="cursor-pointer whitespace-nowrap text-sm font-bold text-[#17110D] underline-offset-4 transition-colors hover:text-[#8A6220] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#17110D]/50 focus-visible:ring-offset-2"
          >
            ተጨማሪ ይወቁ
          </button>

          <button
            type="button"
            onClick={() => onLearnMore(styleItem)}
            aria-label={`${styleItem.name} — ተጨማሪ ይወቁ`}
            className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#C8994A] text-[#070707] transition-transform duration-300 ease-out group-hover:rotate-12 hover:bg-[#d6aa5f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#17110D] focus-visible:ring-offset-2"
          >
            <ArrowUpRight className="h-4 w-4" strokeWidth={2.5} />
          </button>
        </div>
      </div>
    </article>
  );
}
