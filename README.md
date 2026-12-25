# Iqro' Play — Papan Bunyi Hijaiyah

A lightweight, child-friendly Arabic Hijaiyah & Iqro' learning web app built with **100% vanilla HTML5, CSS3, ES6 JavaScript, Canvas, Inline SVG, and Service Worker**. Zero frameworks, zero npm build steps, and full offline PWA support.

## Features

- **4-Tab Child-Friendly Navigation:** Fixed bottom bar on mobile (`< 768px`) and clean top bar on tablet/desktop (`max-width: 1100px`): **Belajar**, **Baca**, **Tulis**, and **Main**.
- **Belajar (Papan Bunyi, Mode Fokus, Karaoke & Misi):** All 28 Hijaiyah letters across **Fathah**, **Kasrah**, **Dhommah**, **Nama** (pure human/Qari MP3s), plus visual-first **⭐ Lanjutan** (**Tanwin**, **Mad 2×** with 2-beat metronome, **Sukun** — clearly badged `🔇 Visual` when unrecorded), **`Grid / Fokus`** swipeable flashcards, **🎵 Alif–Ya** auto-play karaoke, **🎤 Tirukan**, **🔥 Api Semangat Streak & Misi Harian**, and **⚖️ Bandingkan Kembar**.
- **Interactive Mouth Anatomy Map (`👄 Peta Denah Mulut`):** Tap the vocal-tract preview or link to open a clean anatomical cross-section SVG showing exact **upper/lower incisors (`gigi seri`), molars (`geraham`), lips, tongue regions, palate, nasal cavity (`khaisyum`), and 3-level throat** with clickable organ filters and concise kid-friendly Tajwid tips for all 28 letters.
- **Baca (`Kereta Iqro'`, `Bentuk Sambung`, `Kata Iqro'`):** RTL 3-car syllable train with **🎧 Mode Dikte**, positional Arabic ZWJ forms (**Tunggal/Awal/Tengah/Akhir**), and **18 curated real Iqro' 2–3 words** with syllable-by-syllable playback.
- **Tulis (`Tulis Huruf`):** HTML5 Canvas tracing pad with dotted Arabic guides, **🌈 kuas pelangi**, **✨ Contoh** RTL guide dot, coverage check, and **💾 Simpan PNG**.
- **Main (Mini-Games & Peta):** **👂 Tebak Suara**, **✨ Sulap Titik**, **🫧 Gelembung Huruf**, **🃏 Kartu Memori**, **⚔️ Duel 2 Pemain** (split-screen with top flip), and **🗺️ Peta Petualangan Iqro'** (10 family islands).
- **Buku Stiker Harta Karun, Peti & Multi-Profil:** Tap ⭐ for **12 badge stickers** (with animated **🎁 Peti Harta Karun** reveal), **🦉 Aksesoris Maskot**, **4 Themes** including **🌙 Ngaji Malam**, **Multi-Profil Anak** (Adik & Kakak), and downloadable **Canvas PNG Certificate**.
- **Menu Orang Tua (`🔒` Parent Gate):** Protected by math challenge or 1.5s hold; includes 28-letter heatmap, speed toggle (`1.0x / 0.78x`), **⏰ Istirahat Mata** timer, **📤 Kartu Laporan PNG**, **💾 Backup / 📥 Pulihkan `.json`**, **📲 PWA Install**, **Fullscreen**, and **Studio Qari** (all 11 modes × 28 letters, **Auto-Trim silence**, **`📁 Unggah`**, **`.zip` import/export**, and `IndexedDB` persistence).
- **Offline PWA:** Installable web app (`manifest.json`) with cache-first Service Worker (`sw.js`, `iqro-play-v4`).

## Audio Credits

- **Fathah, Kasrah, and Dhommah human recordings:** [raxupu/mongadi](https://github.com/raxupu/mongadi)
- **Qari letter-name recordings (`Nama`):** [RochTools/Noorani-Qaida-Audio](https://github.com/RochTools/Noorani-Qaida-Audio)

## Run Locally

Serve the folder with any static server (so Service Worker & audio clips load cleanly):

```bash
npx serve .
```

## Replacing or Recording Custom Qari Audio

1. **In the browser (`🎙️ Studio Qari`):** Open the Studio Qari modal, enable **⚡ Rekam Cepat** to record letters back-to-back, and click **📦 Ekspor Paket Audio (.zip)**.
2. **Convert exported `.webm` pack to normalized MP3s** (requires Python 3 + `ffmpeg`):

```bash
python scripts/convert_pack.py iqro-play-custom-audio.zip
```

3. **Slice a single long Qari recording into numbered clips + HTML review sheet:**

```bash
python scripts/slice_qari_audio.py path/to/recording.mp3 --out-dir review_clips
```

4. **Re-fetch & verify the default human audio bundle:**

```bash
python scripts/fetch_human_audio.py --verify-only
```

## Deploy

Ready for zero-config static deployment on Vercel:

```bash
vercel --prod
```
