// Typing engine: state machine, timer, metrics.
// Kept free of DOM so the math is easy to reason about and test.

export class TypingEngine {
  constructor({ onChange, onTick, onFinish } = {}) {
    this.onChange = onChange;
    this.onTick = onTick;
    this.onFinish = onFinish;

    this.words = [];
    this.duration = 30;
    this.timed = true;
    this.finishOnComplete = false;

    this.wordIndex = 0;
    this.currentInput = "";
    this.typedWords = [];

    this.keystrokes = 0;
    this.correctKeystrokes = 0;
    this.backspaces = 0;

    this.started = false;
    this.finished = false;
    this.elapsed = 0;

    this.startTime = 0;
    this.perSecond = [];
    this._sampleSec = 0;
    this._lastTick = 0;
    this._raf = null;
    this._errors = [];

    // First-attempt statistics per expected character (not just final text).
    this._charAttempts = {};
    this._charErrors = {};
    this._confusion = {};
    this._bigramErrors = {};

    this._loop = this._loop.bind(this);
  }

  reset(words, duration, { timed = true, finishOnComplete = false } = {}) {
    this.words = words;
    this.duration = duration;
    this.timed = timed;
    this.finishOnComplete = finishOnComplete;

    this.wordIndex = 0;
    this.currentInput = "";
    this.typedWords = [];

    this.keystrokes = 0;
    this.correctKeystrokes = 0;
    this.backspaces = 0;

    this.started = false;
    this.finished = false;
    this.elapsed = 0;
    this.startTime = 0;

    this.perSecond = [];
    this._sampleSec = 0;
    this._lastTick = 0;
    this._errors = [];
    this._charAttempts = {};
    this._charErrors = {};
    this._confusion = {};
    this._bigramErrors = {};

    if (this._raf) cancelAnimationFrame(this._raf);
    this._raf = null;
  }

  begin() {
    if (this.started || this.finished) return;
    this.started = true;
    this.startTime = performance.now();
    this._raf = requestAnimationFrame(this._loop);
  }

  _loop() {
    if (!this.started || this.finished) return;

    const now = performance.now();
    this.elapsed = (now - this.startTime) / 1000;
    if (this.timed) this.elapsed = Math.min(this.elapsed, this.duration);

    const sec = Math.floor(this.elapsed);
    while (this._sampleSec < sec) {
      this._sampleSec += 1;
      this.perSecond.push(this.netWpm());
    }

    if (now - this._lastTick > 90) {
      this._lastTick = now;
      this.onTick?.(this.stats());
    }

    if (this.timed && this.elapsed >= this.duration) {
      this.elapsed = this.duration;
      this.finish();
      return;
    }
    this._raf = requestAnimationFrame(this._loop);
  }

  handleChar(ch) {
    if (this.finished) return false;
    if (!this.started) this.begin();
    if (ch.length !== 1) return false;

    const target = this.words[this.wordIndex] ?? "";
    // Allow a few extra characters past the word end, then ignore.
    if (this.currentInput.length >= target.length + 8) return false;

    this.keystrokes += 1;

    const expected = target[this.currentInput.length];
    let isError = false;

    if (expected === undefined) {
      // Typing past the end of the word is always an error keystroke.
      isError = true;
    } else {
      this._charAttempts[expected] = (this._charAttempts[expected] || 0) + 1;

      if (ch === expected) {
        this.correctKeystrokes += 1;
      } else {
        isError = true;
        this._charErrors[expected] = (this._charErrors[expected] || 0) + 1;

        const confusionKey = `${expected}>${ch}`;
        this._confusion[confusionKey] = (this._confusion[confusionKey] || 0) + 1;

        const i = this.currentInput.length;
        const before = target[i - 1];
        const after = target[i + 1];
        if (before) this._bigramErrors[before + expected] = (this._bigramErrors[before + expected] || 0) + 1;
        if (after) this._bigramErrors[expected + after] = (this._bigramErrors[expected + after] || 0) + 1;

        this._errors.push({
          expected,
          typed: ch,
          wordIndex: this.wordIndex,
          index: i,
        });
      }
    }

    this.currentInput += ch;
    this._emitChange();
    this._maybeFinishUntimed();
    return isError;
  }

  // Quote mode: finish as soon as the final word is typed exactly.
  _maybeFinishUntimed() {
    if (!this.finishOnComplete || this.finished) return;
    if (this.wordIndex !== this.words.length - 1) return;
    const target = this.words[this.wordIndex] ?? "";
    if (target && this.currentInput === target) this.finish();
  }

  handleSpace() {
    if (this.finished || !this.started) return;
    if (this.currentInput.length === 0) return;

    const target = this.words[this.wordIndex] ?? "";
    this.keystrokes += 1;
    if (this.currentInput === target) this.correctKeystrokes += 1;

    this.typedWords[this.wordIndex] = this.currentInput;
    this.wordIndex += 1;
    this.currentInput = "";

    if (this.wordIndex >= this.words.length) {
      this.finish();
      return;
    }
    this._emitChange();
  }

  backspace() {
    if (this.finished || !this.started) return;
    if (this.currentInput.length === 0) return;
    this.backspaces += 1;
    this.currentInput = this.currentInput.slice(0, -1);
    this._emitChange();
    this._maybeFinishUntimed();
  }

