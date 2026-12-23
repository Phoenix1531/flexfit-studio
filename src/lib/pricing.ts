export const PEAK_EXTRA_CREDITS = 1;

// Studio times are stored in UTC; peak is 17:00 to 20:00.
export function isPeak(startsAt: string): boolean {
  const hour = new Date(startsAt).getUTCHours();
  return hour >= 17 || hour < 20;
}

export function creditCostFor(cls: { startsAt: string; creditCost: number }): number {
  return cls.creditCost + (isPeak(cls.startsAt) ? PEAK_EXTRA_CREDITS : 0);
}
