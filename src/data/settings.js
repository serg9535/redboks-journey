// Настройки игрока, сохраняются в localStorage (переживают перезагрузку страницы).
const SHOW_TRANSLATION_KEY = 'redbok_show_translation';
const HERO_STYLE_KEY = 'redbok_hero_style';
let heroStyle = 'model';
export function getHeroStyle() {
  try { return localStorage.getItem(HERO_STYLE_KEY) === 'pixel' ? 'pixel' : 'model'; }
  catch { return heroStyle; }
}
export function setHeroStyle(style) {
  if (!['pixel','model'].includes(style)) return;
  heroStyle = style;
  try { localStorage.setItem(HERO_STYLE_KEY,style); } catch { /* Keep this session's choice. */ }
}
const WORLD_ZOOM_KEY = 'redbok_world_zoom';
export const CHARACTER_SCALES_KEY = 'redbok_character_scales';
export const CHARACTER_SCALES_CHANGED = 'character-scales-changed';
export const CHARACTER_GROUPS = ['player', 'npc', 'monster'];
export function getCharacterScales() {
  let stored;
  try { stored = JSON.parse(localStorage.getItem(CHARACTER_SCALES_KEY)); } catch {}
  return Object.fromEntries(CHARACTER_GROUPS.map((group) => {
    const value = stored?.[group];
    return [group, typeof value === 'number' && Number.isFinite(value) ? Math.max(0.75, Math.min(2, value)) : 1];
  }));
}
export function setCharacterScale(group, value) {
  if (!CHARACTER_GROUPS.includes(group) || !Number.isFinite(value)) return false;
  try { localStorage.setItem(CHARACTER_SCALES_KEY, JSON.stringify({ ...getCharacterScales(), [group]: Math.max(0.75, Math.min(2, value)) })); } catch {}
  return true;
}

// Relative to each location's original camera scale; 1 restores its default.
export function getWorldZoom() {
  try {
    const value = Number(localStorage.getItem(WORLD_ZOOM_KEY));
    return Number.isFinite(value) && value > 0 ? value : 1;
  } catch {
    return 1;
  }
}

export function setWorldZoom(value) {
  try {
    localStorage.setItem(WORLD_ZOOM_KEY, String(value));
  } catch {
    // The camera still works when browser storage is unavailable.
  }
}

export const DEV_MODE_KEY = 'redbok_dev_mode_pin';
export const PLAY_TIMER_KEY = 'redbok_play_timer';

let devMode = false;
let playTimer = null;

export const matchesParentPin = (pin) => pin === '7294';

export function getDevMode() {
  try {
    return localStorage.getItem(DEV_MODE_KEY) === '1';
  } catch {
    return devMode;
  }
}

export function setDevMode(enabled) {
  devMode = enabled;
  try {
    localStorage.setItem(DEV_MODE_KEY, enabled ? '1' : '0');
  } catch {
    // Настройка недоступна без localStorage.
  }
}

export function getPlayTimer() {
  try {
    const timer = JSON.parse(localStorage.getItem(PLAY_TIMER_KEY));
    return Number.isSafeInteger(timer?.minutes) && timer.minutes > 0
      && Number.isSafeInteger(timer.endsAt) ? timer : null;
  } catch {
    return playTimer;
  }
}

export function setPlayTimer(minutes) {
  const endsAt = Date.now() + minutes * 60_000;
  if (!Number.isSafeInteger(minutes) || minutes < 0 || !Number.isSafeInteger(endsAt)) return false;
  playTimer = minutes ? { minutes, endsAt } : null;
  try {
    localStorage.setItem(PLAY_TIMER_KEY, JSON.stringify(playTimer));
  } catch {
    // Таймер продолжит работать в текущей вкладке.
  }
  return true;
}

export function getShowTranslation() {
  try {
    const v = localStorage.getItem(SHOW_TRANSLATION_KEY);
    return v === null ? true : v === '1';
  } catch {
    return true;
  }
}

export function setShowTranslation(value) {
  try {
    localStorage.setItem(SHOW_TRANSLATION_KEY, value ? '1' : '0');
  } catch {
    // localStorage недоступен (приватный режим и т.п.) — настройка просто не сохранится
  }
}

export function getPlayMode() {
  try { const mode = localStorage.getItem('redbok_mode'); return ['calm', 'listen', 'challenge'].includes(mode) ? mode : 'calm'; } catch { return 'calm'; }
}
export function setPlayMode(mode) {
  try { localStorage.setItem('redbok_mode', mode); } catch {}
}
