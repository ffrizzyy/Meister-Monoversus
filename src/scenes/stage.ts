import Phaser from "phaser";
import { FixedStepClock } from "../core/loop";
import { mulberry32, type Rng } from "../core/rng";
import { KeyboardController } from "../core/phaser/keyboard";
import { sessionFromRegistry, type GameSession } from "../core/phaser/session";
import { GAME_WIDTH, GROUND_Y, STEP_MS } from "../core/constants";
import { Combatant } from "../combat/combatant";
import type { LiteCombatant } from "../combat/lite";
import { isActive } from "../combat/moves";
import { combatantHitsCombatant, combatantHitsLite, liteHitsCombatant } from "../combat/hit-resolution";
import { AlienPool, enemyDefinition } from "../enemies/pool";
import { SpatialGrid } from "../enemies/grid";
import { separateAliens, updateAlienAi, type AlienAiEvents } from "../enemies/ai";
import { rollDrops, type Drop } from "../enemies/drops";
import { WaveSpawner } from "../enemies/spawner";
import { fighterById } from "../data/fighters";
import { stageById, environmentById } from "../data/stages";
import { waveTableById } from "../data/waves";
import { bossById } from "../data/bosses";
import { BossArena } from "../bosses/arena";
import { BossController } from "../bosses/controller";
import type { BossDef } from "../bosses/schema";
import { WeaponState, ProjectilePool, DeployablePool, type Projectile, type ShotSpec, type Deployable, type WeaponBoost } from "../roster/weapon";
import { WEAPON_PICKUPS } from "../data/pickups";
import { fighterModifiers, type FighterModifiers } from "../progression/shop";
import { captureCheckpoint, clearCheckpoint, restoreCheckpoint } from "../progression/checkpoint";
import type { CheckpointSnapshot } from "../progression/save";
import { completeStage } from "../campaign/progression";
import { unlockAfterStage } from "../roster/unlock";
import { Hud } from "../ui/hud";
import { Juice } from "../presentation/juice";
import { COLORS, TYPE } from "../ui/theme";
import { button, configureRenderCamera, panel, text, type UiText } from "../ui/helpers";

export type GameMode = "campaign" | "training" | "boss-test" | "stress";

export interface StageSceneData {
  stageId?: number;
  fighterId?: string;
  mode?: GameMode;
  checkpoint?: CheckpointSnapshot;
  bossId?: string;
  resume?: boolean;
}

interface AlienView {
  sprite: Phaser.GameObjects.Sprite;
  shadow: Phaser.GameObjects.Ellipse;
  healthBack: Phaser.GameObjects.Rectangle;
  health: Phaser.GameObjects.Rectangle;
}

interface PickupView {
  drop: Drop;
  x: number;
  life: number;
  view: Phaser.GameObjects.Rectangle;
  label: UiText;
}

interface BeamView {
  view: Phaser.GameObjects.Rectangle;
  life: number;
}

export class StageScene extends Phaser.Scene {
  private session!: GameSession;
  private mode: GameMode = "campaign";
  private stageId = 1;
  private fighterId = "brawler";
  private bossId: string | null = null;
  private checkpoint: CheckpointSnapshot | null = null;
  private stage!: ReturnType<typeof stageById>;
  private fighter!: ReturnType<typeof fighterById>;
  private modifiers!: FighterModifiers;
  private rng!: Rng;
  private player!: Combatant;
  private weapon!: WeaponState;
  private aliens!: AlienPool;
  private projectiles!: ProjectilePool;
  private deployables!: DeployablePool;
  private grid!: SpatialGrid;
  private waves!: WaveSpawner;
  private boss: Combatant | null = null;
  private bossController: BossController | null = null;
  private bossDefinition: BossDef | null = null;
  private arena = new BossArena();
  private clock!: FixedStepClock;
  private keys!: KeyboardController;
  private hud!: Hud;
  private juice!: Juice;
  private playerSprite!: Phaser.GameObjects.Sprite;
  private playerShadow!: Phaser.GameObjects.Ellipse;
  private bossSprite: Phaser.GameObjects.Sprite | null = null;
  private bossShadow: Phaser.GameObjects.Ellipse | null = null;
  private far!: Phaser.GameObjects.TileSprite;
  private mid!: Phaser.GameObjects.TileSprite;
  private ground!: Phaser.GameObjects.TileSprite;
  private readonly alienViews = new Map<number, AlienView>();
  private readonly projectileViews = new Map<Projectile, Phaser.GameObjects.Rectangle>();
  private readonly deployableViews = new Map<Deployable, Phaser.GameObjects.Rectangle>();
  private readonly pickups: PickupView[] = [];
  private readonly beams: BeamView[] = [];
  private readonly killed = new Set<number>();
  private pausePanel: Phaser.GameObjects.Container | null = null;
  private status: "playing" | "paused" | "dead" | "complete" = "playing";
  private frame = 0;
  private cash = 0;
  private cashEarned = 0;
  private kills = 0;
  private nextSlot = 0;
  private lastCheckpointWave = 0;
  private bossSpawned = false;
  private boost: WeaponBoost | null = null;
  private boostFrames = 0;
  private trainingTimer = 0;
  private deathElapsed = 0;
  private completed = false;
  private stressLabel: UiText | null = null;
  private frameTimeMs = 16.67;

  constructor(key = "stage") {
    super(key);
  }

