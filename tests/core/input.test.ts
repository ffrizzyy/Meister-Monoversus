import { describe, expect, it } from "vitest";
import { KEY_BINDINGS } from "../../src/data/bindings";
import { InputBuffer, InputSampler } from "../../src/core/input";

describe("Keyboard bindings", () => {
  it("uses Space and Shift for player-one jump and crouch", () => {
    expect(KEY_BINDINGS[0].jump).toEqual([32]);
    expect(KEY_BINDINGS[0].crouch).toEqual([16]);
  });
});

describe("InputBuffer", () => {
  it("accepts a press through frame N+6 and rejects it at N+7", () => {
    const buffer = new InputBuffer();
    buffer.push("special", 10, "forward");
    expect(buffer.consume("special", 16)).toBe(true);
    expect(buffer.consume("special", 16)).toBe(false);

    buffer.push("special", 10);
    expect(buffer.consume("special", 17)).toBe(false);
  });

  it("retains the direction captured at press time", () => {
    const buffer = new InputBuffer();
    buffer.push("special", 4, "down");
    expect(buffer.direction("special")).toBe("down");
  });
});

describe("InputSampler", () => {
  it("reports held, pressed, and released actions once per step", () => {
    const sampler = new InputSampler([0]);
    sampler.set(0, new Set(["right", "light"]));
    expect([...sampler.sample(0).pressed]).toEqual(["right", "light"]);
    sampler.endStep();
    expect(sampler.sample(0).pressed.size).toBe(0);
    sampler.set(0, new Set(["right"]));
    expect([...sampler.sample(0).released]).toEqual(["light"]);
  });
});
