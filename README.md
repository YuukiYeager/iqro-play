# Iqro' Play — Papan Bunyi Hijaiyah

A lightweight, child-friendly Arabic Hijaiyah & Iqro' learning web app built with **100% vanilla HTML5, CSS3, ES6 JavaScript, Canvas, Inline SVG, and Service Worker**. Zero frameworks, zero npm build steps, and full offline PWA support.

## Features

- **Papan Bunyi Kembar (Mode 1):** Explore all 28 Hijaiyah letters in 10 twin-shape families with bouncy pastel cards, inline SVG makhroj zone highlights, child-friendly makhroj tips, **A/B Makhroj Comparator (`⚖️ Bandingkan Kembar`)**, playback speed toggle (`🐇 1.0x` / `🐢 0.78x`), and a smooth scrollbar-free family carousel.
- **Sulap Titik (Mode 2):** Interactive dot-placement game to practice twin letters (above/below dots) with instant feedback, confetti burst, and star progress.
- **Kereta Iqro' (Mode 3):** Right-to-left (RTL) 3-car syllable train with randomizer (`🎲 Acak Kereta`), live **Bentuk Sambung (Iqro' 2)** connected-form preview, playful steam whistle, and sequential audio playback.
- **Tebak Suara (Mode 4):** Ear-training quiz focusing on commonly confused makhroj groups, plus weak-letter drill mode launched from the Parent Dashboard.
- **Tulis Huruf (Mode 5):** Interactive HTML5 Canvas tracing pad with dotted Arabic guides, 4 pastel crayons, RTL start cue, and star rewards.
- **Bentuk Sambung (Mode 6):** Iqro' Jilid 2 bridge showing positional Arabic ZWJ forms (**Tunggal**, **Awal**, **Tengah**, **Akhir**), non-connecting **Huruf Pemisah** badges, and an interactive recognition mini-drill.
- **Main (Mode 7):** Two stress-free mini-games — **🎈 Balon Huruf** (audio reflex pop) and **🃏 Kartu Memori Bunyi** (3×4 3D flip match in *Sama Huruf* & *Sambung* modes).
- **Harakat & Level Lanjutan Switcher:** Toggle between **Fathah (a)**, **Kasrah (i)**, **Dhommah (u)**, **Nama**, plus unlockable **Tanwin**, **Mad Thabi'i (2×)**, and **Tes Makhroj Sukun**.
- **Hadiah, Profil & Sertifikat:** Editable child profile (avatar + name), **12-sticker album**, **3 unlockable pastel themes** (*Buku Cerita*, *Taman Mint*, *Bintang Senja*), and a downloadable **Canvas PNG Iqro' Certificate**.
- **Laporan Orang Tua (`📊`):** 28-letter RTL mastery heatmap (Green ≥80%, Yellow = Perlu Latihan, Grey = Belum Dicoba) with a **`🎯 Latih Huruf yang Masih Sulit`** shortcut.
- **Studio Qari (`🎙️`):** Browser-based audio auditor & rapid batch recorder with live mic level meter, `IndexedDB` overrides, and a zero-dependency **`.zip` pack exporter** (`js/zip.js`).
- **Offline PWA:** Installable web app (`manifest.json`) with cache-first Service Worker (`sw.js`) for core assets and `assets/audio/*.mp3`.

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
