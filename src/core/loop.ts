export interface Clock {
  readonly frame: number;
  step(): void;
}

export class FixedStepClock implements Clock {
  private accumulator = 0;
  private _frame = 0;

  constructor(
    private readonly onStep: (frame: number) => void,
    private readonly stepMs = 1000 / 60,
    private readonly maxSteps = 5,
  ) {}

  get frame(): number {
    return this._frame;
  }

  step(): void {
    this._frame += 1;
    this.onStep(this._frame);
  }

  advance(deltaMs: number): number {
    this.accumulator += Math.max(0, deltaMs);
    let steps = 0;
    while (this.accumulator + 0.000001 >= this.stepMs && steps < this.maxSteps) {
      this.accumulator -= this.stepMs;
      this.step();
      steps += 1;
    }
    if (steps === this.maxSteps && this.accumulator >= this.stepMs) {
      this.accumulator %= this.stepMs;
    }
    return steps;
  }

  reset(): void {
    this.accumulator = 0;
    this._frame = 0;
  }
}
