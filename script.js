// Minimal enhancements: footer year + reveal-on-scroll. Site works fully without JS.
(function () {
  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  var targets = document.querySelectorAll(".card, .diagram-wrap, .lede");
  if (!("IntersectionObserver" in window) || !targets.length) return;

  targets.forEach(function (el) { el.classList.add("reveal"); });
  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  targets.forEach(function (el) { observer.observe(el); });
})();
