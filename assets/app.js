(() => {
  "use strict";

  const toc = document.getElementById("doc-toc");
  if (!toc) return;
  // Follow individual workflow steps as well as top-level headings.
  const entries = [...toc.querySelectorAll("a[href^='#']")].map(link => ({
    link, target: document.getElementById(link.hash.slice(1)),
  })).filter(entry => entry.target);
  let active;
  let queued = false;
  function update() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      const atEnd = scrollY > 0 && innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
      const current = atEnd ? entries.at(-1) : entries.findLast(({ target }) =>
        target.getBoundingClientRect().top <= innerHeight / 4);
      if (current === active) return;
      active?.link.removeAttribute("aria-current");
      active = current;
      if (!current) return;
      const { link } = current;
      link.setAttribute("aria-current", "location");
      if (toc.hidden || toc.contains(document.activeElement)) return;
      const top = link.getBoundingClientRect().top - toc.getBoundingClientRect().top;
      if (top < 0 || top + link.offsetHeight > toc.clientHeight) {
        toc.scrollTop += top - toc.clientHeight / 3;
      }
    });
  }
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  window.addEventListener("hashchange", update);
  document.fonts.ready.then(update);
  update();
})();
