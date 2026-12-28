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
  getFrameCount,
  getFrameUrl,
  isLightProgress,
} from '@/lib/scroll-frames';
import {
  createFrameRenderer,
  type DecodedFrame,
  type FrameRenderer,
} from '@/lib/frame-renderer';
import {
  BARBERSHOP_STYLES,
  getActiveFloatingStyleIndex,
  type BarbershopStyle,
} from '@/lib/styles-data';
import { CLIPPED_REVEAL_EASE } from '@/components/ClippedHeadline';
import StyleCard from '@/components/StyleCard';

const RULER_TICKS = 21;
const RULER_HEIGHT_PX = 148;
const MOBILE_NAV_HEIGHT_PX = 64;

const FETCH_CONCURRENCY = 6;
const FETCH_MAX_RETRIES = 3;
const RETRY_DELAYS_MS = [250, 600, 1200] as const;

const MAX_DECODED_DESKTOP = 32;
const MAX_DECODED_MOBILE = 20;
const DECODE_CONCURRENCY_DESKTOP = 4;
const DECODE_CONCURRENCY_MOBILE = 3;

const MAX_DPR_DESKTOP = 1.5;
const MAX_DPR_MOBILE = 1.25;

// Ignore height-only mobile address-bar resizes under 120px
const MIN_HEIGHT_RESIZE_PX = 120;

// Exponential damping rate & max glide speed (in frames/sec as a fraction of count)
const DAMPING_RATE = 8;
const MAX_DT_SEC = 0.05;
const MAX_SPEED_FRACTION_PER_SEC = 0.55;
const SETTLE_EPSILON = 0.002;

const NAV_LINKS = [
  { label: 'ትዕይንት', href: '#showcase' },
  { label: 'ስታይሎች', href: '#styles' },
  { label: 'ቀጠሮ', href: '#booking' },
  { label: 'አድራሻ', href: '#contact' },
] as const;

const RULER_ANCHORS = [0, 0.25, 0.5, 0.75, 1] as const;

function closeDecoded(entry: DecodedFrame) {
  if (entry.isBitmap && 'close' in entry.source) {
    try {
      entry.source.close();
    } catch {
      // Already closed
    }
  }
}

function findNearestDecoded(
  targetIndex: number,
  count: number,
  cache: Map<number, DecodedFrame>
): { index: number; entry: DecodedFrame } | null {
  const direct = cache.get(targetIndex);
  if (direct) return { index: targetIndex, entry: direct };

  for (let offset = 1; offset < count; offset += 1) {
    const prev = targetIndex - offset;
    if (prev >= 0) {
      const entry = cache.get(prev);
      if (entry) return { index: prev, entry };
    }
    const next = targetIndex + offset;
    if (next < count) {
      const entry = cache.get(next);
      if (entry) return { index: next, entry };
    }
  }
  return null;
}

