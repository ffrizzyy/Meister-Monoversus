import { createBoss } from "./factory";

export const zoner = createBoss({
  id: "void-warden",
  name: "Void Warden",
  title: "Rift Test Subject",
  template: "zoner",
  hp: 1020,
  color: 0x8f7bff,
  accent: 0x63d7ff,
  reward: 450,
  power: 1.45,
});
