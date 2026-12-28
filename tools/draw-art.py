"""Draws every picture of the backyard. Run `python3 tools/draw-art.py` (needs Pillow) after a change.

Items are drawn in place on a canvas the size of the scene, then cropped. Where each one goes is
written to src/config/backyardArt.json.
"""
import json
import math
import random
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'public/art'
W, H = 195, 176
GROUND = 86
LINE = '#120d0c'


def rgb(h, a=255):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (a,)


def new(w=W, h=H, c=None):
    return Image.new('RGBA', (w, h), rgb(c) if c else (0, 0, 0, 0))


class Pen:
    def __init__(self, im):
        self.im, self.d = im, ImageDraw.Draw(im)

    def box(self, x, y, w, h, c):
        if w > 0 and h > 0:
            self.d.rectangle((x, y, x + w - 1, y + h - 1), fill=rgb(c))

    def poly(self, pts, c):
        self.d.polygon(pts, fill=rgb(c))

    def line(self, pts, c, width=1):
        self.d.line(pts, fill=rgb(c), width=width)

    def oval(self, x, y, w, h, c):
        self.d.ellipse((x, y, x + w - 1, y + h - 1), fill=rgb(c))

    def dither(self, y0, y1, a, b, x0=0, x1=W):
        grid = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]
        for y in range(y0, y1):
            t = (y - y0) / (y1 - y0)
            for x in range(x0, x1):
                self.im.putpixel((x, y), rgb(b if t * 16 > grid[y % 4][x % 4] + .5 else a))


