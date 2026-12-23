// Музика — звичайний файл public/music.mp3 («Щедрик» М. Леонтовича, суспільне надбання).
// Завантажується наперед, поки людина роздивляється конверт, і грає з пам'яті телефона.

const FILE = 'music.mp3';

export class Music {
  private audio = new Audio();
  /** Чи має музика грати. Якщо система її зупинила — повертаємо з першим дотиком */
  private wanted = false;

  constructor() {
    const a = this.audio;
    a.loop = true;
    a.preload = 'auto';
    a.volume = 0.8;
    a.src = FILE;
    // повністю в пам'ять: далі слабкий інтернет уже не перерве мелодію
    fetch(FILE)
      .then((r) => (r.ok ? r.blob() : Promise.reject()))
      .then((b) => { if (!this.wanted) a.src = URL.createObjectURL(b); })
      .catch(() => { /* гратиме напряму з файлу */ });
    addEventListener('click', this.wake);
    addEventListener('touchend', this.wake);
  }

  private wake = () => { if (this.wanted && this.audio.paused) this.audio.play().catch(() => {}); };

  get playing() { return this.wanted; }

  /** Викликати з обробника натискання (вимога браузерів). fromStart — з початку мелодії */
  play(fromStart = false) {
    this.wanted = true;
    if (fromStart && this.audio.currentTime > 0) this.audio.currentTime = 0;
    this.audio.play().catch(() => { /* спробуємо ще раз із наступним дотиком */ });
  }

  pause() {
    this.wanted = false;
    this.audio.pause();
  }

  destroy() {
    removeEventListener('click', this.wake);
    removeEventListener('touchend', this.wake);
    this.pause();
  }
}
