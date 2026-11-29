import type { GameSettings } from "../progression/save";

interface Voice {
  gain: GainNode;
  busy: boolean;
}

const SFX_FREQUENCIES: Readonly<Record<string, number>> = {
  hit: 120,
  heavy: 85,
  shoot: 520,
  special: 260,
  super: 180,
  pickup: 740,
  cash: 980,
  hurt: 95,
  select: 440,
  confirm: 660,
  boss: 70,
};

const MUSIC_NOTES: Readonly<Record<string, readonly number[]>> = {
  city: [110, 130.81, 164.81, 130.81],
  jungle: [98, 116.54, 146.83, 174.61],
  hive: [82.41, 98, 123.47, 92.5],
  mothership: [65.41, 98, 130.81, 98],
  title: [110, 164.81, 130.81, 196],
};

export class AudioManager {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private readonly voices: Voice[] = [];
  private musicTimer: ReturnType<typeof setInterval> | null = null;
  private musicStep = 0;
  private musicKey = "title";
  private masterVolume = 0.8;
  private musicVolume = 0.65;
  private sfxVolume = 0.85;
  muted = false;

  get unlocked(): boolean {
    return this.context !== null;
  }

  unlock(): void {
    if (this.context) {
      void this.context.resume();
      return;
    }
    const AudioContextClass = window.AudioContext;
    if (!AudioContextClass) return;
    this.context = new AudioContextClass();
    this.master = this.context.createGain();
    this.musicGain = this.context.createGain();
    this.sfxGain = this.context.createGain();
    this.musicGain.connect(this.master);
    this.sfxGain.connect(this.master);
    this.master.connect(this.context.destination);
    for (let index = 0; index < 8; index += 1) {
      const gain = this.context.createGain();
      gain.gain.value = 0;
      gain.connect(this.sfxGain);
      this.voices.push({ gain, busy: false });
    }
    this.applyVolumes();
  }

  applySettings(settings: GameSettings): void {
    this.setVolumes(settings.masterVolume, settings.musicVolume, settings.sfxVolume);
  }

  setVolumes(master: number, music: number, sfx: number): void {
    this.masterVolume = clamp(master);
    this.musicVolume = clamp(music);
    this.sfxVolume = clamp(sfx);
    this.applyVolumes();
  }

  private applyVolumes(): void {
    if (!this.master || !this.musicGain || !this.sfxGain) return;
    this.master.gain.value = this.muted ? 0 : this.masterVolume;
    this.musicGain.gain.value = this.musicVolume * 0.18;
    this.sfxGain.gain.value = this.sfxVolume * 0.22;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    this.applyVolumes();
    return this.muted;
  }

  playSfx(name: string): void {
    if (!this.context || this.muted) return;
    const voice = this.voices.find((candidate) => !candidate.busy) ?? this.voices[0];
    if (!voice) return;
    const frequency = SFX_FREQUENCIES[name] ?? 220;
    const now = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    voice.busy = true;
    oscillator.type = name === "hurt" || name === "boss" ? "sawtooth" : "square";
    oscillator.frequency.setValueAtTime(frequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(30, frequency * 0.55), now + 0.09);
    oscillator.connect(voice.gain);
    voice.gain.gain.cancelScheduledValues(now);
    voice.gain.gain.setValueAtTime(0.0001, now);
    voice.gain.gain.exponentialRampToValueAtTime(0.8, now + 0.005);
    voice.gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    oscillator.onended = () => {
      oscillator.disconnect();
      voice.busy = false;
    };
    oscillator.start(now);
    oscillator.stop(now + 0.12);
  }

  startMusic(key: string): void {
    this.musicKey = key;
    if (this.musicTimer) clearInterval(this.musicTimer);
    this.musicTimer = setInterval(() => {
      if (!this.context || !this.musicGain || this.muted) return;
      const notes = MUSIC_NOTES[this.musicKey] ?? MUSIC_NOTES.title!;
      const note = notes[this.musicStep % notes.length]!;
      this.musicStep += 1;
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      oscillator.type = "triangle";
      oscillator.frequency.value = note;
      gain.gain.setValueAtTime(0.0001, this.context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.3, this.context.currentTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, this.context.currentTime + 0.22);
      oscillator.connect(gain);
      gain.connect(this.musicGain);
      oscillator.start();
      oscillator.stop(this.context.currentTime + 0.24);
    }, 260);
  }

  stopMusic(): void {
    if (this.musicTimer) clearInterval(this.musicTimer);
    this.musicTimer = null;
  }
}

function clamp(value: number): number {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
}
