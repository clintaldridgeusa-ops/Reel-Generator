// Supersampled export (12/18): the offline song render (tools/offline_render.cjs), but every frame is drawn at SS x the output
// size and scaled down with a Lanczos filter, so edges and fine lines come out clean. A quality fix, not a speed fix: it costs
// render time once, and the board then plays the result as a video. Same deterministic clock + real track + cue sheet.
//   node tools/ss_export.cjs <board> <audio file> <out.mp4> [fps=30] [w=1920] [h=864] [t0=0] [t1=end] [--ss=2] [--clip=NAME] [--raw] [--gpu] [--noaudio]
//   --clip=NAME pins one mixer clip (GT_SCENE / BD_SCENE), --raw = clip as drawn (VJ_RAW, no mixer FX), --gpu = real Chrome GPU
//   (Clint's 3080; without it SwiftShader, slow but exact), --noaudio = video only (for a board video clip).
const { chromium } = require("playwright"); const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const argv = process.argv.slice(2), flag = k => { const a = argv.find(x => x.startsWith("--" + k)); return a ? (a.includes("=") ? a.split("=")[1] : true) : null; };
const [board, audio, out, fps = "30", W = "1920", H = "864", T0 = "0", T1 = ""] = argv.filter(x => !x.startsWith("--"));
const SS = +(flag("ss") || 2), CLIP = flag("clip"), RW = Math.round(+W * SS), RH = Math.round(+H * SS);
(async () => {
  const tmp = fs.mkdtempSync("/tmp/offr-"); const b = await chromium.launch(flag("gpu") ? { headless: false, channel: "chrome", args: ["--ignore-gpu-blocklist"] } : { args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const pg = await b.newPage({ viewport: { width: Math.min(RW, 1920), height: Math.min(RH, 1080) } });
  await pg.addInitScript(({ clip, raw, hd }) => { window.VJ_HDMAX = hd; if (clip) { window.GT_SCENE = clip; window.BD_SCENE = clip; } if (raw) window.VJ_RAW = 1; }, { clip: CLIP, raw: !!flag("raw"), hd: RW }); pg.on("pageerror", e => console.log("pageerror", String(e)));
  await pg.goto(`http://localhost:8777/index.html?board=${board}&w=${RW}&h=${RH}&test`); await pg.waitForTimeout(2000);
  const bytes = fs.readFileSync(audio).toString("base64");
  const dur = await pg.evaluate(async ({ bytes, board, fps, t0 }) => {
    const { Analyzer, scanTrack } = await import("./core/audio.js"); const E = window.REEL;
    const ab = Uint8Array.from(atob(bytes), c => c.charCodeAt(0)).buffer, buf = await new OfflineAudioContext(2, 1, 44100).decodeAudioData(ab);
    const M = scanTrack(buf); try { const ix = await (await fetch("cues/index.json")).json(), q = ix.find(q => Math.abs(q.dur - buf.duration) < 1.5); if (q) M.cue = await (await fetch(`cues/${q.slug}.json`)).json(); } catch (e) {}
    const L = buf.getChannelData(0), R = buf.numberOfChannels > 1 ? buf.getChannelData(1) : L, N = 2048, sr = buf.sampleRate;
    const win = Float32Array.from({ length: N }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / N)), re = new Float32Array(N), im = new Float32Array(N), sm = new Float32Array(N / 2);
    const fft = () => { for (let i = 1, j = 0; i < N; i++) { let bit = N >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
      for (let len = 2; len <= N; len <<= 1) { const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a); for (let i = 0; i < N; i += len) { let cr = 1, ci = 0; for (let k = 0; k < len / 2; k++) { const ur = re[i + k], ui = im[i + k], vr = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci, vi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr; re[i + k] = ur + vr; im[i + k] = ui + vi; re[i + k + len / 2] = ur - vr; im[i + k + len / 2] = ui - vi; const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr; } } } };
    const el = { currentTime: 0 };
    const an = { fftSize: 2048, smoothingTimeConstant: .2, frequencyBinCount: N / 2, context: { sampleRate: sr },
      getByteFrequencyData(arr) { const s0 = Math.floor(el.currentTime * sr) - N; for (let i = 0; i < N; i++) { const k = s0 + i; re[i] = k >= 0 && k < L.length ? (L[k] + R[k]) * .5 * win[i] : 0; im[i] = 0; } fft();
        for (let i = 0; i < N / 2; i++) { const m = Math.hypot(re[i], im[i]) / N; sm[i] = .2 * sm[i] + .8 * m; const db = 20 * Math.log10(sm[i] + 1e-12); arr[i] = Math.max(0, Math.min(255, (db + 100) / 70 * 255)); } } };
    const A = new Analyzer(an); A.setTrack(M, el); E.audio = A; E.start(board); E.fixedScale = true; E.scale = 1;
    E.loop = { L: 1e9, fps, f: Math.round(t0 * fps) }; const step = E.frame.bind(E);
    window.__off = () => { el.currentTime = E.loop.f / fps; step(performance.now()); E.gx.gl.finish(); return document.querySelector("canvas").toDataURL("image/png"); };
    return M.dur; }, { bytes, board, fps: +fps, t0: +T0 });
  const t1 = T1 ? +T1 : dur, n = Math.round((t1 - +T0) * +fps); const st = Date.now();
  for (let i = 0; i < 20 && !(await pg.evaluate(id => window.boardReady(id), board)); i++) await pg.waitForTimeout(500);
  for (let i = 0; i < n; i++) { const d = await pg.evaluate(() => window.__off()); fs.writeFileSync(path.join(tmp, `f${String(i).padStart(5, "0")}.png`), Buffer.from(d.split(",")[1], "base64"));
    if (i % 300 === 0) console.log(`frame ${i}/${n} ${((Date.now() - st) / 1000).toFixed(0)}s`); }
  await b.close();
  const vf = `scale=${W}:${H}:flags=lanczos,format=yuv420p`, aud = flag("noaudio") ? [] : ["-ss", T0, "-i", audio, "-t", String(t1 - +T0)];
  execFileSync("ffmpeg", ["-v", "error", "-y", "-framerate", fps, "-i", path.join(tmp, "f%05d.png"), ...aud, "-map", "0:v", ...(aud.length ? ["-map", "1:a", "-c:a", "aac", "-b:a", "192k", "-shortest"] : []),
    "-vf", vf, "-c:v", "libx264", "-crf", "16", "-preset", "slow", "-g", String(+fps), "-movflags", "+faststart", out]);
  fs.rmSync(tmp, { recursive: true }); console.log("wrote", out); })();
