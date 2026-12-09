import { Howl, Howler } from 'howler';
import { ElementType, SealId } from './types';

export class AudioManager {
  private bgm: Howl | null = null;
  private sfx = new Map<string, Howl>();
  private unlocked = false;
  private muted = false;

  constructor() {
    this.bgm = new Howl({
      src: ['assets/audio/bgm_ruins.mp3'],
      loop: true,
      volume: 0.34,
      preload: true,
    });

    const files: Record<string, { file: string; vol: number }> = {
      seal_1: { file: 'assets/audio/seal_1.wav', vol: 0.65 },
      seal_2: { file: 'assets/audio/seal_2.wav', vol: 0.65 },
      seal_3: { file: 'assets/audio/seal_3.wav', vol: 0.65 },
      seal_4: { file: 'assets/audio/seal_4.wav', vol: 0.65 },
      seal_5: { file: 'assets/audio/seal_5.wav', vol: 0.65 },
      seal_6: { file: 'assets/audio/seal_6.wav', vol: 0.65 },
      cast_fuego: { file: 'assets/audio/cast_fire.wav', vol: 0.72 },
      cast_agua: { file: 'assets/audio/cast_water.wav', vol: 0.72 },
      cast_tierra: { file: 'assets/audio/cast_earth.wav', vol: 0.78 },
      cast_aire: { file: 'assets/audio/cast_air.wav', vol: 0.72 },
      cast_ultimate: { file: 'assets/audio/cast_ultimate.wav', vol: 0.82 },
      dash: { file: 'assets/audio/dash.wav', vol: 0.6 },
      hit: { file: 'assets/audio/hit.wav', vol: 0.75 },
      shield: { file: 'assets/audio/shield_block.wav', vol: 0.72 },
      cancel: { file: 'assets/audio/cancel.wav', vol: 0.5 },
      victory: { file: 'assets/audio/victory.wav', vol: 0.75 },
      defeat: { file: 'assets/audio/defeat.wav', vol: 0.75 },
    };

    for (const [key, cfg] of Object.entries(files)) {
      this.sfx.set(
        key,
        new Howl({
          src: [cfg.file],
          volume: cfg.vol,
          preload: true,
        })
      );
    }
  }

  public unlockAndStartBgm(): void {
    if (this.unlocked) return;
    this.unlocked = true;
    try {
      if (Howler.ctx && Howler.ctx.state === 'suspended') {
        Howler.ctx.resume().catch(() => {});
      }
      if (this.bgm && !this.bgm.playing()) {
        this.bgm.play();
      }
    } catch {
      // Ignore autoplay restriction errors in headless mode
    }
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    Howler.mute(this.muted);
    return this.muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public playSeal(id: SealId): void {
    this.play(`seal_${id}`);
  }

  public playCast(element: ElementType, isUltimate: boolean): void {
    this.play(`cast_${element}`);
    if (isUltimate) {
      this.play('cast_ultimate');
    }
  }

  public play(key: string): void {
    if (!this.unlocked || this.muted) return;
    const h = this.sfx.get(key);
    if (h) {
      try {
        h.play();
      } catch {
        // Ignore
      }
    }
  }
}
