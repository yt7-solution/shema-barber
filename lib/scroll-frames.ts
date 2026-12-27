export const TOTAL_FRAMES = 180;
export const MOBILE_BREAKPOINT = 760;
export const KEYFRAME_STEP = 6;

export type SceneChapterId = 'opening' | 'chair' | 'style' | 'reveal';

export interface SceneChapter {
  id: SceneChapterId;
  headline: string;
  isLight: boolean;
  startFrame: number;
  endFrame: number;
}

export const SCENE_CHAPTERS: readonly SceneChapter[] = [
  {
    id: 'opening',
    headline: 'አዲስ መልክ ይጀምራል',
    isLight: true,
    startFrame: 1,
    endFrame: 36,
  },
  {
    id: 'chair',
    headline: 'ወንበሩ ላይ ይቀመጡ',
    isLight: false,
    startFrame: 37,
    endFrame: 84,
  },
  {
    id: 'style',
    headline: 'ስታይልዎን ይምረጡ',
    isLight: false,
    startFrame: 85,
    endFrame: 164,
  },
  {
    id: 'reveal',
    headline: 'አዲስ እርስዎ',
    isLight: true,
    startFrame: 165,
    endFrame: 180,
  },
] as const;

export function getFrameTimestamp(frame: number): string {
  const clamped = Math.min(Math.max(Math.round(frame), 1), TOTAL_FRAMES);
  return ((clamped - 1) / 12).toFixed(2);
}

export function getFrameUrl(frame: number, isMobile: boolean): string {
  const t = getFrameTimestamp(frame);
  if (isMobile) {
    return `https://res.cloudinary.com/bfeayeay/video/upload/so_${t},c_crop,w_864,h_1080,x_528,y_0/c_scale,w_540/q_auto:eco/v1798194335/barbershop_final.webp`;
  }
  return `https://res.cloudinary.com/bfeayeay/video/upload/so_${t},w_1280,q_auto/v1798194335/barbershop_final.webp`;
}

export function getChapterForFrame(frame: number): SceneChapter {
  if (frame <= 36) return SCENE_CHAPTERS[0];
  if (frame <= 84) return SCENE_CHAPTERS[1];
  if (frame <= 164) return SCENE_CHAPTERS[2];
  return SCENE_CHAPTERS[3];
}

export function isLightFrame(frame: number): boolean {
  return frame <= 36 || frame >= 165;
}

export function buildFrameLoadOrder(): {
  priority: number[];
  remainder: number[];
} {
  const prioritySet = new Set<number>();
  const priority: number[] = [];

  for (let frame = 1; frame <= TOTAL_FRAMES; frame += KEYFRAME_STEP) {
    priority.push(frame);
    prioritySet.add(frame);
  }

  if (!prioritySet.has(TOTAL_FRAMES)) {
    priority.push(TOTAL_FRAMES);
    prioritySet.add(TOTAL_FRAMES);
  }

  const remainder: number[] = [];
  for (let frame = 1; frame <= TOTAL_FRAMES; frame += 1) {
    if (!prioritySet.has(frame)) {
      remainder.push(frame);
    }
  }

  return { priority, remainder };
}

export function findNearestLoadedFrameIndex(
  targetIndex: number,
  frames: ReadonlyArray<HTMLImageElement | null>
): number {
  if (frames[targetIndex]) {
    return targetIndex;
  }

  for (let offset = 1; offset < TOTAL_FRAMES; offset += 1) {
    const prev = targetIndex - offset;
    if (prev >= 0 && frames[prev]) {
      return prev;
    }
    const next = targetIndex + offset;
    if (next < TOTAL_FRAMES && frames[next]) {
      return next;
    }
  }

  return -1;
}
