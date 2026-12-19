"""Unpack every clip in videos_long/ (UWIN's own footage) and videos_ai/ (photos animated by an image-to-video model;
large, kept out of git) into vframes/<key>/f0001.jpg ... at 30 fps, and write vframes/index.json (frame counts).
Clips made at another frame rate are blended to 30 fps, so slow camera moves stay smooth.
Run before tools/build_long.py; long.js reads these frames one by one while rendering."""
import glob, json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
clips = {}
for folder in ('videos_ai', 'videos_long'):  # own footage wins over an AI clip of the same key
    for f in sorted(glob.glob(os.path.join(HERE, folder, '*.mp4'))): clips[os.path.basename(f)[:-4]] = f

def unpack(item):
    key, f = item; d = os.path.join(HERE, 'vframes', key); os.makedirs(d, exist_ok=True)
    if not os.path.exists(os.path.join(d, 'f0001.jpg')):
        rate = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=r_frame_rate', '-of', 'csv=p=0', f],
                              capture_output=True, text=True).stdout.strip()
        vf = 'fps=30' if rate in ('30/1', '30000/1001') else 'framerate=fps=30'
        subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', f, '-vf', vf + ',scale=1920:-2', '-q:v', '3', os.path.join(d, 'f%04d.jpg')], check=True)
    return key, len(glob.glob(os.path.join(d, 'f*.jpg')))

with ThreadPoolExecutor(4) as ex: idx = dict(ex.map(unpack, sorted(clips.items())))
json.dump(idx, open(os.path.join(HERE, 'vframes', 'index.json'), 'w'))
print(len(idx), 'clips,', sum(idx.values()), 'frames')
# a brand printed on the coffee cup is blurred in its frames (harmless to repeat: blurred frames no longer match)
import subprocess, sys
for k in ('ipoh_coffee',):
    if k in idx: subprocess.run([sys.executable, os.path.join(HERE, 'tools', 'blur_logo.py'), os.path.join(HERE, 'vframes', k)], check=True)
