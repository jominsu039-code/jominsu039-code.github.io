/* HAODIN — boot gate (CSP-safe: no inline script)
   v3: no black curtain. The page paints the living aurora and the hero type from the
   first frame; the WebGL core zooms in on top of that. This file only sets the flags
   the CSS needs before first paint, restores the visitor's chosen tone, and breaks
   out of a cross-origin frame as far as a static host allows (GitHub Pages cannot
   send an X-Frame-Options / frame-ancestors header). */
(function () {
  var d = document.documentElement;
  d.classList.add('js');

  try {
    var t = window.localStorage.getItem('haodin-tone');
    if (t === 'gold' || t === 'editorial' || t === 'cosmic') d.setAttribute('data-tone', t);
  } catch (e) { /* storage blocked: keep the default tone */ }

  try {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) d.setAttribute('data-motion', 'reduced');
  } catch (e) { /* no matchMedia: leave motion on */ }

  /* framing guard — cross-origin frames are busted, same-origin previews are left alone */
  try {
    if (window.top !== window.self) {
      var sameOrigin = true;
      try { void window.top.location.href; } catch (e) { sameOrigin = false; }
      if (!sameOrigin) window.top.location.replace(window.self.location.href);
    }
  } catch (e) { /* navigation refused: leave the page as is */ }
})();
