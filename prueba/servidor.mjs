import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { almacen } from '../lib/almacen.js';
process.env.CLAVE_PAPAS = 'pruebapruebaprueba22';
let guardado = null, n = 0; export const cuenta = { lee: 0, escribe: 0, choques: 0 }; const pausa = ms => new Promise(r => setTimeout(r, ms));
almacen.lee = async () => { cuenta.lee++; await pausa(15 + Math.random() * 20); return guardado && { doc: JSON.parse(guardado.t), etag: guardado.e }; };
almacen.escribe = async (d, e) => { cuenta.escribe++; await pausa(15 + Math.random() * 20); if ((guardado?.e ?? null) !== e) { cuenta.choques++; return null; } guardado = { t: JSON.stringify(d), e: 'e' + ++n }; return guardado.e; };
export const borra = () => { guardado = null; }; export const caido = { si: false };
const R = { '/api/marcador': await import('../api/marcador.js'), '/api/voto': await import('../api/voto.js'), '/api/papas': await import('../api/papas.js') };
const T = { html: 'text/html; charset=utf-8', js: 'text/javascript', webp: 'image/webp', jpg: 'image/jpeg', woff2: 'font/woff2' };
export const s = http.createServer(async (q, r) => {
  const u = new URL(q.url, 'http://' + q.headers.host), m = R[u.pathname];
  if (m) { if (caido.si) return q.socket.destroy(); if (!m[q.method]) return r.writeHead(405).end(); const b = []; for await (const c of q) b.push(c); const x = await m[q.method](new Request(u, { method: q.method, headers: { ...q.headers, 'x-real-ip': q.headers['x-ip'] || 'x' }, body: b.length ? Buffer.concat(b) : undefined })); r.writeHead(x.status, Object.fromEntries(x.headers)); return r.end(Buffer.from(await x.arrayBuffer())); }
  const f = path.join(import.meta.dirname, '../public', u.pathname === '/' ? 'index.html' : decodeURIComponent(u.pathname)); if (!fs.existsSync(f)) return r.writeHead(404).end();
  const csp = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '../vercel.json'))).headers[0].headers.find(h => /^Content-Sec/.test(h.key)).value; r.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'text/plain', 'content-security-policy': csp }); r.end(fs.readFileSync(f));
}).listen(8140);