def outline(im, c=LINE):
    w, h = im.size
    src, out = im.load(), im.copy()
    dst = out.load()
    for y in range(h):
        for x in range(w):
            if src[x, y][3] == 0 and any(
                0 <= x + a < w and 0 <= y + b < h and src[x + a, y + b][3] == 255
                for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                dst[x, y] = rgb(c)
    return out


def shadow(im, x, y, w, h=5):
    ov = new()
    ImageDraw.Draw(ov).ellipse((x, y, x + w - 1, y + h - 1), fill=(8, 20, 12, 110))
    ov.alpha_composite(im)
    return ov


# ---------- the empty backyard, at dusk ----------
def backyard():
    random.seed(7)
    im = new(c='#14203a')
    p = Pen(im)
    p.dither(0, 34, '#101a30', '#1c3548')
    p.dither(34, 72, '#1c3548', '#3f6a5c')
    for _ in range(38):
        x, y = random.randrange(W), random.randrange(42)
        p.box(x, y, 1, 1, random.choice(['#fff3cf', '#9db8c4', '#6f8fa0']))
    p.oval(112, 8, 15, 15, '#fff3cf')
    p.oval(115, 10, 4, 4, '#e2d2a0'); p.oval(120, 15, 3, 3, '#e2d2a0')
    for x, y, w in ((66, 20, 22), (72, 18, 10), (134, 30, 18)):
        p.box(x, y, w, 2, '#2e5060'); p.box(x + 3, y - 1, w - 8, 1, '#3f6570')
    # rooftops far away
    for x, y, w, c in ((44, 52, 20, '#182a30'), (60, 46, 14, '#1b3034'), (78, 54, 22, '#182a30'), (98, 48, 16, '#1b3034'), (120, 53, 22, '#182a30')):
        p.box(x, y, w, 40, c); p.poly([(x - 2, y), (x + w / 2, y - 8), (x + w + 1, y)], c)
        for wx in range(x + 3, x + w - 3, 6):
            if random.random() < .6: p.box(wx, y + 4, 2, 3, '#e8b04a')
    # fence
    for x in range(42, W, 8):
        c = random.choice(['#6b4c2e', '#73532f', '#644628'])
        p.box(x, 59, 7, 31, c); p.box(x, 59, 1, 31, '#8f6b42'); p.box(x + 6, 59, 1, 31, '#46301c')
        p.box(x + 1, 57, 5, 2, c); p.box(x + 1, 57, 5, 1, '#a27a4e'); p.box(x + 7, 58, 1, 32, '#2a1c10')
        if random.random() < .5: p.box(x + 3, random.randrange(66, 82), 1, 3, '#46301c')
    for y in (64, 80):
        p.box(42, y, W, 3, '#7d5a37'); p.box(42, y, W, 1, '#a27a4e'); p.box(42, y + 3, W, 1, '#3a2817')
    # lawn
    p.box(0, GROUND, W, H - GROUND, '#2f6b35')
    p.dither(GROUND, GROUND + 22, '#23532c', '#2f6b35')
    p.dither(140, H, '#2f6b35', '#275a30')
    for _ in range(420):
        x, y = random.randrange(W), random.randrange(GROUND + 1, H)
        p.box(x, y, 1, random.choice([1, 2, 2]), random.choice(['#3f8a42', '#24542c', '#4c9a4a', '#285f30']))
    for x in range(42, W, 3):
        p.box(x, GROUND + random.randrange(1, 4), 2, 5, random.choice(['#2f6b35', '#3a7d3c', '#24542c']))
    # path from the door
    for x, y, w, h in ((14, 100, 20, 5), (20, 109, 22, 6), (32, 119, 24, 6), (48, 130, 26, 7), (68, 141, 28, 7)):
        p.oval(x, y + 1, w, h, '#1c3f24'); p.oval(x, y, w, h, '#7f8a7c'); p.oval(x + 1, y, w - 4, h - 2, '#9ca896')
        p.box(x + w // 3, y + h // 2, 3, 1, '#6a7568')
    # house
    p.box(0, 20, 44, 78, '#241a14')
    for y in range(22, 96, 5):
        p.box(0, y, 42, 4, '#c9b48a' if y % 2 else '#c2ac82'); p.box(0, y, 42, 1, '#e3d1a6'); p.box(38, y, 4, 4, '#96815c')
    p.box(0, 94, 43, 4, '#6d7468'); p.box(0, 94, 43, 1, '#949c8c')
    p.poly([(0, 2), (36, 2), (50, 24), (0, 24)], '#241a14')
    for i, y in enumerate(range(4, 22, 4)):
        for x in range(-4 + (i % 2) * 4, 37 + i * 3, 8):
            p.box(max(0, x), y, 7, 3, random.choice(['#8f3b2c', '#9d4432', '#833426'])); p.box(max(0, x), y, 7, 1, '#bb5a42')
    p.box(0, 22, 50, 3, '#5d452c'); p.box(0, 22, 50, 1, '#8a6a45')
    p.box(8, 56, 22, 39, '#241a14'); p.box(10, 58, 18, 37, '#3f7a4a'); p.box(10, 58, 2, 37, '#5a9c62'); p.box(26, 58, 2, 37, '#2b5a34')
    p.box(13, 62, 12, 11, '#241a14'); p.box(14, 63, 10, 9, '#ffd36b'); p.box(14, 63, 10, 3, '#ffe9a8'); p.box(18, 63, 1, 9, '#241a14')
    p.box(13, 78, 12, 13, '#35683f'); p.box(24, 76, 2, 3, '#e8a21d')
    p.box(6, 95, 26, 3, '#8a8f82'); p.box(6, 95, 26, 1, '#b4baaa'); p.box(4, 98, 30, 3, '#6d7468'); p.box(4, 98, 30, 1, '#949c8c')
    p.box(8, 32, 24, 17, '#241a14'); p.box(10, 34, 20, 13, '#ffd36b'); p.box(10, 34, 20, 4, '#ffe9a8')
    p.box(19, 34, 2, 13, '#5d452c'); p.box(10, 40, 20, 1, '#5d452c'); p.box(7, 48, 26, 2, '#8a6a45')
    p.box(34, 60, 4, 6, '#241a14'); p.box(35, 61, 2, 4, '#fff3b0')
    # warm light on the lawn
    ov = new(); d = ImageDraw.Draw(ov)
    d.polygon([(8, 98), (32, 98), (62, 130), (6, 130)], fill=(255, 211, 107, 14))
    im.alpha_composite(ov)
    # tree
    p = Pen(im)
    p.oval(150, 93, 44, 8, '#1c3f24')
    p.poly([(167, 40), (180, 40), (181, 88), (188, 97), (160, 97), (167, 88)], LINE)
    p.poly([(168, 40), (179, 40), (180, 88), (185, 95), (163, 95), (168, 88)], '#6b4a2e')
    p.box(168, 44, 3, 46, '#8f6b42'); p.box(177, 44, 3, 46, '#46301c'); p.box(173, 60, 1, 14, '#46301c'); p.oval(171, 68, 5, 7, '#3a2817')
    p.poly([(170, 46), (142, 38), (142, 42), (170, 54)], LINE); p.poly([(170, 48), (142, 39), (142, 41), (170, 52)], '#6b4a2e')
    blobs = [(140, 14, 30, 24), (152, 0, 34, 28), (172, 8, 30, 28), (160, 18, 36, 28), (180, 24, 24, 22), (146, 24, 24, 18)]
    for x, y, w, h in blobs: p.oval(x - 1, y - 1, w + 2, h + 2, LINE)
    for x, y, w, h in blobs: p.oval(x, y, w, h, '#1f5a2e')
    for x, y, w, h in blobs: p.oval(x + 1, y, w - 6, h - 7, '#2f7a3a')
    for x, y, w, h in blobs: p.oval(x + 4, y + 1, w - 16, h - 14, '#4c9a45')
    px = im.load()
    for _ in range(260):
        x, y = random.randrange(140, W), random.randrange(0, 48)
        if px[x, y] in (rgb('#1f5a2e'), rgb('#2f7a3a'), rgb('#4c9a45')):
            p.box(x, y, 2, 1, random.choice(['#69b354', '#2a6e35', '#184a26']))
    return im


# ---------- tiles that make the scene taller on tall phones ----------
def sky_tile():
    random.seed(11)
    im = new(W, 64, '#101a30'); p = Pen(im)
    for _ in range(26):
        p.box(random.randrange(W), random.randrange(64), 1, 1, random.choice(['#fff3cf', '#9db8c4', '#6f8fa0']))
    return im


def lawn_tile():
    random.seed(12)
    im = new(W, 64, '#275a30'); p = Pen(im)
    for _ in range(300):
        p.box(random.randrange(W), random.randrange(62), 1, random.choice([1, 2, 2]), random.choice(['#33743a', '#1f4a27', '#3f8a42', '#22502a']))
    return im


# ---------- things to unlock ----------
def flowers(p):
    random.seed(3)
    for x, y in ((8, 118), (15, 124), (62, 98), (70, 103), (104, 96), (140, 158), (150, 164), (188, 148), (126, 100), (90, 166), (112, 170), (60, 160)):
        c = random.choice([('#ff8fab', '#ffd0dc'), ('#ffd54a', '#fff3b0'), ('#c9b8ff', '#ffffff'), ('#f3ead2', '#ffffff')])
        p.box(x + 1, y + 3, 1, 4, '#4c9a45'); p.box(x + 2, y + 5, 2, 1, '#4c9a45')
        p.box(x, y + 1, 3, 1, c[0]); p.box(x + 1, y, 1, 3, c[0]); p.box(x + 1, y + 1, 1, 1, '#e8a21d'); p.box(x, y + 1, 1, 1, c[1])


def lights(p):
    pts = [(44, 30), (62, 41), (82, 46), (102, 47), (122, 44), (142, 38)]
    p.line(pts, '#2a1c10')
    for i in range(12):
        x = 48 + i * 8
        y = next(a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]) for a, b in zip(pts, pts[1:]) if a[0] <= x <= b[0])
        c = ['#ffd54a', '#ff8f5a', '#7ccf6a', '#8ecbff'][i % 4]
        y = round(y)
        p.d.ellipse((x - 3, y - 1, x + 4, y + 6), fill=rgb(c, 50))
        p.box(x, y + 1, 2, 1, '#2a1c10'); p.box(x, y + 2, 2, 3, c); p.box(x, y + 2, 1, 1, '#ffffff')


