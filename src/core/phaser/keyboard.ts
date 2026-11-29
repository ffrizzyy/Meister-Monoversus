import Phaser from "phaser";
import { KEY_BINDINGS } from "../../data/bindings";
import type { Action, InputSnapshot, PlayerIndex } from "../input";

export class KeyboardController {
  private readonly held = new Map<PlayerIndex, Set<Action>>();
  private readonly pressed = new Map<PlayerIndex, Set<Action>>();
  private readonly released = new Map<PlayerIndex, Set<Action>>();
  private readonly keyActions = new Map<number, Array<{ player: PlayerIndex; action: Action }>>();

  constructor(private readonly scene: Phaser.Scene) {
    for (const player of [0, 1] as const) {
      this.held.set(player, new Set());
      this.pressed.set(player, new Set());
      this.released.set(player, new Set());
      for (const action of Object.keys(KEY_BINDINGS[player]) as Action[]) {
        for (const key of KEY_BINDINGS[player][action]) {
          const entries = this.keyActions.get(key) ?? [];
          entries.push({ player, action });
          this.keyActions.set(key, entries);
        }
      }
    }
    scene.input.keyboard?.on("keydown", this.onKeyDown, this);
    scene.input.keyboard?.on("keyup", this.onKeyUp, this);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.destroy, this);
  }

  private onKeyDown(event: KeyboardEvent): void {
    if (event.repeat) return;
    for (const { player, action } of this.keyActions.get(event.keyCode) ?? []) {
      if (!this.held.get(player)?.has(action)) this.pressed.get(player)?.add(action);
      this.held.get(player)?.add(action);
    }
  }

  private onKeyUp(event: KeyboardEvent): void {
    for (const { player, action } of this.keyActions.get(event.keyCode) ?? []) {
      this.held.get(player)?.delete(action);
      this.released.get(player)?.add(action);
    }
  }

  takeSnapshot(player: PlayerIndex): InputSnapshot {
    return {
      held: new Set(this.held.get(player) ?? []),
      pressed: new Set(this.pressed.get(player) ?? []),
      released: new Set(this.released.get(player) ?? []),
    };
  }

  endStep(): void {
    for (const actions of this.pressed.values()) actions.clear();
    for (const actions of this.released.values()) actions.clear();
  }

  clear(): void {
    for (const actions of this.held.values()) actions.clear();
    this.endStep();
  }

  private destroy(): void {
    this.scene.input.keyboard?.off("keydown", this.onKeyDown, this);
    this.scene.input.keyboard?.off("keyup", this.onKeyUp, this);
    this.clear();
  }
}
