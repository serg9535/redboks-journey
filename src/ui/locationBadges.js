import { COLORS } from './theme.js';

// Button draws these into its own surface, including its pressed position.
// No zones or labels over the tap area. A locked replay still needs access.
export function locationBadge(available, here, cleared) {
  if (!available) return lock;
  if (here) return pin;
  if (cleared) return crown;
}

function lock(g, x, y) {
  g.fillStyle(COLORS.ink).fillCircle(x, y-4, 9);
  g.fillStyle(COLORS.grey).fillCircle(x, y-4, 5);
  g.fillStyle(COLORS.ink).fillRoundedRect(x-11, y-4, 22, 16, 4);
  g.fillStyle(COLORS.cream).fillCircle(x, y+2, 2.8).fillRect(x-1.5, y+2, 3, 6);
}

function pin(g, x, y) {
  g.fillStyle(COLORS.ink).fillCircle(x, y-4, 11)
    .fillTriangle(x-10, y, x+10, y, x, y+15);
  g.fillStyle(COLORS.berry).fillCircle(x, y-4, 8)
    .fillTriangle(x-7, y, x+7, y, x, y+10);
  g.fillStyle(COLORS.cream).fillCircle(x, y-4, 4);
}

function crown(g, x, y) {
  g.fillStyle(COLORS.ink).fillCircle(x, y, 16);
  g.fillStyle(COLORS.sun)
    .fillTriangle(x-12, y-7, x-9, y+5, x+2, y+5)
    .fillTriangle(x+12, y-7, x+9, y+5, x-2, y+5)
    .fillTriangle(x-8, y+5, x, y-11, x+8, y+5)
    .fillRoundedRect(x-9, y+6, 18, 3, 1);
  g.fillStyle(COLORS.cream).fillCircle(x, y, 2);
}
