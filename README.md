# Papan Bunyi Hijaiyah

A lightweight, child-friendly Arabic Hijaiyah & Iqro' learning web app built with vanilla HTML5, CSS3, and modern JavaScript (ES6+). No build step, frameworks, or external JS libraries required.

## Features

- **Papan Bunyi Kembar (Mode 1):** Explore all 28 Hijaiyah letters grouped into 10 twin-shape families with bouncy pastel cards, child-friendly makhroj tips, and a smooth scrollbar-free family carousel.
- **Sulap Titik (Mode 2):** Interactive dot-placement game to practice twin letters (above/below dots) with instant feedback, confetti burst, and star progress.
- **Kereta Iqro' (Mode 3):** Right-to-left (RTL) 3-car syllable train with randomizer ("Acak Kereta"), playful steam whistle, and sequential audio playback.
- **Tebak Suara (Mode 4):** Ear-training quiz focusing on commonly confused makhroj groups with instant makhroj tips on correct answers.
- **Harakat & Nama Huruf Switcher:** Toggle between **Fathah (a)**, **Kasrah (i)**, **Dhommah (u)**, and **Nama** (letter names) across Modes 1, 3, and 4.
- **Real Human & Qari Audio Engine:** Pre-processed lightweight mono MP3 recordings (`assets/audio/{fathah,kasrah,dhommah,nama}/`) with Web Speech API fallback and a global mute toggle.
- **Persistent Progress:** Tracks mastered letters (`X/28 huruf`) and total stars in `localStorage` with a parent reset button.

## Audio Credits

- **Fathah, Kasrah, and Dhommah human recordings:** [raxupu/mongadi](https://github.com/raxupu/mongadi)
- **Qari letter-name recordings (`Nama`):** [RochTools/Noorani-Qaida-Audio](https://github.com/RochTools/Noorani-Qaida-Audio)

## Run Locally

Serve the folder with any static server (recommended so audio clips load cleanly):

```bash
npx serve .
```

## Regenerate Audio Assets

Requires Python 3 and `ffmpeg` / `ffprobe` on `PATH`:

```bash
python scripts/fetch_human_audio.py
```

## Deploy

Ready for zero-config static deployment on Vercel:

```bash
vercel --prod
```
