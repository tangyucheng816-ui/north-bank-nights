// North Bank Nights: tiny synthesized feedback sounds, no audio files.
// The context is created on the first user gesture, as browsers require.

window.NBN = window.NBN || {};

NBN.audio = (() => {
  let context = null;

  function ensureContext() {
    if (!context) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      context = new AudioCtor();
    }
    if (context.state === 'suspended') context.resume();
    return context;
  }

  function tone(freq, start, length, type = 'sine', gain = 0.12) {
    const ctx = ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    const t0 = ctx.currentTime + start;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.001, t0 + length);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + length + 0.02);
  }

  function playFound(streak) {
    const lift = Math.min(streak, 6) * 40;
    tone(660 + lift, 0, 0.14);
    tone(990 + lift, 0.07, 0.2);
  }

  function playMistake() {
    tone(180, 0, 0.18, 'triangle', 0.1);
    tone(140, 0.05, 0.22, 'triangle', 0.08);
  }

  function playHint() {
    tone(520, 0, 0.12, 'sine', 0.07);
    tone(780, 0.1, 0.16, 'sine', 0.07);
  }

  function playWhistle() {
    tone(2200, 0, 0.16, 'square', 0.035);
    tone(2200, 0.2, 0.3, 'square', 0.035);
  }

  return { playFound, playMistake, playHint, playWhistle };
})();
