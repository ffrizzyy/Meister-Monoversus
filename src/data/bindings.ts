import type { Action, PlayerIndex } from "../core/input";

export type KeyBindings = Readonly<Record<Action, readonly number[]>>;

export const KEY_BINDINGS: Readonly<Record<PlayerIndex, KeyBindings>> = {
  0: {
    left: [65],
    right: [68],
    jump: [32],
    crouch: [16],
    light: [74],
    heavy: [75],
    special: [76],
    shoot: [85],
    super: [73],
    pause: [27],
  },
  1: {
    left: [37],
    right: [39],
    jump: [38],
    crouch: [40],
    light: [97],
    heavy: [98],
    special: [99],
    shoot: [100],
    super: [101],
    pause: [13],
  },
};
