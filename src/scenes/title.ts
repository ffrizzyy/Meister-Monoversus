import Phaser from "phaser";
import { sessionFromRegistry, type GameSession } from "../core/phaser/session";
import type { SceneId } from "../core/sceneFlow";
import { FIGHTERS } from "../data/fighters";
import { createGameTextures } from "../presentation/sprites";
import { bar, panel as basePanel, setHover, text as baseText } from "../ui/helpers";
import { COLORS } from "../ui/theme";
import { unlockedFighters } from "../roster/unlock";

const MENU = [
  { label: "CAMPAIGN", target: "char-select" },
  { label: "STAGE SELECT", target: "stage-select" },
  { label: "TRAINING", target: "training" },
  { label: "BOSS TEST", target: "boss-test" },
  { label: "STRESS TEST", target: "stress" },
  { label: "SETTINGS", target: null },
  { label: "RESET SAVE", target: null },
] as const;

const SETTINGS_LABELS = ["MASTER", "MUSIC", "SFX", "SCREEN SHAKE", "DAMAGE NUMBERS"] as const;

const text = baseText as (scene: Phaser.Scene, x: number, y: number, value: string, size?: number, color?: number) => Phaser.GameObjects.Text;
const panel = basePanel as (scene: Phaser.Scene, x: number, y: number, width: number, height: number, fill?: number, alpha?: number) => Phaser.GameObjects.Rectangle;

export class TitleScene extends Phaser.Scene {
  private session!: GameSession;
  private selected = 0;
  private resetArmed = false;
  private settingsOpen = false;
  private settingsSelected = 0;
  private menuLabels: Phaser.GameObjects.Text[] = [];
  private prompt!: Phaser.GameObjects.Text;
  private recordName!: Phaser.GameObjects.Text;
  private recordPortrait!: Phaser.GameObjects.Image;
  private recordProgress!: Phaser.GameObjects.Text;
  private settingsOverlay!: Phaser.GameObjects.Container;
  private settingRows: Phaser.GameObjects.Rectangle[] = [];
  private settingLabels: Phaser.GameObjects.Text[] = [];
  private sliderFills: Phaser.GameObjects.Rectangle[] = [];
  private sliderValues: Phaser.GameObjects.Text[] = [];
  private toggleValues: Phaser.GameObjects.Text[] = [];
  private muteLabel!: Phaser.GameObjects.Text;

  constructor() {
    super("title");
  }

  create(): void {
    this.session = sessionFromRegistry(this);
    this.selected = 0;
    this.resetArmed = false;
    this.settingsOpen = false;
    this.settingsSelected = 0;
    this.settingRows = [];
    this.settingLabels = [];
    this.sliderFills = [];
    this.sliderValues = [];
    this.toggleValues = [];
    this.session.audio.unlock();
    this.session.audio.startMusic("title");
    createGameTextures(this);
    this.cameras.main.setBackgroundColor(COLORS.background);
    this.addEnvironment();
    this.createHeader();
    this.createMenu();
    this.createRecord();
    this.createSettings();
    this.bindKeyboard();
    this.renderMenu();
  }

  private addEnvironment(): void {
    this.add.image(0, 0, "city-far").setOrigin(0);
    this.add.image(0, 0, "city-mid").setOrigin(0);
    this.add.image(0, 0, "city-ground").setOrigin(0);
    panel(this, 192, 108, 376, 200, COLORS.background, 0.66);
    panel(this, 103, 108, 190, 168, COLORS.panel, 0.9);
  }

  private createHeader(): void {
    text(this, 22, 10, "MEISTER", 20, COLORS.cash);
    text(this, 22, 32, "MONOVERSUS", 14, COLORS.accent);
    text(this, 23, 50, "PIXEL BRAWLER CAMPAIGN", 6, COLORS.muted);
  }

  private createMenu(): void {
    this.menuLabels = MENU.map((entry, index) => {
      const label = text(this, 48, 70 + index * 15, entry.label, 8);
      label.setInteractive({ useHandCursor: true });
      label.on("pointerover", () => this.selectMenu(index));
      label.on("pointerdown", () => this.activateMenu(index));
      return label;
    });
    this.prompt = text(this, 22, 181, "ARROWS + ENTER TO SELECT", 6, COLORS.muted);
    text(this, 22, 194, "UP/DOWN NAVIGATE   ENTER CHOOSE", 6, COLORS.text);
  }

