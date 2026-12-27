'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, X } from 'lucide-react';
import {
  MOBILE_BREAKPOINT,
  TOTAL_FRAMES,
  getFrameUrl,
  isLightFrame,
} from '@/lib/scroll-frames';
import {
  BARBERSHOP_STYLES,
  getActiveFloatingStyleIndex,
  type BarbershopStyle,
} from '@/lib/styles-data';
import { CLIPPED_REVEAL_EASE } from '@/components/ClippedHeadline';
import StyleCard from '@/components/StyleCard';

const RULER_TICKS = 21;
const RULER_HEIGHT_PX = 148;
const ACTIVE_SCRUB_VH = 800;
const MOBILE_NAV_HEIGHT_PX = 64;

// Keep ~30 decoded ImageBitmaps around the current frame
const MAX_DECODED_BITMAPS = 30;
const BITMAP_WINDOW_RADIUS = 14;
const DECODE_CONCURRENCY_DESKTOP = 5;
const DECODE_CONCURRENCY_MOBILE = 3;
const WARM_CONCURRENCY_DESKTOP = 4;
const WARM_CONCURRENCY_MOBILE = 3;

const NAV_LINKS = [
  { label: 'ትዕይንት', href: '#showcase' },
  { label: 'ስታይሎች', href: '#styles' },
  { label: 'ቀጠሮ', href: '#booking' },
  { label: 'አድራሻ', href: '#contact' },
] as const;

const RULER_ANCHORS = [0, 0.25, 0.5, 0.75, 1] as const;

type FrameDrawable = ImageBitmap | HTMLImageElement;

interface CachedFrame {
  source: FrameDrawable;
  width: number;
  height: number;
  isBitmap: boolean;
}

function closeCachedFrame(entry: CachedFrame) {
  if (entry.isBitmap && 'close' in entry.source) {
    try {
      entry.source.close();
    } catch {
      // Safe guard if already closed
    }
  }
}

function findNearestCached(
  targetIndex: number,
  cache: Map<number, CachedFrame>
): { index: number; entry: CachedFrame } | null {
  const direct = cache.get(targetIndex);
  if (direct) return { index: targetIndex, entry: direct };

  for (let offset = 1; offset < TOTAL_FRAMES; offset += 1) {
    const prev = targetIndex - offset;
    if (prev >= 0) {
      const entry = cache.get(prev);
      if (entry) return { index: prev, entry };
    }
    const next = targetIndex + offset;
    if (next < TOTAL_FRAMES) {
      const entry = cache.get(next);
      if (entry) return { index: next, entry };
    }
  }
  return null;
}

interface BarbershopScrollStageProps {
  onLearnMoreStyle: (style: BarbershopStyle) => void;
  children: ReactNode;
}