  init(data: StageSceneData = {}): void {
    this.mode = data.mode ?? "campaign";
    this.stageId = data.stageId ?? (this.mode === "boss-test" || this.mode === "stress" ? 12 : 1);
    this.bossId = data.bossId ?? null;
    this.checkpoint = this.mode === "campaign"
      ? data.checkpoint ?? (data.resume && this.session?.store.save.checkpoint?.stageId === (data.stageId ?? 1) ? this.session.store.save.checkpoint : null)
      : null;
    this.fighterId = this.checkpoint?.fighterId ?? data.fighterId ?? this.session?.store.save.selectedFighter ?? "brawler";
    this.status = "playing";
    this.frame = this.checkpoint?.frame ?? 0;
    this.cashEarned = 0;
    this.kills = 0;
    this.nextSlot = 0;
    this.lastCheckpointWave = this.checkpoint?.waveIndex ?? 0;
    this.boss = null;
    this.bossController = null;
    this.bossDefinition = null;
    this.bossSprite = null;
    this.bossShadow = null;
    this.arena = new BossArena();
    this.bossSpawned = false;
    this.boost = null;
    this.boostFrames = 0;
    this.trainingTimer = 0;
    this.deathElapsed = 0;
    this.completed = false;
    this.stressLabel = null;
    this.frameTimeMs = 16.67;
    this.alienViews.clear();
    this.projectileViews.clear();
    this.deployableViews.clear();
    this.pickups.length = 0;
    this.beams.length = 0;
    this.killed.clear();
    this.pausePanel = null;
  }

  create(): void {
    configureRenderCamera(this);
    this.session = sessionFromRegistry(this);
    this.stage = stageById(this.stageId);
    this.fighter = fighterById(this.fighterId);
    this.modifiers = fighterModifiers(this.session.store.save, this.fighter.id);
    this.rng = mulberry32(0x9e3779b9 ^ (this.stage.id * 2654435761) ^ (this.mode === "training" ? 17 : 0));
    this.cash = this.mode === "campaign" ? this.checkpoint?.cash ?? this.session.store.save.cash : 0;
    this.cameras.main.setBackgroundColor(environmentById(this.stage.environment).sky);
    this.createBackground();
    this.aliens = new AlienPool(400);
    this.projectiles = new ProjectilePool(300);
    this.deployables = new DeployablePool(12);
    this.grid = new SpatialGrid(24, Math.ceil(this.stage.length / 24) + 4);
    this.waves = new WaveSpawner(waveTableById(this.stage.waves), (type, side) => this.spawnAlien(type, side));
    this.createPlayer();
    this.keys = new KeyboardController(this);
    this.clock = new FixedStepClock(() => this.simulate(), STEP_MS);
    this.juice = new Juice(this);
    this.juice.shakeEnabled = this.session.store.save.settings.screenShake;
    this.hud = new Hud(this, this.fighter, this.stage);
    this.createInput();
    this.session.audio.startMusic(this.stage.music);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.session.audio.stopMusic, this.session.audio);

