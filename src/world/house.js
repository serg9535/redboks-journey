import Phaser from 'phaser';
import { TILE_SIZE, isWalkable } from '../data/maps.js';
import { getHouseFurniture, getHouseTable, getPlants, placePlant, saveHouseFurniture, saveHouseTable } from '../data/progress.js';
import { CROPS, cropSprite, RIPE_STAGE } from '../data/garden.js';
import { speak } from '../ui/speech.js';
import { fitSprite, textStyle } from '../ui/theme.js';
import { Button, drawPanel } from '../ui/widgets.js';
import { findPath } from './pathfinding.js';

const DARK = 0x492b22;
const WOOD = 0x975635;
const GOLD = 0xf3c47a;
const RED = 0x9c3a4d;
const CREAM = 0xffe5b7;

const FURNITURE = {
  bed: { name: 'Кровать', sit: 'Лечь' },
  dresser: { name: 'Комод', toggle: ['Открыть', 'Закрыть'] },
  sofa: { name: 'Диван', sit: 'Сесть' },
  table: { name: 'Стол', sit: 'Сесть на стол', toggle: ['Положить чашку', 'Убрать чашку'] },
  chair: { name: 'Стул', sit: 'Сесть' },
  lamp: { name: 'Настольная лампа', toggle: ['Включить', 'Выключить'] },
  fireplace: { name: 'Печка', toggle: ['Растопить', 'Потушить'] },
  stove: { name: 'Плита', toggle: ['Включить', 'Выключить'] },
  fridge: { name: 'Холодильник', toggle: ['Открыть', 'Закрыть'], word: 'fridge' },
  sink: { name: 'Раковина', toggle: ['Открыть кран', 'Закрыть кран'], word: 'water' },
  toybox: { name: 'Ящик с игрушками', toggle: ['Достать мяч', 'Убрать мяч'], word: 'ball' },
  bookshelf: { name: 'Книжная полка', toggle: ['Открыть книгу', 'Закрыть книгу'], word: 'book' },
};

const FOOD = { apple: 'Яблоко', banana: 'Банан', cake: 'Торт' };

function drawFood(g, food, x, y) {
  switch (food) {
    case 'apple':
      g.fillStyle(DARK).fillRect(x - 1, y - 7, 2, 4);
      g.fillStyle(0x6d963e).fillEllipse(x + 2, y - 6, 5, 3);
      g.fillStyle(0xbb3746).fillEllipse(x, y + 1, 13, 11);
      g.fillStyle(0xed635f).fillCircle(x - 2, y, 3);
      break;
    case 'banana':
      g.fillStyle(0xb47831).fillEllipse(x, y + 1, 16, 9);
      g.fillStyle(0xffd65c).fillEllipse(x, y, 14, 8);
      g.fillStyle(CREAM).fillEllipse(x - 1, y - 4, 11, 6);
      g.fillStyle(DARK).fillRect(x - 8, y - 2, 2, 3).fillRect(x + 6, y - 3, 2, 3);
      break;
    case 'cake':
      g.fillStyle(0xa96849).fillRoundedRect(x - 7, y - 3, 14, 10, 2);
      g.fillStyle(0xf1a4ad).fillRoundedRect(x - 7, y - 4, 14, 5, 2).fillRect(x - 6, y + 3, 12, 2);
      g.fillStyle(RED).fillCircle(x + 2, y - 5, 2.5);
      break;
  }
}

