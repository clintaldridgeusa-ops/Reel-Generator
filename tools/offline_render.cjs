// Offline song render: drives a board frame by frame on a deterministic clock with the real track
// (scanTrack map + a fake AnalyserNode that FFTs the decoded file at the playhead), then muxes the audio.
// SwiftShader-safe: speed doesn't matter, every frame is exact. Usage (server on :8777 in repo root):
//   node tools/offline_render.cjs <board> <audio file> <out.mp4> [fps=30] [w=960] [h=432] [t0=0] [t1=end]
const { chromium } = require("playwright"); const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const [board, audio, out, fps = "30", W = "960", H = "432", T0 = "0", T1 = ""] = process.argv.slice(2);
(async () => {
  const tmp = fs.mkdtempSync("/tmp/offr-"); const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const pg = await b.newPage({ viewport: { width: +W, height: +H } }); pg.on("pageerror", e => console.log("pageerror", String(e)));
  await pg.goto(`http://localhost:8777/index.html?board=${board}&w=${W}&h=${H}&test`); await pg.waitForTimeout(2000);
  const bytes = fs.readFileSync(audio).toString("base64");
  const dur = await pg.evaluate(async ({ bytes, board, fps, t0 }) => {
    const { Analyzer, scanTrack } = await import("./core/audio.js"); const E = window.REEL;
    const ab = Uint8Array.from(atob(bytes), c => c.charCodeAt(0)).buffer, buf = await new OfflineAudioContext(2, 1, 44100).decodeAudioData(ab);
    const M = scanTrack(buf), L = buf.getChannelData(0), R = buf.numberOfChannels > 1 ? buf.getChannelData(1) : L, N = 2048, sr = buf.sampleRate;
    const win = Float32Array.from({ length: N }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / N)), re = new Float32Array(N), im = new Float32Array(N), sm = new Float32Array(N / 2);
    const fft = () => { for (let i = 1, j = 0; i < N; i++) { let bit = N >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
      for (let len = 2; len <= N; len <<= 1) { const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a); for (let i = 0; i < N; i += len) { let cr = 1, ci = 0; for (let k = 0; k < len / 2; k++) { const ur = re[i + k], ui = im[i + k], vr = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci, vi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr; re[i + k] = ur + vr; im[i + k] = ui + vi; re[i + k + len / 2] = ur - vr; im[i + k + len / 2] = ui - vi; const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr; } } } };
    const el = { currentTime: 0 };
    const an = { fftSize: 2048, smoothingTimeConstant: .2, frequencyBinCount: N / 2, context: { sampleRate: sr },
      getByteFrequencyData(arr) { const s0 = Math.floor(el.currentTime * sr) - N; for (let i = 0; i < N; i++) { const k = s0 + i; re[i] = k >= 0 && k < L.length ? (L[k] + R[k]) * .5 * win[i] : 0; im[i] = 0; } fft();
        for (let i = 0; i < N / 2; i++) { const m = Math.hypot(re[i], im[i]) / N; sm[i] = .2 * sm[i] + .8 * m; const db = 20 * Math.log10(sm[i] + 1e-12); arr[i] = Math.max(0, Math.min(255, (db + 100) / 70 * 255)); } } };
    const A = new Analyzer(an); A.setTrack(M, el); E.audio = A; E.start(board); E.fixedScale = true; E.scale = 1;
    E.loop = { L: 1e9, fps, f: Math.round(t0 * fps) }; const step = E.frame.bind(E);
    window.__off = () => { el.currentTime = E.loop.f / fps; step(performance.now()); E.gx.gl.finish(); return document.querySelector("canvas").toDataURL("image/jpeg", .92); };
    return M.dur; }, { bytes, board, fps: +fps, t0: +T0 });
  const t1 = T1 ? +T1 : dur, n = Math.round((t1 - +T0) * +fps); const st = Date.now();
  for (let i = 0; i < 20 && !(await pg.evaluate(id => window.boardReady(id), board)); i++) await pg.waitForTimeout(500);
  for (let i = 0; i < n; i++) { const d = await pg.evaluate(() => window.__off()); fs.writeFileSync(path.join(tmp, `f${String(i).padStart(5, "0")}.jpg`), Buffer.from(d.split(",")[1], "base64"));
    if (i % 300 === 0) console.log(`frame ${i}/${n} ${((Date.now() - st) / 1000).toFixed(0)}s`); }
  await b.close();
  execFileSync("ffmpeg", ["-v", "error", "-y", "-framerate", fps, "-i", path.join(tmp, "f%05d.jpg"), "-ss", T0, "-i", audio, "-t", String(t1 - +T0), "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-preset", "medium", "-c:a", "aac", "-b:a", "192k", "-shortest", out]);
  fs.rmSync(tmp, { recursive: true }); console.log("wrote", out); })();
