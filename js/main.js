import { Game } from './game.js';

const game = new Game();
window.__blokmir = {
  game,
  state() {
    return {
      playing: game.playing,
      place: game.place?.id,
      coins: game.save.coins,
      pos: { ...game.player.pos },
      grounded: game.player.grounded,
    };
  },
  start() { game.startPlay(); },
  go(id) { game.startPlay(); game.loadPlace(id); },
  teleport(x, y, z) {
    game.player.pos = { x, y, z };
    game.player.vel = { x: 0, y: 0, z: 0 };
  },
};
