import { describe, expect, it } from "vitest";
import { SceneFlow } from "../../src/core/sceneFlow";

describe("SceneFlow", () => {
  it("accepts valid transitions and rejects invalid ones", () => {
    const flow = new SceneFlow();
    expect(flow.can("title")).toBe(true);
    flow.transition("title");
    flow.transition("char-select");
    flow.transition("stage-select");
    flow.transition("stage");
    expect(() => flow.transition("title")).toThrow(/Invalid scene transition/);
  });
});
