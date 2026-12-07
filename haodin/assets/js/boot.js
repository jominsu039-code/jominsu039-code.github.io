/* HAODIN — boot gate (CSP-safe: no inline script)
   1) flags the document so the cinematic intro can lock scroll before first paint
   2) breaks out of a cross-origin frame as far as a static host allows
      (GitHub Pages cannot send an X-Frame-Options / frame-ancestors header) */
(function () {
  var d = document.documentElement, reduce = false, seen = false;
  d.classList.add('js');
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  try { seen = sessionStorage.getItem('haodin-intro') === '1'; } catch (e) {}

  if (!reduce && !seen) {
    d.classList.add('is-preloading');
    setTimeout(function () {
      if (d.classList.contains('is-preloading') && !d.classList.contains('is-ready')) {
        d.classList.remove('is-preloading');
        d.classList.add('is-ready');
      }
    }, 8000);
  } else {
    d.classList.add('is-ready');
  }

  /* framing guard — cross-origin frames are busted, same-origin previews are left alone */
  try {
    if (window.top !== window.self) {
      var sameOrigin = true;
      try { void window.top.location.href; } catch (e) { sameOrigin = false; }
      if (!sameOrigin) window.top.location.replace(window.self.location.href);
    }
  } catch (e) { /* navigation refused: leave the page as is */ }
})();
