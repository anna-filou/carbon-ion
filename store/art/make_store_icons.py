"""Store icons (80 x 80 and 144 x 144) from the launcher icon, in the
style of the other PET Projects apps: the pixel art with a black outline,
scaled by whole numbers (x2, x4) and centred on one palette colour.
Run: python3 store/art/make_store_icons.py
"""
import os
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
BG = (0xAA, 0x55, 0xFF)  # Lavender Indigo

icon = Image.open(os.path.join(ROOT, 'resources/images/menu_icon.png')).convert('RGBA')
art = Image.new('RGBA', (27, 27), (0, 0, 0, 0))
ImageDraw.Draw(art).rounded_rectangle((0, 0, 26, 26), radius=5, fill=(0, 0, 0, 255))
art.paste(icon, (1, 1), icon)

for size, k in ((144, 4), (80, 2)):
    out = Image.new('RGB', (size, size), BG)
    big = art.resize((27 * k, 27 * k), Image.NEAREST)
    o = (size - 27 * k) // 2
    out.paste(big, (o, o), big)
    out.save(os.path.join(HERE, 'store-icon-%d.png' % size))
