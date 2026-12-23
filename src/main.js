import { Ton } from './ton/ton.js';
import { Ui } from './ui/ui.js';
import { Spiel } from './spiel/spiel.js';
import { laden } from './spiel/stand.js';

const leinwand = document.getElementById('welt'), uiW = document.getElementById('ui'), ladenE = document.getElementById('laden');
const stand = laden(), TEST = location.hash.includes('test');
const naechstesBild = () => new Promise((f) => requestAnimationFrame(() => setTimeout(f, 0)));

async function los() {
  await naechstesBild(); const ton = new Ton(stand.regler), ui = new Ui(uiW, ton, stand); await naechstesBild();
  const sp = new Spiel({ leinwand, ui, ton, stand });
  // ---- Bildgröße und selbstregelnde Qualität ----
  const DPR = Math.min(window.devicePixelRatio || 1, 2), STUFEN = [0.7, 0.85, 1, 1.2, 1.4, 1.6, 1.8].filter((x) => x <= DPR + 0.01); let q = Math.max(0, STUFEN.findIndex((x) => x >= Math.min(DPR, 1.4) - 0.01)); let deckel = STUFEN.length - 1;
  const groesse = () => sp.bild(window.innerWidth, window.innerHeight, TEST ? 1 : STUFEN[q]); groesse(); window.addEventListener('resize', groesse); window.addEventListener('orientationchange', () => setTimeout(groesse, 200));
  let summe = 0, n = 0, gut = 0; const messen = (ms) => { if (ms > 120) return; summe += ms; if (++n < 45) return; const m = summe / n; summe = n = 0; sp.ms = m; if (m > 19.5) { gut = 0; if (q > 0) { deckel = Math.max(0, q - 1); q--; groesse(); } else sp.w.sparen(); } else if (m < 17.6 && ++gut > 14 && q < deckel) { gut = 0; q++; groesse(); } };
  // ---- Eingabe: ein Finger, kein Zoomen, kein Scrollen ----
  leinwand.addEventListener('pointerdown', (e) => { if (!laeuft) return; e.preventDefault(); ton.starten(); sp.beginn(e); });
  window.addEventListener('pointermove', (e) => { if (e.pointerId === sp.zeiger) { const l = e.getCoalescedEvents?.() ?? []; const p = l[l.length - 1] ?? e; sp.zieh(p.clientX, p.clientY); } }, { passive: true }); const auf = (e) => { ui.los(); if (e.pointerId === sp.zeiger) sp.hoch(); }; window.addEventListener('pointerup', auf); window.addEventListener('pointercancel', auf);
  for (const t of ['touchstart', 'touchmove', 'gesturestart', 'gesturechange', 'dblclick', 'contextmenu', 'selectstart', 'dragstart']) document.addEventListener(t, (e) => { if (!e.target.closest?.('.an') && e.cancelable) e.preventDefault(); }, { passive: false }); document.addEventListener('wheel', (e) => e.preventDefault(), { passive: false });
  // ---- Pause im Hintergrund ----
  let sichtbar = !document.hidden, wach = null; const wachhalten = async () => { try { wach = await navigator.wakeLock?.request('screen'); } catch { wach = null; } }; const sicht = () => { sichtbar = !document.hidden; ton.pause(!sichtbar); alt = 0; if (sichtbar) { if (laeuft && !wach?.active) wachhalten(); } else { sp.sichern(); if (sp.finger.da) sp.hoch(); } }; document.addEventListener('visibilitychange', sicht); window.addEventListener('pagehide', () => { sp.sichern(); ton.pause(true); }); window.addEventListener('pageshow', () => ton.pause(document.hidden));
  // ---- Bild für Bild ----
  let laeuft = false, alt = 0, takt = 16.7, ueber = false; const bild = (jetzt) => {
    requestAnimationFrame(bild); if (!sichtbar || sp.hand) return; const ms = alt ? jetzt - alt : 16.7; if (alt) takt += (Math.min(ms, 40) - takt) * 0.05; // Bildschirme mit 120 Hz: jedes zweite Bild genügt
    if (!ueber && alt && takt < 9.6 && ms < 12) { ueber = true; return; } ueber = false; alt = jetzt; if (!sp.pausiert) sp.update(Math.min(ms / 1000, 0.05)); else ton.takt(); sp.w.zeichnen(); messen(ms);
  };
  // ---- Los geht es ----
  { const s = sp.zuhause(); sp.setze(s, s === 'heim' ? { wieder: true } : undefined); }
  sp.abl.alleAus(); sp.ui.leiste(null); // erst nach dem Start-Knopf sprechen und handeln
  sp.update(1 / 60); await sp.w.r.compileAsync(sp.szene, sp.kamera.c); sp.w.zeichnen(); await naechstesBild(); requestAnimationFrame(bild); ladenE.style.opacity = 0; ladenE.style.pointerEvents = "none"; setTimeout(() => ladenE.remove(), 700);
  ui.start(() => { laeuft = true; ton.starten(); ton.spiel('stern', { laut: 0.6 }); wachhalten(); if (matchMedia('(pointer: coarse)').matches && !TEST) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {}); sp.setze(sp.stufeName, sp.stufeName === 'heim' ? { wieder: true } : undefined); });
  if (TEST) { window.sp = sp; sp.vor = (sek, dt = 1 / 60) => { for (let i = 0; i < sek / dt; i++) sp.update(dt); sp.w.zeichnen(); return sp.stufeName; }; }
}
los().catch((e) => { console.error(e); ladenE.innerHTML = '<p style="font:600 22px sans-serif;color:#1d5f66;max-width:32em;text-align:center;padding:2em">Das Spiel konnte auf diesem Gerät nicht starten. Bitte einen aktuellen Browser (Chrome, Edge oder Huawei Browser) benutzen und die Seite neu laden.</p>'; });