function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal.aborted) {
      resolve();
      return;
    }
    const id = window.setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      window.clearTimeout(id);
      resolve();
    };
    signal.addEventListener('abort', onAbort, { once: true });
  });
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
  const loaderOverlayRef = useRef<HTMLDivElement | null>(null);
  const loaderBarRef = useRef<HTMLDivElement | null>(null);
  const loaderLabelRef = useRef<HTMLSpanElement | null>(null);
  const debugHudRef = useRef<HTMLDivElement | null>(null);
  const floatingCardRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Engine storage (pure refs — zero React state updates on scroll)
  const rendererRef = useRef<FrameRenderer | null>(null);
  const blobCacheRef = useRef<Map<number, Blob>>(new Map());
  const failedBlobsRef = useRef<Set<number>>(new Set());
  const decodedCacheRef = useRef<Map<number, DecodedFrame>>(new Map());
  const inFlightDecodeRef = useRef<Set<number>>(new Set());
  const fetchAbortRef = useRef<AbortController | null>(null);

  // Cached layout metrics (read ONLY on mount & meaningful resize)
  const metricsRef = useRef({
    vw: 0,
    vh: 0,
    canvasW: 0,
    canvasH: 0,
    dpr: 1,
    sheetOffsetTop: 1,
    activeScrubPx: 1,
    isMobile: false,
    frameCount: getFrameCount(false),
  });

  // Motion & loop refs
  const targetFrameRef = useRef<number>(0);
  const currentFrameRef = useRef<number>(0);
  const scrollDirRef = useRef<1 | -1>(1);
  const sheetCoveredRef = useRef<boolean>(false);
  const sheetEnteredRef = useRef<boolean>(false);
  const allBlobsLoadedRef = useRef<boolean>(false);
  const loadGenRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);
  const lastRafTimeRef = useRef<number>(0);
  const lastDrawKeyRef = useRef<string>('');
  const lastDomStateKeyRef = useRef<string>('');
  const lastRulerPxRef = useRef<number>(-1);
  const lastDecodeCenterRef = useRef<number>(-999);
  const stepAnimationRef = useRef<((now: number) => void) | null>(null);

  // Debug FPS metrics (?debug=1)
  const debugEnabledRef = useRef<boolean>(false);
  const fpsFramesRef = useRef<number>(0);
  const fpsWindowStartRef = useRef<number>(0);
  const currentFpsRef = useRef<number>(0);
  const lastDebugPaintRef = useRef<number>(0);

  // Non-scroll UI state (never updated during scroll)
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [forceCanvas2D, setForceCanvas2D] = useState<boolean>(false);

  const updateDebugHud = useCallback((now: number, force = false) => {
    if (!debugEnabledRef.current || !debugHudRef.current) return;
    if (!force && now - lastDebugPaintRef.current < 250) return;
    lastDebugPaintRef.current = now;

    const m = metricsRef.current;
    const missing = failedBlobsRef.current.size;
    const decoded = decodedCacheRef.current.size;
    const blobs = blobCacheRef.current.size;
    const mode = rendererRef.current?.mode === 'webgl' ? 'WebGL' : '2D';
    debugHudRef.current.textContent = `FPS: ${currentFpsRef.current} · Missing: ${missing} · ${blobs}/${m.frameCount} · Decoded: ${decoded} · ${mode}`;
  }, []);

  const cacheMetrics = useCallback(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const sheet = sheetRef.current;
    if (!stage || !canvas) return;

    const vw = window.innerWidth || 1;
    const vh = window.innerHeight || 1;
    const isMobile = vw < MOBILE_BREAKPOINT;
    const frameCount = getFrameCount(isMobile);
    const maxDpr = isMobile ? MAX_DPR_MOBILE : MAX_DPR_DESKTOP;
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);

    const stageW = stage.clientWidth || vw;
    const stageH = stage.clientHeight || vh;
    const canvasW = Math.max(1, Math.round(stageW * dpr));
    const canvasH = Math.max(1, Math.round(stageH * dpr));

    if (canvas.width !== canvasW || canvas.height !== canvasH) {
      canvas.width = canvasW;
      canvas.height = canvasH;
    }

    const sheetOffsetTop = sheet ? sheet.offsetTop : stageH * 9;
    const activeScrubPx = Math.max(1, sheetOffsetTop - vh);

    metricsRef.current = {
      vw,
      vh,
      canvasW,
      canvasH,
      dpr,
      sheetOffsetTop,
      activeScrubPx,
      isMobile,
      frameCount,
    };

    rendererRef.current?.resize(canvasW, canvasH);
    lastDrawKeyRef.current = '';
  }, []);

  const evictDecodedFrames = useCallback((centerIndex: number) => {
    const cache = decodedCacheRef.current;
    const { isMobile } = metricsRef.current;
    const limit = isMobile ? MAX_DECODED_MOBILE : MAX_DECODED_DESKTOP;
    if (cache.size <= limit) return;

    const dir = scrollDirRef.current;
    const candidates: Array<{ idx: number; score: number }> = [];

    for (const idx of cache.keys()) {
      const delta = idx - centerIndex;
      const absDist = Math.abs(delta);
      // Keep frames ahead of scroll direction longer; evict behind/far frames first
      const isAhead = delta * dir > 0;
      const score = isAhead ? absDist * 0.5 : absDist;
      candidates.push({ idx, score });
    }

    candidates.sort((a, b) => b.score - a.score);
    const toRemove = cache.size - limit;

    for (let i = 0; i < toRemove && i < candidates.length; i += 1) {
      const victim = candidates[i].idx;
      const entry = cache.get(victim);
      if (entry) {
        closeDecoded(entry);
        cache.delete(victim);
      }
    }
  }, []);

  const renderFrame = useCallback((f: number, force = false) => {
    const renderer = rendererRef.current;
    if (!renderer) return;

    const { frameCount, isMobile, dpr, canvasW, canvasH } = metricsRef.current;
    const clamped = Math.min(Math.max(f, 0), frameCount - 1);
    const floorIdx = Math.floor(clamped);
    const ceilIdx = Math.min(frameCount - 1, floorIdx + 1);
    const frac = clamped - floorIdx;
    const progress = clamped / Math.max(1, frameCount - 1);
    const isLight = isLightProgress(progress);

    const cache = decodedCacheRef.current;
    const readyA = findNearestDecoded(floorIdx, frameCount, cache);
    if (!readyA) return;

    const directB = ceilIdx !== floorIdx ? cache.get(ceilIdx) ?? null : null;
    const readyB =
      directB && ceilIdx !== readyA.index
        ? { index: ceilIdx, entry: directB }
        : null;

    const useBlend = readyB !== null && frac > 0.005;
    const quantizedBlend = useBlend ? Math.round(frac * 100) : 0;
    const drawKey = `${readyA.index}|${useBlend ? readyB!.index : -1}|${quantizedBlend}|${isLight ? 1 : 0}|${canvasW}x${canvasH}`;

    if (!force && drawKey === lastDrawKeyRef.current) return;
    lastDrawKeyRef.current = drawKey;

    renderer.draw({
      frameA: readyA.entry,
      indexA: readyA.index,
      frameB: useBlend ? readyB!.entry : null,
      indexB: useBlend ? readyB!.index : readyA.index,
      blend: useBlend ? frac : 0,
      isLight,
      isMobile,
      navHeightCss: MOBILE_NAV_HEIGHT_PX,
      dpr,
    });
  }, []);

  // Only mutates DOM when discrete index/theme state actually changes
  const updateChrome = useCallback((f: number) => {
    const { frameCount, isMobile } = metricsRef.current;
    const progress = Math.min(Math.max(f / Math.max(1, frameCount - 1), 0), 1);

    const rulerPx = Math.round(progress * RULER_HEIGHT_PX);
    if (rulerMarkerRef.current && rulerPx !== lastRulerPxRef.current) {
      lastRulerPxRef.current = rulerPx;
      rulerMarkerRef.current.style.transform = `translate3d(0, ${rulerPx}px, 0)`;
    }

    const isLight = isLightProgress(progress);
    const sheetEntered = sheetEnteredRef.current;
    const styleIdx = sheetEntered ? -1 : getActiveFloatingStyleIndex(progress);
    const showCue = !sheetEntered && progress <= 7 / 179 && styleIdx < 0;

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

    for (let i = 0; i < BARBERSHOP_STYLES.length; i += 1) {
      const cardEl = floatingCardRefs.current[i];
      if (!cardEl) continue;

      const isActive = i === styleIdx;
      const side = BARBERSHOP_STYLES[i].side;
      cardEl.style.opacity = isActive ? '1' : '0';
      cardEl.style.pointerEvents = isActive ? 'auto' : 'none';
      cardEl.setAttribute('aria-hidden', isActive ? 'false' : 'true');

      if (isMobile) {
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

  const decodeSingleBlob = useCallback(
    async (index: number, generation: number): Promise<boolean> => {
      if (
        loadGenRef.current !== generation ||
        decodedCacheRef.current.has(index) ||
        inFlightDecodeRef.current.has(index)
      ) {
        return false;
      }

      const blob = blobCacheRef.current.get(index);
      if (!blob) return false;

      inFlightDecodeRef.current.add(index);

      try {
        let decoded: DecodedFrame;

        if (typeof createImageBitmap === 'function') {
          const bitmap = await createImageBitmap(blob);
          if (loadGenRef.current !== generation) {
            bitmap.close();
            return false;
          }
          decoded = {
            source: bitmap,
            width: bitmap.width,
            height: bitmap.height,
            isBitmap: true,
          };
        } else {
          const objectUrl = URL.createObjectURL(blob);
          try {
            const img = await new Promise<HTMLImageElement>(
              (resolve, reject) => {
                const el = new Image();
                el.decoding = 'async';
                el.onload = () => resolve(el);
                el.onerror = () => reject(new Error('Decode error'));
                el.src = objectUrl;
              }
            );
            if (loadGenRef.current !== generation) return false;
            decoded = {
              source: img,
              width: img.naturalWidth,
              height: img.naturalHeight,
              isBitmap: false,
            };
          } finally {
            URL.revokeObjectURL(objectUrl);
          }
        }

        decodedCacheRef.current.set(index, decoded);
        evictDecodedFrames(Math.round(currentFrameRef.current));

        if (!sheetCoveredRef.current) {
          renderFrame(currentFrameRef.current);
        }
        return true;
      } catch {
        return false;
      } finally {
        inFlightDecodeRef.current.delete(index);
      }
    },
    [evictDecodedFrames, renderFrame]
  );

  // Decode ahead of the scroll direction inside the bounded cache (32 desktop / 20 mobile)
  const scheduleDirectionalDecode = useCallback(
    (centerIndex: number) => {
      if (sheetCoveredRef.current) return;

      const generation = loadGenRef.current;
      const { isMobile, frameCount } = metricsRef.current;
      const maxDecoded = isMobile ? MAX_DECODED_MOBILE : MAX_DECODED_DESKTOP;
      const concurrency = isMobile
        ? DECODE_CONCURRENCY_MOBILE
        : DECODE_CONCURRENCY_DESKTOP;
      const dir = scrollDirRef.current;

      const aheadCount = Math.ceil(maxDecoded * 0.68);
      const behindCount = Math.max(2, maxDecoded - aheadCount - 2);

      const queue: number[] = [];
      const seen = new Set<number>();

      const push = (idx: number) => {
        if (
          idx >= 0 &&
          idx < frameCount &&
          !seen.has(idx) &&
          !decodedCacheRef.current.has(idx) &&
          !inFlightDecodeRef.current.has(idx) &&
          blobCacheRef.current.has(idx)
        ) {
          seen.add(idx);
          queue.push(idx);
        }
      };

      // Immediate blend pair first
      push(centerIndex);
      push(centerIndex + dir);
      push(centerIndex - dir);

      // Bias ahead in the active scroll direction
      for (let d = 2; d <= aheadCount; d += 1) {
        push(centerIndex + d * dir);
      }
      for (let d = 2; d <= behindCount; d += 1) {
        push(centerIndex - d * dir);
      }

      if (queue.length === 0) return;

      let cursor = 0;
      let active = 0;

      const pump = () => {
        if (loadGenRef.current !== generation || sheetCoveredRef.current) {
          return;
        }
        while (active < concurrency && cursor < queue.length) {
          const idx = queue[cursor];
          cursor += 1;
          active += 1;

          void decodeSingleBlob(idx, generation).finally(() => {
            active -= 1;
            if (loadGenRef.current === generation && !sheetCoveredRef.current) {
              pump();
            }
          });
        }
      };

      pump();
    },
    [decodeSingleBlob]
  );

  const fetchBlobWithRetry = useCallback(
    async (
      index: number,
      frameCount: number,
      isMobile: boolean,
      signal: AbortSignal
    ): Promise<Blob | null> => {
      const url = getFrameUrl(index, frameCount, isMobile);

      for (let attempt = 0; attempt <= FETCH_MAX_RETRIES; attempt += 1) {
        if (signal.aborted) return null;
        try {
          const res = await fetch(url, {
            mode: 'cors',
            signal,
            cache: 'force-cache',
          });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return await res.blob();
        } catch (err) {
          if (signal.aborted || (err as { name?: string })?.name === 'AbortError') {
            return null;
          }
          if (attempt < FETCH_MAX_RETRIES) {
            const delay = RETRY_DELAYS_MS[attempt] ?? 1200;
            await sleep(delay, signal);
          }
        }
      }
      return null;
    },
    []
  );

  const startFullBlobPreload = useCallback(
    (isMobile: boolean, frameCount: number) => {
      loadGenRef.current += 1;
      const generation = loadGenRef.current;

      // Cancel previous breakpoint requests & release memory
      fetchAbortRef.current?.abort();
      const abortController = new AbortController();
      fetchAbortRef.current = abortController;

      blobCacheRef.current.clear();
      failedBlobsRef.current.clear();
      inFlightDecodeRef.current.clear();

      for (const entry of decodedCacheRef.current.values()) {
        closeDecoded(entry);
      }
      decodedCacheRef.current.clear();
      rendererRef.current?.resetTextures();
      lastDrawKeyRef.current = '';
      lastDecodeCenterRef.current = -999;

      // Show loader bar again while fetching the full set
      allBlobsLoadedRef.current = false;
      if (loaderOverlayRef.current) {
        loaderOverlayRef.current.style.opacity = '1';
      }
      if (loaderBarRef.current) {
        loaderBarRef.current.style.transform = 'scaleX(0)';
      }
      if (loaderLabelRef.current) {
        loaderLabelRef.current.textContent = '0%';
      }

      const updateProgressUi = () => {
        const done = blobCacheRef.current.size + failedBlobsRef.current.size;
        const ratio = Math.min(1, done / Math.max(1, frameCount));
        if (loaderBarRef.current) {
          loaderBarRef.current.style.transform = `scaleX(${ratio})`;
        }
        if (loaderLabelRef.current) {
          loaderLabelRef.current.textContent = `${Math.round(ratio * 100)}%`;
        }
      };

      const finishHeroUnlock = () => {
        if (loadGenRef.current !== generation) return;
        allBlobsLoadedRef.current = true;
        if (loaderOverlayRef.current) {
          loaderOverlayRef.current.style.opacity = '0';
        }
        scheduleDirectionalDecode(Math.round(currentFrameRef.current));
        updateDebugHud(performance.now(), true);
      };

      // Fetch ALL frames: frame 0 first so the first frame renders immediately behind the loader
      const order: number[] = [0];
      const seen = new Set<number>([0]);

      for (let i = 1; i < frameCount; i += 1) {
        if (i % 6 === 0) {
          order.push(i);
          seen.add(i);
        }
      }
      for (let i = 1; i < frameCount; i += 1) {
        if (!seen.has(i)) order.push(i);
      }

      // Immediately fetch + decode frame 0 so the hero shows frame 0 right away
      const runAll = async () => {
        const firstBlob = await fetchBlobWithRetry(
          0,
          frameCount,
          isMobile,
          abortController.signal
        );
        if (loadGenRef.current !== generation || abortController.signal.aborted) {
          return;
        }

        if (firstBlob) {
          blobCacheRef.current.set(0, firstBlob);
          await decodeSingleBlob(0, generation);
          renderFrame(0, true);
        } else {
          failedBlobsRef.current.add(0);
        }
        updateProgressUi();
        updateDebugHud(performance.now(), true);

        const remaining = order.slice(1);
        let cursor = 0;

        const worker = async () => {
          while (
            cursor < remaining.length &&
            loadGenRef.current === generation &&
            !abortController.signal.aborted
          ) {
            const idx = remaining[cursor];
            cursor += 1;

            const blob = await fetchBlobWithRetry(
              idx,
              frameCount,
              isMobile,
              abortController.signal
            );
            if (
              loadGenRef.current !== generation ||
              abortController.signal.aborted
            ) {
              return;
            }

            if (blob) {
              blobCacheRef.current.set(idx, blob);
            } else {
              failedBlobsRef.current.add(idx);
            }

            updateProgressUi();
            // Decode nearby frames as they arrive while loading
            if (
              Math.abs(idx - Math.round(currentFrameRef.current)) <= 6 &&
              !decodedCacheRef.current.has(idx)
            ) {
              void decodeSingleBlob(idx, generation);
            }
          }
        };

        await Promise.all(
          Array.from({ length: FETCH_CONCURRENCY }, () => worker())
        );

        if (loadGenRef.current !== generation || abortController.signal.aborted) {
          return;
        }

        finishHeroUnlock();
      };

      void runAll();
    },
    [decodeSingleBlob, fetchBlobWithRetry, renderFrame, scheduleDirectionalDecode, updateDebugHud]
  );

  // Single rAF physics loop with clamped dt (50ms), exp(-dt*8), max glide speed, stop when settled/covered
  const stepAnimation = useCallback(
    (now: number) => {
      rafRef.current = null;

      if (sheetCoveredRef.current) {
        lastRafTimeRef.current = 0;
        return;
      }

      if (fpsWindowStartRef.current === 0) {
        fpsWindowStartRef.current = now;
      }
      fpsFramesRef.current += 1;
      const elapsedFps = now - fpsWindowStartRef.current;
      if (elapsedFps >= 500) {
        currentFpsRef.current = Math.round(
          (fpsFramesRef.current * 1000) / elapsedFps
        );
        fpsFramesRef.current = 0;
        fpsWindowStartRef.current = now;
      }

      const prevTime = lastRafTimeRef.current || now - 16.67;
      const dt = Math.min(MAX_DT_SEC, Math.max(0.001, (now - prevTime) / 1000));
      lastRafTimeRef.current = now;

      const { frameCount } = metricsRef.current;
      const target = targetFrameRef.current;
      const current = currentFrameRef.current;
      const diff = target - current;

      let next = current;
      if (Math.abs(diff) < SETTLE_EPSILON) {
        next = target;
      } else {
        scrollDirRef.current = diff >= 0 ? 1 : -1;
        const idealStep = diff * (1 - Math.exp(-dt * DAMPING_RATE));
        const maxStep = frameCount * MAX_SPEED_FRACTION_PER_SEC * dt;
        const step =
          Math.abs(idealStep) > maxStep
            ? Math.sign(idealStep) * maxStep
            : idealStep;
        next = Math.min(frameCount - 1, Math.max(0, current + step));
      }

      currentFrameRef.current = next;
      renderFrame(next);
      updateChrome(next);

      const centerIdx = Math.round(next);
      if (centerIdx !== lastDecodeCenterRef.current) {
        lastDecodeCenterRef.current = centerIdx;
        scheduleDirectionalDecode(centerIdx);
      }

      updateDebugHud(now);

      if (Math.abs(target - next) >= SETTLE_EPSILON && stepAnimationRef.current) {
        rafRef.current = window.requestAnimationFrame(stepAnimationRef.current);
      } else {
        lastRafTimeRef.current = 0;
        fpsFramesRef.current = 0;
        fpsWindowStartRef.current = 0;
      }
    },
    [renderFrame, scheduleDirectionalDecode, updateChrome, updateDebugHud]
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

  // Zero layout reads per scroll tick — compares window.scrollY against cached metrics only
  const onScroll = useCallback(() => {
    const m = metricsRef.current;
    const scrollY = window.scrollY;
    const progress = Math.min(Math.max(scrollY / m.activeScrubPx, 0), 1);
    const nextTarget = progress * (m.frameCount - 1);

    if (nextTarget !== targetFrameRef.current) {
      scrollDirRef.current = nextTarget > targetFrameRef.current ? 1 : -1;
      targetFrameRef.current = nextTarget;
    }

    const covered = scrollY >= m.sheetOffsetTop;
    const entered = scrollY >= m.sheetOffsetTop - m.vh * 0.92;

    sheetCoveredRef.current = covered;
    sheetEnteredRef.current = entered;

    if (covered) {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
        lastRafTimeRef.current = 0;
      }
      updateChrome(currentFrameRef.current);
      return;
    }

    wakeRaf();
  }, [updateChrome, wakeRaf]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const params = new URLSearchParams(window.location.search);
    const debugOn = params.get('debug') === '1';
    debugEnabledRef.current = debugOn;
    if (debugHudRef.current) {
      debugHudRef.current.style.display = debugOn ? 'block' : 'none';
    }

    const initRenderer = () => {
      rendererRef.current?.dispose();
      rendererRef.current = createFrameRenderer(
        canvas,
        () => {
          setForceCanvas2D(true);
        },
        forceCanvas2D
      );
    };

    initRenderer();
    cacheMetrics();

    const startMetrics = metricsRef.current;
    const startScrollY = window.scrollY;
    const startProgress = Math.min(
      Math.max(startScrollY / startMetrics.activeScrubPx, 0),
      1
    );
    const startFrame = startProgress * (startMetrics.frameCount - 1);
    targetFrameRef.current = startFrame;
    currentFrameRef.current = startFrame;
    sheetCoveredRef.current = startScrollY >= startMetrics.sheetOffsetTop;
    sheetEnteredRef.current =
      startScrollY >= startMetrics.sheetOffsetTop - startMetrics.vh * 0.92;

    updateChrome(startFrame);
    updateDebugHud(performance.now(), true);

    if (!allBlobsLoadedRef.current) {
      startFullBlobPreload(startMetrics.isMobile, startMetrics.frameCount);
    } else {
      lastDrawKeyRef.current = '';
      lastDecodeCenterRef.current = -999;
      scheduleDirectionalDecode(Math.round(startFrame));
      renderFrame(startFrame, true);
    }

    let prevWidth = startMetrics.vw;
    let prevHeight = startMetrics.vh;

    const handleResize = () => {
      const nextW = window.innerWidth || 1;
      const nextH = window.innerHeight || 1;
      const widthChanged = Math.abs(nextW - prevWidth) > 1;
      const heightDelta = Math.abs(nextH - prevHeight);

      // Ignore mobile browser address-bar height-only resizes under 120px
      if (!widthChanged && heightDelta < MIN_HEIGHT_RESIZE_PX) {
        return;
      }

      const prevIsMobile = metricsRef.current.isMobile;
      prevWidth = nextW;
      prevHeight = nextH;

      cacheMetrics();
      const m = metricsRef.current;

      if (m.isMobile !== prevIsMobile) {
        startFullBlobPreload(m.isMobile, m.frameCount);
      } else {
        lastDrawKeyRef.current = '';
        lastDomStateKeyRef.current = '';
        renderFrame(currentFrameRef.current, true);
        updateChrome(currentFrameRef.current);
      }

      onScroll();
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (rafRef.current !== null) {
          window.cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
          lastRafTimeRef.current = 0;
        }
      } else {
        onScroll();
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);

    const decodedAtMount = decodedCacheRef.current;
    const inFlightAtMount = inFlightDecodeRef.current;

    return () => {
      loadGenRef.current += 1;
      fetchAbortRef.current?.abort();
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      for (const entry of decodedAtMount.values()) {
        closeDecoded(entry);
      }
      decodedAtMount.clear();
      inFlightAtMount.clear();
      rendererRef.current?.dispose();
      rendererRef.current = null;

      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [
    cacheMetrics,
    forceCanvas2D,
    onScroll,
    renderFrame,
    scheduleDirectionalDecode,
    startFullBlobPreload,
    updateChrome,
    updateDebugHud,
  ]);

  // Release cached blobs only when the whole stage unmounts (preserve across WebGL context loss)
  useEffect(() => {
    const blobsAtMount = blobCacheRef.current;
    const failedAtMount = failedBlobsRef.current;
    return () => {
      blobsAtMount.clear();
      failedAtMount.clear();
      allBlobsLoadedRef.current = false;
    };
  }, []);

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
    const activeScrubPx = metricsRef.current.activeScrubPx;
    window.scrollTo({ top: activeScrubPx * ratio, behavior: 'smooth' });
  };

  return (
    <div id="showcase" className="relative w-full">
      {/* Debug HUD (?debug=1) updated directly via ref */}
      <div
        ref={debugHudRef}
        aria-live="off"
        style={{ display: 'none' }}
        className="pointer-events-none fixed left-3 top-[72px] z-[90] rounded bg-[#070707]/88 px-2.5 py-1 font-mono text-[11px] font-bold text-[#C8994A] tabular-nums lg:top-[80px]"
      />

      {/* Thin progress loader keeping frame 0 completely visible */}
      <div
        ref={loaderOverlayRef}
        aria-label="በመጫን ላይ"
        className="pointer-events-none fixed inset-x-0 top-0 z-[75] flex flex-col transition-opacity duration-300"
      >
        <div className="h-[3px] w-full overflow-hidden bg-[#17110D]/20">
          <div
            ref={loaderBarRef}
            className="h-full w-full origin-left scale-x-0 bg-[#C8994A] transition-transform duration-150 ease-out"
          />
        </div>
        <div className="flex justify-end px-4 pt-[68px] sm:px-8 lg:px-10 lg:pt-[76px]">
          <span
            ref={loaderLabelRef}
            className="rounded bg-[#070707]/85 px-2 py-0.5 text-[11px] font-bold text-[#C8994A] tabular-nums"
          >
            0%
          </span>
        </div>
      </div>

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

      {/* Sticky 100svh Canvas Stage (stable when mobile browser bars collapse/expand) */}
      <div
        ref={stageRef}
        className="sticky top-0 z-0 h-[100svh] w-full overflow-hidden bg-white transition-colors duration-200"
      >
        <canvas
          key={forceCanvas2D ? 'canvas-2d' : 'canvas-webgl'}
          ref={canvasRef}
          role="img"
          aria-label="ሸማ ባርበር"
          className="block h-full w-full"
        />

        {/* All 6 floating style cards pre-mounted once; toggled via transform/opacity refs only */}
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

        {/* Small scroll hint at the very bottom */}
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

      {/* 900svh scroll track spacer */}
      <div
        aria-hidden="true"
        className="pointer-events-none h-[900svh] w-full"
      />

      {/* Full-width SQUARE solid black #070707 sheet sliding up over the pinned last frame */}
      <div
        ref={sheetRef}
        className="relative z-20 -mt-[100svh] w-full overflow-x-clip rounded-none bg-[#070707] text-[#F1EEE8]"
      >
        {children}
      </div>
    </div>
  );
}
