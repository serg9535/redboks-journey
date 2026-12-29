import { TILE_SIZE } from '../data/maps.js';
import { COLORS } from '../ui/theme.js';

const VISIBLE_RADIUS = 2;
const REMEMBERED_ALPHA = 0.5;
const UNSEEN_ALPHA = 0.9;

// Мягкий туман войны (не пугающая чернота — детская аудитория): клетки рядом
// с игроком видны полностью, посещённые — полупрозрачны, остальные скрыты.
export class FogOfWar {
  // radius — сколько клеток вокруг видно (тёмная пещера без факела — 1, с факелом — 3).
  constructor(scene, layer, layout, visitedTiles = [], radius = VISIBLE_RADIUS) {
    this.scene = scene;
    this.radius = radius;
    // Один слой вместо отдельного Phaser-объекта и tween для каждого тайла.
    this.graphics = scene.add.graphics().setDepth(5);
    layer.add(this.graphics);
    this.tiles = layout.map(row => [...row].map(() => ({ alpha: UNSEEN_ALPHA, visited: false })));
    this.visible = new Set();
    for (const [c, r] of visitedTiles) {
      const fog = this.tiles[r]?.[c];
      if (fog) {
        fog.visited = true;
        fog.alpha = REMEMBERED_ALPHA;
      }
    }
    this.draw();
    scene.events.once('shutdown', () => this.fade?.stop());
  }

  reveal(col, row, instant = false) {
    this.fade?.stop();
    // Завершаем предыдущий переход при быстрых шагах, чтобы не оставались полупрозрачные хвосты.
    for (const change of this.changes ?? []) change.tile.alpha = change.to;
    const next = new Set();
    for (let r = Math.max(0, row - this.radius); r <= Math.min(this.tiles.length - 1, row + this.radius); r++) {
      for (let c = Math.max(0, col - this.radius); c <= Math.min(this.tiles[r].length - 1, col + this.radius); c++) next.add(`${c},${r}`);
    }
    this.changes = [];
    for (const key of new Set([...this.visible, ...next])) {
      const [c, r] = key.split(',').map(Number);
      const tile = this.tiles[r][c];
      const to = next.has(key) ? 0 : REMEMBERED_ALPHA;
      if (next.has(key)) tile.visited = true;
      if (tile.alpha !== to) this.changes.push({ tile, from: tile.alpha, to });
    }
    this.visible = next;
    if (instant) {
      for (const change of this.changes) change.tile.alpha = change.to;
      this.draw();
    } else if (this.changes.length) {
      this.fade = this.scene.tweens.addCounter({ from: 0, to: 1, duration: 220, ease: 'Quad.easeOut',
        onUpdate: tween => {
          const fraction = tween.getValue();
          for (const change of this.changes) change.tile.alpha = change.from + (change.to - change.from) * fraction;
          this.draw();
        },
      });
    } else this.draw();
  }

  draw() {
    this.revision = (this.revision ?? 0) + 1;
    const g = this.graphics.clear();
    // Соседние клетки одинаковой прозрачности — один прямоугольник.
    this.tiles.forEach((tiles, row) => {
      for (let start = 0; start < tiles.length;) {
        const alpha = tiles[start].alpha;
        let end = start + 1;
        while (end < tiles.length && tiles[end].alpha === alpha) end++;
        if (alpha > 0) g.fillStyle(COLORS.night, alpha).fillRect(start * TILE_SIZE, row * TILE_SIZE, (end - start) * TILE_SIZE, TILE_SIZE);
        start = end;
      }
    });
  }

  visitedTiles() {
    const visited = [];
    this.tiles.forEach((rowArr, r) => rowArr.forEach((fog, c) => fog.visited && visited.push([c, r])));
    return visited;
  }
}
