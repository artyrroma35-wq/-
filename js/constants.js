export const SAVE_KEY = 'blokmir-save-v1';

export const GRAVITY = -92;
export const JUMP_SPEED = 33;
export const WALK_SPEED = 16;
export const RUN_SPEED = 26;
export const COYOTE_TIME = 0.12;
export const JUMP_BUFFER = 0.12;
export const STEP_HEIGHT = 1.15;

export const PLAYER_HEIGHT = 5;
export const PLAYER_HALF_W = 1.0;
export const PLAYER_HALF_D = 0.7;

export const CAMERA_DISTANCE = 14;
export const CAMERA_MIN = 6;
export const CAMERA_MAX = 28;

export const PLACES = {
  hub: { id: 'hub', name: 'Площадь', blurb: 'Встречи, магазин и порталы' },
  obby: { id: 'obby', name: 'Небесный обби', blurb: 'Прыжки, лава и чекпоинты' },
  race: { id: 'race', name: 'Кольцо', blurb: 'Круг по трассе на время' },
  builder: { id: 'builder', name: 'Мастерская', blurb: 'Ставь и убирай блоки' },
  tag: { id: 'tag', name: 'Догонялки', blurb: 'Убеги от водящего 45 секунд' },
};

export const SKIN_COLORS = [
  '#f5c7a1', '#e0ac7a', '#c68642', '#8d5524', '#5c3317',
  '#ffe0bd', '#f1c27d', '#ffdbac',
];

export const CLOTH_COLORS = [
  '#e74c3c', '#3498db', '#2ecc71', '#f1c40f', '#9b59b6',
  '#1abc9c', '#e67e22', '#34495e', '#fd79a8', '#ffffff',
  '#2c3e50', '#00cec9',
];

export const HATS = [
  { id: 'none', name: 'Без шляпы', price: 0 },
  { id: 'cap', name: 'Кепка', price: 40 },
  { id: 'phones', name: 'Наушники', price: 80 },
  { id: 'horns', name: 'Рожки', price: 120 },
  { id: 'crown', name: 'Корона', price: 150 },
  { id: 'cone', name: 'Колпак', price: 60 },
];

export const BUILD_COLORS = [
  '#e74c3c', '#e67e22', '#f1c40f', '#2ecc71', '#1abc9c',
  '#3498db', '#9b59b6', '#fd79a8', '#ffffff', '#95a5a6',
  '#2c3e50', '#6d4c41',
];

export const BOTS = [
  { name: 'Кубик', skin: '#f5c7a1', shirt: '#3498db', pants: '#2c3e50', hat: 'cap' },
  { name: 'Искра', skin: '#e0ac7a', shirt: '#e74c3c', pants: '#34495e', hat: 'none' },
  { name: 'Пиксель', skin: '#c68642', shirt: '#2ecc71', pants: '#1a1a2e', hat: 'phones' },
  { name: 'Луна', skin: '#ffe0bd', shirt: '#9b59b6', pants: '#2c3e50', hat: 'none' },
  { name: 'Гром', skin: '#8d5524', shirt: '#f1c40f', pants: '#2c3e50', hat: 'horns' },
  { name: 'Мята', skin: '#ffdbac', shirt: '#1abc9c', pants: '#34495e', hat: 'cone' },
];

export const BOT_LINES = [
  'Кто на обби?',
  'Площадь сегодня яркая.',
  'Я почти прошёл Кольцо!',
  'В мастерской можно строить башню.',
  'Догонялки — это нервы.',
  'Новая кепка огонь.',
  'Прыгай с разбега.',
  'Чекпоинт спасает.',
];
