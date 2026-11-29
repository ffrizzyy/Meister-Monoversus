export interface Pool<T> {
  acquire(): T | null;
  release(item: T): void;
  readonly active: number;
  readonly capacity: number;
}

export class FixedPool<T> implements Pool<T> {
  private readonly free: T[] = [];
  private _active = 0;

  constructor(
    readonly capacity: number,
    factory: () => T,
    private readonly reset: (item: T) => void = () => undefined,
  ) {
    if (!Number.isInteger(capacity) || capacity < 0) throw new Error("Pool capacity must be a non-negative integer");
    for (let index = 0; index < capacity; index += 1) this.free.push(factory());
  }

  get active(): number {
    return this._active;
  }

  acquire(): T | null {
    const item = this.free.pop();
    if (item === undefined) return null;
    this.reset(item);
    this._active += 1;
    return item;
  }

  release(item: T): void {
    this.free.push(item);
    this._active -= 1;
  }
}
