// Fetches and decodes photos away from the page's main thread, so loading never costs a frame.
// The same file is the worker and, where workers are blocked, a plain script.
function PhotoLoader(post) {
  const packs = {};
  const pack = n => packs[n] ||= fetch(n + '.json').then(r => { if (!r.ok) throw r.status; return r.json() }).then(a => a.map(s => {
    const b = atob(s.slice(s.indexOf(',') + 1)), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Blob([u], { type: 'image/webp' })
  })).catch(e => { delete packs[n]; throw e });
  const go = async m => {
    if (m.warm) return void pack(m.warm).catch(() => { });
    try { const a = await pack(m.pack), one = async i => { const im = await createImageBitmap(a[i]); post({ kind: m.kind, id: m.first + i, im }, [im]) }; if (m.only >= 0) await one(m.only); else await Promise.all(a.map((_, i) => one(i))) }
    catch (e) { post({ kind: m.kind, fail: m }) }
  };
  return go;
}
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) { const go = PhotoLoader((m, t) => self.postMessage(m, t)); self.onmessage = e => go(e.data) }
