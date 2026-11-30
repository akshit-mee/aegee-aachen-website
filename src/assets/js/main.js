// AEGEE-Aachen – small progressive enhancements (the site works without JS).
(function () {
  // 1) Mobile menu toggle
  var toggler = document.querySelector(".navbar-toggler");
  var menu = document.getElementById("navMenu");
  if (toggler && menu) {
    toggler.addEventListener("click", function () {
      var open = menu.classList.toggle("open");
      toggler.setAttribute("aria-expanded", open ? "true" : "false");
    });
    menu.addEventListener("click", function (e) {
      if (e.target.closest("a")) {
        menu.classList.remove("open");
        toggler.setAttribute("aria-expanded", "false");
      }
    });
  }

  // 2) Navbar gets solid + smaller after scrolling
  var nav = document.getElementById("mainNav");
  function onScroll() {
    if (nav) nav.classList.toggle("navbar-shrink", window.scrollY > 100);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // 3) Turn spam-protected e-mail addresses back into mailto links
  document.querySelectorAll("a.js-mail[data-m]").forEach(function (a) {
    try {
      var addr = atob(a.getAttribute("data-m"));
      a.href = "mailto:" + addr;
      a.textContent = addr;
    } catch (e) { /* keep readable fallback "name [at] domain" */ }
  });
})();
