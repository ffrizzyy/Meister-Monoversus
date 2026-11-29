export const METER_MAX = 100;

export function addMeter(current: number, amount: number): number {
  return clampMeter(current + amount);
}

export function spendMeter(current: number, amount: number): number {
  return clampMeter(current - amount);
}

export function clampMeter(value: number): number {
  return Math.min(METER_MAX, Math.max(0, value));
}
