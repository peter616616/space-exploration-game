// Sound, synthesized live with the Web Audio API — no audio files, nothing to download.
// Created lazily on the first user gesture (browsers block audio before that) and silent
// until then. M toggles mute.

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let thrustNodes = null;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    } catch {
      return false;
    }
    return true;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ensure() || muted) return;
    try {
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch {
      // Audio is decoration: never let it break the game.
    }
  }

  function setThrust(on) {
    if (!ensure()) return;
    try {
      if (on && !muted) {
        if (thrustNodes) return;
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.value = 52;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 320;
        const gain = ctx.createGain();
        gain.gain.value = 0.05;
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(master);
        osc.start();
        thrustNodes = { osc, gain };
      } else if (thrustNodes) {
        const nodes = thrustNodes;
        thrustNodes = null;
        nodes.gain.gain.setValueAtTime(nodes.gain.gain.value, ctx.currentTime);
        nodes.gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
        nodes.osc.stop(ctx.currentTime + 0.15);
      }
    } catch {
      thrustNodes = null;
    }
  }

  return {
    unlock() { ensure(); },
    thrust(on) { setThrust(on); },
    scanTick() { tone(880, 0.09, 'sine', 0.12); },
    scanned() { tone(523, 0.12, 'sine', 0.2); setTimeout(() => tone(784, 0.18, 'sine', 0.2), 110); },
    deposit() { tone(392, 0.1, 'triangle', 0.18); setTimeout(() => tone(587, 0.14, 'triangle', 0.18), 90); },
    hit() { tone(140, 0.25, 'square', 0.2, 60); },
    flare() { tone(220, 0.5, 'sawtooth', 0.14, 440); },
    over(win) {
      if (win) { tone(523, 0.15, 'sine', 0.2); setTimeout(() => tone(659, 0.15, 'sine', 0.2), 140); setTimeout(() => tone(784, 0.3, 'sine', 0.22), 280); }
      else { tone(330, 0.3, 'sawtooth', 0.16, 110); }
    },
    toggleMute() {
      muted = !muted;
      if (muted) setThrust(false);
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    isMuted() { return muted; },
  };
}