export function drawHouseFloor(scene, width, height, floor) {
  const g = scene.add.graphics();
  scene.worldLayer.add(g);
  if (floor === 'tile') {
    const tileSize = TILE_SIZE / 2;
    g.fillStyle(0x74978d).fillRect(0, 0, width, height);
    for (let y = 0; y < height; y += tileSize) {
      for (let x = 0; x < width; x += tileSize) {
        const color = (x / tileSize + y / tileSize) % 2 === 0 ? 0xdce8d0 : 0xc0d9c8;
        g.fillStyle(color).fillRect(x + 1, y + 1, tileSize - 1, tileSize - 1);
      }
    }
    return;
  }
  const plankColors = [0xce9867, 0xd9a776, 0xe2b688, 0xd6a071];
  g.fillStyle(0xb07951).fillRect(0, 0, width, height);
  for (let row = 0; row < height / 16; row++) {
    const offset = (row % 2) * 36;
    for (let x = offset - 72, col = 0; x < width; x += 72, col++) {
      const left = Math.max(x, 0);
      const right = Math.min(x + 71, width);
      if (right > left) g.fillStyle(plankColors[(col + row * 3) % 4]).fillRect(left, row * 16, right - left, 15);
    }
  }
  const cx = width / 2;
  const cy = height / 2 + 16;
  g.fillStyle(DARK).fillRoundedRect(cx - 85, cy - 53, 170, 106, 17);
  g.fillStyle(floor === 'playroom' ? 0x447a94 : RED).fillRoundedRect(cx - 82, cy - 50, 164, 100, 15);
  g.lineStyle(2, GOLD).strokeRoundedRect(cx - 75, cy - 43, 150, 86, 12);
  g.lineStyle(2, GOLD, 0.65).strokePoints([
    { x: cx - 34, y: cy }, { x: cx, y: cy - 26 },
    { x: cx + 34, y: cy }, { x: cx, y: cy + 26 },
  ], true);
}

export function drawHouseEntrance(g) {
  g.fillStyle(DARK).fillRoundedRect(-15, -21, 30, 42, 12);
  g.fillStyle(GOLD).fillRoundedRect(-12, -18, 24, 36, 10);
  g.fillStyle(WOOD).fillRoundedRect(-9, -15, 18, 33, 8);
  g.fillStyle(DARK).fillRect(-5, -6, 10, 11);
  g.fillStyle(CREAM).fillRect(-3, -4, 6, 7).fillCircle(5, 10, 2);
}

