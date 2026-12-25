"""Fetch, verify, trim, normalize, and convert real human/Qari Hijaiyah audio.

Sources:
- Fathah, Kasrah, Dhommah (.ogg): https://github.com/raxupu/mongadi (media/)
  Exact mappings verified against raxupu/mongadi/data.js GlobalEvent blocks.
- Letter names (.mp3): https://github.com/RochTools/Noorani-Qaida-Audio (letters/)

Outputs 112 normalized mono MP3 clips (28 letters x 4 modes) to:
  assets/audio/{fathah,kasrah,dhommah,nama}/{id}.mp3

Requirements:
- Python 3 stdlib only (no pip dependencies)
- ffmpeg and ffprobe available on PATH

Usage:
  python scripts/fetch_human_audio.py
  python scripts/fetch_human_audio.py --only kasrah/dza,kasrah/zho
"""

import argparse
import json
import subprocess
import sys
import tempfile
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

MONGADI_DATA_JS_URL = "https://raw.githubusercontent.com/raxupu/mongadi/main/data.js"
MONGADI_BASE = "https://raw.githubusercontent.com/raxupu/mongadi/main/media/"
NOORANI_BASE = "https://raw.githubusercontent.com/RochTools/Noorani-Qaida-Audio/main/letters/"

OUT_DIR = Path(__file__).resolve().parent.parent / "assets" / "audio"
MAX_WORKERS = 6
MAX_RETRIES = 3
MIN_BYTES = 500
MIN_TRIM_DURATION = 0.15
MIN_VALID_DURATION = 0.12

