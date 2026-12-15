#!/bin/sh
# renders/<shot>/####.png -> assets/video/<shot>.mp4 (H.264, 30 fps, keyframe every half second so beat-locked seeks are cheap)
cd "$(dirname "$0")/.." || exit 1
for d in renders/*/; do s=$(basename "$d"); [ -f "$d/0001.png" ] || continue
  ffmpeg -y -loglevel error -framerate 30 -i "$d/%04d.png" -c:v libx264 -preset slow -crf ${CRF:-18} -pix_fmt yuv420p -g 15 -movflags +faststart -an "assets/video/$s.mp4" && echo "assets/video/$s.mp4"
done
