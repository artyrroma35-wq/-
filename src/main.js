import { startSandbox } from './sandbox.js';

const canvas = document.getElementById('view');
const loader = document.getElementById('loader');
const statusLabel = document.getElementById('status-label');

startSandbox(canvas, {
  onReady() {
    loader.classList.add('hidden');
    statusLabel.textContent = 'Готово';
  },
  onError(error) {
    statusLabel.textContent = 'Ошибка';
    loader.querySelector('span').textContent = error?.message || 'Не удалось запустить сцену';
  },
  onStats(info) {
    document.getElementById('body-count').textContent = `Тел: ${info.bodies}`;
  },
}).catch((error) => {
  statusLabel.textContent = 'Ошибка';
  loader.querySelector('span').textContent = error?.message || 'Не удалось запустить сцену';
  console.error(error);
});
