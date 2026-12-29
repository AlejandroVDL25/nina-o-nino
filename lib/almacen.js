// Un solo archivo privado en Vercel Blob guarda todo el juego.
// ifMatch evita que dos votos al mismo tiempo se borren entre sí.
import { get, put, BlobPreconditionFailedError } from '@vercel/blob';

const RUTA = 'juego/estado.json';

export const almacen = {
  async lee() {
    // Sin comprimir: al comprimir, la red cambia la etiqueta de versión ("abc" pasa a W/"abc") y ifMatch ya no coincide.
    const r = await get(RUTA, { access: 'private', useCache: false, headers: { 'accept-encoding': 'identity' } });
    if (!r || r.statusCode !== 200) return null;
    return { doc: JSON.parse(await new Response(r.stream).text()), etag: r.blob.etag.replace(/^W\//, '') };
  },
  // Devuelve la nueva versión, o null si alguien más escribió antes.
  async escribe(doc, etag) {
    try {
      const b = await put(RUTA, JSON.stringify(doc), {
        access: 'private', contentType: 'application/octet-stream', addRandomSuffix: false, cacheControlMaxAge: 60,
        ...(etag ? { ifMatch: etag, allowOverwrite: true } : { allowOverwrite: false })
      });
      return b.etag;
    } catch (e) {
      if (e instanceof BlobPreconditionFailedError || (!etag && /already exists/i.test(e.message))) return null;
      throw e;
    }
  }
};
