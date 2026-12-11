"""Store icons for Carbon Weather (PET Projects).

Drawn on a 24 x 24 pixel grid and scaled by whole numbers, so both sizes
stay crisp: 144 px (x6) and 48 px (x2). Pebble 64-colour palette only.
Run: python3 store/art/make_icons.py
"""
import math
import os
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
N = 24
BG = (0x00, 0x00, 0x00)
SUN = (0xFF, 0xFF, 0x00)    # Yellow (the watch's sun)
CLOUD = (0xFF, 0xFF, 0xFF)  # White
RAIN = (0x55, 0xAA, 0xFF)   # Picton Blue (the chance line)


def grid():
    g = [[BG] * N for _ in range(N)]

    def put(x, y, c):
        if 0 <= x < N and 0 <= y < N:
            g[y][x] = c

    # Sun: disc and 8 rays, upper left
    sx, sy = 8.5, 8.5
    for y in range(N):
        for x in range(N):
            if (x + 0.5 - sx) ** 2 + (y + 0.5 - sy) ** 2 <= 3.6 ** 2:
                put(x, y, SUN)
    for a in range(0, 360, 45):
        r = math.radians(a)
        for d in (5.6, 6.6):
            put(int(sx + d * math.cos(r)), int(sy + d * math.sin(r)), SUN)

    # Cloud: three bumps and a flat base, with a 1 px gap cut out of the sun
    def in_cloud(x, y, grow=0.0):
        px, py = x + 0.5, y + 0.5
        bumps = [(15.0, 11.5, 4.6), (9.8, 14.0, 3.3), (20.0, 14.2, 3.0)]
        if any((px - cx) ** 2 + (py - cy) ** 2 <= (r + grow) ** 2 for cx, cy, r in bumps):
            return py <= 17.0 + grow
        return 9.8 - grow <= px <= 20.6 + grow and 13.5 - grow <= py <= 17.0 + grow

    for y in range(N):
        for x in range(N):
            if in_cloud(x, y, 1.0) and not in_cloud(x, y):
                put(x, y, BG)
            if in_cloud(x, y):
                put(x, y, CLOUD)

    # Rain bars hanging under the cloud, as on the watch
    for x0, h in ((9, 2), (13, 4), (17, 3)):
        for y in range(19, 19 + h):
            put(x0, y, RAIN)
            put(x0 + 1, y, RAIN)
    return g


def render(path, scale):
    g = grid()
    im = Image.new("RGB", (N * scale, N * scale), BG)
    px = im.load()
    for y in range(N * scale):
        for x in range(N * scale):
            px[x, y] = g[y // scale][x // scale]
    im.save(path)


if __name__ == "__main__":
    render(os.path.join(HERE, "icon-144.png"), 6)
    render(os.path.join(HERE, "icon-48.png"), 2)
