import { s, cuenta } from './servidor.mjs';
const a = await import('../lib/juego.js?a'), b = await import('../lib/juego.js?b'), c = await import('../lib/juego.js?c');
const v = i => ({ id: i.toString(16).padStart(24, '0'), nombre: 'P' + i, voto: 'niña', puntos: 0, fecha: '', peso: '', mensaje: '' });
const r = await Promise.allSettled(Array.from({ length: 45 }, (_, i) => [a, b, c][i % 3].cambia(d => a.ponVoto(d, v(i + 1)))));
console.log('fallaron', r.filter(x => x.status !== 'fulfilled').length, 'guardados', (await a.cambia(() => false)).votos.length, cuenta); s.close(); process.exit();
