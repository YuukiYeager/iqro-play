# Iqro' Play — Papan Bunyi Hijaiyah

A lightweight, child-friendly Arabic Hijaiyah & Iqro' learning web app built with **100% vanilla HTML5, CSS3, ES6 JavaScript, Canvas, Inline SVG, and Service Worker**. Zero frameworks, zero npm build steps, and full offline PWA support.

## Features

- **4-Tab Child-Friendly Navigation:** Fixed bottom bar on mobile (`< 768px`) and clean top bar on tablet/desktop (`max-width: 1100px`): **Belajar**, **Baca**, **Tulis**, and **Main**.
- **Belajar (Papan Bunyi & Mode Fokus):** Explore all 28 Hijaiyah letters in 10 twin-shape families across **Fathah (a)**, **Kasrah (i)**, **Dhommah (u)**, and **Nama** (100% real human/Qari recordings, zero robotic TTS fallback). Includes inline SVG makhroj highlights, **A/B Makhroj Comparator (`⚖️ Bandingkan Kembar`)**, and a **`Grid / Fokus`** toggle with large swipeable flashcards.
- **Baca (`Kereta Iqro'` & `Bentuk Sambung`):** Right-to-left (RTL) 3-car syllable train with randomizer (`🎲 Acak Kereta`), live connected preview, steam whistle, and positional Arabic ZWJ forms (**Tunggal**, **Awal**, **Tengah**, **Akhir**) with recognition mini-drill.
- **Tulis (`Tulis Huruf`):** Interactive HTML5 Canvas tracing pad with dotted Arabic guides, 4 pastel crayons, RTL start cue, and star rewards.
- **Main (Mini-Games Hub):** **👂 Tebak Suara** (makhroj ear-training), **✨ Sulap Titik** (dot placement), **🫧 Gelembung Huruf** (glossy bubble pop with active harakat switcher and gentle wobble feedback), and **🃏 Kartu Memori Bunyi** (3×4 3D flip match).
- **Buku Stiker Harta Karun & Sertifikat:** Tap the ⭐ star pill to open **12 badge-style illustrated stickers** (persisted in `localStorage`), **3 unlockable pastel themes**, editable child profile, and downloadable **Canvas PNG Certificate**.
- **Maskot Pendamping Interaktif:** Lightweight inline SVG owl mascot that jumps and cheers on correct answers and gently encourages on retries without blocking buttons.
- **Menu Orang Tua (`🔒` Parent Gate):** Protected by a math challenge or 1.5s hold button, containing the 28-letter mastery heatmap, playback speed toggle (`🐇 1.0x` / `🐢 0.78x`), **Reset Progres**, and **Studio Qari** (`▶ Cek` / `🎙️ Ganti Suara`, rapid batch recorder, `IndexedDB` overrides, and `.zip` exporter).
- **Offline PWA:** Installable web app (`manifest.json`) with cache-first Service Worker (`sw.js`, `iqro-play-v2`) for core assets and `assets/audio/*.mp3`.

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