export default function BarbershopScrollStage({
  onLearnMoreStyle,
  children,
}: BarbershopScrollStageProps) {
  const headerRef = useRef<HTMLElement | null>(null);
  const rulerRef = useRef<HTMLElement | null>(null);
  const rulerMarkerRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const scrollCueRef = useRef<HTMLDivElement | null>(null);
  const scrollCueMouseRef = useRef<HTMLDivElement | null>(null);
  const scrollCueDotRef = useRef<HTMLSpanElement | null>(null);
  const loaderBarRef = useRef<HTMLDivElement | null>(null);
  const floatingCardRefs = useRef<(HTMLDivElement | null)[]>([]);

  const cacheRef = useRef<Map<number, CachedFrame>>(new Map());
  const inFlightDecodeRef = useRef<Set<number>>(new Set());
  const warmedRef = useRef<Set<number>>(new Set());
  const failedRef = useRef<Set<number>>(new Set());
  const abortControllersRef = useRef<Map<number, AbortController>>(new Map());

  const targetProgressRef = useRef<number>(0);
  const easedProgressRef = useRef<number>(0);
  const isMobileRef = useRef<boolean>(false);
  const sheetCoveredRef = useRef<boolean>(false);
  const sheetEnteredRef = useRef<boolean>(false);
  const lastDrawKeyRef = useRef<string>('');
  const lastDomStateKeyRef = useRef<string>('');
  const lastPrefetchCenterRef = useRef<number>(-999);
  const loadGenRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);
  const lastRafTimeRef = useRef<number>(0);
  const stepAnimationRef = useRef<((now: number) => void) | null>(null);

  // Non-scroll UI state only (never updated during scroll)
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [loaderDone, setLoaderDone] = useState<boolean>(false);

  const getDpr = useCallback(() => {
    const cap = isMobileRef.current ? 1.5 : 2;
    return Math.min(window.devicePixelRatio || 1, cap);
  }, []);

  const evictDistantFrames = useCallback((centerIndex: number) => {
    const cache = cacheRef.current;
    if (cache.size <= MAX_DECODED_BITMAPS) return;

    const candidates: Array<{ idx: number; dist: number }> = [];
    for (const idx of cache.keys()) {
      if (idx === 0 || idx === TOTAL_FRAMES - 1) continue;
      candidates.push({ idx, dist: Math.abs(idx - centerIndex) });
    }

    candidates.sort((a, b) => b.dist - a.dist);
    const toRemove = cache.size - MAX_DECODED_BITMAPS;

    for (let i = 0; i < toRemove && i < candidates.length; i += 1) {
      const victim = candidates[i].idx;
      const entry = cache.get(victim);
      if (entry) {
        closeCachedFrame(entry);
        cache.delete(victim);
      }
    }
  }, []);

  const drawDrawable = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      entry: CachedFrame,
      canvasW: number,
      canvasH: number,
      dpr: number
    ) => {
      if (entry.width <= 0 || entry.height <= 0) return;

      if (isMobileRef.current) {
        // Phones (<760px): full frame cleanly below the 64px nav
        const navOffset = Math.round(MOBILE_NAV_HEIGHT_PX * dpr);
        const availH = Math.max(1, canvasH - navOffset);
        const scale = Math.min(canvasW / entry.width, availH / entry.height);
        const drawW = entry.width * scale;
        const drawH = entry.height * scale;
        const dx = (canvasW - drawW) / 2;
        const dy = navOffset;
        ctx.drawImage(entry.source, dx, dy, drawW, drawH);
      } else {
        // Desktop (>=760px): cover anchored to top (dy = 0) so heads never cut off
        const scale = Math.max(canvasW / entry.width, canvasH / entry.height);
        const drawW = entry.width * scale;
        const drawH = entry.height * scale;
        const dx = (canvasW - drawW) / 2;
        const dy = 0;
        ctx.drawImage(entry.source, dx, dy, drawW, drawH);
      }
    },
    []
  );

  const renderCanvas = useCallback(
    (progress: number, force = false) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d', { alpha: false });
      if (!ctx) return;

      const canvasW = canvas.width;
      const canvasH = canvas.height;
      if (canvasW === 0 || canvasH === 0) return;

      const frameFloat = progress * (TOTAL_FRAMES - 1);
      const baseIdx = Math.floor(frameFloat);
      const nextIdx = Math.min(TOTAL_FRAMES - 1, baseIdx + 1);
      const blend = frameFloat - baseIdx;
      const targetFrame = Math.round(frameFloat) + 1;
      const lightBg = isLightFrame(targetFrame);

      const cache = cacheRef.current;
      const primary = findNearestCached(baseIdx, cache);
      const secondary =
        nextIdx !== baseIdx && blend > 0.02 ? cache.get(nextIdx) ?? null : null;
      const useCrossFade =
        primary !== null &&
        secondary !== null &&
        primary.index !== nextIdx &&
        blend > 0.02 &&
        blend < 0.98;

      const drawKey = `${primary ? primary.index : -1}|${useCrossFade ? nextIdx : -1}|${useCrossFade ? Math.round(blend * 20) : 0}|${lightBg ? 1 : 0}|${canvasW}x${canvasH}|${isMobileRef.current ? 1 : 0}`;
      if (!force && drawKey === lastDrawKeyRef.current) return;
      lastDrawKeyRef.current = drawKey;

      ctx.globalAlpha = 1;
      ctx.fillStyle = lightBg ? '#FFFFFF' : '#0A0A0A';
      ctx.fillRect(0, 0, canvasW, canvasH);

      if (primary) {
        const dpr = getDpr();
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        drawDrawable(ctx, primary.entry, canvasW, canvasH, dpr);

        if (useCrossFade && secondary) {
          ctx.globalAlpha = blend;
          drawDrawable(ctx, secondary, canvasW, canvasH, dpr);
          ctx.globalAlpha = 1;
        }
      }
    },
    [drawDrawable, getDpr]
  );

  // Direct DOM mutations only — zero React state updates during scroll!
  const updateDomFromProgress = useCallback((progress: number) => {
    if (rulerMarkerRef.current) {
      rulerMarkerRef.current.style.transform = `translate3d(0, ${progress * RULER_HEIGHT_PX}px, 0)`;
    }

    const frame = Math.round(progress * (TOTAL_FRAMES - 1)) + 1;
    const isLight = isLightFrame(frame);
    const sheetEntered = sheetEnteredRef.current;
    const styleIdx = sheetEntered ? -1 : getActiveFloatingStyleIndex(progress);
    const showCue = !sheetEntered && frame <= 8 && styleIdx < 0;

    const stateKey = `${isLight ? 1 : 0}|${sheetEntered ? 1 : 0}|${styleIdx}|${showCue ? 1 : 0}`;
    if (stateKey === lastDomStateKeyRef.current) return;
    lastDomStateKeyRef.current = stateKey;

    if (stageRef.current) {
      stageRef.current.style.backgroundColor = isLight ? '#ffffff' : '#0a0a0a';
    }

    if (headerRef.current) {
      headerRef.current.dataset.theme = sheetEntered
        ? 'sheet'
        : isLight
          ? 'light'
          : 'dark';
    }

    if (rulerRef.current) {
      rulerRef.current.dataset.theme = isLight ? 'light' : 'dark';
      rulerRef.current.style.opacity = sheetEntered ? '0' : '1';
      rulerRef.current.style.pointerEvents = sheetEntered ? 'none' : 'auto';
    }

    if (scrollCueRef.current) {
      scrollCueRef.current.style.opacity = showCue ? '1' : '0';
      scrollCueRef.current.style.transform = showCue
        ? 'translate3d(0, 0, 0)'
        : 'translate3d(0, 8px, 0)';
      scrollCueRef.current.style.color = isLight
        ? 'rgba(23, 17, 13, 0.82)'
        : 'rgba(241, 238, 232, 0.85)';
    }

    if (scrollCueMouseRef.current) {
      scrollCueMouseRef.current.style.borderColor = isLight
        ? 'rgba(23, 17, 13, 0.6)'
        : 'rgba(241, 238, 232, 0.72)';
    }

    if (scrollCueDotRef.current) {
      scrollCueDotRef.current.style.backgroundColor = isLight
        ? '#17110D'
        : '#F1EEE8';
    }

    // Toggle all 6 pre-mounted floating style cards via transform & opacity only
    for (let i = 0; i < BARBERSHOP_STYLES.length; i += 1) {
      const cardEl = floatingCardRefs.current[i];
      if (!cardEl) continue;

      const isActive = i === styleIdx;
      const side = BARBERSHOP_STYLES[i].side;
      cardEl.style.opacity = isActive ? '1' : '0';
      cardEl.style.pointerEvents = isActive ? 'auto' : 'none';
      cardEl.setAttribute('aria-hidden', isActive ? 'false' : 'true');

      if (isMobileRef.current) {
        cardEl.style.transform = isActive
          ? 'translate3d(0, 0, 0)'
          : 'translate3d(0, 18px, 0)';
      } else {
        const shiftX = side === 'right' ? '18px' : '-18px';
        cardEl.style.transform = isActive
          ? 'translate3d(0, -50%, 0)'
          : `translate3d(${shiftX}, -50%, 0)`;
      }
    }
  }, []);

  const decodeFrame = useCallback(
    async (
      index: number,
      mobile: boolean,
      generation: number
    ): Promise<boolean> => {
      if (
        loadGenRef.current !== generation ||
        cacheRef.current.has(index) ||
        inFlightDecodeRef.current.has(index) ||
        failedRef.current.has(index)
      ) {
        return false;
      }

      const url = getFrameUrl(index + 1, mobile);
      inFlightDecodeRef.current.add(index);
      const controller = new AbortController();
      abortControllersRef.current.set(index, controller);

      try {
        let cached: CachedFrame | null = null;

        if (typeof createImageBitmap === 'function') {
          const response = await fetch(url, {
            mode: 'cors',
            signal: controller.signal,
            cache: 'force-cache',
          });
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          const blob = await response.blob();
          warmedRef.current.add(index);

          const bitmap = await createImageBitmap(blob);
          if (loadGenRef.current !== generation) {
            bitmap.close();
            return false;
          }

          cached = {
            source: bitmap,
            width: bitmap.width,
            height: bitmap.height,
            isBitmap: true,
          };
        } else {
          const img = await new Promise<HTMLImageElement>((resolve, reject) => {
            const el = new Image();
            el.crossOrigin = 'anonymous';
            el.decoding = 'async';
            el.onload = () => resolve(el);
            el.onerror = () => reject(new Error('Image load failed'));
            el.src = url;
          });

          if (loadGenRef.current !== generation) return false;
          warmedRef.current.add(index);

          cached = {
            source: img,
            width: img.naturalWidth,
            height: img.naturalHeight,
            isBitmap: false,
          };
        }

        if (cached && cached.width > 0) {
          cacheRef.current.set(index, cached);
          const centerIndex = Math.round(
            easedProgressRef.current * (TOTAL_FRAMES - 1)
          );
          evictDistantFrames(centerIndex);

          if (!sheetCoveredRef.current) {
            renderCanvas(easedProgressRef.current);
          }
          return true;
        }
        return false;
      } catch (err) {
        if ((err as { name?: string })?.name !== 'AbortError') {
          failedRef.current.add(index);
        }
        return false;
      } finally {
        inFlightDecodeRef.current.delete(index);
        abortControllersRef.current.delete(index);
      }
    },
    [evictDistantFrames, renderCanvas]
  );

  // Warm all 180 frames early into browser immutable HTTP cache without decoding them all into RAM
  const startEarlyHttpWarm = useCallback(
    (mobile: boolean, generation: number) => {
      const queue: number[] = [];
      for (let i = 0; i < TOTAL_FRAMES; i += 6) queue.push(i);
      for (let i = 0; i < TOTAL_FRAMES; i += 1) {
        if (i % 6 !== 0) queue.push(i);
      }

      const concurrency = mobile
        ? WARM_CONCURRENCY_MOBILE
        : WARM_CONCURRENCY_DESKTOP;
      let cursor = 0;
      let active = 0;

      const pump = () => {
        if (loadGenRef.current !== generation) return;
        while (active < concurrency && cursor < queue.length) {
          const idx = queue[cursor];
          cursor += 1;

          if (
            warmedRef.current.has(idx) ||
            cacheRef.current.has(idx) ||
            failedRef.current.has(idx)
          ) {
            continue;
          }

          active += 1;
          const url = getFrameUrl(idx + 1, mobile);
          void fetch(url, { mode: 'cors', cache: 'force-cache' })
            .then((res) => {
              if (res.ok) {
                warmedRef.current.add(idx);
                return res.arrayBuffer();
              }
              return undefined;
            })
            .catch(() => {
              // Silent background prefetch failure
            })
            .finally(() => {
              active -= 1;
              if (loadGenRef.current === generation) {
                pump();
              }
            });
        }
      };

      pump();
    },
    []
  );

  const scheduleWindowDecode = useCallback(
    (centerIndex: number, reportLoader = false) => {
      if (sheetCoveredRef.current) return;

      const generation = loadGenRef.current;
      const mobile = isMobileRef.current;
      const concurrency = mobile
        ? DECODE_CONCURRENCY_MOBILE
        : DECODE_CONCURRENCY_DESKTOP;

      const queue: number[] = [];
      const seen = new Set<number>();

      const push = (idx: number) => {
        if (
          idx >= 0 &&
          idx < TOTAL_FRAMES &&
          !seen.has(idx) &&
          !cacheRef.current.has(idx) &&
          !failedRef.current.has(idx)
        ) {
          seen.add(idx);
          queue.push(idx);
        }
      };

      push(centerIndex);
      push(0);
      push(TOTAL_FRAMES - 1);

      for (let d = 1; d <= BITMAP_WINDOW_RADIUS; d += 1) {
        if ((centerIndex + d) % 3 === 0) push(centerIndex + d);
        if ((centerIndex - d) % 3 === 0) push(centerIndex - d);
      }

      for (let d = 1; d <= BITMAP_WINDOW_RADIUS; d += 1) {
        push(centerIndex + d);
        push(centerIndex - d);
      }

      if (queue.length === 0) {
        if (reportLoader && loaderBarRef.current) {
          loaderBarRef.current.style.transform = 'scaleX(1)';
        }
        return;
      }

      let cursor = 0;
      let active = 0;
      let done = 0;
      const loaderTarget = Math.min(queue.length, 6);
      let loaderFinished = false;

      const pump = () => {
        if (loadGenRef.current !== generation || sheetCoveredRef.current) {
          return;
        }
        while (active < concurrency && cursor < queue.length) {
          const idx = queue[cursor];
          cursor += 1;
          active += 1;

          void decodeFrame(idx, mobile, generation).finally(() => {
            active -= 1;
            done += 1;

            if (reportLoader && loadGenRef.current === generation) {
              const ratio = Math.min(1, done / loaderTarget);
              if (loaderBarRef.current) {
                loaderBarRef.current.style.transform = `scaleX(${Math.max(0.14, ratio)})`;
              }
              if (!loaderFinished && ratio >= 0.5) {
                loaderFinished = true;
                window.setTimeout(() => {
                  if (loaderBarRef.current) {
                    loaderBarRef.current.style.transform = 'scaleX(1)';
                  }
                  setLoaderDone(true);
                }, 180);
              }
            }

            if (loadGenRef.current === generation && !sheetCoveredRef.current) {
              pump();
            }
          });
        }
      };

      pump();
    },
    [decodeFrame]
  );

  const resetCacheForBreakpoint = useCallback((mobile: boolean) => {
    loadGenRef.current += 1;

    for (const controller of abortControllersRef.current.values()) {
      controller.abort();
    }
    abortControllersRef.current.clear();
    inFlightDecodeRef.current.clear();
    warmedRef.current.clear();
    failedRef.current.clear();

    for (const entry of cacheRef.current.values()) {
      closeCachedFrame(entry);
    }
    cacheRef.current.clear();

    isMobileRef.current = mobile;
    lastDrawKeyRef.current = '';
    lastDomStateKeyRef.current = '';
    lastPrefetchCenterRef.current = -999;
  }, []);

  const resizeCanvas = useCallback(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;

    const rect = stage.getBoundingClientRect();
    const dpr = getDpr();
    const nextW = Math.max(1, Math.round(rect.width * dpr));
    const nextH = Math.max(1, Math.round(rect.height * dpr));

    if (canvas.width !== nextW || canvas.height !== nextH) {
      canvas.width = nextW;
      canvas.height = nextH;
      lastDrawKeyRef.current = '';
    }
  }, [getDpr]);

  const stepAnimation = useCallback(
    (now: number) => {
      rafRef.current = null;

      if (sheetCoveredRef.current) {
        lastRafTimeRef.current = 0;
        return;
      }

      const prevTime = lastRafTimeRef.current || now - 16.67;
      const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
      lastRafTimeRef.current = now;

      const target = targetProgressRef.current;
      const current = easedProgressRef.current;
      const diff = target - current;

      let next = current;
      if (Math.abs(diff) < 0.00025) {
        next = target;
      } else {
        const alpha = 1 - Math.exp(-dt * 14);
        next = current + diff * alpha;
      }

      easedProgressRef.current = next;
      renderCanvas(next);
      updateDomFromProgress(next);

      const centerIndex = Math.round(next * (TOTAL_FRAMES - 1));
      if (Math.abs(centerIndex - lastPrefetchCenterRef.current) >= 2) {
        lastPrefetchCenterRef.current = centerIndex;
        scheduleWindowDecode(centerIndex, false);
      }

      if (Math.abs(target - next) >= 0.00025 && stepAnimationRef.current) {
        rafRef.current = window.requestAnimationFrame(stepAnimationRef.current);
      } else {
        lastRafTimeRef.current = 0;
      }
    },
    [renderCanvas, scheduleWindowDecode, updateDomFromProgress]
  );

  useEffect(() => {
    stepAnimationRef.current = stepAnimation;
  }, [stepAnimation]);

  const wakeRaf = useCallback(() => {
    if (
      rafRef.current === null &&
      !sheetCoveredRef.current &&
      stepAnimationRef.current
    ) {
      rafRef.current = window.requestAnimationFrame(stepAnimationRef.current);
    }
  }, []);

  const readScrollState = useCallback(() => {
    const vh = window.innerHeight || 1;
    const sheetEl = sheetRef.current;
    const sheetOffsetTop = sheetEl ? sheetEl.offsetTop : (ACTIVE_SCRUB_VH / 100) * vh + vh;
    const activeScrubPx = Math.max(1, sheetOffsetTop - vh);
    const scrollY = window.scrollY;
    const progress = Math.min(Math.max(scrollY / activeScrubPx, 0), 1);

    targetProgressRef.current = progress;

    const sheetTop = sheetEl ? sheetEl.getBoundingClientRect().top : vh;
    const covered = sheetTop <= 0;
    const entered = sheetTop <= vh * 0.92;

    sheetCoveredRef.current = covered;
    if (sheetEnteredRef.current !== entered) {
      sheetEnteredRef.current = entered;
      updateDomFromProgress(easedProgressRef.current);
    }

    if (covered) {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
        lastRafTimeRef.current = 0;
      }
      return;
    }

    wakeRaf();
  }, [updateDomFromProgress, wakeRaf]);

  useEffect(() => {
    const initialMobile = window.innerWidth < MOBILE_BREAKPOINT;
    isMobileRef.current = initialMobile;

    const safetyLoader = window.setTimeout(() => {
      setLoaderDone(true);
    }, 1250);

    resizeCanvas();
    readScrollState();
    easedProgressRef.current = targetProgressRef.current;
    const startIdx = Math.round(targetProgressRef.current * (TOTAL_FRAMES - 1));
    lastPrefetchCenterRef.current = startIdx;

    renderCanvas(easedProgressRef.current, true);
    updateDomFromProgress(easedProgressRef.current);
    scheduleWindowDecode(startIdx, true);
    startEarlyHttpWarm(initialMobile, loadGenRef.current);

    const onScroll = () => {
      readScrollState();
    };

    const onResize = () => {
      const nextMobile = window.innerWidth < MOBILE_BREAKPOINT;
      if (nextMobile !== isMobileRef.current) {
        resetCacheForBreakpoint(nextMobile);
        startEarlyHttpWarm(nextMobile, loadGenRef.current);
      }
      resizeCanvas();
      readScrollState();
      lastDomStateKeyRef.current = '';
      renderCanvas(easedProgressRef.current, true);
      updateDomFromProgress(easedProgressRef.current);
      const idx = Math.round(easedProgressRef.current * (TOTAL_FRAMES - 1));
      scheduleWindowDecode(idx, false);
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (rafRef.current !== null) {
          window.cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
          lastRafTimeRef.current = 0;
        }
      } else {
        readScrollState();
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);

    const cacheAtMount = cacheRef.current;
    const controllersAtMount = abortControllersRef.current;

    return () => {
      window.clearTimeout(safetyLoader);
      loadGenRef.current += 1;
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      for (const controller of controllersAtMount.values()) {
        controller.abort();
      }
      controllersAtMount.clear();
      for (const entry of cacheAtMount.values()) {
        closeCachedFrame(entry);
      }
      cacheAtMount.clear();

      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [
    readScrollState,
    renderCanvas,
    resetCacheForBreakpoint,
    resizeCanvas,
    scheduleWindowDecode,
    startEarlyHttpWarm,
    updateDomFromProgress,
  ]);

  const handleNavJump = (href: string) => {
    setMobileMenuOpen(false);
    const id = href.replace('#', '');
    if (id === 'showcase') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleJumpToRatio = (ratio: number) => {
    const vh = window.innerHeight || 1;
    const sheetOffsetTop = sheetRef.current
      ? sheetRef.current.offsetTop
      : (ACTIVE_SCRUB_VH / 100) * vh + vh;
    const activeScrubPx = Math.max(1, sheetOffsetTop - vh);
    window.scrollTo({ top: activeScrubPx * ratio, behavior: 'smooth' });
  };

  return (
    <div id="showcase" className="relative w-full">
      {/* Intro loader with filling gold hairline */}
      <AnimatePresence>
        {!loaderDone ? (
          <motion.div
            key="shema-loader"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: CLIPPED_REVEAL_EASE }}
            aria-label="በመጫን ላይ"
            className="fixed inset-0 z-[80] flex flex-col items-center justify-center bg-[#070707] px-6 text-[#F1EEE8]"
          >
            <p className="text-3xl font-black tracking-[-0.02em] sm:text-4xl">
              ሸማ ባርበር
            </p>
            <div className="mt-7 h-[2px] w-48 overflow-hidden bg-[#F1EEE8]/15 sm:w-64">
              <div
                ref={loaderBarRef}
                className="h-full w-full origin-left scale-x-[0.14] bg-[#C8994A] transition-transform duration-200 ease-out"
              />
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Fixed Header updated purely via data-theme DOM attribute (zero scroll re-renders) */}
      <header
        ref={headerRef}
        data-theme="light"
        className="shema-header fixed inset-x-0 top-0 z-50"
      >
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:h-[72px] lg:px-10">
          <a
            href="#showcase"
            onClick={(event) => {
              event.preventDefault();
              handleNavJump('#showcase');
            }}
            className="whitespace-nowrap shrink-0 text-xl font-black tracking-[-0.015em] transition-opacity hover:opacity-80 sm:text-2xl"
          >
            ሸማ ባርበር
          </a>

          <nav
            aria-label="ዋና ማውጫ"
            className="hidden items-center gap-8 md:flex"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(event) => {
                  event.preventDefault();
                  handleNavJump(link.href);
                }}
                className="whitespace-nowrap shrink-0 text-sm font-bold underline-offset-4 transition-colors hover:text-[#C8994A] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8994A]"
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
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8994A] md:hidden"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" strokeWidth={2.2} />
            ) : (
              <Menu className="h-5 w-5" strokeWidth={2.2} />
            )}
          </button>
        </div>

        {/* Mobile hamburger drawer */}
        <AnimatePresence>
          {mobileMenuOpen ? (
            <motion.nav
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: CLIPPED_REVEAL_EASE }}
              aria-label="የስልክ ማውጫ"
              className="border-t border-[#C8994A]/25 bg-[#070707] px-6 py-5 text-[#F1EEE8] md:hidden"
            >
              <div className="flex flex-col gap-4">
                {NAV_LINKS.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={(event) => {
                      event.preventDefault();
                      handleNavJump(link.href);
                    }}
                    className="py-1 text-base font-bold text-[#F1EEE8] transition-colors hover:text-[#C8994A]"
                  >
                    {link.label}
                  </a>
                ))}
              </div>
            </motion.nav>
          ) : null}
        </AnimatePresence>
      </header>

      {/* Right-edge progress ruler updated directly via refs */}
      <aside
        ref={rulerRef}
        data-theme="light"
        aria-label="የገጽ እድገት መለኪያ"
        className="shema-ruler fixed right-2.5 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-end transition-opacity duration-200 md:flex lg:right-3.5"
      >
        <div
          className="relative flex flex-col justify-between"
          style={{ height: `${RULER_HEIGHT_PX}px` }}
        >
          {Array.from({ length: RULER_TICKS }).map((_, idx) => {
            const isMajor = idx % 5 === 0;
            return (
              <span
                key={idx}
                aria-hidden="true"
                className={`block h-px self-end ${
                  isMajor
                    ? 'shema-tick-major w-3.5'
                    : 'shema-tick-minor w-1.5'
                }`}
              />
            );
          })}

          {RULER_ANCHORS.map((ratio) => (
            <button
              key={ratio}
              type="button"
              onClick={() => handleJumpToRatio(ratio)}
              aria-label={`${Math.round(ratio * 100)}%`}
              style={{ top: `${ratio * 100}%` }}
              className="absolute -right-1 h-4 w-6 -translate-y-1/2 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C8994A]"
            />
          ))}

          <div
            ref={rulerMarkerRef}
            aria-hidden="true"
            className="pointer-events-none absolute right-0 top-0 -mt-[1px] h-[2px] w-5 bg-[#C8994A]"
          />
        </div>
      </aside>

      {/* Sticky 100dvh Canvas Stage */}
      <div
        ref={stageRef}
        className="sticky top-0 z-0 h-[100dvh] w-full overflow-hidden bg-white transition-colors duration-200"
      >
        <canvas
          ref={canvasRef}
          role="img"
          aria-label="ሸማ ባርበር"
          className="block h-full w-full"
        />

        {/* All 6 floating style cards pre-mounted once; toggled via transform/opacity refs (zero scroll re-renders) */}
        {BARBERSHOP_STYLES.map((styleItem, idx) => (
          <div
            key={styleItem.id}
            ref={(el) => {
              floatingCardRefs.current[idx] = el;
            }}
            aria-hidden="true"
            style={{
              opacity: 0,
              pointerEvents: 'none',
            }}
            className={`absolute z-30 bottom-20 inset-x-3 transition-[opacity,transform] duration-300 ease-out md:bottom-auto md:inset-x-auto md:top-[56%] md:w-[236px] lg:w-[272px] xl:w-[296px] ${
              styleItem.side === 'right'
                ? 'md:right-7 lg:right-9 xl:right-10'
                : 'md:left-4 lg:left-6 xl:left-8'
            }`}
          >
            <StyleCard
              styleItem={styleItem}
              variant="floating"
              onLearnMore={onLearnMoreStyle}
            />
          </div>
        ))}

        {/* Small scroll hint at the very bottom (only element over animation) */}
        <div
          ref={scrollCueRef}
          style={{
            opacity: 1,
            color: 'rgba(23, 17, 13, 0.82)',
          }}
          className="pointer-events-none absolute inset-x-0 bottom-[78px] z-20 flex flex-col items-center gap-1.5 text-[11px] font-bold tracking-[0.18em] transition-[opacity,transform,color] duration-200 md:bottom-5"
        >
          <div
            ref={scrollCueMouseRef}
            style={{ borderColor: 'rgba(23, 17, 13, 0.6)' }}
            className="flex h-[30px] w-[20px] items-start justify-center rounded-full border-[1.5px] pt-1.5 transition-colors duration-200"
          >
            <span
              ref={scrollCueDotRef}
              style={{ backgroundColor: '#17110D' }}
              className="shema-mouse-dot h-1.5 w-1 rounded-full transition-colors duration-200"
            />
          </div>
          <span>ይሸብልሉ</span>
        </div>
      </div>

      {/* 900dvh scroll track spacer */}
      <div
        aria-hidden="true"
        className="pointer-events-none h-[900dvh] w-full"
      />

      {/* Full-width SQUARE solid black #070707 sheet sliding up over the pinned last frame */}
      <div
        ref={sheetRef}
        className="relative z-20 -mt-[100dvh] w-full overflow-x-clip rounded-none bg-[#070707] text-[#F1EEE8]"
      >
        {children}
      </div>
    </div>
  );
}