def target(p):
    for r, c in ((10, '#5d452c'), (9, '#f3ead2'), (7, '#c94f3d'), (5, '#f3ead2'), (3, '#c94f3d'), (1, '#ffd54a')):
        p.oval(58 - r, 71 - r, 2 * r, 2 * r, c)
    p.line([(60, 69), (67, 64)], '#c9d3d8'); p.box(66, 62, 3, 3, '#4f9c3f')


def cat(p):
    f, d = '#e39a5c', '#b0673a'
    p.box(50, 50, 10, 7, f); p.box(50, 55, 10, 2, d); p.box(57, 45, 7, 7, f); p.box(57, 43, 2, 2, f); p.box(62, 43, 2, 2, f)
    p.box(59, 47, 1, 2, '#22150f'); p.box(62, 47, 1, 2, '#22150f'); p.box(60, 50, 2, 1, '#ff8fab')
    p.box(52, 50, 1, 4, d); p.box(55, 50, 1, 4, d); p.box(48, 53, 2, 9, f); p.box(47, 60, 2, 3, d); p.box(57, 56, 2, 2, '#f3ead2')


def grill(p):
    p.box(50, 96, 2, 14, '#3a4148'); p.box(64, 96, 2, 14, '#22272c'); p.line([(51, 109), (64, 98)], '#3a4148')
    p.oval(47, 85, 22, 14, '#b5462f'); p.box(47, 84, 22, 5, '#2b3138'); p.box(46, 89, 24, 2, '#d7dde0')
    p.oval(49, 91, 8, 5, '#e07a55')
    for x in (49, 55, 61): p.box(x, 86, 5, 3, '#8a4a2a'); p.box(x, 86, 5, 1, '#c97a4a')
    p.box(63, 109, 4, 4, '#22272c')


