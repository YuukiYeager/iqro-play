# Papan Bunyi Hijaiyah

A lightweight, child-friendly Arabic Hijaiyah & Iqro' learning web app built with vanilla HTML5, CSS3, and modern JavaScript (ES6+). No build step, frameworks, or external audio libraries required.

## Features

- **Papan Bunyi Kembar (Mode 1):** Explore Hijaiyah letter families with bouncy animations, pastel cards, and fathah pronunciation via Web Speech API (`ar-SA`) plus tactile Web Audio API sound effects.
- **Sulap Titik (Mode 2):** Interactive dot-placement game to practice twin letters (above/below dots) with instant feedback, confetti burst, and star progress.
- **Kereta Iqro' (Mode 3):** Right-to-left (RTL) 3-car syllable train to arrange letters and play them sequentially.
- **Zero-MP3 Audio Engine:** Synthesized UI sounds and Arabic TTS with a global mute toggle and graceful fallback.

## Run Locally

Open `index.html` directly in your browser, or serve the folder with any static server:

```bash
npx serve .
```

## Deploy

Ready for zero-config static deployment on Vercel:

```bash
vercel --prod
```
