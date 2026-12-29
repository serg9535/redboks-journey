import { getOwnedPets, getPet, getWeapon } from '../data/progress.js';
import { PETS, weaponEffect } from '../data/items.js';
import { forestRpgStatus } from '../data/forestRpg.js';
import { COLORS } from './theme.js';

const names = {
  super: 'быстрый суперудар', time: 'бонус к таймеру', shield: 'защита от ошибки',
  remove: 'подсказка', heart: 'добавочное сердце',
};

// Battle uses one flag per effect. Compare the sets before and after a swap,
// leaving the player's weapon, skill and two independent gear slots untouched.
export function forestEffectSource(effect, { includeWeapon = true, excluding = null } = {}) {
  if (includeWeapon && weaponEffect(getWeapon()) === effect) return 'оружие';
  const pet = PETS.find(p => p.id === getPet() && getOwnedPets().has(p.id));
  if (pet?.effect === effect) return pet.ru;
  const { skills, gear } = forestRpgStatus();
  return [...skills, ...gear].find(i => i.selected && i.id !== excluding && i.effect === effect)?.name;
}

export function compareForestWeapon(id) {
  const worn = getWeapon();
  const current = weaponEffect(worn);
  const next = weaponEffect(id);
  const source = forestEffectSource(next, { includeWeapon: false });
  if (worn === id) return source ? 'Уже надето. Такой же бонус даёт ' + source : 'Уже надето';
  if (current === next) return 'У обоих предметов одинаковый бонус';
  const gain = source ? 'Этот бонус уже даёт ' + source : 'Добавится ' + names[next];
  if (!current) return gain;
  const keep = forestEffectSource(current, { includeWeapon: false });
  return gain + (keep ? '  ·  Сохранится ' : '  ·  Исчезнет ') + names[current];
}

// Shared pictograms link the backpack to the forest cards even before reading.
export function drawEffect(g, effect, x, y, r) {
  const ink = COLORS.ink;
  g.fillStyle(ink).fillCircle(x,y,r+2);
  g.fillStyle(COLORS.cream).fillCircle(x,y,r);
  const u = r/10;
  if (effect === 'time') {
    g.lineStyle(2*u,ink).beginPath().moveTo(x,y-6*u).lineTo(x,y).lineTo(x+4*u,y+2*u).strokePath();
  } else if (effect === 'shield') {
    g.fillStyle(COLORS.skyShade).fillRoundedRect(x-6*u,y-7*u,12*u,9*u,2*u);
    g.fillTriangle(x-6*u,y,x+6*u,y,x,y+8*u);
    g.fillStyle(COLORS.sky).fillRect(x-4*u,y-5*u,3*u,6*u);
  } else if (effect === 'heart') {
    g.fillStyle(COLORS.berry).fillCircle(x-3*u,y-3*u,4*u).fillCircle(x+3*u,y-3*u,4*u);
    g.fillTriangle(x-7*u,y-2*u,x+7*u,y-2*u,x,y+7*u);
  } else if (effect === 'remove') {
    g.fillStyle(COLORS.sun).fillCircle(x,y-2*u,6*u).fillRect(x-3*u,y,6*u,5*u);
    g.fillStyle(ink).fillRoundedRect(x-3*u,y+5*u,6*u,2*u,u);
  } else if (effect === 'super') {
    g.fillStyle(COLORS.berryShade).fillTriangle(x+3*u,y-9*u,x-6*u,y+u,x+2*u,y+u);
    g.fillTriangle(x-3*u,y+9*u,x+6*u,y-u,x-2*u,y-u);
  }
}
