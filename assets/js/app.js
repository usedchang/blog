/* =========================================================
   app.js — 路由 / 外壳 / 搜索 / 粒子 / 全局交互
   ========================================================= */
(function () {
  "use strict";

  var S = window.Store;
  var cfg = S.cfg;
  var icon = S.icon;
  var esc = S.esc;

  var appEl, headerEl, footerEl, drawerEl, backTopEl, searchOverlay, searchInput, searchResults;
  var currentRoute = null;
  var heroCleanup = null;
  var searchItems = [];
  var searchActive = -1;
  var revealObserver = null;
  var scrollTicking = false;
  var lastFocusBeforeOverlay = null;

  var ROUTES = [
    { re: /^\/$/, view: "home", title: "首页" },
    { re: /^\/posts$/, view: "posts", title: "文章" },
    { re: /^\/post\/([^/]+)$/, view: "post", title: "文章", param: "slug" },
    { re: /^\/archives$/, view: "archives", title: "归档" },
    { re: /^\/categories$/, view: "categories", title: "分类" },
    { re: /^\/tags$/, view: "tags", title: "标签" },
    { re: /^\/cf$/, view: "cf", title: "CF 统计" },
    { re: /^\/plan$/, view: "plan", title: "学习计划" },
    { re: /^\/friends$/, view: "friends", title: "友链" },
    { re: /^\/about$/, view: "about", title: "关于" },
    { re: /^\/login$/, view: "login", title: "登录" },
  ];

  var FONT_STEPS = ["sm", "md", "lg", "xl"];
  var FONT_LABELS = { sm: "小", md: "标准", lg: "大", xl: "特大" };

  /* =======================================================
     工具
     ======================================================= */
  function safeDecode(s) {
    try {
      return decodeURIComponent(String(s || "").replace(/\+/g, " "));
    } catch (e) {
      return String(s || "");
    }
  }

  function parseHash() {
    var raw = location.hash.replace(/^#/, "") || "/";
    var qi = raw.indexOf("?");
    var path = qi >= 0 ? raw.slice(0, qi) : raw;
    var qs = qi >= 0 ? raw.slice(qi + 1) : "";
    if (!path) path = "/";
    if (path.charAt(0) !== "/") path = "/" + path;
    if (path.length > 1) path = path.replace(/\/+$/, "");
    var query = {};
    if (qs) {
      qs.split("&").forEach(function (pair) {
        if (!pair) return;
        var kv = pair.split("=");
        var k = safeDecode(kv[0]);
        var v = safeDecode(kv.slice(1).join("="));
        if (k) query[k] = v;
      });
    }
    return { path: path, query: query };
  }

  function resolve(parsed) {
    for (var i = 0; i < ROUTES.length; i++) {
      var r = ROUTES[i];
      var m = parsed.path.match(r.re);
      if (m) {
        var params = {};
        if (r.param) params[r.param] = safeDecode(m[1]);
        return { name: r.view, title: r.title, params: params, query: parsed.query };
      }
    }
    return { name: "notFound", title: "页面走丢了", params: {}, query: parsed.query };
  }

  function pulseProgress() {
    var el = document.getElementById("routeProgress");
    if (!el) return;
    el.classList.remove("is-loading");
    void el.offsetWidth;
    el.classList.add("is-loading");
  }

  function copyText(text) {
    var fallback = function () {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-1000px";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try {
        ok = document.execCommand("copy");
      } catch (e) {}
      ta.remove();
      return ok;
    };
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(
        function () {
          return true;
        },
        function () {
          return fallback();
        }
      );
    }
    return Promise.resolve(fallback());
  }

  function lockScroll(lock) {
    document.documentElement.style.overflow = lock ? "hidden" : "";
  }

  /* =======================================================
     头部 / 抽屉 / 页脚
     ======================================================= */
  function headerHTML() {
    var site = cfg.site;
    var nav = cfg.nav
      .map(function (n) {
        return '<a href="' + n.href + '" data-nav-key="' + n.key + '">' + esc(n.label) + "</a>";
      })
      .join("");
    return (
      '<header class="site-header" id="siteHeader">' +
      '<div class="container"><div class="header-inner">' +
      '<a class="brand" href="#/" aria-label="' +
      esc(site.title) +
      ' 首页">' +
      '<span class="brand-mark">' +
      S.logo +
      "</span>" +
      '<span class="brand-text"><b>' +
      esc(site.title) +
      "</b><i>" +
      esc(site.en) +
      "</i></span></a>" +
      '<nav class="main-nav" aria-label="主导航">' +
      '<span class="nav-indicator" id="navIndicator" aria-hidden="true"></span>' +
      nav +
      "</nav>" +
      '<div class="header-actions">' +
      '<button class="search-trigger" type="button" data-action="open-search" aria-label="搜索文章">' +
      icon("search") +
      "<span>搜索</span><kbd>Ctrl K</kbd></button>" +
      '<button class="icon-btn theme-toggle" type="button" data-action="toggle-theme" aria-label="切换深浅色" title="切换深浅色">' +
      icon("moon", "icon-moon") +
      icon("sun", "icon-sun") +
      "</button>" +
      '<a class="btn btn-soft btn-sm login-btn" href="#/login">' +
      icon("login") +
      "<span>登录</span></a>" +
      '<button class="icon-btn menu-btn" type="button" data-action="open-menu" aria-label="打开菜单">' +
      icon("menu") +
      "</button>" +
      "</div>" +
      "</div></div></header>"
    );
  }

  function drawerHTML() {
    var site = cfg.site;
    var links = cfg.nav
      .map(function (n) {
        return (
          '<a href="' +
          n.href +
          '" data-nav-key="' +
          n.key +
          '">' +
          icon(n.icon) +
          "<span>" +
          esc(n.label) +
          "</span></a>"
        );
      })
      .join("");
    return (
      '<div class="drawer-backdrop" id="drawerBackdrop" data-action="close-menu"></div>' +
      '<aside class="drawer" id="drawer" aria-label="移动端导航">' +
      '<div class="drawer-head">' +
      '<a class="brand" href="#/">' +
      '<span class="brand-mark">' +
      S.logo +
      "</span>" +
      '<span class="brand-text"><b>' +
      esc(site.title) +
      "</b><i>" +
      esc(site.en) +
      "</i></span></a>" +
      '<button class="icon-btn" type="button" data-action="close-menu" aria-label="关闭菜单">' +
      icon("close") +
      "</button>" +
      "</div>" +
      '<div class="drawer-profile"><img src="assets/img/avatar.webp" alt="" width="52" height="52"><div><b>' +
      esc(site.author) +
      "</b><span>" +
      esc(site.authorBio) +
      "</span></div></div>" +
      '<nav class="drawer-nav">' +
      links +
      "</nav>" +
      '<div class="drawer-foot">' +
      '<a class="btn btn-soft btn-block" href="#/login">' +
      icon("login") +
      "登录 / 注册</a>" +
      '<button class="btn btn-outline btn-block" type="button" data-action="toggle-theme">' +
      icon("moon") +
      "切换深浅色</button>" +
      "</div>" +
      "</aside>"
    );
  }

  function footerHTML() {
    var site = cfg.site;
    var socials = site.socials
      .map(function (s) {
        return (
          '<a href="' +
          esc(s.url) +
          '" target="_blank" rel="noopener" aria-label="' +
          esc(s.name) +
          '" title="' +
          esc(s.name) +
          '">' +
          icon(s.icon) +
          "</a>"
        );
      })
      .join("");
    var year = new Date().getFullYear();
    return (
      '<footer class="site-footer">' +
      '<div class="container footer-grid">' +
      '<div class="footer-brand">' +
      '<a class="brand" href="#/">' +
      '<span class="brand-mark">' +
      S.logo +
      "</span>" +
      '<span class="brand-text"><b>' +
      esc(site.title) +
      "</b><i>" +
      esc(site.en) +
      "</i></span></a>" +
      "<p>" +
      esc(site.description) +
      "</p>" +
      '<div class="footer-socials">' +
      socials +
      "</div>" +
      "</div>" +
      '<div class="footer-col"><h4>导航</h4><ul>' +
      '<li><a href="#/">首页</a></li>' +
      '<li><a href="#/posts?category=solution">题解</a></li>' +
      '<li><a href="#/posts?category=notes">笔记</a></li>' +
      '<li><a href="#/posts?category=travel">游记</a></li>' +
      '<li><a href="#/posts?category=essay">随记</a></li>' +
      "</ul></div>" +
      '<div class="footer-col"><h4>内容</h4><ul>' +
      '<li><a href="#/archives">归档</a></li>' +
      '<li><a href="#/categories">分类</a></li>' +
      '<li><a href="#/tags">标签</a></li>' +
      '<li><a href="#/cf">CF 统计</a></li>' +
      '<li><a href="#/plan">学习计划</a></li>' +
      "</ul></div>" +
      '<div class="footer-col"><h4>关于</h4><ul>' +
      '<li><a href="#/about">关于我</a></li>' +
      '<li><a href="#/friends">友链</a></li>' +
      '<li><a href="' +
      esc(site.oldBlog) +
      '" target="_blank" rel="noopener">旧版博客' +
      icon("external") +
      "</a></li>" +
      '<li><a href="#/login">登录 / 注册</a></li>' +
      "</ul></div>" +
      "</div>" +
      '<div class="container footer-bottom">' +
      "<span>© 2024–" +
      year +
      " " +
      esc(site.title) +
      " · " +
      esc(site.author) +
      "</span>" +
      '<span class="footer-dot">静态演示版 · 登录 / 评论 / 数据同步待接入 Supabase</span>' +
      '<a href="#/" data-action="scroll-top">回到顶部 ↑</a>' +
      "</div>" +
      "</footer>"
    );
  }

  /* =======================================================
     导航高亮
     ======================================================= */
  var navIndicatorLastKey = null;

  function positionNavIndicator(animate) {
    if (!headerEl) return;
    var navEl = headerEl.querySelector(".main-nav");
    if (!navEl) return;
    var ind = navEl.querySelector(".nav-indicator");
    if (!ind) return;
    var active = navEl.querySelector("a.is-active");
    if (!active) {
      ind.classList.remove("is-ready");
      return;
    }
    var w = active.offsetWidth;
    if (!w) return; // 窄屏导航隐藏时不计算
    var wasVisible = ind.classList.contains("is-ready");
    var noAnim = !animate || !wasVisible;
    if (noAnim) ind.classList.add("no-anim");
    ind.style.width = w + "px";
    ind.style.height = active.offsetHeight + "px";
    ind.style.transform = "translate3d(" + active.offsetLeft + "px," + active.offsetTop + "px,0)";
    if (noAnim) {
      void ind.offsetWidth;
      ind.classList.remove("no-anim");
    }
    ind.classList.add("is-ready");
  }

  function updateNav(parsed) {
    var activeKey = "";
    if (parsed.path === "/") activeKey = "home";
    else if (parsed.path === "/posts") {
      var c = parsed.query.category || "";
      if (c) activeKey = "cat:" + c;
    } else {
      var seg = parsed.path.split("/")[1] || "";
      if (["cf", "plan", "friends", "about"].indexOf(seg) !== -1) activeKey = seg;
    }
    document.querySelectorAll("[data-nav-key]").forEach(function (a) {
      a.classList.toggle("is-active", a.getAttribute("data-nav-key") === activeKey);
    });
    // 首次定位不播动画；切换页面时让高亮球滑过去
    var shouldAnimate = navIndicatorLastKey !== null && navIndicatorLastKey !== activeKey;
    positionNavIndicator(shouldAnimate);
    navIndicatorLastKey = activeKey;
  }

  /* =======================================================
     Reveal on scroll
     ======================================================= */
  function observeReveal(root) {
    var scope = root || document;
    var els = scope.querySelectorAll ? scope.querySelectorAll(".reveal") : [];
    if (!("IntersectionObserver" in window)) {
      els.forEach(function (el) {
        el.classList.add("is-visible");
      });
      return;
    }
    if (!revealObserver) {
      revealObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.06, rootMargin: "0px 0px -40px 0px" }
      );
    }
    els.forEach(function (el) {
      if (el.classList.contains("is-visible")) return;
      revealObserver.observe(el);
    });
  }

  /* =======================================================
     抽屉 / 搜索 / 灯箱
     ======================================================= */
  function openDrawer() {
    drawerEl.classList.add("is-open");
    document.getElementById("drawerBackdrop").classList.add("is-open");
    lockScroll(true);
  }

  function closeDrawer() {
    if (!drawerEl) return;
    drawerEl.classList.remove("is-open");
    var bd = document.getElementById("drawerBackdrop");
    if (bd) bd.classList.remove("is-open");
    if (!searchOverlay || !searchOverlay.classList.contains("is-open")) lockScroll(false);
  }

  function highlightMatch(text, q) {
    var safe = esc(text);
    var terms = String(q || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map(function (t) {
        return t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      });
    if (!terms.length) return safe;
    try {
      return safe.replace(new RegExp("(" + terms.join("|") + ")", "gi"), "<mark>$1</mark>");
    } catch (e) {
      return safe;
    }
  }

  function saveRecentSearch(q) {
    var list = S.storageGet("wakaba-recent-search", []);
    if (!Array.isArray(list)) list = [];
    list = list.filter(function (x) {
      return x !== q;
    });
    list.unshift(q);
    S.storageSet("wakaba-recent-search", list.slice(0, 6));
  }

  function renderSearch(q) {
    var query = String(q || "").trim();
    searchActive = -1;
    searchItems = [];
    if (!query) {
      var recent = S.storageGet("wakaba-recent-search", []);
      var hot = S.allTags().slice(0, 10);
      var html = "";
      if (Array.isArray(recent) && recent.length) {
        html +=
          '<div class="search-suggest"><div class="search-suggest-title">最近搜索</div><div class="search-suggest-tags">' +
          recent
            .map(function (r) {
              return '<button class="tag-pill" type="button" data-search-fill="' + esc(r) + '">' + esc(r) + "</button>";
            })
            .join("") +
          "</div></div>";
      }
      html +=
        '<div class="search-suggest"><div class="search-suggest-title">热门标签</div><div class="search-suggest-tags">' +
        hot
          .map(function (t) {
            return (
              '<button class="tag-pill" type="button" data-search-fill="' +
              esc(t.name) +
              '">#' +
              esc(t.name) +
              "<sup>" +
              t.count +
              "</sup></button>"
            );
          })
          .join("") +
        "</div></div>";
      searchResults.innerHTML = html;
      return;
    }
    var res = S.searchPosts(query).slice(0, 8);
    if (!res.length) {
      searchResults.innerHTML =
        '<div class="search-empty">' +
        icon("leaf") +
        "<div>没有找到与「" +
        esc(query) +
        "」相关的文章<br>换个关键词试试，比如「DP」「游记」「牛客」</div></div>";
      return;
    }
    var out = '<div class="search-group-label">文章 · ' + res.length + " 条结果</div>";
    res.forEach(function (p) {
      out +=
        '<div class="search-item" data-search-slug="' +
        p.slug +
        '">' +
        '<span class="search-item-cover" style="' +
        "--c1:" +
        p._cat.tone[0] +
        ";--c2:" +
        p._cat.tone[1] +
        ";--c-ink:" +
        p._cat.tone[2] +
        '">' +
        esc(p._cat.glyph) +
        "</span>" +
        '<span class="search-item-body"><b>' +
        highlightMatch(p.title, query) +
        "</b><span>" +
        esc(p._path) +
        " · " +
        S.formatDate(p.date, "mono") +
        " · " +
        p._minutes +
        " 分钟</span></span>" +
        icon("arrow-right", "icon-enter") +
        "</div>";
    });
    searchResults.innerHTML = out;
    searchItems = Array.prototype.slice.call(searchResults.querySelectorAll(".search-item"));
  }

  function setSearchActive(idx) {
    if (!searchItems.length) return;
    if (idx < 0) idx = searchItems.length - 1;
    if (idx >= searchItems.length) idx = 0;
    searchActive = idx;
    searchItems.forEach(function (el, i) {
      el.classList.toggle("is-active", i === idx);
    });
    if (searchItems[idx] && searchItems[idx].scrollIntoView) {
      searchItems[idx].scrollIntoView({ block: "nearest" });
    }
  }

  function openSearch() {
    if (!searchOverlay) return;
    lastFocusBeforeOverlay = document.activeElement;
    searchOverlay.classList.add("is-open");
    lockScroll(true);
    renderSearch("");
    setTimeout(function () {
      if (searchInput) searchInput.focus();
    }, 80);
  }

  function closeSearch() {
    if (!searchOverlay || !searchOverlay.classList.contains("is-open")) return;
    searchOverlay.classList.remove("is-open");
    if (searchInput) searchInput.value = "";
    if (!drawerEl || !drawerEl.classList.contains("is-open")) lockScroll(false);
    if (lastFocusBeforeOverlay && lastFocusBeforeOverlay.focus) {
      try {
        lastFocusBeforeOverlay.focus();
      } catch (e) {}
    }
  }

  function openSearchResult(slug) {
    var q = searchInput ? searchInput.value.trim() : "";
    if (q) saveRecentSearch(q);
    closeSearch();
    location.hash = "#/post/" + slug;
  }

  function openLightbox(img) {
    var lb = document.getElementById("lightbox");
    var lbImg = document.getElementById("lightboxImg");
    if (!lb || !lbImg) return;
    lbImg.src = img.currentSrc || img.src;
    lbImg.alt = img.alt || "";
    lb.classList.add("is-open");
    lockScroll(true);
  }

  function closeLightbox() {
    var lb = document.getElementById("lightbox");
    if (!lb || !lb.classList.contains("is-open")) return;
    lb.classList.remove("is-open");
    if ((!searchOverlay || !searchOverlay.classList.contains("is-open")) && (!drawerEl || !drawerEl.classList.contains("is-open"))) {
      lockScroll(false);
    }
  }

  /* =======================================================
     Hero：视差 + 粒子
     ======================================================= */
  function startParticles(canvas) {
    var ctx = canvas.getContext("2d");
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = 0,
      h = 0,
      items = [],
      raf = null,
      inView = true;
    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function resize() {
      var r = canvas.getBoundingClientRect();
      w = Math.max(1, r.width);
      h = Math.max(1, r.height);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function make() {
      items = [];
      var count = Math.round(Math.max(14, Math.min(30, w / 46)));
      for (var i = 0; i < count; i++) {
        var leaf = Math.random() < 0.46;
        items.push({
          type: leaf ? "leaf" : "spore",
          x: Math.random() * w,
          y: Math.random() * h,
          vx: 0.12 + Math.random() * 0.34,
          vy: -(0.08 + Math.random() * 0.3),
          size: leaf ? 5 + Math.random() * 7 : 1.1 + Math.random() * 2.2,
          rot: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 0.014,
          sway: Math.random() * Math.PI * 2,
          swaySpeed: 0.004 + Math.random() * 0.008,
          alpha: leaf ? 0.32 + Math.random() * 0.34 : 0.3 + Math.random() * 0.5,
        });
      }
    }

    function drawLeaf(it, dark) {
      ctx.save();
      ctx.translate(it.x, it.y);
      ctx.rotate(it.rot);
      ctx.beginPath();
      ctx.moveTo(0, -it.size);
      ctx.bezierCurveTo(it.size * 0.95, -it.size * 0.35, it.size * 0.8, it.size * 0.55, 0, it.size);
      ctx.bezierCurveTo(-it.size * 0.8, it.size * 0.55, -it.size * 0.95, -it.size * 0.35, 0, -it.size);
      ctx.fillStyle = dark ? "rgba(150, 210, 176," + it.alpha + ")" : "rgba(116, 168, 138," + it.alpha + ")";
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, -it.size * 0.82);
      ctx.lineTo(0, it.size * 0.86);
      ctx.strokeStyle = dark
        ? "rgba(214, 242, 225," + it.alpha * 0.55 + ")"
        : "rgba(255, 255, 255," + it.alpha * 0.65 + ")";
      ctx.lineWidth = 0.8;
      ctx.stroke();
      ctx.restore();
    }

    function drawSpore(it, dark) {
      var c = dark ? "232, 204, 126" : "240, 205, 120";
      var g = ctx.createRadialGradient(it.x, it.y, 0, it.x, it.y, it.size * 4);
      g.addColorStop(0, "rgba(" + c + "," + it.alpha * 0.95 + ")");
      g.addColorStop(0.35, "rgba(" + c + "," + it.alpha * 0.45 + ")");
      g.addColorStop(1, "rgba(" + c + ",0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(it.x, it.y, it.size * 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255, 250, 225," + Math.min(1, it.alpha + 0.25) + ")";
      ctx.beginPath();
      ctx.arc(it.x, it.y, it.size * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }

    function frame() {
      var dark = document.documentElement.getAttribute("data-theme") === "dark";
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        it.sway += it.swaySpeed;
        it.x += it.vx + Math.sin(it.sway) * 0.34;
        it.y += it.vy;
        it.rot += it.vr;
        if (it.x > w + 36) it.x = -30;
        if (it.x < -36) it.x = w + 30;
        if (it.y < -40) {
          it.y = h + 26;
          it.x = Math.random() * w;
        }
        if (it.y > h + 40) it.y = -30;
        if (it.type === "leaf") drawLeaf(it, dark);
        else drawSpore(it, dark);
      }
      raf = null;
      if (!reduced && !document.hidden && inView) raf = requestAnimationFrame(frame);
    }

    function start() {
      if (raf == null && !reduced && !document.hidden && inView) raf = requestAnimationFrame(frame);
    }

    function stop() {
      if (raf) cancelAnimationFrame(raf);
      raf = null;
    }

    resize();
    make();
    frame();

    var onResize = S.debounce(function () {
      resize();
      make();
      if (reduced) frame();
    }, 200);
    var onVis = function () {
      if (document.hidden) stop();
      else start();
    };
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVis);

    // 离开首屏后暂停粒子动画，滚动到其他区域不再占 CPU
    var io = null;
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver(
        function (entries) {
          for (var i = 0; i < entries.length; i++) {
            inView = entries[i].isIntersecting;
          }
          if (inView) start();
          else stop();
        },
        { threshold: 0 }
      );
      io.observe(canvas);
    }

    return {
      destroy: function () {
        stop();
        if (io) io.disconnect();
        window.removeEventListener("resize", onResize);
        document.removeEventListener("visibilitychange", onVis);
      },
    };
  }

  /* 首页 Hero 背景预加载：只在首页路由时提前下载，内页不浪费流量 */
  function heroImageUrl() {
    return window.matchMedia("(max-width: 900px)").matches
      ? "assets/img/hero-mutsumi-sm.webp"
      : "assets/img/hero-mutsumi.webp";
  }

  function preloadHeroImage() {
    try {
      var h = location.hash || "#/";
      if (!/^#\/(\?|$)/.test(h)) return;
      if (document.querySelector('link[rel="preload"][data-hero]')) return;
      var l = document.createElement("link");
      l.rel = "preload";
      l.as = "image";
      l.type = "image/webp";
      l.href = heroImageUrl();
      l.setAttribute("data-hero", "");
      l.setAttribute("fetchpriority", "high");
      document.head.appendChild(l);
    } catch (e) {}
  }

  function initHero() {
    var bg = document.getElementById("heroBg");
    var canvas = document.getElementById("heroCanvas");
    var hero = document.getElementById("hero");
    if (!bg || !canvas || !hero) return;
    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* 等背景图就绪后再淡入，避免图还没下完动画就播完、出现“啪”地闪出 */
    var markReady = function () {
      if (!hero.classList.contains("is-ready")) hero.classList.add("is-ready");
    };
    if (reduced) {
      markReady();
    } else {
      var readyDone = false;
      var finishReady = function () {
        if (readyDone) return;
        readyDone = true;
        markReady();
      };
      var probe = new Image();
      probe.onload = function () {
        if (probe.decode) probe.decode().then(finishReady, finishReady);
        else finishReady();
      };
      probe.onerror = finishReady;
      probe.src = heroImageUrl();
      if (probe.complete && probe.naturalWidth) finishReady();
      // 兜底：图片极慢或失败时也别让背景一直透明
      setTimeout(finishReady, 2600);
    }
    var moveRaf = null;
    var lastX = 0,
      lastY = 0;
    var applyParallax = function () {
      moveRaf = null;
      var r = hero.getBoundingClientRect();
      var px = ((lastX - r.width / 2) / r.width) * -14;
      var py = ((lastY - r.top - r.height / 2) / r.height) * -10;
      bg.style.setProperty("--px", px.toFixed(1) + "px");
      bg.style.setProperty("--py", py.toFixed(1) + "px");
    };
    var onMove = function (e) {
      if (reduced) return;
      lastX = e.clientX;
      lastY = e.clientY;
      if (moveRaf == null) moveRaf = requestAnimationFrame(applyParallax);
    };
    hero.addEventListener("mousemove", onMove);
    var handle = startParticles(canvas);
    heroCleanup = function () {
      hero.removeEventListener("mousemove", onMove);
      if (moveRaf != null) cancelAnimationFrame(moveRaf);
      moveRaf = null;
      handle.destroy();
      heroCleanup = null;
    };
  }

  /* =======================================================
     滚动相关 UI
     ======================================================= */
  function updateTocSpy() {
    var heads = document.querySelectorAll(".prose h2[id], .prose h3[id]");
    if (!heads.length) return;
    var y = window.scrollY + 140;
    var currentId = heads[0].id;
    for (var i = 0; i < heads.length; i++) {
      var top = heads[i].getBoundingClientRect().top + window.scrollY;
      if (top <= y) currentId = heads[i].id;
    }
    document.querySelectorAll(".toc-list a").forEach(function (a) {
      a.classList.toggle("is-active", a.getAttribute("data-scroll-to") === currentId);
    });
  }

  function updateScrollUI() {
    var y = window.scrollY || document.documentElement.scrollTop || 0;
    if (headerEl) headerEl.classList.toggle("is-scrolled", y > 24);

    if (backTopEl) {
      backTopEl.classList.toggle("is-visible", y > 560);
      var ring = backTopEl.querySelector("circle");
      if (ring) {
        var docH = document.documentElement.scrollHeight - window.innerHeight;
        var ratio = docH > 0 ? Math.min(1, y / docH) : 0;
        ring.style.strokeDashoffset = String(138 - 138 * ratio);
      }
    }

    var card = document.querySelector(".article-card");
    var rp = document.getElementById("readProgress");
    if (rp) {
      if (card) {
        var cardTop = card.getBoundingClientRect().top + y;
        var total = card.offsetHeight - window.innerHeight + 160;
        var passed = y - (cardTop - 120);
        var pct = total > 0 ? Math.min(1, Math.max(0, passed / total)) : 0;
        rp.style.opacity = "1";
        rp.style.width = (pct * 100).toFixed(2) + "%";
      } else {
        rp.style.opacity = "0";
        rp.style.width = "0";
      }
    }

    updateTocSpy();
  }

  function onScroll() {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(function () {
      scrollTicking = false;
      updateScrollUI();
    });
  }

  function scrollToId(id) {
    var el = document.getElementById(id);
    if (!el) return;
    var y = el.getBoundingClientRect().top + window.scrollY - 104;
    window.scrollTo({ top: y, behavior: "smooth" });
    var details = el.closest("details");
    if (details) details.open = false;
  }

  /* =======================================================
     全局动作
     ======================================================= */
  function handleAction(el, e) {
    var action = el.getAttribute("data-action");

    if (action === "toggle-theme") {
      var next = S.theme.toggle();
      S.toast(next === "dark" ? "已切换到深色模式" : "已切换到浅色模式");
      return;
    }
    if (action === "open-search") {
      e.preventDefault();
      openSearch();
      return;
    }
    if (action === "close-search") {
      closeSearch();
      return;
    }
    if (action === "open-menu") {
      openDrawer();
      return;
    }
    if (action === "close-menu") {
      closeDrawer();
      return;
    }
    if (action === "scroll-top") {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (action === "scroll-latest") {
      e.preventDefault();
      var latest = document.getElementById("latest");
      if (latest) {
        var top = latest.getBoundingClientRect().top + window.scrollY - 92;
        window.scrollTo({ top: top, behavior: "smooth" });
      }
      return;
    }
    if (action === "random-post") {
      var pool = S.posts.filter(function (p) {
        return !currentRoute || currentRoute.name !== "post" || currentRoute.params.slug !== p.slug;
      });
      if (!pool.length) return;
      var pick = pool[Math.floor(Math.random() * pool.length)];
      S.toast("随机漫步：" + pick.title);
      location.hash = "#/post/" + pick.slug;
      return;
    }
    if (action === "copy-code") {
      var block = el.closest(".code-block");
      if (!block) return;
      var code = block.querySelector("code");
      copyText(code ? code.innerText : "").then(function (ok) {
        if (!ok) {
          S.toast("复制失败，请手动选择代码复制", "warn");
          return;
        }
        el.classList.add("is-copied");
        var span = el.querySelector("span");
        if (span) span.textContent = "已复制";
        S.toast("代码已复制到剪贴板");
        setTimeout(function () {
          el.classList.remove("is-copied");
          if (span) span.textContent = "复制";
        }, 1800);
      });
      return;
    }
    if (action === "expand-code") {
      var cb = el.closest(".code-block");
      if (!cb) return;
      var open = cb.classList.toggle("is-open");
      el.textContent = open ? "收起 ↑" : "展开全部 ↓";
      if (!open) {
        var top = cb.getBoundingClientRect().top + window.scrollY - 100;
        if (window.scrollY > top) window.scrollTo({ top: top, behavior: "smooth" });
      }
      return;
    }
    if (action === "copy-link") {
      copyText(location.href).then(function (ok) {
        S.toast(ok ? "链接已复制到剪贴板" : "复制失败，请手动复制地址栏链接", ok ? "" : "warn");
      });
      return;
    }
    if (action === "share-post") {
      var title = el.getAttribute("data-title") || document.title;
      if (navigator.share) {
        navigator.share({ title: title, url: location.href }).catch(function () {});
      } else {
        copyText(location.href).then(function (ok) {
          S.toast(ok ? "当前浏览器不支持直接分享，链接已复制" : "分享失败，请手动复制链接", "warn");
        });
      }
      return;
    }
    if (action === "like-post") {
      var slug = el.getAttribute("data-slug");
      var post = S.getPost(slug);
      if (!post) return;
      var likes = S.storageGet("wakaba-likes", {});
      if (!likes || typeof likes !== "object") likes = {};
      var likedNow = !likes[slug];
      if (likedNow) likes[slug] = true;
      else delete likes[slug];
      S.storageSet("wakaba-likes", likes);
      el.classList.toggle("is-liked", likedNow);
      el.setAttribute("aria-pressed", likedNow ? "true" : "false");
      var label = el.querySelector(".like-label");
      var count = el.querySelector(".like-count");
      if (label) label.textContent = likedNow ? "已喜欢" : "喜欢";
      if (count) count.textContent = String(post.likes + (likedNow ? 1 : 0));
      if (likedNow) {
        el.style.animation = "none";
        void el.offsetWidth;
        el.style.animation = "heartPop .45s cubic-bezier(.34,1.56,.64,1)";
        S.toast("感谢喜欢，叶子收到啦");
      }
      return;
    }
    if (action === "font-inc" || action === "font-dec") {
      var cur = S.storageGet("wakaba-fontsize", 1);
      if (typeof cur !== "number" || cur < 0 || cur > 3) cur = 1;
      var nextIdx = Math.min(3, Math.max(0, cur + (action === "font-inc" ? 1 : -1)));
      if (nextIdx !== cur) {
        S.storageSet("wakaba-fontsize", nextIdx);
        document.documentElement.setAttribute("data-fontsize", FONT_STEPS[nextIdx]);
        S.toast("正文字号：" + FONT_LABELS[FONT_STEPS[nextIdx]]);
      }
      return;
    }
    if (action === "forgot-password") {
      S.toast("演示环境：找回密码服务尚未接入（后续接入 Supabase Auth）。", "warn");
      return;
    }
    if (action === "close-lightbox") {
      closeLightbox();
      return;
    }
  }

  /* =======================================================
     路由渲染
     ======================================================= */
  function render() {
    var parsed = parseHash();
    var r = resolve(parsed);
    var view = window.Views[r.name] || window.Views.notFound;
    var html = "";
    try {
      html = view({ path: parsed.path, query: r.query, params: r.params });
    } catch (err) {
      console.error("[若叶手记] 页面渲染出错：", err);
      r = { name: "notFound", title: "页面走丢了", params: {}, query: {} };
      html = window.Views.notFound();
    }

    if (heroCleanup) heroCleanup();
    if (r.name === "home") preloadHeroImage();

    appEl.innerHTML = html;
    appEl.classList.remove("page-enter");
    void appEl.offsetWidth;
    appEl.classList.add("page-enter");

    var title = r.title;
    if (r.name === "post") {
      var p = S.getPost(r.params.slug);
      if (p) title = p.title;
    }
    document.title = r.name === "home" ? cfg.site.title + " · " + cfg.site.tagline : title + " · " + cfg.site.title;

    updateNav(parsed);
    closeDrawer();
    if (searchOverlay && searchOverlay.classList.contains("is-open")) closeSearch();

    var mount = window.Views.mount && window.Views.mount[r.name];
    if (mount) {
      try {
        mount({ path: parsed.path, query: r.query, params: r.params });
      } catch (err) {
        console.error("[若叶手记] 页面初始化出错：", err);
      }
    }

    if (r.name === "home") initHero();
    observeReveal(appEl);

    var samePath = currentRoute && currentRoute.path === parsed.path;
    if (samePath && parsed.path === "/posts") {
      var bar = document.querySelector(".filter-bar");
      if (bar) {
        var top = bar.getBoundingClientRect().top + window.scrollY - 96;
        window.scrollTo({ top: top, behavior: "smooth" });
      }
    } else {
      window.scrollTo({ top: 0, behavior: "auto" });
    }

    currentRoute = { name: r.name, title: title, params: r.params, query: r.query, path: parsed.path };
    updateScrollUI();
  }

  /* =======================================================
     事件绑定
     ======================================================= */
  function bindEvents() {
    window.addEventListener("hashchange", function () {
      pulseProgress();
      render();
    });

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", S.debounce(updateScrollUI, 150));
    window.addEventListener(
      "resize",
      S.debounce(function () {
        positionNavIndicator(false);
      }, 160)
    );

    // 深浅色切换时同步 giscus 评论区主题
    window.addEventListener("wakaba:theme", function () {
      var frame = document.querySelector("iframe.giscus-frame");
      if (!frame || !frame.contentWindow) return;
      frame.contentWindow.postMessage(
        { giscus: { setConfig: { theme: S.theme.get() === "dark" ? "transparent_dark" : "light" } } },
        "https://giscus.app"
      );
    });

    document.addEventListener("click", function (e) {
      var actionEl = e.target.closest("[data-action]");
      if (actionEl) handleAction(actionEl, e);

      var scrollEl = e.target.closest("[data-scroll-to]");
      if (scrollEl) {
        e.preventDefault();
        scrollToId(scrollEl.getAttribute("data-scroll-to"));
      }

      var img = e.target.closest("img[data-lightbox]");
      if (img) {
        openLightbox(img);
        return;
      }

      var lb = document.getElementById("lightbox");
      if (lb && e.target === lb) closeLightbox();

      if (e.target.closest("#drawer a")) closeDrawer();

      if (searchOverlay && e.target === searchOverlay) closeSearch();
    });

    document.addEventListener("keydown", function (e) {
      var tag = (e.target && e.target.tagName ? e.target.tagName : "").toLowerCase();
      var typing = tag === "input" || tag === "textarea" || tag === "select" || (e.target && e.target.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && e.key && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (searchOverlay.classList.contains("is-open")) closeSearch();
        else openSearch();
        return;
      }
      if (e.key === "/" && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        openSearch();
        return;
      }
      if (e.key === "Escape") {
        if (searchOverlay && searchOverlay.classList.contains("is-open")) closeSearch();
        if (drawerEl && drawerEl.classList.contains("is-open")) closeDrawer();
        closeLightbox();
        return;
      }
      if (searchOverlay && searchOverlay.classList.contains("is-open") && document.activeElement === searchInput) {
        if (e.key === "ArrowDown") {
          e.preventDefault();
          setSearchActive(searchActive + 1);
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          setSearchActive(searchActive - 1);
        } else if (e.key === "Enter") {
          e.preventDefault();
          var target = searchItems[searchActive >= 0 ? searchActive : 0];
          if (target) openSearchResult(target.getAttribute("data-search-slug"));
        }
      }
    });

    /* 搜索输入 */
    if (searchInput) {
      searchInput.addEventListener("input", function () {
        renderSearch(searchInput.value);
      });
      searchInput.addEventListener("keydown", function (e) {
        if (e.key === "ArrowDown") {
          e.preventDefault();
          setSearchActive(searchActive + 1);
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          setSearchActive(searchActive - 1);
        } else if (e.key === "Enter") {
          e.preventDefault();
          var target = searchItems[searchActive >= 0 ? searchActive : 0];
          if (target) openSearchResult(target.getAttribute("data-search-slug"));
        }
      });
    }

    if (searchResults) {
      searchResults.addEventListener("click", function (e) {
        var fill = e.target.closest("[data-search-fill]");
        if (fill) {
          var val = fill.getAttribute("data-search-fill");
          searchInput.value = val;
          renderSearch(val);
          searchInput.focus();
          return;
        }
        var item = e.target.closest("[data-search-slug]");
        if (item) openSearchResult(item.getAttribute("data-search-slug"));
      });
      searchResults.addEventListener("mousemove", function (e) {
        var item = e.target.closest(".search-item");
        if (!item) return;
        var idx = searchItems.indexOf(item);
        if (idx !== -1 && idx !== searchActive) setSearchActive(idx);
      });
    }
  }

  /* =======================================================
     启动
     ======================================================= */
  function init() {
    appEl = document.getElementById("app");
    headerEl = document.getElementById("siteHeader");
    footerEl = document.getElementById("siteFooter");
    backTopEl = document.getElementById("backTop");
    searchOverlay = document.getElementById("searchOverlay");
    searchInput = document.getElementById("searchInput");
    searchResults = document.getElementById("searchResults");

    headerEl.innerHTML = headerHTML();
    footerEl.innerHTML = footerHTML();
    document.getElementById("drawerRoot").innerHTML = drawerHTML();
    drawerEl = document.getElementById("drawer");

    var iconSlot = document.getElementById("searchIconSlot");
    if (iconSlot) iconSlot.innerHTML = icon("search");
    var footCount = document.getElementById("searchFootCount");
    if (footCount) footCount.textContent = "共 " + S.posts.length + " 篇文章";

    /* 恢复字号偏好 */
    var fi = S.storageGet("wakaba-fontsize", 1);
    if (typeof fi !== "number" || fi < 0 || fi > 3) fi = 1;
    document.documentElement.setAttribute("data-fontsize", FONT_STEPS[fi]);

    bindEvents();

    if (!location.hash) {
      try {
        history.replaceState(null, "", "#/");
      } catch (e) {
        location.hash = "#/";
      }
    }
    pulseProgress();
    render();
    // 字体加载完成后导航宽度可能变化，重新定位高亮球
    if (document.fonts && document.fonts.ready && document.fonts.ready.then) {
      document.fonts.ready.then(function () {
        positionNavIndicator(false);
      });
    }
  }

  window.App = {
    render: render,
    observeReveal: observeReveal,
    currentRoute: function () {
      return currentRoute || { name: "home", params: {}, query: {}, path: "/" };
    },
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
