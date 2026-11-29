export type CombatState = "idle" | "walk" | "jumpUp" | "jumpDown" | "crouch" | "attack" | "hitstun" | "airHitstun" | "knockdown" | "getUp" | "dead";

export const STATE_TRANSITIONS: Readonly<Record<CombatState, readonly CombatState[]>> = {
  idle: ["walk", "jumpUp", "crouch", "attack", "hitstun", "airHitstun", "knockdown", "dead"],
  walk: ["idle", "jumpUp", "crouch", "attack", "hitstun", "airHitstun", "knockdown", "dead"],
  jumpUp: ["jumpDown", "attack", "airHitstun", "dead"],
  jumpDown: ["idle", "attack", "airHitstun", "dead"],
  crouch: ["idle", "walk", "jumpUp", "attack", "hitstun", "knockdown", "dead"],
  attack: ["idle", "walk", "crouch", "hitstun", "airHitstun", "knockdown", "dead"],
  hitstun: ["idle", "walk", "crouch", "attack", "airHitstun", "knockdown", "dead"],
  airHitstun: ["knockdown", "dead"],
  knockdown: ["getUp", "dead"],
  getUp: ["idle", "walk", "crouch", "attack", "dead"],
  dead: [],
};

export type LiteState = "idle" | "walk" | "attack" | "hitstun" | "knockdown" | "dead";

export function canTransition(from: CombatState, to: CombatState): boolean {
  return from === to || STATE_TRANSITIONS[from].includes(to);
}
