'use client';

import dynamic from 'next/dynamic';
import { useCallback, useState } from 'react';
import { MotionConfig } from 'motion/react';
import {
  BARBERSHOP_STYLES,
  type BarbershopStyle,
  type BarbershopStyleId,
} from '@/lib/styles-data';
import BarbershopScrollStage from '@/components/BarbershopScrollStage';
import BarberToolsStrip from '@/components/BarberToolsStrip';
import ClippedHeadline from '@/components/ClippedHeadline';
import StyleCard from '@/components/StyleCard';

// Lazy-load everything below the fold & overlay widgets
const BookingSection = dynamic(() => import('@/components/BookingSection'), {
  ssr: true,
});
const HoursContactFooter = dynamic(
  () => import('@/components/HoursContactFooter'),
  { ssr: true }
);
const StyleDetailModal = dynamic(
  () => import('@/components/StyleDetailModal'),
  { ssr: false }
);
const VoiceAgentWidget = dynamic(
  () => import('@/components/VoiceAgentWidget'),
  { ssr: false }
);

export default function BarbershopExperience() {
  const [modalStyle, setModalStyle] = useState<BarbershopStyle | null>(null);
  const [selectedStyleId, setSelectedStyleId] =
    useState<BarbershopStyleId>('low-fade');

  const handleLearnMore = useCallback((style: BarbershopStyle) => {
    setModalStyle(style);
  }, []);

  const handleBookFromModal = useCallback((style: BarbershopStyle) => {
    setSelectedStyleId(style.id);
    setModalStyle(null);

    window.setTimeout(() => {
      const bookingEl = document.getElementById('booking');
      if (bookingEl) {
        bookingEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 120);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <main className="min-h-screen bg-[#070707] text-[#F1EEE8]">
        <BarbershopScrollStage onLearnMoreStyle={handleLearnMore}>
          {/* Styles section filling the solid black #070707 sheet cleanly from the top */}
          <section
            id="styles"
            aria-labelledby="styles-heading"
            className="scroll-mt-20 bg-[#070707] px-5 pt-6 pb-16 text-[#F1EEE8] [content-visibility:auto] [contain-intrinsic-size:auto_1100px] sm:px-10 sm:pt-10 sm:pb-20 lg:px-14"
          >
            <div className="mx-auto max-w-[1280px]">
              {/* Elegant thin gold line barber tool icons filling top area */}
              <BarberToolsStrip />

              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
                <ClippedHeadline
                  id="styles-heading"
                  label="አገልግሎቶች"
                  title="ስታይሎቻችን"
                  as="h2"
                  tone="dark-surface"
                  size="section"
                />
                <p className="max-w-md text-base font-bold leading-relaxed text-[#D7CEC3]">
                  ለኢትዮጵያዊ የተፈጥሮ ፀጉርና ጢም የተዘጋጁ ስድስት ተመራጭ አቆራረጦች።
                </p>
              </div>

              <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
                {BARBERSHOP_STYLES.map((styleItem) => (
                  <StyleCard
                    key={styleItem.id}
                    styleItem={styleItem}
                    variant="grid"
                    onLearnMore={handleLearnMore}
                  />
                ))}
              </div>
            </div>
          </section>

          {/* Appointment Booking with Ethiopian Calendar */}
          <BookingSection
            selectedStyleId={selectedStyleId}
            onSelectStyleId={setSelectedStyleId}
          />

          {/* Opening Hours, Contact & Luxury Footer */}
          <HoursContactFooter />
        </BarbershopScrollStage>

        {/* Style Detail Modal */}
        <StyleDetailModal
          styleItem={modalStyle}
          onClose={() => setModalStyle(null)}
          onBookStyle={handleBookFromModal}
        />

        {/* Floating Gold Voice Agent Button & Lazy Iframe Panel */}
        <VoiceAgentWidget />
      </main>
    </MotionConfig>
  );
}
