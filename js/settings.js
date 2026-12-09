// Wires the settings dialog controls. State lives in app.js (via callbacks).

export function initSettingsUI({ getSettings, setSettings }) {
  const dialog = document.getElementById("settingsDialog");
  const duration = document.getElementById("sDuration");
  const chips = [...document.querySelectorAll("#themeOptions [data-theme]")];
  const punctuation = document.getElementById("sPunct");
  const numbers = document.getElementById("sNumbers");
  const sound = document.getElementById("sSound");
  const liveStats = document.getElementById("sLive");

  function sync() {
    const s = getSettings();
    duration.value = String(s.duration);
    punctuation.checked = Boolean(s.punctuation);
    numbers.checked = Boolean(s.numbers);
    sound.checked = Boolean(s.sound);
    liveStats.checked = Boolean(s.liveStats);
    for (const chip of chips) {
      const active = chip.dataset.theme === s.theme;
      chip.classList.toggle("is-active", active);
      chip.setAttribute("aria-pressed", String(active));
    }
  }

  duration.addEventListener("change", () => {
    setSettings({ duration: Number(duration.value) }, { restart: true });
  });

  for (const chip of chips) {
    chip.addEventListener("click", () => {
      setSettings({ theme: chip.dataset.theme });
      sync();
    });
  }

  punctuation.addEventListener("change", () => {
    setSettings({ punctuation: punctuation.checked }, { restart: true });
  });

  numbers.addEventListener("change", () => {
    setSettings({ numbers: numbers.checked }, { restart: true });
  });

  sound.addEventListener("change", () => {
    setSettings({ sound: sound.checked });
  });

  liveStats.addEventListener("change", () => {
    setSettings({ liveStats: liveStats.checked });
  });

  return {
    dialog,
    open() {
      sync();
      dialog.showModal();
    },
  };
}
