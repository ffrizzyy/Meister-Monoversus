export type SceneId = "boot" | "title" | "char-select" | "stage-select" | "stage" | "results" | "shop" | "ending" | "training" | "boss-test" | "stress";

const transitions: Record<SceneId, readonly SceneId[]> = {
  boot: ["title"],
  title: ["char-select", "stage-select", "training", "boss-test", "stress"],
  "char-select": ["stage-select", "title"],
  "stage-select": ["char-select", "stage", "title"],
  stage: ["results", "shop", "stage-select", "ending"],
  results: ["shop", "stage-select", "ending"],
  shop: ["stage-select", "char-select", "title"],
  ending: ["title", "stage-select"],
  training: ["title", "char-select"],
  "boss-test": ["title", "char-select"],
  stress: ["title"],
};

export class SceneFlow {
  private current: SceneId = "boot";

  constructor(initial: SceneId = "boot") {
    this.current = initial;
  }

  get scene(): SceneId {
    return this.current;
  }

  can(next: SceneId): boolean {
    return transitions[this.current].includes(next);
  }

  transition(next: SceneId): void {
    if (!this.can(next)) throw new Error(`Invalid scene transition: ${this.current} -> ${next}`);
    this.current = next;
  }
}
