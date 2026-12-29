import { estado, publico, json, responde } from '../lib/juego.js';

// La red de Vercel guarda la respuesta 10 segundos: cien celulares mirando cuentan como una sola lectura.
export const GET = responde(async () => json(publico(await estado()), 200, 'public, max-age=0, s-maxage=10'));
