import { EXPANSION } from '../data/expansion.js';

// Exact digits and quantities should not depend on generated image typography.
export function createNumberTextures(scene) {
  for (const entry of EXPANSION.numbers.words) {
    if (scene.textures.exists(entry.sprite)) continue;
    const texture = scene.textures.createCanvas(entry.sprite, 256, 256);
    const ctx = texture.context;
    ctx.fillStyle = '#fff1ce';
    ctx.strokeStyle = '#352443';
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.roundRect(16, 12, 224, 232, 35); ctx.fill(); ctx.stroke();
    ctx.font = '900 110px Nunito, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#9c4772';
    ctx.fillText(String(entry.quantity), 128, 91);
    for (let i = 0; i < entry.quantity; i++) {
      ctx.beginPath(); ctx.arc(48 + (i % 5) * 40, 176 + Math.floor(i / 5) * 38, 12, 0, Math.PI * 2);
      ctx.fillStyle = '#4b9ba3'; ctx.fill();
    }
    texture.refresh();
  }
}