  private createRecord(): void {
    panel(this, 292, 105, 164, 122, COLORS.panel, 0.96);
    text(this, 216, 52, "CAMPAIGN RECORD", 7, COLORS.cash);
    const fighter = FIGHTERS.find((candidate) => candidate.id === this.session.store.save.selectedFighter) ?? FIGHTERS[0]!;
    this.recordPortrait = this.add.image(226, 84, `${fighter.id}-idle`).setScale(0.9);
    this.recordName = text(this, 253, 69, fighter.name.toUpperCase(), 7);
    this.recordProgress = text(this, 253, 81, `${fighter.archetype.toUpperCase()}`, 6, COLORS.muted);
    text(this, 216, 111, "STAGES CLEARED", 6, COLORS.muted);
    this.recordProgress = text(this, 216, 122, `${this.session.store.save.clearedStages.length} / 12`, 10, COLORS.health);
    text(this, 216, 140, `CASH $${this.session.store.save.cash}`, 7, COLORS.cash);
    text(this, 216, 154, `FIGHTERS ${unlockedFighters(this.session.store.save).length} / 8`, 6, COLORS.text);
    text(this, 216, 169, "SAVE: LOCAL", 6, COLORS.muted);
  }

  private createSettings(): void {
    const objects: Phaser.GameObjects.GameObject[] = [];
    objects.push(panel(this, 192, 108, 360, 200, COLORS.background, 0.98));
    objects.push(text(this, 22, 10, "SETTINGS", 12, COLORS.cash));
    objects.push(text(this, 362, 14, "ESC BACK", 6, COLORS.muted).setOrigin(1, 0));

    for (let index = 0; index < SETTINGS_LABELS.length; index += 1) {
      const y = 43 + index * 25;
      const row = panel(this, 192, y + 7, 340, 21, COLORS.panelLight, 0.65);
      row.setInteractive({ useHandCursor: true });
      row.on("pointerdown", () => {
        this.settingsSelected = index;
        if (index >= 3) this.adjustSetting(index, 0);
        this.renderSettings();
      });
      const label = text(this, 26, y, SETTINGS_LABELS[index]!, 7);
      objects.push(row, label);
      this.settingRows.push(row);
      this.settingLabels.push(label);

      if (index < 3) {
        const key = (["masterVolume", "musicVolume", "sfxVolume"] as const)[index]!;
        const value = this.session.store.save.settings[key];
        const back = bar(this, 114, y + 8, 154, 6, COLORS.healthBack);
        const fill = bar(this, 114, y + 8, Math.max(1, 154 * value), 6, index === 0 ? COLORS.cash : COLORS.accent);
        const readout = text(this, 286, y + 1, `${Math.round(value * 100)}%`, 7);
        back.setInteractive({ useHandCursor: true });
        back.on("pointerdown", (pointer: Phaser.Input.Pointer) => {
          this.settingsSelected = index;
          this.session.store.save.settings[key] = Phaser.Math.Clamp((pointer.x - 114) / 154, 0, 1);
          this.persistSettings();
          this.renderSettings();
        });
        objects.push(back, fill, readout);
        this.sliderFills.push(fill);
        this.sliderValues.push(readout);
      } else {
        const value = index === 3 ? this.session.store.save.settings.screenShake : this.session.store.save.settings.damageNumbers;
        const readout = text(this, 286, y + 1, value ? "ON" : "OFF", 7, value ? COLORS.health : COLORS.danger);
        objects.push(readout);
        this.toggleValues.push(readout);
      }
    }

    this.muteLabel = text(this, 128, 178, "M: MUTE", 6, COLORS.accent);
    this.muteLabel.setInteractive({ useHandCursor: true });
    this.muteLabel.on("pointerdown", () => this.toggleMute());
    objects.push(this.muteLabel);
    objects.push(text(this, 22, 192, "UP/DOWN SELECT   LEFT/RIGHT ADJUST   ENTER TOGGLE", 6, COLORS.text));
    this.settingsOverlay = this.add.container(0, 0, objects).setDepth(20).setVisible(false);
  }

