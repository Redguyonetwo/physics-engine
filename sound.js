const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

export function playSound(volume = 0.6) {
    if (volume < 0.05) return;
  const t = audioCtx.currentTime;

  // --- Sharp click (very short impulse) ---
  const clickOsc = audioCtx.createOscillator();
  clickOsc.type = "square";
  clickOsc.frequency.value = 2200;

  const clickGain = audioCtx.createGain();
  clickGain.gain.setValueAtTime(volume, t);
  clickGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.008);

  // --- Body resonance ---
  const bodyOsc = audioCtx.createOscillator();
  bodyOsc.type = "triangle";
  bodyOsc.frequency.value = 320;

  const bodyGain = audioCtx.createGain();
  bodyGain.gain.setValueAtTime(volume * 0.5, t);
  bodyGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);

  // --- Soft low-pass to remove harshness ---
  const lowpass = audioCtx.createBiquadFilter();
  lowpass.type = "lowpass";
  lowpass.frequency.value = 2600;

  clickOsc.connect(clickGain).connect(lowpass);
  bodyOsc.connect(bodyGain).connect(lowpass);
  lowpass.connect(audioCtx.destination);

  clickOsc.start(t);
  bodyOsc.start(t);

  clickOsc.stop(t + 0.01);
  bodyOsc.stop(t + 0.09);
}