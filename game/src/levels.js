// North Bank Nights: the difference catalogue and the three rounds.
//
// Every difference is one element of the stadium scene that the right-hand
// panel draws in its altered form. `x` and `y` are the centre of the element
// in scene units (the scene is 560 by 420) and `r` is how generous the
// click target is before the round's own tightening is applied.
//
// Classic scripts, one shared namespace, so the game runs from a plain
// file as happily as from a static server.

window.NBN = window.NBN || {};

NBN.levels = (() => {
  const SCENE_WIDTH = 560;
  const SCENE_HEIGHT = 420;

  const DIFFERENCES = {
    moon:          { x: 492, y: 52,  r: 30, label: 'The moon filled in' },
    score:         { x: 280, y: 56,  r: 38, label: 'The away score changed' },
    floodlight:    { x: 36,  y: 52,  r: 30, label: 'A floodlight went out' },
    banner:        { x: 280, y: 164, r: 42, label: 'The banner moved stands' },
    clock:         { x: 104, y: 56,  r: 28, label: 'The clock jumped' },
    balloon:       { x: 164, y: 84,  r: 26, label: 'The balloon drifted away' },
    star:          { x: 452, y: 34,  r: 22, label: 'A star went missing' },
    crowdBanner:   { x: 100, y: 205, r: 34, label: 'A crowd banner vanished' },
    adLogo:        { x: 150, y: 262, r: 26, label: 'The board logo changed shape' },
    keeper:        { x: 280, y: 288, r: 28, label: 'The keeper changed kit' },
    shirtNumber:   { x: 360, y: 342, r: 28, label: 'The striker swapped numbers' },
    cornerFlag:    { x: 532, y: 390, r: 26, label: 'The corner flag changed colour' },
    confetti:      { x: 430, y: 118, r: 30, label: 'The confetti changed colours' },
    scarfBanner:   { x: 460, y: 205, r: 34, label: 'The scarf banner lost its stripes' },
    pitchStripe:   { x: 196, y: 356, r: 36, label: 'A mowing stripe lightened' },
  };

  // Three rounds over the same ground. Later rounds hide more differences,
  // shrink the click target, and shift the light from dusk to full night.
  const ROUNDS = [
    {
      name: 'First Half',
      seconds: 180,
      hints: 3,
      targetScale: 1,
      sky: ['#1b2a52', '#3a4a7d'],
      stand: '#5d2b33',
      differences: [
        'moon', 'score', 'floodlight', 'banner',
        'balloon', 'keeper', 'cornerFlag', 'adLogo',
      ],
    },
    {
      name: 'Second Half',
      seconds: 210,
      hints: 3,
      targetScale: 0.88,
      sky: ['#131f42', '#2c3a66'],
      stand: '#52262e',
      differences: [
        'clock', 'star', 'crowdBanner', 'shirtNumber', 'confetti',
        'moon', 'score', 'banner', 'keeper', 'scarfBanner',
      ],
    },
    {
      name: 'Cup Final',
      seconds: 240,
      hints: 2,
      targetScale: 0.76,
      sky: ['#0b1430', '#1e2a4f'],
      stand: '#471f27',
      differences: [
        'moon', 'score', 'floodlight', 'banner', 'clock', 'star',
        'crowdBanner', 'keeper', 'shirtNumber', 'confetti',
        'scarfBanner', 'pitchStripe',
      ],
    },
  ];

  function roundDifferences(round) {
    return round.differences.map((key) => ({ key, ...DIFFERENCES[key] }));
  }

  return { SCENE_WIDTH, SCENE_HEIGHT, DIFFERENCES, ROUNDS, roundDifferences };
})();