    if (this.mode === "campaign") {
      if (this.checkpoint) {
        this.waves.startAt(this.checkpoint.waveIndex);
      } else {
        this.waves.start();
        this.saveCheckpoint();
      }
      this.hud.announce(this.checkpoint ? "CHECKPOINT RESTORED" : this.stage.name.toUpperCase(), 100);
    } else if (this.mode === "training") {
      for (let index = 0; index < 3; index += 1) this.spawnAlien("drone", index % 2 === 0 ? "left" : "right", 3, 0.25);
      this.hud.announce("TRAINING — NO PRESSURE", 150);
    } else if (this.mode === "boss-test") {
      this.player.x = Math.floor(this.stage.length / 2) - 70;
      this.spawnBoss();
      this.hud.announce("BOSS TEST", 120);
    } else {
      const center = Math.floor(this.stage.length / 2);
      this.player.x = center;
      for (let index = 0; index < 350; index += 1) {
        this.spawnAlien("drone", index % 2 === 0 ? "left" : "right", 0.7, 0, center + (index % 370) - 185);
      }
      this.hud.announce("STRESS TEST — 350 ALIENS", 150);
    }
    if (this.mode === "stress") {
      this.stressLabel = text(this, 12, 74, "ALIENS 350 / 400\n0.0 MS", 7, COLORS.accent).setScrollFactor(0).setDepth(110);
    }
    this.syncViews();
    this.updateCamera();
    this.updateCameraTextures();
  }

  private createBackground(): void {
    const environment = environmentById(this.stage.environment);
    this.far = this.add.tileSprite(0, 0, 384, 216, `${environment.id}-far`).setOrigin(0).setDepth(0);
    this.mid = this.add.tileSprite(0, 0, 384, 216, `${environment.id}-mid`).setOrigin(0).setDepth(2);
    this.add.rectangle(this.stage.length / 2, GROUND_Y + 17, this.stage.length, 34, environment.ground).setDepth(4);
    this.ground = this.add.tileSprite(0, GROUND_Y, 384, 34, `${environment.id}-ground`).setOrigin(0).setDepth(5);
    this.add.rectangle(this.stage.length / 2, GROUND_Y, this.stage.length, 1, environment.fog, 0.7).setDepth(6);
    for (const x of this.stage.checkpoints) {
      const worldX = Math.round(this.stage.length * (0.08 + x * 0.22));
      this.add.rectangle(worldX, GROUND_Y - 22, 2, 44, COLORS.accent, 0.22).setDepth(7);
    }
  }

  private createPlayer(): void {
    const stats = this.fighter.stats;
    this.player = new Combatant(this.fighter.moves, {
      id: "player",
      hp: stats.hp + this.modifiers.maxHpBonus,
      walkSpeed: stats.walkSpeed,
      jumpVelocity: stats.jumpVelocity,
      weight: stats.weight,
      x: this.checkpoint?.x ?? 64,
      facing: 1,
    });
    this.player.hp = Math.min(this.player.maxHp, this.checkpoint?.hp ?? this.player.maxHp);
    this.player.meter = this.checkpoint?.meter ?? 0;
    this.player.damageMultiplier = this.modifiers.meleeDamage;
    this.player.specialDamageMultiplier = this.modifiers.specialDamage;
    this.player.meterGainMultiplier = this.modifiers.meterGain;
    this.weapon = new WeaponState(this.fighter.weapon);
    this.weapon.ammo = Math.min(this.weapon.ammo, this.checkpoint?.ammo ?? this.weapon.ammo);
    this.weapon.ammoRegenMultiplier = this.modifiers.ammoRegen;
    this.playerShadow = this.add.ellipse(this.player.x, GROUND_Y + 1, 24, 5, 0x000000, 0.35).setDepth(20);
    this.playerSprite = this.add.sprite(this.player.x, GROUND_Y + this.player.y - 2, `${this.fighter.id}-idle`).setOrigin(0.5, 1).setDepth(30);
    this.cameras.main.scrollX = Math.round(Phaser.Math.Clamp(this.player.x - GAME_WIDTH / 2, 0, Math.max(0, this.stage.length - GAME_WIDTH)));
    this.cameras.main.scrollY = 0;
  }

  private createInput(): void {
    this.input.keyboard?.on("keydown-ESC", this.onPauseKey, this);
    this.input.keyboard?.on("keydown-P", this.onPauseKey, this);
    this.input.keyboard?.on("keydown-R", this.onRetryKey, this);
    this.input.keyboard?.on("keydown-ENTER", this.onRetryKey, this);
    const keyboard = this.input.keyboard;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.repeat) return;
      const key = event.key.toLowerCase();
      if (key === "q") this.onQuitKey();
      else if (key === "h") this.onHealKey();
    };
    keyboard?.on("keydown", onKeyDown);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.keyboard?.off("keydown-ESC", this.onPauseKey, this);
      this.input.keyboard?.off("keydown-P", this.onPauseKey, this);
      this.input.keyboard?.off("keydown-R", this.onRetryKey, this);
      this.input.keyboard?.off("keydown-ENTER", this.onRetryKey, this);
      keyboard?.off("keydown", onKeyDown);
    });
  }

  private onPauseKey(): void {
    if (this.status === "dead") {
      this.quit();
      return;
    }
    if (this.status !== "playing" && this.status !== "paused") return;
    this.status = this.status === "paused" ? "playing" : "paused";
    this.keys.clear();
    if (this.status === "paused") this.showPause();
    else {
      this.pausePanel?.destroy();
      this.pausePanel = null;
    }
  }

  private onRetryKey(): void {
    if (this.status === "dead" || this.status === "paused") this.retry();
  }

  private onHealKey(): void {
    if (this.status !== "playing" || this.mode !== "campaign" || this.session.store.save.healingItems <= 0 || this.player.hp >= this.player.maxHp) return;
    this.session.store.save.healingItems -= 1;
    this.player.heal(60);
    this.session.store.persist();
    this.session.audio.playSfx("pickup");
    this.hud.announce("HEALING ITEM USED", 60);
  }

  private onQuitKey(): void {
    if (this.status === "paused" || this.status === "dead") this.quit();
  }

  private showPause(): void {
    this.pausePanel = this.add.container(192, 108).setScrollFactor(0).setDepth(200);
    const pauseBackground = panel(this, 0, 0, 240, 104, COLORS.panelDeep);
    this.pausePanel.add([pauseBackground.getData("panelShadow") as Phaser.GameObjects.Rectangle, pauseBackground]);
    this.pausePanel.add(this.add.rectangle(0, -52, 240, 2, COLORS.arc));
    this.pausePanel.add(text(this, 0, -40, "PAUSED", TYPE.title, COLORS.text).setOrigin(0.5));
    const resume = button(this, 0, -10, 220, 20, "ESC / P  RESUME", () => this.onPauseKey(), COLORS.arc, true);
    const retry = button(this, 0, 16, 220, 20, "R  RESTART CHECKPOINT", () => this.retry(), COLORS.alien);
    const quit = button(this, 0, 40, 220, 20, "Q  QUIT", () => this.quit(), COLORS.muted);
    this.pausePanel.add([
      resume.shadow, resume.background, resume.label,
      retry.shadow, retry.background, retry.label,
      quit.shadow, quit.background, quit.label,
    ]);
    for (const child of this.pausePanel.list) {
      if ("setScrollFactor" in child && typeof child.setScrollFactor === "function") child.setScrollFactor(0);
    }
  }

  private quit(): void {
    const next = this.mode === "campaign" ? "stage-select" : "title";
    this.session.flow.transition(next);
    this.scene.start(next);
  }

  private retry(): void {
    if (this.mode === "campaign") {
      const restored = restoreCheckpoint(this.session.store.save);
      if (restored) this.session.store.persist();
      this.scene.restart({ stageId: this.stageId, fighterId: this.fighterId, mode: this.mode, ...(restored ? { checkpoint: restored } : {}) } satisfies StageSceneData);
    } else {
      this.scene.restart({ stageId: this.stageId, fighterId: this.fighterId, mode: this.mode, ...(this.bossId ? { bossId: this.bossId } : {}) } satisfies StageSceneData);
    }
  }

  private saveCheckpoint(): void {
    if (this.mode !== "campaign") return;
    this.session.store.save.cash = this.cash;
    this.lastCheckpointWave = this.waves.waveIndex;
    captureCheckpoint(this.session.store.save, {
      stageId: this.stage.id,
      waveIndex: this.waves.waveIndex,
      fighterId: this.fighter.id,
      hp: Math.max(1, this.player.hp),
      meter: this.player.meter,
      ammo: this.weapon.ammo,
      x: this.player.x,
      frame: this.frame,
    }, this.cash);
    this.session.store.persist();
  }

  private spawnAlien(type: string, side: "left" | "right", hpMultiplier = this.stage.multipliers.hp, damageMultiplier = this.stage.multipliers.damage, forcedX?: number): boolean {
    const x = forcedX ?? (side === "left" ? Math.max(20, this.player.x - 190) : Math.min(this.stage.length - 20, this.player.x + 210));
    const alien = this.aliens.spawn(type, x, hpMultiplier, damageMultiplier, this.stage.multipliers.cash);
    if (!alien) return false;
    alien.slot = this.nextSlot;
    this.nextSlot += 1;
    this.ensureAlienView(alien);
    return true;
  }

  private spawnBoss(): void {
    if (this.bossSpawned) return;
    const definition = bossById(this.bossId ?? this.stage.boss);
    const hpScale = this.mode === "boss-test" ? 1 : this.stage.multipliers.hp;
    const x = this.mode === "boss-test" ? Math.floor(this.stage.length / 2) + 65 : this.stage.length - 90;
    this.boss = new Combatant(definition.moves, {
      id: definition.id,
      hp: Math.round(definition.hp * hpScale),
      walkSpeed: definition.walkSpeed,
      jumpVelocity: definition.jumpVelocity,
      weight: definition.weight,
      x,
      facing: -1,
    });
    this.bossDefinition = definition;
    this.bossController = new BossController(this.boss, definition, this.rng);
    this.bossShadow = this.add.ellipse(x, GROUND_Y + 1, 42 * definition.scale, 8, 0x000000, 0.4).setDepth(21);
    this.bossSprite = this.add.sprite(x, GROUND_Y - 3, `boss-${definition.id}`).setOrigin(0.5, 1).setScale(definition.scale).setDepth(29);
    const center = this.mode === "boss-test" ? Math.floor(this.stage.length / 2) : this.stage.length - 120;
    this.arena.lock(Math.max(16, center - 160), Math.min(this.stage.length - 16, center + 160));
    this.bossSpawned = true;
    this.hud.announce(`${definition.name.toUpperCase()} — ${definition.title.toUpperCase()}`, 150);
    this.session.audio.playSfx("boss");
  }

  private simulate(): void {
    if (this.status !== "playing") return;
    const snapshot = this.keys.takeSnapshot(0);
    this.frame += 1;
    this.player.queueInput(snapshot, this.frame);
    const events = this.player.step(snapshot, this.frame);
    this.weapon.update();
    if (this.boostFrames > 0) {
      this.boostFrames -= 1;
      if (this.boostFrames <= 0) this.boost = null;
    }
    if (snapshot.pressed.has("shoot")) this.fireWeapon();
    this.handlePlayerEvents(events);
    this.spawnMoveProjectiles(this.player);

    if (this.boss && this.bossController) {
      const ai = this.bossController.update(this.player, this.frame);
      this.boss.queueInput(ai.input, this.frame);
      this.boss.step(ai.input, this.frame);
      this.spawnMoveProjectiles(this.boss);
      for (const event of ai.events) {
        if (event.type === "phase") {
          this.hud.announce(`PHASE ${event.phase + 1}`, 70);
          this.session.audio.playSfx("super");
          if (event.summon) {
            for (let index = 0; index < event.summon.count; index += 1) {
              this.spawnAlien(event.summon.type, index % 2 === 0 ? "left" : "right", this.stage.multipliers.hp, this.stage.multipliers.damage, this.boss!.x + (index - event.summon.count / 2) * 22);
            }
          }
        }
      }
    }

    this.grid.rebuild(this.aliens.aliens);
    for (const alien of this.aliens.aliens) {
      if (!alien.active || alien.dead) continue;
      const eventsForAlien: AlienAiEvents = {};
      updateAlienAi(alien, enemyDefinition(alien), this.player.x, this.rng, this.frame % 2 === 0, eventsForAlien);
      if (eventsForAlien.projectile) {
        this.projectiles.spawn(eventsForAlien.projectile.spec, eventsForAlien.projectile.x, eventsForAlien.projectile.y, "enemy");
      }
      if (eventsForAlien.explosion) this.explode(eventsForAlien.explosion.x, eventsForAlien.explosion.damage, eventsForAlien.explosion.radius, alien);
    }
    separateAliens(this.grid, this.aliens.aliens);

    this.grid.query(this.player.x, 150, (alien) => {
      const hit = combatantHitsLite(this.player, alien);
      if (hit) this.onHit(alien.x, GROUND_Y + alien.y - 20, this.player.currentMove?.kind === "special" || this.player.currentMove?.kind === "super", hit.damage);
    });
    if (this.boss) {
      const bossHit = combatantHitsCombatant(this.player, this.boss, this.frame);
      if (bossHit) this.onHit(this.boss.x, GROUND_Y + this.boss.y - 32, true, bossHit.damage);
      const playerHit = combatantHitsCombatant(this.boss, this.player, this.frame);
      if (playerHit) this.onPlayerHit(playerHit.damage);
    }
    if (this.mode !== "stress") {
      for (const alien of this.aliens.aliens) {
        if (!alien.active || alien.dead) continue;
        const hit = liteHitsCombatant(alien, this.player);
        if (hit) {
          this.onPlayerHit(hit.damage);
          break;
        }
      }
    }

    this.updateProjectiles();
    this.updateDeployables();
    this.updateBeams();
    this.updatePickups();
    this.processDeaths();
    this.clampActors();
    this.updateWaves();
    this.keys.endStep();
  }

  private handlePlayerEvents(events: ReturnType<Combatant["step"]>): void {
    for (const event of events) {
      if (event.type === "move" && this.player.moveFrame === 1) {
        if (event.move.kind === "special") this.session.audio.playSfx("special");
        if (event.move.kind === "super") this.session.audio.playSfx("super");
        if (event.move.kind === "normal" && event.move.id.endsWith("heavy")) this.session.audio.playSfx("heavy");
      }
      if (event.type === "land") this.juice.hit(this.player.x, GROUND_Y - 2, 0x9aa7bd, false);
    }
  }

  private spawnMoveProjectiles(attacker: Combatant): void {
    const move = attacker.currentMove;
    if (!move?.projectile || attacker.moveFrame !== move.startup || !isActive(move, attacker.moveFrame)) return;
    const spec: ShotSpec = {
      kind: "projectile",
      vx: attacker.facing * move.projectile.speed,
      vy: 0,
      damage: move.projectile.damage,
      speed: move.projectile.speed,
      life: move.projectile.life,
      range: move.projectile.life * move.projectile.speed,
      delay: 0,
      pierce: false,
      gravity: 0,
      color: move.projectile.color ?? 0xffffff,
      radius: move.projectile.radius ?? 3,
    };
    this.projectiles.spawn(spec, attacker.x + attacker.facing * 24, attacker.y - 28, attacker === this.player ? "player" : "enemy");
    this.session.audio.playSfx("shoot");
  }

  private fireWeapon(): void {
    const baseBoost: WeaponBoost = this.boost
      ? { ...this.boost, damageMultiplier: this.boost.damageMultiplier * this.modifiers.weaponDamage }
      : { id: "upgrade", name: "Upgrade", damageMultiplier: this.modifiers.weaponDamage, fireRateMultiplier: 1, expiresFrames: 0 };
    const pattern = this.weapon.weapon.pattern;
    if (pattern === "deploy") {
      if (this.deployables.active >= this.deployables.capacity) return;
    } else if (pattern !== "beam") {
      const count = pattern === "spread" || pattern === "burst" ? this.weapon.weapon.pellets ?? (pattern === "spread" ? 4 : 3) : 1;
      if (this.projectiles.active + count > this.projectiles.capacity) return;
    }
    const shots = this.weapon.fire(this.player.facing, baseBoost);
    if (!shots) return;
    this.session.audio.playSfx("shoot");
    for (const shot of shots) {
      if (shot.kind === "deploy") {
        const deployable = this.deployables.spawn(this.player.x + this.player.facing * 24, 0);
        if (deployable) deployable.damage = Math.max(1, Math.round(this.weapon.weapon.damage * baseBoost.damageMultiplier));
      } else if (shot.kind === "beam") {
        this.fireBeam(shot);
      } else {
        this.projectiles.spawn(shot, this.player.x + this.player.facing * 20, this.player.y - 25, "player");
      }
    }
    this.juice.hit(this.player.x + this.player.facing * 24, GROUND_Y + this.player.y - 25, this.fighter.palette.accent, false);
  }

  private fireBeam(shot: ShotSpec): void {
    const startX = this.player.x + this.player.facing * 20;
    const endX = startX + this.player.facing * shot.range;
    const y = GROUND_Y + this.player.y - 25;
    const view = this.add.rectangle((startX + endX) / 2, y, shot.range, 5, shot.color, 0.8).setDepth(45);
    this.beams.push({ view, life: 5 });
    for (const alien of this.aliens.aliens) {
      if (!alien.active || alien.dead) continue;
      const inFront = this.player.facing === 1 ? alien.x >= startX && alien.x <= endX : alien.x <= startX && alien.x >= endX;
      if (inFront && Math.abs(alien.y - this.player.y) < 45) {
        alien.applyRawDamage(shot.damage, startX, this.player.facing, 2);
        this.juice.hit(alien.x, GROUND_Y + alien.y - 20, shot.color, false, shot.damage);
      }
    }
    if (this.boss) {
      const inFront = this.player.facing === 1 ? this.boss.x >= startX && this.boss.x <= endX : this.boss.x <= startX && this.boss.x >= endX;
      if (inFront && Math.abs(this.boss.y - this.player.y) < 55) {
        const damage = this.boss.applyRawDamage(shot.damage, startX, this.player.facing, 2);
        this.juice.hit(this.boss.x, GROUND_Y + this.boss.y - 30, shot.color, true, damage);
      }
    }
  }

  private updateProjectiles(): void {
    for (const projectile of this.projectiles.items) {
      if (!projectile.active) continue;
      if (projectile.kind === "deploy") {
        this.projectiles.release(projectile);
        continue;
      }
      if (projectile.delay <= 0) {
        if (projectile.owner === "player") {
          this.grid.query(projectile.x, 18, (alien) => {
            if (!projectile.active || alien.dead || Math.abs(projectile.y - (alien.y - 20)) > 22 || !projectile.registerHit(alien.id)) return;
            const damage = alien.applyRawDamage(projectile.damage, projectile.x - Math.sign(projectile.vx), projectile.vx >= 0 ? 1 : -1, 2);
            this.juice.hit(alien.x, GROUND_Y + alien.y - 20, projectile.color, false, damage);
            if (!projectile.pierce) this.projectiles.release(projectile);
          });
          if (projectile.active && this.boss && !this.boss.dead && Math.abs(projectile.x - this.boss.x) < 22 && Math.abs(projectile.y + GROUND_Y - (GROUND_Y + this.boss.y - 25)) < 42 && projectile.registerHit(this.boss.id)) {
            const damage = this.boss.applyRawDamage(projectile.damage, projectile.x - Math.sign(projectile.vx), projectile.vx >= 0 ? 1 : -1, 2);
            this.juice.hit(this.boss.x, GROUND_Y + this.boss.y - 30, projectile.color, true, damage);
            if (!projectile.pierce) this.projectiles.release(projectile);
          }
        } else if (!this.player.dead && Math.abs(projectile.x - this.player.x) < 15 && Math.abs(projectile.y - (this.player.y - 24)) < 28 && projectile.registerHit(this.player.id)) {
          const damage = this.player.applyRawDamage(projectile.damage, projectile.x - Math.sign(projectile.vx), projectile.vx >= 0 ? 1 : -1, 3);
          this.onPlayerHit(damage);
          this.projectiles.release(projectile);
        }
      }
      if (projectile.active && !projectile.update()) this.projectiles.release(projectile);
    }
  }

  private updateDeployables(): void {
    for (const deployable of this.deployables.items) {
      if (!deployable.active) continue;
      if (!deployable.update()) {
        this.deployables.release(deployable);
        continue;
      }
      if (deployable.cooldown > 0) continue;
      let target: LiteCombatant | null = null;
      let targetDistance = Number.POSITIVE_INFINITY;
      for (const alien of this.aliens.aliens) {
        if (!alien.active || alien.dead) continue;
        const distance = Math.abs(alien.x - deployable.x);
        if (distance < targetDistance) {
          target = alien;
          targetDistance = distance;
        }
      }
      if (!target || targetDistance > 190) continue;
      const facing = target.x >= deployable.x ? 1 : -1;
      this.projectiles.spawn({
        kind: "projectile", vx: facing * 5, vy: 0, damage: deployable.damage, speed: 5,
        life: 42, range: 210, delay: 0, pierce: false, gravity: 0, color: COLORS.accent, radius: 2,
      }, deployable.x, -22, "player");
      deployable.cooldown = 18;
    }
  }

  private updateBeams(): void {
    for (let index = this.beams.length - 1; index >= 0; index -= 1) {
      const beam = this.beams[index]!;
      beam.life -= 1;
      beam.view.setAlpha(Math.max(0, beam.life / 5));
      if (beam.life <= 0) {
        beam.view.destroy();
        this.beams.splice(index, 1);
      }
    }
  }

  private explode(x: number, damage: number, radius: number, source: Parameters<AlienPool["release"]>[0]): void {
    this.juice.hit(x, GROUND_Y - 18, 0xff704d, true);
    this.session.audio.playSfx("heavy");
    for (const alien of this.aliens.aliens) {
      if (alien === source || !alien.active || alien.dead || Math.abs(alien.x - x) > radius) continue;
      alien.applyRawDamage(damage, x, alien.x >= x ? 1 : -1, 2);
    }
    if (!this.player.dead && Math.abs(this.player.x - x) <= radius + 10) {
      const actual = this.player.applyRawDamage(damage, x, this.player.x >= x ? 1 : -1, 4);
      this.onPlayerHit(actual);
    }
    if (this.boss && !this.boss.dead && Math.abs(this.boss.x - x) <= radius) {
      this.boss.applyRawDamage(damage, x, this.boss.x >= x ? 1 : -1, 2);
    }
    source.hp = 0;
    source.state = "dead";
    source.move = null;
  }

  private updatePickups(): void {
    for (let index = this.pickups.length - 1; index >= 0; index -= 1) {
      const pickup = this.pickups[index]!;
      pickup.life -= 1;
      pickup.view.y = GROUND_Y - 8 + Math.sin(this.frame * 0.08 + index) * 2;
      pickup.label.y = pickup.view.y - 9;
      if (Math.abs(pickup.x - this.player.x) < 16 && Math.abs(this.player.y) < 30) {
        this.collect(pickup.drop);
        pickup.view.destroy();
        pickup.label.destroy();
        this.pickups.splice(index, 1);
      } else if (pickup.life <= 0) {
        pickup.view.destroy();
        pickup.label.destroy();
        this.pickups.splice(index, 1);
      }
    }
  }

  private collect(drop: Drop): void {
    this.session.audio.playSfx(drop.type === "cash" ? "cash" : "pickup");
    if (drop.type === "cash") {
      this.cash += drop.amount;
      this.cashEarned += drop.amount;
      if (this.mode === "campaign") this.session.store.save.cash = this.cash;
    } else if (drop.type === "health") {
      this.player.heal(drop.amount);
      this.hud.announce(`+${drop.amount} HP`, 45);
    } else {
      const boost = WEAPON_PICKUPS.find((candidate) => candidate.id === drop.boostId);
      if (boost) {
        this.boost = { ...boost };
        this.boostFrames = boost.expiresFrames;
        this.hud.announce(boost.name.toUpperCase(), 90);
      }
    }
  }

  private processDeaths(): void {
    for (const alien of this.aliens.aliens) {
      if (!alien.active || !alien.dead || this.killed.has(alien.id)) continue;
      this.killed.add(alien.id);
      this.kills += 1;
      this.waves.onKill();
      const drops = rollDrops(enemyDefinition(alien), this.rng, this.stage.multipliers.cash);
      for (const drop of drops) this.createPickup(drop, alien.x);
      this.juice.hit(alien.x, GROUND_Y - 16, enemyDefinition(alien).accent, false);
      this.aliens.release(alien);
    }
    if (this.player.dead && this.status === "playing") {
      this.status = "dead";
      this.deathElapsed = 0;
      this.keys.clear();
      this.session.audio.playSfx("hurt");
      this.showDeath();
    }
    if (this.boss?.dead && this.status === "playing") this.finishStage();
  }

  private createPickup(drop: Drop, x: number): void {
    const color = drop.type === "cash" ? COLORS.cash : drop.type === "health" ? COLORS.health : COLORS.accent;
    const symbol = drop.type === "cash" ? "$" : drop.type === "health" ? "+" : "*";
    const view = this.add.rectangle(x, GROUND_Y - 8, 7, 7, color).setStrokeStyle(1, COLORS.background).setDepth(50);
    const label = text(this, x, GROUND_Y - 17, symbol, 7, color).setOrigin(0.5).setDepth(51);
    this.pickups.push({ drop, x, life: 600, view, label });
  }

  private onHit(x: number, y: number, strong: boolean, damage: number): void {
    this.juice.hit(x, y, strong ? COLORS.meter : COLORS.text, strong, damage);
    this.session.audio.playSfx(strong ? "heavy" : "hit");
  }

  private onPlayerHit(damage: number): void {
    if (damage <= 0) return;
    this.juice.hit(this.player.x, GROUND_Y + this.player.y - 24, COLORS.danger, false, damage);
    this.session.audio.playSfx("hurt");
    this.cameras.main.flash(55, 120, 20, 35, false);
  }

  private clampActors(): void {
    this.player.x = Math.max(16, Math.min(this.arena.clamp(this.player.x), this.stage.length - 16));
    if (this.boss) this.boss.x = Math.max(this.arena.left, Math.min(this.arena.clamp(this.boss.x), this.arena.right));
    for (const alien of this.aliens.aliens) {
      if (alien.active) alien.x = Math.max(10, Math.min(this.stage.length - 10, alien.x));
    }
  }

  private updateWaves(): void {
    if (this.mode === "campaign") {
      this.waves.update(this.frame, this.player.x);
      if (this.waves.waveIndex > this.lastCheckpointWave) {
        this.hud.announce(`WAVE ${this.waves.waveIndex + 1} — CHECKPOINT`, 90);
        this.saveCheckpoint();
      }
      if (this.waves.complete && this.aliens.active === 0 && !this.bossSpawned) {
        if (this.player.x < this.stage.length - 225) {
          if (this.frame % 180 === 0) this.hud.announce("ADVANCE RIGHT TO THE BOSS", 90);
        } else {
          this.spawnBoss();
        }
      }
    } else if (this.mode === "training") {
      this.trainingTimer -= 1;
      if (this.aliens.active < 4 && this.trainingTimer <= 0) {
        this.spawnAlien("drone", this.rng.chance(0.5) ? "left" : "right", 3, 0.25);
        this.trainingTimer = 45;
      }
    }
  }

  private finishStage(): void {
    if (this.completed) return;
    this.completed = true;
    this.status = "complete";
    if (this.mode !== "campaign") {
      this.hud.announce("BOSS TEST COMPLETE", 180);
      this.session.audio.playSfx("confirm");
      this.time.delayedCall(1700, () => {
        if (!this.scene.isActive()) return;
        this.session.flow.transition("title");
        this.scene.start("title");
      });
      return;
    }
    const bonus = this.stage.bonus;
    const reward = this.bossDefinition?.reward ?? 0;
    const newUnlocks = unlockAfterStage(this.stage.id, {
      clearedStages: this.session.store.save.clearedStages,
      unlockedFighters: this.session.store.save.unlockedFighters,
    }).map((fighter) => fighter.name);
    completeStage(this.session.store.save, this.stage.id, bonus);
    this.session.store.save.cash += reward;
    this.cash += bonus + reward;
    this.cashEarned += bonus + reward;
    clearCheckpoint(this.session.store.save);
    this.session.store.persist();
    this.session.lastResult = {
      stageId: this.stage.id,
      stageName: this.stage.name,
      cashEarned: this.cashEarned,
      bonus: bonus + reward,
      kills: this.kills,
      timeFrames: this.frame,
      newUnlocks,
    };
    this.hud.announce("STAGE CLEAR", 180);
    this.session.audio.playSfx("confirm");
    this.time.delayedCall(1700, () => {
      if (!this.scene.isActive()) return;
      this.session.flow.transition("results");
      this.scene.start("results");
    });
  }

  private showDeath(): void {
    const container = this.add.container(192, 108).setScrollFactor(0).setDepth(200);
    const background = panel(this, 0, 0, 280, 96, COLORS.panelDeep);
    container.add([background.getData("panelShadow") as Phaser.GameObjects.Rectangle, background]);
    container.add(this.add.rectangle(0, -48, 280, 2, COLORS.impact));
    container.add(text(this, 0, -34, "YOU DIED", TYPE.title, COLORS.impact).setOrigin(0.5));
    const retry = button(this, 0, 4, 252, 20, "R / ENTER  RETRY CHECKPOINT", () => this.retry(), COLORS.alien, true);
    const quit = button(this, 0, 32, 252, 20, "ESC  QUIT TO STAGE SELECT", () => this.quit(), COLORS.muted);
    container.add([
      retry.shadow, retry.background, retry.label,
      quit.shadow, quit.background, quit.label,
    ]);
    for (const child of container.list) {
      if ("setScrollFactor" in child && typeof child.setScrollFactor === "function") child.setScrollFactor(0);
    }
  }

  private updateCamera(): void {
    const camera = this.cameras.main;
    const deadzoneLeft = (GAME_WIDTH - 90) / 2;
    const deadzoneRight = (GAME_WIDTH + 90) / 2;
    const maxScroll = Math.max(0, this.stage.length - GAME_WIDTH);
    let targetScroll = camera.scrollX;
    if (this.playerSprite.x < camera.scrollX + deadzoneLeft) {
      targetScroll = this.playerSprite.x - deadzoneLeft;
    } else if (this.playerSprite.x > camera.scrollX + deadzoneRight) {
      targetScroll = this.playerSprite.x - deadzoneRight;
    }
    targetScroll = Phaser.Math.Clamp(targetScroll, 0, maxScroll);
    camera.scrollX = Math.round(Phaser.Math.Linear(camera.scrollX, targetScroll, 0.12));
    camera.scrollY = 0;
  }

  private updateCameraTextures(): void {
    const scroll = this.cameras.main.scrollX;
    this.far.tilePositionX = scroll * 0.15;
    this.mid.tilePositionX = scroll * 0.35;
    this.ground.tilePositionX = scroll;
  }

  private ensureAlienView(alien: LiteCombatant): AlienView {
    const existing = this.alienViews.get(alien.id);
    if (existing) return existing;
    const sprite = this.add.sprite(alien.x, GROUND_Y + alien.y, `enemy-${alien.type}`).setOrigin(0.5, 1).setDepth(25).setVisible(false);
    const shadow = this.add.ellipse(alien.x, GROUND_Y + 1, 20, 4, 0x000000, 0.3).setDepth(19).setVisible(false);
    const healthBack = this.add.rectangle(alien.x, GROUND_Y - 34, 22, 2, COLORS.healthBack).setDepth(40).setVisible(false);
    const health = this.add.rectangle(alien.x, GROUND_Y - 34, 22, 2, COLORS.danger).setOrigin(0, 0.5).setDepth(41).setVisible(false);
    const view = { sprite, shadow, healthBack, health };
    this.alienViews.set(alien.id, view);
    return view;
  }

  private syncViews(): void {
    this.playerSprite.setPosition(Math.round(this.player.x), Math.round(GROUND_Y + this.player.y - 2));
    this.playerSprite.setFlipX(this.player.facing === -1);
    this.playerShadow.setPosition(Math.round(this.player.x), GROUND_Y + 1).setVisible(!this.player.dead);
    this.playerSprite.setVisible(!this.player.dead);
    const playerTexture = this.player.state === "hitstun" || this.player.state === "airHitstun" ? `${this.fighter.id}-hit` : this.player.state === "attack" ? `${this.fighter.id}-attack` : `${this.fighter.id}-idle`;
    this.playerSprite.setTexture(playerTexture);
    if (this.player.invulnerableFrames > 0 && this.frame % 6 < 3) this.playerSprite.setTintFill(0x9be5ff);
    else this.playerSprite.clearTint();

    for (const alien of this.aliens.aliens) {
      if (!this.alienViews.has(alien.id)) continue;
      const view = this.alienViews.get(alien.id)!;
      const visible = alien.active && !alien.dead;
      view.sprite.setVisible(visible).setPosition(Math.round(alien.x), Math.round(GROUND_Y + alien.y)).setFlipX(alien.facing === -1);
      view.sprite.clearTint();
      if (alien.state === "hitstun" || alien.hitstop > 0) view.sprite.setTintFill(0xffffff);
      view.shadow.setVisible(visible && this.mode !== "stress").setPosition(Math.round(alien.x), GROUND_Y + 1);
      const ratio = Math.max(0, alien.hp / alien.maxHp);
      view.healthBack.setVisible(visible && ratio < 1).setPosition(Math.round(alien.x), GROUND_Y + alien.y - 34);
      view.health.setVisible(visible && ratio < 1).setPosition(Math.round(alien.x) - 11, GROUND_Y + alien.y - 34).setSize(22 * ratio, 2);
    }

    if (this.boss && this.bossSprite && this.bossShadow) {
      this.bossSprite.setVisible(!this.boss.dead).setPosition(Math.round(this.boss.x), Math.round(GROUND_Y + this.boss.y - 3)).setFlipX(this.boss.facing === -1);
      this.bossShadow.setVisible(!this.boss.dead).setPosition(Math.round(this.boss.x), GROUND_Y + 1);
      this.bossSprite.setTexture(`boss-${this.bossDefinition!.id}`);
      if (this.boss.state === "hitstun" || this.boss.state === "airHitstun" || this.boss.invulnerableFrames > 0) this.bossSprite.setTintFill(0xffffff);
      else this.bossSprite.clearTint();
    }

    for (const projectile of this.projectiles.items) {
      let view = this.projectileViews.get(projectile);
      if (!view) {
        view = this.add.rectangle(0, 0, 5, 3, projectile.color).setDepth(45).setVisible(false);
        this.projectileViews.set(projectile, view);
      }
      view.setVisible(projectile.active && projectile.kind !== "deploy").setPosition(Math.round(projectile.x), Math.round(GROUND_Y + projectile.y)).setFillStyle(projectile.color);
      view.setSize(projectile.radius * 2, Math.max(2, projectile.radius));
    }
    for (const deployable of this.deployables.items) {
      let view = this.deployableViews.get(deployable);
      if (!view) {
        view = this.add.rectangle(0, 0, 10, 9, COLORS.accent).setStrokeStyle(1, COLORS.text).setDepth(26).setVisible(false);
        this.deployableViews.set(deployable, view);
      }
      view.setVisible(deployable.active).setPosition(Math.round(deployable.x), GROUND_Y - 6);
    }
  }

  update(_time: number, delta: number): void {
    this.frameTimeMs += (Math.max(0.1, delta) - this.frameTimeMs) * 0.08;
    if (this.stressLabel && this.frame % 10 === 0) {
      const fps = Math.round(1000 / this.frameTimeMs);
      this.stressLabel.setText(`ALIENS ${this.aliens.active} / 400\n${this.frameTimeMs.toFixed(1)} MS  ${fps} FPS`);
    }
    if (this.status === "dead") {
      this.deathElapsed += delta;
      this.syncViews();
      this.juice.update(delta / 1000);
      return;
    }
    if (this.status !== "playing") {
      this.syncViews();
      this.juice.update(delta / 1000);
      return;
    }
    this.clock.advance(delta);
    this.syncViews();
    this.updateCamera();
    this.updateCameraTextures();
    this.juice.update(delta / 1000);
    this.hud.update(this.player, this.weapon, this.cash, this.waves.waveIndex, this.boss, this.bossDefinition, this.bossController?.phaseIndex ?? 0);
  }
}

export class TrainingScene extends StageScene {
  constructor() {
    super("training");
  }

  init(data: StageSceneData = {}): void {
    super.init({ ...data, stageId: 1, mode: "training" });
  }
}

export class BossTestScene extends StageScene {
  constructor() {
    super("boss-test");
  }

  init(data: StageSceneData = {}): void {
    super.init({ ...data, stageId: data.stageId ?? 12, mode: "boss-test" });
  }
}

export class StressScene extends StageScene {
  constructor() {
    super("stress");
  }

  init(data: StageSceneData = {}): void {
    super.init({ ...data, stageId: 12, mode: "stress" });
  }
}