function drawFurniture(g, { id, active, food }) {
  g.clear();
  g.fillStyle(DARK, 0.23).fillEllipse(0, 16, 43, 10);
  const box = (color, x, y, w, h, radius = 2) => g.fillStyle(color).fillRoundedRect(x, y, w, h, radius);
  const knob = (x, y) => g.fillStyle(GOLD).fillCircle(x, y, 1.8);

  switch (id) {
    case 'bed':
      box(DARK, -17, -22, 34, 44, 5);
      box(WOOD, -14, -19, 28, 37);
      box(CREAM, -12, -14, 24, 29, 4);
      box(0xfff5dc, -8, -12, 16, 9, 3);
      box(RED, -12, 0, 24, 15);
      box(GOLD, -12, 2, 24, 2, 0);
      box(WOOD, -15, 15, 30, 5);
      break;
    case 'dresser':
      box(DARK, -21, -18, 42, 37, 4);
      box(WOOD, -18, -15, 36, 30);
      box(GOLD, -20, -17, 40, 4);
      for (const y of [-11, -2, 7]) {
        box(0xb77449, -15, y, 30, 7);
        knob(0, y + 3.5);
      }
      if (active) {
        box(DARK, -17, 3, 34, 17);
        box(CREAM, -12, 5, 14, 7);
        box(0xb77449, -17, 12, 34, 10);
        knob(0, 17);
      }
      break;
    case 'sofa':
      box(DARK, -22, -17, 44, 36, 8);
      box(WOOD, -18, 10, 36, 9);
      box(RED, -20, -15, 40, 29, 6);
      box(0xc15c67, -13, -12, 26, 12, 5);
      box(0xb54b5a, -13, 2, 26, 11, 3);
      box(CREAM, 5, -9, 8, 9, 2);
      break;
    case 'table':
      box(DARK, -15, -2, 5, 21);
      box(DARK, 10, -2, 5, 21);
      g.fillStyle(DARK).fillEllipse(0, -3, 44, 31);
      g.fillStyle(WOOD).fillEllipse(0, -6, 40, 25);
      g.lineStyle(2, GOLD).strokeEllipse(0, -6, 33, 18);
      if (food) {
        g.fillStyle(DARK).fillEllipse(-5, -4, 23, 16);
        g.fillStyle(CREAM).fillEllipse(-5, -5, 21, 16);
        drawFood(g, food, -5, -6);
      }
      if (active) {
        g.lineStyle(2, CREAM).strokeCircle(14, -7, 3);
        box(CREAM, 7, -13, 8, 11, 3);
        g.fillStyle(DARK).fillEllipse(11, -12, 6, 2);
      }
      break;
    case 'chair':
      box(DARK, -13, -19, 26, 38, 5);
      box(WOOD, -10, -16, 20, 14);
      box(GOLD, -8, -13, 16, 3);
      box(RED, -10, 0, 20, 12, 4);
      box(WOOD, -7, 14, 14, 2, 0);
      break;
    case 'lamp':
      if (active) {
        g.fillStyle(GOLD, 0.26).fillCircle(0, -3, 27);
        g.fillStyle(GOLD, 0.36).fillCircle(0, -3, 21);
      }
      g.fillStyle(DARK).fillEllipse(0, 15, 27, 11);
      g.fillStyle(GOLD).fillEllipse(0, 13, 22, 7);
      box(WOOD, -2, -4, 4, 18);
      g.fillStyle(DARK).fillPoints([
        { x: -9, y: -22 }, { x: 9, y: -22 }, { x: 17, y: 0 }, { x: -17, y: 0 },
      ], true);
      g.fillStyle(active ? 0xfff5a5 : CREAM).fillPoints([
        { x: -7, y: -20 }, { x: 7, y: -20 }, { x: 13, y: -3 }, { x: -13, y: -3 },
      ], true);
      break;
    case 'fireplace':
      box(DARK, -22, -21, 44, 41, 5);
      box(0xab674d, -19, -17, 38, 33);
      box(DARK, -12, -7, 24, 22, 9);
      box(0xc58962, -22, -19, 44, 6);
      if (active) {
        g.fillStyle(0xf07738).fillTriangle(-10, 13, -1, -6, 10, 13);
        g.fillStyle(GOLD).fillTriangle(-5, 13, 3, 1, 7, 13);
      }
      break;
    case 'stove':
      box(DARK, -21, -20, 42, 39, 5);
      box(0x6b7b78, -18, -17, 36, 32);
      box(0xaab8ae, -17, -17, 34, 19);
      for (const x of [-8, 8]) {
        g.fillStyle(active ? 0xe55738 : DARK).fillCircle(x, -8, 6);
        g.lineStyle(1.5, active ? GOLD : 0x718482).strokeCircle(x, -8, 3);
        knob(x, 7);
      }
      break;
    case 'fridge':
      box(DARK, -19, -23, 38, 43, 5);
      box(0xc2ddcb, -16, -20, 32, 37, 4);
      if (active) {
        box(0x506b67, -12, -16, 24, 29, 3);
        box(0xdce8d0, -11, 5, 22, 3, 0);
        drawFood(g, 'apple', 0, -2);
        box(0xe2ebdb, 12, -19, 10, 35, 3);
      } else {
        box(0x6c9384, -16, -6, 32, 2, 0);
        box(0x506b67, -11, -16, 3, 7);
        box(0x506b67, -11, 0, 3, 11);
      }
      break;
    case 'sink':
      box(DARK, -22, -16, 44, 36, 5);
      box(0x629185, -19, -7, 38, 23);
      box(0xa7c3b0, -20, -14, 40, 18, 4);
      g.fillStyle(0x506b67).fillEllipse(0, -5, 28, 13);
      g.fillStyle(0xc2ddcb).fillEllipse(0, -5, 22, 8);
      box(0x758e8e, -4, -22, 8, 11, 3);
      box(0xd3dbce, -3, -22, 11, 4, 2);
      if (active) {
        box(0x66bce8, 4, -17, 3, 13);
        g.fillStyle(0x66bce8).fillEllipse(3, -5, 14, 5);
      }
      knob(0, 10);
      break;
    case 'toybox':
      box(DARK, -22, -12, 44, 32, 5);
      box(0x427e96, -19, -3, 38, 20, 3);
      box(0x79b5c9, -20, active ? -17 : -11, 40, 8, 3);
      knob(0, 8);
      if (active) {
        g.fillStyle(DARK).fillCircle(4, -10, 11);
        g.fillStyle(0xe57754).fillCircle(4, -10, 9);
        g.fillStyle(GOLD).fillEllipse(4, -10, 6, 18);
        g.fillStyle(CREAM).fillCircle(1, -14, 2);
      }
      break;
    case 'bookshelf':
      box(DARK, -21, -22, 42, 42, 4);
      box(WOOD, -18, -19, 36, 36);
      box(DARK, -14, -15, 28, 28);
      box(0x79b5c9, -12, -13, 6, 11);
      box(RED, -5, -15, 6, 13);
      box(GOLD, 3, -11, 6, 9);
      box(WOOD, -16, -2, 32, 3, 0);
      if (active) {
        box(CREAM, -12, 2, 24, 13, 3);
        box(0xcfa678, -1, 3, 2, 10, 0);
        g.lineStyle(1, 0xcfa678).lineBetween(-9, 7, -4, 7).lineBetween(4, 7, 9, 7);
      } else {
        box(GOLD, -10, 5, 7, 8);
        box(0x79b5c9, -2, 3, 7, 10);
      }
      break;
  }
}

