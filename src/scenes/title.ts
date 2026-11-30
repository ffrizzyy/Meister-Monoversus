import Phaser from "phaser";
import { sessionFromRegistry, type GameSession } from "../core/phaser/session";
import type { SceneId } from "../core/sceneFlow";
import { FIGHTERS } from "../data/fighters";
import { createGameTextures } from "../presentation/sprites";
import { brandLogo, configureRenderCamera, meter, panel, portrait, setMeter, text, type UiText } from "../ui/helpers";
import { COLORS, TYPE } from "../ui/theme";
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

export class TitleScene extends Phaser.Scene {
  private session!: GameSession;
  private selected = 0;
  private resetArmed = false;
  private settingsOpen = false;
  private settingsSelected = 0;
  private menuLabels: UiText[] = [];
  private menuRows: Phaser.GameObjects.Rectangle[] = [];
  private menuMarkers: UiText[] = [];
  private prompt!: UiText;
  private recordName!: UiText;
  private recordPortrait!: Phaser.GameObjects.Image;
  private recordArchetype!: UiText;
  private recordProgress!: UiText;
  private settingsOverlay!: Phaser.GameObjects.Container;
  private settingRows: Phaser.GameObjects.Rectangle[] = [];
  private settingLabels: UiText[] = [];
  private sliderFills: Phaser.GameObjects.Rectangle[] = [];
  private sliderValues: UiText[] = [];
  private toggleValues: UiText[] = [];
  private muteLabel!: UiText;

  constructor() {
    super("title");
  }

  create(): void {
    configureRenderCamera(this);
    this.session = sessionFromRegistry(this);
    this.selected = 0;
    this.resetArmed = false;
    this.settingsOpen = false;
    this.settingsSelected = 0;
    this.menuLabels = [];
    this.menuRows = [];
    this.menuMarkers = [];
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
    panel(this, 192, 108, 384, 216, COLORS.background, 0.72);
    panel(this, 107, 128, 190, 124, COLORS.panelDeep);
    panel(this, 290, 128, 164, 124, COLORS.panel);
    this.add.rectangle(107, 66, 190, 2, COLORS.cash);
    this.add.rectangle(290, 66, 164, 2, COLORS.accent);
  }

  private createHeader(): void {
    brandLogo(this, 192, 8);
    text(this, 192, 51, "PIXEL BRAWLER CAMPAIGN", TYPE.label, COLORS.muted).setOrigin(0.5, 0);
  }

  private createMenu(): void {
    MENU.forEach((entry, index) => {
      const y = 72 + index * 15;
      const row = panel(this, 107, y + 3, 178, 14, COLORS.panel);
      row.setInteractive({ useHandCursor: true });
      row.on("pointerover", () => this.selectMenu(index));
      row.on("pointerdown", () => this.activateMenu(index));
      const marker = text(this, 28, y - 2, ">", TYPE.heading, COLORS.alien).setVisible(false);
      const label = text(this, 44, y - 4, entry.label, TYPE.label);
      this.menuRows.push(row);
      this.menuMarkers.push(marker);
      this.menuLabels.push(label);
    });
    this.prompt = text(this, 22, 178, "ARROWS + ENTER TO SELECT", TYPE.tiny, COLORS.muted);
    text(this, 22, 202, "UP/DOWN NAVIGATE   ENTER CHOOSE", TYPE.tiny, COLORS.text);
  }

  private createRecord(): void {
    text(this, 246, 72, "CAMPAIGN RECORD", TYPE.label, COLORS.cash);
    const fighter = FIGHTERS.find((candidate) => candidate.id === this.session.store.save.selectedFighter) ?? FIGHTERS[0]!;
    this.recordPortrait = portrait(this, 226, 94, `${fighter.id}-idle`);
    this.recordName = text(this, 250, 86, fighter.name.toUpperCase(), TYPE.label);
    this.recordArchetype = text(this, 250, 101, fighter.archetype.toUpperCase(), TYPE.tiny, COLORS.muted);
    text(this, 216, 113, "STAGES CLEARED", TYPE.tiny, COLORS.muted);
    this.recordProgress = text(this, 216, 123, `${this.session.store.save.clearedStages.length} / 12`, TYPE.title, COLORS.health);
    text(this, 216, 147, `CASH $${this.session.store.save.cash}`, TYPE.label, COLORS.cash);
    text(this, 216, 162, `FIGHTERS ${unlockedFighters(this.session.store.save).length} / 8`, TYPE.tiny, COLORS.text);
    text(this, 216, 174, "SAVE: LOCAL", TYPE.tiny, COLORS.muted);
  }

