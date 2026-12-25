/* ==========================================================================
   Iqro' Play v3 — Plus Features Module (100% Vanilla ES6+, Zero External Libs)
   - Auto-Trim Silence (Web Audio -> 16-bit PCM WAV)
   - Daily Missions & Streak
   - Karaoke Alif–Ya (Auto-Play 28 Letters)
   - Mad Thabi'i 2-Beat Visual Metronome
   - Child Voice Mimic ("Tirukan & Dengar Suaraku")
   - Kata Iqro' (18 Curated Real Arabic Words)
   - Mode Dikte (Audio Dictation inside Kereta Iqro')
   - Tulis Huruf Demo Dot & Save Drawing PNG
   - Duel 2 Pemain (Split-Screen Parent/Sibling Game)
   - Peta Petualangan Iqro' (10 Family Islands)
   - Peti Harta Karun & Dandani Maskot (SVG Accessories)
   - Multi-Profil Anak (Adik & Kakak in 1 Device)
   - Studio Qari Single Upload & .zip Importer
   - Weekly Report Card PNG, JSON Backup/Restore, Screen-Time Timer, PWA Install
   ========================================================================== */
(() => {
  "use strict";

  const app = window.IqroApp;
  if (!app) return;

  const DAILY_KEY = "iqro_play_daily_v1";
  const PROFILES_KEY = "iqro_play_profiles_v1";
  const ACC_KEY = "iqro_play_mascot_acc_v1";
  const SCREENTIME_KEY = "iqro_play_screentime_v1";

  /* ------------------------------------------------------------------------
     1. Auto-Trim Silence Helper (window.IqroTrimAudio)
     ------------------------------------------------------------------------ */
  function encodeWavFromChannel(samples, sampleRate) {
    const buffer = new ArrayBuffer(44 + samples.length * 2);
    const view = new DataView(buffer);
    const writeStr = (offset, str) => {
      for (let i = 0; i < str.length; i += 1) {
        view.setUint8(offset + i, str.charCodeAt(i));
      }
    };
    writeStr(0, "RIFF");
    view.setUint32(4, 36 + samples.length * 2, true);
    writeStr(8, "WAVE");
    writeStr(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, 1, true); // mono
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, "data");
    view.setUint32(40, samples.length * 2, true);
    let off = 44;
    for (let i = 0; i < samples.length; i += 1) {
      const s = Math.max(-1, Math.min(1, samples[i]));
      view.setInt16(off, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      off += 2;
    }
    return new Blob([buffer], { type: "audio/wav" });
  }

  window.IqroTrimAudio = async function trimSilence(blob) {
    if (!blob || blob.size < 200) return blob;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return blob;

    let ctx;
    try {
      ctx = new AudioCtx();
      const arr = await blob.arrayBuffer();
      const decoded = await ctx.decodeAudioData(arr.slice(0));
      const ch = decoded.getChannelData(0);
      const len = ch.length;
      if (len < 1000) return blob;

      const threshold = 0.018;
      let start = 0;
      let end = len - 1;
      while (start < len && Math.abs(ch[start]) < threshold) start += 1;
      while (end > start && Math.abs(ch[end]) < threshold) end -= 1;

      if (end <= start) return blob;
      const pad = Math.floor(decoded.sampleRate * 0.025);
      start = Math.max(0, start - pad);
      end = Math.min(len - 1, end + pad);
      const trimmedLen = end - start + 1;

      // Skip re-encode if < 0.05s or almost nothing trimmed
      if (trimmedLen < decoded.sampleRate * 0.05 || (start < 200 && len - end < 200)) {
        return blob;
      }

      const slice = ch.subarray(start, end + 1);
      return encodeWavFromChannel(slice, decoded.sampleRate);
    } catch (_err) {
      return blob;
    } finally {
      if (ctx && typeof ctx.close === "function") {
        ctx.close().catch(() => {});
      }
    }
  };

  /* ------------------------------------------------------------------------
     Helper: Sleep & Safe Storage
     ------------------------------------------------------------------------ */
  const wait = (ms) => new Promise((r) => window.setTimeout(r, ms));
  const todayStr = () => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };

  function readJson(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_err) {
      return fallback;
    }
  }

  function writeJson(key, val) {
    try {
      window.localStorage.setItem(key, JSON.stringify(val));
    } catch (_err) {
      // Ignore storage limits
    }
  }

  /* ------------------------------------------------------------------------
     2. Daily Missions & Streak
     ------------------------------------------------------------------------ */
  const missionState = {
    date: todayStr(),
    streak: 1,
    lastActiveDate: "",
    explore: 0,
    correct: 0,
    trace: 0,
    bonusClaimed: false,
  };

  const missionDom = {
    toggle: document.getElementById("mission-toggle-btn"),
    drawer: document.getElementById("mission-drawer"),
    streak: document.getElementById("streak-badge"),
    summary: document.getElementById("mission-summary"),
    list: document.getElementById("mission-list"),
  };

  function loadDailyMission() {
    const saved = readJson(DAILY_KEY, null);
    const today = todayStr();
    if (saved && typeof saved === "object") {
      missionState.streak = typeof saved.streak === "number" && saved.streak >= 1 ? saved.streak : 1;
      missionState.lastActiveDate = typeof saved.lastActiveDate === "string" ? saved.lastActiveDate : "";
      if (saved.date === today) {
        missionState.date = today;
        missionState.explore = Number(saved.explore) || 0;
        missionState.correct = Number(saved.correct) || 0;
        missionState.trace = Number(saved.trace) || 0;
        missionState.bonusClaimed = Boolean(saved.bonusClaimed);
      } else {
        missionState.date = today;
        if (saved.lastActiveDate) {
          const prev = new Date(`${saved.lastActiveDate}T00:00:00`);
          const now = new Date(`${today}T00:00:00`);
          const diffDays = Math.round((now - prev) / 86400000);
          missionState.streak = diffDays === 1 ? missionState.streak + 1 : diffDays > 1 ? 1 : missionState.streak;
        }
        missionState.explore = 0;
        missionState.correct = 0;
        missionState.trace = 0;
        missionState.bonusClaimed = false;
      }
    }
    renderDailyMission();
  }

  function renderDailyMission() {
    const goals = [
      { label: "Dengar 5 huruf baru", cur: Math.min(missionState.explore, 5), target: 5 },
      { label: "Benar 3× latihan", cur: Math.min(missionState.correct, 3), target: 3 },
      { label: "Tulis 1 huruf", cur: Math.min(missionState.trace, 1), target: 1 },
    ];
    const doneCount = goals.filter((g) => g.cur >= g.target).length;
    if (missionDom.streak) missionDom.streak.textContent = `🔥 ${missionState.streak} Hari`;
    const streakHeadCount = document.getElementById("streak-header-count");
    const streakHeadBtn = document.getElementById("streak-header-btn");
    if (streakHeadCount) streakHeadCount.textContent = String(missionState.streak);
    if (streakHeadBtn) {
      streakHeadBtn.setAttribute(
        "aria-label",
        `Api Semangat: ${missionState.streak} hari berturut-turut, lihat Misi Harian`
      );
    }
    if (missionDom.summary) {
      missionDom.summary.textContent =
        doneCount === 3 ? "🎉 Misi Selesai 3/3 (+3⭐)!" : `Misi Hari Ini: ${doneCount}/3`;
    }
    if (missionDom.list) {
      missionDom.list.innerHTML = "";
      goals.forEach((g) => {
        const done = g.cur >= g.target;
        const pct = Math.round((g.cur / g.target) * 100);
        const row = document.createElement("div");
        row.className = `mission-item ${done ? "is-done" : ""}`;
        row.innerHTML = `
          <div class="mission-item-top">
            <span class="mission-item-label">${done ? "✅" : "⭕"} ${g.label}</span>
            <span class="mission-item-count">${g.cur}/${g.target}</span>
          </div>
          <div class="mission-prog-track"><div class="mission-prog-fill" style="width:${pct}%"></div></div>
        `;
        missionDom.list.appendChild(row);
      });
    }
  }

  function recordMission(type) {
    if (!missionState.lastActiveDate || missionState.lastActiveDate !== todayStr()) {
      missionState.lastActiveDate = todayStr();
    }
    if (type === "explore") missionState.explore += 1;
    else if (type === "correct") missionState.correct += 1;
    else if (type === "trace") missionState.trace += 1;

    const allDone =
      missionState.explore >= 5 && missionState.correct >= 3 && missionState.trace >= 1;
    if (allDone && !missionState.bonusClaimed) {
      missionState.bonusClaimed = true;
      app.state.stars += 3;
      app.saveProgress();
      app.updateStarUI(true);
      app.audio.playChime();
      app.showMascot("happy", "Misi harian lengkap! +3⭐");
    }

    writeJson(DAILY_KEY, missionState);
    renderDailyMission();
  }

  if (missionDom.toggle && missionDom.drawer) {
    missionDom.toggle.addEventListener("click", () => {
      const open = missionDom.drawer.hidden;
      missionDom.drawer.hidden = !open;
      missionDom.toggle.setAttribute("aria-expanded", String(open));
      app.audio.playTing();
    });
  }

  const streakHeaderBtn = document.getElementById("streak-header-btn");
  if (streakHeaderBtn) {
    streakHeaderBtn.addEventListener("click", () => {
      app.audio.playTing();
      app.showMascot(
        "happy",
        `🔥 Api Semangat ${missionState.streak} hari! Belajar tiap hari ya!`
      );
    });
  }

  /* ------------------------------------------------------------------------
     3. Mad 2-Beat Visual Metronome
     ------------------------------------------------------------------------ */
  const madDom = document.getElementById("mad-metronome");
  let madTimerIds = [];

  function syncMadMetronomeVisibility(harakatId) {
    if (!madDom) return;
    const isMad = typeof harakatId === "string" && harakatId.startsWith("mad_");
    madDom.hidden = !isMad;
    madDom.querySelectorAll(".mad-beat").forEach((el) => el.classList.remove("is-lit"));
  }

  function pulseMadMetronome(harakatId) {
    syncMadMetronomeVisibility(harakatId);
    if (!madDom || madDom.hidden) return;
    madTimerIds.forEach((id) => window.clearTimeout(id));
    madTimerIds = [];
    const beats = madDom.querySelectorAll(".mad-beat");
    if (beats.length < 2) return;
    beats[0].classList.add("is-lit");
    beats[1].classList.remove("is-lit");
    madTimerIds.push(
      window.setTimeout(() => {
        beats[0].classList.remove("is-lit");
        beats[1].classList.add("is-lit");
      }, 360)
    );
    madTimerIds.push(
      window.setTimeout(() => {
        beats[1].classList.remove("is-lit");
      }, 760)
    );
  }

  /* ------------------------------------------------------------------------
     4. Karaoke Alif–Ya (Auto-Play 28 Letters)
     ------------------------------------------------------------------------ */
  const karaokeBtn = document.getElementById("karaoke-toggle");
  const karaokeLabel = document.getElementById("karaoke-label");
  let karaokeToken = 0;
  let karaokeActive = false;

  function stopKaraoke() {
    karaokeToken += 1;
    karaokeActive = false;
    if (karaokeBtn) {
      karaokeBtn.classList.remove("is-active");
      karaokeBtn.setAttribute("aria-pressed", "false");
    }
    if (karaokeLabel) karaokeLabel.textContent = "Alif–Ya";
  }

  async function startKaraoke() {
    stopKaraoke();
    karaokeActive = true;
    const token = karaokeToken;
    if (karaokeBtn) {
      karaokeBtn.classList.add("is-active");
      karaokeBtn.setAttribute("aria-pressed", "true");
    }
    if (karaokeLabel) karaokeLabel.textContent = "Stop";
    app.audio.unlockAudio();

    const letters = app.getAllOrderedLetters();
    for (let i = 0; i < letters.length; i += 1) {
      if (token !== karaokeToken || app.state.activeMode !== "board") break;
      const item = letters[i];
      if (item.familyId && app.state.activeFamilyId !== item.familyId) {
        app.state.activeFamilyId = item.familyId;
        app.dom.familyButtons.forEach((b) => {
          const active = b.dataset.family === item.familyId;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", String(active));
        });
        app.renderLetterGrid();
      }
      app.state.selectedLetterId = item.id;
      app.dom.letterGrid.querySelectorAll(".letter-card").forEach((card) => {
        const active = card.dataset.letterId === item.id;
        card.classList.toggle("is-selected", active);
        card.setAttribute("aria-pressed", String(active));
      });
      app.renderFocusCard();
      app.updateActiveBanner(item);
      pulseMadMetronome(app.state.harakat);

      const formatted = app.getFormattedLetter(item);
      if (app.audio.isMuted) {
        await wait(650);
      } else {
        const played = await app.audio.speakArabic(formatted);
        if (!played) await wait(650);
      }
      if (token !== karaokeToken) break;
      await wait(240);
    }

    if (token === karaokeToken) {
      stopKaraoke();
    }
  }

  if (karaokeBtn) {
    karaokeBtn.addEventListener("click", () => {
      if (karaokeActive) {
        app.audio.stopAllSpeech();
        stopKaraoke();
      } else {
        startKaraoke();
      }
    });
  }

  /* ------------------------------------------------------------------------
     5. Child Voice Mimic ("Tirukan & Dengar Suaraku")
     ------------------------------------------------------------------------ */
  const mimicBtn = document.getElementById("mimic-btn");
  const mimicLabel = document.getElementById("mimic-label");
  let mimicRecording = false;
  let mimicRecorder = null;
  let mimicStream = null;

  if (mimicBtn) {
    mimicBtn.addEventListener("click", async () => {
      if (mimicRecording && mimicRecorder && mimicRecorder.state !== "inactive") {
        mimicRecorder.stop();
        return;
      }
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === "undefined") {
        app.showMascot("encourage", "Mic belum didukung browser ini");
        return;
      }
      const letter = app.findLetterById(app.state.selectedLetterId);
      if (!letter) return;

      try {
        app.audio.stopAllSpeech();
        stopKaraoke();
        mimicStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const chunks = [];
        const rec = new MediaRecorder(mimicStream);
        mimicRecorder = rec;
        mimicRecording = true;
        mimicBtn.classList.add("is-recording");
        if (mimicLabel) mimicLabel.textContent = "Bicara...";

        rec.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) chunks.push(e.data);
        };
        rec.onstop = async () => {
          mimicRecording = false;
          mimicBtn.classList.remove("is-recording");
          if (mimicLabel) mimicLabel.textContent = "Tirukan";
          if (mimicStream) {
            mimicStream.getTracks().forEach((t) => t.stop());
            mimicStream = null;
          }
          const blob = new Blob(chunks, { type: rec.mimeType || "audio/webm" });
          if (blob.size < 100) return;

          app.showMascot("happy", "Yuk bandingkan!");
          await app.audio.speakArabic(app.getFormattedLetter(letter));
          await wait(250);
          if (!app.audio.isMuted) {
            const url = URL.createObjectURL(blob);
            const player = new Audio(url);
            player.onended = () => URL.revokeObjectURL(url);
            player.onerror = () => URL.revokeObjectURL(url);
            player.play().catch(() => URL.revokeObjectURL(url));
          }
        };

        rec.start();
        window.setTimeout(() => {
          if (mimicRecorder === rec && rec.state !== "inactive") {
            rec.stop();
          }
        }, 2300);
      } catch (_err) {
        mimicRecording = false;
        mimicBtn.classList.remove("is-recording");
        if (mimicLabel) mimicLabel.textContent = "Tirukan";
        app.showMascot("encourage", "Izinkan mikrofon dulu ya!");
      }
    });
  }

  /* ------------------------------------------------------------------------
     6. Kata Iqro' (18 Curated Real Words)
     ------------------------------------------------------------------------ */
  const IQRO_WORDS = [
    { cat: "two", meaning: "Latihan 2 huruf", syl: [["ba", "fathah"], ["ta", "fathah"]] },
    { cat: "two", meaning: "Latihan 2 huruf", syl: [["ta", "fathah"], ["ba", "fathah"]] },
    { cat: "two", meaning: "Latihan 2 huruf", syl: [["ja", "fathah"], ["ha", "fathah"]] },
    { cat: "two", meaning: "Latihan 2 huruf", syl: [["da", "fathah"], ["ro", "fathah"]] },
    { cat: "two", meaning: "Latihan 2 huruf", syl: [["za", "fathah"], ["ro", "fathah"]] },
    { cat: "two", meaning: "Latihan 2 huruf", syl: [["ma", "fathah"], ["na", "fathah"]] },
    { cat: "three", meaning: "Menulis", syl: [["ka", "fathah"], ["ta", "fathah"], ["ba", "fathah"]] },
    { cat: "three", meaning: "Menolong", syl: [["na", "fathah"], ["sho", "fathah"], ["ro", "fathah"]] },
    { cat: "three", meaning: "Menciptakan", syl: [["kho", "fathah"], ["la", "fathah"], ["qo", "fathah"]] },
    { cat: "three", meaning: "Membuka", syl: [["fa", "fathah"], ["ta", "fathah"], ["ha", "fathah"]] },
    { cat: "three", meaning: "Duduk", syl: [["ja", "fathah"], ["la", "fathah"], ["sa", "fathah"]] },
    { cat: "three", meaning: "Pergi", syl: [["dza", "fathah"], ["ha_besar", "fathah"], ["ba", "fathah"]] },
    { cat: "mixed", meaning: "Mendengar", syl: [["sa", "fathah"], ["ma", "kasrah"], ["ain", "fathah"]] },
    { cat: "mixed", meaning: "Beramal / Bekerja", syl: [["ain", "fathah"], ["ma", "kasrah"], ["la", "fathah"]] },
    { cat: "mixed", meaning: "Menyayangi", syl: [["ro", "fathah"], ["ha", "kasrah"], ["ma", "fathah"]] },
    { cat: "mixed", meaning: "Mengetahui", syl: [["ain", "fathah"], ["la", "kasrah"], ["ma", "fathah"]] },
    { cat: "mixed", meaning: "Telah ditulis", syl: [["ka", "dhommah"], ["ta", "kasrah"], ["ba", "fathah"]] },
    { cat: "mixed", meaning: "Telah dibaca", syl: [["qo", "dhommah"], ["ro", "kasrah"], ["alif", "fathah"]] },
  ];

  const wordsDom = {
    cats: Array.from(document.querySelectorAll(".words-cat-btn")),
    joined: document.getElementById("words-joined"),
    latin: document.getElementById("words-latin"),
    meaning: document.getElementById("words-meaning"),
    syllables: document.getElementById("words-syllables"),
    playBtn: document.getElementById("words-play-btn"),
    nextBtn: document.getElementById("words-next-btn"),
  };
  let wordsCat = "all";
  let wordIdx = 0;
  let wordPlayToken = 0;

  function getFilteredWords() {
    return wordsCat === "all" ? IQRO_WORDS : IQRO_WORDS.filter((w) => w.cat === wordsCat);
  }

  function renderWord() {
    const list = getFilteredWords();
    if (!list.length || !wordsDom.joined || !wordsDom.syllables) return;
    const w = list[wordIdx % list.length];
    const items = w.syl.map(([id, har]) => app.getFormattedLetter(app.findLetterById(id), har)).filter(Boolean);

    wordsDom.joined.textContent = items.map((i) => i.arabic).join("");
    if (wordsDom.latin) wordsDom.latin.textContent = items.map((i) => i.sound).join(" - ");
    if (wordsDom.meaning) wordsDom.meaning.textContent = w.meaning;

    wordsDom.syllables.innerHTML = "";
    items.forEach((item, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "word-syl-card";
      btn.dataset.sylIdx = String(idx);
      btn.innerHTML = `<span class="word-syl-ar" lang="ar" dir="rtl">${item.arabic}</span><span class="word-syl-lat">${item.sound}</span>`;
      btn.addEventListener("click", () => {
        app.audio.unlockAudio();
        app.audio.playPop();
        btn.classList.add("is-active");
        app.audio.speakArabic(item).finally(() => btn.classList.remove("is-active"));
      });
      wordsDom.syllables.appendChild(btn);
    });
  }

  async function playCurrentWord() {
    wordPlayToken += 1;
    const token = wordPlayToken;
    const list = getFilteredWords();
    const w = list[wordIdx % list.length];
    const items = w.syl.map(([id, har]) => app.getFormattedLetter(app.findLetterById(id), har)).filter(Boolean);
    const cards = wordsDom.syllables ? Array.from(wordsDom.syllables.querySelectorAll(".word-syl-card")) : [];
    app.audio.unlockAudio();
    for (let i = 0; i < items.length; i += 1) {
      if (token !== wordPlayToken || app.state.activeMode !== "words") break;
      cards.forEach((c, idx) => c.classList.toggle("is-active", idx === i));
      await app.audio.speakArabic(items[i]);
      await wait(160);
    }
    cards.forEach((c) => c.classList.remove("is-active"));
  }

  wordsDom.cats.forEach((btn) => {
    btn.addEventListener("click", () => {
      wordsCat = btn.dataset.wordCat || "all";
      wordIdx = 0;
      wordsDom.cats.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      app.audio.playTing();
      renderWord();
    });
  });
  if (wordsDom.playBtn) wordsDom.playBtn.addEventListener("click", playCurrentWord);
  if (wordsDom.nextBtn) {
    wordsDom.nextBtn.addEventListener("click", () => {
      wordPlayToken += 1;
      wordIdx += 1;
      app.audio.playTing();
      renderWord();
    });
  }

  /* ------------------------------------------------------------------------
     7. Mode Dikte inside Kereta Iqro'
     ------------------------------------------------------------------------ */
  const dictateToggle = document.getElementById("train-dictate-toggle");
  const dictateBar = document.getElementById("train-dictate-bar");
  const dictateListen = document.getElementById("train-dictate-listen");
  const dictateCheck = document.getElementById("train-dictate-check");
  let dictateActive = false;
  let dictateTarget = [];
  let dictateToken = 0;

  async function playDictatePrompt() {
    if (!dictateTarget.length) return;
    dictateToken += 1;
    const token = dictateToken;
    app.audio.unlockAudio();
    for (let i = 0; i < dictateTarget.length; i += 1) {
      if (token !== dictateToken || app.state.activeMode !== "train") break;
      await app.audio.speakArabic(app.getFormattedLetter(dictateTarget[i]));
      await wait(320);
    }
  }

  function startNewDictation() {
    const pool = app.getActiveFamily().letters;
    dictateTarget = [0, 1, 2].map(() => pool[Math.floor(Math.random() * pool.length)]);
    app.trainState.cars = [null, null, null];
    app.renderTrainCars();
    if (app.p2Dom.trainStatus) {
      app.p2Dom.trainStatus.textContent = "🎧 Dengarkan 3 bunyi, lalu susun gerbong dari kanan ke kiri!";
    }
    playDictatePrompt();
  }

  if (dictateToggle && dictateBar) {
    dictateToggle.addEventListener("click", () => {
      dictateActive = !dictateActive;
      dictateBar.hidden = !dictateActive;
      dictateToggle.classList.toggle("is-active", dictateActive);
      dictateToggle.setAttribute("aria-pressed", String(dictateActive));
      app.audio.playTing();
      if (dictateActive) startNewDictation();
    });
  }
  if (dictateListen) dictateListen.addEventListener("click", playDictatePrompt);
  if (dictateCheck) {
    dictateCheck.addEventListener("click", () => {
      if (app.trainState.cars.some((c) => !c)) {
        app.showMascot("encourage", "Isi 3 gerbong dulu ya!");
        return;
      }
      const match = dictateTarget.every((t, idx) => app.trainState.cars[idx]?.id === t.id);
      if (match) {
        app.audio.playChime();
        app.state.stars += 2;
        app.saveProgress();
        app.updateStarUI(true);
        app.showMascot("happy", "Dikte benar! +2⭐");
        recordMission("correct");
        if (app.p2Dom.trainStatus) {
          app.p2Dom.trainStatus.textContent = "🎉 MasyaAllah! Urutan kereta tepat sekali! +2 bintang!";
        }
        window.setTimeout(startNewDictation, 1400);
      } else {
        app.audio.playBoing();
        app.showMascot("encourage", "Belum tepat, dengar lagi yuk!");
        if (app.p2Dom.trainStatus) {
          app.p2Dom.trainStatus.textContent = "Hampir tepat! Klik Dengar Soal untuk menyimak ulang.";
        }
      }
    });
  }

  /* ------------------------------------------------------------------------
     8. Tulis Huruf: Demo Dot & Save Drawing PNG
     ------------------------------------------------------------------------ */
  const traceDemoBtn = document.getElementById("trace-demo-btn");
  const traceSaveBtn = document.getElementById("trace-save-btn");
  const traceGuideDot = document.getElementById("trace-guide-dot");

  if (traceDemoBtn && traceGuideDot) {
    traceDemoBtn.addEventListener("click", () => {
      app.audio.playTing();
      traceGuideDot.hidden = false;
      traceGuideDot.classList.remove("is-running");
      void traceGuideDot.offsetWidth;
      traceGuideDot.classList.add("is-running");
      window.setTimeout(() => {
        traceGuideDot.classList.remove("is-running");
        traceGuideDot.hidden = true;
      }, 1700);
    });
  }

  if (traceSaveBtn && app.traceDom.canvas) {
    traceSaveBtn.addEventListener("click", () => {
      const base = app.allTraceLetters[app.traceState.letterIndex] || app.allTraceLetters[0];
      const out = document.createElement("canvas");
      out.width = 600;
      out.height = 420;
      const ctx = out.getContext("2d");
      ctx.fillStyle = "#FFF9F0";
      ctx.fillRect(0, 0, 600, 420);
      ctx.strokeStyle = "#F0B849";
      ctx.lineWidth = 10;
      ctx.strokeRect(16, 16, 568, 388);
      ctx.drawImage(app.traceDom.canvas, 40, 50, 520, 320);
      ctx.fillStyle = "#76614D";
      ctx.font = '700 22px "Fredoka", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText(`Tulisan ${app.profileState.name} • ${base.sound}`, 300, 392);
      const link = document.createElement("a");
      link.download = `tulis-huruf-${base.id}.png`;
      link.href = out.toDataURL("image/png");
      document.body.appendChild(link);
      link.click();
      link.remove();
      app.audio.playChime();
      app.showMascot("happy", "Gambar tersimpan!");
    });
  }

  /* ------------------------------------------------------------------------
     9. Duel 2 Pemain (Split-Screen Parent/Sibling)
     ------------------------------------------------------------------------ */
  const duelDom = {
    p1: document.getElementById("duel-p1"),
    s1: document.getElementById("duel-score-1"),
    s2: document.getElementById("duel-score-2"),
    c1: document.getElementById("duel-choices-1"),
    c2: document.getElementById("duel-choices-2"),
    listen: document.getElementById("duel-listen-btn"),
    status: document.getElementById("duel-status"),
    flip: document.getElementById("duel-flip-toggle"),
    reset: document.getElementById("duel-reset-btn"),
  };
  let duelScore = [0, 0];
  let duelTarget = null;
  let duelLocked = false;

  function renderDuelSide(container, playerIdx, choices) {
    if (!container) return;
    container.innerHTML = "";
    choices.forEach((letter) => {
      const f = app.getFormattedLetter(letter);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "duel-choice-btn";
      btn.innerHTML = `<span lang="ar" dir="rtl">${f.arabic}</span>`;
      btn.addEventListener("click", () => {
        if (duelLocked || !duelTarget) return;
        if (letter.id === duelTarget.id) {
          duelLocked = true;
          duelScore[playerIdx] += 1;
          btn.classList.add("is-win");
          app.audio.playChime();
          if (duelDom.s1) duelDom.s1.textContent = `${duelScore[0]} / 5`;
          if (duelDom.s2) duelDom.s2.textContent = `${duelScore[1]} / 5`;
          if (duelScore[playerIdx] >= 5) {
            if (duelDom.status) duelDom.status.textContent = `🏆 Pemain ${playerIdx + 1} Menang!`;
            app.state.stars += 1;
            app.saveProgress();
            app.updateStarUI(true);
            app.showMascot("happy", `Pemain ${playerIdx + 1} juara!`);
          } else {
            if (duelDom.status) duelDom.status.textContent = `Pemain ${playerIdx + 1} benar! (+1)`;
            window.setTimeout(setupDuelRound, 900);
          }
        } else {
          btn.classList.remove("is-wrong");
          void btn.offsetWidth;
          btn.classList.add("is-wrong");
        }
      });
      container.appendChild(btn);
    });
  }

  function setupDuelRound() {
    if (!duelDom.c1 || !duelDom.c2) return;
    duelLocked = false;
    const pool = app.shuffleArray(app.getAllLetters()).slice(0, 3);
    duelTarget = pool[Math.floor(Math.random() * pool.length)];
    renderDuelSide(duelDom.c1, 0, pool);
    renderDuelSide(duelDom.c2, 1, pool);
    if (duelDom.status) duelDom.status.textContent = "Dengarkan lalu ketuk huruf yang benar!";
    if (app.state.activeMode === "duel" && !app.audio.isMuted) {
      app.audio.unlockAudio();
      app.audio.speakArabic(app.getFormattedLetter(duelTarget));
    }
  }

  if (duelDom.listen) {
    duelDom.listen.addEventListener("click", () => {
      if (duelTarget) {
        app.audio.unlockAudio();
        app.audio.speakArabic(app.getFormattedLetter(duelTarget));
      } else {
        setupDuelRound();
      }
    });
  }
  if (duelDom.flip && duelDom.p1) {
    duelDom.flip.addEventListener("click", () => {
      const flipped = duelDom.p1.classList.toggle("is-flipped");
      duelDom.flip.setAttribute("aria-pressed", String(flipped));
      app.audio.playTing();
    });
  }
  if (duelDom.reset) {
    duelDom.reset.addEventListener("click", () => {
      duelScore = [0, 0];
      if (duelDom.s1) duelDom.s1.textContent = "0 / 5";
      if (duelDom.s2) duelDom.s2.textContent = "0 / 5";
      setupDuelRound();
    });
  }

  /* ------------------------------------------------------------------------
     10. Peta Petualangan Iqro' (10 Family Islands)
     ------------------------------------------------------------------------ */
  const mapDom = {
    summary: document.getElementById("map-progress-summary"),
    grid: document.getElementById("map-grid"),
  };

  function renderAdventureMap() {
    if (!mapDom.grid) return;
    mapDom.grid.innerHTML = "";
    const families = Object.values(app.FAMILIES);
    let totalStars = 0;
    const stats = app.getLetterStats();

    families.forEach((fam, idx) => {
      const explored = fam.letters.filter((l) => app.state.exploredIds.has(l.id)).length;
      const attempts = fam.letters.reduce((sum, l) => sum + (stats[l.id]?.attempts || 0), 0);
      const correct = fam.letters.reduce((sum, l) => sum + (stats[l.id]?.correct || 0), 0);
      const acc = attempts > 0 ? correct / attempts : 0;

      let islandStars = 0;
      if (explored > 0) islandStars = 1;
      if (explored === fam.letters.length) islandStars = 2;
      if (explored === fam.letters.length && acc >= 0.8) islandStars = 3;
      totalStars += islandStars;

      const card = document.createElement("div");
      card.className = `map-island ${islandStars === 3 ? "is-gold" : islandStars > 0 ? "is-started" : ""}`;
      card.innerHTML = `
        <div class="map-island-top">
          <span class="map-pos-num">Pos ${idx + 1}</span>
          <span class="map-stars">${"⭐".repeat(islandStars)}${"☆".repeat(3 - islandStars)}</span>
        </div>
        <div class="map-emoji">${fam.emoji}</div>
        <strong class="map-name">${fam.name}</strong>
        <div class="map-arabic" lang="ar" dir="rtl">${fam.letters.map((l) => l.arabic).join(" ")}</div>
        <small class="map-meta">${explored}/${fam.letters.length} dipelajari</small>
      `;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "map-go-btn";
      btn.textContent = "Mulai Pos";
      btn.addEventListener("click", () => {
        app.switchFamily(fam.id);
        app.switchMode("board");
      });
      card.appendChild(btn);
      mapDom.grid.appendChild(card);
    });

    if (mapDom.summary) {
      mapDom.summary.textContent = `Total Bintang Peta: ${totalStars}/${families.length * 3} ⭐`;
    }
  }

  /* ------------------------------------------------------------------------
     11. Peti Harta Karun & Dandani Maskot (SVG Accessories)
     ------------------------------------------------------------------------ */
  const MASCOT_ACCS = [
    { id: "none", label: "Polos", emoji: "🦉", minStars: 0 },
    { id: "peci", label: "Peci", emoji: "🧢", minStars: 5 },
    { id: "glasses", label: "Kacamata", emoji: "👓", minStars: 10 },
    { id: "ribbon", label: "Pita", emoji: "🎀", minStars: 15 },
    { id: "crown", label: "Mahkota", emoji: "👑", minStars: 25 },
  ];
  let activeAcc = readJson(ACC_KEY, "none");

  function applyMascotAcc(id) {
    activeAcc = MASCOT_ACCS.some((a) => a.id === id) ? id : "none";
    writeJson(ACC_KEY, activeAcc);
    ["peci", "glasses", "ribbon", "crown"].forEach((k) => {
      const show = activeAcc === k;
      document.querySelectorAll(`.js-acc-${k}`).forEach((el) => {
        if (show) {
          el.removeAttribute("hidden");
          el.style.display = "";
          el.classList.add("is-shown");
        } else {
          el.setAttribute("hidden", "");
          el.style.display = "none";
          el.classList.remove("is-shown");
        }
      });
    });
    const preview = document.getElementById("mascot-preview-svg");
    if (preview) {
      preview.classList.remove("is-hop");
      void preview.offsetWidth;
      preview.classList.add("is-hop");
    }
  }

  function renderMascotAccGrid() {
    const grid = document.getElementById("mascot-acc-grid");
    if (!grid) return;
    grid.innerHTML = "";
    MASCOT_ACCS.forEach((acc) => {
      const unlocked = app.state.stars >= acc.minStars;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `theme-card-btn ${activeAcc === acc.id ? "is-active" : ""}`;
      btn.disabled = !unlocked;
      btn.innerHTML = `<span>${acc.emoji}</span><span>${acc.label}</span><small>${unlocked ? (activeAcc === acc.id ? "Dipakai" : "Pakai") : `⭐ ${acc.minStars}`}</small>`;
      btn.addEventListener("click", () => {
        applyMascotAcc(acc.id);
        app.audio.playPop();
        app.showMascot("happy", `${acc.label} keren!`);
        renderMascotAccGrid();
      });
      grid.appendChild(btn);
    });
  }

  const origOpenRewards = app.openRewardsModal;
  const rewardsBtn = document.getElementById("star-counter");
  if (rewardsBtn) {
    rewardsBtn.addEventListener("click", () => {
      renderMascotAccGrid();
    });
  }

  const chestDom = {
    alertBtn: document.getElementById("chest-alert-btn"),
    modal: document.getElementById("chest-modal"),
    backdrop: document.querySelector("[data-chest-close]"),
    boxBtn: document.getElementById("chest-box-btn"),
    boxEmoji: document.getElementById("chest-box-emoji"),
    reveal: document.getElementById("chest-reveal"),
    revealEmoji: document.getElementById("chest-reveal-emoji"),
    revealName: document.getElementById("chest-reveal-name"),
    closeBtn: document.getElementById("chest-close-btn"),
    confetti: document.getElementById("chest-confetti"),
  };
  let pendingChestSticker = null;

  function queueTreasureChest(sticker) {
    pendingChestSticker = sticker;
    if (chestDom.alertBtn) chestDom.alertBtn.hidden = false;
  }

  function openChestModal() {
    if (!chestDom.modal || !pendingChestSticker) return;
    if (chestDom.alertBtn) chestDom.alertBtn.hidden = true;
    if (chestDom.reveal) chestDom.reveal.hidden = true;
    if (chestDom.boxBtn) chestDom.boxBtn.classList.remove("is-opened");
    if (chestDom.boxEmoji) chestDom.boxEmoji.textContent = "🧰";
    if (chestDom.revealEmoji) chestDom.revealEmoji.textContent = pendingChestSticker.emoji;
    if (chestDom.revealName) chestDom.revealName.textContent = pendingChestSticker.name;
    chestDom.modal.hidden = false;
  }

  if (chestDom.alertBtn) chestDom.alertBtn.addEventListener("click", openChestModal);
  if (chestDom.boxBtn) {
    chestDom.boxBtn.addEventListener("click", () => {
      if (chestDom.boxBtn.classList.contains("is-opened")) return;
      chestDom.boxBtn.classList.add("is-opened");
      if (chestDom.boxEmoji) chestDom.boxEmoji.textContent = "🎉";
      if (chestDom.reveal) chestDom.reveal.hidden = false;
      app.audio.playChime();
      app.spawnPlayConfetti(chestDom.confetti);
    });
  }
  const closeChest = () => {
    if (chestDom.modal) chestDom.modal.hidden = true;
    pendingChestSticker = null;
  };
  if (chestDom.closeBtn) chestDom.closeBtn.addEventListener("click", closeChest);
  if (chestDom.backdrop) chestDom.backdrop.addEventListener("click", closeChest);

  /* ------------------------------------------------------------------------
     12. Multi-Profil Anak (Adik & Kakak in 1 Device)
     ------------------------------------------------------------------------ */
  const profilesDom = {
    list: document.getElementById("profile-switcher-list"),
    addBtn: document.getElementById("profile-add-btn"),
    openBtn: document.getElementById("profile-open-btn"),
  };

  function snapshotCurrentProfile() {
    return {
      name: app.profileState.name,
      avatar: app.profileState.avatar,
      theme: app.profileState.theme,
      acc: activeAcc,
      stars: app.state.stars,
      exploredIds: Array.from(app.state.exploredIds),
      stats: app.getLetterStats(),
      stickers: Array.from(app.getUnlockedStickers()),
    };
  }

  function loadProfilesStore() {
    let store = readJson(PROFILES_KEY, null);
    if (!store || !Array.isArray(store.profiles) || store.profiles.length === 0) {
      store = {
        activeId: "p1",
        profiles: [{ id: "p1", ...snapshotCurrentProfile() }],
      };
      writeJson(PROFILES_KEY, store);
    }
    return store;
  }

  function saveCurrentIntoStore() {
    const store = loadProfilesStore();
    const idx = store.profiles.findIndex((p) => p.id === store.activeId);
    const snap = snapshotCurrentProfile();
    if (idx >= 0) store.profiles[idx] = { id: store.activeId, ...snap };
    else store.profiles.push({ id: store.activeId, ...snap });
    writeJson(PROFILES_KEY, store);
  }

  function switchToProfile(profileId) {
    saveCurrentIntoStore();
    const store = loadProfilesStore();
    const target = store.profiles.find((p) => p.id === profileId);
    if (!target) return;

    store.activeId = target.id;
    writeJson(PROFILES_KEY, store);

    app.profileState.name = target.name || "Bintang";
    app.profileState.avatar = target.avatar || "🧒";
    app.applyTheme(target.theme || "storybook");
    app.saveProfile();
    applyMascotAcc(target.acc || "none");

    app.state.stars = Number(target.stars) || 0;
    app.state.exploredIds = new Set(Array.isArray(target.exploredIds) ? target.exploredIds : []);
    app.saveProgress();
    app.setLetterStats(target.stats || {});
    app.setUnlockedStickers(target.stickers || []);

    app.renderProfilePill();
    app.updateStarUI(false);
    app.updateMasteryUI();
    app.renderLetterGrid();
    app.renderFocusCard();
    renderProfileSwitcher();
    app.audio.playTing();
  }

  function renderProfileSwitcher() {
    if (!profilesDom.list) return;
    saveCurrentIntoStore();
    const store = loadProfilesStore();
    profilesDom.list.innerHTML = "";
    store.profiles.forEach((p) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `profile-chip ${p.id === store.activeId ? "is-active" : ""}`;
      btn.textContent = `${p.avatar} ${p.name} (${p.stars}⭐)`;
      btn.addEventListener("click", () => switchToProfile(p.id));
      profilesDom.list.appendChild(btn);
    });
  }

  if (profilesDom.openBtn) {
    profilesDom.openBtn.addEventListener("click", () => {
      renderProfileSwitcher();
    });
  }
  if (profilesDom.addBtn) {
    profilesDom.addBtn.addEventListener("click", () => {
      saveCurrentIntoStore();
      const store = loadProfilesStore();
      const num = store.profiles.length + 1;
      const newId = `p${Date.now()}`;
      store.profiles.push({
        id: newId,
        name: `Adik ${num}`,
        avatar: num % 2 === 0 ? "👧" : "👦",
        theme: "storybook",
        acc: "none",
        stars: 0,
        exploredIds: [],
        stats: {},
        stickers: [],
      });
      writeJson(PROFILES_KEY, store);
      switchToProfile(newId);
    });
  }

  /* ------------------------------------------------------------------------
     13. Studio Qari: Auto-Trim Toggle, Single Upload, & .zip Importer
     ------------------------------------------------------------------------ */
  const studioTrimBtn = document.getElementById("studio-trim-toggle");
  const studioImportBtn = document.getElementById("studio-import-zip-btn");
  const studioImportInput = document.getElementById("studio-import-zip-input");
  const studioUploadInput = document.getElementById("studio-upload-single-input");
  let autoTrimEnabled = true;
  let pendingUploadKey = null;
  let pendingUploadLabel = "";

  if (studioTrimBtn) {
    studioTrimBtn.addEventListener("click", () => {
      autoTrimEnabled = !autoTrimEnabled;
      window.IqroPlus.autoTrimEnabled = autoTrimEnabled;
      studioTrimBtn.classList.toggle("is-active", autoTrimEnabled);
      studioTrimBtn.setAttribute("aria-pressed", String(autoTrimEnabled));
      studioTrimBtn.textContent = autoTrimEnabled ? "✂️ Auto-Trim: Aktif" : "✂️ Auto-Trim: Mati";
      app.audio.playTing();
    });
  }

  function triggerSingleUpload(key, label) {
    pendingUploadKey = key;
    pendingUploadLabel = label;
    if (studioUploadInput) {
      studioUploadInput.value = "";
      studioUploadInput.click();
    }
  }

  if (studioUploadInput) {
    studioUploadInput.addEventListener("change", async () => {
      const file = studioUploadInput.files && studioUploadInput.files[0];
      if (!file || !pendingUploadKey) return;
      try {
        await app.saveCustomAudio(pendingUploadKey, file);
        app.setStudioStatus(`File audio untuk ${pendingUploadLabel} berhasil diunggah!`);
        app.audio.playPop();
        app.renderStudioList();
      } catch (_err) {
        app.setStudioStatus("Gagal mengunggah file audio.", true);
      }
    });
  }

  if (studioImportBtn && studioImportInput) {
    studioImportBtn.addEventListener("click", () => {
      studioImportInput.value = "";
      studioImportInput.click();
    });
    studioImportInput.addEventListener("change", async () => {
      const file = studioImportInput.files && studioImportInput.files[0];
      if (!file || !window.IqroZip || typeof window.IqroZip.parseZipBuffer !== "function") return;
      try {
        const buf = await file.arrayBuffer();
        const entries = await window.IqroZip.parseZipBuffer(buf);
        const extMime = {
          mp3: "audio/mpeg",
          wav: "audio/wav",
          ogg: "audio/ogg",
          m4a: "audio/mp4",
          mp4: "audio/mp4",
          webm: "audio/webm",
        };
        let imported = 0;
        for (const entry of entries) {
          const m = entry.name.match(/(?:^|\/)(fathah|kasrah|dhommah|nama|fathatain|kasratain|dhommatain|mad_a|mad_i|mad_u|sukun)\/([a-z_]+)\.(mp3|wav|ogg|m4a|mp4|webm)$/i);
          if (!m) continue;
          const key = `${m[1].toLowerCase()}/${m[2].toLowerCase()}`;
          const mime = extMime[m[3].toLowerCase()] || "audio/webm";
          const blob = new Blob([entry.data], { type: mime });
          await app.saveCustomAudio(key, blob);
          imported += 1;
        }
        app.setStudioStatus(
          imported > 0
            ? `Berhasil mengimpor ${imported} file suara dari ZIP!`
            : "Tidak ada file audio dengan format folder yang cocok di dalam ZIP."
        );
        if (imported > 0) {
          app.audio.playChime();
          app.renderStudioList();
        }
      } catch (_err) {
        app.setStudioStatus("Gagal membaca file ZIP. Pastikan file ZIP valid.", true);
      }
    });
  }

  /* ------------------------------------------------------------------------
     14. Parent Extras: Weekly Report PNG, Backup/Restore JSON, Timer, PWA, FS
     ------------------------------------------------------------------------ */
  const reportBtn = document.getElementById("parent-report-png-btn");
  if (reportBtn) {
    reportBtn.addEventListener("click", () => {
      const c = document.createElement("canvas");
      c.width = 1080;
      c.height = 1080;
      const ctx = c.getContext("2d");
      ctx.fillStyle = "#FFF9F0";
      ctx.fillRect(0, 0, 1080, 1080);
      ctx.strokeStyle = "#F0B849";
      ctx.lineWidth = 22;
      ctx.strokeRect(32, 32, 1016, 1016);

      ctx.textAlign = "center";
      ctx.fillStyle = "#D99B26";
      ctx.font = '700 40px "Fredoka", sans-serif';
      ctx.fillText("LAPORAN BELAJAR IQRO' PLAY", 540, 128);

      ctx.font = '700 100px system-ui, sans-serif';
      ctx.fillText(app.profileState.avatar, 540, 260);
      ctx.fillStyle = "#3E2E20";
      ctx.font = '700 68px "Fredoka", sans-serif';
      ctx.fillText(app.profileState.name, 540, 355);

      const stats = app.getLetterStats();
      const letters = app.getAllLetters();
      let att = 0;
      let cor = 0;
      let mastered = 0;
      letters.forEach((l) => {
        const s = stats[l.id];
        if (s && s.attempts > 0) {
          att += s.attempts;
          cor += s.correct;
          if (s.correct / s.attempts >= 0.8) mastered += 1;
        }
      });
      const avg = att > 0 ? Math.round((cor / att) * 100) : 0;

      const drawBox = (x, label, val, bg, fg) => {
        ctx.fillStyle = bg;
        ctx.fillRect(x, 420, 280, 160);
        ctx.fillStyle = fg;
        ctx.font = '700 58px "Fredoka", sans-serif';
        ctx.fillText(val, x + 140, 500);
        ctx.font = '600 24px "Fredoka", sans-serif';
        ctx.fillText(label, x + 140, 550);
      };
      drawBox(90, "Total Bintang", `⭐ ${app.state.stars}`, "#FFEFC2", "#6B4700");
      drawBox(400, "Huruf Lancar", `${mastered}/28`, "#DDF7EA", "#164F36");
      drawBox(710, "Akurasi", `${avg}%`, "#E0F2FF", "#184E73");

      const weak = app.getWeakLetterIds().slice(0, 4).map((id) => app.LETTER_NAMES[id] || id);
      ctx.fillStyle = "#5A4634";
      ctx.font = '700 32px "Fredoka", sans-serif';
      ctx.fillText(
        weak.length > 0 ? `Perlu dilatih: ${weak.join(", ")}` : "Hebat! Semua huruf yang dicoba lancar!",
        540,
        690
      );
      ctx.font = '600 28px "Fredoka", sans-serif';
      ctx.fillText(`🔥 Streak: ${missionState.streak} hari • ${new Date().toLocaleDateString("id-ID")}`, 540, 770);
      ctx.fillStyle = "#8C7660";
      ctx.font = '600 24px "Fredoka", sans-serif';
      ctx.fillText("Terus semangat belajar Al-Qur'an di rumah!", 540, 960);

      const link = document.createElement("a");
      link.download = `laporan-iqro-${app.profileState.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "anak"}.png`;
      link.href = c.toDataURL("image/png");
      document.body.appendChild(link);
      link.click();
      link.remove();
      app.audio.playChime();
    });
  }

  const backupBtn = document.getElementById("parent-backup-btn");
  const restoreBtn = document.getElementById("parent-restore-btn");
  const restoreInput = document.getElementById("parent-restore-input");
  const BACKUP_KEYS = [
    app.STORAGE_KEY,
    app.PROFILE_KEY,
    app.STATS_KEY,
    app.STICKERS_KEY,
    DAILY_KEY,
    PROFILES_KEY,
    ACC_KEY,
  ];

  if (backupBtn) {
    backupBtn.addEventListener("click", () => {
      saveCurrentIntoStore();
      const payload = { version: 3, exportedAt: new Date().toISOString(), data: {} };
      BACKUP_KEYS.forEach((k) => {
        const v = window.localStorage.getItem(k);
        if (v !== null) payload.data[k] = v;
      });
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `backup-iqro-play-${todayStr()}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      app.audio.playChime();
    });
  }

  if (restoreBtn && restoreInput) {
    restoreBtn.addEventListener("click", () => {
      restoreInput.value = "";
      restoreInput.click();
    });
    restoreInput.addEventListener("change", async () => {
      const file = restoreInput.files && restoreInput.files[0];
      if (!file) return;
      try {
        const parsed = JSON.parse(await file.text());
        if (!parsed || typeof parsed.data !== "object") throw new Error("Format tidak valid");
        Object.entries(parsed.data).forEach(([k, v]) => {
          if (BACKUP_KEYS.includes(k) && typeof v === "string") {
            window.localStorage.setItem(k, v);
          }
        });
        window.location.reload();
      } catch (_err) {
        window.alert("File backup JSON tidak valid.");
      }
    });
  }

  // Screen-time timer
  const stSelect = document.getElementById("screentime-select");
  const stStatus = document.getElementById("screentime-status");
  const sleepOverlay = document.getElementById("sleep-overlay");
  const sleepUnlockBtn = document.getElementById("sleep-unlock-btn");
  let stEndMs = 0;
  let stIntervalId = null;

  function stopScreenTimer() {
    if (stIntervalId !== null) {
      window.clearInterval(stIntervalId);
      stIntervalId = null;
    }
    stEndMs = 0;
    if (stStatus) stStatus.textContent = "";
  }

  function startScreenTimer(minutes) {
    stopScreenTimer();
    if (!minutes || minutes <= 0) {
      writeJson(SCREENTIME_KEY, 0);
      return;
    }
    writeJson(SCREENTIME_KEY, minutes);
    stEndMs = Date.now() + minutes * 60000;
    const tick = () => {
      const left = Math.max(0, Math.ceil((stEndMs - Date.now()) / 1000));
      if (stStatus) {
        const mm = Math.floor(left / 60);
        const ss = String(left % 60).padStart(2, "0");
        stStatus.textContent = `Sisa ${mm}:${ss}`;
      }
      if (left <= 0) {
        stopScreenTimer();
        if (sleepOverlay) sleepOverlay.hidden = false;
      }
    };
    tick();
    stIntervalId = window.setInterval(tick, 1000);
  }

  if (stSelect) {
    const savedMin = Number(readJson(SCREENTIME_KEY, 0)) || 0;
    stSelect.value = String(savedMin);
    stSelect.addEventListener("change", () => startScreenTimer(Number(stSelect.value)));
  }
  if (sleepUnlockBtn) {
    sleepUnlockBtn.addEventListener("click", () => {
      if (sleepOverlay) sleepOverlay.hidden = true;
      app.openParentGate();
    });
  }

  // PWA Install Prompt
  const pwaBtn = document.getElementById("pwa-install-btn");
  let deferredInstallPrompt = null;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    if (pwaBtn) pwaBtn.hidden = false;
  });
  if (pwaBtn) {
    pwaBtn.addEventListener("click", async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice.catch(() => {});
      deferredInstallPrompt = null;
      pwaBtn.hidden = true;
    });
  }

  // Fullscreen toggle
  const fsBtn = document.getElementById("fullscreen-toggle-btn");
  if (fsBtn) {
    fsBtn.addEventListener("click", () => {
      if (document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => {});
      } else {
        document.documentElement.requestFullscreen?.().catch(() => {});
      }
    });
  }

  // Keyboard shortcuts (Desktop quality-of-life)
  window.addEventListener("keydown", (event) => {
    const tag = event.target && event.target.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

    if (event.key === "Escape") {
      ["profile-modal", "rewards-modal", "parent-gate-modal", "parent-modal", "chest-modal", "studio-modal", "makhroj-modal"].forEach((id) => {
        const el = document.getElementById(id);
        if (el && !el.hidden) el.hidden = true;
      });
      return;
    }

    if (app.state.activeMode === "board" && app.state.focusMode) {
      if (event.key === "ArrowRight") {
        document.getElementById("focus-next-btn")?.click();
      } else if (event.key === "ArrowLeft") {
        document.getElementById("focus-prev-btn")?.click();
      } else if (event.key === " ") {
        event.preventDefault();
        document.getElementById("replay-btn")?.click();
      }
    } else if (app.state.activeMode === "trace") {
      if (event.key === "ArrowRight") {
        document.getElementById("trace-next-btn")?.click();
      } else if (event.key === "ArrowLeft") {
        document.getElementById("trace-prev-btn")?.click();
      } else if (event.key === " ") {
        event.preventDefault();
        document.getElementById("trace-listen-btn")?.click();
      }
    }
  });

  /* ------------------------------------------------------------------------
     15. True 3D Interactive Mouth Viewer (Drag 360°, Outside/Inside/Top/X-Ray)
     ------------------------------------------------------------------------ */
  const ORGAN_META = [
    { id: "lips", label: "Dua Bibir" },
    { id: "upper-incisors", label: "Gigi Seri Atas" },
    { id: "lower-incisors", label: "Gigi Seri Bawah" },
    { id: "molars", label: "Gigi Geraham" },
    { id: "tongue-tip", label: "Ujung Lidah" },
    { id: "tongue-mid", label: "Tengah Lidah" },
    { id: "tongue-back", label: "Pangkal Lidah" },
    { id: "tongue-side", label: "Tepi Lidah" },
    { id: "palate", label: "Langit-langit" },
    { id: "nasal", label: "Rongga Hidung" },
    { id: "throat-top", label: "Tenggorokan Atas" },
    { id: "throat-mid", label: "Tenggorokan Tengah" },
    { id: "throat-low", label: "Tenggorokan Bawah" },
  ];

  // 3D coordinates (x: back->front, y: down->up, z: left->right)
  const MOUTH_3D_NODES = [
    // Outer translucent head/cheek shell (shown solidly when X-Ray off)
    { organ: "shell", x: -12, y: 12, z: 0, rx: 66, ry: 72, color: "#F6CEAA", alpha: 0.28, label: "" },
    // Oral cavity backing
    { organ: "cavity", x: -4, y: -4, z: 0, rx: 46, ry: 34, color: "#6E1D2A", alpha: 0.52, label: "" },

    // Throat 3 levels (deep inside back-bottom)
    { organ: "throat-low", x: -42, y: -64, z: 0, rx: 14, ry: 12, color: "#E5A382", label: "T. Bawah" },
    { organ: "throat-mid", x: -44, y: -36, z: 0, rx: 14, ry: 12, color: "#E8A98B", label: "T. Tengah" },
    { organ: "throat-top", x: -40, y: -8, z: 0, rx: 14, ry: 11, color: "#EDB294", label: "T. Atas" },

    // Nasal cavity (top)
    { organ: "nasal", x: 10, y: 42, z: -12, rx: 18, ry: 11, color: "#F39E8C", label: "Hidung" },
    { organ: "nasal", x: 10, y: 42, z: 12, rx: 18, ry: 11, color: "#F39E8C", label: "" },

    // Palate arch
    { organ: "palate", x: -6, y: 20, z: 0, rx: 28, ry: 9, color: "#F49A9A", label: "Langit-langit" },

    // 3D Horseshoe Molars (left & right back upper teeth)
    { organ: "molars", x: 4, y: 9, z: -28, rx: 9, ry: 9, color: "#F8FBFF", label: "Geraham" },
    { organ: "molars", x: 18, y: 9, z: -25, rx: 9, ry: 9, color: "#F8FBFF", label: "" },
    { organ: "molars", x: 4, y: 9, z: 28, rx: 9, ry: 9, color: "#F8FBFF", label: "" },
    { organ: "molars", x: 18, y: 9, z: 25, rx: 9, ry: 9, color: "#F8FBFF", label: "" },

    // Upper Front Incisors (gigi seri atas)
    { organ: "upper-incisors", x: 35, y: 8, z: -9, rx: 8, ry: 10, color: "#FFFFFF", label: "Gigi Atas" },
    { organ: "upper-incisors", x: 35, y: 8, z: 9, rx: 8, ry: 10, color: "#FFFFFF", label: "" },

    // Lower Front Incisors (gigi seri bawah)
    { organ: "lower-incisors", x: 33, y: -15, z: -9, rx: 7, ry: 9, color: "#F1F6FA", label: "Gigi Bawah" },
    { organ: "lower-incisors", x: 33, y: -15, z: 9, rx: 7, ry: 9, color: "#F1F6FA", label: "" },

    // 3D Tongue zones (back, mid, sides, tip)
    { organ: "tongue-back", x: -18, y: -10, z: 0, rx: 16, ry: 11, color: "#E15B69", label: "Pangkal" },
    { organ: "tongue-mid", x: 4, y: -8, z: 0, rx: 16, ry: 10, color: "#EC6E7B", label: "Tengah" },
    { organ: "tongue-side", x: 8, y: -11, z: -20, rx: 13, ry: 7, color: "#DC5563", label: "Tepi" },
    { organ: "tongue-side", x: 8, y: -11, z: 20, rx: 13, ry: 7, color: "#DC5563", label: "" },
    { organ: "tongue-tip", x: 26, y: -7, z: 0, rx: 12, ry: 8, color: "#FF8491", label: "Ujung Lidah" },

    // Outer 3D Lips (upper & lower arc)
    { organ: "lips", x: 49, y: 8, z: -12, rx: 10, ry: 7, color: "#F06E78", label: "Bibir" },
    { organ: "lips", x: 49, y: 9, z: 0, rx: 10, ry: 7, color: "#F06E78", label: "" },
    { organ: "lips", x: 49, y: 8, z: 12, rx: 10, ry: 7, color: "#F06E78", label: "" },
    { organ: "lips", x: 47, y: -15, z: -12, rx: 9, ry: 7, color: "#E55E6B", label: "" },
    { organ: "lips", x: 47, y: -16, z: 0, rx: 10, ry: 7, color: "#E55E6B", label: "" },
    { organ: "lips", x: 47, y: -15, z: 12, rx: 9, ry: 7, color: "#E55E6B", label: "" },
  ];

  const makhrojDom = {
    openImgBtn: document.getElementById("makhroj-map-open-btn"),
    openTextBtn: document.getElementById("makhroj-text-open-btn"),
    modal: document.getElementById("makhroj-modal"),
    closeBtn: document.getElementById("makhroj-close-btn"),
    backdrop: document.querySelector("[data-makhroj-close]"),
    canvas: document.getElementById("mouth-3d-canvas"),
    viewBtns: Array.from(document.querySelectorAll("[data-m3d-view]")),
    xrayBtn: document.getElementById("m3d-xray-btn"),
    prevBtn: document.getElementById("makhroj-prev-btn"),
    nextBtn: document.getElementById("makhroj-next-btn"),
    arabic: document.getElementById("makhroj-detail-arabic"),
    title: document.getElementById("makhroj-detail-title"),
    parts: document.getElementById("makhroj-detail-parts"),
    tip: document.getElementById("makhroj-detail-tip"),
    listenBtn: document.getElementById("makhroj-listen-btn"),
    chips: document.getElementById("makhroj-organ-chips"),
    organLetters: document.getElementById("makhroj-organ-letters"),
  };

  let activeOrganFilter = null;
  const m3dState = {
    yaw: 0.25,
    pitch: -0.1,
    targetYaw: 0.25,
    targetPitch: -0.1,
    xray: true,
    dragging: false,
    lastX: 0,
    lastY: 0,
    rafId: null,
  };

  function project3D(node, yaw, pitch, w, h) {
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);

    // Rotate around Y (yaw)
    const x1 = node.x * cy - node.z * sy;
    const z1 = node.x * sy + node.z * cy;
    // Rotate around X (pitch)
    const y2 = node.y * cp - z1 * sp;
    const z2 = node.y * sp + z1 * cp;

    const fov = 340;
    const depth = fov / (fov - z2 + 120);
    return {
      sx: w * 0.5 + x1 * depth * 2.15,
      sy: h * 0.5 - y2 * depth * 1.95,
      scale: depth * 2.0,
      z: z2,
    };
  }

  function renderMouth3DFrame() {
    const canvas = makhrojDom.canvas;
    if (!canvas || !makhrojDom.modal || makhrojDom.modal.hidden) {
      m3dState.rafId = null;
      return;
    }

    // Smooth camera interpolation toward preset view
    m3dState.yaw += (m3dState.targetYaw - m3dState.yaw) * 0.14;
    m3dState.pitch += (m3dState.targetPitch - m3dState.pitch) * 0.14;

    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    const isNight = document.documentElement.dataset.theme === "night";

    ctx.clearRect(0, 0, w, h);

    const bg = ctx.createLinearGradient(0, 0, 0, h);
    if (isNight) {
      bg.addColorStop(0, "#241d33");
      bg.addColorStop(1, "#182436");
    } else {
      bg.addColorStop(0, "#FFF6E6");
      bg.addColorStop(1, "#E8F4FF");
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle 3D floor grid ring
    ctx.save();
    ctx.strokeStyle = isNight ? "rgba(255,255,255,0.08)" : "rgba(120,88,52,0.12)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(w / 2, h - 24, 155, 16, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    const base = app.findLetterById(app.state.selectedLetterId);
    const activeParts = (base && Array.isArray(base.makhrojParts)) ? base.makhrojParts : [];
    const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.008);

    const projected = MOUTH_3D_NODES.map((node) => ({
      node,
      ...project3D(node, m3dState.yaw, m3dState.pitch, w, h),
    })).sort((a, b) => a.z - b.z);

    projected.forEach(({ node, sx, sy, scale }) => {
      const isShell = node.organ === "shell";
      const isCavity = node.organ === "cavity";
      if (isShell && m3dState.xray) {
        ctx.save();
        ctx.strokeStyle = isNight ? "rgba(255,220,180,0.28)" : "rgba(180,130,86,0.32)";
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.ellipse(sx, sy, node.rx * scale, node.ry * scale, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        return;
      }

      const isLit = !isShell && !isCavity && (activeParts.includes(node.organ) || node.organ === activeOrganFilter);
      const rx = node.rx * scale * (isLit ? 1.08 + pulse * 0.08 : 1);
      const ry = node.ry * scale * (isLit ? 1.08 + pulse * 0.08 : 1);

      ctx.save();
      if (isShell) {
        ctx.globalAlpha = 0.92;
      } else if (isCavity) {
        ctx.globalAlpha = m3dState.xray ? 0.35 : 0.72;
      } else if (isLit) {
        ctx.globalAlpha = 1;
        ctx.shadowColor = "#FF714B";
        ctx.shadowBlur = 16 + pulse * 10;
      } else {
        ctx.globalAlpha = m3dState.xray ? 0.72 : 0.95;
      }

      // 3D specular sphere shading
      const grad = ctx.createRadialGradient(sx - rx * 0.28, sy - ry * 0.32, rx * 0.1, sx, sy, Math.max(rx, ry));
      if (isLit) {
        grad.addColorStop(0, "#FFF2B2");
        grad.addColorStop(0.5, "#FF8A5B");
        grad.addColorStop(1, "#D64526");
      } else {
        grad.addColorStop(0, "#FFFFFF");
        grad.addColorStop(0.28, node.color);
        grad.addColorStop(1, isCavity ? "#3A0D16" : isShell ? "#C9966E" : "rgba(90,60,45,0.65)");
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(sx, sy, Math.max(2, rx), Math.max(2, ry), 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.lineWidth = isLit ? 2.5 : 1.2;
      ctx.strokeStyle = isLit ? "#FFD166" : "rgba(80,50,35,0.28)";
      ctx.stroke();
      ctx.restore();

      if (node.label && (isLit || node.organ === "lips" || node.organ === "upper-incisors" || node.organ === "molars" || node.organ === "tongue-tip")) {
        ctx.save();
        ctx.font = isLit ? '700 13px "Fredoka", sans-serif' : '600 11px "Fredoka", sans-serif';
        ctx.textAlign = "center";
        const ly = sy - ry - 7;
        ctx.fillStyle = isNight ? "rgba(25,20,36,0.78)" : "rgba(255,255,255,0.86)";
        const tw = ctx.measureText(node.label).width + 10;
        ctx.beginPath();
        ctx.roundRect(sx - tw / 2, ly - 12, tw, 17, 8);
        ctx.fill();
        ctx.fillStyle = isLit ? (isNight ? "#FFD166" : "#B5381B") : isNight ? "#E8DCC8" : "#4E3A2A";
        ctx.fillText(node.label, sx, ly + 1);
        ctx.restore();
      }
    });

    m3dState.rafId = window.requestAnimationFrame(renderMouth3DFrame);
  }

  function ensureMouth3DLoop() {
    if (m3dState.rafId === null && makhrojDom.modal && !makhrojDom.modal.hidden) {
      m3dState.rafId = window.requestAnimationFrame(renderMouth3DFrame);
    }
  }

  function setMouth3DView(view) {
    if (view === "outside") {
      m3dState.targetYaw = 1.38;
      m3dState.targetPitch = -0.06;
      m3dState.xray = false;
    } else if (view === "top") {
      m3dState.targetYaw = 0.0;
      m3dState.targetPitch = 1.18;
      m3dState.xray = true;
    } else {
      m3dState.targetYaw = 0.22;
      m3dState.targetPitch = -0.08;
      m3dState.xray = true;
    }
    makhrojDom.viewBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.m3dView === view));
    if (makhrojDom.xrayBtn) {
      makhrojDom.xrayBtn.classList.toggle("is-active", m3dState.xray);
      makhrojDom.xrayBtn.setAttribute("aria-pressed", String(m3dState.xray));
    }
    app.audio.playTing();
  }

  function renderMakhrojModal(letterId = app.state.selectedLetterId) {
    if (!makhrojDom.modal) return;
    const all = app.getAllOrderedLetters();
    const base = app.findLetterById(letterId) || all[0];
    if (!base) return;

    app.state.selectedLetterId = base.id;
    const formatted = app.getFormattedLetter(base);
    const activeParts = Array.isArray(base.makhrojParts) ? base.makhrojParts : [];

    if (makhrojDom.arabic) makhrojDom.arabic.textContent = formatted.arabic;
    if (makhrojDom.title) {
      makhrojDom.title.textContent = `${formatted.sound} • ${app.LETTER_NAMES[base.id] || base.sound}`;
    }
    if (makhrojDom.parts) {
      const partNames = activeParts
        .map((pid) => ORGAN_META.find((o) => o.id === pid)?.label)
        .filter(Boolean);
      makhrojDom.parts.textContent = partNames.join(" + ") || "Rongga Mulut";
    }
    if (makhrojDom.tip) makhrojDom.tip.textContent = base.makhrojTip || "";

    if (makhrojDom.listenBtn) {
      const hasAudio = app.hasAudioForLetter(base.id, app.state.harakat);
      makhrojDom.listenBtn.textContent = hasAudio
        ? "🔊 Dengar Bunyi Huruf"
        : "🔇 Mode Visual (Belum Ada Suara)";
      makhrojDom.listenBtn.classList.toggle("is-silent", !hasAudio);
    }

    if (makhrojDom.chips) {
      makhrojDom.chips.innerHTML = "";
      ORGAN_META.forEach((org) => {
        const btn = document.createElement("button");
        btn.type = "button";
        const isMatch = activeParts.includes(org.id) || activeOrganFilter === org.id;
        btn.className = `makhroj-chip ${activeOrganFilter === org.id ? "is-picked" : isMatch ? "is-lit" : ""}`;
        btn.textContent = org.label;
        btn.addEventListener("click", () => {
          activeOrganFilter = activeOrganFilter === org.id ? null : org.id;
          app.audio.playTing();
          renderMakhrojModal(app.state.selectedLetterId);
        });
        makhrojDom.chips.appendChild(btn);
      });
    }

    if (makhrojDom.organLetters) {
      makhrojDom.organLetters.innerHTML = "";
      const targetOrg = activeOrganFilter || activeParts[0];
      if (targetOrg) {
        const orgLabel = ORGAN_META.find((o) => o.id === targetOrg)?.label || targetOrg;
        const matching = all.filter((l) => Array.isArray(l.makhrojParts) && l.makhrojParts.includes(targetOrg));
        if (matching.length > 0) {
          const cap = document.createElement("span");
          cap.className = "makhroj-organ-cap";
          cap.textContent = `Huruf dari ${orgLabel}:`;
          makhrojDom.organLetters.appendChild(cap);
          matching.forEach((l) => {
            const fl = app.getFormattedLetter(l);
            const b = document.createElement("button");
            b.type = "button";
            b.className = `makhroj-letter-pill ${l.id === base.id ? "is-active" : ""}`;
            b.innerHTML = `<span lang="ar" dir="rtl">${fl.arabic}</span> <small>${fl.sound}</small>`;
            b.addEventListener("click", () => {
              activeOrganFilter = null;
              app.audio.unlockAudio();
              app.audio.playPop();
              app.audio.speakArabic(fl);
              renderMakhrojModal(l.id);
              app.updateActiveBanner(l);
            });
            makhrojDom.organLetters.appendChild(b);
          });
        }
      }
    }
    ensureMouth3DLoop();
  }

  function openMakhrojModal() {
    if (!makhrojDom.modal) return;
    activeOrganFilter = null;
    makhrojDom.modal.hidden = false;
    setMouth3DView("inside");
    renderMakhrojModal(app.state.selectedLetterId);
    ensureMouth3DLoop();
  }

  if (makhrojDom.openImgBtn) makhrojDom.openImgBtn.addEventListener("click", openMakhrojModal);
  if (makhrojDom.openTextBtn) makhrojDom.openTextBtn.addEventListener("click", openMakhrojModal);
  if (makhrojDom.closeBtn) makhrojDom.closeBtn.addEventListener("click", () => { makhrojDom.modal.hidden = true; });
  if (makhrojDom.backdrop) makhrojDom.backdrop.addEventListener("click", () => { makhrojDom.modal.hidden = true; });

  makhrojDom.viewBtns.forEach((btn) => {
    btn.addEventListener("click", () => setMouth3DView(btn.dataset.m3dView));
  });
  if (makhrojDom.xrayBtn) {
    makhrojDom.xrayBtn.addEventListener("click", () => {
      m3dState.xray = !m3dState.xray;
      makhrojDom.xrayBtn.classList.toggle("is-active", m3dState.xray);
      makhrojDom.xrayBtn.setAttribute("aria-pressed", String(m3dState.xray));
      app.audio.playTing();
    });
  }

  if (makhrojDom.canvas) {
    makhrojDom.canvas.addEventListener("pointerdown", (e) => {
      m3dState.dragging = true;
      m3dState.lastX = e.clientX;
      m3dState.lastY = e.clientY;
      makhrojDom.canvas.setPointerCapture?.(e.pointerId);
    });
    makhrojDom.canvas.addEventListener("pointermove", (e) => {
      if (!m3dState.dragging) return;
      const dx = e.clientX - m3dState.lastX;
      const dy = e.clientY - m3dState.lastY;
      m3dState.lastX = e.clientX;
      m3dState.lastY = e.clientY;
      m3dState.targetYaw += dx * 0.012;
      m3dState.targetPitch = Math.max(-1.2, Math.min(1.3, m3dState.targetPitch + dy * 0.01));
    });
    const stopDrag = () => { m3dState.dragging = false; };
    makhrojDom.canvas.addEventListener("pointerup", stopDrag);
    makhrojDom.canvas.addEventListener("pointercancel", stopDrag);
  }

  const stepMakhrojLetter = (delta) => {
    const all = app.getAllOrderedLetters();
    const cur = all.findIndex((l) => l.id === app.state.selectedLetterId);
    const next = all[((cur < 0 ? 0 : cur) + delta + all.length) % all.length];
    activeOrganFilter = null;
    app.audio.unlockAudio();
    app.audio.playPop();
    app.audio.speakArabic(app.getFormattedLetter(next));
    renderMakhrojModal(next.id);
    app.updateActiveBanner(next);
  };
  if (makhrojDom.prevBtn) makhrojDom.prevBtn.addEventListener("click", () => stepMakhrojLetter(-1));
  if (makhrojDom.nextBtn) makhrojDom.nextBtn.addEventListener("click", () => stepMakhrojLetter(1));
  if (makhrojDom.listenBtn) {
    makhrojDom.listenBtn.addEventListener("click", () => {
      const base = app.findLetterById(app.state.selectedLetterId);
      if (!base) return;
      app.audio.unlockAudio();
      app.audio.speakArabic(app.getFormattedLetter(base));
    });
  }

  // Lock background page scroll automatically whenever any modal is open
  // Uses fixed-position body freeze so iOS/Android cannot scroll the page behind modals
  const modalIds = ["studio-modal", "profile-modal", "rewards-modal", "parent-gate-modal", "parent-modal", "chest-modal", "makhroj-modal"];
  let isModalLocked = false;
  let savedScrollY = 0;

  function syncModalBodyLock() {
    const anyOpen = modalIds.some((id) => {
      const el = document.getElementById(id);
      return el && !el.hidden;
    });
    if (anyOpen && !isModalLocked) {
      savedScrollY = window.scrollY || document.documentElement.scrollTop || 0;
      document.documentElement.classList.add("has-modal-open");
      document.body.classList.add("has-modal-open");
      document.body.style.position = "fixed";
      document.body.style.top = `-${savedScrollY}px`;
      document.body.style.left = "0";
      document.body.style.right = "0";
      document.body.style.width = "100%";
      document.body.style.overflow = "hidden";
      isModalLocked = true;
    } else if (!anyOpen && isModalLocked) {
      document.documentElement.classList.remove("has-modal-open");
      document.body.classList.remove("has-modal-open");
      document.body.style.position = "";
      document.body.style.top = "";
      document.body.style.left = "";
      document.body.style.right = "";
      document.body.style.width = "";
      document.body.style.overflow = "";
      isModalLocked = false;
      try {
        window.scrollTo({ top: savedScrollY, behavior: "instant" });
      } catch {
        window.scrollTo(0, savedScrollY);
      }
    }
  }
  const modalObserver = new MutationObserver(syncModalBodyLock);
  modalIds.forEach((id) => {
    const el = document.getElementById(id);
    if (el) modalObserver.observe(el, { attributes: true, attributeFilter: ["hidden"] });
  });
  syncModalBodyLock();

  // Prevent scroll chaining / background touch scroll on open modals
  const INNER_SCROLL_SEL = ".studio-list, .studio-modes-adv, .parent-scroll, .rewards-scroll, .makhroj-3d-scroll";
  modalIds.forEach((id) => {
    const modalEl = document.getElementById(id);
    if (!modalEl) return;
    modalEl.addEventListener(
      "touchmove",
      (event) => {
        if (event.target.closest("#mouth-3d-canvas")) return;
        const scroller = event.target.closest(INNER_SCROLL_SEL);
        if (!scroller) {
          event.preventDefault();
          return;
        }
        const canScrollX = scroller.scrollWidth > scroller.clientWidth + 1;
        const canScrollY = scroller.scrollHeight > scroller.clientHeight + 1;
        if (!canScrollX && !canScrollY) {
          event.preventDefault();
        }
      },
      { passive: false }
    );
    modalEl.addEventListener(
      "wheel",
      (event) => {
        if (event.target.closest(".makhroj-3d-stage")) {
          event.preventDefault();
          return;
        }
        const scroller = event.target.closest(INNER_SCROLL_SEL);
        if (!scroller) {
          event.preventDefault();
          return;
        }
        const atTop = scroller.scrollTop <= 0;
        const atBottom = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1;
        const scrollingVertical = Math.abs(event.deltaY) >= Math.abs(event.deltaX);
        if (scrollingVertical && scroller.scrollHeight <= scroller.clientHeight + 1) {
          if (!scroller.classList.contains("studio-modes-adv")) {
            event.preventDefault();
          }
          return;
        }
        if (scrollingVertical && ((event.deltaY < 0 && atTop) || (event.deltaY > 0 && atBottom))) {
          event.preventDefault();
        }
      },
      { passive: false }
    );
  });

  // Translate vertical mouse wheel to smooth horizontal scroll on Studio adv modes
  const studioAdvRow = document.querySelector(".studio-modes-adv");
  if (studioAdvRow) {
    studioAdvRow.addEventListener(
      "wheel",
      (event) => {
        if (Math.abs(event.deltaY) > Math.abs(event.deltaX) && studioAdvRow.scrollWidth > studioAdvRow.clientWidth) {
          event.preventDefault();
          studioAdvRow.scrollLeft += event.deltaY;
        }
      },
      { passive: false }
    );
  }

  // Expose hooks to app.js
  window.IqroPlus = {
    autoTrimEnabled,
    recordMission,
    pulseMadMetronome,
    queueTreasureChest,
    triggerSingleUpload,
    onHarakatChange(harakatId) {
      syncMadMetronomeVisibility(harakatId);
      if (app.state.activeMode === "words") renderWord();
    },
    onModeChange(mode) {
      if (mode !== "board") stopKaraoke();
      if (mode === "words") renderWord();
      if (mode === "duel") setupDuelRound();
      if (mode === "map") renderAdventureMap();
      if (mode === "board") syncMadMetronomeVisibility(app.state.harakat);
    },
  };

  // Init
  applyMascotAcc(activeAcc);
  loadDailyMission();
  syncMadMetronomeVisibility(app.state.harakat);
  renderWord();
  renderAdventureMap();
  if (origOpenRewards) {
    // Ensure accessories grid renders if rewards modal is opened via any trigger
    renderMascotAccGrid();
  }
})();