# Verified mapping from raxupu/mongadi/data.js and RochTools/Noorani-Qaida-Audio/letters/
AUDIO_MAP = {
    "alif":     {"fathah": "fatah_a.ogg",   "kasrah": "kasroh_i.ogg",    "dhommah": "u.ogg",    "nama": "001-alif.mp3"},
    "ba":       {"fathah": "fatah_ba.ogg",  "kasrah": "kasroh_bi.ogg",   "dhommah": "bu.ogg",   "nama": "002-ba.mp3"},
    "ta":       {"fathah": "fatah_ta.ogg",  "kasrah": "kasroh_ti.ogg",   "dhommah": "tu.ogg",   "nama": "003-taa.mp3"},
    "tsa":      {"fathah": "fatah_tsa.ogg", "kasrah": "kasroh_tsi.ogg",  "dhommah": "tsu.ogg",  "nama": "004-tha.mp3"},
    "ja":       {"fathah": "fatah_ja.ogg",  "kasrah": "kasroh_ji.ogg",   "dhommah": "ju.ogg",   "nama": "005-jeem.mp3"},
    "ha":       {"fathah": "fatah_ha.ogg",  "kasrah": "kasroh_hi.ogg",   "dhommah": "hu.ogg",   "nama": "006-haa.mp3"},
    "kho":      {"fathah": "fatah_kho.ogg", "kasrah": "kasroh_khi.ogg",  "dhommah": "khu.ogg",  "nama": "007-khaa.mp3"},
    "da":       {"fathah": "fatah_da.ogg",  "kasrah": "kasroh_di.ogg",   "dhommah": "du.ogg",   "nama": "008-dal.mp3"},
    "dza":      {"fathah": "fatah_dza.ogg", "kasrah": "kasroh_dzii.ogg", "dhommah": "dzu.ogg",  "nama": "009-dhal.mp3"},
    "ro":       {"fathah": "fatah_ro.ogg",  "kasrah": "kasroh_ri.ogg",   "dhommah": "ru.ogg",   "nama": "010-raa.mp3"},
    "za":       {"fathah": "fatah_za.ogg",  "kasrah": "kasroh_zi.ogg",   "dhommah": "zu.ogg",   "nama": "011-jaa.mp3"},
    "sa":       {"fathah": "fatah_sa.ogg",  "kasrah": "kasroh_si.ogg",   "dhommah": "su.ogg",   "nama": "012-seen.mp3"},
    "sya":      {"fathah": "fatah_sya.ogg", "kasrah": "kasroh_syi.ogg",  "dhommah": "syu.ogg",  "nama": "013-sheen.mp3"},
    "sho":      {"fathah": "fatah_sho.ogg", "kasrah": "kasroh_shi.ogg",  "dhommah": "shu.ogg",  "nama": "014-saad.mp3"},
    "dho":      {"fathah": "fatah_dho.ogg", "kasrah": "kasroh_dhi.ogg",  "dhommah": "dhu.ogg",  "nama": "015-dhaad.mp3"},
    "tho":      {"fathah": "fatah_tho.ogg", "kasrah": "kasroh_thi.ogg",  "dhommah": "thu.ogg",  "nama": "016-toa.mp3"},
    "zho":      {"fathah": "fatah_dzo.ogg", "kasrah": "kasroh_dzi.ogg",  "dhommah": "dzuu.ogg", "nama": "017-dhaa.mp3"},
    "ain":      {"fathah": "fatah_aa.ogg",  "kasrah": "kasroh_ii.ogg",   "dhommah": "uu.ogg",   "nama": "018-ain.mp3"},
    "gho":      {"fathah": "fatah_gho.ogg", "kasrah": "kasroh_ghi.ogg",  "dhommah": "ghu.ogg",  "nama": "019-ghain.mp3"},
    "fa":       {"fathah": "fatah_fa.ogg",  "kasrah": "kasroh_fi.ogg",   "dhommah": "fu.ogg",   "nama": "020-faa.mp3"},
    "qo":       {"fathah": "fatah_qo.ogg",  "kasrah": "kasroh_qi.ogg",   "dhommah": "qu.ogg",   "nama": "021-qaaf.mp3"},
    "ka":       {"fathah": "fatah_ka.ogg",  "kasrah": "kasroh_ki.ogg",   "dhommah": "ku.ogg",   "nama": "022-kaaf.mp3"},
    "la":       {"fathah": "fatah_la.ogg",  "kasrah": "kasroh_li.ogg",   "dhommah": "lu.ogg",   "nama": "023-laam.mp3"},
    "ma":       {"fathah": "fatah_ma.ogg",  "kasrah": "kasroh_mi.ogg",   "dhommah": "mu.ogg",   "nama": "024-meem.mp3"},
    "na":       {"fathah": "fatah_na.ogg",  "kasrah": "kasroh_ni.ogg",   "dhommah": "nu.ogg",   "nama": "025-noon.mp3"},
    "wa":       {"fathah": "fatah_wa.ogg",  "kasrah": "kasroh_wi.ogg",   "dhommah": "wu.ogg",   "nama": "026-waw.mp3"},
    "ha_besar": {"fathah": "fatah_haa.ogg", "kasrah": "kasroh_hii.ogg",  "dhommah": "huu.ogg",  "nama": "027-ha.mp3"},
    "ya":       {"fathah": "fatah_ya.ogg",  "kasrah": "kasroh_yi.ogg",   "dhommah": "yu.ogg",   "nama": "029-yaa.mp3"},
}

MODES = ("fathah", "kasrah", "dhommah", "nama")
HARAKAT_MODES = ("fathah", "kasrah", "dhommah")

TRICKY_IDS = (
    "alif",
    "ain",
    "ha",
    "ha_besar",
    "da",
    "dho",
    "dza",
    "zho",
    "za",
    "sa",
    "sho",
    "tsa",
    "ta",
    "tho",
    "ka",
    "qo",
    "ja",
)

EXPECTED_FATHAH_LABELS = {
    "alif": "a",
    "ain": "Aa",
    "ha": "Ha",
    "ha_besar": "Haa",
    "da": "Da",
    "dho": "Dho",
    "dza": "Dza",
    "zho": "Dzo",
    "za": "Za",
    "sa": "Sa",
    "sho": "Sho",
    "tsa": "Tsa",
    "ta": "Ta",
    "tho": "Tho",
    "ka": "Ka",
    "qo": "Qo",
    "ja": "Ja",
}

