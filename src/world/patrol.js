import { isWalkable } from '../data/maps.js';

const DIRECTIONS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const RADIUS = 2;

export const tileKey = ({ col, row }) => `${col},${row}`;
export const tileDistance = (a, b) => Math.abs(a.col - b.col) + Math.abs(a.row - b.row);

export function patrolStep(layout, monster, player, occupied) {
  if (tileDistance(monster.tile, player) <= 1) return null;
  const offset = monster.heading;
  for (let i = 0; i < DIRECTIONS.length; i++) {
    const heading = (offset + i) % DIRECTIONS.length;
    const [dc, dr] = DIRECTIONS[heading];
    const tile = { col: monster.tile.col + dc, row: monster.tile.row + dr };
    if (tileDistance(tile, monster.home) > RADIUS || !isWalkable(layout, tile.col, tile.row) || occupied.has(tileKey(tile))) continue;
    return { tile, heading: (heading + 1) % DIRECTIONS.length };
  }
  return null;
}
