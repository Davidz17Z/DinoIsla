SF=MuseScore_General_Full.sf3
printf '%s\n' "$@" | xargs -P4 -I{} sh -c "fluidsynth -ni -q -g 0.55 -r 44100 -R 1 -C 0 -o synth.reverb.room-size=0.82 -o synth.reverb.damp=0.35 -o synth.reverb.width=0.9 -o synth.reverb.level=0.85 -F {}.wav $SF {}.mid >{}.log 2>&1"
for p in "$@"; do echo "$p $(ffmpeg -hide_banner -i $p.wav -af ebur128=peak=true:framelog=quiet -f null - 2>&1 | grep -E " I:| LRA:|Peak:|Duration" | tr -s ' ' | tr '\n' ' ')"; done
