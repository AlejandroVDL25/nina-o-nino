import { createHash, timingSafeEqual } from 'node:crypto';
import { almacen } from './almacen.js';

const TOPE_VOTOS = 300;
// El plan gratuito de Vercel pausa Blob por 30 días si se pasan 2,000 escrituras al mes. Nos detenemos antes.
const TOPE_ESCRITURAS = 1500;
const FRESCO = 10_000;

export class Fallo extends Error { constructor(codigo, m) { super(m); this.codigo = codigo; } }

const vacio = () => ({ rev: 0, cerrado: false, mes: '', escrituras: 0, votos: [] });
let mem = null, leyendo = null, espera = [], guardando = false;

async function lee() {
  const r = await almacen.lee(), n = { doc: r?.doc ?? vacio(), etag: r?.etag ?? null, t: Date.now() };
  if (!mem || !r || n.doc.rev >= mem.doc.rev || n.t - mem.t > 60_000) mem = n;
  return n;
}
export async function estado() {
  if (mem && Date.now() - mem.t < FRESCO) return mem.doc;
  leyendo ||= lee().finally(() => { leyendo = null; }); await leyendo; return mem.doc;
}

// Los cambios que llegan juntos se guardan en una sola escritura.
export const cambia = fn => new Promise((si, no) => { espera.push({ fn, si, no }); if (!guardando) guarda(); });
async function guarda() {
  guardando = true;
  while (espera.length) { const tanda = espera; espera = []; try { await tandaCompleta(tanda); } catch (e) { tanda.forEach(p => p.no(e)); } }
  guardando = false;
}
async function tandaCompleta(tanda) {
  for (let i = 0; i < 8; i++) {
    if (i) await new Promise(r => setTimeout(r, 40 * i + Math.random() * 120 * i));
    const base = await lee(), doc = structuredClone(base.doc), malos = new Map(); let hubo = false;
    for (const p of tanda) { try { if (p.fn(doc) !== false) hubo = true; } catch (e) { malos.set(p, e); } }
    const avisa = d => tanda.forEach(p => malos.has(p) ? p.no(malos.get(p)) : p.si(d));
    if (!hubo) return avisa(base.doc);
    const mes = new Date().toISOString().slice(0, 7);
    if (doc.mes !== mes) { doc.mes = mes; doc.escrituras = 0; }
    if (doc.escrituras >= TOPE_ESCRITURAS) throw new Fallo(503, 'Se llenó el cupo de votos de este mes');
    doc.escrituras++; doc.rev++;
    const etag = await almacen.escribe(doc, base.etag);
    if (etag) { mem = { doc, etag, t: Date.now() }; return avisa(doc); }
    console.warn('choque', i + 1, 'versión leída', base.etag);
  }
  throw new Fallo(503, 'Muchos votos al mismo tiempo');
}

const limpia = (t, n) => [...String(t ?? '').normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u200b\u200c\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, ' ').replace(/\s+/g, ' ').trim()].slice(0, n).join('');
export function validaVoto(d) {
  const id = String(d?.id ?? ''), nombre = limpia(d?.nombre, 28), voto = d?.voto, peso = String(d?.peso ?? '');
  if (!/^[0-9a-f]{24}$/.test(id) || !nombre || (voto !== 'niña' && voto !== 'niño')) throw new Fallo(400, 'Voto incompleto');
  return {
    id, nombre, voto, puntos: Math.max(0, Math.min(2000, Math.trunc(Number(d.puntos)) || 0)),
    fecha: /^20\d\d-(0[1-9]|1[0-2])-([0-2]\d|3[01])$/.test(d.fecha) ? d.fecha : '',
    peso: /^[2-5]\.\d$/.test(peso) ? peso : '', mensaje: limpia(d.mensaje, 140)
  };
}
export function ponVoto(doc, v, forzar = false) {
  if (doc.cerrado && !forzar) throw new Fallo(409, 'La votación ya cerró');
  const i = doc.votos.findIndex(x => x.id === v.id);
  if (i < 0) { if (doc.votos.length >= TOPE_VOTOS) throw new Fallo(503, 'Ya no caben más votos'); doc.votos.push({ ...v, t: Date.now() }); return true; }
  const { t, ...antes } = doc.votos[i];
  if (JSON.stringify(antes) === JSON.stringify(v)) return false;
  doc.votos[i] = { ...v, t }; return true;
}

const corta = id => createHash('sha256').update(id).digest('hex').slice(0, 10);
// Lo que ve cualquier invitado: nombre, voto y puntos. Fechas, pesos, mensajes e identificadores se quedan en el panel.
export const publico = doc => ({ rev: doc.rev, cerrado: doc.cerrado, votos: doc.votos.map(v => ({ k: corta(v.id), n: v.nombre, v: v.voto, p: v.puntos })).reverse() });
export const privado = doc => ({ rev: doc.rev, cerrado: doc.cerrado, votos: doc.votos.map(v => ({ ...v, k: corta(v.id) })).reverse() });
export const mia = corta;

export function claveBuena(c) {
  const k = process.env.CLAVE_PAPAS; if (!k || !c) return false;
  const h = s => createHash('sha256').update(s).digest(); return timingSafeEqual(h(k), h(String(c)));
}

const golpes = new Map();
export function frena(req, tope = 40) {
  const ip = req.headers.get('x-real-ip') || 'x', ya = Date.now(), l = (golpes.get(ip) || []).filter(t => ya - t < 60_000);
  l.push(ya); golpes.set(ip, l); if (golpes.size > 2000) golpes.clear();
  if (l.length > tope) throw new Fallo(429, 'Espera un momento');
}
export async function cuerpo(req) {
  const o = req.headers.get('origin');
  if (o) { let h = ''; try { h = new URL(o).host; } catch {} if (h !== req.headers.get('host')) throw new Fallo(403, 'Origen no permitido'); }
  if (!/^application\/json/.test(req.headers.get('content-type') || '')) throw new Fallo(415, 'Formato no permitido');
  const t = await req.text(); if (t.length > 4000) throw new Fallo(413, 'Mensaje muy largo');
  try { return JSON.parse(t); } catch { throw new Fallo(400, 'Datos no válidos'); }
}
export const json = (d, status = 200, cache = 'no-store') => Response.json(d, { status, headers: { 'Cache-Control': cache } });
export const responde = fn => async req => {
  try { return await fn(req); }
  catch (e) { if (e instanceof Fallo) return json({ error: e.message }, e.codigo); console.error(e); return json({ error: 'No se pudo guardar' }, 500); }
};
