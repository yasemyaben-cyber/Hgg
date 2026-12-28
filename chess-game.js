const { Chess } = require('chess.js');

module.exports = {
  seats: 2,
  create: () => new Chess(),
  // seat 0 = beyaz, 1 = siyah
  move(game, seat, m) {
    if (game.turn() !== 'wb'[seat] || game.isGameOver()) return false;
    try {
      game.move({ from: String(m.from), to: String(m.to), promotion: 'q' });
      return true;
    } catch { return false; }
  },
  view(game, resigned) {
    let result = null;
    if (resigned !== undefined) result = { winner: 1 - resigned };
    else if (game.isCheckmate()) result = { winner: game.turn() === 'w' ? 1 : 0 };
    else if (game.isDraw()) result = { winner: null };
    return {
      board: game.board().map(row => row.map(p => p && p.color + p.type)),
      turn: game.turn() === 'w' ? 0 : 1,
      check: game.inCheck(),
      moves: game.moves({ verbose: true }).map(m => [m.from, m.to]),
      over: !!result,
      result
    };
  }
};
