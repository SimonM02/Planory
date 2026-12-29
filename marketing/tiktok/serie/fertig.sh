#!/bin/bash
# Bild + Ton zusammenfügen, Lautstärke auf −14 LUFS (TikTok). bash fertig.sh <film-ordner> <ton-ordner> [folge …]
cd "$(dirname "$0")"; F=$1; T=$2; shift 2; L=${@:-$(python3 -c "from folgen import F; print(*F)")}
for f in $L; do ffmpeg -y -loglevel error -i "$F/$f.mp4" -i "$T/$f.wav" -c:v copy -af "loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000" -c:a aac -b:a 160k -shortest -movflags +faststart "$f.mp4" && echo "$f fertig"; done
