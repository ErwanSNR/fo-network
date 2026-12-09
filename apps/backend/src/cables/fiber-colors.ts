// Standar 12 warna serat optik (TIA-598). Kalau lebih dari 12, warnanya berulang.
export const FIBER_COLORS = [
  'BLUE',
  'ORANGE',
  'GREEN',
  'BROWN',
  'SLATE',
  'WHITE',
  'RED',
  'BLACK',
  'YELLOW',
  'VIOLET',
  'ROSE',
  'AQUA',
] as const;

export const fiberColor = (n: number): string =>
  FIBER_COLORS[(n - 1) % FIBER_COLORS.length];
