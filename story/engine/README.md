# Story engine (three.js). Do not change characters, set or voices between parts.
Setup: python venv at /home/claude/kit/.venv (kokoro-onnx soundfile numpy espeakng-loader), Kokoro model files in /home/claude/kit/models;
`mkdir -p /home/claude/story-work && cd /home/claude/story-work && npm init -y && npm i three@0.170.0` (playwright is global).

A new part = one new file in episodes/ (copy episodes/s01-p1.json). No code changes needed.
    bash build.sh episodes/s01-p2.json /home/claude/story-work/s01p2 stills 1,5,9   # check frames first
    bash build.sh episodes/s01-p2.json /home/claude/story-work/s01p2                # final.mp4 (about 5 min)
After editing a script, set REVOICE=1 so the voices are remade.

Line fields: who (taz|moe), text (caption), say (spoken form, spell out numbers), shot (two|medium|close|push|low),
gesture (idle|explain|point|raise|cheer|shrug|phone|facepalm|chin), mood (calm|happy|shocked|sheepish|confused|serious),
pause (seconds before the line), sfx (pop|ding|thud|taps|womp), other (gesture/mood of the listener).
From part 2 on, open with a short recap line. Voices: Taz am_onyx, Moe am_puck.
Episode header for the intro title card: intro (6.0), season, titleTop, titleBottom, part. Each line can also set `hold` (gap after it).
