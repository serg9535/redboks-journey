// Не меняет существующие комнаты: добавляет только необязательный тайник за стеной.
// Все обязательные цели остаются на прежних клетках. Выбор не использует случайность.
export function secretPassage(layout) {
  const cell = (col, row) => layout[row]?.[col];
  const neighbors = ({ col, row }) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dc, dr]) => ({ col: col + dc, row: row + dr }));
  for (let row = 2; row < layout.length - 2; row++) {
    for (let col = 2; col < layout[row].length - 2; col++) {
      const treasure = { col, row };
      if (cell(col, row) !== '#' || !neighbors(treasure).every(tile => cell(tile.col, tile.row) === '#')) continue;
      for (const door of neighbors(treasure)) {
        const approach = { col: door.col * 2 - col, row: door.row * 2 - row };
        if (cell(approach.col, approach.row) !== '.') continue;
        const next = layout.map((line, r) => r === row ? line.slice(0, col) + '.' + line.slice(col + 1) : line);
        return { layout: next, door, treasure, approach };
      }
    }
  }
  return null;
}
