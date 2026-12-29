import { cambia, claveBuena, cuerpo, estado, Fallo, frena, json, ponVoto, privado, responde, validaVoto } from '../lib/juego.js';

const ACCIONES = {
  poner: d => { const v = validaVoto(d.voto); return doc => ponVoto(doc, v, true); },
  quitar: d => doc => { const n = doc.votos.length; doc.votos = doc.votos.filter(v => v.id !== d.id); return doc.votos.length !== n; },
  cerrar: () => doc => !doc.cerrado && (doc.cerrado = true),
  abrir: () => doc => { if (!doc.cerrado) return false; doc.cerrado = false; },
  vaciar: () => doc => { if (!doc.votos.length && !doc.cerrado) return false; doc.votos = []; doc.cerrado = false; }
};

export const POST = responde(async req => {
  frena(req, 90);
  if (!claveBuena(req.headers.get('x-clave'))) throw new Fallo(401, 'Este enlace no abre el panel');
  const d = await cuerpo(req);
  if (d.accion === 'ver') return json(privado(await estado()));
  if (!Object.hasOwn(ACCIONES, d.accion)) throw new Fallo(400, 'Acción no válida');
  return json(privado(await cambia(ACCIONES[d.accion](d))));
});
