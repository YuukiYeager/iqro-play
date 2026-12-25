"""Slice a local Qari recording (MP3/WAV/M4A) into numbered clips by silence.

Generates:
  <out-dir>/clips/001.mp3, 002.mp3, ...
  <out-dir>/index.html  (interactive review sheet to listen & generate copy commands)

Usage:
  python scripts/slice_qari_audio.py path/to/lesson4.mp3
  python scripts/slice_qari_audio.py path/to/lesson4.wav --out-dir review_clips --noise -35dB --min-silence 0.35
"""

import argparse
import html
import re
import subprocess
import sys
from pathlib import Path

SILENCE_START_RE = re.compile(r"silence_start:\s*([0-9.]+)")
SILENCE_END_RE = re.compile(r"silence_end:\s*([0-9.]+)")

LETTER_IDS = [
    ("alif", "ا Alif"), ("ba", "ب Ba"), ("ta", "ت Ta"), ("tsa", "ث Tsa"),
    ("ja", "ج Jim"), ("ha", "ح Ha'"), ("kho", "خ Kho'"), ("da", "د Dal"),
    ("dza", "ذ Dzal"), ("ro", "ر Ro'"), ("za", "ز Zai"), ("sa", "س Sin"),
    ("sya", "ش Syin"), ("sho", "ص Shod"), ("dho", "ض Dhod"), ("tho", "ط Tho'"),
    ("zho", "ظ Zho'"), ("ain", "ع 'Ain"), ("gho", "غ Ghoin"), ("fa", "ف Fa'"),
    ("qo", "ق Qof"), ("ka", "ك Kaf"), ("la", "ل Lam"), ("ma", "م Mim"),
    ("na", "ن Nun"), ("wa", "و Waw"), ("ha_besar", "ه Ha"), ("ya", "ي Ya'"),
]


def probe_duration(path: Path) -> float:
    proc = subprocess.run(
        [
            "ffprobe", "-v", "error",
            "-show_entries", "format=duration",
            "-of", "default=noprint_wrappers=1:nokey=1",
            str(path),
        ],
        capture_output=True, text=True, check=False,
    )
    if proc.returncode != 0:
        raise RuntimeError(f"ffprobe failed: {proc.stderr.strip()}")
    return float(proc.stdout.strip())


def detect_speech_segments(
    src: Path, total_dur: float, noise: str, min_silence: float, min_clip: float, pad: float
) -> list[tuple[float, float]]:
    proc = subprocess.run(
        [
            "ffmpeg", "-hide_banner", "-nostats",
            "-i", str(src),
            "-af", f"silencedetect=noise={noise}:d={min_silence}",
            "-f", "null", "-",
        ],
        capture_output=True, text=True, check=False,
    )
    log = proc.stderr

    silences = []
    cur_start = None
    for line in log.splitlines():
        m_start = SILENCE_START_RE.search(line)
        if m_start:
            cur_start = float(m_start.group(1))
            continue
        m_end = SILENCE_END_RE.search(line)
        if m_end:
            s_end = float(m_end.group(1))
            s_start = 0.0 if cur_start is None else cur_start
            silences.append((s_start, s_end))
            cur_start = None

    if cur_start is not None:
        silences.append((cur_start, total_dur))

    segments = []
    cursor = 0.0
    for s_start, s_end in silences:
        if s_start - cursor >= min_clip:
            seg_start = max(0.0, cursor - pad)
            seg_end = min(total_dur, s_start + pad)
            segments.append((seg_start, seg_end))
        cursor = max(cursor, s_end)

    if total_dur - cursor >= min_clip:
        segments.append((max(0.0, cursor - pad), total_dur))

    return segments


def slice_clip(src: Path, dst: Path, start: float, end: float) -> tuple[bool, int, float]:
    dur = max(0.05, end - start)
    proc = subprocess.run(
        [
            "ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
            "-ss", f"{start:.3f}",
            "-t", f"{dur:.3f}",
            "-i", str(src),
            "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
            "-ac", "1", "-ar", "24000",
            "-c:a", "libmp3lame", "-b:a", "48k",
            str(dst),
        ],
        capture_output=True, text=True, check=False,
    )
    if proc.returncode != 0:
        return False, 0, 0.0
    size = dst.stat().st_size if dst.exists() else 0
    return size >= 300, size, dur


