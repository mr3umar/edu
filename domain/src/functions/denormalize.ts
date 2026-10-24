
/**
 * Denormalizes coordinates back to pixel values
 */
export function denormalize(min_x: number, min_y: number, max_x: number, max_y: number, w: number, h: number) {
  return {
    x: Math.round((min_x / 1000) * w),
    y: Math.round((min_y / 1000) * h),
    width: Math.round(((max_x - min_x) / 1000) * w),
    height: Math.round(((max_y - min_y) / 1000) * h),
  };
}
export function denormalize2(min_x: number, min_y: number, w: number, h: number) {
  return {
    x: Math.round((min_x / 1000) * w),
    y: Math.round((min_y / 1000) * h),
  };
}

export const IMG_W = 637;
export const IMG_H = 821;