// Starts the site. Everything Remi set in the lab is in settings.js.
{
  const S = window.SETTINGS, stage = document.getElementById('stage'), none = () => { };
  Object.assign(S, { paths: true, titles: window.TITLES });
  const site = window.Site(document.getElementById('site'), S, { mark: none, save: none, page: none });
  let on = false; const fit = () => { const w = stage.clientWidth, h = stage.clientHeight; if (w && h) site.resize(w, h) };
  new ResizeObserver(() => { fit(); if (!on && stage.clientWidth) { on = true; document.fonts.ready.then(() => { fit(); site.start() }) } }).observe(stage);
}
