# Reel-Generator

REEL is a dependency-free WebGL2 engine for audio-reactive visuals. It ships with ten boards, and each one has its own artistic concept.

## Run it
```
python3 -m http.server 8777
```
Then open `http://localhost:8777/?board=murmuration`.

**Controls:**
- Board picker
- **auto-VJ**: the director changes boards on phrases and cuts on drops
- **load track** / **mic**: real audio analysis
- **record 8s loop**: exports a deterministic WebM

With no audio loaded, a synthetic 140 BPM clock with a build/drop arc drives everything.

See [CLAUDE.md](CLAUDE.md) for the architecture, shader conventions, quality bar, performance budget and the board contract.