  private createSettings(): void {
    const objects: Phaser.GameObjects.GameObject[] = [];
    const overlay = panel(this, 192, 108, 360, 200, COLORS.panelDeep);
    objects.push(overlay.getData("panelShadow") as Phaser.GameObjects.Rectangle, overlay);
    objects.push(text(this, 22, 18, "SETTINGS", TYPE.title, COLORS.cash));
    objects.push(text(this, 362, 22, "ESC BACK", TYPE.tiny, COLORS.muted).setOrigin(1, 0));

    for (let index = 0; index < SETTINGS_LABELS.length; index += 1) {
      const centerY = 52 + index * 24;
      const row = panel(this, 192, centerY, 340, 20, COLORS.panel);
      row.setInteractive({ useHandCursor: true });
      row.on("pointerover", () => {
        this.settingsSelected = index;
        this.renderSettings();
      });
      row.on("pointerdown", () => {
        this.settingsSelected = index;
        if (index >= 3) this.adjustSetting(index, 0);
        this.renderSettings();
      });
      const label = text(this, 26, centerY - 8, SETTINGS_LABELS[index]!, TYPE.label);
      objects.push(row.getData("panelShadow") as Phaser.GameObjects.Rectangle, row, label);
      this.settingRows.push(row);
      this.settingLabels.push(label);

      if (index < 3) {
        const key = (["masterVolume", "musicVolume", "sfxVolume"] as const)[index]!;
        const value = this.session.store.save.settings[key];
        const fill = meter(this, 112, centerY + 4, 154, 10, index === 0 ? COLORS.gold : COLORS.arc);
        const frame = fill.getData("meterFrame") as Phaser.GameObjects.Rectangle;
        setMeter(fill, value);
        const readout = text(this, 286, centerY - 8, `${Math.round(value * 100)}%`, TYPE.label);
        const adjustVolume = (pointer: Phaser.Input.Pointer): void => {
          this.settingsSelected = index;
          this.session.store.save.settings[key] = Phaser.Math.Clamp((pointer.x - 112) / 154, 0, 1);
          this.persistSettings();
          this.renderSettings();
        };
        const hitArea = new Phaser.Geom.Rectangle(0, 0, 154, 10);
        for (const track of [frame, fill]) {
          track.setInteractive({ hitArea, hitAreaCallback: Phaser.Geom.Rectangle.Contains, useHandCursor: true });
          track.on("pointerdown", adjustVolume);
        }
        objects.push(frame, fill, readout);
        this.sliderFills.push(fill);
        this.sliderValues.push(readout);
      } else {
        const value = index === 3 ? this.session.store.save.settings.screenShake : this.session.store.save.settings.damageNumbers;
        const readout = text(this, 286, centerY - 8, value ? "ON" : "OFF", TYPE.label, value ? COLORS.health : COLORS.danger);
        objects.push(readout);
        this.toggleValues.push(readout);
      }
    }

    this.muteLabel = text(this, 192, 172, "M: MUTE", TYPE.label, COLORS.accent).setOrigin(0.5, 0);
    this.muteLabel.setInteractive({ useHandCursor: true });
    this.muteLabel.on("pointerdown", () => this.toggleMute());
    objects.push(this.muteLabel);
    objects.push(text(this, 22, 192, "UP/DOWN SELECT   LEFT/RIGHT ADJUST   ENTER TOGGLE", TYPE.tiny, COLORS.text));
    this.settingsOverlay = this.add.container(0, 0, objects).setDepth(30).setVisible(false);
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
    this.session.audio.toggleMute();
    this.session.audio.playSfx("select");
    this.renderSettings();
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
      this.go(entry.target, { fighterId: this.session.store.save.selectedFighter });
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
      this.prompt.setText("ENTER AGAIN TO RESET SAVE").setColor(COLORS.danger);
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
    this.menuLabels.forEach((label, index) => {
      const selected = index === this.selected;
      const highlight = index === MENU.length - 1 ? COLORS.impact : COLORS.alien;
      label.setColor(selected ? COLORS.void : COLORS.text);
      this.menuRows[index]!.setFillStyle(selected ? highlight : COLORS.panel, 1)
        .setStrokeStyle(2, selected ? COLORS.void : COLORS.border, 1);
      this.menuMarkers[index]!.setVisible(selected).setColor(COLORS.void);
    });
    if (!this.resetArmed) this.prompt.setText("ARROWS + ENTER TO SELECT").setColor(COLORS.muted);
  }

  private renderSettings(): void {
    const settings = this.session.store.save.settings;
    const values = [settings.masterVolume, settings.musicVolume, settings.sfxVolume];
    const toggles = [settings.screenShake, settings.damageNumbers];
    for (let index = 0; index < SETTINGS_LABELS.length; index += 1) {
      const selected = index === this.settingsSelected;
      this.settingRows[index]!.setFillStyle(selected ? COLORS.alien : COLORS.panel, 1)
        .setStrokeStyle(2, selected ? COLORS.void : COLORS.border, 1);
      this.settingLabels[index]!.setColor(selected ? COLORS.void : COLORS.text);
    }
    values.forEach((value, index) => {
      setMeter(this.sliderFills[index]!, value);
      this.sliderValues[index]!.setText(`${Math.round(value * 100)}%`);
    });
    toggles.forEach((value, index) => {
      this.toggleValues[index]!.setText(value ? "ON" : "OFF").setColor(value ? COLORS.health : COLORS.danger);
    });
    this.muteLabel.setText(this.session.audio.muted ? "M: UNMUTE" : "M: MUTE");
  }

  private go(next: SceneId, data?: object): void {
    if (!this.session.flow.can(next)) return;
    this.session.flow.transition(next);
    this.scene.start(next, data);
  }
}
