/**
 * A small Web Audio stand-in for `node --test`. It builds the same node graph the
 * game builds and can render it to samples, so tests measure real length and
 * peak of the production code. It covers only what `src/audio/` uses. The
 * compressors pass the signal on unchanged and the reverb stays silent, so a
 * rendered peak is that of the dry signal.
 */

class Param {
  constructor(value) {
    this.value = value;
    this.events = [];
    this.inputs = [];
  }

  add(type, value, time, constant = 0) {
    this.events.push({ type, value, time, constant });
    this.events.sort((a, b) => a.time - b.time);
    return this;
  }

  setValueAtTime(value, time) { return this.add('set', value, time); }
  linearRampToValueAtTime(value, time) { return this.add('linear', value, time); }
  exponentialRampToValueAtTime(value, time) { return this.add('exp', value, time); }
  setTargetAtTime(value, time, constant) { return this.add('target', value, time, constant); }

  cancelScheduledValues(time) {
    this.events = this.events.filter((event) => event.time < time);
    return this;
  }

  /** The automated value at `time`. */
  at(time) {
    let value = this.value;
    let from = 0;
    let target = null;
    const approach = (until) => target.value + (value - target.value) * Math.exp(-(until - target.time) / target.constant);
    for (const event of this.events) {
      const ramp = event.type === 'linear' || event.type === 'exp';
      if (event.time > time && !ramp) break;
      if (target) {
        value = approach(ramp ? target.time : event.time);
        target = null;
      }
      if (event.time > time) {
        const part = (time - from) / (event.time - from);
        if (part <= 0) return value;
        return event.type === 'linear' ? value + (event.value - value) * part : value * (event.value / value) ** part;
      }
      if (event.type === 'target') target = event;
      else value = event.value;
      from = event.time;
    }
    return target ? approach(time) : value;
  }
}

class Node {
  constructor(ctx, kind) {
    this.ctx = ctx;
    this.kind = kind;
    this.inputs = [];
    ctx.nodes.push(this);
  }

  connect(to) { to.inputs.push(this); return to; }
  disconnect() {}
  start(time = 0) { this.startTime = time; }
  stop(time) { this.stopTime = time; }
}

const WAVES = {
  sine: (p) => Math.sin(2 * Math.PI * p),
  triangle: (p) => 1 - 4 * Math.abs(((p + 0.25) % 1) - 0.5),
  sawtooth: (p) => 2 * ((p + 0.5) % 1) - 1,
};

/** Coefficients of the Web Audio lowpass (Q in dB) and bandpass (linear Q). */
function biquad(type, frequency, q, sampleRate) {
  const w = (2 * Math.PI * Math.min(frequency, sampleRate * 0.49)) / sampleRate;
  const cos = Math.cos(w);
  const alpha = Math.sin(w) / (2 * (type === 'lowpass' ? 10 ** (q / 20) : q));
  const b = type === 'lowpass' ? [(1 - cos) / 2, 1 - cos, (1 - cos) / 2] : [alpha, 0, -alpha];
  const a0 = 1 + alpha;
  return [b[0] / a0, b[1] / a0, b[2] / a0, (-2 * cos) / a0, (1 - alpha) / a0];
}

const SILENT = { from: 0, data: new Float32Array(0) };
const FILTER_TAIL_S = 0.05;

/** Signals are `{ from, data }`: samples that start at sample number `from`. */
function mix(signals) {
  const live = signals.filter((s) => s.data.length);
  if (!live.length) return SILENT;
  const from = Math.min(...live.map((s) => s.from));
  const to = Math.max(...live.map((s) => s.from + s.data.length));
  const data = new Float32Array(to - from);
  for (const s of live) for (let i = 0; i < s.data.length; i++) data[s.from - from + i] += s.data[i];
  return { from, data };
}

/** A buffer played from its start: at its own rate, repeating its loop, silent past its end. */
function playBuffer(node, data, from, sampleRate) {
  const samples = node.buffer.getChannelData(0);
  const step = (node.playbackRate.value * (node.buffer.sampleRate ?? sampleRate)) / sampleRate;
  const loopFrom = node.loop ? Math.round((node.loopStart ?? 0) * node.buffer.sampleRate) : 0;
  const loopTo = node.loop && node.loopEnd ? Math.round(node.loopEnd * node.buffer.sampleRate) : samples.length;
  let position = 0;
  for (let i = 0; i < data.length; i++) {
    if (node.loop && position >= loopTo) position -= loopTo - loopFrom;
    data[i] = samples[Math.floor(position)] ?? 0;
    position += step;
  }
  return { from, data };
}

