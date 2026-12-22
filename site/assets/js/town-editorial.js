/* Studio CAVA: a town page with an editorial layer (scripts/town-editorial.mjs). Its site data opens under
   <details>; a link to one of its entries (#permits, #rain, #sun, #wind, #build, #site) or to anything inside
   one opens that detail and brings it into view, on arrival and on every later change of the address.
   Without this the page still works: every detail opens by hand, and its text is in the page. */
(() => {
  'use strict';

  const reveal = () => {
    let id;
    try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
    if (!id) return;
    const el = document.getElementById(id);
    if (!el) return;
    const shut = [];
    for (let box = el.closest('details'); box; box = box.parentElement && box.parentElement.closest('details')) if (!box.open) shut.push(box);
    if (el.matches('.tc__item')) el.querySelectorAll(':scope > details').forEach((box) => { if (!box.open) shut.push(box); });
    if (!shut.length) return;
    shut.forEach((box) => { box.open = true; });
    // let the opened detail lay out, then put the target at the top (its scroll-margin clears the bar)
    requestAnimationFrame(() => el.scrollIntoView({ block: 'start' }));
  };

  window.addEventListener('hashchange', reveal);
  // a link to the address already shown does not change it: open its detail all the same
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href*="#"]');
    if (a && a.pathname === location.pathname && a.hash && a.hash === location.hash) setTimeout(reveal, 0);
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', reveal, { once: true });
  else reveal();
})();
