/* ==========================================================================
   Papan Bunyi Hijaiyah — Phase 1 App Logic & Zero-MP3 Audio Engine
   Vanilla ES6+, Web Audio API synthesizer + Web Speech API (ar-SA)
   ========================================================================== */

(() => {
  "use strict";

  const STORAGE_KEY = "iqro_play_progress_v1";

  const BUNDLED_MP3_MODES = new Set(["fathah", "kasrah", "dhommah", "nama"]);

  const HARAKAT_CONFIG = {
    fathah: { id: "fathah", mark: "\u064E", vowel: "a" },
    kasrah: { id: "kasrah", mark: "\u0650", vowel: "i" },
    dhommah: { id: "dhommah", mark: "\u064F", vowel: "u" },
    nama: { id: "nama", mark: "", vowel: "" },
    fathatain: { id: "fathatain", mark: "\u064B", vowel: "an", advanced: true },
    kasratain: { id: "kasratain", mark: "\u064D", vowel: "in", advanced: true },
    dhommatain: { id: "dhommatain", mark: "\u064C", vowel: "un", advanced: true },
    mad_a: { id: "mad_a", mark: "\u064E\u0627", vowel: "aa", advanced: true },
    mad_i: { id: "mad_i", mark: "\u0650\u064A", vowel: "ii", advanced: true },
    mad_u: { id: "mad_u", mark: "\u064F\u0648", vowel: "uu", advanced: true },
    sukun: { id: "sukun", mark: "\u0652", vowel: "", advanced: true },
  };

  const SUKUN_SOUNDS = {
    alif: "A'",
    ba: "Ab",
    ta: "At",
    tsa: "Ats",
    ja: "Aj",
    ha: "Ah",
    kho: "Akh",
    da: "Ad",
    dza: "Adz",
    ro: "Ar",
    za: "Az",
    sa: "As",
    sya: "Asy",
    sho: "Ash",
    dho: "Adh",
    tho: "Ath",
    zho: "Azh",
    ain: "A‘",
    gho: "Agh",
    fa: "Af",
    qo: "Aq",
    ka: "Ak",
    la: "Al",
    ma: "Am",
    na: "An",
    wa: "Aw",
    ha_besar: "Ah",
    ya: "Ay",
  };

  const LETTER_NAMES = {
    alif: "Alif",
    ba: "Ba'",
    ta: "Ta'",
    tsa: "Tsa'",
    ja: "Jim",
    ha: "Ha'",
    kho: "Kho'",
    da: "Dal",
    dza: "Dzal",
    ro: "Ro'",
    za: "Zai",
    sa: "Sin",
    sya: "Syin",
    sho: "Shod",
    dho: "Dhod",
    tho: "Tho'",
    zho: "Zho'",
    ain: "'Ain",
    gho: "Ghoin",
    fa: "Fa'",
    qo: "Qof",
    ka: "Kaf",
    la: "Lam",
    ma: "Mim",
    na: "Nun",
    wa: "Waw",
    ha_besar: "Ha",
    ya: "Ya'",
  };

  const MAKHROJ_ZONE_LABELS = {
    halq: "Tenggorokan",
    lisan: "Lidah",
    syafatan: "Bibir",
    jauf: "Rongga Mulut",
    khaisyum: "Hidung / Bibir",
  };

  const FAMILIES = {
    perahu: {
      id: "perahu",
      name: "Perahu",
      emoji: "⛵",
      letters: [
        {
          id: "alif",
          arabic: "اَ",
          speechText: "أَ",
          sound: "A",
          ttsId: "a",
          clue: "Berdiri lurus seperti tiang",
          makhrojZone: "jauf",
          makhrojParts: ["throat-low", "palate"],
          makhrojTip: "Buka mulut santai, suara keluar bersih dari rongga mulut.",
          theme: "theme-honey",
        },
        {
          id: "ba",
          arabic: "بَ",
          speechText: "بَ",
          sound: "Ba",
          ttsId: "ba",
          clue: "Perahu, 1 titik di bawah",
          makhrojZone: "syafatan",
          makhrojParts: ["lips"],
          makhrojTip: "Rapatkan kedua bibir, lalu lepas lembut.",
          theme: "theme-sky",
        },
        {
          id: "ta",
          arabic: "تَ",
          speechText: "تَ",
          sound: "Ta",
          ttsId: "ta",
          clue: "Perahu, 2 titik di atas",
          makhrojZone: "lisan",
          makhrojParts: ["tongue-tip", "upper-incisors"],
          makhrojTip: "Ujung lidah sentuh pangkal gigi depan atas.",
          theme: "theme-mint",
        },
        {
          id: "tsa",
          arabic: "ثَ",
          speechText: "ثَ",
          sound: "Tsa",
          ttsId: "sa",
          clue: "Perahu, 3 titik di atas",
          makhrojZone: "lisan",
          makhrojParts: ["tongue-tip", "upper-incisors"],
          makhrojTip: "Ujung lidah mengintip di ujung gigi depan atas.",
          theme: "theme-peach",
        },
      ],
    },
    perut: {
      id: "perut",
      name: "Perut",
      emoji: "🫧",
      letters: [
        {
          id: "ja",
          arabic: "جَ",
          speechText: "جَ",
          sound: "Ja",
          ttsId: "ja",
          clue: "Perut bulat, 1 titik di dalam",
          makhrojZone: "lisan",
          makhrojParts: ["tongue-mid", "palate"],
          makhrojTip: "Tengah lidah tekan langit-langit atas.",
          theme: "theme-honey",
        },
        {
          id: "ha",
          arabic: "حَ",
          speechText: "حَ",
          sound: "Ha",
          ttsId: "ha",
          clue: "Perut bulat, tanpa titik",
          makhrojZone: "halq",
          makhrojParts: ["throat-mid"],
          makhrojTip: "Napas bersih dari tengah tenggorokan.",
          theme: "theme-sky",
        },
        {
          id: "kho",
          arabic: "خَ",
          speechText: "خَ",
          sound: "Kho",
          ttsId: "kho",
          clue: "Perut bulat, 1 titik di atas",
          makhrojZone: "halq",
          makhrojParts: ["throat-top", "tongue-back"],
          makhrojTip: "Tenggorokan atas, bunyi seperti dengkur halus.",
          theme: "theme-mint",
        },
      ],
    },
    dal: {
      id: "dal",
      name: "Dal - Dzal",
      emoji: "🌙",
      letters: [
        {
          id: "da",
          arabic: "دَ",
          speechText: "دَ",
          sound: "Da",
          ttsId: "da",
          clue: "Melengkung kecil, tanpa titik",
          makhrojZone: "lisan",
          makhrojParts: ["tongue-tip", "upper-incisors"],
          makhrojTip: "Ujung lidah tekan pangkal gigi depan atas.",
          theme: "theme-honey",
        },
        {
          id: "dza",
          arabic: "ذَ",
          speechText: "ذَ",
          sound: "Dza",
          ttsId: "za",
          clue: "Melengkung kecil, 1 titik di atas",
          makhrojZone: "lisan",
          makhrojParts: ["tongue-tip", "upper-incisors"],
          makhrojTip: "Ujung lidah di ujung gigi depan atas, lembut.",
          theme: "theme-sky",
        },
      ],
    },
    ro: {
      id: "ro",
      name: "Ro - Za",
      emoji: "🍌",
      letters: [
        {
          id: "ro",
          arabic: "رَ",
          speechText: "رَ",
          sound: "Ro",
          ttsId: "ro",
          clue: "Seperti sabit, tanpa titik",
          makhrojZone: "lisan",
          makhrojParts: ["tongue-tip", "upper-incisors"],
          makhrojTip: "Ujung lidah getar 1× di gusi gigi depan atas.",
          theme: "theme-mint",
        },
        {
          id: "za",
          arabic: "زَ",
          speechText: "زَ",
          sound: "Za",
          ttsId: "za",
          clue: "Seperti sabit, 1 titik di atas",
          makhrojZone: "lisan",
          makhrojParts: ["tongue-tip", "lower-incisors", "upper-incisors"],
          makhrojTip: "Ujung lidah di belakang gigi bawah, seperti lebah.",
          theme: "theme-peach",
        },
      ],
    },
    sin: {
      id: "sin",
      name: "Sin - Syin",
      emoji: "🌊",
      letters: [
        {
          id: "sa",
          arabic: "سَ",
          speechText: "سَ",
          sound: "Sa",
          ttsId: "sa",
          clue: "Gigi ombak, tanpa titik",
          makhrojZone: "lisan",
          makhrojParts: ["tongue-tip", "lower-incisors", "upper-incisors"],
          makhrojTip: "Ujung lidah di belakang gigi bawah, desis tipis.",
          theme: "theme-honey",
        },
        {
          id: "sya",
          arabic: "شَ",
          speechText: "شَ",
          sound: "Sya",
          ttsId: "sya",
          clue: "Gigi ombak, 3 titik di atas",
          makhrojZone: "lisan",
          makhrojParts: ["tongue-mid", "palate"],
          makhrojTip: "Angkat tengah lidah, tiup angin lembut ('sy').",
          theme: "theme-sky",
        },
      ],
    },
    shod: {
      id: "shod",
      name: "Shod - Dhod",
      emoji: "🥚",
      letters: [
        {
          id: "sho",
          arabic: "صَ",
          speechText: "صَ",
          sound: "Sho",
          ttsId: "so",
          clue: "Bentuk bulat lonjong, tanpa titik",
          makhrojZone: "lisan",
          makhrojParts: ["tongue-tip", "tongue-back", "lower-incisors"],
          makhrojTip: "Ujung lidah di gigi bawah, desis tebal.",
          theme: "theme-mint",
        },
        {
          id: "dho",
          arabic: "ضَ",
          speechText: "ضَ",
          sound: "Dho",
          ttsId: "do",
          clue: "Bentuk bulat lonjong, 1 titik di atas",
          makhrojZone: "lisan",
          makhrojParts: ["tongue-side", "molars"],
          makhrojTip: "Tepi lidah tekan gigi geraham atas, tebal!",
          theme: "theme-peach",
        },
      ],
    },
    tho: {
      id: "tho",
      name: "Tho - Zho",
      emoji: "🎈",
      letters: [
        {
          id: "tho",
          arabic: "طَ",
          speechText: "طَ",
          sound: "Tho",
          ttsId: "to",
          clue: "Ada tiang di atas, tanpa titik",
          makhrojZone: "lisan",
          makhrojParts: ["tongue-tip", "tongue-back", "upper-incisors"],
          makhrojTip: "Ujung lidah di gigi depan atas, bunyi tebal!",
          theme: "theme-honey",
        },
        {
          id: "zho",
          arabic: "ظَ",
          speechText: "ظَ",
          sound: "Zho",
          ttsId: "zo",
          clue: "Ada tiang di atas, 1 titik di atas",
          makhrojZone: "lisan",
          makhrojParts: ["tongue-tip", "tongue-back", "upper-incisors"],
          makhrojTip: "Ujung lidah di ujung gigi atas, bunyi tebal.",
          theme: "theme-sky",
        },
      ],
    },
    ain: {
      id: "ain",
      name: "'Ain - Ghoin",
      emoji: "🦅",
      letters: [
        {
          id: "ain",
          arabic: "عَ",
          speechText: "عَ",
          sound: "‘A",
          ttsId: "ain",
          clue: "Dua lengkung, tanpa titik",
          makhrojZone: "halq",
          makhrojParts: ["throat-mid"],
          makhrojTip: "Tekan halus di tengah tenggorokan.",
          theme: "theme-mint",
        },
        {
          id: "gho",
          arabic: "غَ",
          speechText: "غَ",
          sound: "Gho",
          ttsId: "go",
          clue: "Dua lengkung, 1 titik di atas",
          makhrojZone: "halq",
          makhrojParts: ["throat-top", "tongue-back"],
          makhrojTip: "Tenggorokan atas, seperti berkumur halus.",
          theme: "theme-peach",
        },
      ],
    },
    fa: {
      id: "fa",
      name: "Fa - Qof",
      emoji: "🐢",
      letters: [
        {
          id: "fa",
          arabic: "فَ",
          speechText: "فَ",
          sound: "Fa",
          ttsId: "fa",
          clue: "Kepala bulat, 1 titik di atas",
          makhrojZone: "syafatan",
          makhrojParts: ["upper-incisors", "lips"],
          makhrojTip: "Gigi depan atas sentuh bibir bawah lembut.",
          theme: "theme-honey",
        },
        {
          id: "qo",
          arabic: "قَ",
          speechText: "قَ",
          sound: "Qo",
          ttsId: "ko",
          clue: "Kepala bulat, 2 titik di atas",
          makhrojZone: "lisan",
          makhrojParts: ["tongue-back", "palate"],
          makhrojTip: "Pangkal lidah naik ke langit-langit belakang.",
          theme: "theme-sky",
        },
      ],
    },
    lainnya: {
      id: "lainnya",
      name: "Kaf - Ya",
      emoji: "🌟",
      letters: [
        {
          id: "ka",
          arabic: "كَ",
          speechText: "كَ",
          sound: "Ka",
          ttsId: "ka",
          clue: "Huruf Kaf, tanpa titik",
          makhrojZone: "lisan",
          makhrojParts: ["tongue-back", "palate"],
          makhrojTip: "Pangkal lidah agak depan, ringan berangin.",
          theme: "theme-honey",
        },
        {
          id: "la",
          arabic: "لَ",
          speechText: "لَ",
          sound: "La",
          ttsId: "la",
          clue: "Seperti kail pancing",
          makhrojZone: "lisan",
          makhrojParts: ["tongue-tip", "tongue-side", "upper-incisors"],
          makhrojTip: "Ujung lidah sentuh gusi gigi depan atas.",
          theme: "theme-sky",
        },
        {
          id: "ma",
          arabic: "مَ",
          speechText: "مَ",
          sound: "Ma",
          ttsId: "ma",
          clue: "Bulat kecil dengan ekor",
          makhrojZone: "khaisyum",
          makhrojParts: ["lips", "nasal"],
          makhrojTip: "Rapatkan kedua bibir, dengung ke hidung.",
          theme: "theme-mint",
        },
        {
          id: "na",
          arabic: "نَ",
          speechText: "نَ",
          sound: "Na",
          ttsId: "na",
          clue: "Mangkuk, 1 titik di atas",
          makhrojZone: "khaisyum",
          makhrojParts: ["tongue-tip", "upper-incisors", "nasal"],
          makhrojTip: "Ujung lidah di gusi atas, dengung ke hidung.",
          theme: "theme-peach",
        },
        {
          id: "wa",
          arabic: "وَ",
          speechText: "وَ",
          sound: "Wa",
          ttsId: "wa",
          clue: "Kepala bulat berekor",
          makhrojZone: "syafatan",
          makhrojParts: ["lips"],
          makhrojTip: "Bulatkan kedua bibir seperti meniup.",
          theme: "theme-honey",
        },
        {
          id: "ha_besar",
          arabic: "هَ",
          speechText: "هَ",
          sound: "Ha",
          ttsId: "ha",
          clue: "Huruf Ha lembut",
          makhrojZone: "halq",
          makhrojParts: ["throat-low"],
          makhrojTip: "Hembusan lembut dari tenggorokan bawah.",
          theme: "theme-sky",
        },
        {
          id: "ya",
          arabic: "يَ",
          speechText: "يَ",
          sound: "Ya",
          ttsId: "ya",
          clue: "2 titik di bawah",
          makhrojZone: "lisan",
          makhrojParts: ["tongue-mid", "palate"],
          makhrojTip: "Tengah lidah sedikit naik ke langit-langit.",
          theme: "theme-mint",
        },
      ],
    },
  };

  const TOTAL_LETTERS = Object.values(FAMILIES).reduce(
    (sum, family) => sum + family.letters.length,
    0
  );

  function getAllLetters() {
    return Object.values(FAMILIES).flatMap((family) => family.letters);
  }

  function getFormattedLetter(letter, harakatId = state.harakat) {
    if (!letter) return null;
    const cfg = HARAKAT_CONFIG[harakatId] || HARAKAT_CONFIG.fathah;
    const rawBase = letter.arabic.replace(/[\u064E\u0650\u064F\u064B\u064D\u064C\u0652]/g, "");

    if (cfg.id === "nama") {
      const letterName = LETTER_NAMES[letter.id] || letter.sound;
      return {
        ...letter,
        arabic: rawBase,
        speechText: rawBase,
        sound: letterName,
        ttsId: (letterName || letter.ttsId || "").replace(/['‘’]/g, "").toLowerCase(),
        harakat: "nama",
      };
    }

    if (cfg.advanced) {
      const kasrahSound = letter.sound.replace(/[aoAO]$/, (m) => (m === m.toUpperCase() ? "I" : "i"));
      const dhommahSound = letter.sound.replace(/[aoAO]$/, (m) => (m === m.toUpperCase() ? "U" : "u"));
      const kasrahTts = letter.id === "ain" ? "i" : (letter.ttsId || "").replace(/[ao]$/, "i");
      const dhommahTts = letter.id === "ain" ? "u" : (letter.ttsId || "").replace(/[ao]$/, "u");

      if (cfg.id === "fathatain") {
        const arabic = letter.id === "alif" ? "أً" : `${rawBase}\u064B`;
        const ttsId = letter.id === "ain" ? "an" : `${letter.ttsId}n`;
        return {
          ...letter,
          arabic,
          speechText: arabic,
          sound: `${letter.sound}n`,
          ttsId,
          harakat: "fathatain",
          badge: "Tanwin • Fathatain",
        };
      }
      if (cfg.id === "kasratain") {
        const arabic = letter.id === "alif" ? "إٍ" : `${rawBase}\u064D`;
        return {
          ...letter,
          arabic,
          speechText: arabic,
          sound: `${kasrahSound}n`,
          ttsId: `${kasrahTts}n`,
          harakat: "kasratain",
          badge: "Tanwin • Kasratain",
        };
      }
      if (cfg.id === "dhommatain") {
        const arabic = letter.id === "alif" ? "أٌ" : `${rawBase}\u064C`;
        return {
          ...letter,
          arabic,
          speechText: arabic,
          sound: `${dhommahSound}n`,
          ttsId: `${dhommahTts}n`,
          harakat: "dhommatain",
          badge: "Tanwin • Dhommatain",
        };
      }
      if (cfg.id === "mad_a") {
        const arabic = letter.id === "alif" ? "آ" : `${rawBase}\u064Eا`;
        const tail = (letter.sound.slice(-1) || "a").toLowerCase();
        const ttsTail = letter.id === "ain" ? "a" : (letter.ttsId || "a").slice(-1);
        return {
          ...letter,
          arabic,
          speechText: arabic,
          sound: `${letter.sound}${tail}`,
          ttsId: letter.id === "ain" ? "aa" : `${letter.ttsId}${ttsTail}`,
          harakat: "mad_a",
          badge: "⏱️ Mad Thabi'i (2 harakat)",
          cardTag: "2×",
        };
      }
      if (cfg.id === "mad_i") {
        const arabic = letter.id === "alif" ? "إِي" : `${rawBase}\u0650ي`;
        return {
          ...letter,
          arabic,
          speechText: arabic,
          sound: `${kasrahSound}i`,
          ttsId: `${kasrahTts}i`,
          harakat: "mad_i",
          badge: "⏱️ Mad Thabi'i (2 harakat)",
          cardTag: "2×",
        };
      }
      if (cfg.id === "mad_u") {
        const arabic = letter.id === "alif" ? "أُو" : `${rawBase}\u064Fو`;
        return {
          ...letter,
          arabic,
          speechText: arabic,
          sound: `${dhommahSound}u`,
          ttsId: `${dhommahTts}u`,
          harakat: "mad_u",
          badge: "⏱️ Mad Thabi'i (2 harakat)",
          cardTag: "2×",
        };
      }
      if (cfg.id === "sukun") {
        const arabic = letter.id === "alif" ? "أَءْ" : `أَ${rawBase}\u0652`;
        const sukunSound = SUKUN_SOUNDS[letter.id] || `A${letter.id}`;
        return {
          ...letter,
          arabic,
          speechText: arabic,
          sound: sukunSound,
          ttsId: sukunSound.replace(/['‘’]/g, "").toLowerCase(),
          harakat: "sukun",
          badge: "🎯 Tes Makhroj Sukun",
          cardTag: "Sukun",
        };
      }
    }

    const arabic = letter.arabic.replace(/\u064E/g, cfg.mark);

    const speechText =
      letter.id === "alif" && cfg.id === "kasrah"
        ? "إِ"
        : (letter.speechText || letter.arabic).replace(/\u064E/g, cfg.mark);

    const sound =
      cfg.id === "fathah"
        ? letter.sound
        : letter.sound.replace(/[aoAO]$/, (match) =>
            match === match.toUpperCase() ? cfg.vowel.toUpperCase() : cfg.vowel
          );

    let ttsId;
    if (letter.id === "ain") {
      ttsId = cfg.id === "fathah" ? "ain" : cfg.vowel;
    } else if (cfg.id === "fathah") {
      ttsId = letter.ttsId;
    } else {
      ttsId = (letter.ttsId || "").replace(/[ao]$/, cfg.vowel);
    }

    return {
      ...letter,
      arabic,
      speechText,
      sound,
      ttsId,
      harakat: cfg.id,
    };
  }

  /**
   * AudioEngine: Synthesizes tactile UI sounds via Web Audio API
   * and plays ONLY verified human/Qari MP3 recordings or custom Studio Qari audio.
   */
  class AudioEngine {
    constructor(onFallbackNotice) {
      this.ctx = null;
      this.isMuted = false;
      this.speakTimerId = null;
      this.audioSafetyTimerId = null;
      this.activeResolve = null;
      this.audioUnlocked = false;
      this.playbackRate = 1.0;
      this.audioEl = typeof Audio === "function" ? new Audio() : null;
      if (this.audioEl) {
        this.audioEl.preload = "auto";
      }
      this.onFallbackNotice = onFallbackNotice;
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

    setMuted(muted) {
      this.isMuted = Boolean(muted);
      if (this.isMuted) {
        this.stopAllSpeech();
      }
    }

    setPlaybackRate(rate) {
      const next = Number(rate);
      this.playbackRate = Number.isFinite(next) && next > 0 ? next : 1.0;
      if (this.audioEl) {
        try {
          this.audioEl.playbackRate = this.playbackRate;
          if ("preservesPitch" in this.audioEl) {
            this.audioEl.preservesPitch = true;
          }
          if ("mozPreservesPitch" in this.audioEl) {
            this.audioEl.mozPreservesPitch = true;
          }
          if ("webkitPreservesPitch" in this.audioEl) {
            this.audioEl.webkitPreservesPitch = true;
          }
        } catch (_err) {
          // Ignore browsers rejecting playbackRate before load
        }
      }
    }

    unlockAudio() {
      if (this.audioUnlocked || !this.audioEl) return;
      try {
        this.audioEl.muted = true;
        this.audioEl.src =
          "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";
        const p = this.audioEl.play();
        if (p && typeof p.then === "function") {
          p.then(() => {
            this.audioEl.pause();
            this.audioEl.currentTime = 0;
            this.audioEl.muted = false;
            this.audioUnlocked = true;
          }).catch(() => {
            this.audioEl.muted = false;
          });
        } else {
          this.audioEl.muted = false;
          this.audioUnlocked = true;
        }
      } catch (_err) {
        this.audioEl.muted = false;
      }
    }

    stopAllSpeech() {
      if (this.speakTimerId !== null) {
        window.clearTimeout(this.speakTimerId);
        this.speakTimerId = null;
      }
      if (this.audioSafetyTimerId !== null) {
        window.clearTimeout(this.audioSafetyTimerId);
        this.audioSafetyTimerId = null;
      }
      if (this.audioEl) {
        this.audioEl.onended = null;
        this.audioEl.onerror = null;
        try {
          this.audioEl.pause();
          this.audioEl.currentTime = 0;
        } catch (_err) {
          // Ignore pause/reset errors on unloaded audio element
        }
      }
      const pending = this.activeResolve;
      this.activeResolve = null;
      if (pending) {
        pending(false);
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

    /** Playful 2-puff toy steam train whistle ("toot-toot!") */
    playTrainWhistle() {
      if (this.isMuted) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const base = ctx.currentTime;
      const puffs = [
        { start: 0.0, dur: 0.14 },
        { start: 0.2, dur: 0.22 },
      ];
      const freqs = [698.46, 880.0]; // F5 + A5 warm two-tone whistle

      puffs.forEach(({ start, dur }) => {
        const t0 = base + start;
        const t1 = t0 + dur;

        freqs.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();

          osc.type = idx === 0 ? "triangle" : "sine";
          osc.frequency.setValueAtTime(freq, t0);
          osc.frequency.exponentialRampToValueAtTime(freq * 0.985, t1);

          gain.gain.setValueAtTime(0.001, t0);
          gain.gain.linearRampToValueAtTime(idx === 0 ? 0.11 : 0.09, t0 + 0.025);
          gain.gain.setValueAtTime(idx === 0 ? 0.1 : 0.08, t1 - 0.04);
          gain.gain.exponentialRampToValueAtTime(0.001, t1);

          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t0);
          osc.stop(t1 + 0.02);
        });
      });
    }

    /**
     * Plays human/Qari MP3 clip (or custom Studio Qari override from IndexedDB).
     * Never falls back to robotic TTS. Shows a subtle visual notice if unavailable.
     */
    speakArabic(formattedLetter) {
      if (this.isMuted || !formattedLetter) return Promise.resolve(false);

      this.stopAllSpeech();
      this.onFallbackNotice("");

      const harakat = formattedLetter.harakat || state.harakat || "fathah";
      if (!this.audioEl || !formattedLetter.id) {
        this.onFallbackNotice("Rekaman audio untuk huruf ini belum tersedia.");
        return Promise.resolve(false);
      }

      const customUrl =
        typeof getCustomAudioUrl === "function"
          ? getCustomAudioUrl(`${harakat}/${formattedLetter.id}`)
          : null;

      if (!customUrl && !BUNDLED_MP3_MODES.has(harakat)) {
        this.onFallbackNotice(
          "Mode visual — rekam suara kustom di 🔒 Orang Tua → Audit & Ganti Suara."
        );
        return Promise.resolve(false);
      }

      const src = customUrl || `assets/audio/${harakat}/${formattedLetter.id}.mp3`;

      return new Promise((resolve) => {
        let settled = false;
        const finish = (val) => {
          if (settled) return;
          settled = true;
          if (this.audioSafetyTimerId !== null) {
            window.clearTimeout(this.audioSafetyTimerId);
            this.audioSafetyTimerId = null;
          }
          this.audioEl.onended = null;
          this.audioEl.onerror = null;
          if (this.activeResolve === finish) {
            this.activeResolve = null;
          }
          resolve(val);
        };

        const handleUnavailable = (err) => {
          if (settled) return;
          if (err && err.name === "NotAllowedError") {
            this.onFallbackNotice("Ketuk huruf atau tombol 🔊 untuk memutar suara.");
          } else if (!this.isMuted) {
            this.onFallbackNotice(`Rekaman audio "${formattedLetter.sound}" belum tersedia.`);
          }
          finish(false);
        };

        this.activeResolve = finish;
        this.audioEl.muted = false;
        this.audioEl.src = src;
        this.audioEl.playbackRate = this.playbackRate;
        if ("preservesPitch" in this.audioEl) {
          this.audioEl.preservesPitch = true;
        }
        if ("mozPreservesPitch" in this.audioEl) {
          this.audioEl.mozPreservesPitch = true;
        }
        if ("webkitPreservesPitch" in this.audioEl) {
          this.audioEl.webkitPreservesPitch = true;
        }
        this.audioEl.onended = () => finish(true);
        this.audioEl.onerror = () => handleUnavailable();
        this.audioSafetyTimerId = window.setTimeout(() => finish(false), 5000);

        try {
          const playPromise = this.audioEl.play();
          if (playPromise && typeof playPromise.catch === "function") {
            playPromise.catch((err) => handleUnavailable(err));
          }
        } catch (err) {
          handleUnavailable(err);
        }
      });
    }
  }

  /* ------------------------------------------------------------------------
     State & DOM References
     ------------------------------------------------------------------------ */
  const state = {
    activeMode: "board",
    lastBacaMode: "train",
    lastMainMode: "quiz",
    focusMode: false,
    activeFamilyId: "perahu",
    selectedLetterId: "alif",
    harakat: "fathah",
    exploredIds: new Set(),
    stars: 0,
  };

  const dom = {
    primaryNavBtns: Array.from(document.querySelectorAll(".nav-tab-btn")),
    bacaSubnav: document.getElementById("baca-subnav"),
    mainSubnav: document.getElementById("main-subnav"),
    subTabBtns: Array.from(document.querySelectorAll(".sub-tab-btn")),
    panels: {
      board: document.getElementById("panel-board"),
      dots: document.getElementById("panel-dots"),
      train: document.getElementById("panel-train"),
      quiz: document.getElementById("panel-quiz"),
      trace: document.getElementById("panel-trace"),
      shapes: document.getElementById("panel-shapes"),
      play: document.getElementById("panel-play"),
      words: document.getElementById("panel-words"),
      duel: document.getElementById("panel-duel"),
      map: document.getElementById("panel-map"),
    },
    backButtons: Array.from(document.querySelectorAll("[data-goto]")),
    familySelector: document.getElementById("family-selector"),
    familyButtons: [],
    harakatButtons: Array.from(document.querySelectorAll(".harakat-pill")),
    advancedHarakatToggle: document.getElementById("advanced-harakat-toggle"),
    advancedHarakatRow: document.getElementById("advanced-harakat-row"),
    focusModeToggle: document.getElementById("focus-mode-toggle"),
    focusModeLabel: document.getElementById("focus-mode-label"),
    focusCardView: document.getElementById("focus-card-view"),
    focusCardBtn: document.getElementById("focus-card-btn"),
    focusPrevBtn: document.getElementById("focus-prev-btn"),
    focusNextBtn: document.getElementById("focus-next-btn"),
    focusCounter: document.getElementById("focus-counter"),
    focusAudioTag: document.getElementById("focus-audio-tag"),
    focusArabic: document.getElementById("focus-arabic"),
    focusSound: document.getElementById("focus-sound"),
    focusClue: document.getElementById("focus-clue"),
    letterGrid: document.getElementById("letter-grid"),
    bannerArabic: document.getElementById("banner-arabic"),
    bannerSound: document.getElementById("banner-sound"),
    bannerZone: document.getElementById("banner-zone"),
    bannerExtraBadge: document.getElementById("banner-extra-badge"),
    bannerAudioBadge: document.getElementById("banner-audio-badge"),
    bannerHint: document.getElementById("banner-hint"),
    bannerMakhroj: document.getElementById("banner-makhroj"),
    makhrojSvg: document.getElementById("makhroj-svg"),
    replayBtn: document.getElementById("replay-btn"),
    replayIcon: document.getElementById("replay-icon"),
    replayLabel: document.getElementById("replay-label"),
    starCounter: document.getElementById("star-counter"),
    starText: document.getElementById("star-text"),
    masteryCounter: document.getElementById("mastery-counter"),
    masteryText: document.getElementById("mastery-text"),
    resetProgressBtn: document.getElementById("reset-progress-btn"),
    muteToggle: document.getElementById("mute-toggle"),
    muteIcon: document.getElementById("mute-icon"),
    muteLabel: document.getElementById("mute-label"),
    audioNotice: document.getElementById("audio-notice"),
    scrollerWraps: Array.from(document.querySelectorAll(".scroller-wrap")),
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
  function hasAudioForLetter(letterId, harakatId = state.harakat) {
    if (!letterId) return false;
    const h = harakatId || state.harakat || "fathah";
    if (BUNDLED_MP3_MODES.has(h)) return true;
    return typeof getCustomAudioUrl === "function" && Boolean(getCustomAudioUrl(`${h}/${letterId}`));
  }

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

  function loadProgress() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return;

      if (Array.isArray(parsed.exploredIds)) {
        state.exploredIds = new Set(
          parsed.exploredIds.filter((id) => typeof id === "string" && Boolean(findLetterById(id)))
        );
      }
      if (typeof parsed.stars === "number" && Number.isFinite(parsed.stars) && parsed.stars >= 0) {
        state.stars = Math.floor(parsed.stars);
      }
    } catch (_err) {
      // Ignore storage errors (private mode / blocked storage)
    }
  }

  function saveProgress() {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          exploredIds: Array.from(state.exploredIds),
          stars: state.stars,
        })
      );
    } catch (_err) {
      // Ignore storage errors
    }
  }

  let onStarsUpdated = null;

  function updateStarUI(celebrate = false) {
    dom.starText.textContent = String(state.stars);
    dom.starCounter.setAttribute(
      "aria-label",
      `Total bintang: ${state.stars}, buka Buku Stiker Harta Karun`
    );

    if (typeof onStarsUpdated === "function") {
      onStarsUpdated(celebrate);
    }

    if (celebrate) {
      dom.starCounter.classList.remove("is-celebrating");
      // Force reflow so animation replays reliably
      void dom.starCounter.offsetWidth;
      dom.starCounter.classList.add("is-celebrating");
    }
  }

  /* Lightweight Interactive Mascot Companion */
  const MASCOT_HAPPY = ["Hebat!", "MasyaAllah!", "Keren!", "Barakallah!", "Pintar!"];
  const MASCOT_ENCOURAGE = ["Coba lagi yuk!", "Hampir tepat!", "Yuk dengar lagi!", "Semangat!"];
  const mascotEl = document.getElementById("mascot-toast");
  const mascotBubbleEl = document.getElementById("mascot-bubble");
  let mascotTimerId = null;

  function showMascot(mood = "happy", customMsg = "") {
    if (!mascotEl || !mascotBubbleEl) return;
    const pool = mood === "encourage" ? MASCOT_ENCOURAGE : MASCOT_HAPPY;
    const msg = customMsg || pool[Math.floor(Math.random() * pool.length)];

    if (mascotTimerId !== null) {
      window.clearTimeout(mascotTimerId);
      mascotTimerId = null;
    }

    mascotBubbleEl.textContent = msg;
    mascotEl.classList.remove("is-happy", "is-encourage", "is-visible");
    mascotEl.hidden = false;
    void mascotEl.offsetWidth;
    mascotEl.classList.add("is-visible", mood === "encourage" ? "is-encourage" : "is-happy");

    mascotTimerId = window.setTimeout(() => {
      mascotTimerId = null;
      mascotEl.classList.remove("is-visible");
      window.setTimeout(() => {
        if (!mascotEl.classList.contains("is-visible")) {
          mascotEl.hidden = true;
        }
      }, 260);
    }, 2000);
  }

  function updateMasteryUI() {
    if (!dom.masteryText || !dom.masteryCounter) return;
    const count = state.exploredIds.size;
    dom.masteryText.textContent = `${count}/${TOTAL_LETTERS} huruf`;
    dom.masteryCounter.setAttribute(
      "aria-label",
      `Huruf dipelajari: ${count} dari ${TOTAL_LETTERS}`
    );
  }

  function updateActiveBanner(letter) {
    if (!letter) return;
    const formatted = getFormattedLetter(letter);
    dom.bannerArabic.textContent = formatted.arabic;
    dom.bannerSound.textContent =
      state.harakat === "nama"
        ? `Nama huruf: ${formatted.sound}`
        : `Dibaca: ${formatted.sound}`;
    dom.bannerHint.textContent = letter.clue;
    if (dom.bannerZone) {
      const zoneLabel = MAKHROJ_ZONE_LABELS[letter.makhrojZone] || "";
      dom.bannerZone.textContent = zoneLabel;
      dom.bannerZone.hidden = !zoneLabel;
    }
    if (dom.bannerExtraBadge) {
      dom.bannerExtraBadge.textContent = formatted.badge || "";
      dom.bannerExtraBadge.hidden = !formatted.badge;
    }
    const hasAudio = hasAudioForLetter(letter.id, state.harakat);
    if (dom.bannerAudioBadge) {
      dom.bannerAudioBadge.hidden = hasAudio;
    }
    if (dom.replayBtn && dom.replayIcon && dom.replayLabel) {
      dom.replayBtn.classList.toggle("is-silent", !hasAudio);
      dom.replayIcon.textContent = hasAudio ? "🔊" : "🔇";
      dom.replayLabel.textContent = hasAudio ? "Ulangi Suara" : "Belum Ada Suara";
    }
    if (dom.makhrojSvg) {
      dom.makhrojSvg.querySelectorAll(".mz-part").forEach((part) => {
        part.classList.toggle("is-active", part.dataset.zone === letter.makhrojZone);
      });
    }
    if (dom.bannerMakhroj) {
      dom.bannerMakhroj.textContent = `🗣️ ${letter.makhrojTip || ""}`;
      dom.bannerMakhroj.hidden = !letter.makhrojTip;
    }
  }

  function triggerBounce(cardEl) {
    if (!cardEl) return;
    cardEl.classList.remove("is-bouncing");
    void cardEl.offsetWidth;
    cardEl.classList.add("is-bouncing");
  }

  function handleLetterClick(letter, cardEl) {
    if (typeof stopComparePlayback === "function") {
      stopComparePlayback();
    }
    const formatted = getFormattedLetter(letter);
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
    renderFocusCard();

    if (window.IqroPlus && typeof window.IqroPlus.pulseMadMetronome === "function") {
      window.IqroPlus.pulseMadMetronome(state.harakat);
    }

    // Sound: soft pop + human/Qari MP3 with active harakat
    audio.playPop();
    audio.speakArabic(formatted);

    // Award a star for each new unique letter explored (uncapped)
    if (!state.exploredIds.has(letter.id)) {
      state.exploredIds.add(letter.id);
      cardEl.classList.add("is-explored");

      state.stars += 1;
      saveProgress();
      updateStarUI(true);
      updateMasteryUI();
      if (window.IqroPlus && typeof window.IqroPlus.recordMission === "function") {
        window.IqroPlus.recordMission("explore");
      }
      window.setTimeout(() => {
        audio.playChime();
      }, 280);
    }
  }

  function renderFamilySelectors() {
    if (!dom.familySelector) return;
    dom.familySelector.innerHTML = "";
    const fragment = document.createDocumentFragment();

    Object.values(FAMILIES).forEach((family) => {
      const btn = document.createElement("button");
      const active = family.id === state.activeFamilyId;
      btn.id = `family-${family.id}`;
      btn.className = "family-btn";
      if (active) btn.classList.add("is-active");
      btn.type = "button";
      btn.setAttribute("aria-pressed", String(active));
      btn.dataset.family = family.id;

      const emoji = document.createElement("span");
      emoji.className = "family-emoji";
      emoji.setAttribute("aria-hidden", "true");
      emoji.textContent = family.emoji || "✨";

      const text = document.createElement("span");
      text.className = "family-text";

      const title = document.createElement("strong");
      title.textContent = family.name;

      const preview = document.createElement("small");
      preview.textContent = family.letters
        .map((l) => getFormattedLetter(l).arabic)
        .join(" ");

      text.append(title, preview);
      btn.append(emoji, text);
      btn.addEventListener("click", () => switchFamily(family.id));
      fragment.appendChild(btn);
    });

    dom.familySelector.appendChild(fragment);
    dom.familyButtons = Array.from(dom.familySelector.querySelectorAll(".family-btn"));
    updateAllScrollers();
  }

  function renderLetterGrid() {
    const family = getActiveFamily();
    dom.letterGrid.classList.toggle("is-three", family.letters.length === 3);
    dom.letterGrid.innerHTML = "";

    const fragment = document.createDocumentFragment();

    family.letters.forEach((letter) => {
      const formatted = getFormattedLetter(letter);
      const card = document.createElement("button");
      const isSelected = state.selectedLetterId === letter.id;
      const isExplored = state.exploredIds.has(letter.id);

      card.type = "button";
      card.className = `letter-card ${letter.theme}`;
      if (isSelected) card.classList.add("is-selected");
      if (isExplored) card.classList.add("is-explored");

      card.dataset.letterId = letter.id;
      card.setAttribute("aria-pressed", String(isSelected));
      card.setAttribute("aria-label", `Huruf ${formatted.sound}, ${letter.clue}`);

      const badge = document.createElement("span");
      badge.className = "letter-star-badge";
      badge.setAttribute("aria-hidden", "true");
      badge.textContent = "⭐";

      const hasAudio = hasAudioForLetter(letter.id, state.harakat);
      if (formatted.cardTag || !hasAudio) {
        const tag = document.createElement("span");
        tag.className = `letter-card-tag ${!hasAudio ? "is-silent" : ""}`;
        tag.textContent = !hasAudio
          ? formatted.cardTag
            ? `🔇 ${formatted.cardTag}`
            : "🔇 Visual"
          : formatted.cardTag;
        card.appendChild(tag);
      }

      const arabic = document.createElement("span");
      arabic.className = "letter-arabic";
      arabic.lang = "ar";
      arabic.dir = "rtl";
      arabic.textContent = formatted.arabic;

      const translit = document.createElement("span");
      translit.className = "letter-translit";
      translit.textContent = formatted.sound;

      const clue = document.createElement("span");
      clue.className = "letter-clue";
      clue.textContent = letter.clue;

      card.append(badge, arabic, translit, clue);
      card.addEventListener("click", () => handleLetterClick(letter, card));
      fragment.appendChild(card);
    });

    dom.letterGrid.appendChild(fragment);
  }

  function getAllOrderedLetters() {
    const list = [];
    Object.values(FAMILIES).forEach((fam) => {
      fam.letters.forEach((l) => list.push({ ...l, familyId: fam.id }));
    });
    return list;
  }

  function renderFocusCard() {
    if (!dom.focusCardBtn || !dom.focusArabic) return;
    const all = getAllOrderedLetters();
    if (all.length === 0) return;
    let idx = all.findIndex((item) => item.id === state.selectedLetterId);
    if (idx < 0) idx = 0;
    const base = all[idx];
    const formatted = getFormattedLetter(base);

    dom.focusCardBtn.className = `focus-card ${base.theme}`;
    dom.focusCardBtn.setAttribute("aria-label", `Huruf ${formatted.sound}, ${base.clue}`);
    if (dom.focusCounter) dom.focusCounter.textContent = `${idx + 1} / ${all.length}`;
    if (dom.focusAudioTag) dom.focusAudioTag.hidden = hasAudioForLetter(base.id, state.harakat);
    dom.focusArabic.textContent = formatted.arabic;
    if (dom.focusSound) dom.focusSound.textContent = formatted.sound;
    if (dom.focusClue) dom.focusClue.textContent = base.clue;
  }

  function stepFocusLetter(delta) {
    const all = getAllOrderedLetters();
    if (all.length === 0) return;
    let idx = all.findIndex((item) => item.id === state.selectedLetterId);
    if (idx < 0) idx = 0;
    const nextIdx = (idx + delta + all.length) % all.length;
    const nextLetter = all[nextIdx];

    state.selectedLetterId = nextLetter.id;
    if (nextLetter.familyId && state.activeFamilyId !== nextLetter.familyId) {
      state.activeFamilyId = nextLetter.familyId;
      dom.familyButtons.forEach((btn) => {
        const active = btn.dataset.family === state.activeFamilyId;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
      renderLetterGrid();
      syncTrainFamilyUI();
    }

    renderFocusCard();
    updateActiveBanner(nextLetter);
    triggerBounce(dom.focusCardBtn);
    if (window.IqroPlus && typeof window.IqroPlus.pulseMadMetronome === "function") {
      window.IqroPlus.pulseMadMetronome(state.harakat);
    }
    audio.playPop();
    audio.speakArabic(getFormattedLetter(nextLetter));

    if (!state.exploredIds.has(nextLetter.id)) {
      state.exploredIds.add(nextLetter.id);
      state.stars += 1;
      saveProgress();
      updateStarUI(true);
      updateMasteryUI();
      renderLetterGrid();
      showMascot("happy");
      if (window.IqroPlus && typeof window.IqroPlus.recordMission === "function") {
        window.IqroPlus.recordMission("explore");
      }
      window.setTimeout(() => {
        audio.playChime();
      }, 280);
    }
  }

  function syncNavigationUI(mode) {
    let primary = "belajar";
    let activeMainSub = state.lastMainMode || "quiz";

    if (mode === "board") {
      primary = "belajar";
    } else if (mode === "train" || mode === "shapes" || mode === "words") {
      primary = "baca";
      state.lastBacaMode = mode;
    } else if (mode === "trace") {
      primary = "tulis";
    } else if (mode === "quiz" || mode === "dots" || mode === "play" || mode === "duel" || mode === "map") {
      primary = "main";
      if (mode === "play") {
        activeMainSub =
          typeof playState !== "undefined" && playState.activeGame
            ? playState.activeGame
            : "balloon";
      } else {
        activeMainSub = mode;
      }
      state.lastMainMode = activeMainSub;
    }

    dom.primaryNavBtns.forEach((btn) => {
      const isActive = btn.dataset.nav === primary;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-selected", String(isActive));
    });

    if (dom.bacaSubnav) dom.bacaSubnav.hidden = primary !== "baca";
    if (dom.mainSubnav) dom.mainSubnav.hidden = primary !== "main";

    dom.subTabBtns.forEach((btn) => {
      const sub = btn.dataset.submode;
      const isActive =
        (primary === "baca" && sub === mode) ||
        (primary === "main" && sub === activeMainSub);
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-selected", String(isActive));
    });
  }

  function switchHarakat(harakatId) {
    if (!HARAKAT_CONFIG[harakatId] || state.harakat === harakatId) return;

    state.harakat = harakatId;
    audio.stopAllSpeech();
    stopTrainPlayback();
    audio.playTing();

    dom.harakatButtons.forEach((btn) => {
      const isActive = btn.dataset.harakat === harakatId;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });

    renderFamilySelectors();
    renderLetterGrid();
    renderFocusCard();
    updateActiveBanner(findLetterById(state.selectedLetterId));
    renderTrainFamilyBar();
    syncTrainFamilyUI();
    renderTrainCars();
    p2Dom.trainStatus.textContent = getTrainSummaryText();
    if (typeof stopComparePlayback === "function") {
      stopComparePlayback();
    }
    if (typeof renderComparePills === "function") {
      renderComparePills();
    }
    if (typeof refreshQuizHarakatUI === "function") {
      refreshQuizHarakatUI();
    }
    if (window.IqroPlus && typeof window.IqroPlus.onHarakatChange === "function") {
      window.IqroPlus.onHarakatChange(harakatId);
    }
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
    renderFocusCard();
    updateActiveBanner(family.letters[0]);
    syncTrainFamilyUI();
  }

  function switchMode(mode) {
    if (!dom.panels[mode]) return;
    state.activeMode = mode;

    syncNavigationUI(mode);

    Object.entries(dom.panels).forEach(([key, panel]) => {
      const isActive = key === mode;
      panel.hidden = !isActive;
      panel.classList.toggle("is-active", isActive);
    });

    audio.stopAllSpeech();
    if (typeof stopComparePlayback === "function") {
      stopComparePlayback();
    }
    audio.playTing();
    handlePhase2ModeChange(mode);
    if (window.IqroPlus && typeof window.IqroPlus.onModeChange === "function") {
      window.IqroPlus.onModeChange(mode);
    }
    window.requestAnimationFrame(updateAllScrollers);
  }

  function toggleMute() {
    const nextMuted = !audio.isMuted;
    audio.setMuted(nextMuted);
    if (nextMuted) {
      stopPhase2SpeechTimers();
      if (typeof stopComparePlayback === "function") {
        stopComparePlayback();
      }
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
  dom.primaryNavBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const nav = btn.dataset.nav;
      if (nav === "belajar") {
        switchMode("board");
      } else if (nav === "baca") {
        switchMode(state.lastBacaMode || "train");
      } else if (nav === "tulis") {
        switchMode("trace");
      } else if (nav === "main") {
        const targetSub = state.lastMainMode || "quiz";
        if (targetSub === "balloon" || targetSub === "memory") {
          if (typeof playState !== "undefined") {
            playState.activeGame = targetSub;
          }
          switchMode("play");
          if (typeof switchPlayGame === "function") {
            switchPlayGame(targetSub);
          }
        } else {
          switchMode(targetSub);
        }
      }
    });
  });

  dom.subTabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const sub = btn.dataset.submode;
      if (sub === "balloon" || sub === "memory") {
        if (typeof playState !== "undefined") {
          playState.activeGame = sub;
        }
        if (state.activeMode !== "play") {
          switchMode("play");
        }
        if (typeof switchPlayGame === "function") {
          switchPlayGame(sub);
        }
      } else {
        switchMode(sub);
      }
    });
  });

  dom.backButtons.forEach((btn) => {
    btn.addEventListener("click", () => switchMode(btn.dataset.goto));
  });

  dom.familyButtons.forEach((btn) => {
    btn.addEventListener("click", () => switchFamily(btn.dataset.family));
  });

  dom.muteToggle.addEventListener("click", toggleMute);

  dom.harakatButtons.forEach((btn) => {
    btn.addEventListener("click", () => switchHarakat(btn.dataset.harakat));
  });

  if (dom.advancedHarakatToggle && dom.advancedHarakatRow) {
    dom.advancedHarakatToggle.addEventListener("click", () => {
      const willOpen = dom.advancedHarakatRow.hidden;
      dom.advancedHarakatRow.hidden = !willOpen;
      dom.advancedHarakatToggle.classList.toggle("is-active", willOpen);
      dom.advancedHarakatToggle.setAttribute("aria-expanded", String(willOpen));
      audio.playTing();
      if (!willOpen && HARAKAT_CONFIG[state.harakat]?.advanced) {
        switchHarakat("fathah");
      }
    });
  }

  if (dom.focusModeToggle && dom.focusCardView && dom.letterGrid) {
    dom.focusModeToggle.addEventListener("click", () => {
      state.focusMode = !state.focusMode;
      dom.letterGrid.hidden = state.focusMode;
      dom.focusCardView.hidden = !state.focusMode;
      dom.focusModeToggle.classList.toggle("is-active", state.focusMode);
      dom.focusModeToggle.setAttribute("aria-pressed", String(state.focusMode));
      const gridSeg = dom.focusModeToggle.querySelector('[data-seg="grid"]');
      const focusSeg = dom.focusModeToggle.querySelector('[data-seg="focus"]');
      if (gridSeg) gridSeg.classList.toggle("is-active", !state.focusMode);
      if (focusSeg) focusSeg.classList.toggle("is-active", state.focusMode);
      if (dom.focusModeLabel) {
        dom.focusModeLabel.textContent = state.focusMode ? "Semua Huruf" : "Fokus 1 Huruf";
      }
      audio.playTing();
      if (state.focusMode) {
        renderFocusCard();
      }
    });

    // Touch / pointer swipe support on Focus Mode flashcard
    let focusSwipeStartX = null;
    let focusSwipeStartY = null;
    let focusSwiped = false;
    dom.focusCardView.addEventListener("pointerdown", (e) => {
      if (e.target && e.target.closest(".focus-nav-btn")) return;
      focusSwipeStartX = e.clientX;
      focusSwipeStartY = e.clientY;
      focusSwiped = false;
    });
    dom.focusCardView.addEventListener("pointerup", (e) => {
      if (focusSwipeStartX === null || focusSwipeStartY === null) return;
      const dx = e.clientX - focusSwipeStartX;
      const dy = e.clientY - focusSwipeStartY;
      focusSwipeStartX = null;
      focusSwipeStartY = null;
      if (Math.abs(dx) >= 42 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        focusSwiped = true;
        stepFocusLetter(dx < 0 ? 1 : -1);
      }
    });
    dom.focusCardView.addEventListener("pointercancel", () => {
      focusSwipeStartX = null;
      focusSwipeStartY = null;
    });
    dom.focusCardView.dataset.swipeReady = "true";
    if (dom.focusCardBtn) {
      dom.focusCardBtn.addEventListener(
        "click",
        (e) => {
          if (focusSwiped) {
            focusSwiped = false;
            e.stopImmediatePropagation();
          }
        },
        true
      );
    }
  }

  if (dom.focusPrevBtn) {
    dom.focusPrevBtn.addEventListener("click", () => stepFocusLetter(-1));
  }
  if (dom.focusNextBtn) {
    dom.focusNextBtn.addEventListener("click", () => stepFocusLetter(1));
  }
  if (dom.focusCardBtn) {
    dom.focusCardBtn.addEventListener("click", () => {
      const letter = findLetterById(state.selectedLetterId);
      if (!letter) return;
      triggerBounce(dom.focusCardBtn);
      audio.playPop();
      audio.speakArabic(getFormattedLetter(letter));
      if (!state.exploredIds.has(letter.id)) {
        state.exploredIds.add(letter.id);
        state.stars += 1;
        saveProgress();
        updateStarUI(true);
        updateMasteryUI();
        renderLetterGrid();
        showMascot("happy");
        window.setTimeout(() => {
          audio.playChime();
        }, 280);
      }
    });
  }

  if (dom.resetProgressBtn) {
    dom.resetProgressBtn.addEventListener("click", () => {
      const confirmed = window.confirm(
        "Ulangi semua progres bintang, statistik huruf, dan huruf yang sudah dipelajari?"
      );
      if (!confirmed) return;

      state.exploredIds.clear();
      state.stars = 0;
      if (typeof letterStats !== "undefined") {
        letterStats = {};
      }
      if (typeof unlockedStickerIds !== "undefined") {
        unlockedStickerIds = new Set();
      }
      try {
        window.localStorage.removeItem(STORAGE_KEY);
        window.localStorage.removeItem("iqro_play_stats_v1");
        window.localStorage.removeItem("iqro_play_stickers_v1");
      } catch (_err) {
        // Ignore storage errors
      }
      audio.playTing();
      updateStarUI(false);
      updateMasteryUI();
      renderLetterGrid();
      renderFocusCard();
      if (typeof p10Dom !== "undefined" && p10Dom.parentModal && !p10Dom.parentModal.hidden) {
        openParentModal();
      }
    });
  }

  dom.replayBtn.addEventListener("click", () => {
    const letter = findLetterById(state.selectedLetterId);
    if (!letter) {
      audio.playBoing();
      return;
    }

    const cardEl = state.focusMode
      ? dom.focusCardBtn
      : dom.letterGrid.querySelector(`[data-letter-id="${letter.id}"]`);
    triggerBounce(cardEl);
    audio.playPop();
    audio.speakArabic(getFormattedLetter(letter));
  });

  /* ------------------------------------------------------------------------
     Initial Render
     ------------------------------------------------------------------------ */
  loadProgress();
  renderFamilySelectors();
  renderLetterGrid();
  renderFocusCard();
  updateActiveBanner(getActiveFamily().letters[0]);
  updateStarUI(false);
  updateMasteryUI();
  syncNavigationUI(state.activeMode);

  /* ========================================================================
     Phase 2: Mode 2 (Sulap Titik) & Mode 3 (Kereta Iqro')
     ======================================================================== */

  const DOT_CHALLENGES = [
    {
      id: "ta",
      baseShape: "ٮ",
      targetArabic: "تَ",
      speechText: "تَ",
      sound: "Ta",
      ttsId: "ta",
      targetTop: 2,
      targetBottom: 0,
      bottomLabel: "Bawah",
    },
    {
      id: "ba",
      baseShape: "ٮ",
      targetArabic: "بَ",
      speechText: "بَ",
      sound: "Ba",
      ttsId: "ba",
      targetTop: 0,
      targetBottom: 1,
      bottomLabel: "Bawah",
    },
    {
      id: "tsa",
      baseShape: "ٮ",
      targetArabic: "ثَ",
      speechText: "ثَ",
      sound: "Tsa",
      ttsId: "sa",
      targetTop: 3,
      targetBottom: 0,
      bottomLabel: "Bawah",
    },
    {
      id: "ja",
      baseShape: "ح",
      targetArabic: "جَ",
      speechText: "جَ",
      sound: "Ja",
      ttsId: "ja",
      targetTop: 0,
      targetBottom: 1,
      bottomLabel: "Bawah / Dalam",
    },
    {
      id: "kho",
      baseShape: "ح",
      targetArabic: "خَ",
      speechText: "خَ",
      sound: "Kho",
      ttsId: "kho",
      targetTop: 1,
      targetBottom: 0,
      bottomLabel: "Bawah / Dalam",
    },
    {
      id: "ha",
      baseShape: "ح",
      targetArabic: "حَ",
      speechText: "حَ",
      sound: "Ha",
      ttsId: "ha",
      targetTop: 0,
      targetBottom: 0,
      bottomLabel: "Bawah / Dalam",
    },
    {
      id: "dza",
      baseShape: "د",
      targetArabic: "ذَ",
      speechText: "ذَ",
      sound: "Dza",
      ttsId: "za",
      targetTop: 1,
      targetBottom: 0,
      bottomLabel: "Bawah",
    },
    {
      id: "da",
      baseShape: "د",
      targetArabic: "دَ",
      speechText: "دَ",
      sound: "Da",
      ttsId: "da",
      targetTop: 0,
      targetBottom: 0,
      bottomLabel: "Bawah",
    },
    {
      id: "za",
      baseShape: "ر",
      targetArabic: "زَ",
      speechText: "زَ",
      sound: "Za",
      ttsId: "za",
      targetTop: 1,
      targetBottom: 0,
      bottomLabel: "Bawah",
    },
    {
      id: "ro",
      baseShape: "ر",
      targetArabic: "رَ",
      speechText: "رَ",
      sound: "Ro",
      ttsId: "ro",
      targetTop: 0,
      targetBottom: 0,
      bottomLabel: "Bawah",
    },
    {
      id: "sya",
      baseShape: "س",
      targetArabic: "شَ",
      speechText: "شَ",
      sound: "Sya",
      ttsId: "sya",
      targetTop: 3,
      targetBottom: 0,
      bottomLabel: "Bawah",
    },
    {
      id: "sa",
      baseShape: "س",
      targetArabic: "سَ",
      speechText: "سَ",
      sound: "Sa",
      ttsId: "sa",
      targetTop: 0,
      targetBottom: 0,
      bottomLabel: "Bawah",
    },
    {
      id: "dho",
      baseShape: "ص",
      targetArabic: "ضَ",
      speechText: "ضَ",
      sound: "Dho",
      ttsId: "do",
      targetTop: 1,
      targetBottom: 0,
      bottomLabel: "Bawah",
    },
    {
      id: "sho",
      baseShape: "ص",
      targetArabic: "صَ",
      speechText: "صَ",
      sound: "Sho",
      ttsId: "so",
      targetTop: 0,
      targetBottom: 0,
      bottomLabel: "Bawah",
    },
    {
      id: "zho",
      baseShape: "ط",
      targetArabic: "ظَ",
      speechText: "ظَ",
      sound: "Zho",
      ttsId: "zo",
      targetTop: 1,
      targetBottom: 0,
      bottomLabel: "Bawah",
    },
    {
      id: "tho",
      baseShape: "ط",
      targetArabic: "طَ",
      speechText: "طَ",
      sound: "Tho",
      ttsId: "to",
      targetTop: 0,
      targetBottom: 0,
      bottomLabel: "Bawah",
    },
    {
      id: "gho",
      baseShape: "ع",
      targetArabic: "غَ",
      speechText: "غَ",
      sound: "Gho",
      ttsId: "go",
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
      ttsId: "ain",
      targetTop: 0,
      targetBottom: 0,
      bottomLabel: "Bawah",
    },
    {
      id: "fa",
      baseShape: "ڡ",
      targetArabic: "فَ",
      speechText: "فَ",
      sound: "Fa",
      ttsId: "fa",
      targetTop: 1,
      targetBottom: 0,
      bottomLabel: "Bawah",
    },
    {
      id: "qo",
      baseShape: "ڡ",
      targetArabic: "قَ",
      speechText: "قَ",
      sound: "Qo",
      ttsId: "ko",
      targetTop: 2,
      targetBottom: 0,
      bottomLabel: "Bawah",
    },
    {
      id: "na",
      baseShape: "ں",
      targetArabic: "نَ",
      speechText: "نَ",
      sound: "Na",
      ttsId: "na",
      targetTop: 1,
      targetBottom: 0,
      bottomLabel: "Bawah",
    },
    {
      id: "ya",
      baseShape: "ى",
      targetArabic: "يَ",
      speechText: "يَ",
      sound: "Ya",
      ttsId: "ya",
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
    stepResolve: null,
    randomAllPool: false,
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

    trainFamilyBar: document.getElementById("train-family-bar"),
    trainFamilyBtns: [],
    trainTrack: document.getElementById("train-track"),
    trainCars: Array.from(document.querySelectorAll(".train-car")),
    trainStatus: document.getElementById("train-status"),
    trainPalette: document.getElementById("train-palette"),
    trainPlayBtn: document.getElementById("train-play-btn"),
    trainRandomBtn: document.getElementById("train-random-btn"),
    trainResetBtn: document.getElementById("train-reset-btn"),
    trainPoolToggle: document.getElementById("train-pool-toggle"),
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
    if (trainState.stepResolve) {
      const resolveStep = trainState.stepResolve;
      trainState.stepResolve = null;
      resolveStep();
    }
    audio.stopAllSpeech();
    p2Dom.trainCars.forEach((carEl) => carEl.classList.remove("is-playing"));
    if (p2Dom.trainPlayBtn) {
      p2Dom.trainPlayBtn.classList.remove("is-playing");
      p2Dom.trainPlayBtn.textContent = "▶️ Mainkan Semua";
    }
  }

  function waitTrainStep(ms, token) {
    return new Promise((resolve) => {
      if (token !== trainState.playbackToken) {
        resolve();
        return;
      }
      const done = () => {
        if (trainState.stepTimerId !== null) {
          window.clearTimeout(trainState.stepTimerId);
          trainState.stepTimerId = null;
        }
        if (trainState.stepResolve === done) {
          trainState.stepResolve = null;
        }
        resolve();
      };
      trainState.stepResolve = done;
      trainState.stepTimerId = window.setTimeout(done, ms);
    });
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
    if (mode === "quiz" && typeof onEnterQuizMode === "function") {
      onEnterQuizMode();
    }
    if (mode === "play" && typeof onEnterPlayMode === "function") {
      onEnterPlayMode();
    } else if (typeof clearPlayTimers === "function") {
      clearPlayTimers();
    }
  }

  /* ------------------------------------------------------------------------
     Mode 2: Sulap Titik
     ------------------------------------------------------------------------ */
  function getCurrentDotChallenge() {
    return DOT_CHALLENGES[dotsState.challengeIndex] || DOT_CHALLENGES[0];
  }

  function scheduleDotsPrompt() {
    clearDotsTimers();
    if (audio.isMuted || state.activeMode !== "dots") return;
    const ch = getCurrentDotChallenge();
    dotsState.promptTimerId = window.setTimeout(() => {
      dotsState.promptTimerId = null;
      if (!audio.isMuted && state.activeMode === "dots") {
        audio.unlockAudio();
        audio.speakArabic({
          id: ch.id,
          harakat: "fathah",
          arabic: ch.targetArabic,
          sound: ch.sound,
        });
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
      showMascot("happy");
      if (window.IqroPlus && typeof window.IqroPlus.recordMission === "function") {
        window.IqroPlus.recordMission("correct");
      }

      if (!dotsState.isSolved) {
        dotsState.isSolved = true;
        state.stars += 1;
        saveProgress();
        updateStarUI(true);
        p2Dom.dotsNextBtn.textContent = "➡️ Soal Berikutnya";
      }
      if (typeof recordLetterStat === "function") {
        recordLetterStat(ch.id, true);
      }

      dotsState.rewardTimerId = window.setTimeout(() => {
        dotsState.rewardTimerId = null;
        if (!audio.isMuted && state.activeMode === "dots") {
          audio.speakArabic({
            id: ch.id,
            harakat: "fathah",
            arabic: ch.targetArabic,
            speechText: ch.speechText,
            sound: ch.sound,
            ttsId: ch.ttsId,
          });
        }
      }, 360);
      return;
    }

    audio.playBoing();
    showMascot("encourage");
    if (typeof recordLetterStat === "function") {
      recordLetterStat(ch.id, false);
    }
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
    audio.unlockAudio();
    audio.speakArabic({
      id: ch.id,
      harakat: "fathah",
      arabic: ch.targetArabic,
      sound: ch.sound,
    });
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
    const filled = trainState.cars
      .filter(Boolean)
      .map((item) => getFormattedLetter(item).sound);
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
        const formatted = getFormattedLetter(letter);
        letterSpan.textContent = formatted.arabic;
        soundSpan.textContent = formatted.sound;
        carEl.setAttribute(
          "aria-label",
          `Gerbong ${idx + 1} (${positions[idx]}), huruf ${formatted.sound}`
        );
      } else {
        letterSpan.textContent = "+";
        soundSpan.textContent = "Kosong";
        carEl.setAttribute("aria-label", `Gerbong ${idx + 1} (${positions[idx]}), kosong`);
      }
    });

    if (typeof updateTrainJoinPreview === "function") {
      updateTrainJoinPreview();
    }
  }

  function renderTrainPalette() {
    const family = getActiveFamily();
    p2Dom.trainPalette.classList.toggle("is-three", family.letters.length === 3);
    p2Dom.trainPalette.innerHTML = "";

    const fragment = document.createDocumentFragment();
    family.letters.forEach((letter) => {
      const formatted = getFormattedLetter(letter);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `train-letter-btn ${letter.theme}`;
      btn.setAttribute("aria-label", `Masukkan huruf ${formatted.sound} ke kereta`);

      const arabic = document.createElement("span");
      arabic.className = "train-letter-arabic";
      arabic.lang = "ar";
      arabic.dir = "rtl";
      arabic.textContent = formatted.arabic;

      const sound = document.createElement("span");
      sound.className = "train-letter-sound";
      sound.textContent = formatted.sound;

      btn.append(arabic, sound);
      btn.addEventListener("click", () => handleTrainLetterPick(letter));
      fragment.appendChild(btn);
    });

    p2Dom.trainPalette.appendChild(fragment);
  }

  function renderTrainFamilyBar() {
    if (!p2Dom.trainFamilyBar) return;
    p2Dom.trainFamilyBar.innerHTML = "";
    const fragment = document.createDocumentFragment();

    Object.values(FAMILIES).forEach((family) => {
      const btn = document.createElement("button");
      const active = family.id === state.activeFamilyId;
      btn.type = "button";
      btn.className = "train-family-btn";
      if (active) btn.classList.add("is-active");
      btn.setAttribute("aria-pressed", String(active));
      btn.dataset.trainFamily = family.id;

      const emoji = document.createElement("span");
      emoji.setAttribute("aria-hidden", "true");
      emoji.textContent = family.emoji || "✨";

      const name = document.createElement("span");
      name.textContent = family.name;

      const preview = document.createElement("small");
      preview.textContent = family.letters
        .map((l) => getFormattedLetter(l).arabic)
        .join(" ");

      btn.append(emoji, name, preview);
      btn.addEventListener("click", () => switchFamily(family.id));
      fragment.appendChild(btn);
    });

    p2Dom.trainFamilyBar.appendChild(fragment);
    p2Dom.trainFamilyBtns = Array.from(
      p2Dom.trainFamilyBar.querySelectorAll(".train-family-btn")
    );
    updateAllScrollers();
  }

  function syncTrainFamilyUI() {
    p2Dom.trainFamilyBtns.forEach((btn) => {
      const active = btn.dataset.trainFamily === state.activeFamilyId;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
    renderTrainPalette();
  }

  function shuffleArray(list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function randomizeTrainCars() {
    stopTrainPlayback();
    const pool = trainState.randomAllPool ? getAllLetters() : getActiveFamily().letters;
    let picked = [];

    if (pool.length >= 3) {
      picked = shuffleArray(pool).slice(0, 3);
    } else if (pool.length === 2) {
      picked = shuffleArray([pool[0], pool[1], pool[Math.floor(Math.random() * 2)]]);
    } else if (pool.length === 1) {
      picked = [pool[0], pool[0], pool[0]];
    }

    if (picked.length === 0) return;

    trainState.cars = picked;
    renderTrainCars();
    p2Dom.trainCars.forEach((carEl) => triggerBounce(carEl));
    audio.playTing();
    p2Dom.trainStatus.textContent = getTrainSummaryText();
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
    audio.speakArabic(getFormattedLetter(letter));
    p2Dom.trainStatus.textContent = getTrainSummaryText();
  }

  async function playAllTrainCars() {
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

    // Unlock reusable HTMLAudioElement synchronously inside user click
    audio.unlockAudio();

    if (!audio.isMuted) {
      p2Dom.trainStatus.textContent = "🚂 Tuut-tuut! Kereta berangkat...";
      audio.playTrainWhistle();
      await waitTrainStep(460, currentToken);
    }

    if (currentToken !== trainState.playbackToken || state.activeMode !== "train") {
      return;
    }

    for (const carIndex of filledIndices) {
      if (currentToken !== trainState.playbackToken || state.activeMode !== "train") {
        return;
      }

      const formatted = getFormattedLetter(trainState.cars[carIndex]);
      p2Dom.trainCars.forEach((carEl, idx) => {
        carEl.classList.toggle("is-playing", idx === carIndex);
      });

      p2Dom.trainStatus.textContent = `Membaca gerbong ${carIndex + 1}: ${formatted.sound} (${formatted.arabic})`;

      if (audio.isMuted) {
        await waitTrainStep(550, currentToken);
      } else {
        await audio.speakArabic(formatted);
      }

      if (currentToken !== trainState.playbackToken || state.activeMode !== "train") {
        return;
      }

      await waitTrainStep(180, currentToken);
    }

    if (currentToken !== trainState.playbackToken || state.activeMode !== "train") {
      return;
    }

    stopTrainPlayback();
    p2Dom.trainStatus.textContent = getTrainSummaryText();
    if (filledIndices.length === 3 && !audio.isMuted) {
      audio.playChime();
    }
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
      audio.speakArabic(getFormattedLetter(letter));
    });
  });

  p2Dom.trainPlayBtn.addEventListener("click", playAllTrainCars);

  if (p2Dom.trainRandomBtn) {
    p2Dom.trainRandomBtn.addEventListener("click", randomizeTrainCars);
  }

  if (p2Dom.trainPoolToggle) {
    p2Dom.trainPoolToggle.addEventListener("click", () => {
      trainState.randomAllPool = !trainState.randomAllPool;
      p2Dom.trainPoolToggle.classList.toggle("is-all-pool", trainState.randomAllPool);
      p2Dom.trainPoolToggle.setAttribute("aria-pressed", String(trainState.randomAllPool));
      p2Dom.trainPoolToggle.textContent = trainState.randomAllPool
        ? "🌐 Acak: Semua Huruf (28)"
        : "🔀 Acak: Keluarga Aktif";
      audio.playTing();
    });
  }

  p2Dom.trainResetBtn.addEventListener("click", () => {
    stopTrainPlayback();
    trainState.cars = [null, null, null];
    renderTrainCars();
    audio.playTing();
    p2Dom.trainStatus.textContent = getTrainSummaryText();
  });

  /* ------------------------------------------------------------------------
     Phase 4: Aesthetic Horizontal Scrollers (Fade Masks, Arrows, Wheel)
     ------------------------------------------------------------------------ */
  function updateScroller(wrap) {
    const track = wrap.querySelector(".family-selector, .train-family-bar");
    const prevBtn = wrap.querySelector(".scroll-arrow-prev");
    const nextBtn = wrap.querySelector(".scroll-arrow-next");
    if (!track) return;

    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    const canLeft = track.scrollLeft > 4;
    const canRight = maxScroll - track.scrollLeft > 4;

    wrap.classList.toggle("can-scroll-left", canLeft);
    wrap.classList.toggle("can-scroll-right", canRight);
    if (prevBtn) prevBtn.classList.toggle("is-hidden", !canLeft);
    if (nextBtn) nextBtn.classList.toggle("is-hidden", !canRight);
  }

  function updateAllScrollers() {
    dom.scrollerWraps.forEach(updateScroller);
  }

  function setupHorizontalScrollers() {
    dom.scrollerWraps.forEach((wrap) => {
      const track = wrap.querySelector(".family-selector, .train-family-bar");
      if (!track) return;

      wrap.querySelectorAll(".scroll-arrow").forEach((arrow) => {
        arrow.addEventListener("click", () => {
          const dir = Number(arrow.dataset.scrollDir) || 1;
          track.scrollBy({ left: dir * 240, behavior: "smooth" });
        });
      });

      track.addEventListener("scroll", () => updateScroller(wrap), { passive: true });
      track.addEventListener(
        "wheel",
        (event) => {
          if (track.scrollWidth <= track.clientWidth) return;
          if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
            event.preventDefault();
            track.scrollBy({ left: event.deltaY, behavior: "smooth" });
          }
        },
        { passive: false }
      );
    });

    window.addEventListener("resize", updateAllScrollers, { passive: true });
  }

  /* ------------------------------------------------------------------------
     Phase 5: Mode 4 — Tebak Suara (Confusable Makhroj Ear-Training)
     ------------------------------------------------------------------------ */
  const QUIZ_GROUPS = [
    { label: "ح • ه • خ", ids: ["ha", "ha_besar", "kho"] },
    { label: "س • ش • ص • ث", ids: ["sa", "sya", "sho", "tsa"] },
    { label: "ذ • ز • ظ", ids: ["dza", "za", "zho"] },
    { label: "ت • ط • د • ض", ids: ["ta", "tho", "da", "dho"] },
    { label: "أ • ع • غ", ids: ["alif", "ain", "gho"] },
    { label: "ك • ق", ids: ["ka", "qo"], extraPool: ["fa", "kho"] },
  ];

  const quizState = {
    groupIndex: 0,
    targetId: null,
    choiceIds: [],
    isSolved: false,
    autoPlayTimerId: null,
  };

  const quizDom = {
    groupBadge: document.getElementById("quiz-group-badge"),
    listenBtn: document.getElementById("quiz-listen-btn"),
    feedback: document.getElementById("quiz-feedback"),
    choices: document.getElementById("quiz-choices"),
    confetti: document.getElementById("quiz-confetti"),
    makhrojBox: document.getElementById("quiz-makhroj-box"),
    makhrojText: document.getElementById("quiz-makhroj-text"),
    nextBtn: document.getElementById("quiz-next-btn"),
  };

  function playQuizTargetAudio() {
    if (!quizState.targetId) return;
    const target = findLetterById(quizState.targetId);
    if (!target) return;
    audio.unlockAudio();
    audio.speakArabic(getFormattedLetter(target));
  }

  function spawnQuizConfetti() {
    if (!quizDom.confetti) return;
    quizDom.confetti.innerHTML = "";
    const symbols = ["⭐", "✨", "🌟", "💛", "🎉", "⭐", "✨", "💚", "⭐"];
    symbols.forEach((symbol, index) => {
      const piece = document.createElement("span");
      const angle = (index / symbols.length) * Math.PI * 2;
      const dist = 90 + (index % 3) * 35;
      piece.className = "confetti-piece";
      piece.textContent = symbol;
      piece.style.setProperty("--tx", `${Math.round(Math.cos(angle) * dist)}px`);
      piece.style.setProperty("--ty", `${Math.round(Math.sin(angle) * dist - 16)}px`);
      piece.style.setProperty("--rot", `${(index % 2 === 0 ? 1 : -1) * (110 + index * 18)}deg`);
      quizDom.confetti.appendChild(piece);
    });
    window.setTimeout(() => {
      if (quizDom.confetti) quizDom.confetti.innerHTML = "";
    }, 900);
  }

  function renderQuizChoices() {
    if (!quizDom.choices) return;
    const group = QUIZ_GROUPS[quizState.groupIndex] || QUIZ_GROUPS[0];
    const themes = ["theme-honey", "theme-sky", "theme-mint"];

    if (quizDom.groupBadge) {
      quizDom.groupBadge.textContent = `Grup mirip: ${group.label}`;
    }

    quizDom.choices.innerHTML = "";
    const fragment = document.createDocumentFragment();

    quizState.choiceIds.forEach((id, idx) => {
      const base = findLetterById(id);
      if (!base) return;
      const formatted = getFormattedLetter(base);

      const card = document.createElement("button");
      card.type = "button";
      card.className = `quiz-choice-card ${themes[idx % themes.length]}`;
      if (quizState.isSolved && id === quizState.targetId) {
        card.classList.add("is-correct");
      }
      card.dataset.letterId = id;
      card.setAttribute("aria-label", `Pilihan huruf ${formatted.sound}`);

      const arabic = document.createElement("span");
      arabic.className = "quiz-choice-arabic";
      arabic.lang = "ar";
      arabic.dir = "rtl";
      arabic.textContent = formatted.arabic;

      const sound = document.createElement("span");
      sound.className = "quiz-choice-sound";
      sound.textContent = formatted.sound;

      card.append(arabic, sound);
      card.addEventListener("click", () => handleQuizPick(id, card));
      fragment.appendChild(card);
    });

    quizDom.choices.appendChild(fragment);
  }

  function setupQuizRound(autoPlay = false) {
    if (quizState.autoPlayTimerId !== null) {
      window.clearTimeout(quizState.autoPlayTimerId);
      quizState.autoPlayTimerId = null;
    }

    const group = QUIZ_GROUPS[quizState.groupIndex] || QUIZ_GROUPS[0];
    let targetId;
    let choiceIds;

    if (quizState.focusWeakIds && quizState.focusWeakIds.length > 0) {
      targetId = quizState.focusWeakIds[Math.floor(Math.random() * quizState.focusWeakIds.length)];
      const distractors = shuffleArray(
        getAllLetters().map((l) => l.id).filter((id) => id !== targetId)
      ).slice(0, 2);
      choiceIds = shuffleArray([targetId, ...distractors]);
    } else {
      targetId = group.ids[Math.floor(Math.random() * group.ids.length)];
      choiceIds = group.ids.slice();

      if (choiceIds.length > 3) {
        const distractors = shuffleArray(choiceIds.filter((id) => id !== targetId)).slice(0, 2);
        choiceIds = shuffleArray([targetId, ...distractors]);
      } else if (choiceIds.length === 2) {
        const extraPool = group.extraPool || ["fa"];
        const extra = extraPool[Math.floor(Math.random() * extraPool.length)];
        choiceIds = shuffleArray([...choiceIds, extra]);
      } else {
        choiceIds = shuffleArray(choiceIds);
      }
    }

    quizState.targetId = targetId;
    quizState.choiceIds = choiceIds;
    quizState.isSolved = false;

    if (quizDom.feedback) {
      quizDom.feedback.textContent = "Dengarkan baik-baik, lalu pilih huruf yang benar!";
    }
    if (quizDom.makhrojBox) {
      quizDom.makhrojBox.hidden = true;
    }
    if (quizDom.confetti) {
      quizDom.confetti.innerHTML = "";
    }

    renderQuizChoices();

    if (autoPlay && state.activeMode === "quiz" && !audio.isMuted) {
      quizState.autoPlayTimerId = window.setTimeout(() => {
        quizState.autoPlayTimerId = null;
        if (state.activeMode === "quiz" && !audio.isMuted) {
          playQuizTargetAudio();
        }
      }, 240);
    }
  }

  function handleQuizPick(pickedId, cardEl) {
    if (!quizState.targetId) return;
    const target = findLetterById(quizState.targetId);
    if (!target) return;
    const formatted = getFormattedLetter(target);

    if (pickedId === quizState.targetId) {
      if (quizDom.feedback) {
        quizDom.feedback.textContent = `Hebat! Benar sekali, itu huruf ${formatted.sound} (${formatted.arabic})!`;
      }
      if (quizDom.makhrojBox && quizDom.makhrojText) {
        quizDom.makhrojText.textContent = target.makhrojTip || "";
        quizDom.makhrojBox.hidden = !target.makhrojTip;
      }

      cardEl.classList.remove("is-wrong");
      cardEl.classList.add("is-correct");
      spawnQuizConfetti();
      audio.playChime();
      showMascot("happy");
      if (window.IqroPlus && typeof window.IqroPlus.recordMission === "function") {
        window.IqroPlus.recordMission("correct");
      }

      if (!quizState.isSolved) {
        quizState.isSolved = true;
        state.stars += 1;
        saveProgress();
        updateStarUI(true);
      }
      if (typeof recordLetterStat === "function") {
        recordLetterStat(target.id, true);
      }
      return;
    }

    audio.playBoing();
    showMascot("encourage");
    if (typeof recordLetterStat === "function") {
      recordLetterStat(target.id, false);
    }
    cardEl.classList.remove("is-wrong");
    void cardEl.offsetWidth;
    cardEl.classList.add("is-wrong");
    if (quizDom.feedback) {
      quizDom.feedback.textContent = "Belum tepat, yuk dengarkan lagi dan coba sekali lagi!";
    }
  }

  function refreshQuizHarakatUI() {
    renderQuizChoices();
    if (state.activeMode === "quiz" && !audio.isMuted) {
      playQuizTargetAudio();
    }
  }

  function onEnterQuizMode() {
    if (!quizState.targetId) {
      setupQuizRound(true);
    } else if (!audio.isMuted) {
      playQuizTargetAudio();
    }
  }

  if (quizDom.listenBtn) {
    quizDom.listenBtn.addEventListener("click", () => {
      playQuizTargetAudio();
    });
  }

  if (quizDom.nextBtn) {
    quizDom.nextBtn.addEventListener("click", () => {
      quizState.groupIndex = (quizState.groupIndex + 1) % QUIZ_GROUPS.length;
      audio.playTing();
      setupQuizRound(true);
    });
  }

  /* ------------------------------------------------------------------------
     Phase 6: Connected Form Preview (Mode 3) & Mode 5 (Tulis Huruf Canvas)
     ------------------------------------------------------------------------ */
  const trainJoinDom = {
    toggle: document.getElementById("train-join-toggle"),
    box: document.getElementById("train-join-box"),
    word: document.getElementById("train-join-word"),
    play: document.getElementById("train-join-play"),
  };

  let trainJoinVisible = true;

  function updateTrainJoinPreview() {
    if (!trainJoinDom.word) return;
    const filled = trainState.cars.filter(Boolean).map((l) => getFormattedLetter(l).arabic);
    trainJoinDom.word.textContent = filled.length > 0 ? filled.join("") : "—";
  }

  if (trainJoinDom.toggle && trainJoinDom.box) {
    trainJoinDom.toggle.addEventListener("click", () => {
      trainJoinVisible = !trainJoinVisible;
      trainJoinDom.box.hidden = !trainJoinVisible;
      trainJoinDom.toggle.setAttribute("aria-expanded", String(trainJoinVisible));
      trainJoinDom.toggle.textContent = trainJoinVisible ? "Sembunyikan" : "Tampilkan";
      audio.playTing();
    });
  }

  if (trainJoinDom.play) {
    trainJoinDom.play.addEventListener("click", () => {
      playAllTrainCars();
    });
  }

  // Mode 5: Tulis Huruf
  const allTraceLetters = getAllLetters();
  const traceState = {
    letterIndex: 0,
    color: "#3E2E20",
    rainbowHue: 0,
    isDrawing: false,
    hasStrokes: false,
    strokeCount: 0,
    isSolved: false,
  };

  const traceDom = {
    prevBtn: document.getElementById("trace-prev-btn"),
    nextBtn: document.getElementById("trace-next-btn"),
    label: document.getElementById("trace-letter-label"),
    canvas: document.getElementById("trace-canvas"),
    confetti: document.getElementById("trace-confetti"),
    feedback: document.getElementById("trace-feedback"),
    colorBtns: Array.from(document.querySelectorAll(".trace-color-btn")),
    clearBtn: document.getElementById("trace-clear-btn"),
    listenBtn: document.getElementById("trace-listen-btn"),
    doneBtn: document.getElementById("trace-done-btn"),
  };

  const traceCtx = traceDom.canvas ? traceDom.canvas.getContext("2d") : null;

  function drawTraceGuide() {
    if (!traceCtx || !traceDom.canvas) return;
    const w = traceDom.canvas.width;
    const h = traceDom.canvas.height;
    const baseLetter = allTraceLetters[traceState.letterIndex] || allTraceLetters[0];
    const formatted = getFormattedLetter(baseLetter);

    traceCtx.clearRect(0, 0, w, h);

    // Subtle lined writing guide
    traceCtx.save();
    traceCtx.strokeStyle = "rgba(102, 184, 238, 0.25)";
    traceCtx.lineWidth = 2;
    traceCtx.setLineDash([8, 8]);
    traceCtx.beginPath();
    traceCtx.moveTo(28, h * 0.68);
    traceCtx.lineTo(w - 28, h * 0.68);
    traceCtx.stroke();
    traceCtx.restore();

    // Translucent dotted outline + faint fill of target Arabic letter
    traceCtx.save();
    traceCtx.textAlign = "center";
    traceCtx.textBaseline = "middle";
    traceCtx.font = '700 186px "Noto Naskh Arabic", "Traditional Arabic", "Amiri", serif';
    traceCtx.fillStyle = "rgba(62, 46, 32, 0.11)";
    traceCtx.fillText(formatted.arabic, w / 2, h / 2 + 6);
    traceCtx.setLineDash([6, 6]);
    traceCtx.lineWidth = 3;
    traceCtx.strokeStyle = "rgba(62, 46, 32, 0.34)";
    traceCtx.strokeText(formatted.arabic, w / 2, h / 2 + 6);
    traceCtx.restore();

    if (traceDom.label) {
      traceDom.label.textContent = `${formatted.arabic} • ${formatted.sound}`;
    }
    traceState.hasStrokes = false;
    traceState.strokeCount = 0;
    traceState.isSolved = false;
  }

  function getTracePoint(event) {
    const rect = traceDom.canvas.getBoundingClientRect();
    const scaleX = traceDom.canvas.width / rect.width;
    const scaleY = traceDom.canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  function spawnTraceConfetti() {
    if (!traceDom.confetti) return;
    traceDom.confetti.innerHTML = "";
    const symbols = ["⭐", "✨", "🌟", "💛", "🎉", "⭐", "💚", "⭐"];
    symbols.forEach((symbol, index) => {
      const piece = document.createElement("span");
      const angle = (index / symbols.length) * Math.PI * 2;
      const dist = 95 + (index % 3) * 35;
      piece.className = "confetti-piece";
      piece.textContent = symbol;
      piece.style.setProperty("--tx", `${Math.round(Math.cos(angle) * dist)}px`);
      piece.style.setProperty("--ty", `${Math.round(Math.sin(angle) * dist - 16)}px`);
      piece.style.setProperty("--rot", `${(index % 2 === 0 ? 1 : -1) * (110 + index * 18)}deg`);
      traceDom.confetti.appendChild(piece);
    });
    window.setTimeout(() => {
      if (traceDom.confetti) traceDom.confetti.innerHTML = "";
    }, 900);
  }

  if (traceDom.canvas && traceCtx) {
    traceDom.canvas.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      traceDom.canvas.setPointerCapture(e.pointerId);
      const pt = getTracePoint(e);
      traceState.isDrawing = true;
      traceState.hasStrokes = true;
      traceState.strokeCount += 1;
      traceState.lastX = pt.x;
      traceState.lastY = pt.y;
      const strokeColor =
        traceState.color === "rainbow"
          ? `hsl(${(traceState.rainbowHue = (traceState.rainbowHue + 18) % 360)}, 82%, 52%)`
          : traceState.color;
      traceCtx.save();
      traceCtx.strokeStyle = strokeColor;
      traceCtx.lineWidth = 14;
      traceCtx.lineCap = "round";
      traceCtx.lineJoin = "round";
      traceCtx.setLineDash([]);
      traceCtx.beginPath();
      traceCtx.moveTo(pt.x, pt.y);
      traceCtx.lineTo(pt.x + 0.1, pt.y + 0.1);
      traceCtx.stroke();
      traceCtx.restore();
    });

    traceDom.canvas.addEventListener("pointermove", (e) => {
      if (!traceState.isDrawing) return;
      e.preventDefault();
      const pt = getTracePoint(e);
      traceState.strokeCount += 1;
      const strokeColor =
        traceState.color === "rainbow"
          ? `hsl(${(traceState.rainbowHue = (traceState.rainbowHue + 6) % 360)}, 82%, 52%)`
          : traceState.color;
      traceCtx.save();
      traceCtx.strokeStyle = strokeColor;
      traceCtx.lineWidth = 14;
      traceCtx.lineCap = "round";
      traceCtx.lineJoin = "round";
      traceCtx.setLineDash([]);
      traceCtx.beginPath();
      traceCtx.moveTo(traceState.lastX ?? pt.x, traceState.lastY ?? pt.y);
      traceCtx.lineTo(pt.x, pt.y);
      traceCtx.stroke();
      traceCtx.restore();
      traceState.lastX = pt.x;
      traceState.lastY = pt.y;
    });

    const endTrace = () => {
      traceState.isDrawing = false;
    };
    traceDom.canvas.addEventListener("pointerup", endTrace);
    traceDom.canvas.addEventListener("pointercancel", endTrace);
  }

  traceDom.colorBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      traceState.color = btn.dataset.color || "#3E2E20";
      traceDom.colorBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      audio.playPop();
    });
  });

  if (traceDom.prevBtn) {
    traceDom.prevBtn.addEventListener("click", () => {
      traceState.letterIndex =
        (traceState.letterIndex - 1 + allTraceLetters.length) % allTraceLetters.length;
      audio.playTing();
      drawTraceGuide();
      if (traceDom.feedback) {
        traceDom.feedback.textContent = "Tebalkan huruf baru ini dari kanan ke kiri!";
      }
    });
  }

  if (traceDom.nextBtn) {
    traceDom.nextBtn.addEventListener("click", () => {
      traceState.letterIndex = (traceState.letterIndex + 1) % allTraceLetters.length;
      audio.playTing();
      drawTraceGuide();
      if (traceDom.feedback) {
        traceDom.feedback.textContent = "Tebalkan huruf baru ini dari kanan ke kiri!";
      }
    });
  }

  if (traceDom.clearBtn) {
    traceDom.clearBtn.addEventListener("click", () => {
      audio.playTing();
      drawTraceGuide();
      if (traceDom.feedback) {
        traceDom.feedback.textContent = "Kanvas sudah bersih! Yuk coba tulis lagi.";
      }
    });
  }

  if (traceDom.listenBtn) {
    traceDom.listenBtn.addEventListener("click", () => {
      const baseLetter = allTraceLetters[traceState.letterIndex] || allTraceLetters[0];
      audio.unlockAudio();
      audio.speakArabic(getFormattedLetter(baseLetter));
    });
  }

  if (traceDom.doneBtn) {
    traceDom.doneBtn.addEventListener("click", () => {
      if (!traceState.hasStrokes || traceState.strokeCount < 5) {
        audio.playBoing();
        showMascot("encourage", "Yuk tebalkan lagi!");
        if (traceDom.feedback) {
          traceDom.feedback.textContent = "Yuk tebalkan seluruh garis hurufnya dulu ya!";
        }
        return;
      }

      const baseLetter = allTraceLetters[traceState.letterIndex] || allTraceLetters[0];
      const formatted = getFormattedLetter(baseLetter);
      spawnTraceConfetti();
      audio.playChime();
      showMascot("happy");
      if (window.IqroPlus && typeof window.IqroPlus.recordMission === "function") {
        window.IqroPlus.recordMission("trace");
      }

      if (!traceState.isSolved) {
        traceState.isSolved = true;
        state.stars += 1;
        saveProgress();
        updateStarUI(true);
      }
      if (traceDom.feedback) {
        traceDom.feedback.textContent = `Bagus sekali! Kamu berhasil menulis ${formatted.arabic} (${formatted.sound})!`;
      }
    });
  }

  /* ------------------------------------------------------------------------
     Studio Suara Guru / Orang Tua (IndexedDB + In-Memory Fallback Overrides)
     ------------------------------------------------------------------------ */
  const STUDIO_DB_NAME = "iqro_play_studio_v1";
  const STUDIO_STORE_NAME = "overrides";
  const customAudioUrls = new Map();
  const customAudioBlobs = new Map();
  let studioDbPromise = null;

  function getAudioExtensionFromMime(mimeType) {
    const t = String(mimeType || "").toLowerCase();
    if (t.includes("mp4") || t.includes("m4a") || t.includes("aac")) return "m4a";
    if (t.includes("ogg")) return "ogg";
    return "webm";
  }

  function recordToBlob(val) {
    if (!val) return null;
    if (val instanceof Blob) return val;
    if (typeof val === "object" && val.buffer) {
      try {
        return new Blob([val.buffer], { type: val.type || "audio/webm" });
      } catch (_err) {
        return null;
      }
    }
    return null;
  }

  function openStudioDb() {
    if (studioDbPromise) return studioDbPromise;
    if (typeof window === "undefined" || !("indexedDB" in window)) {
      return Promise.resolve(null);
    }
    studioDbPromise = new Promise((resolve) => {
      try {
        const req = window.indexedDB.open(STUDIO_DB_NAME, 1);
        req.onupgradeneeded = (event) => {
          const db = event.target.result;
          if (!db.objectStoreNames.contains(STUDIO_STORE_NAME)) {
            db.createObjectStore(STUDIO_STORE_NAME);
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch (_err) {
        resolve(null);
      }
    });
    return studioDbPromise;
  }

  function getCustomAudioUrl(key) {
    return customAudioUrls.get(key) || null;
  }

  async function loadAllCustomAudio() {
    const db = await openStudioDb();
    if (!db) return;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STUDIO_STORE_NAME, "readonly");
        const store = tx.objectStore(STUDIO_STORE_NAME);
        const req = store.openCursor();
        req.onsuccess = (event) => {
          const cursor = event.target.result;
          if (cursor) {
            const blob = recordToBlob(cursor.value);
            if (blob && blob.size > 0) {
              customAudioBlobs.set(cursor.key, blob);
              const oldUrl = customAudioUrls.get(cursor.key);
              if (oldUrl) URL.revokeObjectURL(oldUrl);
              customAudioUrls.set(cursor.key, URL.createObjectURL(blob));
            }
            cursor.continue();
          } else {
            if (typeof updateStudioExportButton === "function") {
              updateStudioExportButton();
            }
            resolve();
          }
        };
        req.onerror = () => resolve();
      } catch (_err) {
        resolve();
      }
    });
  }

  async function saveCustomAudio(key, blob) {
    if (!blob || blob.size === 0) {
      throw new Error("Rekaman kosong.");
    }
    let processedBlob = blob;
    if (
      typeof window.IqroTrimAudio === "function" &&
      window.IqroPlus &&
      window.IqroPlus.autoTrimEnabled !== false
    ) {
      try {
        processedBlob = await window.IqroTrimAudio(blob);
      } catch (_err) {
        processedBlob = blob;
      }
    }
    // Read ArrayBuffer BEFORE opening IndexedDB transaction (Safari/WebKit-safe)
    const buffer = await processedBlob.arrayBuffer();
    const type = processedBlob.type || "audio/webm";
    const safeBlob = new Blob([buffer], { type });

    // Always update in-memory cache so playback/export works immediately
    customAudioBlobs.set(key, safeBlob);
    const oldUrl = customAudioUrls.get(key);
    if (oldUrl) URL.revokeObjectURL(oldUrl);
    customAudioUrls.set(key, URL.createObjectURL(safeBlob));
    if (typeof updateStudioExportButton === "function") {
      updateStudioExportButton();
    }
    if (typeof renderLetterGrid === "function") renderLetterGrid();
    if (typeof renderFocusCard === "function") renderFocusCard();
    if (typeof updateActiveBanner === "function") updateActiveBanner(findLetterById(state.selectedLetterId));

    const db = await openStudioDb();
    if (!db) {
      return { persisted: false };
    }
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STUDIO_STORE_NAME, "readwrite");
        tx.objectStore(STUDIO_STORE_NAME).put({ buffer, type }, key);
        tx.oncomplete = () => resolve({ persisted: true });
        tx.onerror = () => resolve({ persisted: false });
        tx.onabort = () => resolve({ persisted: false });
      } catch (_err) {
        resolve({ persisted: false });
      }
    });
  }

  async function getCustomAudioBlob(key) {
    const mem = customAudioBlobs.get(key);
    if (mem) return mem;
    const db = await openStudioDb();
    if (!db) return null;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STUDIO_STORE_NAME, "readonly");
        const req = tx.objectStore(STUDIO_STORE_NAME).get(key);
        req.onsuccess = () => resolve(recordToBlob(req.result));
        req.onerror = () => resolve(null);
      } catch (_err) {
        resolve(null);
      }
    });
  }

  async function deleteCustomAudio(key) {
    customAudioBlobs.delete(key);
    const oldUrl = customAudioUrls.get(key);
    if (oldUrl) {
      URL.revokeObjectURL(oldUrl);
      customAudioUrls.delete(key);
    }
    const db = await openStudioDb();
    if (!db) {
      if (typeof updateStudioExportButton === "function") {
        updateStudioExportButton();
      }
      return;
    }
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STUDIO_STORE_NAME, "readwrite");
        tx.objectStore(STUDIO_STORE_NAME).delete(key);
        tx.oncomplete = () => {
          if (typeof updateStudioExportButton === "function") {
            updateStudioExportButton();
          }
          if (typeof renderLetterGrid === "function") renderLetterGrid();
          if (typeof renderFocusCard === "function") renderFocusCard();
          if (typeof updateActiveBanner === "function") updateActiveBanner(findLetterById(state.selectedLetterId));
          resolve();
        };
        tx.onerror = () => resolve();
      } catch (_err) {
        resolve();
      }
    });
  }

  async function getAllCustomAudioEntries() {
    const db = await openStudioDb();
    if (!db) {
      return Array.from(customAudioBlobs.entries()).map(([key, blob]) => ({ key, blob }));
    }
    return new Promise((resolve) => {
      const merged = new Map(customAudioBlobs);
      try {
        const tx = db.transaction(STUDIO_STORE_NAME, "readonly");
        const req = tx.objectStore(STUDIO_STORE_NAME).openCursor();
        req.onsuccess = (event) => {
          const cursor = event.target.result;
          if (cursor) {
            const blob = recordToBlob(cursor.value);
            if (blob && blob.size > 0 && !merged.has(String(cursor.key))) {
              merged.set(String(cursor.key), blob);
            }
            cursor.continue();
          } else {
            resolve(Array.from(merged.entries()).map(([key, blob]) => ({ key, blob })));
          }
        };
        req.onerror = () =>
          resolve(Array.from(merged.entries()).map(([key, blob]) => ({ key, blob })));
      } catch (_err) {
        resolve(Array.from(merged.entries()).map(([key, blob]) => ({ key, blob })));
      }
    });
  }

  /* ------------------------------------------------------------------------
     Phase 7: Speed Toggle & Mode 1 A/B Makhroj Comparator
     ------------------------------------------------------------------------ */
  const speedDom = {
    toggle: document.getElementById("speed-toggle"),
    label: document.getElementById("speed-label"),
  };

  if (speedDom.toggle) {
    speedDom.toggle.addEventListener("click", () => {
      const nextSlow = audio.playbackRate >= 0.99;
      const nextRate = nextSlow ? 0.78 : 1.0;
      audio.setPlaybackRate(nextRate);
      speedDom.toggle.classList.toggle("is-slow", nextSlow);
      speedDom.toggle.setAttribute("aria-pressed", String(nextSlow));
      speedDom.toggle.setAttribute(
        "aria-label",
        nextSlow ? "Ubah kecepatan suara ke normal" : "Ubah kecepatan suara ke pelan"
      );
      speedDom.toggle.title = nextSlow
        ? "Kecepatan suara: Pelan (0.78x)"
        : "Kecepatan suara: Normal (1.0x)";
      if (speedDom.label) {
        speedDom.label.textContent = nextSlow ? "🐢 Pelan (0.78x)" : "🐇 Normal (1.0x)";
      }
      audio.playTing();
    });
  }

  const COMPARE_GROUPS = [
    ["ha", "ha_besar"],
    ["alif", "ain"],
    ["tsa", "sa", "sho"],
    ["dza", "za", "zho"],
    ["da", "dho"],
    ["ta", "tho"],
    ["ka", "qo"],
  ];

  const compareState = {
    token: 0,
    timerId: null,
    timerResolve: null,
    visible: true,
  };

  const compareDom = {
    toggle: document.getElementById("compare-toggle"),
    pills: document.getElementById("compare-pills"),
    banner: document.getElementById("active-banner"),
  };

  function waitCompareStep(ms, token) {
    return new Promise((resolve) => {
      if (token !== compareState.token) {
        resolve();
        return;
      }
      const done = () => {
        if (compareState.timerId !== null) {
          window.clearTimeout(compareState.timerId);
          compareState.timerId = null;
        }
        if (compareState.timerResolve === done) {
          compareState.timerResolve = null;
        }
        resolve();
      };
      compareState.timerResolve = done;
      compareState.timerId = window.setTimeout(done, ms);
    });
  }

  function stopComparePlayback() {
    compareState.token += 1;
    if (compareState.timerId !== null) {
      window.clearTimeout(compareState.timerId);
      compareState.timerId = null;
    }
    if (compareState.timerResolve) {
      const done = compareState.timerResolve;
      compareState.timerResolve = null;
      done();
    }
    if (compareDom.pills) {
      compareDom.pills.querySelectorAll(".compare-pill").forEach((el) => {
        el.classList.remove("is-playing");
      });
    }
    if (compareDom.banner) {
      compareDom.banner.classList.remove("is-comparing");
    }
  }

  async function playCompareGroup(ids, pillEl) {
    stopComparePlayback();
    audio.stopAllSpeech();
    audio.unlockAudio();

    const token = compareState.token;
    if (pillEl) pillEl.classList.add("is-playing");
    if (compareDom.banner) compareDom.banner.classList.add("is-comparing");

    for (let i = 0; i < ids.length; i += 1) {
      if (token !== compareState.token || state.activeMode !== "board") {
        break;
      }
      const base = findLetterById(ids[i]);
      if (!base) continue;

      state.selectedLetterId = base.id;
      updateActiveBanner(base);

      // Highlight card in Mode 1 grid if currently visible
      if (dom.letterGrid) {
        dom.letterGrid.querySelectorAll(".letter-card").forEach((btn) => {
          const isSelected = btn.dataset.letterId === base.id;
          btn.classList.toggle("is-selected", isSelected);
          btn.setAttribute("aria-pressed", String(isSelected));
        });
      }

      if (audio.isMuted) {
        await waitCompareStep(600, token);
      } else {
        await audio.speakArabic(getFormattedLetter(base));
      }

      if (token !== compareState.token || state.activeMode !== "board") {
        break;
      }

      if (i < ids.length - 1) {
        await waitCompareStep(450, token);
      }
    }

    if (token === compareState.token) {
      if (pillEl) pillEl.classList.remove("is-playing");
      if (compareDom.banner) compareDom.banner.classList.remove("is-comparing");
    }
  }

  function renderComparePills() {
    if (!compareDom.pills) return;
    compareDom.pills.innerHTML = "";
    const fragment = document.createDocumentFragment();

    COMPARE_GROUPS.forEach((ids) => {
      const formattedList = ids.map((id) => getFormattedLetter(findLetterById(id))).filter(Boolean);
      const pill = document.createElement("button");
      pill.type = "button";
      pill.className = `compare-pill${ids.length >= 3 ? " is-triple" : ""}`;
      const soundLabel = formattedList.map((item) => item.sound).join(" ⇄ ");
      pill.title = soundLabel;
      pill.setAttribute(
        "aria-label",
        `Bandingkan ${formattedList.map((item) => item.sound).join(", ")}`
      );
      pill.innerHTML = formattedList
        .map((item) => `<span class="cmp-item">${item.arabic}</span>`)
        .join('<span class="cmp-sep" aria-hidden="true">·</span>');
      pill.addEventListener("click", () => playCompareGroup(ids, pill));
      fragment.appendChild(pill);
    });

    compareDom.pills.appendChild(fragment);
  }

  if (compareDom.toggle && compareDom.pills) {
    compareDom.toggle.addEventListener("click", () => {
      compareState.visible = !compareState.visible;
      compareDom.pills.hidden = !compareState.visible;
      compareDom.toggle.setAttribute("aria-expanded", String(compareState.visible));
      compareDom.toggle.textContent = compareState.visible ? "Sembunyikan" : "Tampilkan";
      audio.playTing();
    });
  }

  const studioState = {
    mode: "fathah",
    recordingKey: null,
    recordingIndex: -1,
    mediaRecorder: null,
    mediaStream: null,
    chunks: [],
    rapidMode: false,
    rapidAdvanceTimerId: null,
    cancelRecording: false,
    meterRafId: null,
    meterSource: null,
    meterAnalyser: null,
  };

  const studioDom = {
    openBtn: document.getElementById("studio-open-btn"),
    modal: document.getElementById("studio-modal"),
    backBtn: document.getElementById("studio-back-btn"),
    closeBtn: document.getElementById("studio-close-btn"),
    backdrop: document.querySelector("[data-studio-close]"),
    modeBtns: Array.from(document.querySelectorAll(".studio-mode-btn")),
    rapidToggle: document.getElementById("studio-rapid-toggle"),
    exportZipBtn: document.getElementById("studio-export-zip-btn"),
    meterFill: document.getElementById("studio-meter-fill"),
    status: document.getElementById("studio-status"),
    list: document.getElementById("studio-list"),
  };

  function updateStudioExportButton() {
    const count = customAudioUrls.size;
    const openLabelEl = document.getElementById("studio-open-label");
    if (openLabelEl) {
      openLabelEl.textContent =
        count > 0 ? `Audit & Ganti Suara (${count})` : "Audit & Ganti Suara";
    }
    if (!studioDom.exportZipBtn) return;
    studioDom.exportZipBtn.disabled = count === 0;
    studioDom.exportZipBtn.textContent =
      count > 0 ? `📦 Ekspor (${count})` : "📦 Ekspor (.zip)";
  }

  function stopMicMeter() {
    if (studioState.meterRafId !== null) {
      window.cancelAnimationFrame(studioState.meterRafId);
      studioState.meterRafId = null;
    }
    if (studioState.meterSource) {
      try {
        studioState.meterSource.disconnect();
      } catch (_err) {
        // Ignore disconnect errors
      }
      studioState.meterSource = null;
    }
    studioState.meterAnalyser = null;
    if (studioDom.meterFill) {
      studioDom.meterFill.style.width = "0%";
    }
  }

  function startMicMeter(stream) {
    stopMicMeter();
    if (!stream || !studioDom.meterFill) return;
    const ctx = audio.ensureContext();
    if (!ctx || typeof ctx.createAnalyser !== "function") return;
    try {
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      studioState.meterSource = source;
      studioState.meterAnalyser = analyser;

      const tick = () => {
        if (!studioState.meterAnalyser) return;
        analyser.getByteTimeDomainData(data);
        let peak = 0;
        for (let i = 0; i < data.length; i += 1) {
          const dev = Math.abs(data[i] - 128) / 128;
          if (dev > peak) peak = dev;
        }
        const pct = Math.min(100, Math.round(peak * 185));
        studioDom.meterFill.style.width = `${pct}%`;
        studioState.meterRafId = window.requestAnimationFrame(tick);
      };
      tick();
    } catch (_err) {
      stopMicMeter();
    }
  }

  function setStudioStatus(msg, isError = false) {
    if (!studioDom.status) return;
    studioDom.status.textContent = msg;
    studioDom.status.classList.toggle("is-error", isError);
  }

  function releaseMediaStream() {
    stopMicMeter();
    if (studioState.mediaStream) {
      studioState.mediaStream.getTracks().forEach((track) => track.stop());
      studioState.mediaStream = null;
    }
  }

  function stopActiveRecording(keepStream = false) {
    if (studioState.rapidAdvanceTimerId !== null) {
      window.clearTimeout(studioState.rapidAdvanceTimerId);
      studioState.rapidAdvanceTimerId = null;
    }
    if (!keepStream) {
      studioState.cancelRecording = true;
    }
    if (studioState.mediaRecorder && studioState.mediaRecorder.state !== "inactive") {
      try {
        studioState.mediaRecorder.stop();
      } catch (_err) {
        // Ignore stop errors
      }
    }
    if (!keepStream) {
      releaseMediaStream();
    }
    studioState.mediaRecorder = null;
    studioState.recordingKey = null;
    studioState.recordingIndex = -1;
    studioState.chunks = [];
  }

  async function ensureStudioStream() {
    if (studioState.mediaStream) {
      const alive = studioState.mediaStream
        .getAudioTracks()
        .some((track) => track.readyState === "live");
      if (alive) return studioState.mediaStream;
    }
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    studioState.mediaStream = stream;
    return stream;
  }

  async function toggleStudioRecording(letter, key, letterIdx) {
    if (studioState.recordingKey === key) {
      studioState.cancelRecording = false;
      if (studioState.mediaRecorder && studioState.mediaRecorder.state !== "inactive") {
        try {
          if (typeof studioState.mediaRecorder.requestData === "function") {
            studioState.mediaRecorder.requestData();
          }
        } catch (_err) {
          // Ignore browsers that reject requestData on stop
        }
        studioState.mediaRecorder.stop();
      }
      return;
    }

    if (studioState.recordingKey) {
      stopActiveRecording(false);
    }

    if (
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== "function" ||
      typeof window.MediaRecorder === "undefined"
    ) {
      setStudioStatus("Browser ini belum mendukung perekaman suara (MediaRecorder).", true);
      return;
    }

    try {
      audio.stopAllSpeech();
      const stream = await ensureStudioStream();
      startMicMeter(stream);

      const mimeCandidates = [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/mp4",
        "audio/ogg;codecs=opus",
      ];
      const mimeType =
        typeof MediaRecorder.isTypeSupported === "function"
          ? mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || ""
          : "";
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      studioState.mediaRecorder = recorder;
      studioState.recordingKey = key;
      studioState.recordingIndex = letterIdx;
      studioState.cancelRecording = false;
      studioState.chunks = [];

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          studioState.chunks.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const wasCancelled = studioState.cancelRecording;
        const shouldAdvance = studioState.rapidMode && !wasCancelled;
        const currentIdx = letterIdx;
        const blobType = recorder.mimeType || mimeType || "audio/webm";
        const blob = new Blob(studioState.chunks, { type: blobType });

        studioState.mediaRecorder = null;
        studioState.recordingKey = null;
        studioState.recordingIndex = -1;
        studioState.chunks = [];

        if (!wasCancelled) {
          if (blob.size === 0) {
            setStudioStatus("Rekaman terlalu singkat — coba bicara 1 detik lalu tekan Stop.", true);
          } else {
            try {
              const result = await saveCustomAudio(key, blob);
              if (result && result.persisted === false) {
                setStudioStatus(
                  `Suara ${letter.sound} (${studioState.mode}) tersimpan untuk sesi ini (penyimpanan browser dibatasi).`
                );
              } else {
                setStudioStatus(`Rekaman kustom untuk ${letter.sound} (${studioState.mode}) tersimpan!`);
              }
              audio.playPop();
            } catch (_err) {
              setStudioStatus("Gagal menyimpan rekaman. Coba ulangi lagi.", true);
            }
          }
        }

        const letters = getAllLetters();
        if (shouldAdvance && currentIdx + 1 < letters.length && studioDom.modal && !studioDom.modal.hidden) {
          renderStudioList();
          const nextIdx = currentIdx + 1;
          const nextBase = letters[nextIdx];
          const nextFormatted = getFormattedLetter(nextBase, studioState.mode);
          const nextKey = `${studioState.mode}/${nextBase.id}`;
          const nextRow = studioDom.list ? studioDom.list.querySelector(`[data-studio-idx="${nextIdx}"]`) : null;
          if (nextRow) {
            nextRow.classList.add("is-rapid-target");
            nextRow.scrollIntoView({ behavior: "smooth", block: "center" });
          }
          setStudioStatus(`Rekam Cepat: bersiap ke ${nextFormatted.sound} (${nextIdx + 1}/${letters.length})...`);
          studioState.rapidAdvanceTimerId = window.setTimeout(() => {
            studioState.rapidAdvanceTimerId = null;
            if (studioState.rapidMode && studioDom.modal && !studioDom.modal.hidden) {
              toggleStudioRecording(nextFormatted, nextKey, nextIdx);
            }
          }, 350);
          return;
        }

        if (!shouldAdvance) {
          releaseMediaStream();
        } else if (currentIdx + 1 >= letters.length) {
          releaseMediaStream();
          setStudioStatus(`Selesai! Semua ${letters.length} huruf di kategori ${studioState.mode} telah direkam.`);
          audio.playChime();
        }
        renderStudioList();
      };

      try {
        recorder.start(250);
      } catch (_err) {
        recorder.start();
      }
      setStudioStatus(`Sedang merekam ${letter.sound} (${studioState.mode})... tekan Stop jika selesai.`);
      renderStudioList();
    } catch (_err) {
      stopActiveRecording(false);
      setStudioStatus(
        "Izin mikrofon ditolak atau mikrofon tidak tersedia. Rekaman dibatalkan.",
        true
      );
      renderStudioList();
    }
  }

  function renderStudioList() {
    if (!studioDom.list) return;
    studioDom.list.innerHTML = "";
    const fragment = document.createDocumentFragment();
    const letters = getAllLetters();

    letters.forEach((baseLetter, letterIdx) => {
      const formatted = getFormattedLetter(baseLetter, studioState.mode);
      const key = `${studioState.mode}/${baseLetter.id}`;
      const hasCustom = Boolean(getCustomAudioUrl(key));
      const isRecording = studioState.recordingKey === key;

      const row = document.createElement("div");
      row.className = "studio-row";
      row.dataset.studioIdx = String(letterIdx);
      if (hasCustom) row.classList.add("has-custom");
      if (isRecording) row.classList.add("is-rapid-target");

      const info = document.createElement("div");
      info.className = "studio-letter-info";

      const arabic = document.createElement("span");
      arabic.className = "studio-arabic";
      arabic.lang = "ar";
      arabic.dir = "rtl";
      arabic.textContent = formatted.arabic;

      const labelWrap = document.createElement("div");
      labelWrap.className = "studio-label-wrap";

      const label = document.createElement("span");
      label.className = "studio-label";
      label.textContent = formatted.sound;
      labelWrap.appendChild(label);

      if (hasCustom) {
        const badge = document.createElement("span");
        badge.className = "studio-badge";
        badge.textContent = "Kustom";
        labelWrap.appendChild(badge);
      }

      info.append(arabic, labelWrap);

      const actions = document.createElement("div");
      actions.className = "studio-row-actions";

      const playBtn = document.createElement("button");
      playBtn.type = "button";
      playBtn.className = "studio-btn studio-btn-play";
      playBtn.textContent = "▶ Cek";
      playBtn.addEventListener("click", () => {
        audio.unlockAudio();
        audio.speakArabic(formatted);
      });

      const recBtn = document.createElement("button");
      recBtn.type = "button";
      recBtn.className = "studio-btn studio-btn-rec";
      if (isRecording) recBtn.classList.add("is-recording");
      recBtn.textContent = isRecording ? "⏹️ Stop" : "🎙️ Ganti Suara";
      recBtn.addEventListener("click", () => toggleStudioRecording(formatted, key, letterIdx));

      const dlBtn = document.createElement("button");
      dlBtn.type = "button";
      dlBtn.className = "studio-btn";
      dlBtn.textContent = "💾 Unduh";
      dlBtn.disabled = !hasCustom;
      dlBtn.addEventListener("click", async () => {
        const blob = await getCustomAudioBlob(key);
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        const ext = getAudioExtensionFromMime(blob.type);
        link.download = `${baseLetter.id}.${ext}`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      });

      const uploadBtn = document.createElement("button");
      uploadBtn.type = "button";
      uploadBtn.className = "studio-btn";
      uploadBtn.textContent = "📁 Unggah";
      uploadBtn.title = "Unggah file audio (MP3/M4A/WAV/OGG)";
      uploadBtn.addEventListener("click", () => {
        if (window.IqroPlus && typeof window.IqroPlus.triggerSingleUpload === "function") {
          window.IqroPlus.triggerSingleUpload(key, formatted.sound);
        }
      });

      const resetBtn = document.createElement("button");
      resetBtn.type = "button";
      resetBtn.className = "studio-btn";
      resetBtn.textContent = "↺ Reset";
      resetBtn.disabled = !hasCustom;
      resetBtn.addEventListener("click", async () => {
        await deleteCustomAudio(key);
        setStudioStatus(`Suara ${formatted.sound} (${studioState.mode}) dikembalikan ke bawaan.`);
        audio.playTing();
        renderStudioList();
      });

      actions.append(playBtn, recBtn, uploadBtn, dlBtn, resetBtn);
      row.append(info, actions);
      fragment.appendChild(row);
    });

    studioDom.list.appendChild(fragment);
  }

  function openStudioModal() {
    if (!studioDom.modal) return;
    audio.stopAllSpeech();
    studioState.mode = state.harakat;
    studioDom.modeBtns.forEach((btn) => {
      const active = btn.dataset.studioMode === studioState.mode;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
    setStudioStatus(
      "Ketuk ▶ Cek untuk mendengar atau 🎙️ Ganti Suara untuk menimpa audio huruf."
    );
    updateStudioExportButton();
    renderStudioList();
    studioDom.modal.hidden = false;
  }

  function closeStudioModal() {
    if (!studioDom.modal) return;
    stopActiveRecording(false);
    audio.stopAllSpeech();
    studioDom.modal.hidden = true;
  }

  function returnToParentFromStudio() {
    if (!studioDom.modal) return;
    stopActiveRecording(false);
    audio.stopAllSpeech();
    if (typeof openParentModal === "function") {
      openParentModal();
    }
    studioDom.modal.hidden = true;
  }

  if (studioDom.rapidToggle) {
    studioDom.rapidToggle.addEventListener("click", () => {
      studioState.rapidMode = !studioState.rapidMode;
      studioDom.rapidToggle.classList.toggle("is-active", studioState.rapidMode);
      studioDom.rapidToggle.setAttribute("aria-pressed", String(studioState.rapidMode));
      studioDom.rapidToggle.textContent = studioState.rapidMode
        ? "⚡ Rekam Cepat: Aktif"
        : "⚡ Rekam Cepat: Mati";
      if (!studioState.rapidMode && studioState.rapidAdvanceTimerId !== null) {
        window.clearTimeout(studioState.rapidAdvanceTimerId);
        studioState.rapidAdvanceTimerId = null;
        if (!studioState.recordingKey) {
          releaseMediaStream();
        }
      }
      audio.playTing();
    });
  }

  if (studioDom.exportZipBtn) {
    studioDom.exportZipBtn.addEventListener("click", async () => {
      if (!window.IqroZip || typeof window.IqroZip.createZipBlob !== "function") {
        setStudioStatus("Modul ZIP (js/zip.js) belum dimuat.", true);
        return;
      }
      try {
        const stored = await getAllCustomAudioEntries();
        if (stored.length === 0) {
          setStudioStatus("Belum ada rekaman kustom untuk diekspor.", true);
          return;
        }
        const entries = [];
        for (const item of stored) {
          const buf = await item.blob.arrayBuffer();
          const ext = getAudioExtensionFromMime(item.blob.type);
          entries.push({
            name: `assets/audio/${item.key}.${ext}`,
            data: new Uint8Array(buf),
          });
        }
        const zipBlob = window.IqroZip.createZipBlob(entries);
        const url = URL.createObjectURL(zipBlob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "iqro-play-custom-audio.zip";
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1500);
        setStudioStatus(`Berhasil mengekspor ${entries.length} rekaman ke iqro-play-custom-audio.zip!`);
        audio.playChime();
      } catch (_err) {
        setStudioStatus("Gagal membuat file ZIP.", true);
      }
    });
  }

  if (studioDom.openBtn) {
    studioDom.openBtn.addEventListener("click", () => {
      openStudioModal();
      if (typeof p10Dom !== "undefined" && p10Dom.parentModal) {
        p10Dom.parentModal.hidden = true;
      }
    });
  }
  if (studioDom.backBtn) {
    studioDom.backBtn.addEventListener("click", returnToParentFromStudio);
  }
  if (studioDom.closeBtn) {
    studioDom.closeBtn.addEventListener("click", closeStudioModal);
  }
  if (studioDom.backdrop) {
    studioDom.backdrop.addEventListener("click", closeStudioModal);
  }
  studioDom.modeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      stopActiveRecording(false);
      studioState.mode = btn.dataset.studioMode || "fathah";
      studioDom.modeBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      renderStudioList();
    });
  });

  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && studioDom.modal && !studioDom.modal.hidden) {
      closeStudioModal();
    }
  });

  /* ------------------------------------------------------------------------
     Phase 8: Mode 6 — Bentuk Sambung (Iqro' Jilid 2 Positional ZWJ Forms)
     ------------------------------------------------------------------------ */
  const NON_CONNECTING_IDS = new Set(["alif", "da", "dza", "ro", "za", "wa"]);
  const ZWJ = "\u200D";

  function getPositionalForms(letter) {
    const base = letter.arabic.replace(/[\u064E\u0650\u064F\u064B\u064D\u064C\u0652]/g, "");
    const isNonConnecting = NON_CONNECTING_IDS.has(letter.id);
    return {
      base,
      isolated: base,
      initial: isNonConnecting ? base : `${base}${ZWJ}`,
      medial: isNonConnecting ? `${ZWJ}${base}` : `${ZWJ}${base}${ZWJ}`,
      final: `${ZWJ}${base}`,
      isNonConnecting,
    };
  }

  const shapesLetters = getAllLetters();
  const shapesState = {
    letterIndex: 0,
    drillTargetId: null,
    drillPos: "medial",
    drillChoiceIds: [],
    drillSolved: false,
  };

  const shapesDom = {
    prevBtn: document.getElementById("shapes-prev-btn"),
    nextBtn: document.getElementById("shapes-next-btn"),
    label: document.getElementById("shapes-letter-label"),
    listenBtn: document.getElementById("shapes-listen-btn"),
    nonConnBadge: document.getElementById("shapes-nonconn-badge"),
    isolated: document.getElementById("shape-isolated"),
    initial: document.getElementById("shape-initial"),
    initialNote: document.getElementById("shape-initial-note"),
    medial: document.getElementById("shape-medial"),
    medialNote: document.getElementById("shape-medial-note"),
    final: document.getElementById("shape-final"),
    cards: Array.from(document.querySelectorAll(".shape-card")),
    confetti: document.getElementById("shapes-confetti"),
    drillPos: document.getElementById("shapes-drill-pos"),
    drillPrompt: document.getElementById("shapes-drill-prompt"),
    drillFeedback: document.getElementById("shapes-drill-feedback"),
    drillChoices: document.getElementById("shapes-drill-choices"),
    drillNext: document.getElementById("shapes-drill-next"),
  };

  function renderShapesView() {
    const baseLetter = shapesLetters[shapesState.letterIndex] || shapesLetters[0];
    const forms = getPositionalForms(baseLetter);
    const name = LETTER_NAMES[baseLetter.id] || baseLetter.sound;

    if (shapesDom.label) {
      shapesDom.label.textContent = `${forms.base} • ${name}`;
    }
    if (shapesDom.isolated) shapesDom.isolated.textContent = forms.isolated;
    if (shapesDom.initial) shapesDom.initial.textContent = forms.initial;
    if (shapesDom.medial) shapesDom.medial.textContent = forms.medial;
    if (shapesDom.final) shapesDom.final.textContent = forms.final;
    if (shapesDom.nonConnBadge) {
      shapesDom.nonConnBadge.hidden = !forms.isNonConnecting;
    }
    if (shapesDom.initialNote) {
      shapesDom.initialNote.textContent = forms.isNonConnecting
        ? "Tetap terpisah"
        : "Sambung ke kiri";
    }
    if (shapesDom.medialNote) {
      shapesDom.medialNote.textContent = forms.isNonConnecting
        ? "Sambung kanan saja"
        : "Sambung kanan & kiri";
    }
  }

  function spawnShapesConfetti() {
    if (!shapesDom.confetti) return;
    shapesDom.confetti.innerHTML = "";
    const symbols = ["⭐", "✨", "🌟", "💛", "🎉", "⭐", "💚", "⭐"];
    symbols.forEach((symbol, index) => {
      const piece = document.createElement("span");
      const angle = (index / symbols.length) * Math.PI * 2;
      const dist = 88 + (index % 3) * 32;
      piece.className = "confetti-piece";
      piece.textContent = symbol;
      piece.style.setProperty("--tx", `${Math.round(Math.cos(angle) * dist)}px`);
      piece.style.setProperty("--ty", `${Math.round(Math.sin(angle) * dist - 14)}px`);
      piece.style.setProperty("--rot", `${(index % 2 === 0 ? 1 : -1) * (110 + index * 18)}deg`);
      shapesDom.confetti.appendChild(piece);
    });
    window.setTimeout(() => {
      if (shapesDom.confetti) shapesDom.confetti.innerHTML = "";
    }, 900);
  }

  function setupShapesDrill() {
    if (!shapesDom.drillChoices || !shapesDom.drillPrompt) return;
    const posLabels = { initial: "Awal", medial: "Tengah", final: "Akhir" };
    const target = shapesLetters[Math.floor(Math.random() * shapesLetters.length)];
    const forms = getPositionalForms(target);
    const allowedPos = forms.isNonConnecting
      ? ["medial", "final"]
      : ["initial", "medial", "final"];
    const pos = allowedPos[Math.floor(Math.random() * allowedPos.length)];

    const distractors = shuffleArray(
      shapesLetters.filter((l) => l.id !== target.id)
    ).slice(0, 2);
    const choices = shuffleArray([target, ...distractors]);

    shapesState.drillTargetId = target.id;
    shapesState.drillPos = pos;
    shapesState.drillChoiceIds = choices.map((c) => c.id);
    shapesState.drillSolved = false;

    if (shapesDom.drillPos) {
      shapesDom.drillPos.textContent = `Posisi: ${posLabels[pos]}`;
    }
    shapesDom.drillPrompt.textContent = forms[pos];
    if (shapesDom.drillFeedback) {
      shapesDom.drillFeedback.textContent = "Pilih huruf tunggal yang cocok dengan bentuk di atas!";
    }
    if (shapesDom.confetti) {
      shapesDom.confetti.innerHTML = "";
    }

    const themes = ["theme-honey", "theme-sky", "theme-mint"];
    shapesDom.drillChoices.innerHTML = "";
    const fragment = document.createDocumentFragment();

    choices.forEach((choiceLetter, idx) => {
      const cForms = getPositionalForms(choiceLetter);
      const cName = LETTER_NAMES[choiceLetter.id] || choiceLetter.sound;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `shapes-choice-btn ${themes[idx % themes.length]}`;
      btn.setAttribute("aria-label", `Huruf ${cName}`);

      const ar = document.createElement("span");
      ar.className = "shapes-choice-arabic";
      ar.lang = "ar";
      ar.dir = "rtl";
      ar.textContent = cForms.base;

      const nm = document.createElement("span");
      nm.className = "shapes-choice-name";
      nm.textContent = cName;

      btn.append(ar, nm);
      btn.addEventListener("click", () => {
        if (choiceLetter.id === shapesState.drillTargetId) {
          btn.classList.remove("is-wrong");
          btn.classList.add("is-correct");
          spawnShapesConfetti();
          audio.playChime();
          showMascot("happy");
          if (window.IqroPlus && typeof window.IqroPlus.recordMission === "function") {
            window.IqroPlus.recordMission("correct");
          }
          if (shapesDom.drillFeedback) {
            shapesDom.drillFeedback.textContent = `Hebat! Itu adalah bentuk ${posLabels[pos].toLowerCase()} dari huruf ${cName}!`;
          }
          if (!shapesState.drillSolved) {
            shapesState.drillSolved = true;
            state.stars += 1;
            saveProgress();
            updateStarUI(true);
          }
          if (typeof recordLetterStat === "function") {
            recordLetterStat(shapesState.drillTargetId, true);
          }
          window.setTimeout(() => {
            audio.speakArabic(getFormattedLetter(choiceLetter, "nama"));
          }, 320);
        } else {
          audio.playBoing();
          showMascot("encourage");
          if (typeof recordLetterStat === "function") {
            recordLetterStat(shapesState.drillTargetId, false);
          }
          btn.classList.remove("is-wrong");
          void btn.offsetWidth;
          btn.classList.add("is-wrong");
          if (shapesDom.drillFeedback) {
            shapesDom.drillFeedback.textContent = "Belum tepat, yuk perhatikan bentuk sambungnya lagi!";
          }
        }
      });
      fragment.appendChild(btn);
    });

    shapesDom.drillChoices.appendChild(fragment);
  }

  if (shapesDom.prevBtn) {
    shapesDom.prevBtn.addEventListener("click", () => {
      shapesState.letterIndex =
        (shapesState.letterIndex - 1 + shapesLetters.length) % shapesLetters.length;
      audio.playTing();
      renderShapesView();
    });
  }

  if (shapesDom.nextBtn) {
    shapesDom.nextBtn.addEventListener("click", () => {
      shapesState.letterIndex = (shapesState.letterIndex + 1) % shapesLetters.length;
      audio.playTing();
      renderShapesView();
    });
  }

  if (shapesDom.listenBtn) {
    shapesDom.listenBtn.addEventListener("click", () => {
      const baseLetter = shapesLetters[shapesState.letterIndex] || shapesLetters[0];
      audio.unlockAudio();
      audio.speakArabic(getFormattedLetter(baseLetter, "nama"));
    });
  }

  shapesDom.cards.forEach((cardEl) => {
    cardEl.addEventListener("click", () => {
      const baseLetter = shapesLetters[shapesState.letterIndex] || shapesLetters[0];
      triggerBounce(cardEl);
      audio.playPop();
      audio.unlockAudio();
      audio.speakArabic(getFormattedLetter(baseLetter, "nama"));
    });
  });

  if (shapesDom.drillNext) {
    shapesDom.drillNext.addEventListener("click", () => {
      audio.playTing();
      setupShapesDrill();
    });
  }

  /* ------------------------------------------------------------------------
     Phase 9: Mode 7 — Main (Balon Huruf & Kartu Memori Bunyi)
     ------------------------------------------------------------------------ */
  const playDom = {
    tabBalloon: document.getElementById("play-tab-balloon"),
    tabMemory: document.getElementById("play-tab-memory"),
    panelBalloon: document.getElementById("play-game-balloon"),
    panelMemory: document.getElementById("play-game-memory"),

    balloonFeedback: document.getElementById("balloon-feedback"),
    balloonPoolToggle: document.getElementById("balloon-pool-toggle"),
    balloonListenBtn: document.getElementById("balloon-listen-btn"),
    balloonLayer: document.getElementById("balloon-layer"),
    balloonConfetti: document.getElementById("balloon-confetti"),
    balloonNextBtn: document.getElementById("balloon-next-btn"),

    memoryStatus: document.getElementById("memory-status"),
    memoryDiffBtns: Array.from(document.querySelectorAll(".memory-diff-btn")),
    memoryResetBtn: document.getElementById("memory-reset-btn"),
    memoryGrid: document.getElementById("memory-grid"),
    memoryConfetti: document.getElementById("memory-confetti"),
  };

  const playState = {
    activeGame: "balloon",
    balloonAllPool: true,
    balloonTargetId: null,
    balloonLocked: false,
    balloonTimerId: null,
    balloonAudioTimerId: null,

    memoryMode: "same",
    memoryCards: [],
    memoryFlipped: [],
    memoryMatchedCount: 0,
    memoryLocked: false,
    memoryTimerId: null,
    memoryCelebrated: false,
  };

  function clearPlayTimers() {
    if (playState.balloonTimerId !== null) {
      window.clearTimeout(playState.balloonTimerId);
      playState.balloonTimerId = null;
    }
    if (playState.balloonAudioTimerId !== null) {
      window.clearTimeout(playState.balloonAudioTimerId);
      playState.balloonAudioTimerId = null;
    }
    if (playState.memoryTimerId !== null) {
      window.clearTimeout(playState.memoryTimerId);
      playState.memoryTimerId = null;
    }
  }

  function spawnPlayConfetti(containerEl) {
    if (!containerEl) return;
    containerEl.innerHTML = "";
    const symbols = ["⭐", "✨", "🌟", "💛", "🎉", "⭐", "💚", "🎈"];
    symbols.forEach((symbol, index) => {
      const piece = document.createElement("span");
      const angle = (index / symbols.length) * Math.PI * 2;
      const dist = 95 + (index % 3) * 36;
      piece.className = "confetti-piece";
      piece.textContent = symbol;
      piece.style.setProperty("--tx", `${Math.round(Math.cos(angle) * dist)}px`);
      piece.style.setProperty("--ty", `${Math.round(Math.sin(angle) * dist - 18)}px`);
      piece.style.setProperty("--rot", `${(index % 2 === 0 ? 1 : -1) * (110 + index * 18)}deg`);
      containerEl.appendChild(piece);
    });
    window.setTimeout(() => {
      if (containerEl) containerEl.innerHTML = "";
    }, 900);
  }

  function playBalloonTargetAudio() {
    if (!playState.balloonTargetId || audio.isMuted) return;
    const base = findLetterById(playState.balloonTargetId);
    if (!base) return;
    audio.unlockAudio();
    audio.speakArabic(getFormattedLetter(base));
  }

  function setupBalloonRound(autoPlay = false) {
    if (!playDom.balloonLayer) return;
    if (playState.balloonTimerId !== null) {
      window.clearTimeout(playState.balloonTimerId);
      playState.balloonTimerId = null;
    }
    if (playState.balloonAudioTimerId !== null) {
      window.clearTimeout(playState.balloonAudioTimerId);
      playState.balloonAudioTimerId = null;
    }

    const sourcePool = playState.balloonAllPool
      ? getAllLetters()
      : getActiveFamily().letters;
    const targetCount = Math.min(5, Math.max(sourcePool.length, 4));
    let roundPool = shuffleArray(sourcePool).slice(0, targetCount);

    // If active family has fewer than 4 letters, top up with gentle extras
    if (roundPool.length < 4) {
      const used = new Set(roundPool.map((l) => l.id));
      const extras = shuffleArray(getAllLetters().filter((l) => !used.has(l.id)));
      roundPool = [...roundPool, ...extras.slice(0, 4 - roundPool.length)];
    }

    const target = roundPool[Math.floor(Math.random() * roundPool.length)];
    playState.balloonTargetId = target.id;
    playState.balloonLocked = false;

    if (playDom.balloonFeedback) {
      playDom.balloonFeedback.textContent = "Dengarkan bunyinya, lalu pecahkan gelembung yang tepat!";
    }

    const colors = ["b-honey", "b-sky", "b-mint", "b-peach", "b-lav"];
    const step = 100 / roundPool.length;
    playDom.balloonLayer.innerHTML = "";
    const fragment = document.createDocumentFragment();

    roundPool.forEach((baseLetter, idx) => {
      const formatted = getFormattedLetter(baseLetter);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `balloon-btn bubble-orb ${colors[idx % colors.length]}`;
      btn.style.left = `calc(${(idx * step + step * 0.5).toFixed(1)}% - clamp(36px, 9.5vw, 54px))`;
      btn.style.setProperty("--float-dur", `${(6.8 + (idx % 3) * 1.2).toFixed(1)}s`);
      btn.style.setProperty("--float-delay", `${(-idx * 1.4).toFixed(1)}s`);
      btn.setAttribute("aria-label", `Gelembung huruf ${formatted.sound}`);

      const ar = document.createElement("span");
      ar.className = "balloon-arabic";
      ar.lang = "ar";
      ar.dir = "rtl";
      ar.textContent = formatted.arabic;

      btn.appendChild(ar);
      btn.addEventListener("click", () => {
        if (playState.balloonLocked) return;
        audio.unlockAudio();

        if (baseLetter.id === playState.balloonTargetId) {
          playState.balloonLocked = true;
          btn.classList.add("is-popped");
          audio.playPop();
          audio.playChime();
          spawnPlayConfetti(playDom.balloonConfetti);
          showMascot("happy");
          if (window.IqroPlus && typeof window.IqroPlus.recordMission === "function") {
            window.IqroPlus.recordMission("correct");
          }
          state.stars += 1;
          saveProgress();
          updateStarUI(true);
          if (typeof recordLetterStat === "function") {
            recordLetterStat(baseLetter.id, true);
          }
          if (playDom.balloonFeedback) {
            playDom.balloonFeedback.textContent = `Yay! Gelembung ${formatted.arabic} (${formatted.sound}) pecah! +1 bintang!`;
          }
          playState.balloonTimerId = window.setTimeout(() => {
            playState.balloonTimerId = null;
            if (state.activeMode === "play" && playState.activeGame === "balloon") {
              setupBalloonRound(true);
            }
          }, 950);
          return;
        }

        // Gentle wobble without any scary sound
        btn.classList.remove("is-wobble");
        void btn.offsetWidth;
        btn.classList.add("is-wobble");
        showMascot("encourage", "Coba lagi yuk!");
        if (typeof recordLetterStat === "function") {
          recordLetterStat(playState.balloonTargetId, false);
        }
        if (playDom.balloonFeedback) {
          playDom.balloonFeedback.textContent = `Itu huruf ${formatted.arabic} (${formatted.sound}). Yuk coba gelembung lain!`;
        }
        if (!audio.isMuted) {
          playState.balloonAudioTimerId = window.setTimeout(() => {
            playState.balloonAudioTimerId = null;
            audio.speakArabic(formatted);
          }, 180);
        }
      });

      fragment.appendChild(btn);
    });

    playDom.balloonLayer.appendChild(fragment);

    if (autoPlay && state.activeMode === "play" && playState.activeGame === "balloon" && !audio.isMuted) {
      playState.balloonAudioTimerId = window.setTimeout(() => {
        playState.balloonAudioTimerId = null;
        if (state.activeMode === "play" && playState.activeGame === "balloon" && !audio.isMuted) {
          playBalloonTargetAudio();
        }
      }, 260);
    }
  }

  function setupMemoryGame() {
    if (!playDom.memoryGrid) return;
    if (playState.memoryTimerId !== null) {
      window.clearTimeout(playState.memoryTimerId);
      playState.memoryTimerId = null;
    }

    const picked = shuffleArray(getAllLetters()).slice(0, 6);
    const deck = [];

    picked.forEach((baseLetter) => {
      if (playState.memoryMode === "sambung") {
        const pf = getPositionalForms(baseLetter);
        const name = LETTER_NAMES[baseLetter.id] || baseLetter.sound;
        deck.push({
          letterId: baseLetter.id,
          display: pf.base,
          sub: name,
          matched: false,
          flipped: false,
        });
        deck.push({
          letterId: baseLetter.id,
          display: pf.medial,
          sub: pf.isNonConnecting ? "Sambung kanan" : "Tengah",
          matched: false,
          flipped: false,
        });
      } else {
        const formatted = getFormattedLetter(baseLetter);
        deck.push({
          letterId: baseLetter.id,
          display: formatted.arabic,
          sub: formatted.sound,
          matched: false,
          flipped: false,
        });
        deck.push({
          letterId: baseLetter.id,
          display: formatted.arabic,
          sub: formatted.sound,
          matched: false,
          flipped: false,
        });
      }
    });

    playState.memoryCards = shuffleArray(deck);
    playState.memoryFlipped = [];
    playState.memoryMatchedCount = 0;
    playState.memoryLocked = false;
    playState.memoryCelebrated = false;

    if (playDom.memoryStatus) {
      playDom.memoryStatus.textContent = "Pasangan ditemukan: 0/6";
    }
    if (playDom.memoryConfetti) {
      playDom.memoryConfetti.innerHTML = "";
    }

    playDom.memoryGrid.innerHTML = "";
    const fragment = document.createDocumentFragment();

    playState.memoryCards.forEach((cardData, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "memory-card";
      btn.dataset.memIdx = String(idx);
      btn.setAttribute("aria-label", `Kartu ${idx + 1}, tertutup`);

      const front = document.createElement("span");
      front.className = "memory-face memory-front";
      front.setAttribute("aria-hidden", "true");
      front.textContent = "🌟";

      const back = document.createElement("span");
      back.className = "memory-face memory-back";

      const ar = document.createElement("span");
      ar.className = "memory-arabic";
      ar.lang = "ar";
      ar.dir = "rtl";
      ar.textContent = cardData.display;

      const sub = document.createElement("span");
      sub.className = "memory-sub";
      sub.textContent = cardData.sub;

      back.append(ar, sub);
      btn.append(front, back);
      btn.addEventListener("click", () => handleMemoryFlip(idx, btn));
      fragment.appendChild(btn);
    });

    playDom.memoryGrid.appendChild(fragment);
  }

  function handleMemoryFlip(idx, btnEl) {
    const card = playState.memoryCards[idx];
    if (!card || card.matched || card.flipped || playState.memoryLocked) return;

    card.flipped = true;
    btnEl.classList.add("is-flipped");
    btnEl.setAttribute("aria-label", `Kartu huruf ${card.sub}`);
    playState.memoryFlipped.push({ idx, btnEl, card });

    const base = findLetterById(card.letterId);
    if (base) {
      audio.unlockAudio();
      const mode = playState.memoryMode === "sambung" ? "nama" : state.harakat;
      audio.speakArabic(getFormattedLetter(base, mode));
    }

    if (playState.memoryFlipped.length < 2) return;

    const [first, second] = playState.memoryFlipped;
    if (first.card.letterId === second.card.letterId) {
      first.card.matched = true;
      second.card.matched = true;
      first.btnEl.classList.add("is-matched");
      second.btnEl.classList.add("is-matched");
      playState.memoryFlipped = [];
      playState.memoryMatchedCount += 1;

      if (playState.memoryMatchedCount === 6 && !playState.memoryCelebrated) {
        playState.memoryCelebrated = true;
        state.stars += 2;
        saveProgress();
        updateStarUI(true);
        spawnPlayConfetti(playDom.memoryConfetti);
        audio.playChime();
        showMascot("happy", "MasyaAllah! Semua cocok!");
        if (playDom.memoryStatus) {
          playDom.memoryStatus.textContent = "🎉 Semua 6 pasangan cocok! Hebat! +2 bintang!";
        }
      } else {
        audio.playChime();
        showMascot("happy");
        if (window.IqroPlus && typeof window.IqroPlus.recordMission === "function") {
          window.IqroPlus.recordMission("correct");
        }
        if (playDom.memoryStatus) {
          playDom.memoryStatus.textContent = `Pasangan ditemukan: ${playState.memoryMatchedCount}/6`;
        }
      }
      return;
    }

    playState.memoryLocked = true;
    audio.playBoing();
    showMascot("encourage");
    playState.memoryTimerId = window.setTimeout(() => {
      playState.memoryTimerId = null;
      first.card.flipped = false;
      second.card.flipped = false;
      first.btnEl.classList.remove("is-flipped");
      second.btnEl.classList.remove("is-flipped");
      first.btnEl.setAttribute("aria-label", `Kartu ${first.idx + 1}, tertutup`);
      second.btnEl.setAttribute("aria-label", `Kartu ${second.idx + 1}, tertutup`);
      playState.memoryFlipped = [];
      playState.memoryLocked = false;
    }, 780);
  }

  function switchPlayGame(game) {
    playState.activeGame = game;
    clearPlayTimers();
    audio.stopAllSpeech();
    audio.playTing();

    const isBalloon = game === "balloon";
    if (playDom.tabBalloon) {
      playDom.tabBalloon.classList.toggle("is-active", isBalloon);
      playDom.tabBalloon.setAttribute("aria-selected", String(isBalloon));
    }
    if (playDom.tabMemory) {
      playDom.tabMemory.classList.toggle("is-active", !isBalloon);
      playDom.tabMemory.setAttribute("aria-selected", String(!isBalloon));
    }
    if (playDom.panelBalloon) playDom.panelBalloon.hidden = !isBalloon;
    if (playDom.panelMemory) playDom.panelMemory.hidden = isBalloon;

    if (state.activeMode === "play") {
      syncNavigationUI("play");
    }

    if (isBalloon) {
      setupBalloonRound(true);
    }
  }

  function onEnterPlayMode() {
    if (playState.activeGame === "balloon") {
      if (!playState.balloonTargetId) {
        setupBalloonRound(true);
      } else {
        playBalloonTargetAudio();
      }
    }
  }

  if (playDom.tabBalloon) {
    playDom.tabBalloon.addEventListener("click", () => switchPlayGame("balloon"));
  }
  if (playDom.tabMemory) {
    playDom.tabMemory.addEventListener("click", () => switchPlayGame("memory"));
  }
  if (playDom.balloonListenBtn) {
    playDom.balloonListenBtn.addEventListener("click", () => playBalloonTargetAudio());
  }
  if (playDom.balloonNextBtn) {
    playDom.balloonNextBtn.addEventListener("click", () => {
      audio.playTing();
      setupBalloonRound(true);
    });
  }
  if (playDom.balloonPoolToggle) {
    playDom.balloonPoolToggle.addEventListener("click", () => {
      playState.balloonAllPool = !playState.balloonAllPool;
      playDom.balloonPoolToggle.classList.toggle("is-family", !playState.balloonAllPool);
      playDom.balloonPoolToggle.setAttribute("aria-pressed", String(playState.balloonAllPool));
      playDom.balloonPoolToggle.textContent = playState.balloonAllPool
        ? "🌐 Semua 28 Huruf"
        : `⛵ Keluarga: ${getActiveFamily().name}`;
      audio.playTing();
      setupBalloonRound(true);
    });
  }
  playDom.memoryDiffBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      playState.memoryMode = btn.dataset.memoryMode || "same";
      playDom.memoryDiffBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      audio.playTing();
      setupMemoryGame();
    });
  });
  if (playDom.memoryResetBtn) {
    playDom.memoryResetBtn.addEventListener("click", () => {
      audio.playTing();
      setupMemoryGame();
    });
  }

  /* ------------------------------------------------------------------------
     Phase 10: Profile, Sticker Album, Themes, Certificate, Parent Heatmap, PWA
     ------------------------------------------------------------------------ */
  const PROFILE_KEY = "iqro_play_profile_v1";
  const STATS_KEY = "iqro_play_stats_v1";
  const AVATARS = ["🧒", "👧", "👦", "🧕", "🦁", "🐱", "🐼", "🚀"];

  const STICKERS_KEY = "iqro_play_stickers_v1";
  const STICKERS = [
    { id: "bintang-emas", stars: 5, name: "Bintang Emas", emoji: "⭐", bg: "#FFF0B8", border: "#E5A823" },
    { id: "bulan-sabit", stars: 10, name: "Bulan Sabit", emoji: "🌙", bg: "#E7ECFF", border: "#768CE0" },
    { id: "lentera", stars: 15, name: "Lentera", emoji: "🏮", bg: "#FFE6D6", border: "#E4814E" },
    { id: "masjid", stars: 20, name: "Masjid", emoji: "🕌", bg: "#DDF7EA", border: "#3EB47C" },
    { id: "unta", stars: 25, name: "Unta", emoji: "🐪", bg: "#FBE8CF", border: "#C9934B" },
    { id: "kurma", stars: 30, name: "Kurma", emoji: "🌴", bg: "#E0F4DF", border: "#4E9F57" },
    { id: "pelangi", stars: 40, name: "Pelangi", emoji: "🌈", bg: "#FCE8F6", border: "#D77AB8" },
    { id: "perahu", stars: 50, name: "Perahu", emoji: "⛵", bg: "#DCF1FF", border: "#49A4DF" },
    { id: "kitab", stars: 60, name: "Kitab", emoji: "📖", bg: "#EBF4DF", border: "#6DA652" },
    { id: "bunga", stars: 70, name: "Bunga", emoji: "🌸", bg: "#FFE6EE", border: "#E07B9D" },
    { id: "mahkota", stars: 80, name: "Mahkota", emoji: "👑", bg: "#FFF2C2", border: "#DCA01E" },
    { id: "piala", stars: 90, name: "Piala", emoji: "🏆", bg: "#FFEBC2", border: "#D98A1B" },
  ];

  let unlockedStickerIds = new Set();

  function loadUnlockedStickers() {
    try {
      const raw = window.localStorage.getItem(STICKERS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          unlockedStickerIds = new Set(parsed.filter((id) => typeof id === "string"));
        }
      }
    } catch (_err) {
      unlockedStickerIds = new Set();
    }
    syncUnlockedStickers(false);
  }

  function saveUnlockedStickers() {
    try {
      window.localStorage.setItem(
        STICKERS_KEY,
        JSON.stringify(Array.from(unlockedStickerIds))
      );
    } catch (_err) {
      // Ignore storage errors
    }
  }

  function syncUnlockedStickers(notify = false) {
    let newlyUnlocked = null;
    STICKERS.forEach((st) => {
      if (state.stars >= st.stars && !unlockedStickerIds.has(st.id)) {
        unlockedStickerIds.add(st.id);
        newlyUnlocked = st;
      }
    });
    if (newlyUnlocked) {
      saveUnlockedStickers();
      if (notify && typeof showMascot === "function") {
        showMascot("happy", `Stiker baru: ${newlyUnlocked.name}!`);
      }
      if (notify && window.IqroPlus && typeof window.IqroPlus.queueTreasureChest === "function") {
        window.IqroPlus.queueTreasureChest(newlyUnlocked);
      }
    }
  }

  const THEMES = [
    { id: "storybook", label: "Buku Cerita", emoji: "📖", minStars: 0 },
    { id: "mint", label: "Taman Mint", emoji: "🌿", minStars: 5 },
    { id: "lavender", label: "Bintang Senja", emoji: "🌅", minStars: 12 },
    { id: "night", label: "Ngaji Malam", emoji: "🌙", minStars: 0 },
  ];

  const profileState = { avatar: "🧒", name: "Bintang", theme: "storybook" };
  let letterStats = {};

  function loadProfile() {
    try {
      const raw = window.localStorage.getItem(PROFILE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          if (AVATARS.includes(parsed.avatar)) profileState.avatar = parsed.avatar;
          if (typeof parsed.name === "string" && parsed.name.trim()) {
            profileState.name = parsed.name.trim().slice(0, 24);
          }
          if (THEMES.some((t) => t.id === parsed.theme)) profileState.theme = parsed.theme;
        }
      }
    } catch (_err) {
      // Ignore storage errors
    }
    applyTheme(profileState.theme);
  }

  function saveProfile() {
    try {
      window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profileState));
    } catch (_err) {
      // Ignore storage errors
    }
  }

  function applyTheme(themeId) {
    const valid = THEMES.some((t) => t.id === themeId) ? themeId : "storybook";
    profileState.theme = valid;
    if (valid === "storybook") {
      document.documentElement.removeAttribute("data-theme");
    } else {
      document.documentElement.dataset.theme = valid;
    }
  }

  function loadLetterStats() {
    try {
      const raw = window.localStorage.getItem(STATS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          letterStats = parsed;
        }
      }
    } catch (_err) {
      letterStats = {};
    }
  }

  function saveLetterStats() {
    try {
      window.localStorage.setItem(STATS_KEY, JSON.stringify(letterStats));
    } catch (_err) {
      // Ignore storage errors
    }
  }

  function recordLetterStat(letterId, isCorrect) {
    if (!letterId || !findLetterById(letterId)) return;
    const prev = letterStats[letterId] || { attempts: 0, correct: 0, lastPracticed: 0 };
    letterStats[letterId] = {
      attempts: prev.attempts + 1,
      correct: prev.correct + (isCorrect ? 1 : 0),
      lastPracticed: Date.now(),
    };
    saveLetterStats();
  }

  const p10Dom = {
    profileOpenBtn: document.getElementById("profile-open-btn"),
    profileAvatarDisplay: document.getElementById("profile-avatar-display"),
    profileNameDisplay: document.getElementById("profile-name-display"),
    profileModal: document.getElementById("profile-modal"),
    profileCloseBtn: document.getElementById("profile-close-btn"),
    profileBackdrop: document.querySelector("[data-profile-close]"),
    profileAvatarGrid: document.getElementById("profile-avatar-grid"),
    profileNameInput: document.getElementById("profile-name-input"),
    profileSaveBtn: document.getElementById("profile-save-btn"),

    rewardsOpenBtn: document.getElementById("rewards-open-btn") || dom.starCounter,
    rewardsModal: document.getElementById("rewards-modal"),
    rewardsCloseBtn: document.getElementById("rewards-close-btn"),
    rewardsBackdrop: document.querySelector("[data-rewards-close]"),
    rewardsSummary: document.getElementById("rewards-summary"),
    stickerGrid: document.getElementById("sticker-grid"),
    themeGrid: document.getElementById("theme-grid"),
    certCanvas: document.getElementById("certificate-canvas"),
    certDownloadBtn: document.getElementById("cert-download-btn"),

    parentGateModal: document.getElementById("parent-gate-modal"),
    parentGateCloseBtn: document.getElementById("parent-gate-close-btn"),
    parentGateBackdrop: document.querySelector("[data-gate-close]"),
    parentGateQuestion: document.getElementById("parent-gate-question"),
    parentGateOptions: document.getElementById("parent-gate-options"),
    parentGateFeedback: document.getElementById("parent-gate-feedback"),
    parentGateHoldBtn: document.getElementById("parent-gate-hold-btn"),
    parentGateHoldFill: document.getElementById("parent-gate-hold-fill"),

    parentOpenBtn: document.getElementById("parent-open-btn"),
    parentModal: document.getElementById("parent-modal"),
    parentCloseBtn: document.getElementById("parent-close-btn"),
    parentRelockBtn: document.getElementById("parent-relock-btn"),
    parentGateStatus: document.getElementById("parent-gate-status"),
    parentBackdrop: document.querySelector("[data-parent-close]"),
    parentSummary: document.getElementById("parent-summary"),
    parentHeatmap: document.getElementById("parent-heatmap"),
    parentPracticeWeakBtn: document.getElementById("parent-practice-weak-btn"),
  };

  function renderProfilePill() {
    if (p10Dom.profileAvatarDisplay) p10Dom.profileAvatarDisplay.textContent = profileState.avatar;
    if (p10Dom.profileNameDisplay) p10Dom.profileNameDisplay.textContent = profileState.name;
  }

  function openProfileModal() {
    if (!p10Dom.profileModal || !p10Dom.profileAvatarGrid) return;
    let draftAvatar = profileState.avatar;
    if (p10Dom.profileNameInput) p10Dom.profileNameInput.value = profileState.name;
    p10Dom.profileAvatarGrid.innerHTML = "";
    AVATARS.forEach((emoji) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "avatar-choice-btn";
      if (emoji === draftAvatar) btn.classList.add("is-active");
      btn.textContent = emoji;
      btn.addEventListener("click", () => {
        draftAvatar = emoji;
        p10Dom.profileAvatarGrid.querySelectorAll(".avatar-choice-btn").forEach((b) => {
          b.classList.toggle("is-active", b === btn);
        });
        audio.playPop();
      });
      p10Dom.profileAvatarGrid.appendChild(btn);
    });
    p10Dom.profileModal.dataset.draftAvatar = draftAvatar;
    if (p10Dom.profileSaveBtn) {
      p10Dom.profileSaveBtn.onclick = () => {
        const activeBtn = p10Dom.profileAvatarGrid.querySelector(".avatar-choice-btn.is-active");
        profileState.avatar = activeBtn ? activeBtn.textContent : draftAvatar;
        const cleanName = (p10Dom.profileNameInput?.value || "").trim().slice(0, 24);
        profileState.name = cleanName || "Bintang";
        saveProfile();
        renderProfilePill();
        audio.playChime();
        p10Dom.profileModal.hidden = true;
      };
    }
    p10Dom.profileModal.hidden = false;
  }

  function renderCertificateCanvas() {
    const canvas = p10Dom.certCanvas;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Background cream card
    ctx.fillStyle = "#FFF9F0";
    ctx.fillRect(0, 0, w, h);

    // Double ornamental border
    ctx.strokeStyle = "#F0B849";
    ctx.lineWidth = 18;
    ctx.strokeRect(24, 24, w - 48, h - 48);
    ctx.strokeStyle = "#5BC996";
    ctx.lineWidth = 5;
    ctx.strokeRect(48, 48, w - 96, h - 96);

    // Header badge
    ctx.textAlign = "center";
    ctx.fillStyle = "#D99B26";
    ctx.font = '700 30px "Fredoka", system-ui, sans-serif';
    ctx.fillText("⭐  SERTIFIKAT BELAJAR IQRO' PLAY  ⭐", w / 2, 130);

    ctx.fillStyle = "#76614D";
    ctx.font = '600 24px "Fredoka", system-ui, sans-serif';
    ctx.fillText("Diberikan dengan bangga kepada:", w / 2, 195);

    // Avatar + Name
    ctx.font = '700 72px system-ui, sans-serif';
    ctx.fillText(profileState.avatar, w / 2, 285);

    ctx.fillStyle = "#3E2E20";
    ctx.font = '700 58px "Fredoka", system-ui, sans-serif';
    ctx.fillText(profileState.name, w / 2, 365);

    // Underline
    ctx.strokeStyle = "#F0B849";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(260, 388);
    ctx.lineTo(w - 260, 388);
    ctx.stroke();

    // Stats boxes
    ctx.fillStyle = "#FFEFC2";
    ctx.fillRect(190, 425, 280, 110);
    ctx.fillStyle = "#DDF7EA";
    ctx.fillRect(530, 425, 280, 110);

    ctx.fillStyle = "#6B4700";
    ctx.font = '700 42px "Fredoka", system-ui, sans-serif';
    ctx.fillText(`⭐ ${state.stars}`, 330, 480);
    ctx.font = '600 20px "Fredoka", system-ui, sans-serif';
    ctx.fillText("Total Bintang", 330, 514);

    ctx.fillStyle = "#164F36";
    ctx.font = '700 42px "Fredoka", system-ui, sans-serif';
    ctx.fillText(`${state.exploredIds.size}/${TOTAL_LETTERS}`, 670, 480);
    ctx.font = '600 20px "Fredoka", system-ui, sans-serif';
    ctx.fillText("Huruf Dipelajari", 670, 514);

    // Footer date
    const dateStr = new Date().toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    ctx.fillStyle = "#76614D";
    ctx.font = '600 22px "Fredoka", system-ui, sans-serif';
    ctx.fillText(`Terus semangat belajar Al-Qur'an! • ${dateStr}`, w / 2, 608);
  }

  function openRewardsModal() {
    if (!p10Dom.rewardsModal) return;
    syncUnlockedStickers(false);
    const unlockedCount = STICKERS.filter(
      (s) => unlockedStickerIds.has(s.id) || state.stars >= s.stars
    ).length;
    if (p10Dom.rewardsSummary) {
      p10Dom.rewardsSummary.textContent = `Kamu punya ⭐ ${state.stars} bintang • ${unlockedCount}/${STICKERS.length} stiker harta karun terbuka!`;
    }

    if (p10Dom.stickerGrid) {
      p10Dom.stickerGrid.innerHTML = "";
      STICKERS.forEach((st) => {
        const unlocked = unlockedStickerIds.has(st.id) || state.stars >= st.stars;
        const card = document.createElement("div");
        card.className = `sticker-card sticker-badge ${unlocked ? "is-unlocked" : "is-locked"}`;
        if (unlocked) {
          card.style.background = st.bg;
          card.style.borderColor = st.border;
        }
        card.innerHTML = `
          <span class="sticker-medal" aria-hidden="true">
            <span class="sticker-emoji">${unlocked ? st.emoji : "🔒"}</span>
          </span>
          <span class="sticker-name">${st.name}</span>
          <span class="sticker-label">${unlocked ? "Terbuka!" : `⭐ ${st.stars}`}</span>
        `;
        p10Dom.stickerGrid.appendChild(card);
      });
    }

    if (p10Dom.themeGrid) {
      p10Dom.themeGrid.innerHTML = "";
      THEMES.forEach((t) => {
        const unlocked = state.stars >= t.minStars;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "theme-card-btn";
        if (profileState.theme === t.id) btn.classList.add("is-active");
        btn.disabled = !unlocked;
        btn.innerHTML = `<span>${t.emoji}</span><span>${t.label}</span><small>${unlocked ? (profileState.theme === t.id ? "Aktif" : "Pakai") : `⭐ ${t.minStars}`}</small>`;
        btn.addEventListener("click", () => {
          applyTheme(t.id);
          saveProfile();
          audio.playTing();
          openRewardsModal();
        });
        p10Dom.themeGrid.appendChild(btn);
      });
    }

    renderCertificateCanvas();
    p10Dom.rewardsModal.hidden = false;
  }

  function getWeakLetterIds() {
    const scored = getAllLetters()
      .map((l) => {
        const st = letterStats[l.id];
        if (!st || st.attempts === 0) return { id: l.id, acc: -1, attempts: 0 };
        return { id: l.id, acc: st.correct / st.attempts, attempts: st.attempts };
      })
      .filter((x) => x.attempts > 0 && x.acc < 0.8)
      .sort((a, b) => a.acc - b.acc);
    return scored.map((x) => x.id);
  }

  function openParentModal() {
    if (!p10Dom.parentModal || !p10Dom.parentHeatmap) return;
    const letters = getAllLetters();
    let totalAttempts = 0;
    let totalCorrect = 0;
    let masteredCount = 0;

    p10Dom.parentHeatmap.innerHTML = "";
    letters.forEach((letter) => {
      const st = letterStats[letter.id];
      const cell = document.createElement("div");
      cell.className = "hm-cell";
      let accText = "—";

      if (st && st.attempts > 0) {
        totalAttempts += st.attempts;
        totalCorrect += st.correct;
        const pct = Math.round((st.correct / st.attempts) * 100);
        accText = `${pct}%`;
        if (pct >= 80) {
          cell.classList.add("is-mastered");
          masteredCount += 1;
        } else {
          cell.classList.add("is-practice");
        }
      }

      const ar = document.createElement("span");
      ar.className = "hm-arabic";
      ar.textContent = letter.arabic;
      const nm = document.createElement("span");
      nm.className = "hm-name";
      nm.textContent = LETTER_NAMES[letter.id] || letter.sound;
      const ac = document.createElement("span");
      ac.className = "hm-acc";
      ac.textContent = accText;

      cell.append(ar, nm, ac);
      p10Dom.parentHeatmap.appendChild(cell);
    });

    if (p10Dom.parentSummary) {
      const avg = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;
      p10Dom.parentSummary.innerHTML = `
        <div class="parent-stat-card"><strong>${totalAttempts}</strong><span>Total Latihan</span></div>
        <div class="parent-stat-card"><strong>${avg}%</strong><span>Akurasi</span></div>
        <div class="parent-stat-card"><strong>${masteredCount}/28</strong><span>Huruf Lancar</span></div>
      `;
    }

    if (p10Dom.parentGateStatus) {
      const until = getParentGateUnlockedUntil();
      if (until > Date.now()) {
        const dt = new Date(until);
        const hh = String(dt.getHours()).padStart(2, "0");
        const mm = String(dt.getMinutes()).padStart(2, "0");
        p10Dom.parentGateStatus.textContent = `🔓 Terbuka s.d. ${hh}:${mm}`;
        p10Dom.parentGateStatus.hidden = false;
      } else {
        p10Dom.parentGateStatus.hidden = true;
      }
    }

    p10Dom.parentModal.hidden = false;
  }

  if (p10Dom.profileOpenBtn) p10Dom.profileOpenBtn.addEventListener("click", openProfileModal);
  if (p10Dom.profileCloseBtn) p10Dom.profileCloseBtn.addEventListener("click", () => { p10Dom.profileModal.hidden = true; });
  if (p10Dom.profileBackdrop) p10Dom.profileBackdrop.addEventListener("click", () => { p10Dom.profileModal.hidden = true; });

  if (p10Dom.rewardsOpenBtn) p10Dom.rewardsOpenBtn.addEventListener("click", openRewardsModal);
  if (p10Dom.rewardsCloseBtn) p10Dom.rewardsCloseBtn.addEventListener("click", () => { p10Dom.rewardsModal.hidden = true; });
  if (p10Dom.rewardsBackdrop) p10Dom.rewardsBackdrop.addEventListener("click", () => { p10Dom.rewardsModal.hidden = true; });

  if (p10Dom.certDownloadBtn && p10Dom.certCanvas) {
    p10Dom.certDownloadBtn.addEventListener("click", () => {
      renderCertificateCanvas();
      const link = document.createElement("a");
      const safeName = profileState.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "anak";
      link.download = `sertifikat-iqro-${safeName}.png`;
      link.href = p10Dom.certCanvas.toDataURL("image/png");
      document.body.appendChild(link);
      link.click();
      link.remove();
      audio.playChime();
    });
  }

  const PARENT_GATE_KEY = "iqro_play_parent_gate_v1";
  const PARENT_GATE_TTL_MS = 3 * 60 * 60 * 1000;

  function getParentGateUnlockedUntil() {
    try {
      const val = Number(localStorage.getItem(PARENT_GATE_KEY) || "0");
      return Number.isFinite(val) ? val : 0;
    } catch {
      return 0;
    }
  }

  function isParentGateUnlocked() {
    return getParentGateUnlockedUntil() > Date.now();
  }

  function markParentGateUnlocked() {
    try {
      localStorage.setItem(PARENT_GATE_KEY, String(Date.now() + PARENT_GATE_TTL_MS));
    } catch {
      // ignore storage errors
    }
  }

  function clearParentGateUnlock() {
    try {
      localStorage.removeItem(PARENT_GATE_KEY);
    } catch {
      // ignore storage errors
    }
  }

  let gateHoldTimerId = null;
  let gateRetryTimerId = null;

  function cancelGateHold() {
    if (gateHoldTimerId !== null) {
      window.clearTimeout(gateHoldTimerId);
      gateHoldTimerId = null;
    }
    if (p10Dom.parentGateHoldFill) {
      p10Dom.parentGateHoldFill.style.transition = "width 120ms ease";
      p10Dom.parentGateHoldFill.style.width = "0%";
    }
  }

  function closeParentGate() {
    cancelGateHold();
    if (gateRetryTimerId !== null) {
      window.clearTimeout(gateRetryTimerId);
      gateRetryTimerId = null;
    }
    if (p10Dom.parentGateModal) {
      p10Dom.parentGateModal.hidden = true;
    }
  }

  function renderParentGateQuestion() {
    if (!p10Dom.parentGateQuestion || !p10Dom.parentGateOptions) return;
    const a = 2 + Math.floor(Math.random() * 6);
    const b = 2 + Math.floor(Math.random() * 6);
    const ans = a + b;
    p10Dom.parentGateQuestion.textContent = `${a} + ${b} = ?`;
    if (p10Dom.parentGateFeedback) p10Dom.parentGateFeedback.textContent = "";

    const choiceSet = new Set([ans]);
    while (choiceSet.size < 4) {
      const offset = (Math.floor(Math.random() * 5) - 2) || 3;
      const cand = ans + offset;
      if (cand > 0 && cand !== ans) choiceSet.add(cand);
    }
    const choices = shuffleArray(Array.from(choiceSet));

    p10Dom.parentGateOptions.innerHTML = "";
    choices.forEach((num) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "gate-opt-btn";
      btn.textContent = String(num);
      btn.addEventListener("click", () => {
        if (num === ans) {
          markParentGateUnlocked();
          audio.playTing();
          openParentModal();
          closeParentGate();
        } else {
          audio.playBoing();
          if (p10Dom.parentGateFeedback) {
            p10Dom.parentGateFeedback.textContent = "Ups, coba hitung lagi ya!";
          }
          if (gateRetryTimerId !== null) window.clearTimeout(gateRetryTimerId);
          gateRetryTimerId = window.setTimeout(() => {
            gateRetryTimerId = null;
            renderParentGateQuestion();
          }, 500);
        }
      });
      p10Dom.parentGateOptions.appendChild(btn);
    });
  }

  function openParentGate() {
    if (!p10Dom.parentGateModal || isParentGateUnlocked()) {
      openParentModal();
      return;
    }
    cancelGateHold();
    renderParentGateQuestion();
    p10Dom.parentGateModal.hidden = false;
  }

  if (p10Dom.parentGateCloseBtn) p10Dom.parentGateCloseBtn.addEventListener("click", closeParentGate);
  if (p10Dom.parentGateBackdrop) p10Dom.parentGateBackdrop.addEventListener("click", closeParentGate);
  if (p10Dom.parentGateHoldBtn) {
    const startHold = (event) => {
      if (event.button && event.button !== 0) return;
      cancelGateHold();
      if (p10Dom.parentGateHoldFill) {
        p10Dom.parentGateHoldFill.style.transition = "none";
        p10Dom.parentGateHoldFill.style.width = "0%";
        void p10Dom.parentGateHoldFill.offsetWidth;
        p10Dom.parentGateHoldFill.style.transition = "width 1500ms linear";
        p10Dom.parentGateHoldFill.style.width = "100%";
      }
      gateHoldTimerId = window.setTimeout(() => {
        gateHoldTimerId = null;
        markParentGateUnlocked();
        audio.playTing();
        openParentModal();
        closeParentGate();
      }, 1500);
    };
    p10Dom.parentGateHoldBtn.addEventListener("pointerdown", startHold);
    p10Dom.parentGateHoldBtn.addEventListener("pointerup", cancelGateHold);
    p10Dom.parentGateHoldBtn.addEventListener("pointerleave", cancelGateHold);
    p10Dom.parentGateHoldBtn.addEventListener("pointercancel", cancelGateHold);
  }

  if (p10Dom.parentOpenBtn) p10Dom.parentOpenBtn.addEventListener("click", openParentGate);
  if (p10Dom.parentCloseBtn) p10Dom.parentCloseBtn.addEventListener("click", () => { p10Dom.parentModal.hidden = true; });
  if (p10Dom.parentBackdrop) p10Dom.parentBackdrop.addEventListener("click", () => { p10Dom.parentModal.hidden = true; });
  if (p10Dom.parentRelockBtn) {
    p10Dom.parentRelockBtn.addEventListener("click", () => {
      clearParentGateUnlock();
      if (p10Dom.parentModal) p10Dom.parentModal.hidden = true;
      audio.playTing();
    });
  }

  if (p10Dom.parentPracticeWeakBtn) {
    p10Dom.parentPracticeWeakBtn.addEventListener("click", () => {
      const weak = getWeakLetterIds();
      quizState.focusWeakIds = weak.length > 0 ? weak : null;
      p10Dom.parentModal.hidden = true;
      switchMode("quiz");
      setupQuizRound(true);
      if (quizDom.groupBadge) {
        quizDom.groupBadge.textContent =
          weak.length > 0
            ? `🎯 Latihan Khusus: ${weak.length} huruf`
            : "Grup mirip: semua huruf";
      }
    });
  }

  // Register Service Worker safely over HTTPS or localhost
  if (
    "serviceWorker" in navigator &&
    (window.location.protocol === "https:" ||
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1")
  ) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    });
  }

  window.IqroApp = {
    state,
    audio,
    FAMILIES,
    LETTER_NAMES,
    STICKERS,
    THEMES,
    profileState,
    getLetterStats: () => letterStats,
    setLetterStats: (next) => {
      letterStats = next && typeof next === "object" ? next : {};
      saveLetterStats();
    },
    getUnlockedStickers: () => unlockedStickerIds,
    setUnlockedStickers: (ids) => {
      unlockedStickerIds = new Set(Array.isArray(ids) ? ids : []);
      saveUnlockedStickers();
    },
    getAllLetters,
    getAllOrderedLetters,
    findLetterById,
    getFormattedLetter,
    hasAudioForLetter,
    getActiveFamily,
    switchFamily,
    switchMode,
    switchHarakat,
    updateActiveBanner,
    renderLetterGrid,
    renderFocusCard,
    renderFamilySelectors,
    renderTrainCars,
    renderTrainFamilyBar,
    syncTrainFamilyUI,
    getTrainSummaryText,
    trainState,
    p2Dom,
    traceState,
    traceDom,
    allTraceLetters,
    saveProgress,
    saveProfile,
    applyTheme,
    renderProfilePill,
    updateStarUI,
    updateMasteryUI,
    showMascot,
    spawnPlayConfetti,
    saveCustomAudio,
    renderStudioList,
    setStudioStatus,
    updateStudioExportButton,
    openParentGate,
    openParentModal,
    openRewardsModal,
    getWeakLetterIds,
    shuffleArray,
    STORAGE_KEY,
    PROFILE_KEY,
    STATS_KEY,
    STICKERS_KEY,
    dom,
  };

  loadProfile();
  loadLetterStats();
  loadUnlockedStickers();
  onStarsUpdated = syncUnlockedStickers;
  renderProfilePill();
  loadAllCustomAudio();
  setupHorizontalScrollers();
  renderComparePills();
  renderDotsChallenge();
  renderTrainFamilyBar();
  syncTrainFamilyUI();
  renderTrainCars();
  updateTrainJoinPreview();
  setupQuizRound(false);
  drawTraceGuide();
  renderShapesView();
  setupShapesDrill();
  setupBalloonRound(false);
  setupMemoryGame();
  window.requestAnimationFrame(updateAllScrollers);
})();
