// Fetches and decodes photos away from the page's main thread, so loading never costs a frame.
self.onmessage = async (e) => {
  const m = e.data;
  try {
    const r = await fetch(m.url);
    if (!r.ok) throw r.status;
    const im = await createImageBitmap(await r.blob());
    self.postMessage({ kind: m.kind, id: m.id, im }, [im]);
  } catch {
    self.postMessage({ kind: m.kind, fail: m });
  }
};