const sameTile = (a, b) => a?.col === b.col && a?.row === b.row;

export function furnitureLayout(layout, furniture) {
  return layout.map((row, r) => {
    const tiles = [...row];
    for (const piece of furniture) {
      if (piece.row === r) tiles[piece.col] = '#';
    }
    return tiles.join('');
  });
}

export function canArrangeFurniture(map, furniture, playerTile) {
  const arrivals = [map.playerStart, ...(map.arrivalTiles ?? [])];
  const reserved = [...arrivals, ...map.portals, playerTile];
  const taken = new Set();
  for (const piece of furniture) {
    const { col, row } = piece;
    const key = `${col},${row}`;
    if (!Number.isInteger(col) || !Number.isInteger(row) || !isWalkable(map.layout, col, row)
      || reserved.some((tile) => sameTile(piece, tile)) || taken.has(key)) return false;
    taken.add(key);
  }
  const layout = furnitureLayout(map.layout, furniture);
  return [...arrivals, playerTile].every((start) => map.portals.every((exit) => findPath(layout, start, exit, map.portals)));
}

function restoreFurniture(map, playerTile) {
  const saved = getHouseFurniture();
  const positions = [];
  for (const { id } of map.furniture) {
    if (!saved?.[id]) continue;
    const { col, row } = saved[id];
    const piece = { id, col, row };
    if (canArrangeFurniture(map, [...positions, piece], playerTile)) positions.push(piece);
  }
  const floor = map.layout.flatMap((row, r) => [...row].flatMap((cell, col) => cell === '.' ? [{ col, row: r }] : []));
  for (const piece of map.furniture) {
    if (positions.some(({ id }) => id === piece.id)) continue;
    const tile = [piece, ...floor].find((candidate) =>
      canArrangeFurniture(map, [...positions, { ...piece, ...candidate }], playerTile));
    if (!tile) return map.furniture;
    positions.push({ ...piece, ...tile });
  }
  return positions;
}

function showMenu(scene, title, actions) {
  scene.closeFurnitureActions();
  const menu = scene.furnitureActions;
  const add = (object) => {
    menu.push(object);
    scene.uiLayer.add(object);
  };
  const story = actions.some(action => action.story);
  const step = story ? 120 : 46;
  const height = 59 + actions.length * step;
  const width = story ? 238 : 185;
  add(drawPanel(scene.add.graphics().setDepth(12), 10, 122, width, height, { radius: 14 }));
  add(scene.add.text(10 + width/2, 147, title, textStyle(story ? 24 : 15)).setOrigin(0.5).setDepth(13));
  actions.forEach(({ food, ...action }, i) => {
    const button = new Button(scene, {
      x: 10 + width/2, y: (story ? 226 : 185) + i * step, width: width-21,
      height: story ? 108 : 36, fontSize: story ? 31 : 15, variant: 'primary', ...action,
      icon: food ? (g, x, y) => drawFood(g, food, x - 58, y) : undefined,
    }).setDepth(13);
    if (food) button.label.setX(8);
    add(button);
  });
}