def smoke(p):
    for x, y in ((54, 81), (62, 80)): p.box(x, y, 2, 3, '#a9b8aa')


def punching_bag(p):
    p.box(148, 42, 1, 14, '#c9d3d8'); p.box(152, 42, 1, 14, '#94a6b0'); p.box(147, 55, 7, 2, '#c9d3d8')
    p.box(145, 57, 11, 33, '#b5352a'); p.box(145, 57, 3, 33, '#de6a52'); p.box(153, 57, 3, 33, '#7a2018')
    p.box(145, 64, 11, 3, '#f3ead2'); p.box(153, 64, 3, 3, '#b3a98a'); p.box(146, 90, 9, 1, '#7a2018'); p.box(149, 72, 4, 4, '#de6a52')


def pullup_bar(p):
    for x in (76, 116):
        p.box(x, 52, 4, 48, '#4b5560'); p.box(x, 52, 1, 48, '#8894a0'); p.box(x + 3, 52, 1, 48, '#2b3138'); p.box(x - 3, 99, 10, 3, '#2b3138'); p.box(x - 3, 99, 10, 1, '#6d7a85')
    p.box(76, 52, 44, 3, '#aab4ba'); p.box(76, 52, 44, 1, '#e6efef')
    for x in (84, 107): p.box(x, 52, 6, 3, '#22150f')


def chicken(p):
    w, s = '#f3ead2', '#c9bd9c'
    p.oval(162, 104, 15, 11, w); p.box(159, 101, 4, 6, w); p.box(172, 97, 6, 10, w); p.box(164, 110, 10, 4, s); p.box(165, 106, 6, 4, s)
    p.box(173, 95, 4, 2, '#d9483b'); p.box(176, 99, 1, 1, '#22150f'); p.box(178, 101, 3, 2, '#ffb02e'); p.box(177, 103, 2, 3, '#d9483b')
    p.box(167, 114, 1, 4, '#ffb02e'); p.box(172, 114, 1, 4, '#ffb02e'); p.box(167, 117, 3, 1, '#ffb02e'); p.box(172, 117, 3, 1, '#ffb02e')


