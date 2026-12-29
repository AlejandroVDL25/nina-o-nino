# ¿Niña o Niño?

Juego de revelación para celular con marcador en vivo.

- `public/`: el juego (HTML, CSS y JavaScript sin framework). `escena.js` dibuja en WebGL el mar, los globos, la guirnalda y el osito.
- `api/`: tres funciones de Vercel. `voto` guarda, `marcador` es público y `papas` es el panel con clave.
- `lib/`: reglas del juego y guardado en un archivo privado de Vercel Blob.
- `prueba/`: servidor local con datos simulados. `node prueba/api.mjs` y `node prueba/choque.mjs`.

Variables en Vercel: `BLOB_READ_WRITE_TOKEN` (la pone Vercel al conectar Blob) y `CLAVE_PAPAS` (abre `/#papas-CLAVE`).
