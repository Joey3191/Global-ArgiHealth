"""Unpack every clip in videos_long/ into vframes/<key>/f0001.jpg ... (30 fps) and write vframes/index.json (frame counts).
Run before tools/build_long.py; long.js reads these frames one by one while rendering."""
import glob, json, os, subprocess
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
idx = {}
for f in sorted(glob.glob(os.path.join(HERE, 'videos_long', '*.mp4'))):
    key = os.path.basename(f)[:-4]; d = os.path.join(HERE, 'vframes', key); os.makedirs(d, exist_ok=True)
    if not os.path.exists(os.path.join(d, 'f0001.jpg')):
        subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', f, '-vf', 'fps=30', '-q:v', '3', os.path.join(d, 'f%04d.jpg')], check=True)
    idx[key] = len(glob.glob(os.path.join(d, 'f*.jpg')))
json.dump(idx, open(os.path.join(HERE, 'vframes', 'index.json'), 'w'))
print(idx)
