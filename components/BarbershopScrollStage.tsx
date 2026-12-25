'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, X } from 'lucide-react';
import {
  MOBILE_BREAKPOINT,
  SCENE_CHAPTERS,
  TOTAL_FRAMES,
  buildFrameLoadOrder,
  findNearestLoadedFrameIndex,
  getChapterForFrame,
  getFrameUrl,
  isLightFrame,
  type SceneChapter,
} from '@/lib/scroll-frames';
import {
  BARBERSHOP_STYLES,
  getActiveFloatingStyleIndex,
  type BarbershopStyle,
} from '@/lib/styles-data';
import { CLIPPED_REVEAL_EASE } from '@/components/ClippedHeadline';
import StyleCard from '@/components/StyleCard';

const PRIORITY_CONCURRENCY = 6;
const REMAINDER_CONCURRENCY = 4;
const MAX_DPR = 2;
const RULER_TICKS = 25;
const RULER_HEIGHT_PX = 168;

const CHAPTER_LABELS: Record<SceneChapter['id'], string> = {
  opening: 'ምዕራፍ 01',
  chair: 'ምዕራፍ 02',
  style: 'ምዕራፍ 03',
  reveal: 'ምዕራፍ 04',
};

const CHAPTER_JUMP_PROGRESS: readonly { id: SceneChapter['id']; label: string; ratio: number }[] = [
  { id: 'opening', label: 'ምዕራፍ 01', ratio: 0 },
  { id: 'chair', label: 'ምዕራፍ 02', ratio: 37 / (TOTAL_FRAMES - 1) },
  { id: 'style', label: 'ምዕራፍ 03', ratio: 85 / (TOTAL_FRAMES - 1) },
  { id: 'reveal', label: 'ምዕራፍ 04', ratio: 165 / (TOTAL_FRAMES - 1) },
];

const LEFT_NAV = [
  { label: 'ትዕይንት', href: '#showcase' },
  { label: 'ስታይሎች', href: '#styles' },
] as const;

const RIGHT_NAV = [
  { label: 'ቀጠሮ', href: '#booking' },
  { label: 'አድራሻ', href: '#contact' },
] as const;

interface BarbershopScrollStageProps {
  onLearnMoreStyle: (style: BarbershopStyle) => void;
}