def bench_press(p):
    # stand and bar
    for x in (10, 44):
        p.box(x, 109, 3, 33, '#4b5560'); p.box(x, 109, 1, 33, '#8894a0'); p.box(x - 3, 141, 9, 3, '#2b3138'); p.box(x - 1, 114, 5, 2, '#aab4ba')
    p.box(0, 112, 57, 2, '#d7dde0'); p.box(0, 113, 57, 1, '#7d8a94')
    for x, h in ((2, 20), (50, 20)):
        p.box(x, 113 - h // 2, 5, h, '#22272c'); p.box(x, 113 - h // 2, 2, h, '#4b5560'); p.box(x + (5 if x < 20 else -2), 107, 2, 13, '#b5352a')
    # bench
    p.box(20, 122, 16, 16, '#b5352a'); p.box(20, 122, 4, 16, '#de6a52'); p.box(33, 122, 3, 16, '#7a2018'); p.box(20, 138, 16, 3, '#7a2018')
    p.box(21, 141, 2, 4, '#4b5560'); p.box(33, 141, 2, 4, '#2b3138')


def dumbbells(p):
    for x, y, c in ((60, 150, '#4b5560'), (68, 156, '#4b5560')):
        p.box(x + 4, y + 2, 6, 2, '#d7dde0')
        for a in (0, 9): p.box(x + a, y - 1, 5, 8, '#2b3138'); p.box(x + a, y - 1, 2, 8, c); p.box(x + a, y - 1, 5, 1, '#8894a0')


def fire_pit(p):
    for x, y in ((122, 128), (127, 131), (133, 132), (139, 131), (144, 128)):
        p.oval(x, y, 7, 6, '#6d7468'); p.oval(x + 1, y, 4, 3, '#9ca896')
    p.box(127, 126, 18, 3, '#5d3a20'); p.box(129, 124, 14, 2, '#7d5a37')
    p.poly([(127, 127), (130, 117), (133, 121), (136, 109), (140, 119), (142, 116), (145, 127)], '#e8622a')
    p.poly([(130, 127), (133, 120), (136, 115), (139, 122), (142, 127)], '#ffb02e'); p.poly([(133, 127), (136, 120), (139, 127)], '#fff3b0')


def deck_chair(p):
    p.line([(159, 143), (155, 153)], '#7d5a37', 2); p.line([(175, 144), (181, 153)], '#7d5a37', 2); p.line([(177, 144), (167, 153)], '#5d452c', 2)
    for (x, y), (x2, y2), n in (((189, 123), (177, 142), 6), ((177, 142), (156, 140), 6)):
        for i in range(n):
            a = (x + (x2 - x) * i / n, y + (y2 - y) * i / n); b = (x + (x2 - x) * (i + 1) / n, y + (y2 - y) * (i + 1) / n)
            p.line([a, b], '#f3ead2' if i % 2 else '#3f8fb0', 5)
    p.line([(161, 134), (183, 134)], '#a27a4e', 2); p.box(162, 135, 2, 5, '#7d5a37')


def garden_bed(p):
    p.box(4, 160, 50, 13, '#6b4c2e'); p.box(4, 160, 50, 2, '#a27a4e'); p.box(4, 171, 50, 2, '#3a2817'); p.box(20, 162, 1, 11, '#3a2817'); p.box(37, 162, 1, 11, '#3a2817')
    p.box(6, 157, 46, 3, '#3a2417')
    for i, x in enumerate(range(8, 50, 9)):
        p.box(x + 2, 149, 1, 8, '#4c9a45'); p.box(x, 151, 2, 3, '#69b354'); p.box(x + 3, 152, 3, 3, '#3a7d3c')
        c = ['#d9483b', '#f08a24', '#8f5fc0'][i % 3]
        p.box(x + 1, 147, 4, 4, c); p.box(x + 1, 147, 1, 1, '#ffffff'); p.box(x + 1, 146, 3, 1, '#69b354')


def dog(p):
    f, l, d = '#c98a4a', '#f3ead2', '#8a5a2c'
    p.box(150, 160, 16, 8, f); p.box(150, 166, 16, 2, d); p.box(163, 152, 9, 10, f); p.box(162, 152, 2, 7, d); p.box(170, 157, 5, 4, l); p.box(174, 157, 2, 2, '#22150f')
    p.box(169, 154, 1, 2, '#22150f'); p.box(163, 161, 8, 2, '#c94f3d')
    for x in (151, 155, 161, 164): p.box(x, 168, 2, 5, f if x % 2 else d)
    p.box(147, 156, 3, 5, f); p.box(146, 154, 2, 3, l); p.box(156, 160, 4, 3, l)


def statue(p):
    l, m, d, s = '#fff3b0', '#ffd54a', '#e8a21d', '#a8650f'
    x = 131
    p.box(x, 98, 22, 10, '#7f8a7c'); p.box(x, 98, 22, 2, '#b4baaa'); p.box(x + 18, 100, 4, 8, '#5a6458'); p.box(x - 2, 107, 26, 4, '#6d7468'); p.box(x + 6, 102, 10, 3, m)
    p.box(x + 7, 87, 3, 11, m); p.box(x + 12, 87, 3, 11, d); p.box(x + 6, 74, 10, 13, m); p.box(x + 6, 74, 3, 13, l); p.box(x + 13, 74, 3, 13, d)
    p.box(x + 8, 66, 6, 7, m); p.box(x + 8, 66, 2, 7, l); p.box(x + 1, 66, 3, 10, m); p.box(x + 3, 74, 3, 3, m); p.box(x + 18, 66, 3, 10, d); p.box(x + 16, 74, 3, 3, d)
    p.box(x, 62, 5, 4, l); p.box(x + 17, 62, 5, 4, m); p.box(x + 9, 80, 4, 1, s)


ITEMS = {
    # name: (draw, outlined, shadow, order from back to front)
    'lights': (lights, False, None), 'target': (target, True, None), 'cat': (cat, True, None),
    'pullup-bar': (pullup_bar, True, (72, 100, 52)), 'grill': (grill, True, (46, 109, 24)), 'punching-bag': (punching_bag, True, (143, 96, 16)),
    'statue': (statue, True, (128, 108, 28)), 'flowers': (flowers, False, None), 'chicken': (chicken, True, (161, 115, 18)),
    'bench-press': (bench_press, True, (4, 141, 48)), 'fire-pit': (fire_pit, True, (120, 131, 34)), 'deck-chair': (deck_chair, True, (153, 150, 32)),
    'dumbbells': (dumbbells, True, (58, 156, 28)), 'garden-bed': (garden_bed, True, (2, 170, 54)), 'dog': (dog, True, (148, 170, 26)),
}

def flower_icon():
    """The wildflowers are spread over the whole yard, so their preview shows a few up close."""
    im = new(22, 16); p = Pen(im)
    for x, y, c, l in ((3, 4, '#ff8fab', '#ffd0dc'), (10, 1, '#ffd54a', '#fff3b0'), (17, 5, '#c9b8ff', '#ffffff')):
        p.box(x, y + 4, 1, 15 - y - 4, '#4c9a45'); p.box(x + 1, y + 7, 2, 1, '#69b354')
        p.box(x - 2, y + 1, 5, 3, c); p.box(x - 1, y, 3, 5, c); p.box(x - 1, y + 1, 1, 1, l); p.box(x, y + 2, 1, 1, '#e8a21d')
    return outline(im)


# ---------- the character ----------
CW, CH = 56, 76
SKINS = [('#ffd9b8', '#f0b48a', '#c9825c', '#8f5238'), ('#e8b184', '#cf9062', '#a5683f', '#6f4026'), ('#b87a4c', '#9a6038', '#734424', '#4a2a16'), ('#8a5a3a', '#6d4329', '#4e2e1b', '#321c10')]
HAIRS = [('#4a342a', '#2e1f18', '#1c120e'), ('#8a5a34', '#65401f', '#442a14'), ('#f0cd7a', '#d3a748', '#9c7628'), ('#c9643a', '#a04824', '#702f16')]
OUTFITS = [  # shirt, shorts, trim, sleeves
    (('#b9c2b6', '#8f9a8d', '#667065'), ('#55637d', '#3b475f', '#272f42'), '#667065', True),
    (('#79c452', '#3f9140', '#27602d'), ('#4a4f58', '#33373f', '#22252b'), '#f3ead2', True),
    (('#ee6a52', '#c43a2e', '#81221b'), ('#33373f', '#22252b', '#15171b'), '#f3ead2', False),
    (('#5d6470', '#3a404b', '#23272f'), ('#5d6470', '#3a404b', '#23272f'), '#7ccf6a', True),
    (('#fff3b0', '#ffc93c', '#c98a1a'), ('#6a3fa0', '#4a2a78', '#301a50'), '#ffffff', False),
]


def shape(muscle, build):
    """Half widths in pixels. Muscle widens shoulders and arms, build widens the middle."""
    return {
        'shoulder': 8 + [0, 1, 2, 3, 5][muscle] + build,
        'waist': 6 + [0, 0, 1, 1, 2][muscle] + build * 2 + (build == 2),
        'arm': 4 + [0, 0, 1, 2, 3][muscle] + (build > 0),
        'leg': 5 + [0, 0, 1, 1, 2][muscle] + build,
    }


def limb(p, x, y, w, h, tones):
    p.box(x, y, w, h, tones[1]); p.box(x, y, max(1, w // 3), h, tones[0]); p.box(x + w - max(1, w // 4), y, max(1, w // 4), h, tones[2])


def torso(p, s, tones, y0=24, y1=45):
    for y in range(y0, y1):
        t = (y - y0) / (y1 - y0)
        chest = s['shoulder'] - (y0 + 1 - y if y <= y0 else 0)
        half = round(chest + (s['waist'] - chest) * min(1, max(0, (t - .25) / .5)))
        if s['waist'] > 9 and t > .6: half = s['waist']
        limb(p, CX - half, y, 2 * half, 1, tones)


CX = CW // 2


def body(skin, muscle, build):
    """The person in bare skin, with underwear nobody will see: an outfit always goes on top."""
    im = new(CW, CH); p = Pen(im); s = shape(muscle, build)
    l, m, d, x = skin
    leg, arm = s['leg'], s['arm']
    for side in (0, 1):
        limb(p, CX - leg - 1 + side * (leg + 2), 44, leg, 25, skin)
    torso(p, s, skin)
    limb(p, CX - 3, 21, 6, 4, (m, d, x))
    for side in (0, 1):
        ax = CX - s['shoulder'] - arm + 1 if side == 0 else CX + s['shoulder'] - 1
        limb(p, ax, 26, arm, 9, skin); limb(p, ax + (0 if side == 0 else 0), 35, max(3, arm - 1), 8, skin)
        if muscle >= 2: p.box(ax - (side == 0), 28, arm + 1, 4, m if side else l); p.box(ax + arm - 2, 32, 2, 1, d)
        p.box(ax, 43, max(4, arm - 1), 4, m); p.box(ax + 2, 45, 2, 2, d)
    # head
    p.box(CX - 7, 6, 14, 15, m); p.box(CX - 6, 5, 12, 17, m); p.box(CX - 7, 6, 4, 13, l); p.box(CX + 4, 8, 3, 12, d)
    p.box(CX - 8, 12, 1, 4, m); p.box(CX + 7, 12, 1, 4, d)
    if build == 2: p.box(CX - 8, 15, 16, 5, m); p.box(CX - 8, 15, 4, 4, l); p.box(CX + 5, 15, 3, 5, d)
    p.box(CX - 5, 12, 3, 3, '#ffffff'); p.box(CX + 2, 12, 3, 3, '#ffffff'); p.box(CX - 4, 12, 2, 3, '#22150f'); p.box(CX + 2, 12, 2, 3, '#22150f')
    p.box(CX - 1, 14, 2, 3, d); p.box(CX - 3, 18, 6, 1, '#7a3528'); p.box(CX - 4, 17, 1, 1, '#7a3528'); p.box(CX + 3, 17, 1, 1, '#7a3528')
    return outline(im)


def clothes(outfit, muscle, build):
    im = new(CW, CH); p = Pen(im); s = shape(muscle, build)
    shirt, shorts, trim, sleeves = outfit
    leg, arm = s['leg'], s['arm']
    # shorts and shoes
    for side in (0, 1):
        x = CX - leg - 1 + side * (leg + 2)
        limb(p, x - (side == 0), 44, leg + 1, 11, shorts); p.box(x + (0 if side else -1), 53, leg + 1, 1, trim)
        p.box(x, 65, leg, 2, '#f3ead2'); p.box(x - 1 - (side == 0), 67, leg + 2, 5, '#f3ead2'); p.box(x - 1 - (side == 0), 70, leg + 2, 2, '#8f8b7a'); p.box(x + 1, 68, 3, 1, trim)
    w = s['waist']; limb(p, CX - w, 43, 2 * w, 5, shorts)
    torso(p, s, shirt, 24, 44)
    l, m, d = shirt
    if sleeves:
        for side in (0, 1):
            ax = CX - s['shoulder'] - arm + 1 if side == 0 else CX + s['shoulder'] - 1
            limb(p, ax - (side == 0), 25, arm + 1, 8, shirt); p.box(ax - (side == 0), 32, arm + 1, 1, trim)
    else:
        for x in (CX - s['shoulder'], CX + s['shoulder'] - 2): p.d.rectangle((x, 24, x + 1, 28), fill=(0, 0, 0, 0))
    # neckline, chest and folds
    p.d.rectangle((CX - 3, 23, CX + 2, 25), fill=(0, 0, 0, 0)); p.box(CX - 3, 26, 6, 1, trim)
    if muscle >= 2: p.box(CX - s['shoulder'] + 2, 32, s['shoulder'] - 3, 1, d); p.box(CX + 1, 32, s['shoulder'] - 3, 1, d); p.box(CX - 1, 28, 1, 4, d)
    if build == 2: p.box(CX - 5, 41, 11, 1, d)
    p.box(CX + 2, 29, 4, 3, trim)
    return outline(im)


def hair(tones, long):
    im = new(CW, CH); p = Pen(im); l, m, d = tones
    if long:
        p.box(CX - 9, 6, 4, 18, m); p.box(CX - 9, 6, 2, 17, l); p.box(CX + 5, 6, 4, 18, d)
    p.box(CX - 8, 2, 16, 6, m); p.box(CX - 6, 1, 12, 2, l); p.box(CX - 8, 3, 4, 5, l); p.box(CX + 4, 4, 4, 7, d); p.box(CX - 8, 7, 2, 5, m)
    p.box(CX - 5, 8, 4, 1, m); p.box(CX + 1, 8, 3, 1, d); p.box(CX - 2, 3, 6, 1, l)
    im = outline(im)
    p = Pen(im); p.box(CX - 5, 10, 3, 1, d); p.box(CX + 2, 10, 3, 1, d)
    return im


def sheet(draw):
    """Muscle runs across, build runs down."""
    im = new(CW * 5, CH * 3)
    for m in range(5):
        for b in range(3): im.paste(draw(m, b), (m * CW, b * CH))
    return im


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    save = lambda im, name: im.quantize(255, method=Image.Quantize.FASTOCTREE).save(OUT / f'{name}.png', optimize=True)
    backyard().convert('RGB').quantize(128, dither=Image.Dither.NONE).save(OUT / 'backyard.png', optimize=True)
    save(flower_icon(), 'icon-flowers')
    for name, tile in (('sky', sky_tile()), ('lawn', lawn_tile())): save(tile, name)
    places = {}
    for name, (draw, lined, shade) in ITEMS.items():
        im = new(); draw(Pen(im))
        if lined: im = outline(im)
        if name == 'grill': smoke(Pen(im))
        if shade: im = shadow(im, *shade)
        box = im.getbbox(); save(im.crop(box), f'item-{name}')
        places[name] = {'x': box[0], 'y': box[1], 'width': box[2] - box[0], 'height': box[3] - box[1]}
    for i, skin in enumerate(SKINS): save(sheet(lambda m, b: body(skin, m, b)), f'skin-{i}')
    for i, outfit in enumerate(OUTFITS): save(sheet(lambda m, b: clothes(outfit, m, b)), f'outfit-{i}')
    for i, tones in enumerate(HAIRS):
        for long in (False, True): save(hair(tones, long), f'hair-{i}-{"long" if long else "short"}')
    data = {'scene': {'width': W, 'height': H}, 'character': {'width': CW, 'height': CH}, 'items': places}
    (ROOT / 'src/config/backyardArt.json').write_text(json.dumps(data, indent=2) + '\n')


if __name__ == '__main__':
    main()
