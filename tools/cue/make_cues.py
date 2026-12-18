# REEL cue sheets: one JSON per track with the beat grid, sections, drops, per-stem hits and envelopes, so the
# director reads the song instead of guessing it live. Runs on Clint's PC after Demucs has split the stems.
#
#   python make_cues.py "Break of Dawn.flac" --stems stems/htdemucs_ft/"Break of Dawn" [--struct struct/"Break of Dawn.json"] --out cues/
#
# Stems dir holds drums.wav, bass.wav, vocals.wav, other.wav (Demucs layout). --struct = an All-In-One JSON (beats,
# downbeats, segments) when allin1 is installed; without it the grid comes from the drum stem. Without --stems the
# full mix stands in for every stem (a rough cue, for testing).
# Output fields match core/audio.js scanTrack (bpm, iv, t0, shift, hype, hfps, drops, dur, notes) plus:
#   beats, downbeats, sections [{t, e, k}], kicks, snares, hats (seconds), env {fps, d, b, v, o} (0..255).
import argparse, json, os, re, sys
import numpy as np, librosa, soundfile as sf
from scipy.signal import butter, sosfiltfilt, find_peaks

SR = 44100
HOP = 441          # 100 frames/s, same grid as scanTrack

def load(path):
    y, sr = sf.read(path, dtype="float32", always_2d=True)
    y = y.mean(1)
    if sr != SR: y = librosa.resample(y, orig_sr=sr, target_sr=SR)
    return y

def band(y, lo, hi):
    if lo <= 0: sos = butter(4, hi, "lowpass", fs=SR, output="sos")
    elif hi >= SR / 2: sos = butter(4, lo, "highpass", fs=SR, output="sos")
    else: sos = butter(4, [lo, hi], "bandpass", fs=SR, output="sos")
    return sosfiltfilt(sos, y)

def rms(y):
    n = len(y) // HOP
    return np.sqrt((y[: n * HOP].reshape(n, HOP) ** 2).mean(1) + 1e-12)

def hits(y, lo, hi, min_gap, k=1.6, floor=.04):
    """Onsets in one band: rise in log energy over its recent past, peak-picked against a running median."""
    e = rms(band(y, lo, hi)); lg = np.log(e + 1e-5)
    past = np.maximum.reduce([np.roll(lg, i) for i in (1, 2, 3)])
    on = np.maximum(0, lg - past); on[:3] = 0
    loud = e / (np.percentile(e, 99) + 1e-9)
    med = np.convolve(on, np.ones(101) / 101, "same")
    pk, _ = find_peaks(on, height=med * k + .05, distance=max(1, int(min_gap * 100)))
    pk = [p for p in pk if loud[p] > floor]
    return np.array(pk) / 100.0

def env(y, fps=20):
    e = rms(y); step = 100 // fps; n = len(e) // step
    e = e[: n * step].reshape(n, step).max(1)
    e = e / (np.percentile(e, 99) + 1e-9)
    return [int(v) for v in np.clip(e * 255, 0, 255).round()]

def bass_notes(eLow, fps=100):
    """Port of core/audio.js bassNotes (blah / tease / hold / bum), run on the bass stem."""
    F = len(eLow); r = round(fps * .04)
    sm = np.convolve(eLow, np.ones(2 * r + 1) / (2 * r + 1), "same"); gmax = max(sm.max(), 1e-6)
    out, back, f = [], round(fps * .3), round(fps * .3)
    while f < F - 10:
        if sm[f] < gmax * .08: f += 1; continue
        pre = sm[f - back:f].min()
        if not (sm[f] > pre * 2.5 and sm[f] - sm[f - 3] > gmax * .02): f += 1; continue
        pk, g = sm[f], f
        while g < F - 1 and g < f + fps * .4 and sm[g + 1] >= sm[g] * .98: g += 1; pk = max(pk, sm[g])
        e = g
        while e < F - 1 and sm[e] > pk * .45: e += 1
        d, a = (e - f) / fps, pk / gmax
        if d >= .25:
            solo = a < .4
            out.append({"t": round(f / fps, 3), "d": round(d, 3), "a": round(float(a), 3), "k": ("blah" if d >= .9 else "tease") if solo else ("hold" if d >= .9 else "bum")})
        f = e + 1
    return out

def onset_curve(y):
    lo, hi = rms(band(y, 0, 150)), rms(band(y, 2000, 8000)); lg = lambda a: np.log(a + 1e-5)
    on = np.zeros(len(lo))
    for e, w in ((lo, 1), (hi, .5)):
        l = lg(e); past = (np.roll(l, 1) + np.roll(l, 2) + np.roll(l, 3)) / 3; on += w * np.maximum(0, l - past)
    on[:3] = 0; return np.maximum(0, on - on.mean())

