import { describe, expect, it } from "vitest";
import { canTransition, STATE_TRANSITIONS, type CombatState } from "../../src/combat/states";

describe("combat state machine", () => {
  it("allows every transition declared in the table", () => {
    for (const from of Object.keys(STATE_TRANSITIONS) as CombatState[]) {
      for (const to of STATE_TRANSITIONS[from]) expect(canTransition(from, to)).toBe(true);
    }
  });

  it("rejects undeclared transitions", () => {
    expect(canTransition("dead", "idle")).toBe(false);
    expect(canTransition("knockdown", "attack")).toBe(false);
    expect(canTransition("jumpUp", "walk")).toBe(false);
  });
});
