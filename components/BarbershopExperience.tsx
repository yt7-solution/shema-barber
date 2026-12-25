'use client';

import { useCallback, useState } from 'react';
import { MotionConfig } from 'motion/react';
import {
  BARBERSHOP_STYLES,
  type BarbershopStyle,
  type BarbershopStyleId,
} from '@/lib/styles-data';
import BarbershopScrollStage from '@/components/BarbershopScrollStage';
import ClippedHeadline from '@/components/ClippedHeadline';
import StyleCard from '@/components/StyleCard';
import StyleDetailModal from '@/components/StyleDetailModal';
import BookingSection from '@/components/BookingSection';
import HoursContactFooter from '@/components/HoursContactFooter';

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
      <main className="min-h-screen bg-white text-[#111110]">
        {/* Unchanged 180-frame scroll animation + floating style cards + chrome */}
        <BarbershopScrollStage onLearnMoreStyle={handleLearnMore} />

        {/* Styles Grid below the animation */}
        <section
          id="styles"
          aria-labelledby="styles-heading"
          className="scroll-mt-24 bg-white px-6 py-24 text-[#111110] sm:px-10 sm:py-32 lg:px-14"
        >
          <div className="mx-auto max-w-[1280px]">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <ClippedHeadline
                id="styles-heading"
                label="አገልግሎቶች · ናሙና"
                title="ስታይሎቻችን"
                as="h2"
                tone="dark"
                size="section"
              />
              <p className="max-w-md text-[15px] leading-relaxed text-[#111110]/70">
                ለኢትዮጵያዊ የተፈጥሮ ፀጉርና ጢም የተዘጋጁ ስድስት ተመራጭ አቆራረጦች። ሁሉም ዋጋዎች በብር ናሙና ናቸው።
              </p>
            </div>

            <div className="mt-14 grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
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

        {/* Demo Appointment Booking with Ethiopian Calendar */}
        <BookingSection
          selectedStyleId={selectedStyleId}
          onSelectStyleId={setSelectedStyleId}
        />

        {/* Opening Hours, Contact & Footer */}
        <HoursContactFooter />

        {/* Style Detail Modal */}
        <StyleDetailModal
          styleItem={modalStyle}
          onClose={() => setModalStyle(null)}
          onBookStyle={handleBookFromModal}
        />
      </main>
    </MotionConfig>
  );
}
