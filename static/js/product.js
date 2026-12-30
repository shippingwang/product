(function () {
  "use strict";

  document.querySelectorAll(".nav-book").forEach(function (el) {
    var trigger = el.querySelector(".nav-book__trigger");
    if (!trigger) return;
    trigger.addEventListener("click", function (e) {
      if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
      e.preventDefault();
      var open = el.classList.toggle("is-open");
      trigger.setAttribute("aria-expanded", open ? "true" : "false");
    });
  });
  document.addEventListener("click", function (e) {
    document.querySelectorAll(".nav-book.is-open").forEach(function (el) {
      if (!el.contains(e.target)) el.classList.remove("is-open");
    });
  });
})();
