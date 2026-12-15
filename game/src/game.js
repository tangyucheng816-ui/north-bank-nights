// North Bank Nights: game state, input, effects and the heads-up display.
//
// The scene itself is painted by scene.js into two offscreen canvases, one
// per panel; this module blits them each frame and draws the living layer
// on top: gold rings on found differences, a pulsing hint ring, mistake
// crosses and the little burst of confetti that rewards a find.

window.NBN = window.NBN || {};

NBN.game = (() => {
  const { ROUNDS, roundDifferences, SCENE_WIDTH, SCENE_HEIGHT } = NBN.levels;
  const { drawScene } = NBN.scene;
  const { playFound, playMistake, playHint, playWhistle } = NBN.audio;

  const GOLD = '#e8c832';

  function sceneCanvas(round, altered) {
    const canvas = document.createElement('canvas');
    canvas.width = SCENE_WIDTH * 2;
    canvas.height = SCENE_HEIGHT * 2;
    const ctx = canvas.getContext('2d');
    ctx.scale(2, 2);
    drawScene(ctx, round, altered);
    return canvas;
  }

  function createGame(el) {
    const state = {
      roundIndex: 0,
      differences: [],
      found: new Map(), // key -> timestamp found, for the ring animation
      mistakes: 0,
      hintsLeft: 0,
      score: 0,
      roundScore: 0,
      streak: 0,
      timeLeft: 0,
      playing: false,
      frozen: false,
      hint: null, // { key, until }
      crosses: [], // { x, y, panel, until }
      particles: [],
      lastTick: 0,
    };
    let panels = [null, null]; // offscreen scene canvases, left then right

    const round = () => ROUNDS[state.roundIndex];
    const remaining = () => state.differences.filter((d) => !state.found.has(d.key));

    function startRound(index, demoFinds = 0, demoWin = false) {
      state.roundIndex = index;
      state.differences = roundDifferences(round());
      state.found = new Map();
      state.mistakes = 0;
      state.hintsLeft = round().hints;
      state.roundScore = 0;
      state.streak = 0;
      state.timeLeft = round().seconds;
      state.hint = null;
      state.crosses = [];
      state.particles = [];
      panels = [
        sceneCanvas(round(), new Set()),
        sceneCanvas(round(), new Set(round().differences)),
      ];
      const now = performance.now();
      const preFound = demoWin ? state.differences : state.differences.slice(0, demoFinds);
      preFound.forEach((d, i) => state.found.set(d.key, now - 400 - i * 120));
      if (demoFinds > 0 || demoWin) {
        state.frozen = true;
        state.timeLeft = Math.round(round().seconds * 0.62);
        state.score = preFound.length * 110;
        state.roundScore = state.score;
      }
      state.playing = !demoWin;
      el.overlay.hidden = !demoWin;
      if (demoWin) showOverlay(true);
      updateHud();
    }

    function updateHud() {
      const total = state.differences.length;
      const foundCount = state.found.size;
      el.roundName.textContent = `Round ${state.roundIndex + 1} · ${round().name}`;
      el.counter.textContent = `Found ${foundCount} of ${total} · ${total - foundCount} remain`;
      el.score.textContent = `Score ${state.score}`;
      el.mistakes.textContent = `Mistakes ${state.mistakes}`;
      el.hints.textContent = `Hints ${state.hintsLeft}`;
      el.hintBtn.disabled = !state.playing || state.hintsLeft === 0;
      const seconds = Math.max(0, Math.ceil(state.timeLeft));
      const mm = String(Math.floor(seconds / 60));
      const ss = String(seconds % 60).padStart(2, '0');
      el.timerText.textContent = `${mm}:${ss}`;
      const share = Math.max(0, state.timeLeft / round().seconds);
      el.timerBar.style.width = `${share * 100}%`;
      el.timerBar.classList.toggle('low', share < 0.22);
    }

    function burst(x, y) {
      const colours = [GOLD, '#f4ecd8', '#b02a30', '#7fb0e8'];
      for (let i = 0; i < 22; i++) {
        const angle = (i / 22) * Math.PI * 2 + Math.random() * 0.3;
        const speed = 40 + Math.random() * 90;
        state.particles.push({
          x, y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 30,
          life: 0.7 + Math.random() * 0.4,
          age: 0,
          colour: colours[i % colours.length],
        });
      }
    }

    function onFind(diff) {
      state.found.set(diff.key, performance.now());
      state.streak += 1;
      const points = 100 + (state.streak - 1) * 10;
      state.score += points;
      state.roundScore += points;
      burst(diff.x, diff.y);
      playFound(state.streak);
      el.message.textContent = `${diff.label}. +${points}`;
      if (remaining().length === 0) endRound(true);
      updateHud();
    }

    function onMistake(x, y, panel) {
      state.mistakes += 1;
      state.streak = 0;
      state.score = Math.max(0, state.score - 25);
      state.roundScore = Math.max(0, state.roundScore - 25);
      state.timeLeft = Math.max(0, state.timeLeft - 5);
      state.crosses.push({ x, y, panel, until: performance.now() + 650 });
      playMistake();
      el.message.textContent = 'Nothing changed there. -25, and five seconds gone.';
      const wrap = panel === 0 ? el.leftWrap : el.rightWrap;
      wrap.classList.remove('shake');
      void wrap.offsetWidth;
      wrap.classList.add('shake');
      if (state.timeLeft <= 0) endRound(false);
      updateHud();
    }

    function endRound(won) {
      state.playing = false;
      if (won) {
        const bonus = Math.ceil(state.timeLeft) * 2;
        state.score += bonus;
        state.roundScore += bonus;
        playWhistle();
      }
      showOverlay(won);
      updateHud();
    }

    function showOverlay(won) {
      const last = state.roundIndex === ROUNDS.length - 1;
      el.overlayTitle.textContent = won
        ? (last ? 'Full time: champions!' : 'Round complete!')
        : 'Full time.';
      el.overlayText.textContent = won
        ? `All ${state.differences.length} differences found with ${Math.ceil(state.timeLeft)}s to spare. Round score ${state.roundScore}, total ${state.score}.`
        : `${remaining().length} differences stayed hidden. Round score ${state.roundScore}, total ${state.score}.`;
      el.nextBtn.textContent = won && !last ? 'Next round' : 'Play again';
      el.overlay.hidden = false;
    }

    function useHint() {
      if (!state.playing || state.hintsLeft === 0) return;
      const left = remaining();
      if (!left.length) return;
      const diff = left[Math.floor(Math.random() * left.length)];
      state.hintsLeft -= 1;
      state.score = Math.max(0, state.score - 50);
      state.roundScore = Math.max(0, state.roundScore - 50);
      state.hint = { key: diff.key, until: performance.now() + 1400 };
      playHint();
      el.message.textContent = 'The gold pulse marks one that is still hiding. -50';
      updateHud();
    }

    function panelPoint(event, canvas) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((event.clientX - rect.left) / rect.width) * SCENE_WIDTH,
        y: ((event.clientY - rect.top) / rect.height) * SCENE_HEIGHT,
      };
    }

    function onPanelClick(panel) {
      return (event) => {
        if (!state.playing) return;
        const canvas = panel === 0 ? el.leftCanvas : el.rightCanvas;
        const point = panelPoint(event, canvas);
        const scale = round().targetScale;
        let best = null;
        let bestDistance = Infinity;
        for (const diff of remaining()) {
          const distance = Math.hypot(diff.x - point.x, diff.y - point.y);
          if (distance <= diff.r * scale && distance < bestDistance) {
            best = diff;
            bestDistance = distance;
          }
        }
        if (best) onFind(best);
        else onMistake(point.x, point.y, panel);
      };
    }

    function drawRing(ctx, diff, now) {
      const age = (now - state.found.get(diff.key)) / 1000;
      const settle = Math.min(1, age / 0.35);
      const radius = diff.r * (1.5 - 0.5 * settle);
      ctx.beginPath();
      ctx.arc(diff.x, diff.y, radius, 0, Math.PI * 2);
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 3.4;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(diff.x, diff.y, radius + 3.4, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(20,16,20,0.55)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    function drawPanel(canvas, panelIndex, now) {
      const ctx = canvas.getContext('2d');
      ctx.setTransform(2, 0, 0, 2, 0, 0);
      ctx.drawImage(panels[panelIndex], 0, 0, SCENE_WIDTH, SCENE_HEIGHT);

      for (const diff of state.differences) {
        if (state.found.has(diff.key)) drawRing(ctx, diff, now);
      }

      if (state.hint && now < state.hint.until) {
        const diff = state.differences.find((d) => d.key === state.hint.key);
        if (diff) {
          const pulse = 1 + 0.22 * Math.sin(now / 90);
          ctx.beginPath();
          ctx.arc(diff.x, diff.y, diff.r * pulse, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(232,200,50,0.95)';
          ctx.lineWidth = 3;
          ctx.setLineDash([7, 6]);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      for (const cross of state.crosses) {
        if (cross.panel !== panelIndex || now > cross.until) continue;
        ctx.strokeStyle = '#e0483e';
        ctx.lineWidth = 3.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cross.x - 9, cross.y - 9);
        ctx.lineTo(cross.x + 9, cross.y + 9);
        ctx.moveTo(cross.x + 9, cross.y - 9);
        ctx.lineTo(cross.x - 9, cross.y + 9);
        ctx.stroke();
      }

      for (const p of state.particles) {
        if (p.age > p.life) continue;
        ctx.globalAlpha = 1 - p.age / p.life;
        ctx.fillStyle = p.colour;
        ctx.fillRect(p.x - 2.4, p.y - 1.6, 4.8, 3.2);
      }
      ctx.globalAlpha = 1;
    }

    function frame(now) {
      const dt = Math.min(0.1, (now - state.lastTick) / 1000 || 0);
      state.lastTick = now;
      if (state.playing && !state.frozen) {
        state.timeLeft -= dt;
        if (state.timeLeft <= 0) {
          state.timeLeft = 0;
          endRound(false);
        }
        updateHud();
      }
      for (const p of state.particles) {
        p.age += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 260 * dt;
      }
      state.particles = state.particles.filter((p) => p.age <= p.life);
      state.crosses = state.crosses.filter((c) => now <= c.until);
      drawPanel(el.leftCanvas, 0, now);
      drawPanel(el.rightCanvas, 1, now);
      requestAnimationFrame(frame);
    }

    el.leftCanvas.addEventListener('click', onPanelClick(0));
    el.rightCanvas.addEventListener('click', onPanelClick(1));
    el.hintBtn.addEventListener('click', useHint);
    el.restartBtn.addEventListener('click', () => {
      state.score -= state.roundScore;
      state.frozen = false;
      el.message.textContent = 'Fresh eyes. Same ground, same secrets.';
      startRound(state.roundIndex);
    });
    el.nextBtn.addEventListener('click', () => {
      state.frozen = false;
      const won = remaining().length === 0;
      const next = won && state.roundIndex < ROUNDS.length - 1
        ? state.roundIndex + 1
        : state.roundIndex;
      if (!won || next === state.roundIndex) state.score -= state.roundScore;
      el.message.textContent = '';
      startRound(next);
    });
    window.addEventListener('keydown', (event) => {
      const key = event.key.toLowerCase();
      if (key === 'h') useHint();
      if (key === 'r') el.restartBtn.click();
      if (key === 'n' && !el.overlay.hidden) el.nextBtn.click();
    });

    return {
      start() {
        const params = new URLSearchParams(location.search);
        const roundIndex = Math.min(
          ROUNDS.length - 1,
          Math.max(0, (parseInt(params.get('round') || '1', 10) || 1) - 1),
        );
        const demo = parseInt(params.get('demo') || '0', 10) || 0;
        const win = params.has('win');
        startRound(roundIndex, demo, win);
        requestAnimationFrame(frame);
      },
    };
  }

  return { createGame };
})();
