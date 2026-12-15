"""Store icons (80 x 80 and 144 x 144) in the style of the other PET Projects
apps: pixel art on a 23 x 23 grid (2 px black outline, white fill, black
2 px strokes, one accent colour), scaled x2 and x4 in whole pixels and
centred on one flat palette colour. Design: a temperature wave over rain bars.
Run: python3 store/art/make_store_icons.py
"""
import math
import os
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
N = 23
BLACK = (0, 0, 0, 255)
WHITE = (255, 255, 255, 255)
BG = (0x00, 0xAA, 0xAA)            # Tiffany Blue
ACCENT = (0x00, 0x55, 0xAA, 255)   # Cobalt Blue: the rain bars

art = Image.new('RGBA', (N, N), (0, 0, 0, 0))
d = ImageDraw.Draw(art)
# Rounded square: 2 px outline, white inside, corner pixels cut
d.rectangle((0, 0, N - 1, N - 1), fill=BLACK)
d.rectangle((2, 2, N - 3, N - 3), fill=WHITE)
for p in ((0, 0), (N - 1, 0), (0, N - 1), (N - 1, N - 1)):
    art.putpixel(p, (0, 0, 0, 0))
# Temperature wave, 2 px thick
x0, x1, y0, amp = 4, 18, 8, 3
prev = None
for x in range(x0, x1 + 1):
    y = round(y0 - amp * math.sin((x - x0) / (x1 - x0) * 2 * math.pi))
    lo, hi = (y, y) if prev is None else (min(y, prev), max(y, prev))
    d.rectangle((x, lo, x, hi + 1), fill=BLACK)
    prev = y
# Rain bars
for i, h in enumerate((4, 7, 5)):
    d.rectangle((6 + i * 4, 18 - h, 7 + i * 4, 17), fill=ACCENT)

for size, k in ((144, 4), (80, 2)):
    out = Image.new('RGB', (size, size), BG)
    big = art.resize((N * k, N * k), Image.NEAREST)
    o = (size - N * k) // 2
    out.paste(big, (o, o), big)
    out.save(os.path.join(HERE, 'store-icon-%d.png' % size))
