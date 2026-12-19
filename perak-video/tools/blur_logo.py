# Blurs gold lettering printed on a dark cup or saucer (a brand logo) in extracted clip frames, frame by frame.
# Run after tools/video_frames.py:  python3 tools/blur_logo.py vframes/ipoh_coffee
# Gold text is found as warm, bright pixels lying on dark ground; the coffee's foam sits inside the white rim, away from the dark.
import glob, os, sys
import numpy as np
from PIL import Image, ImageFilter

d = sys.argv[1]
for f in sorted(glob.glob(os.path.join(d, 'f*.jpg'))):
    im = Image.open(f).convert('RGB'); W, H = im.size
    sm = im.resize((480, 270), Image.BILINEAR)
    a = np.asarray(sm).astype(np.float32); R, G, B = a[..., 0], a[..., 1], a[..., 2]
    Y = .299 * R + .587 * G + .114 * B
    dark = Image.fromarray(((Y < 60) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(13))
    gold = (R - B > 35) & (G - B > 25) & (Y > 40)  # yellow, not brown: the lettering is gold, the cup and saucer are brown
    m = gold & (np.asarray(dark) > 0)
    mask = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.MaxFilter(5))
    mask = mask.filter(ImageFilter.GaussianBlur(4)).resize((W, H), Image.BILINEAR)
    if not np.asarray(mask).any():
        continue
    soft = sm.filter(ImageFilter.GaussianBlur(10)).resize((W, H), Image.BILINEAR)
    Image.composite(soft, im, mask).save(f, quality=95)
print('blurred', d)
