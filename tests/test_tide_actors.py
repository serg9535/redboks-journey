"""Decode the shipped art independently of the renderer. Run python -B tests/test_tide_actors.py."""
from itertools import combinations
from pathlib import Path
import unittest

import numpy as np
from PIL import Image, ImageChops, ImageDraw


ASSETS = Path(__file__).resolve().parents[1] / 'public/assets'
WORDS = {'ocean': ['shark', 'crab', 'jellyfish', 'octopus', 'coral', 'fish'],
         'food': ['apple', 'banana', 'egg', 'milk', 'cake', 'carrot']}


class TideSheets(unittest.TestCase):
    def test_art(self):
        for biome, words in WORDS.items():
            for i, word in enumerate(words):
                with self.subTest(word=word):
                    source = f'{biome}_{i:02d}'
                    with Image.open(ASSETS/'sprites'/f'{source}.png') as png, \
                         Image.open(ASSETS/'optimized/sprites'/f'{source}.webp') as pixel:
                        self.assertIsNone(ImageChops.difference(
                            png.convert('RGBa'), pixel.convert('RGBa')).getbbox(alpha_only=False))
                    if word in ('crab', 'apple'):
                        continue
                    path = ASSETS/'characters-2.5d'/f'{biome}-{word}.webp'
                    self.assertLess(path.stat().st_size, 100*1024)
                    with Image.open(path) as sheet:
                        self.assertEqual((sheet.format, sheet.mode, sheet.size, sheet.n_frames),
                                         ('WEBP', 'RGBA', (896, 224), 1))
                        frames = np.hsplit(np.asarray(sheet), 4)
                    for frame in frames:
                        alpha = frame[:, :, 3]
                        self.assertGreater((alpha == 255).sum(), 5000)
                        self.assertTrue(((alpha > 0) & (alpha < 255)).any())
                        y, x = alpha.nonzero()
                        self.assertGreaterEqual(min(x.min(), y.min(), 223-x.max(), 223-y.max()), 3)
                        # No floating eyes, loose highlights or separated limbs.
                        # floodfill mutates its target, so detach from NumPy's read-only view.
                        silhouette = Image.fromarray((alpha > 127).astype('uint8')).copy()
                        y, x = (alpha > 127).nonzero()
                        ImageDraw.floodfill(silhouette, (int(x[0]), int(y[0])), 0)
                        self.assertIsNone(silhouette.getbbox())
                    for a, b in combinations(frames, 2):
                        # Distinguish real turns from codec noise or a few changed pixels.
                        self.assertGreater((np.abs(a.astype(int)-b).max(axis=2) > 40).sum(), 1500)
                    # The dark eyes and mouth move to the facing side and disappear at the back.
                    front, left, back, right = [
                        np.where((f[:, :, 3] > 230) & (f[:, :, :3] < [75,52,75]).all(axis=2))[1]
                        for f in frames
                    ]
                    self.assertGreater(front.size, 400)
                    self.assertLess(back.size, front.size*.25)
                    self.assertLess(left.mean(), front.mean()-15)
                    self.assertGreater(right.mean(), front.mean()+15)


if __name__ == '__main__':
    unittest.main()
