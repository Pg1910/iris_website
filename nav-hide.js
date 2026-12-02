/* Navigation bar: slides up out of view while scrolling down, slides back in
   when scrolling up (or near the top of the page). Never hides while the
   mobile menu is open or while something in the header has keyboard focus. */
(function () {
  "use strict";
  var header = document.querySelector(".site-header");
  if (!header) return;

  var lastY = window.scrollY;
  var ticking = false;
  var THRESHOLD = 6; // ignore tiny jitters

  function update() {
    ticking = false;
    var y = window.scrollY;
    var delta = y - lastY;
    if (Math.abs(delta) < THRESHOLD) return;

    var keepOpen =
      document.body.classList.contains("menu-open") ||
      header.contains(document.activeElement) ||
      y <= header.offsetHeight;

    if (delta > 0 && !keepOpen) {
      header.classList.add("nav-hidden");
    } else {
      header.classList.remove("nav-hidden");
    }
    lastY = y;
  }

  window.addEventListener(
    "scroll",
    function () {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true }
  );
  // Show it again as soon as anything in it receives keyboard focus.
  header.addEventListener("focusin", function () {
    header.classList.remove("nav-hidden");
  });
})();
