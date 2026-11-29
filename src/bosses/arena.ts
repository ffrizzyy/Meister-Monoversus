export type ArenaEvent = "lock" | "release";

export class BossArena {
  private _locked = false;
  private readonly events: ArenaEvent[] = [];

  get locked(): boolean {
    return this._locked;
  }

  lock(left: number, right: number): void {
    if (this._locked) return;
    this.left = left;
    this.right = right;
    this._locked = true;
    this.events.push("lock");
  }

  release(): void {
    if (!this._locked) return;
    this._locked = false;
    this.events.push("release");
  }

  left = 0;
  right = 384;

  clamp(x: number): number {
    return this._locked ? Math.max(this.left, Math.min(this.right, x)) : x;
  }

  drainEvents(): ArenaEvent[] {
    return this.events.splice(0);
  }
}