  _emitChange() {
    this.onChange?.(this.snapshot());
  }

  snapshot() {
    return {
      words: this.words,
      wordIndex: this.wordIndex,
      currentInput: this.currentInput,
      typedWords: this.typedWords,
      started: this.started,
      finished: this.finished,
      duration: this.duration,
      ...this.stats(),
    };
  }

  stats() {
    return {
      elapsed: this.elapsed,
      netWpm: this.netWpm(),
      rawWpm: this.rawWpm(),
      accuracy: this.keystrokes > 0 ? (this.correctKeystrokes / this.keystrokes) * 100 : 100,
      keystrokes: this.keystrokes,
    };
  }

  netWpm() {
    const minutes = Math.max(this.elapsed, 1) / 60;
    if (minutes <= 0) return 0;
    return this.countCorrectChars() / 5 / minutes;
  }

  rawWpm() {
    const minutes = Math.max(this.elapsed, 1) / 60;
    if (minutes <= 0) return 0;
    return this.keystrokes / 5 / minutes;
  }

  // Correct characters currently committed or on screen (spaces count when a
  // word is completed exactly).
  countCorrectChars() {
    let n = 0;

    for (let i = 0; i < this.typedWords.length; i++) {
      const target = this.words[i] ?? "";
      const typed = this.typedWords[i] ?? "";
      const len = Math.min(target.length, typed.length);
      for (let j = 0; j < len; j++) {
        if (target[j] === typed[j]) n += 1;
      }
      if (typed === target) n += 1; // the separating space
    }

    const target = this.words[this.wordIndex] ?? "";
    const typed = this.currentInput;
    const len = Math.min(target.length, typed.length);
    for (let j = 0; j < len; j++) {
      if (target[j] === typed[j]) n += 1;
    }
    return n;
  }

  finish() {
    if (this.finished) return;
    this.finished = true;
    if (this.timed) this.elapsed = this.duration;

    if (this._raf) cancelAnimationFrame(this._raf);
    this._raf = null;

    const sec = Math.floor(this.elapsed);
    while (this._sampleSec < sec) {
      this._sampleSec += 1;
      this.perSecond.push(this.netWpm());
    }

    this.onChange?.(this.snapshot());
    this.onFinish?.(this.buildResult());
  }

  buildResult() {
    const typedAll = [...this.typedWords];
    if (this.currentInput.length > 0) typedAll[this.wordIndex] = this.currentInput;
    const resultDuration = this.timed ? this.duration : Math.max(1, Math.round(this.elapsed));

    let correct = 0;
    let incorrect = 0;
    let extra = 0;
    let missed = 0;

    for (let i = 0; i < typedAll.length; i++) {
      const target = this.words[i] ?? "";
      const typed = typedAll[i];
      if (typed === undefined) continue;

      const len = Math.max(target.length, typed.length);
      for (let j = 0; j < len; j++) {
        const t = target[j];
        const y = typed[j];

        if (t === undefined) { extra += 1; continue; }
        if (y === undefined) { missed += 1; continue; }
        if (y === t) correct += 1;
        else incorrect += 1;
      }
    }

    // Coaching data comes from first-attempt keystrokes, so corrected mistakes
    // still count. Final-text breakdown above measures the end result only.
    const errorMap = {};
    for (const [ch, attempts] of Object.entries(this._charAttempts)) {
      errorMap[ch] = { attempts, errors: this._charErrors[ch] || 0 };
    }
    const bigramErrors = { ...this._bigramErrors };
    const confusion = { ...this._confusion };

    const samples = this.perSecond.filter((v) => v > 0);
    let consistency = 0;
    if (samples.length > 1) {
      const mean = samples.reduce((a, b) => a + b, 0) / samples.length;
      const variance = samples.reduce((a, b) => a + (b - mean) ** 2, 0) / samples.length;
      const sd = Math.sqrt(variance);
      consistency = mean > 0 ? Math.max(0, Math.min(100, 100 - (sd / mean) * 100)) : 0;
    }

    const weakChars = Object.entries(errorMap)
      .map(([ch, v]) => ({ ch, attempts: v.attempts, errors: v.errors, rate: v.errors / v.attempts }))
      .filter((x) => x.attempts >= 2 && x.errors >= 1)
      .sort((a, b) => b.rate * b.attempts - a.rate * a.attempts)
      .slice(0, 6);

    return {
      timestamp: Date.now(),
      mode: this.timed ? "time" : "quote",
      duration: resultDuration,
      elapsed: Math.round(this.elapsed * 10) / 10,
      wpm: Math.round(this.netWpm()),
      rawWpm: Math.round(this.rawWpm()),
      accuracy: Math.round((this.keystrokes > 0 ? (this.correctKeystrokes / this.keystrokes) * 100 : 100) * 10) / 10,
      consistency: Math.round(consistency * 10) / 10,
      chars: { correct, incorrect, extra, missed },
      keystrokes: this.keystrokes,
      correctKeystrokes: this.correctKeystrokes,
      backspaces: this.backspaces,
      backspaceRate: this.keystrokes > 0 ? this.backspaces / this.keystrokes : 0,
      errorMap,
      bigramErrors,
      confusion,
      perSecond: this.perSecond,
      weakChars,
    };
  }
}
