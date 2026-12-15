#!/bin/sh
# renders/<shot>/####.png -> assets/video/<shot>.mp4 with a bloom pass (bright parts blurred and screened back on) (H.264, 30 fps, keyframe every half second so beat-locked seeks are cheap)
cd "$(dirname "$0")/.." || exit 1
for d in renders/*/; do s=$(basename "$d"); [ -f "$d/0001.png" ] || continue
  ffmpeg -y -loglevel error -framerate 30 -i "$d/%04d.png" -filter_complex "[0]format=gbrp,split[a][b];[b]colorlevels=rimin=0.55:gimin=0.55:bimin=0.55,gblur=sigma=${GLOW:-22}[g];[a][g]blend=all_mode=screen:all_opacity=${GLOWA:-0.7},format=yuv420p" -c:v libx264 -preset slow -crf ${CRF:-18} -pix_fmt yuv420p -g 15 -movflags +faststart -an "assets/video/$s.mp4" && echo "assets/video/$s.mp4"
done
