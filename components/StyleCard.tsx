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
      className={`group flex flex-col overflow-hidden rounded-[20px] bg-white text-[#111110] transition-all duration-300 ease-out hover:-translate-y-1.5 ${
        isFloating
          ? 'shadow-[0_28px_72px_-16px_rgba(0,0,0,0.34)]'
          : 'shadow-[0_22px_54px_-18px_rgba(17,17,16,0.16)] hover:shadow-[0_32px_68px_-18px_rgba(17,17,16,0.24)]'
      }`}
    >
      {/* Clean portrait thumbnail */}
      <div
        className={`relative w-full overflow-hidden bg-[#1a1a18] ${
          isFloating
            ? 'hidden aspect-[4/3] sm:block'
            : 'aspect-[4/3]'
        }`}
      >
        <Image
          src={styleItem.image}
          alt={styleItem.imageAlt}
          fill
          sizes={
            isFloating
              ? '(max-width: 768px) 100px, 340px'
              : '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw'
          }
          referrerPolicy="no-referrer"
          className="object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.04]"
        />
      </div>

      {/* Content row (compact horizontal on mobile floating card) */}
      <div className={isFloating ? 'p-4 sm:p-5' : 'flex flex-1 flex-col p-6'}>
        {isFloating ? (
          <div className="flex items-start gap-3.5 sm:hidden">
            <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-[14px] bg-[#1a1a18]">
              <Image
                src={styleItem.image}
                alt={styleItem.imageAlt}
                fill
                sizes="80px"
                referrerPolicy="no-referrer"
                className="object-cover object-top"
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-xs text-[#111110]/55">
                <span className="tabular-nums">{styleItem.order}</span>
                <span aria-hidden="true">·</span>
                <span>{styleItem.tag}</span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#111110] tabular-nums">
                  {styleItem.priceBirr} ብር
                </span>
              </div>
              <h3 className="mt-1 truncate text-base font-bold text-[#111110]">
                {styleItem.name}
              </h3>
              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#111110]/70">
                {styleItem.shortDescription}
              </p>
            </div>
          </div>
        ) : null}

        <div className={isFloating ? 'hidden sm:block' : 'flex-1'}>
          <div className="flex items-center justify-between gap-2 text-xs text-[#111110]/55">
            <div className="flex items-center gap-2">
              <span className="font-medium tabular-nums">{styleItem.order}</span>
              <span aria-hidden="true">·</span>
              <span>{styleItem.tag}</span>
            </div>
            <span className="text-sm font-bold text-[#111110] tabular-nums">
              {styleItem.priceBirr} ብር
            </span>
          </div>

          <h3
            className={`mt-2.5 font-bold tracking-[-0.01em] text-[#111110] ${
              isFloating ? 'text-xl' : 'text-[22px]'
            }`}
          >
            {styleItem.name}
          </h3>

          <p
            className={`mt-2 leading-relaxed text-[#111110]/70 ${
              isFloating ? 'text-[13px]' : 'text-[15px]'
            }`}
          >
            {styleItem.shortDescription}
          </p>
        </div>

        {/* Action row with "ተጨማሪ ይወቁ" and round black arrow button */}
        <div
          className={`flex items-center justify-between gap-3 ${
            isFloating
              ? 'mt-3.5 border-t border-[#111110]/8 pt-3 sm:mt-5 sm:pt-4'
              : 'mt-6 border-t border-[#111110]/8 pt-4'
          }`}
        >
          <button
            type="button"
            onClick={() => onLearnMore(styleItem)}
            className="cursor-pointer whitespace-nowrap text-sm font-semibold text-[#111110] underline-offset-4 transition-colors hover:text-[#111110]/70 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111110]/40 focus-visible:ring-offset-2"
          >
            ተጨማሪ ይወቁ
          </button>

          <button
            type="button"
            onClick={() => onLearnMore(styleItem)}
            aria-label={`${styleItem.name} — ተጨማሪ ይወቁ`}
            className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#111110] text-white transition-transform duration-300 ease-out group-hover:rotate-12 hover:bg-[#2a2a28] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111110] focus-visible:ring-offset-2"
          >
            <ArrowUpRight className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>
      </div>
    </article>
  );
}
