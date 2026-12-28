export const DESKTOP_FRAME_COUNT = 240;
export const MOBILE_FRAME_COUNT = 180;
export const FIRST_TIME_SEC = 0;
export const LAST_TIME_SEC = 179 / 12; // 14.916666... -> "14.92"
export const MOBILE_BREAKPOINT = 760;

export function getFrameCount(isMobile: boolean): number {
  return isMobile ? MOBILE_FRAME_COUNT : DESKTOP_FRAME_COUNT;
}

export function getFrameTimestamp(index: number, count: number): string {
  const safeCount = Math.max(2, count);
  const clamped = Math.min(Math.max(index, 0), safeCount - 1);
  const t =
    FIRST_TIME_SEC + (clamped / (safeCount - 1)) * (LAST_TIME_SEC - FIRST_TIME_SEC);
  return t.toFixed(2);
}

export function getFrameUrl(
  index: number,
  count: number,
  isMobile: boolean
): string {
  const t = getFrameTimestamp(index, count);
  if (isMobile) {
    return `https://res.cloudinary.com/bfeayeay/video/upload/so_${t},c_crop,w_864,h_1080,x_528,y_0/c_scale,w_540/q_auto:eco/v1798194335/barbershop_final.webp`;
  }
  return `https://res.cloudinary.com/bfeayeay/video/upload/so_${t},w_1280,q_auto/v1798194335/barbershop_final.webp`;
}

export function isLightProgress(progress: number): boolean {
  const clamped = Math.min(Math.max(progress, 0), 1);
  const frame180 = Math.round(clamped * (MOBILE_FRAME_COUNT - 1)) + 1;
  return frame180 <= 36 || frame180 >= 165;
}