def comb_grid(y, iv0):
    on = onset_curve(y); F = len(on); x = np.arange(F)
    best = (-1, iv0, 0)
    b0 = 60 / iv0
    for oct_ in (1, 2, .5):            # fold octave errors toward 85..180 BPM
        if 85 <= b0 * oct_ <= 180: b0 = b0 * oct_; break
    for bpm in np.arange(b0 - 2, b0 + 2, .01):
        iv = 60 * 100 / bpm; n = int((F - 1) / iv)
        k = np.arange(n) * iv
        for ph in np.linspace(0, iv, 48, endpoint=False):
            s = np.interp(k + ph, x, on).sum()
            if s > best[0]: best = (s, 60 / bpm, ph / 100)
    return float(best[1]), float(best[2])

def grid_from_drums(drums, mix):
    tempo, bt = librosa.beat.beat_track(y=drums, sr=SR, hop_length=512, start_bpm=140, tightness=120, units="time")
    tempo = float(np.atleast_1d(tempo)[0])
    if len(bt) < 8:
        tempo, bt = librosa.beat.beat_track(y=mix, sr=SR, hop_length=512, start_bpm=140, units="time")
        tempo = float(np.atleast_1d(tempo)[0])
    # one straight grid (boards want a metronome, not a wobbling tracker): the tracker only seeds the tempo, then a comb
    # over the whole song's low-end onset curve picks tempo (0.01 BPM steps) and phase, like scanTrack but finer
    iv, t0 = comb_grid(drums, 60 / tempo)
    beats = np.arange(t0, len(mix) / SR, iv)
    # downbeat phase: the beat in each bar with the most low-end kick energy
    low = rms(band(drums, 0, 150)); score = []
    for ph in range(4):
        s = [low[min(len(low) - 1, int(b * 100))] for b in beats[ph::4]]; score.append(np.mean(s))
    ph = int(np.argmax(score))
    return float(60 / iv), float(iv), float(t0), beats, beats[ph::4]

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("mix"); ap.add_argument("--stems"); ap.add_argument("--struct"); ap.add_argument("--out", default="cues"); ap.add_argument("--name")
    a = ap.parse_args()
    mix = load(a.mix); dur = len(mix) / SR
    st = {k: (load(os.path.join(a.stems, k + ".wav")) if a.stems else mix) for k in ("drums", "bass", "vocals", "other")}
    n = min([len(mix)] + [len(v) for v in st.values()]); mix = mix[:n]; st = {k: v[:n] for k, v in st.items()}; dur = n / SR   # MP3 decoder padding can make the mix longer than its stems
    name = a.name or os.path.splitext(os.path.basename(a.mix))[0]
    slug = re.sub(r"[^a-z0-9]+", "-", re.sub(r"^\d+\.\s*", "", name.lower())).strip("-")

    S = json.load(open(a.struct)) if a.struct else None
    if S and len(S.get("beats", [])) > 8:
        bt = np.array(S["beats"]); iv = float(np.median(np.diff(bt)))
        idx = np.round((bt - bt[0]) / iv); iv, t0 = np.linalg.lstsq(np.vstack([idx, np.ones_like(idx)]).T, bt, rcond=None)[0]
        t0 = float(t0 % iv); iv = float(iv); bpm = 60 / iv; beats = np.arange(t0, dur, iv)
        dbs = np.array(S.get("downbeats") or beats[::4])
        # snap downbeats onto the straight grid
        downbeats = np.unique(beats[np.clip(np.round((dbs - t0) / iv).astype(int), 0, len(beats) - 1)])
        sections = [{"t": round(s["start"], 3), "e": round(s["end"], 3), "k": s["label"]} for s in S.get("segments", [])]
    else:
        bpm, iv, t0, beats, downbeats = grid_from_drums(st["drums"], mix); sections = []

    # hits per stem, then snapped onto the grid when they sit within 40 ms of a 16th (keeps the swing of real hits otherwise)
    def snap(ts):
        q = iv / 4; g = t0 + np.round((ts - t0) / q) * q
        return [round(float(x if abs(x - y) > .04 else y), 3) for x, y in zip(ts, g)]
    kicks_r = hits(st["drums"], 0, 150, .18, floor=.08)
    snares_r = hits(st["drums"], 1500, 5000, .14, k=2.0, floor=.06)
    hats_r = hits(st["drums"], 7000, SR / 2 - 1, .06, k=2.0, floor=.03)

    # energy arc from drums + bass (the parts that make a drop), 10/s, normalised 10th..95th percentile like scanTrack
    eLowB = rms(band(st["bass"], 0, 200)); eD = rms(st["drums"]); eM = rms(mix)
    e = eM * .6 + (eLowB / (eLowB.max() + 1e-9) + eD / (eD.max() + 1e-9)) * eM.max() * .4
    hfps = 10; H = len(e) // 10; W = 100; cs = np.concatenate([[0], np.cumsum(e)])
    es = np.array([(cs[min(len(e), j * 10 + W)] - cs[max(0, j * 10 - W)]) / max(1, min(len(e), j * 10 + W) - max(0, j * 10 - W)) for j in range(H)])
    lo, hi = np.percentile(es, 10), np.percentile(es, 95); hype = np.clip((es - lo) / max(1e-9, hi - lo), 0, 1)

    # drops: drums + bass come back hard after a quieter stretch. Candidates are downbeats (and section starts when
    # allin1 ran); score = mean low-end energy over the next 4 s minus the quietest 2 s window of the previous 10 s.
    low = (eLowB / (eLowB.max() + 1e-9)) + rms(band(st["drums"], 0, 150)) / (rms(band(st["drums"], 0, 150)).max() + 1e-9)
    lowS = np.convolve(low, np.ones(50) / 50, "same")
    def score(t):
        f = int(t * 100); post = low[f:f + 400].mean() if f + 400 < len(low) else 0
        pre = min([lowS[k:k + 200].mean() for k in range(max(0, f - 1000), max(1, f - 100), 50)] or [post])
        return post - pre, post
    # candidates on every beat (plus allin1 section starts); each is pinned to the hit itself = the biggest linear jump in
    # low end within +-0.6 s. Breakbeats can lock the comb half a beat off, so (as scanTrack v5) the drop hits vote on the
    # half-beat phase, then everything snaps to the grid.
    def hit(t):
        f0, f1 = max(2, int((t - .6) * 100)), min(len(low) - 1, int((t + .6) * 100))
        r = low[f0:f1] - low[f0 - 2:f1 - 2]; return (f0 + int(np.argmax(r))) / 100
    cands = list(beats) + [s["t"] for s in sections if s["k"] in ("chorus", "inst", "solo")]
    sc = sorted(((score(t), t) for t in cands if 10 < t < dur - 8), key=lambda x: -x[0][0])
    pmax = max([p for (_, p), _ in sc] or [1])
    raw = []
    for (d, p), t in sc:
        if d > .45 * pmax and p > .6 * pmax:
            h = hit(t)
            if all(abs(h - q) > 24 for q in raw): raw.append(h)
    err = lambda o: sum(abs((h - t0 - o) / iv - round((h - t0 - o) / iv)) for h in raw)
    if raw and err(iv / 2) < err(0) - .1 * len(raw):
        t0 = (t0 + iv / 2) % iv; beats = np.arange(t0, dur, iv)
    drops = sorted({round(float(t0 + round((h - t0) / iv) * iv), 3) for h in raw})
    anchor = round((drops[0] - t0) / iv) if drops else 0
    shift = ((16 - anchor % 16) % 16) + 16 * int(np.ceil(max(0, -anchor) / 16))
    if drops or not len(downbeats): downbeats = beats[[i for i in range(len(beats)) if (i + shift) % 4 == 0]]
    kicks, snares, hats = snap(kicks_r), snap(snares_r), snap(hats_r)

    cue = {"v": 1, "name": name, "slug": slug, "dur": round(dur, 3), "bpm": round(bpm, 3), "iv": iv, "t0": t0, "shift": shift,
           "hfps": hfps, "hype": [round(float(x), 3) for x in hype], "drops": drops,
           "notes": bass_notes(eLowB), "beats": [round(float(b), 3) for b in beats], "downbeats": [round(float(b), 3) for b in downbeats],
           "sections": sections, "kicks": kicks, "snares": snares, "hats": hats,
           "env": {"fps": 20, "d": env(st["drums"]), "b": env(st["bass"]), "v": env(st["vocals"]), "o": env(st["other"])},
           "src": {"stems": bool(a.stems), "struct": bool(S)}}
    os.makedirs(a.out, exist_ok=True); p = os.path.join(a.out, slug + ".json")
    json.dump(cue, open(p, "w"), separators=(",", ":"))
    ix_p = os.path.join(a.out, "index.json"); ix = json.load(open(ix_p)) if os.path.exists(ix_p) else []
    ix = [q for q in ix if q["slug"] != slug] + [{"slug": slug, "name": name, "dur": cue["dur"]}]
    json.dump(sorted(ix, key=lambda q: q["slug"]), open(ix_p, "w"), indent=1)
    print(f"{name}: {bpm:.1f} BPM, drops {drops}, {len(kicks)} kicks, {len(snares)} snares, {len(hats)} hats, {len(cue['notes'])} bass notes, {len(sections)} sections -> {p}")

if __name__ == "__main__": main()
