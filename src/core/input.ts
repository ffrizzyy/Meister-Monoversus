import { INPUT_BUFFER_FRAMES } from "./constants";

export type Action = "left" | "right" | "jump" | "crouch" | "light" | "heavy" | "special" | "shoot" | "super" | "pause";
export type DirectionModifier = "neutral" | "forward" | "down";
export type PlayerIndex = 0 | 1;

export interface InputSnapshot {
  held: ReadonlySet<Action>;
  pressed: ReadonlySet<Action>;
  released: ReadonlySet<Action>;
}

interface BufferedPress {
  frame: number;
  direction: DirectionModifier;
}

export class InputBuffer {
  private readonly presses = new Map<Action, BufferedPress>();

  push(action: Action, frame: number, direction: DirectionModifier = "neutral"): void {
    this.presses.set(action, { frame, direction });
  }

  canConsume(action: Action, frame: number): boolean {
    const press = this.presses.get(action);
    return Boolean(press && frame <= press.frame + INPUT_BUFFER_FRAMES);
  }

  consume(action: Action, frame: number): boolean {
    const press = this.presses.get(action);
    if (!press || frame > press.frame + INPUT_BUFFER_FRAMES) {
      this.presses.delete(action);
      return false;
    }
    this.presses.delete(action);
    return true;
  }

  direction(action: Action): DirectionModifier {
    return this.presses.get(action)?.direction ?? "neutral";
  }

  clear(): void {
    this.presses.clear();
  }
}

export class InputSampler {
  private readonly held = new Map<PlayerIndex, Set<Action>>();
  private readonly pressed = new Map<PlayerIndex, Set<Action>>();
  private readonly released = new Map<PlayerIndex, Set<Action>>();

  constructor(players: readonly PlayerIndex[] = [0, 1]) {
    for (const player of players) {
      this.held.set(player, new Set());
      this.pressed.set(player, new Set());
      this.released.set(player, new Set());
    }
  }

  set(player: PlayerIndex, actions: ReadonlySet<Action>): void {
    const previous = this.held.get(player) ?? new Set<Action>();
    for (const action of previous) {
      if (!actions.has(action)) this.released.get(player)?.add(action);
    }
    for (const action of actions) {
      if (!previous.has(action)) this.pressed.get(player)?.add(action);
    }
    this.held.set(player, new Set(actions));
  }

  apply(player: PlayerIndex, snapshot: InputSnapshot): void {
    this.held.set(player, new Set(snapshot.held));
    this.pressed.set(player, new Set(snapshot.pressed));
    this.released.set(player, new Set(snapshot.released));
  }

  sample(player: PlayerIndex): InputSnapshot {
    return {
      held: this.held.get(player) ?? new Set<Action>(),
      pressed: this.pressed.get(player) ?? new Set<Action>(),
      released: this.released.get(player) ?? new Set<Action>(),
    };
  }

  endStep(): void {
    for (const actions of this.pressed.values()) actions.clear();
    for (const actions of this.released.values()) actions.clear();
  }
}
