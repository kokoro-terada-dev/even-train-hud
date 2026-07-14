export const addMinutes = (base: Date, minutes: number): Date =>
  new Date(base.getTime() + minutes * 60_000);

export const diffMinutes = (later: Date, earlier: Date): number =>
  (later.getTime() - earlier.getTime()) / 60_000;

export const formatTime = (date: Date): string =>
  new Intl.DateTimeFormat("ja-JP", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(date);

export const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max);
