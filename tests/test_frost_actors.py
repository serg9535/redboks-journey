"""Inspect the shipped P20 through P25 art without Blender or renderer imports."""
from hashlib import sha256
from itertools import combinations
from pathlib import Path
import unittest

import numpy as np
from PIL import Image, ImageChops, ImageDraw

ASSETS = Path(__file__).resolve().parents[1] / 'public/assets'
WORDS = {'winter': ('snowman', 'penguin', 'snowflake', 'bear', 'ice', 'fox'),
         'home': ('ball', 'cup', 'bed', 'lamp', 'book', 'chair'),
         'desert': ('sand', 'scorpion', 'sun', 'rock', 'cactus', 'wind'),
         'cave': ('rock', 'bat', 'crystal', 'spider', 'troll', 'mole', 'worm'),
         'toys': ('balloon', 'doll', 'kite', 'teddy bear', 'block', 'puzzle', 'drum', 'robot'),
         'clothes': ('hat', 'shirt', 'dress', 'shoes', 'socks', 'coat', 'trousers', 'skirt'),
         'transport': ('car', 'bus', 'train', 'bike', 'boat', 'plane', 'stop', 'go'),
         'robots': ('robot', 'shield', 'wing', 'antenna', 'rocket', 'laser'),
         'bugs': ('butterfly', 'ladybug', 'bee', 'grasshopper', 'dragonfly', 'caterpillar', 'ant'),
         'weather': ('sun', 'cloud', 'rain', 'wind', 'rainbow', 'lightning'),
         'shapes': ('circle', 'square', 'triangle', 'rectangle', 'star', 'heart'),
         'time': ('clock', 'watch', 'hourglass', 'calendar', 'morning', 'afternoon', 'evening', 'night')}
EXISTING = {'lamp', 'book', 'teddy bear', 'robot', 'shoes', 'plane', 'butterfly', 'cloud', 'clock'}


class FrostSheets(unittest.TestCase):
    def test_art(self):
        # Time ships the original PNGs directly. Pin all eight P24 RGBA buffers in order.
        time_pixels = sha256()
        for biome, words in WORDS.items():
            for i, word in enumerate(words):
                with self.subTest(biome=biome, word=word):
                    sprite = f'{biome}_{i:02d}'
                    if biome == 'shapes':  # Generated on Canvas in BootScene.
                        self.assertFalse((ASSETS/'sprites'/f'{sprite}.png').exists())
                        self.assertFalse((ASSETS/'optimized/sprites'/f'{sprite}.webp').exists())
                    elif biome == 'time':
                        with Image.open(ASSETS/'sprites'/f'{sprite}.png') as png:
                            self.assertEqual((png.mode, png.size), ('RGBA', (256,256)))
                            time_pixels.update(png.tobytes())
                    else:
                        with Image.open(ASSETS/'sprites'/f'{sprite}.png') as png, \
                             Image.open(ASSETS/'optimized/sprites'/f'{sprite}.webp') as pixel:
                            self.assertIsNone(ImageChops.difference(
                                png.convert('RGBa'),pixel.convert('RGBa')).getbbox(alpha_only=False))
                    if word in EXISTING:
                        continue
                    path = ASSETS/'characters-2.5d'/f'{biome}-{word}.webp'
                    self.assertLessEqual(path.stat().st_size, 60*1024)
                    with Image.open(path) as sheet:
                        self.assertEqual((sheet.format, sheet.mode, sheet.size, sheet.n_frames),
                                         ('WEBP', 'RGBA', (896,224), 1))
                        frames = np.hsplit(np.asarray(sheet, dtype=np.int16), 4)
                    for frame in frames:
                        alpha = frame[:,:,3]
                        self.assertGreater((alpha == 255).sum(), 5000)
                        self.assertGreater(((alpha > 0) & (alpha < 255)).sum(), 100)
                        y,x = alpha.nonzero()
                        self.assertGreaterEqual(min(x.min(), y.min(), 223-x.max(), 223-y.max()), 3)
                        mask = Image.fromarray((alpha > 127).astype('uint8')).copy()
                        y,x = (alpha > 127).nonzero()
                        ImageDraw.floodfill(mask, (int(x[0]),int(y[0])), 0)
                        self.assertIsNone(mask.getbbox(), 'Detached clay or highlight')
                    for a,b in combinations(frames,2):
                        changed = np.abs(a-b).max(axis=2) > 40
                        visible = np.maximum(a[:,:,3], b[:,:,3]) > 127
                        self.assertGreater((changed & visible).sum(), 1500)
        self.assertEqual(time_pixels.hexdigest(),
                         '0bc4bc8f5b245b8cbcfc55ef5572ca356d124879af9ab7fba01fb15acdf1bf42')

    def test_distinct_desert_and_cave_silhouettes_at_map_size(self):
        names = [f'{biome}-{word}' for biome in ('desert', 'cave') for word in WORDS[biome]]
        self.check_silhouettes([*names, 'forest-bat'])

    def test_distinct_toys_and_clothes_at_map_size(self):
        names = [f'{biome}-{word}' for biome in ('toys', 'clothes')
                 for word in WORDS[biome] if word not in EXISTING]
        self.assertEqual(len(names), 13)
        self.check_silhouettes(names)

    def test_distinct_transport_and_robots_at_map_size(self):
        names = [f'{biome}-{word}' for biome in ('transport', 'robots')
                 for word in WORDS[biome] if word not in EXISTING]
        self.assertEqual(len(names), 12)
        self.check_silhouettes(names)

    def test_distinct_bugs_and_weather_at_map_size(self):
        names = [f'{biome}-{word}' for biome in ('bugs', 'weather')
                 for word in WORDS[biome] if word not in EXISTING]
        self.assertEqual(len(names), 11)
        self.check_silhouettes([*names, 'trail-skipper', 'keepsake-cloud',
                                'forest-bee', 'desert-sun', 'desert-wind'])

    def test_distinct_shapes_and_time_at_map_size(self):
        names = [f'{biome}-{word}' for biome in ('shapes', 'time')
                 for word in WORDS[biome] if word not in EXISTING]
        self.assertEqual(len(names), 13)
        self.check_silhouettes([*names, 'keepsake-clock', 'weather-sun', 'desert-sun'])

    def check_silhouettes(self, names):
        masks = {}
        for name in names:
            with Image.open(ASSETS/'characters-2.5d'/f'{name}.webp') as strip:
                alpha = strip.crop((0,0,224,224)).getchannel('A')
                masks[name] = np.asarray(alpha.resize((58,58), Image.Resampling.LANCZOS)) > 127
        # A recolor of the same outline would fail even with a unique asset key.
        for a,b in combinations(masks,2):
            with self.subTest(a=a,b=b):
                self.assertGreater((masks[a] ^ masks[b]).sum(), 300)

    def test_six_spokes_at_map_size(self):
        with Image.open(ASSETS/'characters-2.5d/winter-snowflake.webp') as strip:
            for i in [0,2]:
                alpha = strip.crop((i*224,0,i*224+224,224)).getchannel('A')
                mask = np.asarray(alpha.resize((58,58), Image.Resampling.LANCZOS)) > 127
                # Count separate arm crossings between the face and the forks.
                angle = np.linspace(0, 2*np.pi, 360, endpoint=False)
                x,y = np.floor(29 + 12*np.array([np.cos(angle),np.sin(angle)])).astype(int)
                ring = mask[y,x]
                self.assertEqual((ring & ~np.roll(ring,1)).sum(), 6)


if __name__ == '__main__':
    unittest.main()
