# Batch: every track in a folder -> Demucs stems (GPU) -> allin1 structure (if installed) -> cue JSON.
#   python run_all.py TAPES_DIR --work WORK_DIR --out CUES_DIR [--first "Break of Dawn"]
# Skips work already done (stems / struct JSON on disk), so it can be re-run after adding a track.
import argparse, glob, os, subprocess, sys, time
ap = argparse.ArgumentParser(); ap.add_argument("tapes"); ap.add_argument("--work", default="work"); ap.add_argument("--out", default="cues"); ap.add_argument("--first", default=""); ap.add_argument("--model", default="htdemucs_ft")
a = ap.parse_args(); here = os.path.dirname(os.path.abspath(__file__))
files = sorted(f for f in glob.glob(os.path.join(a.tapes, "*")) if f.lower().endswith((".flac", ".wav", ".mp3")))
files.sort(key=lambda f: 0 if a.first and a.first.lower() in os.path.basename(f).lower() else 1)
try: import allin1; has_allin1 = True
except Exception: has_allin1 = False
for f in files:
    name = os.path.splitext(os.path.basename(f))[0]; t = time.time()
    stems = os.path.join(a.work, "stems", a.model, name)
    if not os.path.exists(os.path.join(stems, "drums.wav")):
        subprocess.run([sys.executable, "-m", "demucs", "-n", a.model, "-o", os.path.join(a.work, "stems"), f], check=True)
    struct = os.path.join(a.work, "struct", name + ".json")
    if has_allin1 and not os.path.exists(struct):
        try: subprocess.run([sys.executable, "-m", "allin1", "--out-dir", os.path.join(a.work, "struct"), f], check=True)
        except Exception as e: print("allin1 failed:", e)
    cmd = [sys.executable, os.path.join(here, "make_cues.py"), f, "--stems", stems, "--out", a.out]
    if os.path.exists(struct): cmd += ["--struct", struct]
    subprocess.run(cmd, check=True); print(f"== {name}: {time.time() - t:.0f} s", flush=True)
