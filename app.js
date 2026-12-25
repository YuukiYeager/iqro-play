/* ==========================================================================
   Papan Bunyi Hijaiyah — Phase 1 App Logic & Zero-MP3 Audio Engine
   Vanilla ES6+, Web Audio API synthesizer + Web Speech API (ar-SA)
   ========================================================================== */

(() => {
  "use strict";

  const MAX_STARS = 5;

  const FAMILIES = {
    perahu: {
      id: "perahu",
      name: "Perahu",
      letters: [
        {
          id: "alif",
          arabic: "اَ",
          speechText: "أَ",
          sound: "A",
          clue: "Berdiri lurus seperti tiang",
          theme: "theme-honey",
        },
        {
          id: "ba",
          arabic: "بَ",
          speechText: "بَ",
          sound: "Ba",
          clue: "Perahu, 1 titik di bawah",
          theme: "theme-sky",
        },
        {
          id: "ta",
          arabic: "تَ",
          speechText: "تَ",
          sound: "Ta",
          clue: "Perahu, 2 titik di atas",
          theme: "theme-mint",
        },
        {
          id: "tsa",
          arabic: "ثَ",
          speechText: "ثَ",
          sound: "Tsa",
          clue: "Perahu, 3 titik di atas",
          theme: "theme-peach",
        },
      ],
    },
    perut: {
      id: "perut",
      name: "Perut",
      letters: [
        {
          id: "ja",
          arabic: "جَ",
          speechText: "جَ",
          sound: "Ja",
          clue: "Perut bulat, 1 titik di dalam",
          theme: "theme-honey",
        },
        {
          id: "ha",
          arabic: "حَ",
          speechText: "حَ",
          sound: "Ha",
          clue: "Perut bulat, tanpa titik",
          theme: "theme-sky",
        },
        {
          id: "kho",
          arabic: "خَ",
          speechText: "خَ",
          sound: "Kho",
          clue: "Perut bulat, 1 titik di atas",
          theme: "theme-mint",
        },
      ],
    },
    dal: {
      id: "dal",
      name: "Dal - Dzal",
      letters: [
        {
          id: "da",
          arabic: "دَ",
          speechText: "دَ",
          sound: "Da",
          clue: "Melengkung kecil, tanpa titik",
          theme: "theme-honey",
        },
        {
          id: "dza",
          arabic: "ذَ",
          speechText: "ذَ",
          sound: "Dza",
          clue: "Melengkung kecil, 1 titik di atas",
          theme: "theme-sky",
        },
      ],
    },
    ro: {
      id: "ro",
      name: "Ro - Za",
      letters: [
        {
          id: "ro",
          arabic: "رَ",
          speechText: "رَ",
          sound: "Ro",
          clue: "Seperti sabit, tanpa titik",
          theme: "theme-mint",
        },
        {
          id: "za",
          arabic: "زَ",
          speechText: "زَ",
          sound: "Za",
          clue: "Seperti sabit, 1 titik di atas",
          theme: "theme-peach",
        },
      ],
    },
    sin: {
      id: "sin",
      name: "Sin - Syin",
      letters: [
        {
          id: "sa",
          arabic: "سَ",
          speechText: "سَ",
          sound: "Sa",
          clue: "Gigi ombak, tanpa titik",
          theme: "theme-honey",
        },
        {
          id: "sya",
          arabic: "شَ",
          speechText: "شَ",
          sound: "Sya",
          clue: "Gigi ombak, 3 titik di atas",
          theme: "theme-sky",
        },
      ],
    },
    shod: {
      id: "shod",
      name: "Shod - Dhod",
      letters: [
        {
          id: "sho",
          arabic: "صَ",
          speechText: "صَ",
          sound: "Sho",
          clue: "Bentuk bulat lonjong, tanpa titik",
          theme: "theme-mint",
        },
        {
          id: "dho",
          arabic: "ضَ",
          speechText: "ضَ",
          sound: "Dho",
          clue: "Bentuk bulat lonjong, 1 titik di atas",
          theme: "theme-peach",
        },
      ],
    },
    tho: {
      id: "tho",
      name: "Tho - Zho",
      letters: [
        {
          id: "tho",
          arabic: "طَ",
          speechText: "طَ",
          sound: "Tho",
          clue: "Ada tiang di atas, tanpa titik",
          theme: "theme-honey",
        },
        {
          id: "zho",
          arabic: "ظَ",
          speechText: "ظَ",
          sound: "Zho",
          clue: "Ada tiang di atas, 1 titik di atas",
          theme: "theme-sky",
        },
      ],
    },
    ain: {
      id: "ain",
      name: "'Ain - Ghoin",
      letters: [
        {
          id: "ain",
          arabic: "عَ",
          speechText: "عَ",
          sound: "‘A",
          clue: "Dua lengkung, tanpa titik",
          theme: "theme-mint",
        },
        {
          id: "gho",
          arabic: "غَ",
          speechText: "غَ",
          sound: "Gho",
          clue: "Dua lengkung, 1 titik di atas",
          theme: "theme-peach",
        },
      ],
    },
    fa: {
      id: "fa",
      name: "Fa - Qof",
      letters: [
        {
          id: "fa",
          arabic: "فَ",
          speechText: "فَ",
          sound: "Fa",
          clue: "Kepala bulat, 1 titik di atas",
          theme: "theme-honey",
        },
        {
          id: "qo",
          arabic: "قَ",
          speechText: "قَ",
          sound: "Qo",
          clue: "Kepala bulat, 2 titik di atas",
          theme: "theme-sky",
        },
      ],
    },
    lainnya: {
      id: "lainnya",
      name: "Kaf - Ya",
      letters: [
        {
          id: "ka",
          arabic: "كَ",
          speechText: "كَ",
          sound: "Ka",
          clue: "Huruf Kaf, tanpa titik",
          theme: "theme-honey",
        },
        {
          id: "la",
          arabic: "لَ",
          speechText: "لَ",
          sound: "La",
          clue: "Seperti kail pancing",
          theme: "theme-sky",
        },
        {
          id: "ma",
          arabic: "مَ",
          speechText: "مَ",
          sound: "Ma",
          clue: "Bulat kecil dengan ekor",
          theme: "theme-mint",
        },
        {
          id: "na",
          arabic: "نَ",
          speechText: "نَ",
          sound: "Na",
          clue: "Mangkuk, 1 titik di atas",
          theme: "theme-peach",
        },
        {
          id: "wa",
          arabic: "وَ",
          speechText: "وَ",
          sound: "Wa",
          clue: "Kepala bulat berekor",
          theme: "theme-honey",
        },
        {
          id: "ha_besar",
          arabic: "هَ",
          speechText: "هَ",
          sound: "Ha",
          clue: "Huruf Ha lembut",
          theme: "theme-sky",
        },
        {
          id: "ya",
          arabic: "يَ",
          speechText: "يَ",
          sound: "Ya",
          clue: "2 titik di bawah",
          theme: "theme-mint",
        },
      ],
    },
  };

  /**
   * AudioEngine: Synthesizes tactile UI sounds via Web Audio API
   * and pronounces Arabic fathah letters via Web Speech API (ar-SA).
   */
  class AudioEngine {
    constructor(onFallbackNotice) {
      this.ctx = null;
      this.isMuted = false;
      this.arabicVoice = null;
      this.voicesLoaded = false;
      this.speakTimerId = null;
      this.onFallbackNotice = onFallbackNotice;

      this.supportsSpeech =
        typeof window !== "undefined" &&
        "speechSynthesis" in window &&
        typeof window.SpeechSynthesisUtterance === "function";

      if (this.supportsSpeech) {
        this.loadVoices();
        if (typeof window.speechSynthesis.addEventListener === "function") {
          window.speechSynthesis.addEventListener("voiceschanged", () => this.loadVoices());
        } else {
          window.speechSynthesis.onvoiceschanged = () => this.loadVoices();
        }
      }
    }

    ensureContext() {
      if (this.ctx) {
        if (this.ctx.state === "suspended") {
          this.ctx.resume().catch(() => {});
        }
        return this.ctx;
      }

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;

      try {
        this.ctx = new AudioCtx();
        if (this.ctx.state === "suspended") {
          this.ctx.resume().catch(() => {});
        }
      } catch (_err) {
        this.ctx = null;
      }
      return this.ctx;
    }

    loadVoices() {
      if (!this.supportsSpeech) return;
      const voices = window.speechSynthesis.getVoices();
      if (!voices || voices.length === 0) return;

      this.voicesLoaded = true;
      this.arabicVoice =
        voices.find((v) => v.lang && v.lang.toLowerCase() === "ar-sa") ||
        voices.find((v) => v.lang && v.lang.toLowerCase().startsWith("ar")) ||
        null;
    }

    setMuted(muted) {
      this.isMuted = Boolean(muted);
      if (this.isMuted) {
        this.stopAllSpeech();
      }
    }

    stopAllSpeech() {
      if (this.speakTimerId !== null) {
        window.clearTimeout(this.speakTimerId);
        this.speakTimerId = null;
      }
      if (this.supportsSpeech) {
        try {
          window.speechSynthesis.cancel();
        } catch (_err) {
          // Ignore browsers that throw on empty cancel
        }
      }
    }

    /** Soft bubble "pop" on card click */
    playPop() {
      if (this.isMuted) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(260, now);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.085);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.22, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.12);
    }

    /** Rising "ting" on interaction / tab or family switch */
    playTing() {
      if (this.isMuted) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.exponentialRampToValueAtTime(990, now + 0.11);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.24);
    }

    /** Cheerful 3-note chime (C5 - E5 - G5) for success / star earned */
    playChime() {
      if (this.isMuted) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const notes = [523.25, 659.25, 783.99];
      const baseTime = ctx.currentTime;

      notes.forEach((freq, idx) => {
        const start = baseTime + idx * 0.1;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, start);

        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(0.17, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.36);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.38);
      });
    }

    /** Gentle playful "boing" for retry */
    playBoing() {
      if (this.isMuted) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(360, now + 0.08);
      osc.frequency.exponentialRampToValueAtTime(195, now + 0.18);
      osc.frequency.exponentialRampToValueAtTime(270, now + 0.28);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.31);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.33);
    }

    /**
     * Gentle melodic fallback when Arabic TTS voice is unavailable.
     */
    playFallbackMelody() {
      if (this.isMuted) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.linearRampToValueAtTime(523.25, now + 0.14);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.12, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.3);
    }

    /**
     * Speaks an Arabic fathah letter using Web Speech API (ar-SA, rate 0.85).
     * Gracefully falls back if Arabic TTS voice is unavailable.
     */
    speakArabic(letter) {
      if (this.isMuted || !letter) return;

      this.stopAllSpeech();

      if (!this.supportsSpeech) {
        this.playFallbackMelody();
        this.onFallbackNotice(
          `Perangkat ini belum mendukung suara otomatis. Cara baca: "${letter.sound}".`
        );
        return;
      }

      if (!this.voicesLoaded) {
        this.loadVoices();
      }

      // If voices are loaded and no Arabic voice exists, give a gentle fallback.
      if (this.voicesLoaded && !this.arabicVoice) {
        this.playFallbackMelody();
        this.onFallbackNotice(
          `Suara Bahasa Arab (ar-SA) belum tersedia di browser ini. Cara baca: "${letter.sound}".`
        );
        return;
      }

      this.onFallbackNotice("");

      this.speakTimerId = window.setTimeout(() => {
        this.speakTimerId = null;
        if (this.isMuted) return;

        try {
          const utterance = new SpeechSynthesisUtterance(letter.speechText || letter.arabic);
          utterance.lang = "ar-SA";
          utterance.rate = 0.85;
          utterance.pitch = 1.05;
          if (this.arabicVoice) {
            utterance.voice = this.arabicVoice;
          }
          utterance.onerror = () => {
            if (!this.isMuted) {
              this.onFallbackNotice(
                `Suara Bahasa Arab sedang tidak dapat diputar. Cara baca: "${letter.sound}".`
              );
            }
          };
          window.speechSynthesis.speak(utterance);
        } catch (_err) {
          this.playFallbackMelody();
          this.onFallbackNotice(
            `Suara Bahasa Arab tidak tersedia. Cara baca: "${letter.sound}".`
          );
        }
      }, 85);
    }
  }

  /* ------------------------------------------------------------------------
     State & DOM References
     ------------------------------------------------------------------------ */
  const state = {
    activeMode: "board",
    activeFamilyId: "perahu",
    selectedLetterId: "alif",
    exploredIds: new Set(),
    stars: 0,
  };

  const dom = {
    tabButtons: Array.from(document.querySelectorAll(".tab-btn")),
    panels: {
      board: document.getElementById("panel-board"),
      dots: document.getElementById("panel-dots"),
      train: document.getElementById("panel-train"),
    },
    backButtons: Array.from(document.querySelectorAll("[data-goto]")),
    familyButtons: Array.from(document.querySelectorAll(".family-btn")),
    letterGrid: document.getElementById("letter-grid"),
    bannerArabic: document.getElementById("banner-arabic"),
    bannerSound: document.getElementById("banner-sound"),
    bannerHint: document.getElementById("banner-hint"),
    replayBtn: document.getElementById("replay-btn"),
    starCounter: document.getElementById("star-counter"),
    starText: document.getElementById("star-text"),
    muteToggle: document.getElementById("mute-toggle"),
    muteIcon: document.getElementById("mute-icon"),
    muteLabel: document.getElementById("mute-label"),
    audioNotice: document.getElementById("audio-notice"),
  };

  const showAudioNotice = (message) => {
    if (!message) {
      dom.audioNotice.hidden = true;
      dom.audioNotice.textContent = "";
      return;
    }
    dom.audioNotice.textContent = message;
    dom.audioNotice.hidden = false;
  };

  const audio = new AudioEngine(showAudioNotice);

  /* ------------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------------ */
  function getActiveFamily() {
    return FAMILIES[state.activeFamilyId] || FAMILIES.perahu;
  }

  function findLetterById(letterId) {
    const allFamilies = Object.values(FAMILIES);
    for (const family of allFamilies) {
      const match = family.letters.find((item) => item.id === letterId);
      if (match) return match;
    }
    return null;
  }

  function updateStarUI(celebrate = false) {
    dom.starText.textContent = `${state.stars}/${MAX_STARS}`;
    dom.starCounter.setAttribute("aria-label", `Progres bintang: ${state.stars} dari ${MAX_STARS}`);

    if (celebrate) {
      dom.starCounter.classList.remove("is-celebrating");
      // Force reflow so animation replays reliably
      void dom.starCounter.offsetWidth;
      dom.starCounter.classList.add("is-celebrating");
    }
  }

  function updateActiveBanner(letter) {
    if (!letter) return;
    dom.bannerArabic.textContent = letter.arabic;
    dom.bannerSound.textContent = `Dibaca: ${letter.sound}`;
    dom.bannerHint.textContent = letter.clue;
  }

  function triggerBounce(cardEl) {
    if (!cardEl) return;
    cardEl.classList.remove("is-bouncing");
    void cardEl.offsetWidth;
    cardEl.classList.add("is-bouncing");
  }

  function handleLetterClick(letter, cardEl) {
    state.selectedLetterId = letter.id;

    // Highlight selected card
    const cards = dom.letterGrid.querySelectorAll(".letter-card");
    cards.forEach((btn) => {
      const isSelected = btn.dataset.letterId === letter.id;
      btn.classList.toggle("is-selected", isSelected);
      btn.setAttribute("aria-pressed", String(isSelected));
    });

    triggerBounce(cardEl);
    updateActiveBanner(letter);

    // Sound: soft pop + Arabic fathah TTS
    audio.playPop();
    audio.speakArabic(letter);

    // Award a star for each new unique letter explored (up to 5/5)
    if (!state.exploredIds.has(letter.id)) {
      state.exploredIds.add(letter.id);
      cardEl.classList.add("is-explored");

      if (state.stars < MAX_STARS) {
        state.stars += 1;
        updateStarUI(true);
        window.setTimeout(() => {
          audio.playChime();
        }, 280);
      }
    }
  }

  function renderLetterGrid() {
    const family = getActiveFamily();
    dom.letterGrid.classList.toggle("is-three", family.letters.length === 3);
    dom.letterGrid.innerHTML = "";

    const fragment = document.createDocumentFragment();

    family.letters.forEach((letter) => {
      const card = document.createElement("button");
      const isSelected = state.selectedLetterId === letter.id;
      const isExplored = state.exploredIds.has(letter.id);

      card.type = "button";
      card.className = `letter-card ${letter.theme}`;
      if (isSelected) card.classList.add("is-selected");
      if (isExplored) card.classList.add("is-explored");

      card.dataset.letterId = letter.id;
      card.setAttribute("aria-pressed", String(isSelected));
      card.setAttribute("aria-label", `Huruf ${letter.sound}, ${letter.clue}`);

      const badge = document.createElement("span");
      badge.className = "letter-star-badge";
      badge.setAttribute("aria-hidden", "true");
      badge.textContent = "⭐";

      const arabic = document.createElement("span");
      arabic.className = "letter-arabic";
      arabic.lang = "ar";
      arabic.dir = "rtl";
      arabic.textContent = letter.arabic;

      const translit = document.createElement("span");
      translit.className = "letter-translit";
      translit.textContent = letter.sound;

      const clue = document.createElement("span");
      clue.className = "letter-clue";
      clue.textContent = letter.clue;

      card.append(badge, arabic, translit, clue);
      card.addEventListener("click", () => handleLetterClick(letter, card));
      fragment.appendChild(card);
    });

    dom.letterGrid.appendChild(fragment);
  }

  function switchFamily(familyId) {
    if (!FAMILIES[familyId] || state.activeFamilyId === familyId) return;

    state.activeFamilyId = familyId;
    const family = getActiveFamily();
    state.selectedLetterId = family.letters[0].id;

    dom.familyButtons.forEach((btn) => {
      const active = btn.dataset.family === familyId;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    audio.stopAllSpeech();
    audio.playTing();
    showAudioNotice("");
    renderLetterGrid();
    updateActiveBanner(family.letters[0]);
    syncTrainFamilyUI();
  }

  function switchMode(mode) {
    if (!dom.panels[mode]) return;
    state.activeMode = mode;

    dom.tabButtons.forEach((btn) => {
      const isActive = btn.dataset.mode === mode;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-selected", String(isActive));
    });

    Object.entries(dom.panels).forEach(([key, panel]) => {
      const isActive = key === mode;
      panel.hidden = !isActive;
      panel.classList.toggle("is-active", isActive);
    });

    audio.stopAllSpeech();
    audio.playTing();
    handlePhase2ModeChange(mode);
  }

  function toggleMute() {
    const nextMuted = !audio.isMuted;
    audio.setMuted(nextMuted);
    if (nextMuted) {
      stopPhase2SpeechTimers();
    }

    dom.muteToggle.classList.toggle("is-muted", nextMuted);
    dom.muteToggle.setAttribute("aria-pressed", String(nextMuted));
    dom.muteToggle.setAttribute("aria-label", nextMuted ? "Nyalakan suara" : "Matikan suara");
    dom.muteIcon.textContent = nextMuted ? "🔇" : "🔊";
    dom.muteLabel.textContent = nextMuted ? "Bisukan" : "Suara";

    if (!nextMuted) {
      audio.playTing();
    }
  }

  /* ------------------------------------------------------------------------
     Event Wiring
     ------------------------------------------------------------------------ */
  dom.tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => switchMode(btn.dataset.mode));
  });

  dom.backButtons.forEach((btn) => {
    btn.addEventListener("click", () => switchMode(btn.dataset.goto));
  });

  dom.familyButtons.forEach((btn) => {
    btn.addEventListener("click", () => switchFamily(btn.dataset.family));
  });

  dom.muteToggle.addEventListener("click", toggleMute);

  dom.replayBtn.addEventListener("click", () => {
    const letter = findLetterById(state.selectedLetterId);
    if (!letter) {
      audio.playBoing();
      return;
    }

    const cardEl = dom.letterGrid.querySelector(`[data-letter-id="${letter.id}"]`);
    triggerBounce(cardEl);
    audio.playPop();
    audio.speakArabic(letter);
  });

  /* ------------------------------------------------------------------------
     Initial Render
     ------------------------------------------------------------------------ */
  renderLetterGrid();
  updateActiveBanner(getActiveFamily().letters[0]);
  updateStarUI(false);

  /* ========================================================================
     Phase 2: Mode 2 (Sulap Titik) & Mode 3 (Kereta Iqro')
     ======================================================================== */

  const DOT_CHALLENGES = [
    {
      id: "ta",
      baseShape: "ٮ",
      targetArabic: "تَ",
      speechText: "تَ",
      sound: "TA",
      targetTop: 2,
      targetBottom: 0,
      bottomLabel: "Bawah",
    },
    {
      id: "ba",
      baseShape: "ٮ",
      targetArabic: "بَ",
      speechText: "بَ",
      sound: "BA",
      targetTop: 0,
      targetBottom: 1,
      bottomLabel: "Bawah",
    },
    {
      id: "tsa",
      baseShape: "ٮ",
      targetArabic: "ثَ",
      speechText: "ثَ",
      sound: "TSA",
      targetTop: 3,
      targetBottom: 0,
      bottomLabel: "Bawah",
    },
    {
      id: "ja",
      baseShape: "ح",
      targetArabic: "جَ",
      speechText: "جَ",
      sound: "JA",
      targetTop: 0,
      targetBottom: 1,
      bottomLabel: "Bawah / Dalam",
    },
    {
      id: "kho",
      baseShape: "ح",
      targetArabic: "خَ",
      speechText: "خَ",
      sound: "KHO",
      targetTop: 1,
      targetBottom: 0,
      bottomLabel: "Bawah / Dalam",
    },
    {
      id: "ha",
      baseShape: "ح",
      targetArabic: "حَ",
      speechText: "حَ",
      sound: "HA",
      targetTop: 0,
      targetBottom: 0,
      bottomLabel: "Bawah / Dalam",
    },
    {
      id: "dza",
      baseShape: "د",
      targetArabic: "ذَ",
      speechText: "ذَ",
      sound: "DZA",
      targetTop: 1,
      targetBottom: 0,
      bottomLabel: "Bawah",
    },
    {
      id: "da",
      baseShape: "د",
      targetArabic: "دَ",
      speechText: "دَ",
      sound: "DA",
      targetTop: 0,
      targetBottom: 0,
      bottomLabel: "Bawah",
    },
    {
      id: "za",
      baseShape: "ر",
      targetArabic: "زَ",
      speechText: "زَ",
      sound: "ZA",
      targetTop: 1,
      targetBottom: 0,
      bottomLabel: "Bawah",
    },
    {
      id: "ro",
      baseShape: "ر",
      targetArabic: "رَ",
      speechText: "رَ",
      sound: "RO",
      targetTop: 0,
      targetBottom: 0,
      bottomLabel: "Bawah",
    },
    {
      id: "sya",
      baseShape: "س",
      targetArabic: "شَ",
      speechText: "شَ",
      sound: "SYA",
      targetTop: 3,
      targetBottom: 0,
      bottomLabel: "Bawah",
    },
    {
      id: "sa",
      baseShape: "س",
      targetArabic: "سَ",
      speechText: "سَ",
      sound: "SA",
      targetTop: 0,
      targetBottom: 0,
      bottomLabel: "Bawah",
    },
    {
      id: "dho",
      baseShape: "ص",
      targetArabic: "ضَ",
      speechText: "ضَ",
      sound: "DHO",
      targetTop: 1,
      targetBottom: 0,
      bottomLabel: "Bawah",
    },
    {
      id: "sho",
      baseShape: "ص",
      targetArabic: "صَ",
      speechText: "صَ",
      sound: "SHO",
      targetTop: 0,
      targetBottom: 0,
      bottomLabel: "Bawah",
    },
    {
      id: "zho",
      baseShape: "ط",
      targetArabic: "ظَ",
      speechText: "ظَ",
      sound: "ZHO",
      targetTop: 1,
      targetBottom: 0,
      bottomLabel: "Bawah",
    },
    {
      id: "tho",
      baseShape: "ط",
      targetArabic: "طَ",
      speechText: "طَ",
      sound: "THO",
      targetTop: 0,
      targetBottom: 0,
      bottomLabel: "Bawah",
    },
    {
      id: "gho",
      baseShape: "ع",
      targetArabic: "غَ",
      speechText: "غَ",
      sound: "GHO",
      targetTop: 1,
      targetBottom: 0,
      bottomLabel: "Bawah",
    },
    {
      id: "ain",
      baseShape: "ع",
      targetArabic: "عَ",
      speechText: "عَ",
      sound: "‘A",
      targetTop: 0,
      targetBottom: 0,
      bottomLabel: "Bawah",
    },
    {
      id: "fa",
      baseShape: "ڡ",
      targetArabic: "فَ",
      speechText: "فَ",
      sound: "FA",
      targetTop: 1,
      targetBottom: 0,
      bottomLabel: "Bawah",
    },
    {
      id: "qo",
      baseShape: "ڡ",
      targetArabic: "قَ",
      speechText: "قَ",
      sound: "QO",
      targetTop: 2,
      targetBottom: 0,
      bottomLabel: "Bawah",
    },
    {
      id: "na",
      baseShape: "ں",
      targetArabic: "نَ",
      speechText: "نَ",
      sound: "NA",
      targetTop: 1,
      targetBottom: 0,
      bottomLabel: "Bawah",
    },
    {
      id: "ya",
      baseShape: "ى",
      targetArabic: "يَ",
      speechText: "يَ",
      sound: "YA",
      targetTop: 0,
      targetBottom: 2,
      bottomLabel: "Bawah",
    },
  ];

  const dotsState = {
    challengeIndex: 0,
    topDots: 0,
    bottomDots: 0,
    isSolved: false,
    promptTimerId: null,
    rewardTimerId: null,
  };

  const trainState = {
    cars: [null, null, null],
    isPlaying: false,
    playbackToken: 0,
    stepTimerId: null,
  };

  const p2Dom = {
    dotsPromptText: document.getElementById("dots-prompt-text"),
    dotsFeedback: document.getElementById("dots-feedback"),
    dotsListenBtn: document.getElementById("dots-listen-btn"),
    dotsStage: document.getElementById("dots-stage"),
    dotsConfetti: document.getElementById("dots-confetti"),
    dotsZoneTop: document.getElementById("dots-zone-top"),
    dotsZoneBottom: document.getElementById("dots-zone-bottom"),
    dotsZoneBottomLabel: document.getElementById("dots-zone-bottom-label"),
    dotsRenderTop: document.getElementById("dots-render-top"),
    dotsRenderBottom: document.getElementById("dots-render-bottom"),
    dotsCountTop: document.getElementById("dots-count-top"),
    dotsCountBottom: document.getElementById("dots-count-bottom"),
    dotsBaseLetter: document.getElementById("dots-base-letter"),
    dotsCheckBtn: document.getElementById("dots-check-btn"),
    dotsNextBtn: document.getElementById("dots-next-btn"),

    trainFamilyBtns: Array.from(document.querySelectorAll(".train-family-btn")),
    trainTrack: document.getElementById("train-track"),
    trainCars: Array.from(document.querySelectorAll(".train-car")),
    trainStatus: document.getElementById("train-status"),
    trainPalette: document.getElementById("train-palette"),
    trainPlayBtn: document.getElementById("train-play-btn"),
    trainResetBtn: document.getElementById("train-reset-btn"),
  };

  function clearDotsTimers() {
    if (dotsState.promptTimerId !== null) {
      window.clearTimeout(dotsState.promptTimerId);
      dotsState.promptTimerId = null;
    }
    if (dotsState.rewardTimerId !== null) {
      window.clearTimeout(dotsState.rewardTimerId);
      dotsState.rewardTimerId = null;
    }
  }

  function stopTrainPlayback() {
    trainState.playbackToken += 1;
    trainState.isPlaying = false;
    if (trainState.stepTimerId !== null) {
      window.clearTimeout(trainState.stepTimerId);
      trainState.stepTimerId = null;
    }
    p2Dom.trainCars.forEach((carEl) => carEl.classList.remove("is-playing"));
    if (p2Dom.trainPlayBtn) {
      p2Dom.trainPlayBtn.classList.remove("is-playing");
      p2Dom.trainPlayBtn.textContent = "▶️ Mainkan Semua";
    }
  }

  function stopPhase2SpeechTimers() {
    clearDotsTimers();
    stopTrainPlayback();
  }

  function handlePhase2ModeChange(mode) {
    if (mode !== "train") {
      stopTrainPlayback();
    }
    if (mode !== "dots") {
      clearDotsTimers();
    } else {
      scheduleDotsPrompt();
    }
  }

  /* ------------------------------------------------------------------------
     Mode 2: Sulap Titik
     ------------------------------------------------------------------------ */
  function getCurrentDotChallenge() {
    return DOT_CHALLENGES[dotsState.challengeIndex] || DOT_CHALLENGES[0];
  }

  function speakIndonesianPrompt(text) {
    if (audio.isMuted || !audio.supportsSpeech || !text) return;
    audio.stopAllSpeech();

    try {
      const voices = window.speechSynthesis.getVoices() || [];
      const idVoice = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith("id")) || null;
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "id-ID";
      utterance.rate = 0.92;
      utterance.pitch = 1.06;
      if (idVoice) {
        utterance.voice = idVoice;
      }
      utterance.onerror = () => {};
      window.speechSynthesis.speak(utterance);
    } catch (_err) {
      // Gracefully ignore speech errors when Indonesian TTS is unavailable
    }
  }

  function scheduleDotsPrompt() {
    clearDotsTimers();
    if (audio.isMuted || state.activeMode !== "dots") return;
    const ch = getCurrentDotChallenge();
    dotsState.promptTimerId = window.setTimeout(() => {
      dotsState.promptTimerId = null;
      if (!audio.isMuted && state.activeMode === "dots") {
        speakIndonesianPrompt(`Ayo buat huruf ${ch.sound}!`);
      }
    }, 260);
  }

  function renderDotsCluster(containerEl, count) {
    containerEl.innerHTML = "";
    containerEl.classList.toggle("count-3", count === 3);

    for (let i = 0; i < count; i += 1) {
      const dot = document.createElement("span");
      dot.className = "hijaiyah-dot";
      containerEl.appendChild(dot);
    }
  }

  function updateDotsZonesUI() {
    renderDotsCluster(p2Dom.dotsRenderTop, dotsState.topDots);
    renderDotsCluster(p2Dom.dotsRenderBottom, dotsState.bottomDots);

    p2Dom.dotsCountTop.textContent = `${dotsState.topDots} titik`;
    p2Dom.dotsCountBottom.textContent = `${dotsState.bottomDots} titik`;

    p2Dom.dotsZoneTop.classList.toggle("has-dots", dotsState.topDots > 0);
    p2Dom.dotsZoneBottom.classList.toggle("has-dots", dotsState.bottomDots > 0);

    p2Dom.dotsZoneTop.setAttribute("aria-label", `Zona titik atas, ${dotsState.topDots} titik`);
    p2Dom.dotsZoneBottom.setAttribute(
      "aria-label",
      `Zona titik bawah, ${dotsState.bottomDots} titik`
    );
  }

  function renderDotsChallenge() {
    const ch = getCurrentDotChallenge();
    p2Dom.dotsPromptText.textContent = `Ayo buat huruf ${ch.sound}!`;
    p2Dom.dotsBaseLetter.textContent = ch.baseShape;
    p2Dom.dotsZoneBottomLabel.textContent = ch.bottomLabel;
    p2Dom.dotsFeedback.textContent = "Ketuk kotak Atas atau Bawah untuk menaruh titik!";
    p2Dom.dotsNextBtn.textContent = dotsState.isSolved ? "➡️ Soal Berikutnya" : "🎲 Soal Lain";

    p2Dom.dotsStage.classList.remove("is-correct", "is-shaking");
    p2Dom.dotsConfetti.innerHTML = "";
    updateDotsZonesUI();
  }

  function triggerShake(el) {
    if (!el) return;
    el.classList.remove("is-shaking");
    void el.offsetWidth;
    el.classList.add("is-shaking");
  }

  function spawnDotsConfetti() {
    p2Dom.dotsConfetti.innerHTML = "";
    const symbols = ["⭐", "✨", "🌟", "💛", "🎉", "⭐", "✨", "🌟", "💚", "⭐"];

    symbols.forEach((symbol, index) => {
      const piece = document.createElement("span");
      const angle = (index / symbols.length) * Math.PI * 2;
      const dist = 95 + (index % 3) * 38;
      const tx = Math.round(Math.cos(angle) * dist);
      const ty = Math.round(Math.sin(angle) * dist - 20);
      const rot = (index % 2 === 0 ? 1 : -1) * (120 + index * 18);

      piece.className = "confetti-piece";
      piece.textContent = symbol;
      piece.style.setProperty("--tx", `${tx}px`);
      piece.style.setProperty("--ty", `${ty}px`);
      piece.style.setProperty("--rot", `${rot}deg`);
      p2Dom.dotsConfetti.appendChild(piece);
    });

    window.setTimeout(() => {
      p2Dom.dotsConfetti.innerHTML = "";
    }, 900);
  }

  function handleCheckDots() {
    const ch = getCurrentDotChallenge();
    const isCorrect =
      dotsState.topDots === ch.targetTop && dotsState.bottomDots === ch.targetBottom;

    if (isCorrect) {
      clearDotsTimers();
      p2Dom.dotsStage.classList.remove("is-shaking");
      p2Dom.dotsStage.classList.add("is-correct");
      p2Dom.dotsBaseLetter.textContent = ch.targetArabic;
      p2Dom.dotsFeedback.textContent = `Hebat! Benar sekali, itu huruf ${ch.sound} (${ch.targetArabic})!`;
      spawnDotsConfetti();
      audio.playChime();

      if (!dotsState.isSolved) {
        dotsState.isSolved = true;
        if (state.stars < MAX_STARS) {
          state.stars += 1;
          updateStarUI(true);
        }
        p2Dom.dotsNextBtn.textContent = "➡️ Soal Berikutnya";
      }

      dotsState.rewardTimerId = window.setTimeout(() => {
        dotsState.rewardTimerId = null;
        if (!audio.isMuted && state.activeMode === "dots") {
          audio.speakArabic({
            arabic: ch.targetArabic,
            speechText: ch.speechText,
            sound: ch.sound,
          });
        }
      }, 360);
      return;
    }

    audio.playBoing();
    triggerShake(p2Dom.dotsStage);
    p2Dom.dotsFeedback.textContent =
      "Ups, belum tepat! Coba ketuk kotak Atas atau Bawah lagi ya!";
  }

  p2Dom.dotsZoneTop.addEventListener("click", () => {
    if (dotsState.isSolved) return;
    dotsState.topDots = (dotsState.topDots + 1) % 4;
    p2Dom.dotsStage.classList.remove("is-shaking");
    audio.playTing();
    updateDotsZonesUI();
  });

  p2Dom.dotsZoneBottom.addEventListener("click", () => {
    if (dotsState.isSolved) return;
    dotsState.bottomDots = (dotsState.bottomDots + 1) % 4;
    p2Dom.dotsStage.classList.remove("is-shaking");
    audio.playTing();
    updateDotsZonesUI();
  });

  p2Dom.dotsListenBtn.addEventListener("click", () => {
    const ch = getCurrentDotChallenge();
    audio.playPop();
    speakIndonesianPrompt(`Ayo buat huruf ${ch.sound}!`);
  });

  p2Dom.dotsCheckBtn.addEventListener("click", handleCheckDots);

  p2Dom.dotsNextBtn.addEventListener("click", () => {
    dotsState.challengeIndex = (dotsState.challengeIndex + 1) % DOT_CHALLENGES.length;
    dotsState.topDots = 0;
    dotsState.bottomDots = 0;
    dotsState.isSolved = false;
    audio.playTing();
    renderDotsChallenge();
    scheduleDotsPrompt();
  });

  /* ------------------------------------------------------------------------
     Mode 3: Kereta Iqro' (Strict RTL: index 0 = right, 1 = middle, 2 = left)
     ------------------------------------------------------------------------ */
  function getTrainSummaryText() {
    const filled = trainState.cars.filter(Boolean).map((item) => item.sound);
    if (filled.length === 0) {
      return "Ketuk huruf di bawah untuk mengisi gerbong kanan dulu!";
    }
    return `Gerbong terisi (kanan ke kiri): ${filled.join(" • ")}`;
  }

  function renderTrainCars() {
    const positions = ["kanan", "tengah", "kiri"];
    p2Dom.trainCars.forEach((carEl, idx) => {
      const letter = trainState.cars[idx];
      const letterSpan = carEl.querySelector(".car-letter");
      const soundSpan = carEl.querySelector(".car-sound");

      carEl.classList.toggle("is-filled", Boolean(letter));
      if (letter) {
        letterSpan.textContent = letter.arabic;
        soundSpan.textContent = letter.sound;
        carEl.setAttribute("aria-label", `Gerbong ${idx + 1} (${positions[idx]}), huruf ${letter.sound}`);
      } else {
        letterSpan.textContent = "+";
        soundSpan.textContent = "Kosong";
        carEl.setAttribute("aria-label", `Gerbong ${idx + 1} (${positions[idx]}), kosong`);
      }
    });
  }

  function renderTrainPalette() {
    const family = getActiveFamily();
    p2Dom.trainPalette.classList.toggle("is-three", family.letters.length === 3);
    p2Dom.trainPalette.innerHTML = "";

    const fragment = document.createDocumentFragment();
    family.letters.forEach((letter) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `train-letter-btn ${letter.theme}`;
      btn.setAttribute("aria-label", `Masukkan huruf ${letter.sound} ke kereta`);

      const arabic = document.createElement("span");
      arabic.className = "train-letter-arabic";
      arabic.lang = "ar";
      arabic.dir = "rtl";
      arabic.textContent = letter.arabic;

      const sound = document.createElement("span");
      sound.className = "train-letter-sound";
      sound.textContent = letter.sound;

      btn.append(arabic, sound);
      btn.addEventListener("click", () => handleTrainLetterPick(letter));
      fragment.appendChild(btn);
    });

    p2Dom.trainPalette.appendChild(fragment);
  }

  function syncTrainFamilyUI() {
    p2Dom.trainFamilyBtns.forEach((btn) => {
      const active = btn.dataset.trainFamily === state.activeFamilyId;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
    renderTrainPalette();
  }

  function handleTrainLetterPick(letter) {
    stopTrainPlayback();
    const nextSlot = trainState.cars.indexOf(null);

    if (nextSlot === -1) {
      audio.playBoing();
      triggerShake(p2Dom.trainTrack);
      p2Dom.trainStatus.textContent =
        "Semua gerbong sudah penuh! Tekan Mainkan Semua atau Reset Kereta.";
      return;
    }

    trainState.cars[nextSlot] = letter;
    renderTrainCars();

    const carEl = p2Dom.trainCars[nextSlot];
    triggerBounce(carEl);
    audio.playPop();
    audio.speakArabic(letter);
    p2Dom.trainStatus.textContent = getTrainSummaryText();
  }

  function playAllTrainCars() {
    const filledIndices = [0, 1, 2].filter((idx) => trainState.cars[idx] !== null);
    if (filledIndices.length === 0) {
      audio.playBoing();
      triggerShake(p2Dom.trainTrack);
      p2Dom.trainStatus.textContent = "Kereta masih kosong! Pilih minimal 1 huruf dulu ya.";
      return;
    }

    stopTrainPlayback();
    const currentToken = trainState.playbackToken;
    trainState.isPlaying = true;
    p2Dom.trainPlayBtn.classList.add("is-playing");
    p2Dom.trainPlayBtn.textContent = "🔊 Memainkan...";

    let pos = 0;

    const playStep = () => {
      if (currentToken !== trainState.playbackToken || state.activeMode !== "train") {
        return;
      }

      if (pos >= filledIndices.length) {
        stopTrainPlayback();
        p2Dom.trainStatus.textContent = getTrainSummaryText();
        if (filledIndices.length === 3) {
          audio.playChime();
        }
        return;
      }

      const carIndex = filledIndices[pos];
      const letter = trainState.cars[carIndex];

      p2Dom.trainCars.forEach((carEl, idx) => {
        carEl.classList.toggle("is-playing", idx === carIndex);
      });

      p2Dom.trainStatus.textContent = `Membaca gerbong ${carIndex + 1}: ${letter.sound} (${letter.arabic})`;
      audio.playPop();
      audio.speakArabic(letter);

      pos += 1;
      trainState.stepTimerId = window.setTimeout(playStep, 950);
    };

    playStep();
  }

  p2Dom.trainFamilyBtns.forEach((btn) => {
    btn.addEventListener("click", () => switchFamily(btn.dataset.trainFamily));
  });

  p2Dom.trainCars.forEach((carEl, idx) => {
    carEl.addEventListener("click", () => {
      const letter = trainState.cars[idx];
      if (!letter) {
        audio.playBoing();
        return;
      }
      stopTrainPlayback();
      triggerBounce(carEl);
      audio.playPop();
      audio.speakArabic(letter);
    });
  });

  p2Dom.trainPlayBtn.addEventListener("click", playAllTrainCars);

  p2Dom.trainResetBtn.addEventListener("click", () => {
    stopTrainPlayback();
    trainState.cars = [null, null, null];
    renderTrainCars();
    audio.playTing();
    p2Dom.trainStatus.textContent = getTrainSummaryText();
  });

  renderDotsChallenge();
  syncTrainFamilyUI();
  renderTrainCars();
})();
