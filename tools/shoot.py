#!/usr/bin/env python3
"""REEL headless render rig: renders boards at given times on SwiftShader, saves frames + contact sheet + timing.
usage: shoot.py out.png board[,board...] t1,t2,... [w h]   (serve /root/reel on :8777 first)"""
import sys, json, time, base64
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw
out, boards, times = sys.argv[1], sys.argv[2].split(","), [float(x) for x in sys.argv[3].split(",")]
W, H = (int(sys.argv[4]), int(sys.argv[5])) if len(sys.argv) > 5 else (640, 360)
warm = int(sys.argv[6]) if len(sys.argv) > 6 else 20
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    pg = b.new_page(viewport={"width": W, "height": H}); pg.set_default_timeout(600000); errs = []
    pg.on("console", lambda m: errs.append(m.text) if m.type in ("error", "warning") else None); pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(f"http://127.0.0.1:8777/index.html?test=1&w={W}&h={H}&scale=1&board={boards[0]}"); pg.wait_for_function("window.seek", timeout=60000)
    pg.evaluate("document.getElementById('ui').style.display='none';document.getElementById('info').style.display='none'")
    shots = []
    for bd in boards:
        t0 = time.time(); pg.evaluate(f"REEL.start('{bd}')")
        while not pg.evaluate(f"boardReady('{bd}')"):
            if time.time() - t0 > 240 or errs and any("failed" in e for e in errs): break
            time.sleep(.5)
        comp = time.time() - t0
        for t in times:
            r = pg.evaluate(f"seek('{bd}', {t}, {warm})"); f = f"/tmp/reel_{bd}_{t}.png"; open(f, "wb").write(base64.b64decode(r["img"].split(",")[1])); shots.append((bd, t, f, r, comp))
            print(bd, t, "ok" if r["ok"] else "NOT READY", f"{r['ms']:.0f}ms/frame (cpu)", f"compile {comp:.1f}s", flush=True)
    for e in errs[:30]: print("ERR", e[:3000])
    b.close()
cols = len(times); rows = len(boards); tw, th = W // 2 if W > 800 else W, (H // 2 if W > 800 else H)
sheet = Image.new("RGB", (cols * tw, rows * (th + 14)), "black"); d = ImageDraw.Draw(sheet)
for i, (bd, t, f, r, c) in enumerate(shots):
    im = Image.open(f).convert("RGB").resize((tw, th)); x, y = (i % cols) * tw, (i // cols) * (th + 14); sheet.paste(im, (x, y + 14)); d.text((x + 3, y + 1), f"{bd} t={t}", fill=(200, 200, 200))
sheet.save(out); print("sheet", out)
