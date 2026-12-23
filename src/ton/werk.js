import { KLAENGE, SCHLEIFEN, INSTRUMENTE, SCHLAGWERK, dinoLaut, geplapper } from './synth.js';
export function berechne([art, a, b]) { switch (art) { case 'k': return KLAENGE[a](); case 'l': return SCHLEIFEN[a](); case 'i': return INSTRUMENTE[a](b); case 's': return SCHLAGWERK[a](); case 'd': return dinoLaut(a, b); case 'p': return geplapper(a, b); } }
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) self.onmessage = (e) => { const d = berechne(e.data); self.postMessage([e.data.join('|'), d], [d.buffer]); };
