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
    if (resigned !== undefined) result = { winner: 1 - resigned, why: 'Pes edildi' };
    else if (game.isCheckmate()) result = { winner: game.turn() === 'w' ? 1 : 0, why: 'Şah mat' };
    else if (game.isDraw()) result = { winner: null, why:
      game.isStalemate() ? 'Pat: sıradaki oyuncunun hamlesi yok ama şah altında değil'
      : game.isInsufficientMaterial() ? 'Mat edecek kadar taş kalmadı'
      : game.isThreefoldRepetition() ? 'Aynı konum üç kez tekrarlandı'
      : '50 hamle boyunca taş yenmedi, piyon oynanmadı' };
    return {
      ply: game.history().length,
      last: game.history({ verbose: true }).slice(-1).map(m => ({
        from: m.from, to: m.to, captured: m.captured && (m.color === 'w' ? 'b' : 'w') + m.captured,
        // geçerken almada yenen piyon hedef karede değildir
        at: m.flags.includes('e') ? m.to[0] + m.from[1] : m.to
      }))[0] || null,
      board: game.board().map(row => row.map(p => p && p.color + p.type)),
      turn: game.turn() === 'w' ? 0 : 1,
      check: game.inCheck(),
      moves: game.moves({ verbose: true }).map(m => [m.from, m.to]),
      over: !!result,
      result
    };
  }
};
