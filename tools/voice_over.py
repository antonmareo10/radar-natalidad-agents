"""Lay a spoken recording over a finished demo video.

The recording is one take: the narrator reads the numbered lines and stays
silent for about two seconds after each one. This script

  1. cuts the recording into lines at the silences;
  2. puts each line at the start of its part of the video (the start time of
     its first subtitle);
  3. if a line is longer than its part, holds the last frame of that part until
     the line ends, and
  4. keeps the whole video under a limit (118 s by default), speeding the voice
     up a little, never more than --max-tempo, only if it has to.

It works from the final .mp4 and its .srt: no source frames are needed. It
needs ffmpeg and ffprobe (on PATH, or --ffmpeg / --ffprobe) and numpy.

    python tools/voice_over.py VIDEO.mp4 SUBS.srt VOICE.m4a OUT.mp4 \
        --groups "1-2,3,4,5-6,7,8-9,10,11,12,13-14,15,16,17,18-19,20,21,22,23"

--groups says which subtitle cues make up each spoken line, in order. Without
it, every cue is a line.

If the take has repeated lines, the number of pieces will not match. Run with
--list to see the pieces and their lengths, listen to them with --export DIR,
and drop the bad ones with --drop "4,9" (piece numbers, from 1).
"""
import argparse
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

import numpy as np

RATE = 16000
WIN = 0.02  # seconds per loudness window


def run(cmd, **kw):
    return subprocess.run(cmd, check=True, **kw)


def duration(ffprobe, path):
    out = run([ffprobe, "-v", "error", "-show_entries", "format=duration", "-of", "json", str(path)],
              capture_output=True, text=True).stdout
    return float(json.loads(out)["format"]["duration"])


def frame_rate(ffprobe, path):
    out = run([ffprobe, "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=r_frame_rate",
               "-of", "json", str(path)], capture_output=True, text=True).stdout
    a, b = json.loads(out)["streams"][0]["r_frame_rate"].split("/")
    return float(a) / float(b)


def read_srt(path):
    """[(start, end, text)] in seconds."""
    def secs(s):
        h, m, rest = s.strip().split(":")
        return int(h) * 3600 + int(m) * 60 + float(rest.replace(",", "."))
    cues = []
    for block in re.split(r"\n\s*\n", Path(path).read_text(encoding="utf-8-sig").strip()):
        lines = block.strip().split("\n")
        if len(lines) < 2:
            continue
        i = 1 if "-->" in lines[1] else 0
        a, b = lines[i].split("-->")
        cues.append((secs(a), secs(b), " ".join(lines[i + 1:]).strip()))
    return cues


def parse_groups(spec, n_cues):
    """"1-2,3,4-6" -> [[0,1],[2],[3,4,5]]. Must cover every cue once, in order."""
    if not spec:
        return [[i] for i in range(n_cues)]
    groups = []
    for part in spec.split(","):
        a, _, b = part.strip().partition("-")
        groups.append(list(range(int(a) - 1, int(b or a))))
    flat = [i for g in groups for i in g]
    if flat != list(range(n_cues)):
        sys.exit(f"--groups must list cues 1..{n_cues} once each, in order; got {spec}")
    return groups


def find_pieces(samples, min_silence, threshold_db, min_piece=0.25, edge=0.08):
    """Stretches of speech separated by at least min_silence of quiet: [(start, end)] in seconds."""
    win = int(RATE * WIN)
    n = len(samples) // win
    if n == 0:
        return []
    rms = np.sqrt(np.mean(samples[:n * win].reshape(n, win).astype(np.float64) ** 2, axis=1) + 1e-12)
    db = 20 * np.log10(rms / max(rms.max(), 1e-9))
    if threshold_db is None:
        # Halfway (in dB) between the room noise and the speech, but never above -25 dB of the peak.
        floor = np.percentile(db, 10)
        speech = np.percentile(db, 90)
        threshold_db = min(-25.0, floor + (speech - floor) * 0.5)
    loud = db > threshold_db
    pieces, start, quiet = [], None, 0
    need = int(round(min_silence / WIN))
    for i, on in enumerate(loud):
        if on:
            if start is None:
                start = i
            quiet = 0
        elif start is not None:
            quiet += 1
            if quiet >= need:
                pieces.append((start, i - quiet + 1))
                start, quiet = None, 0
    if start is not None:
        pieces.append((start, n - quiet))
    total = len(samples) / RATE
    out = []
    for a, b in pieces:
        if (b - a) * WIN >= min_piece:  # a click or a cough is not a line
            out.append((max(0.0, a * WIN - edge), min(total, b * WIN + edge)))
    return out