EXPECTED_BLOCK_LABELS = {
    "fathah": EXPECTED_FATHAH_LABELS,
    "kasrah": {**EXPECTED_FATHAH_LABELS, "alif": "i", "tsa": "Tsi", "ta": "Ti", "za": "Zi", "ha_besar": "Wa"},
    "dhommah": {**EXPECTED_FATHAH_LABELS, "alif": "i", "tsa": "Tsi", "ta": "Ti", "za": "Zi", "ha_besar": "Haa"},
}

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
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(path),
        ],
        capture_output=True,
        text=True,
        check=False,
    )
    if proc.returncode != 0:
        return 0.0
    try:
        return float(proc.stdout.strip())
    except ValueError:
        return 0.0


def run_ffmpeg(src: Path, dst: Path, audio_filter: str) -> tuple[bool, str]:
    proc = subprocess.run(
        [
            "ffmpeg",
            "-hide_banner",
            "-loglevel",
            "error",
            "-y",
            "-i",
            str(src),
            "-af",
            audio_filter,
            "-ac",
            "1",
            "-ar",
            "24000",
            "-c:a",
            "libmp3lame",
            "-b:a",
            "48k",
            str(dst),
        ],
        capture_output=True,
        text=True,
        check=False,
    )
    if proc.returncode != 0:
        return False, proc.stderr.strip() or f"ffmpeg exit {proc.returncode}"
    return True, ""


def download_file(url: str, dst: Path) -> None:
    last_err = None
    for attempt in range(1, MAX_RETRIES + 1):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "iqro-play-audio-fetcher"})
            with urllib.request.urlopen(req, timeout=30) as resp:
                data = resp.read()
            if len(data) < 200:
                raise RuntimeError(f"Downloaded payload too small ({len(data)} B)")
            dst.write_bytes(data)
            return
        except Exception as exc:
            last_err = exc
            if attempt < MAX_RETRIES:
                time.sleep(0.8 * attempt)
    raise RuntimeError(f"Download failed after {MAX_RETRIES} retries for {url}: {last_err}")


def process_one(mode: str, letter_id: str, filename: str, tmp_dir: Path) -> tuple[bool, str, dict]:
    base_url = NOORANI_BASE if mode == "nama" else MONGADI_BASE
    url = f"{base_url}{filename}"
    raw_path = tmp_dir / f"{mode}_{letter_id}_{filename}"
    out_path = OUT_DIR / mode / f"{letter_id}.mp3"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    key = f"{mode}/{letter_id}"

    try:
        download_file(url, raw_path)
    except Exception as exc:
        return False, key, {"error": str(exc)}

    ok, err = run_ffmpeg(raw_path, out_path, FILTER_TRIM_AND_NORM)
    if not ok:
        return False, key, {"error": f"ffmpeg failed: {err}"}

    dur = probe_duration(out_path)
    fallback_used = False
    if dur < MIN_TRIM_DURATION:
        ok, err = run_ffmpeg(raw_path, out_path, FILTER_NORM_ONLY)
        if not ok:
            return False, key, {"error": f"ffmpeg fallback failed: {err}"}
        dur = probe_duration(out_path)
        fallback_used = True

    size = out_path.stat().st_size if out_path.exists() else 0
    if size < MIN_BYTES or dur < MIN_VALID_DURATION:
        return False, key, {"error": f"invalid output (size={size} B, dur={dur:.3f}s)"}

    return True, key, {"size": size, "duration": dur, "source": filename, "no_trim": fallback_used}