function redrawPiece(piece) {
  drawFurniture(piece.art, piece);
  syncPlant(piece);
  if (piece.id === 'table') saveHouseTable({ cup: piece.active, food: piece.food });
}

function syncPlant(piece) {
  if (!piece.plantArt) return;
  const crop = getPlants().placed[piece.id];
  piece.plantArt.setVisible(!!crop).setPosition(piece.art.x + 8, piece.art.y - 22);
  if (crop) fitSprite(piece.plantImage.setTexture(cropSprite(crop, RIPE_STAGE)), 32);
}

function showPlantMenu(scene, piece) {
  const plants = getPlants();
  const choices = CROPS.filter(crop => plants.bag[crop.id] > 0).map(crop => ({
    label: `${crop.ru} ×${plants.bag[crop.id]}`, onClick: () => {
      if (placePlant(piece.id, crop.id)) { syncPlant(piece); speak(`${crop.word}. Plant on the ${piece.id === 'table' ? 'table' : 'shelf'}`); }
      showPlantMenu(scene, piece);
    },
  }));
  if (plants.placed[piece.id]) choices.push({ label: 'Вернуть в рюкзак', onClick: () => { placePlant(piece.id); syncPlant(piece); showPlantMenu(scene, piece); } });
  choices.push({ label: 'Назад', variant: 'secondary', onClick: () => showActions(scene, piece) });
  showMenu(scene, choices.length === 1 ? 'Выращивай в огороде!' : 'Растение в горшке', choices);
}

function showFoodMenu(scene, piece) {
  const setFood = (food) => {
    piece.food = food;
    redrawPiece(piece);
    if (food) speak(food);
    showFoodMenu(scene, piece);
  };
  const choices = Object.entries(FOOD).map(([food, label]) => ({
    food, label, variant: piece.food === food ? 'good' : 'primary', onClick: () => setFood(food),
  }));
  if (piece.food) choices.push({ label: 'Убрать еду', variant: 'secondary', onClick: () => setFood(null) });
  choices.push({ label: 'Назад', variant: 'secondary', onClick: () => showActions(scene, piece) });
  showMenu(scene, 'Что поставим на стол?', choices);
}

function showActions(scene, piece) {
  const { name, sit, toggle, word } = FURNITURE[piece.id];
  const actions = [];
  const story = piece.id === 'bed' && scene.locationKey === 'redbok_house' ? 'Bedtime' :
    piece.id === 'fridge' && scene.locationKey === 'redbok_kitchen' ? 'Breakfast' : null;
  if (story && scene.scene.get(story)) {
    actions.push({ story: true, label: story === 'Breakfast' ? 'Завтрак' : 'Сказка', variant: 'info', onClick: () => {
      if (scene.isMoving || scene.furnitureDragging) return;
      scene.closeFurnitureActions();
      scene.openOverlay(story, { from: 'World' });
    } });
  }
  if (['table', 'bookshelf'].includes(piece.id)) actions.push({ label: 'Поставить растение', onClick: () => showPlantMenu(scene, piece) });
  if (piece.id === 'table') actions.push({
    label: piece.food ? 'Заменить еду' : 'Поставить еду', onClick: () => showFoodMenu(scene, piece),
  });
  if (toggle) actions.push({
    label: toggle[Number(piece.active)],
    onClick: () => {
      piece.active = !piece.active;
      redrawPiece(piece);
      if (piece.active && word) speak(word);
      showActions(scene, piece);
    },
  });
  if (sit) actions.push({
    label: scene.seatedFurniture === piece ? 'Встать' : sit,
    onClick: () => {
      if (scene.isMoving || scene.furnitureDragging) return;
      const alreadySeated = scene.seatedFurniture === piece;
      scene.standFromFurniture();
      if (!alreadySeated) {
        scene.pendingPath = [];
        scene.setPlayerFrame('redbok_00');
        const { x, y } = scene.tileCenter(piece);
        scene.player.setPosition(x - (toggle ? 6 : 0), y - 9).setAngle(piece.id === 'bed' ? -90 : 0);
        if (piece.id !== 'bed') scene.player.setScale(scene.player.scaleX * 0.83, scene.player.scaleY * 0.72);
        scene.playerShadow.setVisible(false);
        scene.seatedFurniture = piece;
      }
      showActions(scene, piece);
    },
  });
  showMenu(scene, name, actions);
}

