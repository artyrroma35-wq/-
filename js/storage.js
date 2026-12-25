import { HATS, SAVE_KEY } from './constants.js';

export function defaultSave() {
  return {
    coins: 50,
    avatar: {
      skin: '#f5c7a1',
      shirt: '#3498db',
      pants: '#2c3e50',
      hat: 'none',
    },
    ownedHats: ['none'],
    builder: {},
    bestObby: null,
    bestRace: null,
    tagWins: 0,
  };
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return defaultSave();
    const data = JSON.parse(raw);
    const base = defaultSave();
    return {
      ...base,
      ...data,
      avatar: { ...base.avatar, ...(data.avatar || {}) },
      ownedHats: Array.isArray(data.ownedHats) ? data.ownedHats : ['none'],
      builder: data.builder && typeof data.builder === 'object' ? data.builder : {},
    };
  } catch {
    return defaultSave();
  }
}

export function writeSave(save) {
  localStorage.setItem(SAVE_KEY, JSON.stringify(save));
}

export function hatById(id) {
  return HATS.find((hat) => hat.id === id) || HATS[0];
}