def plan(starts, video_len, voice_lens, pad, tempo):
    """For each line: how long its part of the video is, and how much to hold its last frame."""
    ends = starts[1:] + [video_len]
    holds = []
    for s, e, v in zip(starts, ends, voice_lens):
        holds.append(max(0.0, v / tempo + pad - (e - s)))
    return holds


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("video")
    ap.add_argument("srt")
    ap.add_argument("voice")
    ap.add_argument("out")
    ap.add_argument("--groups", default="", help='subtitle cues per spoken line, e.g. "1-2,3,4-6"')
    ap.add_argument("--min-silence", type=float, default=None,
                    help="seconds of quiet that separate two lines (default: tried from 1.4 down to 0.6)")
    ap.add_argument("--threshold-db", type=float, default=None, help="loudness below the peak that counts as quiet")
    ap.add_argument("--drop", default="", help="pieces to leave out, from 1, e.g. 4,9")
    ap.add_argument("--list", action="store_true", help="only print the pieces found")
    ap.add_argument("--export", default="", help="folder to write each piece as a .wav, to listen")
    ap.add_argument("--pad", type=float, default=0.3, help="quiet kept after each line before the next part")
    ap.add_argument("--max-length", type=float, default=118.0)
    ap.add_argument("--max-tempo", type=float, default=1.15)
    ap.add_argument("--crf", type=int, default=19)
    ap.add_argument("--threads", type=int, default=3)
    ap.add_argument("--ffmpeg", default=shutil.which("ffmpeg") or "ffmpeg")
    ap.add_argument("--ffprobe", default=shutil.which("ffprobe") or "ffprobe")
    a = ap.parse_args()

    cues = read_srt(a.srt)
    groups = parse_groups(a.groups, len(cues))
    starts = [cues[g[0]][0] for g in groups]
    texts = [" ".join(cues[i][2] for i in g) for g in groups]
    video_len = duration(a.ffprobe, a.video)
    fps = frame_rate(a.ffprobe, a.video)

    raw = run([a.ffmpeg, "-v", "error", "-i", a.voice, "-ac", "1", "-ar", str(RATE), "-f", "s16le", "-"],
              capture_output=True).stdout
    samples = np.frombuffer(raw, dtype=np.int16)
    drop = {int(x) for x in a.drop.split(",") if x.strip()}

    tries = [a.min_silence] if a.min_silence else [1.4, 1.2, 1.0, 0.8, 0.6]
    pieces = []
    for ms in tries:
        found = find_pieces(samples, ms, a.threshold_db)
        pieces = [p for i, p in enumerate(found, 1) if i not in drop]
        if len(pieces) == len(groups):
            break
    else:
        found = find_pieces(samples, tries[0], a.threshold_db)
        pieces = [p for i, p in enumerate(found, 1) if i not in drop]

    if a.export:
        Path(a.export).mkdir(parents=True, exist_ok=True)
        for i, (s, e) in enumerate(found, 1):
            run([a.ffmpeg, "-v", "error", "-y", "-ss", f"{s:.3f}", "-to", f"{e:.3f}", "-i", a.voice,
                 "-ac", "1", str(Path(a.export) / f"piece-{i:02d}.wav")])

    if a.list or len(pieces) != len(groups):
        print(f"{len(found)} pieces found, {len(pieces)} kept; the script has {len(groups)} lines.")
        for i, (s, e) in enumerate(found, 1):
            mark = "drop" if i in drop else "    "
            print(f"  {i:2d} {mark} {s:7.2f}-{e:7.2f}  {e - s:5.2f} s")
        if len(pieces) != len(groups):
            print("Lines, with the room each has in the video:")
            ends = starts[1:] + [video_len]
            for i, (s, e, t) in enumerate(zip(starts, ends, texts), 1):
                print(f"  {i:2d} {e - s:5.2f} s  {t[:70]}")
            sys.exit("The pieces do not match the lines. Use --drop for repeated lines, or --min-silence.")
        return

    voice_lens = [e - s for s, e in pieces]
    tempo = 1.0
    while True:
        holds = plan(starts, video_len, voice_lens, a.pad, tempo)
        total = video_len + sum(holds)
        if total <= a.max_length or tempo >= a.max_tempo:
            break
        tempo = min(a.max_tempo, round(tempo + 0.01, 2))
    if total > a.max_length + 1e-6:
        sys.exit(f"Even at {tempo:.2f}x the video would last {total:.1f} s (limit {a.max_length:.0f} s). "
                 f"The voice is {sum(voice_lens):.1f} s long; read a little faster or shorten a line.")

    # Round the holds to whole frames so picture and sound stay together.
    holds = [round(h * fps) / fps for h in holds]
    ends = starts[1:] + [video_len]
    new_starts, shift = [], 0.0
    for s, h in zip(starts, holds):
        new_starts.append(s + shift)
        shift += h
    total = video_len + shift

    fc, labels = [], []
    parts = [(0.0, starts[0], 0.0)] if starts[0] > 0 else []
    parts += [(s, e, h) for s, e, h in zip(starts, ends, holds)]
    for k, (s, e, h) in enumerate(parts):
        hold = f",tpad=stop_mode=clone:stop_duration={h:.4f}" if h > 0 else ""
        fc.append(f"[0:v]trim=start={s:.4f}:end={e:.4f},setpts=PTS-STARTPTS{hold},fps={fps:g}[v{k}]")
        labels.append(f"[v{k}]")
    fc.append(f"{''.join(labels)}concat=n={len(parts)}:v=1:a=0[v]")
    mix = []
    for k, ((s, e), at) in enumerate(zip(pieces, new_starts)):
        speed = f",atempo={tempo:.2f}" if tempo != 1.0 else ""
        ms = int(round(at * 1000))
        fc.append(f"[1:a]atrim=start={s:.3f}:end={e:.3f},asetpts=PTS-STARTPTS,aresample=48000,"
                  f"aformat=channel_layouts=mono{speed},afade=t=in:d=0.03,adelay={ms}:all=1[a{k}]")
        mix.append(f"[a{k}]")
    fc.append(f"{''.join(mix)}amix=inputs={len(mix)}:normalize=0:dropout_transition=0,"
              f"highpass=f=80,loudnorm=I=-16:TP=-1.5:LRA=11,apad[a]")

    run([a.ffmpeg, "-v", "error", "-y", "-threads", str(a.threads), "-i", a.video, "-i", a.voice,
         "-filter_complex", ";".join(fc), "-map", "[v]", "-map", "[a]", "-t", f"{total:.3f}",
         "-c:v", "libx264", "-preset", "slow", "-crf", str(a.crf), "-pix_fmt", "yuv420p",
         "-c:a", "aac", "-b:a", "128k", "-ar", "48000", "-movflags", "+faststart", a.out])

    # Subtitles moved with the picture.
    def stamp(t):
        ms = int(round(t * 1000))
        return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"
    offs = {}
    shift = 0.0
    for g, h in zip(groups, holds):
        for i in g:
            offs[i] = shift
        shift += h
    with open(Path(a.out).with_suffix(".srt"), "w", encoding="utf-8", newline="\n") as f:
        for i, (s, e, t) in enumerate(cues):
            f.write(f"{i + 1}\n{stamp(s + offs[i])} --> {stamp(e + offs[i])}\n{t}\n\n")

    print(f"{len(pieces)} lines, voice {sum(voice_lens):.1f} s at {tempo:.2f}x; "
          f"video {video_len:.1f} s -> {total:.1f} s ({sum(1 for h in holds if h > 0)} parts held, "
          f"{sum(holds):.1f} s in all) -> {a.out}")
    for i, (h, v, t) in enumerate(zip(holds, voice_lens, texts), 1):
        if h > 0:
            print(f"  line {i:2d}: voice {v / tempo:.1f} s, last frame held {h:.2f} s  {t[:50]}")


if __name__ == "__main__":
    main()
