"""Generate neural Arabic Hijaiyah makhroj MP3 clips using edge-tts.

Creates 84 clips (28 letters x 3 harakat: fathah, kasrah, dhommah) under:
  assets/audio/{harakat}/{id}.mp3

Usage:
  uv run --with edge-tts python scripts/generate_audio.py
  uv run --with edge-tts python scripts/generate_audio.py --force
"""

import argparse
import asyncio
import sys
from pathlib import Path

import edge_tts

VOICE = "ar-SA-HamedNeural"
RATE = "-15%"
CONCURRENCY = 4
MAX_RETRIES = 3
MIN_BYTES = 500

OUT_DIR = Path(__file__).resolve().parent.parent / "assets" / "audio"

HARAKAT = {
    "fathah": "\u064E",
    "kasrah": "\u0650",
    "dhommah": "\u064F",
}

# All 28 Hijaiyah letter IDs matching FAMILIES in app.js
# Exact diacritics ensure distinct makhroj (ح/ه, ث/س/ص, ذ/ز/ظ, د/ض, ت/ط, أ/ع, غ/خ, ك/ق)
LETTERS = [
    ("alif", {"fathah": "أَ", "kasrah": "إِ", "dhommah": "أُ"}),
    ("ba", "ب"),
    ("ta", "ت"),
    ("tsa", "ث"),
    ("ja", "ج"),
    ("ha", "ح"),
    ("kho", "خ"),
    ("da", "د"),
    ("dza", "ذ"),
    ("ro", "ر"),
    ("za", "ز"),
    ("sa", "س"),
    ("sya", "ش"),
    ("sho", "ص"),
    ("dho", "ض"),
    ("tho", "ط"),
    ("zho", "ظ"),
    ("ain", "ع"),
    ("gho", "غ"),
    ("fa", "ف"),
    ("qo", "ق"),
    ("ka", "ك"),
    ("la", "ل"),
    ("ma", "م"),
    ("na", "ن"),
    ("wa", "و"),
    ("ha_besar", "ه"),
    ("ya", "ي"),
]


def get_text(spec, harakat_id: str) -> str:
    if isinstance(spec, dict):
        return spec[harakat_id]
    return f"{spec}{HARAKAT[harakat_id]}"


async def generate_one(
    sem: asyncio.Semaphore,
    letter_id: str,
    harakat_id: str,
    text: str,
    force: bool,
) -> tuple[bool, Path, str]:
    target = OUT_DIR / harakat_id / f"{letter_id}.mp3"
    target.parent.mkdir(parents=True, exist_ok=True)

    if not force and target.exists() and target.stat().st_size >= MIN_BYTES:
        return True, target, "skipped"

    async with sem:
        last_err = ""
        for attempt in range(1, MAX_RETRIES + 1):
            try:
                communicate = edge_tts.Communicate(text=text, voice=VOICE, rate=RATE)
                await communicate.save(str(target))
                if target.exists() and target.stat().st_size >= MIN_BYTES:
                    return True, target, f"ok ({target.stat().st_size} B)"
                last_err = f"output too small ({target.stat().st_size if target.exists() else 0} B)"
            except Exception as exc:
                last_err = str(exc)
            if attempt < MAX_RETRIES:
                await asyncio.sleep(0.8 * attempt)
        return False, target, f"FAILED after {MAX_RETRIES} tries: {last_err}"


async def main(force: bool) -> int:
    sem = asyncio.Semaphore(CONCURRENCY)
    tasks = []
    for harakat_id in HARAKAT:
        for letter_id, spec in LETTERS:
            text = get_text(spec, harakat_id)
            tasks.append(generate_one(sem, letter_id, harakat_id, text, force))

    results = await asyncio.gather(*tasks)

    ok_count = 0
    failed = []
    total_bytes = 0
    for success, path, status in results:
        if success:
            ok_count += 1
            total_bytes += path.stat().st_size
            print(f"[OK] {path.relative_to(OUT_DIR.parent.parent)} - {status}")
        else:
            failed.append((path, status))
            print(f"[ERR] {path.relative_to(OUT_DIR.parent.parent)} - {status}", file=sys.stderr)

    # Verify all 84 expected files exist and meet minimum size
    expected = len(HARAKAT) * len(LETTERS)
    total_kb = total_bytes / 1024
    total_mb = total_bytes / (1024 * 1024)
    print(f"\nSummary: {ok_count}/{expected} files ready, total size: {total_kb:.1f} KB ({total_mb:.2f} MB)")

    if failed or ok_count != expected:
        print(f"Error: {len(failed)} file(s) failed.", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Generate Hijaiyah MP3 clips with edge-tts.")
    parser.add_argument("--force", action="store_true", help="Regenerate existing MP3 files.")
    args = parser.parse_args()
    raise SystemExit(asyncio.run(main(force=args.force)))