def verify_mongadi_data_js() -> None:
    """Download and verify AUDIO_MAP stems and tricky pairs against raxupu/mongadi/data.js."""
    print(f"Fetching {MONGADI_DATA_JS_URL} ...")
    req = urllib.request.Request(
        MONGADI_DATA_JS_URL,
        headers={"User-Agent": "iqro-play-audio-fetcher"},
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        data = json.loads(resp.read().decode("utf-8-sig"))

    proj = data["project"]
    global_sheet = next(
        (sheet for sheet in proj[6] if sheet[0] == "GlobalEvent"),
        None,
    )
    if not global_sheet:
        raise RuntimeError("Could not find 'GlobalEvent' sheet in mongadi data.js")

    blocks = {}
    for block in global_sheet[1]:
        serialized = json.dumps(block)
        if '"fatah_a"' in serialized:
            mode = "fathah"
        elif '"kasroh_i"' in serialized:
            mode = "kasrah"
        elif '"u"' in serialized and '"huu"' in serialized:
            mode = "dhommah"
        else:
            continue

        entries = {}
        for sub in block[7]:
            try:
                audio_stem = sub[6][0][5][0][1][0]
                label = sub[6][1][5][0][1][1]
                entries[audio_stem] = label
            except (IndexError, KeyError, TypeError):
                continue
        blocks[mode] = entries

    missing_blocks = [m for m in HARAKAT_MODES if m not in blocks]
    if missing_blocks:
        raise RuntimeError(f"Missing GlobalEvent block(s) in data.js: {', '.join(missing_blocks)}")

    mismatches = []
    for mode in HARAKAT_MODES:
        entries = blocks[mode]
        for letter_id, mapping in AUDIO_MAP.items():
            stem = mapping[mode].removesuffix(".ogg")
            if stem not in entries:
                mismatches.append(f"{mode}/{letter_id}: stem '{stem}' not found in data.js {mode} block")
                continue
            expected_lbl = EXPECTED_BLOCK_LABELS[mode].get(letter_id)
            actual_lbl = entries[stem]
            if expected_lbl is not None and actual_lbl != expected_lbl:
                mismatches.append(
                    f"{mode}/{letter_id}: stem '{stem}' label mismatch "
                    f"(expected '{expected_lbl}', got '{actual_lbl}')"
                )

    print("\n=== mongadi data.js Tricky Pair Verification ===")
    for lid in TRICKY_IDS:
        f_stem = AUDIO_MAP[lid]["fathah"].removesuffix(".ogg")
        k_stem = AUDIO_MAP[lid]["kasrah"].removesuffix(".ogg")
        d_stem = AUDIO_MAP[lid]["dhommah"].removesuffix(".ogg")
        print(
            f"  {lid:9s} | "
            f"F:{f_stem:10s}({blocks['fathah'].get(f_stem, '?'):3s}) | "
            f"K:{k_stem:11s}({blocks['kasrah'].get(k_stem, '?'):3s}) | "
            f"D:{d_stem:5s}({blocks['dhommah'].get(d_stem, '?'):3s})"
        )

    if mismatches:
        msg = "data.js mapping verification failed:\n  - " + "\n  - ".join(mismatches)
        raise RuntimeError(msg)
    print(f"Verified all {len(HARAKAT_MODES) * len(AUDIO_MAP)}/84 stems against mongadi data.js.\n")


def main() -> int:
    parser = argparse.ArgumentParser(description="Fetch & normalize human/Qari Hijaiyah audio.")
    parser.add_argument(
        "--only",
        default="",
        help="Optional comma-separated mode/id list to regenerate (e.g. kasrah/dza,kasrah/zho).",
    )
    parser.add_argument(
        "--harakat-only",
        action="store_true",
        help="Process only fathah, kasrah, and dhommah (84 single-voice clips from raxupu/mongadi).",
    )
    parser.add_argument(
        "--verify-only",
        action="store_true",
        help="Verify data.js mapping and existing MP3 files without re-downloading audio.",
    )
    parser.add_argument(
        "--skip-data-check",
        action="store_true",
        help="Skip downloading raxupu/mongadi/data.js for mapping verification.",
    )
    args = parser.parse_args()
    only_set = {item.strip() for item in args.only.split(",") if item.strip()}

    if not args.skip_data_check:
        try:
            verify_mongadi_data_js()
        except Exception as exc:
            print(f"[ERR] {exc}", file=sys.stderr)
            return 1

    failures = []
    fallback_notes = []

    if not args.verify_only:
        active_modes = HARAKAT_MODES if args.harakat_only else MODES
        jobs = []
        for mode in active_modes:
            for letter_id, mapping in AUDIO_MAP.items():
                key = f"{mode}/{letter_id}"
                if only_set and key not in only_set:
                    continue
                jobs.append((mode, letter_id, mapping[mode]))

        if not jobs:
            print("No matching jobs found.", file=sys.stderr)
            return 1

        print(f"Processing {len(jobs)} audio clip(s) with {MAX_WORKERS} workers...\n")

        with tempfile.TemporaryDirectory(prefix="iqro_audio_") as tmp_name:
            tmp_dir = Path(tmp_name)
            with ThreadPoolExecutor(max_workers=MAX_WORKERS) as pool:
                future_map = {
                    pool.submit(process_one, mode, lid, fname, tmp_dir): (mode, lid, fname)
                    for mode, lid, fname in jobs
                }
                results = [fut.result() for fut in as_completed(future_map)]

        for ok, key, info in sorted(results, key=lambda r: r[1]):
            if ok:
                note = " [norm-only fallback]" if info.get("no_trim") else ""
                if info.get("no_trim"):
                    fallback_notes.append(key)
                print(
                    f"[OK]  {key:20s} <- {info['source']:16s} | "
                    f"{info['size']:6d} B | {info['duration']:.3f}s{note}"
                )
            else:
                failures.append((key, info.get("error", "unknown")))
                print(f"[ERR] {key:20s} | {info.get('error', 'unknown')}", file=sys.stderr)

    # Full verification report across all 112 clips
    print("\n=== Full Verification Report ===")
    total_expected = len(MODES) * len(AUDIO_MAP)
    total_ok = 0
    total_bytes = 0
    harakat_ok = 0
    harakat_bytes = 0
    all_sizes = set()
    all_durs = []
    missing_or_bad = []

    for mode in MODES:
        mode_ok = 0
        mode_bytes = 0
        for letter_id in AUDIO_MAP:
            path = OUT_DIR / mode / f"{letter_id}.mp3"
            if not path.exists():
                missing_or_bad.append(f"{mode}/{letter_id}.mp3 (missing)")
                continue
            size = path.stat().st_size
            dur = probe_duration(path)
            if size < MIN_BYTES or dur < MIN_VALID_DURATION:
                missing_or_bad.append(f"{mode}/{letter_id}.mp3 (size={size} B, dur={dur:.3f}s)")
                continue
            mode_ok += 1
            total_ok += 1
            mode_bytes += size
            total_bytes += size
            if mode in HARAKAT_MODES:
                harakat_ok += 1
                harakat_bytes += size
            all_sizes.add(size)
            all_durs.append(round(dur, 3))
        print(f"  {mode:8s}: {mode_ok:2d}/{len(AUDIO_MAP)} clips ({mode_bytes / 1024:.1f} KB)")

    unique_durs = len(set(all_durs))
    min_dur = min(all_durs) if all_durs else 0.0
    max_dur = max(all_durs) if all_durs else 0.0
    harakat_expected = len(HARAKAT_MODES) * len(AUDIO_MAP)
    print(f"  MONGADI : {harakat_ok}/{harakat_expected} single-voice clips ({harakat_bytes / 1024:.1f} KB / {harakat_bytes / (1024 * 1024):.2f} MB)")
    print(f"  TOTAL   : {total_ok}/{total_expected} clips ({total_bytes / 1024:.1f} KB / {total_bytes / (1024 * 1024):.2f} MB)")
    print(f"  Duration: min={min_dur:.3f}s, max={max_dur:.3f}s, unique_durations={unique_durs}")
    print(f"  Sizes   : unique_file_sizes={len(all_sizes)}")
    if fallback_notes:
        print(f"  Norm-only fallback used on: {', '.join(fallback_notes)}")

    if failures or missing_or_bad or total_ok != total_expected:
        print(f"\nFAILED: {len(failures)} job error(s), {len(missing_or_bad)} invalid/missing file(s).", file=sys.stderr)
        for item in missing_or_bad:
            print(f"  - {item}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
