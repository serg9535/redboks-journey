import { EXPANSION } from '../data/expansion.js';

const SHAPES = {
  circle: ['#f6bb51', (ctx) => ctx.arc(128, 128, 90, 0, 2 * Math.PI)],
  square: ['#70c6de', (ctx) => ctx.rect(42, 42, 172, 172)],
  triangle: ['#8acc57', (ctx) => {
    ctx.moveTo(128, 32); ctx.lineTo(234, 210); ctx.lineTo(22, 210);
  }],
  rectangle: ['#a78ce5', (ctx) => ctx.rect(23, 68, 210, 120)],
  star: ['#f69d4d', (ctx) => {
    for (let i = 0; i < 10; i++) {
      const angle = i * Math.PI / 5 - Math.PI / 2;
      const radius = i % 2 === 0 ? 106 : 48;
      ctx.lineTo(128 + Math.cos(angle) * radius, 135 + Math.sin(angle) * radius);
    }
  }],
  heart: ['#ef8199', (ctx) => {
    ctx.moveTo(128, 222);
    ctx.bezierCurveTo(92, 192, 24, 148, 24, 93);
    ctx.bezierCurveTo(24, 42, 83, 18, 128, 68);
    ctx.bezierCurveTo(173, 18, 232, 42, 232, 93);
    ctx.bezierCurveTo(232, 148, 164, 192, 128, 222);
  }],
};

export function createShapeTextures(scene) {
  for (const { sprite, shape } of EXPANSION.shapes.words) {
    if (scene.textures.exists(sprite)) continue;
    const texture = scene.textures.createCanvas(sprite, 256, 256);
    const ctx = texture.context;
    const [fill, draw] = SHAPES[shape];
    ctx.beginPath();
    draw(ctx);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = '#352443';
    ctx.lineWidth = 10;
    ctx.lineJoin = 'round';
    ctx.stroke();
    texture.refresh();
  }
}
