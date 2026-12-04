/* Riki Ulir Niam — motion orchestration. One cursor, one observer, section-specific states. */
(function () {
  "use strict";
  var root = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var qs = function (s, scope) { return (scope || document).querySelector(s); };
  var qsa = function (s, scope) { return Array.prototype.slice.call((scope || document).querySelectorAll(s)); };

  function splitText(el, className, separator) {
    if (!el || el.dataset.motionSplit) return;
    var text = el.textContent.trim();
    el.dataset.motionSplit = className;
    el.setAttribute("aria-label", text);
    el.textContent = "";
    text.split(separator).forEach(function (part, index, parts) {
      var span = document.createElement("span");
      span.className = className;
      span.textContent = part;
      span.setAttribute("aria-hidden", "true");
      span.style.setProperty(separator === "" ? "--letter-index" : "--word-index", index);
      el.appendChild(span);
      if (index < parts.length - 1) el.appendChild(document.createTextNode(separator === " " ? " " : ""));
    });
  }

  function splitHeading(el, letterClass) {
    if (!el || el.dataset.motionSplit) return;
    var text = el.textContent.trim();
    el.dataset.motionSplit = letterClass;
    el.setAttribute("aria-label", text);
    el.textContent = "";
    text.split(/(\s+)/).forEach(function (part, wordIndex) {
      if (/^\s+$/.test(part)) {
        el.appendChild(document.createTextNode(part));
        return;
      }
      var word = document.createElement("span");
      word.className = "motion-heading-word";
      part.split("").forEach(function (letter, letterIndex) {
        var span = document.createElement("span");
        span.className = letterClass;
        span.textContent = letter;
        span.setAttribute("aria-hidden", "true");
        span.style.setProperty("--letter-index", wordIndex * 8 + letterIndex);
        word.appendChild(span);
      });
      el.appendChild(word);
    });
  }

  splitText(qs(".hero h1"), "motion-title-word", " ");
  splitText(qs(".footer-name"), "motion-footer-letter", "");
  splitHeading(qs(".github-section h2"), "motion-code-letter");
  qsa(".section-head h2").forEach(function (heading) {
    if (!heading.closest(".github-section")) splitHeading(heading, "motion-heading-letter");
  });

  var progress = document.createElement("div");
  progress.className = "motion-progress";
  document.body.appendChild(progress);
  var targets = qsa(".hero-kicker,.hero-role,.hero-actions,.hero-facts,.hero-index,.work-section,.work-section .section-head,.project-list,.project,.about-section,.about-section .section-head,.about-copy > *,.skill-group,.experience-section .section-head,.experience-section,.tl-item,.award,.github-section,.github-section .section-head,.repo,.repo-more,.contact-section,.contact-list li,.footer-mast,.footer-meta");
  targets.forEach(function (el, index) { el.classList.add("motion-reveal"); el.style.setProperty("--motion-delay", (index % 8) * 55 + "ms"); });
  qsa(".project").forEach(function (el) { el.dataset.cursor = "view"; });
  qsa(".tl-item,.award").forEach(function (el) { el.dataset.cursor = "ring"; });
  qsa(".repo,.repo-more").forEach(function (el) { el.dataset.cursor = "block"; });
  qsa(".contact-actions .btn").forEach(function (el) { el.dataset.cursor = "say-hi"; });
  if (qs(".about-section")) qs(".about-section").dataset.cursor = "trail";
  if (!reduce) root.classList.add("has-motion");

  function show(el) {
    el.classList.add("is-in");
    if (el.matches(".section-head")) {
      var heading = qs("h2", el);
      if (heading) heading.classList.add("is-in");
    }
    if (el.matches(".project,.repo,.skill-group,.tl-item,.award,.contact-list li")) {
      var siblings = qsa(".project,.repo,.skill-group,.tl-item,.award,.contact-list li", el.parentElement);
      el.style.setProperty("--motion-delay", Math.max(0, siblings.indexOf(el)) * 70 + "ms");
    }
  }
  if (reduce || !("IntersectionObserver" in window)) targets.forEach(show);
  else {
    var observer = new IntersectionObserver(function (entries) { entries.forEach(function (entry) { if (entry.isIntersecting) { show(entry.target); observer.unobserve(entry.target); } }); }, { threshold: .14, rootMargin: "0px 0px -8% 0px" });
    targets.forEach(function (el) { observer.observe(el); });
  }

  /* Hero timing and mouse parallax stay transform-only. */
  [".hero h1", ".hero-avatar", ".hero-route"].forEach(function (selector) { var el = qs(selector); if (el) el.classList.add("is-in"); });
  var avatar = qs(".hero-avatar");
  if (finePointer && !reduce && avatar) document.addEventListener("pointermove", function (event) {
    if (!event.target.closest(".hero")) return;
    var x = Math.max(-12, Math.min(12, (event.clientX / window.innerWidth - .5) * -24));
    var y = Math.max(-12, Math.min(12, (event.clientY / window.innerHeight - .5) * -24));
    avatar.style.transform = "translate(" + x + "px," + y + "px) scale(1)";
  }, { passive: true });

  /* About word scrub and short metric count-up. */
  qsa(".about-copy > p:not(.profile-facts):not(.side-note)").forEach(function (paragraph) {
    var parts = paragraph.textContent.trim().split(/(\s+)/);
    paragraph.textContent = "";
    parts.forEach(function (part) { if (/^\s+$/.test(part)) paragraph.appendChild(document.createTextNode(part)); else { var word = document.createElement("span"); word.className = "motion-word"; word.textContent = part; word.style.opacity = reduce ? "1" : ".15"; paragraph.appendChild(word); } });
  });
  var countDone = false;
  function countMetrics() {
    if (countDone) return;
    countDone = true;
    qsa(".profile-facts").forEach(function (el) { el.innerHTML = el.innerHTML.replace("Six", '<span data-count="6">0</span>').replace("60+", '<span data-count="60">0</span>+'); });
    qsa("[data-count]").forEach(function (el) { var goal = Number(el.dataset.count), start = performance.now(); function tick(now) { var p = Math.min(1, (now - start) / 700); el.textContent = String(Math.round(goal * (1 - Math.pow(1 - p, 3)))); if (p < 1) requestAnimationFrame(tick); } requestAnimationFrame(tick); });
  }
  var about = qs(".about-section");
  if (about && "IntersectionObserver" in window) { var countObserver = new IntersectionObserver(function (entries) { if (entries[0].isIntersecting) { countMetrics(); countObserver.disconnect(); } }, { threshold: .3 }); countObserver.observe(about); } else countMetrics();

  var scrolling = false;
  function onScroll() {
    scrolling = false;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.transform = "scaleX(" + (max > 0 ? window.scrollY / max : 0) + ")";
    if (!reduce) qsa(".motion-word").forEach(function (word) { var rect = word.getBoundingClientRect(); var p = Math.max(0, Math.min(1, (window.innerHeight * .8 - rect.top) / (window.innerHeight * .35))); word.style.opacity = String(.15 + p * .85); });
    qsa(".tl-item").forEach(function (item) { if (item.getBoundingClientRect().top < window.innerHeight * .56) item.classList.add("is-past"); });
  }
  window.addEventListener("scroll", function () { if (!scrolling) { scrolling = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* Project focus, filtering, and a bounded FLIP-like cue. */
  var projectList = qs(".project-list");
  if (projectList) {
    projectList.addEventListener("pointerover", function (event) { var row = event.target.closest(".project"); if (row) { projectList.classList.add("has-hover"); row.classList.add("is-hovered"); } });
    projectList.addEventListener("pointerout", function (event) { var row = event.target.closest(".project"); if (row && !row.contains(event.relatedTarget)) { projectList.classList.remove("has-hover"); row.classList.remove("is-hovered"); } });
  }
  qsa(".filter").forEach(function (button) { button.addEventListener("click", function () { var value = button.dataset.filter; qsa(".filter").forEach(function (other) { var active = other === button; other.classList.toggle("is-active", active); other.setAttribute("aria-pressed", String(active)); }); qsa(".project").forEach(function (card) { var match = value === "all" || (card.dataset.tags || "").split(/\s+/).indexOf(value) !== -1; card.classList.toggle("is-filter-hidden", !match); if (match) { card.classList.remove("is-in"); requestAnimationFrame(function () { card.classList.add("is-in"); }); } }); }); });

  /* One cursor state machine: data-motion-cursor maps to dot/view/ring/block/say-hi/trail. */
  if (finePointer && !reduce) {
    root.classList.add("has-custom-cursor");
    var cursor = document.createElement("div"); cursor.className = "motion-cursor"; cursor.setAttribute("aria-hidden", "true"); document.body.appendChild(cursor);
    var trails = [];
    for (var i = 0; i < 4; i += 1) { var trail = document.createElement("span"); trail.className = "motion-cursor-trail"; document.body.appendChild(trail); trails.push(trail); }
    var pointer = { x: -100, y: -100 }, position = { x: -100, y: -100 };
    document.addEventListener("pointermove", function (event) { pointer.x = event.clientX; pointer.y = event.clientY; cursor.classList.add("is-active"); var target = event.target.closest("[data-cursor]"); cursor.dataset.cursor = target ? target.dataset.cursor : "dot"; if (target && target.dataset.cursor === "tech" && target.dataset.techLogo) cursor.style.setProperty("--cursor-tech-logo", "url(" + target.dataset.techLogo + ")"); else cursor.style.removeProperty("--cursor-tech-logo"); }, { passive: true });
    function cursorLoop() { position.x += (pointer.x - position.x) * .18; position.y += (pointer.y - position.y) * .18; cursor.style.left = position.x + "px"; cursor.style.top = position.y + "px"; trails.forEach(function (el, index) { el.style.left = position.x + "px"; el.style.top = position.y + "px"; el.style.opacity = cursor.dataset.cursor === "trail" ? String(.28 - index * .055) : "0"; }); requestAnimationFrame(cursorLoop); }
    cursorLoop();
  }

  /* Magnetic controls stay inside a six-pixel performance-safe envelope. */
  if (finePointer && !reduce) qsa(".contact-actions .btn,.repo,.repo-more").forEach(function (el) { el.addEventListener("pointermove", function (event) { var rect = el.getBoundingClientRect(); el.style.setProperty("--mag-x", Math.max(-6, Math.min(6, (event.clientX - rect.left - rect.width / 2) * .08)) + "px"); el.style.setProperty("--mag-y", Math.max(-6, Math.min(6, (event.clientY - rect.top - rect.height / 2) * .08)) + "px"); }); el.addEventListener("pointerleave", function () { el.style.removeProperty("--mag-x"); el.style.removeProperty("--mag-y"); }); });
  qsa("[data-copy]").forEach(function (button) { button.addEventListener("click", function () { button.classList.add("is-copied"); window.setTimeout(function () { button.classList.remove("is-copied"); }, 1800); }); });
})();