function source(node, sampleRate) {
  const from = Math.round((node.startTime ?? 0) * sampleRate);
  const data = new Float32Array(Math.max(0, Math.round((node.stopTime ?? node.startTime) * sampleRate) - from));
  if (node.kind === 'noise') return playBuffer(node, data, from, sampleRate);
  const modulation = mix(node.frequency.inputs.map((input) => render(input, sampleRate)));
  let phase = 0;
  for (let i = 0; i < data.length; i++) {
    const time = (from + i) / sampleRate;
    data[i] = WAVES[node.type](phase % 1);
    const extra = modulation.data[from + i - modulation.from] ?? 0;
    const hz = (node.frequency.at(time) + extra) * 2 ** (node.detune.at(time) / 1200);
    phase += Math.abs(hz) / sampleRate;
  }
  return { from, data };
}

function filtered(node, input, sampleRate) {
  if (!input.data.length) return SILENT;
  const data = new Float32Array(input.data.length + Math.round(FILTER_TAIL_S * sampleRate));
  let [x1, x2, y1, y2] = [0, 0, 0, 0];
  let c = null;
  for (let i = 0; i < data.length; i++) {
    if (i % 32 === 0) c = biquad(node.type, node.frequency.at((input.from + i) / sampleRate), node.Q.value, sampleRate);
    const x = input.data[i] ?? 0;
    const y = c[0] * x + c[1] * x1 + c[2] * x2 - c[3] * y1 - c[4] * y2;
    [x2, x1, y2, y1] = [x1, x, y1, y];
    data[i] = y;
  }
  return { from: input.from, data };
}

function render(node, sampleRate) {
  if (node.kind === 'osc' || node.kind === 'noise') return source(node, sampleRate);
  if (node.kind === 'convolver') return SILENT;
  const input = mix(node.inputs.map((from) => render(from, sampleRate)));
  // The music's tone control is left out, as the compressors and the reverb are.
  if (node.kind === 'biquad' && node.type !== 'peaking') return filtered(node, input, sampleRate);
  if (node.kind !== 'gain') return input;
  const data = new Float32Array(input.data.length);
  for (let i = 0; i < data.length; i++) data[i] = input.data[i] * node.gain.at((input.from + i) / sampleRate);
  return { from: input.from, data };
}

export class FakeContext {
  constructor({ sampleRate = 22050, state = 'running' } = {}) {
    this.sampleRate = sampleRate;
    this.currentTime = 0;
    this.state = state;
    this.allowResume = true;
    this.nodes = [];
    this.buffersMade = 0;
    this.destination = new Node(this, 'destination');
  }

  resume() {
    if (this.allowResume) this.state = 'running';
    return Promise.resolve();
  }

  suspend() {
    this.state = 'suspended';
    return Promise.resolve();
  }

  node(kind, params = {}) {
    return Object.assign(new Node(this, kind), params);
  }

  createGain() { return this.node('gain', { gain: new Param(1) }); }
  createOscillator() { return this.node('osc', { type: 'sine', frequency: new Param(440), detune: new Param(0) }); }
  createBiquadFilter() { return this.node('biquad', { type: 'lowpass', frequency: new Param(350), Q: new Param(1), gain: new Param(0) }); }
  createBufferSource() { return this.node('noise', { buffer: null, loop: false, playbackRate: new Param(1) }); }
  createStereoPanner() { return this.node('panner', { pan: new Param(0) }); }
  createConvolver() { return this.node('convolver'); }
  createChannelMerger() { return this.node('merger'); }
  createDynamicsCompressor() {
    return this.node('compressor', {
      threshold: new Param(-24), knee: new Param(30), ratio: new Param(12), attack: new Param(0.003), release: new Param(0.25),
    });
  }

  createBuffer(channels, length, sampleRate) {
    this.buffersMade += 1;
    const data = Array.from({ length: channels }, () => new Float32Array(length));
    return { length, sampleRate, getChannelData: (i) => data[i] };
  }

  /** Peak and audible length (s) of what reaches `node`. */
  measure(node = this.destination) {
    const { from, data } = render(node, this.sampleRate);
    let peak = 0;
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      const v = Math.abs(data[i]);
      if (v > peak) peak = v;
      if (v > 0.002) last = from + i;
    }
    return { peak, seconds: last / this.sampleRate };
  }
}

/** A window that records what `createAudio` does with it. */
export function fakeWindow({ state = 'running' } = {}) {
  const win = {
    contexts: [],
    listeners: new Map(),
    intervals: new Set(),
    timeouts: [],
    setInterval(fn) {
      const timer = { fn };
      win.intervals.add(timer);
      return timer;
    },
    clearInterval: (timer) => win.intervals.delete(timer),
    setTimeout(fn) {
      win.timeouts.push(fn);
      return fn;
    },
    clearTimeout(fn) {
      win.timeouts = win.timeouts.filter((other) => other !== fn);
    },
    /** Let every timeout that is waiting run once, as if its time had come. */
    runTimeouts() {
      const due = win.timeouts;
      win.timeouts = [];
      for (const fn of due) fn();
    },
    addEventListener(type, fn) {
      win.listeners.set(type, fn);
    },
    fire: (type) => win.listeners.get(type)?.(),
    AudioContext: class extends FakeContext {
      constructor() {
        super({ state });
        this.allowResume = state === 'running';
        win.contexts.push(this);
      }
    },
  };
  return win;
}
