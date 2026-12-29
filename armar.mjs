// Vercel corre esto antes de publicar: pone la dirección del sitio en la vista previa de WhatsApp.
import { readFileSync, writeFileSync } from 'node:fs';

const sitio = 'https://' + (process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL || 'localhost');
writeFileSync('public/index.html', readFileSync('public/index.html', 'utf8').replaceAll('__SITIO__', sitio));
console.log('Listo para', sitio);
