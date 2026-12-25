"""Batch-convert Studio Qari exported .webm clips into normalized mono MP3 files.

Accepts either a Studio Qari .zip archive or a folder containing:
  assets/audio/{fathah,kasrah,dhommah,nama}/{id}.webm
  (or directly {fathah,kasrah,dhommah,nama}/{id}.webm)

Outputs normalized 48kbps 24kHz mono MP3s with silence trimmed into:
  <out-dir>/{mode}/{id}.mp3  (default: assets/audio)

Usage:
  python scripts/convert_pack.py iqro-play-custom-audio.zip
  python scripts/convert_pack.py path/to/folder --out-dir assets/audio
"""

import argparse
import re
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

VALID_MODES = {
    "fathah", "kasrah", "dhommah", "nama",
    "fathatain", "kasratain", "dhommatain",
    "mad_a", "mad_i", "mad_u", "sukun",
}
VALID_IDS = {
    "alif", "ba", "ta", "tsa", "ja", "ha", "kho", "da", "dza", "ro", "za",
    "sa", "sya", "sho", "dho", "tho", "zho", "ain", "gho", "fa", "qo",
    "ka", "la", "ma", "na", "wa", "ha_besar", "ya",
}

ENTRY_RE = re.compile(
    r"^(?:assets/audio/)?(fathah|kasrah|dhommah|nama|fathatain|kasratain|dhommatain|mad_a|mad_i|mad_u|sukun)/([a-z_]+)\.webm$"
)

FILTER_TRIM_AND_NORM = (
    "silenceremove=start_periods=1:start_duration=0:start_threshold=-45dB:detection=peak,"
    "areverse,"
    "silenceremove=start_periods=1:start_duration=0:start_threshold=-45dB:detection=peak,"
    "areverse,"
    "apad=pad_dur=0.05,"
    "loudnorm=I=-16:TP=-1.5:LRA=11"
)
FILTER_NORM_ONLY = "loudnorm=I=-16:TP=-1.5:LRA=11"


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
        return 0.0
    try:
        return float(proc.stdout.strip())
    except ValueError:
        return 0.0


def convert_file(src: Path, dst: Path) -> tuple[bool, int, float, str]:
    dst.parent.mkdir(parents=True, exist_ok=True)

    def run_ff(audio_filter: str) -> tuple[bool, str]:
        proc = subprocess.run(
            [
                "ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
                "-i", str(src),
                "-af", audio_filter,
                "-ac", "1", "-ar", "24000",
                "-c:a", "libmp3lame", "-b:a", "48k",
                str(dst),
            ],
            capture_output=True, text=True, check=False,
        )
        return proc.returncode == 0, proc.stderr.strip()

    ok, err = run_ff(FILTER_TRIM_AND_NORM)
    if not ok:
        return False, 0, 0.0, err or "ffmpeg error"

    dur = probe_duration(dst)
    if dur < 0.15:
        ok, err = run_ff(FILTER_NORM_ONLY)
        if not ok:
            return False, 0, 0.0, err or "ffmpeg fallback error"
        dur = probe_duration(dst)

    size = dst.stat().st_size if dst.exists() else 0
    if size < 400 or dur < 0.10:
        return False, size, dur, f"output invalid (size={size} B, dur={dur:.3f}s)"
    return True, size, dur, ""


def collect_from_zip(zip_path: Path, tmp_dir: Path) -> list[tuple[str, str, Path]]:
    items = []
    with zipfile.ZipFile(zip_path, "r") as zf:
        for info in zf.infolist():
            if info.is_dir():
                continue
            rel = info.filename.replace("\\", "/").lstrip("/")
            if ".." in rel.split("/"):
                print(f"[SKIP] unsafe path: {rel}", file=sys.stderr)
                continue
            m = ENTRY_RE.match(rel)
            if not m:
                print(f"[SKIP] unrecognized entry: {rel}")
                continue
            mode, lid = m.group(1), m.group(2)
            if mode not in VALID_MODES or lid not in VALID_IDS:
                print(f"[SKIP] invalid mode/id: {rel}")
                continue
            extracted = tmp_dir / f"{mode}_{lid}.webm"
            extracted.write_bytes(zf.read(info.filename))
            items.append((mode, lid, extracted))
    return items


def collect_from_dir(folder: Path) -> list[tuple[str, str, Path]]:
    items = []
    for path in sorted(folder.rglob("*.webm")):
        rel = path.relative_to(folder).as_posix()
        m = ENTRY_RE.match(rel)
        if not m:
            # Allow nested directories ending with {mode}/{id}.webm
            parts = path.parts
            if len(parts) >= 2 and parts[-2] in VALID_MODES and path.stem in VALID_IDS:
                items.append((parts[-2], path.stem, path))
            else:
                print(f"[SKIP] unrecognized file: {rel}")
            continue
        mode, lid = m.group(1), m.group(2)
        if mode in VALID_MODES and lid in VALID_IDS:
            items.append((mode, lid, path))
    return items


def main() -> int:
    parser = argparse.ArgumentParser(description="Convert Studio Qari .webm pack to normalized MP3s.")
    parser.add_argument("source", help="Path to exported .zip or folder containing .webm files.")
    parser.add_argument(
        "--out-dir",
        default=str(Path(__file__).resolve().parent.parent / "assets" / "audio"),
        help="Target audio directory (default: assets/audio).",
    )
    args = parser.parse_args()

    src_path = Path(args.source)
    out_dir = Path(args.out_dir)
    if not src_path.exists():
        print(f"Error: source not found: {src_path}", file=sys.stderr)
        return 1

    with tempfile.TemporaryDirectory(prefix="iqro_pack_") as tmp_name:
        tmp_dir = Path(tmp_name)
        if src_path.is_file() and src_path.suffix.lower() == ".zip":
            items = collect_from_zip(src_path, tmp_dir)
        elif src_path.is_dir():
            items = collect_from_dir(src_path)
        else:
            print("Error: source must be a .zip file or directory.", file=sys.stderr)
            return 1

        if not items:
            print("No valid {fathah,kasrah,dhommah,nama}/{id}.webm clips found.", file=sys.stderr)
            return 1

        ok_count = 0
        failed = 0
        total_bytes = 0
        for mode, lid, webm_path in sorted(items):
            dst = out_dir / mode / f"{lid}.mp3"
            ok, size, dur, err = convert_file(webm_path, dst)
            if ok:
                ok_count += 1
                total_bytes += size
                print(f"[OK]  {mode}/{lid}.mp3 | {size:6d} B | {dur:.3f}s")
            else:
                failed += 1
                print(f"[ERR] {mode}/{lid}.mp3 | {err}", file=sys.stderr)

    print(f"\nConverted: {ok_count}/{len(items)} clips ({total_bytes / 1024:.1f} KB)")
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