  private bindKeyboard(): void {
    const keyboard = this.input.keyboard;
    if (!keyboard) return;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.repeat) return;
      if (this.settingsOpen) {
        this.handleSettingsKey(event);
        return;
      }
      switch (event.key) {
        case "ArrowUp":
          this.moveMenu(-1);
          break;
        case "ArrowDown":
          this.moveMenu(1);
          break;
        case "Enter":
        case " ":
          this.activateMenu(this.selected);
          break;
        case "Escape":
          this.resetArmed = false;
          this.renderMenu();
          break;
        default:
          break;
      }
    };
    keyboard.on("keydown", onKeyDown);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => keyboard.off("keydown", onKeyDown));
  }

  private handleSettingsKey(event: KeyboardEvent): void {
    switch (event.key) {
      case "ArrowUp":
        this.settingsSelected = (this.settingsSelected + SETTINGS_LABELS.length - 1) % SETTINGS_LABELS.length;
        this.session.audio.playSfx("select");
        break;
      case "ArrowDown":
        this.settingsSelected = (this.settingsSelected + 1) % SETTINGS_LABELS.length;
        this.session.audio.playSfx("select");
        break;
      case "ArrowLeft":
        this.adjustSetting(this.settingsSelected, -1);
        break;
      case "ArrowRight":
        this.adjustSetting(this.settingsSelected, 1);
        break;
      case "Enter":
      case " ":
        if (this.settingsSelected >= 3) this.adjustSetting(this.settingsSelected, 0);
        break;
      case "m":
      case "M":
        this.toggleMute();
        break;
      case "Escape":
        this.settingsOpen = false;
        this.settingsOverlay.setVisible(false);
        this.session.audio.playSfx("select");
        this.renderMenu();
        break;
      default:
        break;
    }
    this.renderSettings();
  }

  private adjustSetting(index: number, direction: number): void {
    const settings = this.session.store.save.settings;
    if (index < 3) {
      const key = (["masterVolume", "musicVolume", "sfxVolume"] as const)[index]!;
      settings[key] = Phaser.Math.Clamp(Math.round((settings[key] + direction * 0.05) * 100) / 100, 0, 1);
    } else if (index === 3) {
      settings.screenShake = !settings.screenShake;
    } else {
      settings.damageNumbers = !settings.damageNumbers;
    }
    this.persistSettings();
    this.session.audio.playSfx("select");
  }

  private persistSettings(): void {
    this.session.audio.applySettings(this.session.store.save.settings);
    this.session.store.persist();
  }

  private toggleMute(): void {
    const muted = this.session.audio.toggleMute();
    this.session.audio.playSfx("select");
    this.renderSettings();
    this.muteLabel.setText(muted ? "M: UNMUTE" : "M: MUTE");
  }

  private selectMenu(index: number): void {
    if (this.selected === index) return;
    this.selected = index;
    this.resetArmed = false;
    this.session.audio.playSfx("select");
    this.renderMenu();
  }

  private moveMenu(direction: number): void {
    this.selected = (this.selected + direction + MENU.length) % MENU.length;
    this.resetArmed = false;
    this.session.audio.playSfx("select");
    this.renderMenu();
  }

  private activateMenu(index: number): void {
    this.selected = index;
    this.renderMenu();
    const entry = MENU[index]!;
    if (entry.target) {
      this.session.audio.playSfx("confirm");
      this.go(entry.target);
      return;
    }
    if (index === 5) {
      this.settingsOpen = true;
      this.settingsOverlay.setVisible(true);
      this.session.audio.playSfx("select");
      this.renderSettings();
      return;
    }
    if (!this.resetArmed) {
      this.resetArmed = true;
      this.prompt.setText("PRESS ENTER AGAIN TO RESET SAVE").setColor("#ff5d73");
      this.session.audio.playSfx("hurt");
      return;
    }
    this.session.store.reset();
    this.session.selectedStage = 1;
    this.session.lastResult = null;
    this.session.audio.muted = false;
    this.session.audio.applySettings(this.session.store.save.settings);
    this.resetArmed = false;
    this.scene.restart();
  }

  private renderMenu(): void {
    this.menuLabels.forEach((label, index) => setHover(label, index === this.selected));
    if (!this.resetArmed) this.prompt.setText("ARROWS + ENTER TO SELECT").setColor("#9aa7bd");
  }

  private renderSettings(): void {
    const settings = this.session.store.save.settings;
    const values = [settings.masterVolume, settings.musicVolume, settings.sfxVolume];
    const toggles = [settings.screenShake, settings.damageNumbers];
    for (let index = 0; index < SETTINGS_LABELS.length; index += 1) {
      const selected = index === this.settingsSelected;
      this.settingRows[index]!.setFillStyle(selected ? COLORS.panelLight : COLORS.panel, selected ? 1 : 0.65)
        .setStrokeStyle(1, selected ? COLORS.cash : COLORS.border, selected ? 1 : 0.5);
      setHover(this.settingLabels[index]!, selected);
    }
    values.forEach((value, index) => {
      this.sliderFills[index]!.setSize(Math.max(1, 154 * value), 6);
      this.sliderValues[index]!.setText(`${Math.round(value * 100)}%`);
    });
    toggles.forEach((value, index) => {
      this.toggleValues[index]!.setText(value ? "ON" : "OFF").setColor(value ? "#63e6be" : "#ff5d73");
    });
    this.muteLabel.setText(this.session.audio.muted ? "M: UNMUTE" : "M: MUTE");
  }

  private go(next: SceneId): void {
    if (!this.session.flow.can(next)) return;
    this.session.flow.transition(next);
    this.scene.start(next);
  }
}
