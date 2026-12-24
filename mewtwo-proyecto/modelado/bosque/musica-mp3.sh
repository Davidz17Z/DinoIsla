# Pasa los .wav a mp3 con el volumen de cada pieza (LUFS). Uso: sh musica-mp3.sh pieza:volumen:segundos …   → musica-<pieza>.mp3 (PC) y musica-<pieza>-movil.mp3
printf '%s\n' "$@" | xargs -P4 -I{} sh -c 'IFS=: read n q d <<X
$1
X
i=$(ffmpeg -hide_banner -i $n.wav -af ebur128=framelog=quiet -f null - 2>&1 | grep " I:" | tail -1 | tr -dc "0-9.-");g=$(python3 -c "print($q-($i))")
f="volume=${g}dB,alimiter=limit=0.86:attack=6:release=120:level=disabled";ffmpeg -v error -y -i $n.wav -t $d -af "$f" -c:a libmp3lame -b:a 128k musica-$n.mp3;ffmpeg -v error -y -i $n.wav -t $d -af "$f" -ar 24000 -c:a libmp3lame -b:a 64k musica-$n-movil.mp3' _ {}
