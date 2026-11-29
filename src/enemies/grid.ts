import type { LiteCombatant } from "../combat/lite";

export class SpatialGrid {
  private readonly buckets: LiteCombatant[][];
  private readonly occupied: number[] = [];

  constructor(
    readonly bucketSize = 24,
    readonly bucketCount = 64,
  ) {
    this.buckets = Array.from({ length: bucketCount }, () => []);
  }

  private index(x: number): number {
    return Math.max(0, Math.min(this.bucketCount - 1, Math.floor(x / this.bucketSize)));
  }

  clear(): void {
    for (const index of this.occupied) this.buckets[index]!.length = 0;
    this.occupied.length = 0;
  }

  rebuild(aliens: readonly LiteCombatant[]): void {
    this.clear();
    for (const alien of aliens) {
      if (!alien.active || alien.dead) continue;
      const index = this.index(alien.x);
      const bucket = this.buckets[index]!;
      if (bucket.length === 0) this.occupied.push(index);
      bucket.push(alien);
    }
  }

  query(x: number, radius: number, visitor: (alien: LiteCombatant) => void): void {
    const min = this.index(x - radius);
    const max = this.index(x + radius);
    for (let index = min; index <= max; index += 1) {
      const bucket = this.buckets[index];
      if (!bucket) continue;
      for (const alien of bucket) {
        if (Math.abs(alien.x - x) <= radius) visitor(alien);
      }
    }
  }
}