export function placeHouseFurniture(scene, map) {
  const initial = restoreFurniture(map, scene.playerTile);
  const furniture = initial.map((tile) => {
    const art = scene.add.graphics(scene.tileCenter(tile)).setDepth(2);
    const table = tile.id === 'table' ? getHouseTable() : null;
    const piece = { ...tile, art, active: table?.cup === true, food: Object.hasOwn(FOOD, table?.food) ? table.food : null };
    if (['table', 'bookshelf'].includes(piece.id)) {
      const pot = scene.add.graphics().fillStyle(DARK).fillRect(-9, 3, 18, 12).fillStyle(0xb77449).fillRect(-7, 4, 14, 9);
      piece.plantImage = scene.add.image(0, -10, 'garden_seedling');
      piece.plantArt = scene.add.container(0, 0, [pot, piece.plantImage]).setDepth(2.2);
      scene.worldLayer.add(piece.plantArt);
      syncPlant(piece);
    }
    drawFurniture(art, piece);
    art.setInteractive({
      hitArea: new Phaser.Geom.Rectangle(-23, -23, 46, 46),
      hitAreaCallback: Phaser.Geom.Rectangle.Contains,
      draggable: true,
      useHandCursor: true,
    });
    scene.worldLayer.add(art);
    return piece;
  });

  for (const piece of furniture) {
    const { art } = piece;
    let grab;
    const worldPoint = (pointer) => scene.cameras.main.getWorldPoint(pointer.x, pointer.y);
    art.on('dragstart', (pointer) => {
      if (scene.furnitureDragging || scene.modalOpen) return;
      const point = worldPoint(pointer);
      grab = { pointer, x: art.x - point.x, y: art.y - point.y, startX: pointer.x, startY: pointer.y, moved: false };
      scene.pendingPath = [];
      scene.furnitureDragging = true;
    });
    art.on('drag', (pointer) => {
      if (grab?.pointer !== pointer) return;
      if (!grab.moved) {
        if (Math.hypot(pointer.x - grab.startX, pointer.y - grab.startY) < 8) return;
        grab.moved = true;
        scene.closeFurnitureActions();
        if (scene.seatedFurniture === piece) scene.standFromFurniture();
        art.setDepth(5).setAlpha(0.85);
      }
      const point = worldPoint(pointer);
      art.setPosition(point.x + grab.x, point.y + grab.y);
      syncPlant(piece);
    });
    art.on('dragend', (pointer) => {
      if (grab?.pointer !== pointer) return;
      const point = worldPoint(pointer);
      const tile = { col: Math.floor((point.x + grab.x) / TILE_SIZE), row: Math.floor((point.y + grab.y) / TILE_SIZE) };
      const moved = grab.moved;
      grab = null;
      scene.furnitureDragging = false;
      if (!moved) {
        if (pointer.upElement === scene.game.canvas) showActions(scene, piece);
        return;
      }
      const arrangement = furniture.map((item) => item === piece ? { ...piece, ...tile } : item);
      if (!sameTile(piece, tile) && canArrangeFurniture(map, arrangement, scene.playerTile)) {
        Object.assign(piece, tile);
        scene.walkLayout = furnitureLayout(map.layout, furniture);
        saveHouseFurniture(Object.fromEntries(furniture.map(({ id, col, row }) => [id, { col, row }])));
      }
      const { x, y } = scene.tileCenter(piece);
      art.setPosition(x, y).setDepth(2).setAlpha(1);
      syncPlant(piece);
    });
  }
  return furnitureLayout(map.layout, furniture);
}
