// Kleiner Server für das heimische WLAN: zeigt nur den Ordner „spiel“ und schreibt die Adresse fürs Tablet hin.
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { fileURLToPath } from 'node:url';
import { extname, join, normalize, sep } from 'node:path';

const ordner = fileURLToPath(new URL('../spiel/', import.meta.url)), fest = Number(process.argv[2]) || 0; let port = fest || 8080;
const ART = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml' };
if (!existsSync(join(ordner, 'index.html'))) { console.error('Das fertige Spiel fehlt noch. Bitte zuerst ausführen:  npm run build'); process.exit(1); }

const server = createServer((frage, antwort) => {
  if (frage.method !== 'GET' && frage.method !== 'HEAD') { antwort.writeHead(405).end(); return; }
  let pfad; try { pfad = normalize(decodeURIComponent(new URL(frage.url, 'http://x').pathname)); } catch { antwort.writeHead(400).end(); return; }
  if (pfad.endsWith(sep)) pfad += 'index.html';
  const datei = join(ordner, pfad); if (!datei.startsWith(ordner) || !existsSync(datei) || !statSync(datei).isFile()) { antwort.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('Nicht gefunden'); return; }
  antwort.writeHead(200, { 'content-type': ART[extname(datei)] ?? 'application/octet-stream', 'content-length': statSync(datei).size, 'cache-control': 'no-cache' });
  if (frage.method === 'HEAD') antwort.end(); else createReadStream(datei).pipe(antwort);
});
// Ist der Anschluss schon belegt, nimmt der Server den nächsten freien
server.on('error', (e) => { if (e.code === 'EADDRINUSE' && !fest && port < 8100) { port++; server.listen(port, '0.0.0.0'); return; } console.error(e.code === 'EADDRINUSE' ? `Der Anschluss ${port} ist schon belegt. Versuch es ohne Zahl:  npm start` : e.message); process.exit(1); });
server.on('listening', () => {
  const netz = Object.entries(networkInterfaces()).flatMap(([name, l]) => (l ?? []).filter((a) => a.family === 'IPv4' && !a.internal && !/^(docker|br-|veth|virbr|tun|tap)/.test(name)).map((a) => a.address));
  console.log(`\n  Mein Riesen-Dino läuft.\n\n  An diesem Rechner:  http://localhost:${port}`); for (const a of netz) console.log(`  Auf dem Tablet:     http://${a}:${port}`); console.log('\n  Tablet und Rechner müssen im selben WLAN sein. Beenden mit Strg+C.\n');
});
server.listen(port, '0.0.0.0');
