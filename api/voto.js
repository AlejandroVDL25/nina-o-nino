import { cambia, cuerpo, frena, json, mia, ponVoto, publico, responde, validaVoto } from '../lib/juego.js';

export const POST = responde(async req => {
  frena(req);
  const v = validaVoto(await cuerpo(req));
  return json({ ...publico(await cambia(doc => ponVoto(doc, v))), yo: mia(v.id) });
});
