/* ==========================================================================
   Shared behaviour: theme, progress bar, reveals, and the small figures.
   Everything is progressive: without this file the pages read as plain HTML.
   ========================================================================== */
(function () {
  "use strict";
  var root = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function css(name) { return getComputedStyle(root).getPropertyValue(name).trim(); }

  /* ---------- theme ---------- */
  var saved = null;
  try { saved = localStorage.getItem("theme"); } catch (e) {}
  if (saved) root.setAttribute("data-theme", saved);
  function current() {
    return root.getAttribute("data-theme") ||
      (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  }
  var toggle = document.getElementById("theme");
  if (toggle) {
    toggle.addEventListener("click", function () {
      var next = current() === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("theme", next); } catch (e) {}
      figures.forEach(function (f) { f.redraw(); });
    });
  }

  /* ---------- progress + sticky bar ---------- */
  var bar = document.getElementById("progress");
  var topbar = document.getElementById("topbar");
  if (bar && topbar) {
    var onScroll = function () {
      var h = document.documentElement;
      var max = h.scrollHeight - h.clientHeight;
      bar.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + "%";
      topbar.classList.toggle("stuck", h.scrollTop > 8);
    };
    addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ---------- reveal ---------- */
  var items = Array.prototype.slice.call(document.querySelectorAll(".reveal"));
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add("in"); });
  }
  function revealInView() {
    var h = innerHeight || 800;
    items.forEach(function (el) {
      if (el.classList.contains("in")) return;
      var r = el.getBoundingClientRect();
      if (r.top < h - 40 && r.bottom > 0) el.classList.add("in");
    });
  }
  addEventListener("scroll", revealInView, { passive: true });
  addEventListener("resize", revealInView);
  setTimeout(revealInView, 400);
  revealInView();

  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- figures ---------- */
  /* Draw in CSS pixels: the backing store is sized to the box times the
     device pixel ratio, so 10px text stays 10px whatever the column width. */
  var figures = [];

  function mount(canvas, draw, animate) {
    var ctx = canvas.getContext("2d");
    var ratio = (canvas.height && canvas.width) ? canvas.height / canvas.width : 0.5;
    var f = { canvas: canvas, draw: draw, ctx: ctx, W: 0, H: 0 };
    function size() {
      var w = Math.max(200, Math.round(canvas.getBoundingClientRect().width));
      var h = Math.max(60, Math.round(w * ratio));
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.height = h + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      f.W = w;
      f.H = h;
    }
    f.redraw = function () { draw(ctx, f.W, f.H, animate ? 1 : -1); };
    f.resize = function () { size(); f.redraw(); };
    figures.push(f);
    size();
    f.redraw();
    return f;
  }

  var resizeTimer = null;
  addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      figures.forEach(function (f) { f.resize(); });
    }, 120);
  }, { passive: true });

  function grid(ctx, W, H, pad, values, logMax) {
    var muted = css("--muted"), rule = css("--rule");
    ctx.font = "10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
    ctx.textBaseline = "middle";
    values.forEach(function (v) {
      var y = H - pad.b - (Math.log(v) / logMax) * (H - pad.t - pad.b);
      ctx.strokeStyle = rule;
      ctx.globalAlpha = v === 1 ? 0.9 : 0.5;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(pad.l - 6, y + .5); ctx.lineTo(W - pad.r, y + .5); ctx.stroke();
      ctx.fillStyle = muted;
      ctx.globalAlpha = 0.9;
      ctx.textAlign = "right";
      ctx.fillText(v >= 1000 ? (v / 1000) + "k" : String(v), pad.l - 10, y);
    });
    ctx.globalAlpha = 1;
  }

  function orbitOf(seed) {
    var s = [seed], n = seed;
    while (n !== 1) { n = n % 2 ? 3 * n + 1 : n / 2; s.push(n); }
    return s;
  }

  /* ---- orbit figure ---- */
  function orbitFigure(seed) {
    var PAD = { l: 38, r: 14, t: 16, b: 28 };
    var LOG_MAX = Math.log(10001);
    var seq = orbitOf(seed), seq2 = orbitOf(97);

    function map(list, W, H) {
      return list.map(function (v, i) {
        return {
          x: PAD.l + (i / (list.length - 1)) * (W - PAD.l - PAD.r),
          y: H - PAD.b - (Math.log(v) / LOG_MAX) * (H - PAD.t - PAD.b)
        };
      });
    }
    function trace(ctx, p) {
      ctx.beginPath();
      ctx.moveTo(p[0].x, p[0].y);
      for (var i = 0; i < p.length - 1; i++) {
        var p0 = p[Math.max(0, i - 1)], p1 = p[i], p2 = p[i + 1], p3 = p[Math.min(p.length - 1, i + 2)];
        for (var s = 0.25; s <= 1.0001; s += 0.25) {
          var s2 = s * s, s3 = s2 * s;
          ctx.lineTo(
            0.5 * (2 * p1.x + (-p0.x + p2.x) * s + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * s2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * s3),
            0.5 * (2 * p1.y + (-p0.y + p2.y) * s + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * s2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * s3)
          );
        }
      }
    }
    function pointAt(p, t) {
      var i = Math.min(p.length - 2, Math.max(0, Math.floor(t))), f = t - i;
      return { x: p[i].x + (p[i + 1].x - p[i].x) * f, y: p[i].y + (p[i + 1].y - p[i].y) * f };
    }

    return function (ctx, W, H, head) {
      var accent = css("--accent"), muted = css("--muted"), paper = css("--paper");
      var pts = map(seq, W, H), pts2 = map(seq2, W, H);
      ctx.clearRect(0, 0, W, H);
      grid(ctx, W, H, PAD, [1, 10, 100, 1000, 10000], LOG_MAX);

      ctx.globalAlpha = 0.2;
      ctx.strokeStyle = muted; ctx.lineWidth = 1.2; ctx.lineJoin = "round";
      trace(ctx, pts2); ctx.stroke();
      ctx.globalAlpha = 1;

      ctx.lineJoin = "round"; ctx.lineCap = "round";
      trace(ctx, pts);
      var g = ctx.createLinearGradient(PAD.l, 0, W - PAD.r, 0);
      g.addColorStop(0, accent + "33");
      g.addColorStop(0.45, accent + "aa");
      g.addColorStop(1, accent);
      ctx.strokeStyle = g; ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = accent;
      for (var i = 0; i < pts.length; i++) {
        ctx.globalAlpha = i / pts.length * 0.5 + 0.12;
        ctx.beginPath(); ctx.arc(pts[i].x, pts[i].y, 1.2, 0, 7); ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (head >= 0) {
        var h = pointAt(pts, head);
        ctx.beginPath(); ctx.arc(h.x, h.y, 12, 0, 7); ctx.fillStyle = accent + "1c"; ctx.fill();
        ctx.beginPath(); ctx.arc(h.x, h.y, 4, 0, 7); ctx.fillStyle = accent; ctx.fill();
        ctx.beginPath(); ctx.arc(h.x, h.y, 1.6, 0, 7); ctx.fillStyle = paper; ctx.fill();
      }

      ctx.fillStyle = muted;
      ctx.globalAlpha = 0.9;
      ctx.font = "10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";  ctx.fillText(String(seed), pts[0].x - 4, H - PAD.b + 15);
      ctx.textAlign = "right"; ctx.fillText("1", pts[pts.length - 1].x + 4, H - PAD.b + 15);
      ctx.globalAlpha = 1;
    };
  }

  /* ---- v2 staircase ---- */
  function v2Figure(opts) {
    var labels = !opts || opts.labels !== false;
    return function (ctx, W, H) {
      var accent = css("--accent"), muted = css("--muted"), rule = css("--rule");
      var pad = { l: labels ? 30 : 8, r: labels ? 12 : 8, t: 12, b: labels ? 26 : 10 };
      var N = 64, base = H - pad.b, usable = H - pad.t - pad.b;
      ctx.clearRect(0, 0, W, H);
      ctx.font = "10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
      ctx.textBaseline = "middle";
      if (labels) {
        for (var g = 0; g <= 6; g += 2) {
          var y = base - (g / 6) * usable;
          ctx.strokeStyle = rule; ctx.globalAlpha = .5; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(pad.l, y + .5); ctx.lineTo(W - pad.r, y + .5); ctx.stroke();
          ctx.fillStyle = muted; ctx.globalAlpha = .9; ctx.textAlign = "right";
          ctx.fillText(String(g), pad.l - 8, y);
        }
      }
      ctx.globalAlpha = 1;
      var bw = (W - pad.l - pad.r) / N;
      for (var i = 1; i <= N; i++) {
        var v = 0, m = i;
        while (m % 2 === 0) { v++; m /= 2; }
        var hgt = v === 0 ? 0 : (v / 6) * usable;
        ctx.fillStyle = accent;
        ctx.globalAlpha = 0.2 + Math.min(v, 6) * 0.11;
        if (hgt > 0) ctx.fillRect(pad.l + (i - 1) * bw + .8, base - hgt, bw - 1.6, hgt);
        else ctx.fillRect(pad.l + (i - 1) * bw + .8, base - 3, bw - 1.6, 3);
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = rule; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(pad.l, base + .5); ctx.lineTo(W - pad.r, base + .5); ctx.stroke();
      if (labels) {
        ctx.fillStyle = muted;
        ctx.textAlign = "left";  ctx.fillText("n = 1", pad.l, H - 13);
        ctx.textAlign = "right"; ctx.fillText("64", W - pad.r, H - 13);
      }
    };
  }

  /* ---- repair trajectory ---- */
  function repairFigure(seq) {
    return function (ctx, W, H) {
      var accent = css("--accent"), muted = css("--muted"), rule = css("--rule");
      var pad = { l: 38, r: 16, t: 24, b: 30 };
      var maxY = Math.ceil(Math.max.apply(null, seq) / 20) * 20;
      var base = H - pad.b, usable = H - pad.t - pad.b;
      var x = function (i) { return pad.l + (i / (seq.length - 1)) * (W - pad.l - pad.r); };
      var y = function (v) { return base - (v / maxY) * usable; };
      var best = 0;
      seq.forEach(function (v, i) { if (v < seq[best]) best = i; });

      ctx.clearRect(0, 0, W, H);
      ctx.font = "10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
      ctx.textBaseline = "middle";
      for (var g = 0; g <= 4; g++) {
        var v = (maxY / 4) * g;
        ctx.strokeStyle = rule; ctx.globalAlpha = g === 0 ? .9 : .5; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(pad.l - 6, y(v) + .5); ctx.lineTo(W - pad.r, y(v) + .5); ctx.stroke();
        ctx.fillStyle = muted; ctx.globalAlpha = .9; ctx.textAlign = "right";
        ctx.fillText(String(Math.round(v)), pad.l - 10, y(v));
      }
      ctx.globalAlpha = 1;

      /* best certificate */
      if (best > 0 && best < seq.length - 1) {
        ctx.save();
        ctx.setLineDash([3, 4]);
        ctx.strokeStyle = accent; ctx.globalAlpha = .45; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x(best) + .5, y(seq[best]) - 8); ctx.lineTo(x(best) + .5, base); ctx.stroke();
        ctx.restore();
      }

      /* area */
      ctx.beginPath();
      ctx.moveTo(x(0), base);
      seq.forEach(function (v, i) { ctx.lineTo(x(i), y(v)); });
      ctx.lineTo(x(seq.length - 1), base);
      ctx.closePath();
      var fill = ctx.createLinearGradient(0, pad.t, 0, base);
      fill.addColorStop(0, accent + "33");
      fill.addColorStop(1, accent + "00");
      ctx.fillStyle = fill;
      ctx.fill();

      /* line */
      ctx.beginPath();
      seq.forEach(function (v, i) { i ? ctx.lineTo(x(i), y(v)) : ctx.moveTo(x(i), y(v)); });
      ctx.strokeStyle = accent; ctx.lineWidth = 2; ctx.lineJoin = "round"; ctx.lineCap = "round";
      ctx.stroke();

      /* points */
      ctx.fillStyle = accent;
      seq.forEach(function (v, i) {
        var r = i === best || i === seq.length - 1 ? 4 : 1.6;
        ctx.globalAlpha = i === best || i === seq.length - 1 ? 1 : .55;
        ctx.beginPath(); ctx.arc(x(i), y(v), r, 0, 7); ctx.fill();
      });
      ctx.globalAlpha = 1;

      /* labels */
      ctx.fillStyle = muted;
      ctx.textAlign = "left";
      ctx.fillText("base " + seq[0], pad.l + 4, Math.max(pad.t - 6, y(seq[0]) - 12));
      ctx.textAlign = "right";
      if (best > 0) {
        ctx.fillStyle = accent;
        ctx.fillText("best " + seq[best], x(best) + 16, Math.max(pad.t - 6, y(seq[best]) - 12));
        ctx.fillStyle = muted;
      }
      ctx.fillText("end " + seq[seq.length - 1], W - pad.r, Math.max(pad.t - 6, y(seq[seq.length - 1]) - 12));
      ctx.textAlign = "left";
      ctx.fillText("certificate 1", pad.l, H - 11);
      ctx.textAlign = "right";
      ctx.fillText(String(seq.length), W - pad.r, H - 11);
    };
  }

  /* ---- mount ---- */
  document.querySelectorAll("canvas[data-fig]").forEach(function (canvas) {
    var kind = canvas.getAttribute("data-fig");
    if (kind === "orbit") {
      var seed = parseInt(canvas.getAttribute("data-seed") || "27", 10);
      var draw = orbitFigure(seed);
      var f = mount(canvas, draw, true);
      var head = -1, prev = 0, raf = null, started = false;
      var total = orbitOf(seed).length;
      function tick(ts) {
        if (!prev) prev = ts;
        var dt = Math.min(0.06, (ts - prev) / 1000);
        prev = ts;
        head += dt * (total / 6.5);
        if (head > total - 1) head = 0;
        draw(f.ctx, f.W, f.H, head);
        raf = requestAnimationFrame(tick);
      }
      function start() {
        if (started || reduce) return;
        started = true; prev = 0; head = 0;
        raf = requestAnimationFrame(tick);
      }
      if ("IntersectionObserver" in window) {
        var oio = new IntersectionObserver(function (es) {
          es.forEach(function (e) { if (e.isIntersecting) { oio.disconnect(); start(); } });
        }, { threshold: 0.3 });
        oio.observe(canvas);
      } else { start(); }
      document.addEventListener("visibilitychange", function () {
        if (document.hidden && raf) { cancelAnimationFrame(raf); raf = null; started = false; }
        else if (!document.hidden && !raf) start();
      });
      f.redraw = function () { draw(f.ctx, f.W, f.H, reduce ? -1 : head); };
    } else if (kind === "v2") {
      mount(canvas, v2Figure({ labels: canvas.getAttribute("data-labels") !== "off" }), false);
    } else if (kind === "repair") {
      var seq = (canvas.getAttribute("data-seq") || "").split(",").map(Number).filter(function (v) { return !isNaN(v); });
      mount(canvas, repairFigure(seq), false);
    }
  });
})();
