// North Bank Nights: painting the stadium.
//
// drawScene paints one panel. The left panel is painted with an empty set of
// alterations; the right panel gets the round's difference keys, and each
// key flips exactly one element to its altered form. Crowd and stars come
// from a seeded generator so both panels agree dot for dot.

window.NBN = window.NBN || {};

NBN.scene = (() => {
  const { SCENE_WIDTH, SCENE_HEIGHT } = NBN.levels;

  function seeded(seed) {
    let state = seed >>> 0;
    return () => {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }

  function circle(ctx, x, y, r, fill) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function rect(ctx, x, y, w, h, fill) {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
  }

  function text(ctx, value, x, y, font, fill, align = 'center') {
    ctx.font = font;
    ctx.fillStyle = fill;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(value, x, y);
  }

  function paintSky(ctx, round, altered) {
    const gradient = ctx.createLinearGradient(0, 0, 0, 160);
    gradient.addColorStop(0, round.sky[0]);
    gradient.addColorStop(1, round.sky[1]);
    rect(ctx, 0, 0, SCENE_WIDTH, 160, gradient);

    const rand = seeded(20261215);
    for (let i = 0; i < 90; i++) {
      const x = rand() * SCENE_WIDTH;
      const y = rand() * 118;
      const r = 0.7 + rand() * 1.3;
      circle(ctx, x, y, r, 'rgba(255,244,214,0.75)');
    }

    // The one bright star the catalogue can take away.
    if (!altered.has('star')) {
      circle(ctx, 452, 34, 3.4, '#ffe9a8');
      ctx.strokeStyle = 'rgba(255,233,168,0.8)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(452, 24); ctx.lineTo(452, 44);
      ctx.moveTo(442, 34); ctx.lineTo(462, 34);
      ctx.stroke();
    }

    // Moon: a crescent in the original, filled in on the altered panel.
    circle(ctx, 492, 52, 19, '#f6e7bd');
    if (!altered.has('moon')) {
      circle(ctx, 483, 46, 16, round.sky[0]);
    }
    circle(ctx, 486, 58, 3, 'rgba(190,160,90,0.35)');
    circle(ctx, 500, 44, 2.4, 'rgba(190,160,90,0.35)');
  }

  function paintFloodlight(ctx, x, altered, isCataloguePylon) {
    ctx.strokeStyle = '#2c3550';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x, 168);
    ctx.lineTo(x, 66);
    ctx.stroke();
    rect(ctx, x - 21, 34, 42, 34, '#232c46');
    const lamps = [[-11, 44], [11, 44], [-11, 58], [11, 58]];
    lamps.forEach(([dx, dy], i) => {
      const dark = isCataloguePylon && altered.has('floodlight') && i === 1;
      circle(ctx, x + dx, dy, 6.5, dark ? '#39415c' : '#fff3c4');
      if (!dark) circle(ctx, x + dx, dy, 11, 'rgba(255,240,190,0.16)');
    });
  }

  function paintScoreboard(ctx, altered) {
    rect(ctx, 214, 22, 132, 68, '#10182e');
    ctx.strokeStyle = '#c8a44a';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(214, 22, 132, 68);
    text(ctx, 'NORTH BANK', 280, 36, 'bold 11px system-ui, sans-serif', '#c8a44a');
    const away = altered.has('score') ? '2' : '1';
    text(ctx, `ARS 4 - ${away} BOU`, 280, 60, 'bold 24px system-ui, sans-serif', '#f4ecd8');
    text(ctx, '90+2', 280, 80, '12px system-ui, sans-serif', '#9fb2d8');
  }

  function paintClock(ctx, altered) {
    const cx = 104;
    const cy = 56;
    circle(ctx, cx, cy, 23, '#f4ecd8');
    ctx.strokeStyle = '#232c46';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 23, 0, Math.PI * 2);
    ctx.stroke();
    const [hourAngle, minuteAngle] = altered.has('clock')
      ? [(10.17 / 12) * Math.PI * 2, (10 / 60) * Math.PI * 2]
      : [(9 / 12) * Math.PI * 2, 0];
    ctx.strokeStyle = '#232c46';
    ctx.lineCap = 'round';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.sin(hourAngle) * 12, cy - Math.cos(hourAngle) * 12);
    ctx.stroke();
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.sin(minuteAngle) * 18, cy - Math.cos(minuteAngle) * 18);
    ctx.stroke();
    circle(ctx, cx, cy, 2.6, '#b02a30');
  }

  function paintBalloon(ctx, altered) {
    if (altered.has('balloon')) return;
    circle(ctx, 164, 82, 15, '#c0392b');
    ctx.beginPath();
    ctx.moveTo(152, 70);
    ctx.quadraticCurveTo(164, 62, 176, 70);
    ctx.quadraticCurveTo(164, 78, 152, 70);
    ctx.fillStyle = '#e8e3d5';
    ctx.fill();
    ctx.strokeStyle = 'rgba(240,235,220,0.8)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(164, 97);
    ctx.quadraticCurveTo(158, 110, 166, 124);
    ctx.stroke();
  }

  function paintConfetti(ctx, altered) {
    const rand = seeded(777);
    const palette = altered.has('confetti')
      ? ['#4a7dd4', '#e8e3d5', '#7fb0e8']
      : ['#c8a44a', '#b02a30', '#e8e3d5'];
    for (let i = 0; i < 42; i++) {
      const x = 398 + rand() * 66;
      const y = 92 + rand() * 54;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rand() * Math.PI);
      rect(ctx, -3, -1.4, 6, 2.8, palette[i % palette.length]);
      ctx.restore();
    }
  }

  function paintStands(ctx, round, altered) {
    rect(ctx, 0, 118, SCENE_WIDTH, 134, round.stand);
    rect(ctx, 0, 118, SCENE_WIDTH, 8, '#1c2438');

    // Crowd: seeded dots in home colours, identical on both panels.
    const rand = seeded(4242);
    const kits = ['#a52a30', '#8f2329', '#e8e3d5', '#c8a44a', '#5d2b33', '#d8cfc0'];
    for (let i = 0; i < 1500; i++) {
      const x = 6 + rand() * (SCENE_WIDTH - 12);
      const y = 132 + rand() * 112;
      circle(ctx, x, y, 2.1, kits[Math.floor(rand() * kits.length)]);
    }

    // The big banner across the middle of the stand.
    rect(ctx, 148, 148, 264, 32, '#8f2329');
    ctx.strokeStyle = '#e8e3d5';
    ctx.lineWidth = 2;
    ctx.strokeRect(148, 148, 264, 32);
    const banner = altered.has('banner') ? 'SOUTH BANK' : 'NORTH BANK';
    text(ctx, banner, 280, 165, 'bold 21px system-ui, sans-serif', '#f4ecd8');

    // A hand-painted crowd banner on the left.
    if (!altered.has('crowdBanner')) {
      rect(ctx, 58, 196, 84, 18, '#e8e3d5');
      text(ctx, '4-1!', 100, 206, 'bold 13px system-ui, sans-serif', '#8f2329');
    }

    // A striped scarf banner on the right; altered, the stripes are gone.
    if (altered.has('scarfBanner')) {
      rect(ctx, 418, 196, 84, 18, '#a52a30');
    } else {
      for (let i = 0; i < 6; i++) {
        rect(ctx, 418 + i * 14, 196, 14, 18, i % 2 ? '#e8e3d5' : '#a52a30');
      }
    }
    ctx.strokeStyle = 'rgba(20,16,20,0.45)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(418, 196, 84, 18);
  }

  function paintBoards(ctx, altered) {
    const boards = ['#1e3a5f', '#e8e3d5', '#8f2329', '#1e3a5f', '#e8e3d5', '#8f2329', '#1e3a5f', '#e8e3d5'];
    boards.forEach((colour, i) => rect(ctx, i * 70, 252, 70, 20, colour));
    text(ctx, 'NORTH BANK NIGHTS', 350, 263, 'bold 12px system-ui, sans-serif', '#f4ecd8');
    text(ctx, 'EST. 1913', 490, 263, 'bold 12px system-ui, sans-serif', '#8f2329');

    // The sponsor mark on the second board: diamond, or a circle when altered.
    ctx.fillStyle = '#c8a44a';
    ctx.beginPath();
    if (altered.has('adLogo')) {
      ctx.arc(150, 262, 7, 0, Math.PI * 2);
    } else {
      ctx.moveTo(150, 254);
      ctx.lineTo(158, 262);
      ctx.lineTo(150, 270);
      ctx.lineTo(142, 262);
      ctx.closePath();
    }
    ctx.fill();
  }

  function paintPitch(ctx, altered) {
    const stripeWidth = SCENE_WIDTH / 8;
    for (let i = 0; i < 8; i++) {
      let colour = i % 2 ? '#2e7d46' : '#359152';
      if (altered.has('pitchStripe') && i === 2) colour = '#43a862';
      rect(ctx, i * stripeWidth, 272, stripeWidth, SCENE_HEIGHT - 272, colour);
    }
    ctx.strokeStyle = 'rgba(244,236,216,0.85)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(280, 272);
    ctx.lineTo(280, SCENE_HEIGHT);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(280, 360, 46, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeRect(196, 272, 168, 52);
    circle(ctx, 280, 360, 3, '#f4ecd8');
  }

  function paintGoal(ctx) {
    ctx.strokeStyle = '#f4ecd8';
    ctx.lineWidth = 3.4;
    ctx.strokeRect(238, 232, 84, 40);
    ctx.strokeStyle = 'rgba(244,236,216,0.4)';
    ctx.lineWidth = 1;
    for (let x = 246; x < 322; x += 8) {
      ctx.beginPath(); ctx.moveTo(x, 232); ctx.lineTo(x, 272); ctx.stroke();
    }
    for (let y = 240; y < 272; y += 8) {
      ctx.beginPath(); ctx.moveTo(238, y); ctx.lineTo(322, y); ctx.stroke();
    }
  }

  function paintPlayer(ctx, x, y, shirt, shorts, number) {
    circle(ctx, x, y - 17, 6, '#e8b98d');
    rect(ctx, x - 8, y - 11, 16, 17, shirt);
    rect(ctx, x - 8, y + 6, 16, 7, shorts);
    ctx.strokeStyle = '#e8b98d';
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 4, y + 13); ctx.lineTo(x - 6, y + 24);
    ctx.moveTo(x + 4, y + 13); ctx.lineTo(x + 7, y + 24);
    ctx.stroke();
    if (number) {
      text(ctx, number, x, y - 2, 'bold 11px system-ui, sans-serif', '#f4ecd8');
    }
  }

  function paintPlayers(ctx, altered) {
    paintPlayer(ctx, 150, 330, '#a52a30', '#f4ecd8', '7');
    paintPlayer(ctx, 216, 384, '#a52a30', '#f4ecd8', '4');
    paintPlayer(ctx, 448, 356, '#a52a30', '#f4ecd8', '11');
    paintPlayer(ctx, 392, 312, '#2c4a7c', '#232c46', null);
    paintPlayer(ctx, 108, 382, '#2c4a7c', '#232c46', null);
    // The striker whose number the catalogue can swap.
    paintPlayer(ctx, 360, 342, '#a52a30', '#f4ecd8', altered.has('shirtNumber') ? '8' : '9');
    // The keeper in front of the goal, kit colour up for grabs.
    paintPlayer(ctx, 280, 288, altered.has('keeper') ? '#e07b24' : '#2e8b57', '#232c46', '1');
    circle(ctx, 330, 368, 6, '#f4ecd8');
    circle(ctx, 330, 368, 2.2, '#232c46');
  }

  function paintCornerFlags(ctx, altered) {
    const flag = (x, colour) => {
      ctx.strokeStyle = '#f4ecd8';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(x, 420);
      ctx.lineTo(x, 376);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x, 376);
      ctx.lineTo(x + (x < 280 ? 20 : -20), 383);
      ctx.lineTo(x, 390);
      ctx.closePath();
      ctx.fillStyle = colour;
      ctx.fill();
    };
    flag(24, '#b02a30');
    flag(536, altered.has('cornerFlag') ? '#e8c832' : '#b02a30');
  }

  function drawScene(ctx, round, altered) {
    ctx.clearRect(0, 0, SCENE_WIDTH, SCENE_HEIGHT);
    paintSky(ctx, round, altered);
    paintFloodlight(ctx, 36, altered, true);
    paintFloodlight(ctx, 524, altered, false);
    paintScoreboard(ctx, altered);
    paintClock(ctx, altered);
    paintBalloon(ctx, altered);
    paintConfetti(ctx, altered);
    paintStands(ctx, round, altered);
    paintBoards(ctx, altered);
    paintPitch(ctx, altered);
    paintGoal(ctx);
    paintPlayers(ctx, altered);
    paintCornerFlags(ctx, altered);
  }

  return { drawScene };
})();
