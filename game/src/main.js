// North Bank Nights: boot. Collect the page elements and start the game.

(function boot() {
  const byId = (id) => document.getElementById(id);

  const game = NBN.game.createGame({
    leftCanvas: byId('leftPanel'),
    rightCanvas: byId('rightPanel'),
    leftWrap: byId('leftWrap'),
    rightWrap: byId('rightWrap'),
    roundName: byId('roundName'),
    counter: byId('counter'),
    score: byId('score'),
    mistakes: byId('mistakes'),
    hints: byId('hints'),
    timerText: byId('timerText'),
    timerBar: byId('timerBar'),
    message: byId('message'),
    hintBtn: byId('hintBtn'),
    restartBtn: byId('restartBtn'),
    overlay: byId('overlay'),
    overlayTitle: byId('overlayTitle'),
    overlayText: byId('overlayText'),
    nextBtn: byId('nextBtn'),
  });

  game.start();
})();