export default function BarbershopScrollStage({
  onLearnMoreStyle,
}: BarbershopScrollStageProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rulerMarkerRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  const framesRef = useRef<(HTMLImageElement | null)[]>(
    Array.from({ length: TOTAL_FRAMES }, () => null)
  );
  const targetIndexRef = useRef<number>(0);
  const drawnIndexRef = useRef<number>(-1);
  const drawnIsLightRef = useRef<boolean>(true);
  const isMobileRef = useRef<boolean>(false);
  const loadGenerationRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);

  const [activeChapter, setActiveChapter] = useState<SceneChapter>(
    SCENE_CHAPTERS[0]
  );
  const [activeFloatingStyleIdx, setActiveFloatingStyleIdx] =
    useState<number>(-1);
  const [showScrollCue, setShowScrollCue] = useState<boolean>(true);
  const [pastShowcase, setPastShowcase] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  // Elegant intro loader with filling line
  const [loaderProgress, setLoaderProgress] = useState<number>(0);
  const [loaderDone, setLoaderDone] = useState<boolean>(false);

  // Header & ruler adapt to light sections below or white-background frames
  const isLightChrome = pastShowcase || activeChapter.isLight;
  const isLightStage = activeChapter.isLight;
  const activeFloatingStyle =
    activeFloatingStyleIdx >= 0
      ? BARBERSHOP_STYLES[activeFloatingStyleIdx]
      : null;

  const drawFrame = useCallback((targetIndex: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const canvasW = canvas.width;
    const canvasH = canvas.height;
    if (canvasW === 0 || canvasH === 0) return;

    const targetFrame = targetIndex + 1;
    const lightBg = isLightFrame(targetFrame);

    ctx.fillStyle = lightBg ? '#ffffff' : '#0a0a0a';
    ctx.fillRect(0, 0, canvasW, canvasH);

    const nearestIndex = findNearestLoadedFrameIndex(
      targetIndex,
      framesRef.current
    );

    if (nearestIndex >= 0) {
      const img = framesRef.current[nearestIndex];
      if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        if (isMobileRef.current) {
          // Phones (<760px): full width anchored at the top edge
          const drawW = canvasW;
          const drawH = canvasW * (img.naturalHeight / img.naturalWidth);
          ctx.drawImage(img, 0, 0, drawW, drawH);
        } else {
          // Desktop (>=760px): cover the entire stage centered
          const scale = Math.max(
            canvasW / img.naturalWidth,
            canvasH / img.naturalHeight
          );
          const drawW = img.naturalWidth * scale;
          const drawH = img.naturalHeight * scale;
          const dx = (canvasW - drawW) / 2;
          const dy = (canvasH - drawH) / 2;
          ctx.drawImage(img, dx, dy, drawW, drawH);
        }
      }
      drawnIndexRef.current = nearestIndex;
    } else {
      drawnIndexRef.current = -1;
    }

    drawnIsLightRef.current = lightBg;
  }, []);

  const resizeCanvas = useCallback(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;

    const rect = stage.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    const nextW = Math.max(1, Math.round(rect.width * dpr));
    const nextH = Math.max(1, Math.round(rect.height * dpr));

    if (canvas.width !== nextW || canvas.height !== nextH) {
      canvas.width = nextW;
      canvas.height = nextH;
    }

    drawFrame(targetIndexRef.current);
  }, [drawFrame]);

  const startProgressiveLoad = useCallback(
    (mobile: boolean, reportLoader: boolean) => {
      const generation = loadGenerationRef.current + 1;
      loadGenerationRef.current = generation;

      framesRef.current = Array.from({ length: TOTAL_FRAMES }, () => null);
      drawnIndexRef.current = -1;
      isMobileRef.current = mobile;
      drawFrame(targetIndexRef.current);

      const { priority, remainder } = buildFrameLoadOrder();
      let loadedPriorityCount = 0;

      const loadSingleFrame = (
        frameNumber: number,
        isPriority: boolean
      ): Promise<void> =>
        new Promise((resolve) => {
          if (loadGenerationRef.current !== generation) {
            resolve();
            return;
          }

          const img = new Image();
          img.decoding = 'async';
          const index = frameNumber - 1;

          const finish = () => {
            if (isPriority && reportLoader && loadGenerationRef.current === generation) {
              loadedPriorityCount += 1;
              setLoaderProgress(
                Math.min(1, loadedPriorityCount / Math.max(1, priority.length))
              );
            }
            resolve();
          };

          img.onload = () => {
            if (loadGenerationRef.current !== generation) {
              resolve();
              return;
            }
            if (img.naturalWidth > 0) {
              framesRef.current[index] = img;

              const target = targetIndexRef.current;
              const currentDrawn = drawnIndexRef.current;
              const shouldRedraw =
                currentDrawn === -1 ||
                Math.abs(index - target) < Math.abs(currentDrawn - target);

              if (shouldRedraw) {
                drawFrame(target);
              }
            }
            finish();
          };

          img.onerror = finish;
          img.src = getFrameUrl(frameNumber, mobile);
        });

      const runBatch = (
        queue: number[],
        concurrency: number,
        isPriority: boolean
      ): Promise<void> =>
        new Promise((resolve) => {
          if (queue.length === 0 || loadGenerationRef.current !== generation) {
            resolve();
            return;
          }

          let cursor = 0;
          let active = 0;

          const pump = () => {
            if (loadGenerationRef.current !== generation) {
              resolve();
              return;
            }
            while (active < concurrency && cursor < queue.length) {
              const frame = queue[cursor];
              cursor += 1;
              active += 1;

              void loadSingleFrame(frame, isPriority).finally(() => {
                active -= 1;
                if (loadGenerationRef.current !== generation) {
                  resolve();
                  return;
                }
                if (cursor >= queue.length && active === 0) {
                  resolve();
                } else {
                  pump();
                }
              });
            }
          };

          pump();
        });

      // Load every 6th frame first, then fill in the remaining frames
      void runBatch(priority, PRIORITY_CONCURRENCY, true).then(() => {
        if (loadGenerationRef.current !== generation) return;
        return runBatch(remainder, REMAINDER_CONCURRENCY, false);
      });
    },
    [drawFrame]
  );

  const syncScrollFrame = useCallback(() => {
    const section = sectionRef.current;
    if (!section) return;

    const rect = section.getBoundingClientRect();
    const scrollable = section.offsetHeight - window.innerHeight;
    const rawProgress = scrollable > 0 ? -rect.top / scrollable : 0;
    const progress = Math.min(Math.max(rawProgress, 0), 1);

    // Update thin hairline progress & right-edge ruler directly without React re-renders
    if (progressBarRef.current) {
      progressBarRef.current.style.transform = `scaleX(${progress})`;
    }
    if (rulerMarkerRef.current) {
      rulerMarkerRef.current.style.transform = `translateY(${progress * RULER_HEIGHT_PX}px)`;
    }

    const isPast = rect.bottom <= window.innerHeight * 0.14;
    setPastShowcase((prev) => (prev === isPast ? prev : isPast));

    const nextIndex = Math.round(progress * (TOTAL_FRAMES - 1));
    const nextFrame = nextIndex + 1;
    const nextLight = isLightFrame(nextFrame);

    if (
      nextIndex !== targetIndexRef.current ||
      nextLight !== drawnIsLightRef.current
    ) {
      targetIndexRef.current = nextIndex;
      drawFrame(nextIndex);
    }

    const nextChapter = getChapterForFrame(nextFrame);
    setActiveChapter((prev) =>
      prev.id === nextChapter.id ? prev : nextChapter
    );

    const nextStyleIdx = getActiveFloatingStyleIndex(progress);
    setActiveFloatingStyleIdx((prev) =>
      prev === nextStyleIdx ? prev : nextStyleIdx
    );

    const shouldShowCue = nextFrame <= 8;
    setShowScrollCue((prev) =>
      prev === shouldShowCue ? prev : shouldShowCue
    );
  }, [drawFrame]);

  useEffect(() => {
    const initialMobile = window.innerWidth < MOBILE_BREAKPOINT;
    isMobileRef.current = initialMobile;

    resizeCanvas();
    syncScrollFrame();
    startProgressiveLoad(initialMobile, true);

    const onScroll = () => {
      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        syncScrollFrame();
      });
    };

    const onResize = () => {
      const nextMobile = window.innerWidth < MOBILE_BREAKPOINT;
      if (nextMobile !== isMobileRef.current) {
        startProgressiveLoad(nextMobile, false);
      }
      resizeCanvas();
      syncScrollFrame();
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      loadGenerationRef.current += 1;
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
  }, [resizeCanvas, startProgressiveLoad, syncScrollFrame]);

  // Finish loader gracefully once priority frames finish or after a short ceiling
  useEffect(() => {
    if (loaderDone) return;

    if (loaderProgress >= 0.4) {
      const readyTimer = window.setTimeout(() => {
        setLoaderProgress(1);
        setLoaderDone(true);
      }, 280);
      return () => window.clearTimeout(readyTimer);
    }

    const safetyTimer = window.setTimeout(() => {
      setLoaderProgress(1);
      setLoaderDone(true);
    }, 1500);
    return () => window.clearTimeout(safetyTimer);
  }, [loaderProgress, loaderDone]);

  useEffect(() => {
    document.documentElement.style.backgroundColor = isLightChrome
      ? '#ffffff'
      : '#0a0a0a';
  }, [isLightChrome]);

  const handleNavJump = (href: string) => {
    setMobileMenuOpen(false);
    const id = href.replace('#', '');
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleJumpToProgress = (ratio: number) => {
    const section = sectionRef.current;
    if (!section) return;
    const scrollable = section.offsetHeight - window.innerHeight;
    const top = section.offsetTop + scrollable * ratio;
    window.scrollTo({ top, behavior: 'smooth' });
  };

  return (
    <>
      {/* Minimal intro loader with a filling hairline progress line */}
      <AnimatePresence>
        {!loaderDone ? (
          <motion.div
            key="shema-loader"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6, ease: CLIPPED_REVEAL_EASE }}
            aria-label="በመጫን ላይ"
            className="fixed inset-0 z-[80] flex flex-col items-center justify-center bg-white px-6 text-[#111110]"
          >
            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: CLIPPED_REVEAL_EASE }}
              className="font-serif text-3xl font-bold tracking-[0.04em] sm:text-4xl"
            >
              ሸማ ባርበር
            </motion.p>

            <div className="mt-8 h-[2px] w-48 overflow-hidden bg-[#111110]/12 sm:w-64">
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: Math.max(loaderProgress, 0.12) }}
                transition={{ duration: 0.35, ease: 'easeOut' }}
                className="h-full w-full origin-left bg-[#111110]"
              />
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Fixed top header: centered serif wordmark with 2 nav links on each side */}
      <motion.header
        initial={{ opacity: 0, y: -12 }}
        animate={loaderDone ? { opacity: 1, y: 0 } : { opacity: 0, y: -12 }}
        transition={{ duration: 0.65, delay: 0.1, ease: CLIPPED_REVEAL_EASE }}
        className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${
          pastShowcase
            ? 'border-b border-[#111110]/8 bg-white/92 text-[#111110] backdrop-blur-md'
            : isLightChrome
              ? 'bg-transparent text-[#111110]'
              : 'bg-gradient-to-b from-[#0a0a0a]/65 via-[#0a0a0a]/25 to-transparent text-[#f7f5f0]'
        }`}
      >
        <div className="mx-auto grid h-16 max-w-[1440px] grid-cols-[1fr_auto_1fr] items-center gap-4 px-5 sm:h-20 sm:gap-8 sm:px-10 lg:px-14">
          {/* Left 2 nav links (desktop) */}
          <nav
            aria-label="ዋና ማውጫ ግራ"
            className="hidden items-center gap-8 md:flex"
          >
            {LEFT_NAV.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(event) => {
                  event.preventDefault();
                  handleNavJump(link.href);
                }}
                className="whitespace-nowrap shrink-0 text-sm font-medium underline-offset-4 transition-opacity hover:opacity-70 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Mobile left spacer to keep centered serif wordmark balanced */}
          <div className="md:hidden" aria-hidden="true" />

          {/* Centered elegant serif wordmark */}
          <a
            href="#showcase"
            onClick={(event) => {
              event.preventDefault();
              handleNavJump('#showcase');
            }}
            className="whitespace-nowrap shrink-0 font-serif text-xl font-bold tracking-[0.04em] transition-opacity hover:opacity-80 sm:text-2xl"
          >
            ሸማ ባርበር
          </a>

          {/* Right 2 nav links (desktop) + mobile menu toggle */}
          <div className="flex items-center justify-end">
            <nav
              aria-label="ዋና ማውጫ ቀኝ"
              className="hidden items-center gap-8 md:flex"
            >
              {RIGHT_NAV.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={(event) => {
                    event.preventDefault();
                    handleNavJump(link.href);
                  }}
                  className="whitespace-nowrap shrink-0 text-sm font-medium underline-offset-4 transition-opacity hover:opacity-70 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current"
                >
                  {link.label}
                </a>
              ))}
            </nav>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'ዝርዝሩን ዝጋ' : 'ዝርዝሩን ክፈት'}
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full transition-opacity hover:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current md:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" strokeWidth={1.8} />
              ) : (
                <Menu className="h-5 w-5" strokeWidth={1.8} />
              )}
            </button>
          </div>
        </div>

        {/* Mobile navigation drawer */}
        <AnimatePresence>
          {mobileMenuOpen ? (
            <motion.nav
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: CLIPPED_REVEAL_EASE }}
              aria-label="የስልክ ማውጫ"
              className="border-t border-[#111110]/10 bg-white px-6 py-5 text-[#111110] shadow-[0_24px_48px_-16px_rgba(0,0,0,0.18)] md:hidden"
            >
              <div className="flex flex-col gap-4">
                {[...LEFT_NAV, ...RIGHT_NAV].map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={(event) => {
                      event.preventDefault();
                      handleNavJump(link.href);
                    }}
                    className="py-1 text-base font-semibold text-[#111110]"
                  >
                    {link.label}
                  </a>
                ))}
              </div>
            </motion.nav>
          ) : null}
        </AnimatePresence>
      </motion.header>

      {/* Right-edge architectural progress ruler */}
      <aside
        aria-label="የገጽ እድገት መለኪያ"
        className={`fixed right-4 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-end transition-colors duration-500 sm:flex lg:right-7 ${
          isLightChrome ? 'text-[#111110]' : 'text-[#f7f5f0]'
        }`}
      >
        <div
          className="relative flex flex-col justify-between"
          style={{ height: `${RULER_HEIGHT_PX}px` }}
        >
          {Array.from({ length: RULER_TICKS }).map((_, idx) => {
            const isMajor = idx % 6 === 0;
            return (
              <span
                key={idx}
                aria-hidden="true"
                className={`block h-px self-end transition-colors duration-500 ${
                  isMajor
                    ? isLightChrome
                      ? 'w-4 bg-[#111110]/55'
                      : 'w-4 bg-[#f7f5f0]/65'
                    : isLightChrome
                      ? 'w-2 bg-[#111110]/22'
                      : 'w-2 bg-[#f7f5f0]/28'
                }`}
              />
            );
          })}

          {/* Clickable chapter anchors along the ruler */}
          {CHAPTER_JUMP_PROGRESS.map((chapter) => (
            <button
              key={chapter.id}
              type="button"
              onClick={() => handleJumpToProgress(chapter.ratio)}
              aria-label={chapter.label}
              title={chapter.label}
              style={{ top: `${chapter.ratio * 100}%` }}
              className="absolute -right-1 h-4 w-7 -translate-y-1/2 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-current"
            />
          ))}

          {/* Sliding active indicator */}
          <div
            ref={rulerMarkerRef}
            aria-hidden="true"
            className={`pointer-events-none absolute right-0 top-0 -mt-[1px] h-[2px] w-7 transition-colors duration-500 ${
              isLightChrome ? 'bg-[#111110]' : 'bg-[#f7f5f0]'
            }`}
          />
        </div>
      </aside>

      {/* Scroll animation section (unchanged 900vh + sticky 100dvh canvas stage) */}
      <section
        id="showcase"
        ref={sectionRef}
        aria-label="ሸማ ባርበር"
        className="relative h-[900vh] w-full"
      >
        <div
          ref={stageRef}
          className={`sticky top-0 h-[100dvh] w-full overflow-hidden transition-colors duration-500 ease-out ${
            isLightStage ? 'bg-white' : 'bg-[#0a0a0a]'
          }`}
        >
          <canvas
            ref={canvasRef}
            role="img"
            aria-label={`ሸማ ባርበር — ${activeChapter.headline}`}
            className="block h-full w-full"
          />

          {/* Soft dark shades ONLY on dark frames (37–164). Completely removed on white frames. */}
          {!isLightStage ? (
            <>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 z-10 h-32 bg-gradient-to-b from-[#0a0a0a]/65 via-[#0a0a0a]/25 to-transparent"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[44dvh] bg-gradient-to-t from-[#0a0a0a]/88 via-[#0a0a0a]/45 to-transparent"
              />
            </>
          ) : null}

          {/* Floating style cards: one at a time between 30% and 85% scroll, alternating right & left (bottom on phones) */}
          <AnimatePresence mode="wait">
            {activeFloatingStyle ? (
              <motion.div
                key={activeFloatingStyle.id}
                initial={{
                  opacity: 0,
                  y: 26,
                  x: activeFloatingStyle.side === 'right' ? 24 : -24,
                }}
                animate={{ opacity: 1, y: 0, x: 0 }}
                exit={{
                  opacity: 0,
                  y: -16,
                  x: activeFloatingStyle.side === 'right' ? 20 : -20,
                }}
                transition={{ duration: 0.48, ease: CLIPPED_REVEAL_EASE }}
                className={`absolute z-30 bottom-5 inset-x-4 md:bottom-auto md:inset-x-auto md:top-1/2 md:-translate-y-1/2 md:w-[320px] lg:w-[348px] ${
                  activeFloatingStyle.side === 'right'
                    ? 'md:right-12 lg:right-20 xl:right-28'
                    : 'md:left-8 lg:left-16 xl:left-24'
                }`}
              >
                <StyleCard
                  styleItem={activeFloatingStyle}
                  variant="floating"
                  onLearnMore={onLearnMoreStyle}
                />
              </motion.div>
            ) : null}
          </AnimatePresence>

          {/* Clipped-row headline + small uppercase-style chapter label & thin line */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={
              loaderDone ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }
            }
            transition={{
              duration: 0.7,
              delay: 0.25,
              ease: CLIPPED_REVEAL_EASE,
            }}
            className={`pointer-events-none absolute inset-x-0 bottom-10 z-20 flex flex-col items-center px-6 text-center transition-opacity duration-300 sm:bottom-14 sm:px-12 lg:bottom-16 lg:px-16 ${
              activeFloatingStyle ? 'opacity-0 md:opacity-100' : 'opacity-100'
            }`}
          >
            {/* Small chapter label with thin hairline */}
            <AnimatePresence mode="wait">
              <motion.div
                key={`label-${activeChapter.id}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.45, ease: CLIPPED_REVEAL_EASE }}
                className={`mb-3 flex items-center gap-3 text-[11px] font-semibold tracking-[0.22em] transition-colors duration-500 sm:text-xs ${
                  isLightStage ? 'text-[#111110]/70' : 'text-[#f7f5f0]/80'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-px w-8 shrink-0 transition-colors duration-500 sm:w-10 ${
                    isLightStage ? 'bg-[#111110]/45' : 'bg-[#f7f5f0]/60'
                  }`}
                />
                <span className="whitespace-nowrap">
                  {CHAPTER_LABELS[activeChapter.id]}
                </span>
                <span
                  aria-hidden="true"
                  className={`h-px w-8 shrink-0 transition-colors duration-500 sm:w-10 ${
                    isLightStage ? 'bg-[#111110]/45' : 'bg-[#f7f5f0]/60'
                  }`}
                />
              </motion.div>
            </AnimatePresence>

            {/* Huge tight headline sliding up out of a clipped row (0.8s, cubic-bezier(.77,0,.18,1)) */}
            <div className="overflow-hidden py-1">
              <AnimatePresence mode="wait">
                <motion.h1
                  key={activeChapter.id}
                  initial={{ y: '110%' }}
                  animate={{ y: '0%' }}
                  exit={{ y: '-110%' }}
                  transition={{ duration: 0.8, ease: CLIPPED_REVEAL_EASE }}
                  className={`max-w-4xl font-black leading-[1.12] tracking-[-0.025em] [text-wrap:balance] transition-colors duration-500 text-[clamp(2.25rem,6.5vw,5.4rem)] ${
                    isLightStage ? 'text-[#111110]' : 'text-[#f7f5f0]'
                  }`}
                >
                  {activeChapter.headline}
                </motion.h1>
              </AnimatePresence>
            </div>

            {/* Animated mouse scroll hint */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={
                loaderDone && showScrollCue
                  ? { opacity: 1, y: 0 }
                  : { opacity: 0, y: 8 }
              }
              transition={{
                duration: 0.55,
                delay: loaderDone && showScrollCue ? 0.35 : 0,
                ease: CLIPPED_REVEAL_EASE,
              }}
              aria-hidden={!showScrollCue}
              className={`mt-6 flex flex-col items-center gap-2 text-[11px] font-medium tracking-[0.2em] transition-colors duration-500 ${
                isLightStage ? 'text-[#111110]/70' : 'text-[#f7f5f0]/75'
              }`}
            >
              <div
                className={`flex h-[34px] w-[22px] items-start justify-center rounded-full border-[1.5px] pt-1.5 transition-colors duration-500 ${
                  isLightStage ? 'border-[#111110]/55' : 'border-[#f7f5f0]/65'
                }`}
              >
                <motion.span
                  animate={{ y: [0, 10, 0], opacity: [1, 0.3, 1] }}
                  transition={{
                    duration: 1.8,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                  className={`h-1.5 w-1 rounded-full transition-colors duration-500 ${
                    isLightStage ? 'bg-[#111110]' : 'bg-[#f7f5f0]'
                  }`}
                />
              </div>
              <span>ይሸብልሉ</span>
            </motion.div>
          </motion.div>

          {/* Hairline bottom scroll progress bar */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-0 bottom-0 z-30 h-[2px] ${
              isLightStage ? 'bg-[#111110]/10' : 'bg-[#f7f5f0]/15'
            }`}
          >
            <div
              ref={progressBarRef}
              className={`h-full w-full origin-left scale-x-0 transition-colors duration-500 ${
                isLightStage ? 'bg-[#111110]' : 'bg-[#f7f5f0]'
              }`}
            />
          </div>
        </div>
      </section>
    </>
  );
}