def write_review_html(out_dir: Path, src_name: str, clips: list[dict]) -> Path:
    options_html = '<option value="">-- lewati --</option>' + "".join(
        f'<option value="{lid}">{html.escape(label)} ({lid})</option>' for lid, label in LETTER_IDS
    )
    rows_html = []
    for c in clips:
        rows_html.append(
            f"""
      <div class="row" data-clip="{c['file']}">
        <span class="num">{c['index']:03d}</span>
        <span class="meta">{c['start']:.2f}s–{c['end']:.2f}s ({c['dur']:.2f}s)</span>
        <audio controls preload="none" src="clips/{c['file']}"></audio>
        <select class="sel-mode" aria-label="Kategori {c['file']}">
          <option value="fathah">fathah</option>
          <option value="kasrah">kasrah</option>
          <option value="dhommah">dhommah</option>
          <option value="nama">nama</option>
        </select>
        <select class="sel-letter" aria-label="Huruf {c['file']}">{options_html}</select>
      </div>"""
        )

    page = f"""<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <title>Audit Klip Qari — {html.escape(src_name)}</title>
  <style>
    body {{ font-family: system-ui, sans-serif; background: #FFF9F0; color: #3E2E20; margin: 20px; }}
    h1 {{ margin: 0 0 6px; }}
    .sub {{ color: #76614D; margin: 0 0 16px; }}
    .row {{ display: flex; flex-wrap: wrap; align-items: center; gap: 10px; background: #fff; border: 2px solid #EADBC4; border-radius: 14px; padding: 10px 12px; margin-bottom: 8px; }}
    .num {{ font-weight: 700; min-width: 36px; }}
    .meta {{ font-size: 0.85rem; color: #76614D; min-width: 150px; }}
    audio {{ height: 34px; }}
    select, button {{ padding: 6px 10px; border-radius: 10px; border: 2px solid #DEC7A3; background: #FFF4E3; font-weight: 600; }}
    button {{ cursor: pointer; background: #DDF7EA; border-color: #5BC996; color: #164F36; }}
    textarea {{ width: 100%; min-height: 140px; margin-top: 10px; font-family: monospace; padding: 10px; border-radius: 12px; border: 2px solid #DEC7A3; }}
  </style>
</head>
<body>
  <h1>Audit & Pemetaan Klip Qari</h1>
  <p class="sub">Sumber: <strong>{html.escape(src_name)}</strong> &bull; {len(clips)} klip ditemukan.</p>
  <div id="rows">{"".join(rows_html)}</div>
  <button id="gen-btn" type="button">Buat Perintah Salin (Copy-Paste)</button>
  <textarea id="out" readonly placeholder="Pilih huruf pada klip lalu klik tombol di atas..."></textarea>
  <script>
    document.getElementById('gen-btn').addEventListener('click', () => {{
      const lines = [];
      document.querySelectorAll('.row').forEach((row) => {{
        const letter = row.querySelector('.sel-letter').value;
        if (!letter) return;
        const mode = row.querySelector('.sel-mode').value;
        const clip = row.dataset.clip;
        lines.push(`Copy-Item "clips/${{clip}}" "../assets/audio/${{mode}}/${{letter}}.mp3" -Force`);
      }});
      document.getElementById('out').value = lines.join('\\n') || '# Belum ada huruf yang dipilih';
    }});
  </script>
</body>
</html>
"""
    index_path = out_dir / "index.html"
    index_path.write_text(page, encoding="utf-8")
    return index_path


def main() -> int:
    parser = argparse.ArgumentParser(description="Slice Qari audio into numbered MP3 clips + HTML review sheet.")
    parser.add_argument("input", help="Path to local Qari MP3/WAV/M4A file.")
    parser.add_argument("--out-dir", default="review_clips", help="Output folder (default: review_clips).")
    parser.add_argument("--noise", default="-35dB", help="Silence threshold (default: -35dB).")
    parser.add_argument("--min-silence", type=float, default=0.35, help="Min silence duration in seconds.")
    parser.add_argument("--min-clip", type=float, default=0.18, help="Min clip duration in seconds.")
    parser.add_argument("--pad", type=float, default=0.04, help="Padding around each clip in seconds.")
    args = parser.parse_args()

    src = Path(args.input)
    if not src.exists():
        print(f"Error: input file not found: {src}", file=sys.stderr)
        return 1

    out_dir = Path(args.out_dir)
    clips_dir = out_dir / "clips"
    clips_dir.mkdir(parents=True, exist_ok=True)

    total_dur = probe_duration(src)
    segments = detect_speech_segments(src, total_dur, args.noise, args.min_silence, args.min_clip, args.pad)
    if not segments:
        print("No speech segments detected. Try adjusting --noise (e.g. -28dB) or --min-silence.", file=sys.stderr)
        return 1

    clips = []
    for idx, (start, end) in enumerate(segments, start=1):
        fname = f"{idx:03d}.mp3"
        dst = clips_dir / fname
        ok, size, dur = slice_clip(src, dst, start, end)
        if ok:
            clips.append({"index": idx, "file": fname, "start": start, "end": end, "dur": dur, "size": size})
            print(f"[OK] {fname} | {start:.2f}s–{end:.2f}s ({dur:.2f}s) | {size} B")
        else:
            print(f"[ERR] {fname} failed", file=sys.stderr)

    review_path = write_review_html(out_dir, src.name, clips)
    print(f"\nGenerated {len(clips)} clip(s) and review sheet: {review_path}")
    return 0 if clips else 1


if __name__ == "__main__":
    raise SystemExit(main())
