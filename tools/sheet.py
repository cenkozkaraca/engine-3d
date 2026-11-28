import sys, glob
from PIL import Image, ImageDraw
fs = sorted(glob.glob(sys.argv[1] + "/*.jpg")); cols = int(sys.argv[3]) if len(sys.argv) > 3 else 4; tw = int(sys.argv[4]) if len(sys.argv) > 4 else 480
im0 = Image.open(fs[0]); th = int(tw * im0.height / im0.width); rows = (len(fs) + cols - 1) // cols
S = Image.new("RGB", (cols * tw, rows * th), "white"); d = ImageDraw.Draw(S)
for i, f in enumerate(fs):
    x, y = (i % cols) * tw, (i // cols) * th; S.paste(Image.open(f).resize((tw, th)), (x, y)); d.text((x + 6, y + 4), f.split("/")[-1][:-4], fill="black")
S.save(sys.argv[2], quality=85); print(sys.argv[2], len(fs))
