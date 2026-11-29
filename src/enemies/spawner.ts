export type SpawnSide = "left" | "right" | "both";
export type WaveTrigger = { type: "start" } | { type: "clear" } | { type: "time"; frames: number } | { type: "x"; x: number };

export interface WaveDef {
  trigger: WaveTrigger;
  type: string;
  count: number;
  side: SpawnSide;
  spacing: number;
  delay: number;
}

export interface WaveTable {
  id: string;
  waves: readonly WaveDef[];
}

export class WaveSpawner {
  private index = -1;
  private pending = 0;
  private remaining = 0;
  private spawnTimer = 0;
  private waitingForTrigger = true;
  private finished = false;

  constructor(
    readonly table: WaveTable,
    private readonly spawn: (type: string, side: "left" | "right") => boolean,
  ) {}

  get waveIndex(): number {
    return Math.max(0, this.index);
  }

  get currentWave(): WaveDef | null {
    return this.table.waves[this.index] ?? null;
  }

  get remainingInWave(): number {
    return this.remaining;
  }

  get complete(): boolean {
    return this.finished;
  }

  start(): void {
    if (this.index >= 0) return;
    this.activate(0);
  }

  startAt(index: number): void {
    this.activate(Math.max(0, index));
  }

  private activate(index: number): void {
    this.index = index;
    const wave = this.table.waves[index];
    if (!wave) {
      this.finished = true;
      return;
    }
    this.pending = wave.count;
    this.remaining = wave.count;
    this.spawnTimer = wave.delay;
    this.waitingForTrigger = false;
    if (wave.trigger.type === "start" || wave.trigger.type === "clear") return;
    this.waitingForTrigger = true;
  }

  private triggerReady(frame: number, playerX: number): boolean {
    const trigger = this.currentWave?.trigger;
    if (!trigger) return true;
    if (trigger.type === "start" || trigger.type === "clear") return true;
    if (trigger.type === "time") return frame >= trigger.frames;
    return playerX >= trigger.x;
  }

  update(frame: number, playerX: number): void {
    if (this.finished) return;
    if (this.index < 0) this.start();
    if (this.waitingForTrigger) {
      if (!this.triggerReady(frame, playerX)) return;
      this.waitingForTrigger = false;
    }
    const wave = this.currentWave;
    if (!wave) return;
    if (this.pending > 0) {
      if (this.spawnTimer > 0) {
        this.spawnTimer -= 1;
        return;
      }
      const side = wave.side === "both" ? (this.pending % 2 === 0 ? "left" : "right") : wave.side;
      if (this.spawn(wave.type, side)) {
        this.pending -= 1;
        this.spawnTimer = wave.spacing;
      }
      return;
    }
    if (this.remaining > 0) return;
    if (this.index + 1 >= this.table.waves.length) {
      this.finished = true;
      return;
    }
    this.activate(this.index + 1);
  }

  onKill(): void {
    if (this.index >= 0 && this.remaining > 0) this.remaining -= 1;
  }
}
