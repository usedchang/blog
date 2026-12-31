/* =========================================================
   store.js — 图标 / 工具 / 主题 / 数据访问 / 占位认证
   ========================================================= */
(function () {
  "use strict";

  var cfg = window.BLOG_CONFIG;

  /* ---------- 图标（24×24 线性图标） ---------- */
  var Icons = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.2-3.2"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a7 7 0 1 0 10.5 10.5Z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h10"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    "arrow-right": '<path d="M5 12h14M13 6l6 6-6 6"/>',
    "arrow-up": '<path d="M12 19V5M6 11l6-6 6 6"/>',
    "arrow-left": '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    "arrow-up-right": '<path d="M7 17 17 7M8 7h9v9"/>',
    "chevron-down": '<path d="m6 9 6 6 6-6"/>',
    "chevron-left": '<path d="m15 6-6 6 6 6"/>',
    "chevron-right": '<path d="m9 6 6 6-6 6"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/>',
    login: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="M10 17l5-5-5-5"/><path d="M15 12H3"/>',
    heart: '<path d="M12 20.5S3.5 15 3.5 8.8A4.8 4.8 0 0 1 12 5.9a4.8 4.8 0 0 1 8.5 2.9c0 6.2-8.5 11.7-8.5 11.7Z"/>',
    share: '<circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="m8.4 10.7 7.2-4.3M8.4 13.3l7.2 4.3"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.1 0l3-3A5 5 0 0 0 13 3l-1.5 1.5"/><path d="M14 11a5 5 0 0 0-7.1 0l-3 3A5 5 0 0 0 11 21l1.5-1.5"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
    check: '<path d="m4.5 12.5 5 5 10-11"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/>',
    tag: '<path d="M20.6 13.4 12 22l-9-9V4h9l8.6 8.6a.6.6 0 0 1 0 .8Z"/><circle cx="7.5" cy="8.5" r="1.3"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
    archive: '<rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9M10 13h4"/>',
    code: '<path d="m8 7-5 5 5 5M16 7l5 5-5 5M13.5 4l-3 16"/>',
    terminal: '<path d="m5 7 5 5-5 5M12 19h7"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0Z"/><path d="M8 6H4v1a3 3 0 0 0 4 3M16 6h4v1a3 3 0 0 1-4 3M12 13v4M8 21h8M9 17h6v4H9z"/>',
    book: '<path d="M4 19V5a2 2 0 0 1 2-2h14v14H6a2 2 0 0 0-2 2Zm0 0a2 2 0 0 0 2 2h14"/>',
    sigma: '<path d="M18 5H6l6 7-6 7h12"/>',
    mountain: '<path d="m3 19 6.5-11 4 6.5 2.5-4L21 19Z"/><circle cx="17" cy="6.5" r="1.6"/>',
    feather: '<path d="M20.2 3.8a5 5 0 0 0-7 0L5 12v7h7l8.2-8.2a5 5 0 0 0 0-7Z"/><path d="M16 8 4 20M17.5 15H9"/>',
    home: '<path d="m3 11 9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.6v.2"/>',
    alert: '<path d="M10.3 3.9 2.6 17.2A2 2 0 0 0 4.3 20h15.4a2 2 0 0 0 1.7-2.8L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 16.4v.2"/>',
    message: '<path d="M21 12a8.5 8.5 0 0 1-8.5 8.5H4l1.6-4.2A8.5 8.5 0 1 1 21 12Z"/>',
    send: '<path d="M21 3 10.5 13.5M21 3l-6.5 18-4-8.5L2 8.5Z"/>',
    github:
      '<path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/>',
    rss: '<path d="M5 11a8 8 0 0 1 8 8M5 5a14 14 0 0 1 14 14"/><circle cx="6" cy="18" r="1.4"/>',
    sparkles: '<path d="m12 3 1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8Z"/><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8Z"/>',
    flame: '<path d="M12 22c4 0 7-2.7 7-6.6 0-4.5-4.2-6.6-4.6-11.4-2.4 1.2-4 3.4-4 5.7 0 1.4-.9 2.3-2 2.3-.8 0-1.5-.5-2-1.3-.9 1.5-1.4 3-1.4 4.7C5 19.3 8 22 12 22Z"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.3-4.3L4 8M4 4v4h4M4 13a8 8 0 0 0 14.3 4.3L20 16M20 20v-4h-4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    trash: '<path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',
    pin: '<path d="M9 3h6l-.8 6.2 2.8 3.3H7l2.8-3.3Z"/><path d="M12 12.5V21"/>',
    shuffle: '<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5Z"/><path d="m3 13 9 5 9-5"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    activity: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
    shield: '<path d="M12 22s8-3.6 8-10V5l-8-3-8 3v7c0 6.4 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>',
    edit: '<path d="M4 20h4L20 8l-4-4L4 16Z"/><path d="m14 6 4 4"/>',
    external: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    quote: '<path d="M9 11H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v4c0 3-1.5 5-4 6M20 11h-4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v4c0 3-1.5 5-4 6"/>',
    "circle-check": '<circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.6 2.6L16 9.5"/>',
    "circle-half": '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18Z" fill="currentColor" stroke="none"/>',
    circle: '<circle cx="12" cy="12" r="9"/>',
    "circle-dash": '<circle cx="12" cy="12" r="9" stroke-dasharray="3 4"/>',
    leaf: '<path d="M5 19c0-8 6-14 14-14 0 8-6 14-14 14Z"/><path d="M5 19c2.5-4.5 5.5-7.5 9.5-9.5"/>',
    "trending-up": '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  };

  function icon(name, cls) {
    var p = Icons[name];
    if (!p) return "";
    return '<svg class="icon' + (cls ? " " + cls : "") + '" viewBox="0 0 24 24" aria-hidden="true">' + p + "</svg>";
  }

  var logoSvg =
    '<svg viewBox="0 0 48 48" aria-hidden="true">' +
    '<path d="M14.5 33.5C13 20.5 21 10.5 36.5 9c1 15-7.5 24.5-22 24.5Z" fill="currentColor"/>' +
    '<path d="M15 33C19.8 26 25.6 19 32 13.4" fill="none" stroke="rgba(255,255,255,.5)" stroke-width="1.5" stroke-linecap="round"/>' +
    '<path d="M14.5 33.5C8.5 33.5 5 29 4.5 22.5 11 22 15 26 14.5 33.5Z" fill="currentColor" opacity=".5"/>' +
    '<path d="M14.5 33.5c-.6 2.4-1.8 4.4-3.6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>' +
    '<circle cx="36.5" cy="13.5" r="3.6" fill="#d8a23e"/>' +
    '<circle cx="36.5" cy="13.5" r="1.4" fill="#fff7e0"/>' +
    "</svg>";

  /* ---------- 基础工具 ---------- */
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function storageGet(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (raw == null) return fallback;
      return JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  }

  function storageSet(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }

  function debounce(fn, wait) {
    var t;
    return function () {
      var args = arguments;
      var ctx = this;
      clearTimeout(t);
      t = setTimeout(function () {
        fn.apply(ctx, args);
      }, wait || 200);
    };
  }

  function pad2(n) {
    return (n < 10 ? "0" : "") + n;
  }

  function parseDate(iso) {
    var p = String(iso).split("-");
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  }

  function toISO(d) {
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }

  function formatDate(iso, style) {
    var p = String(iso).split("-");
    if (style === "short") return p[1] + "-" + p[2];
    if (style === "mono") return p[0] + "." + p[1] + "." + p[2];
    if (style === "year") return p[0];
    if (style === "month-day") return Number(p[1]) + " 月 " + Number(p[2]) + " 日";
    return p[0] + " 年 " + Number(p[1]) + " 月 " + Number(p[2]) + " 日";
  }

  function formatWords(n) {
    if (n >= 10000) return (n / 10000).toFixed(1).replace(/\.0$/, "") + "w";
    if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, "") + "k";
    return String(n);
  }

  /* ---------- 分类 / 文章数据 ---------- */
  var catMap = {};
  var groupOf = {};
  cfg.categories.forEach(function (g) {
    catMap[g.key] = {
      key: g.key,
      name: g.name,
      en: g.en,
      icon: g.icon,
      glyph: g.glyph,
      tone: g.tone,
      desc: g.desc,
      isGroup: true,
      parent: null,
      children: (g.children || []).map(function (c) {
        return c.key;
      }),
    };
    (g.children || []).forEach(function (c) {
      catMap[c.key] = {
        key: c.key,
        name: c.name,
        en: c.en,
        icon: c.icon,
        glyph: c.glyph,
        tone: c.tone,
        desc: c.desc,
        isGroup: false,
        parent: g.key,
        children: [],
      };
      groupOf[c.key] = g.key;
    });
  });

  function getCategory(key) {
    return catMap[key] || { key: key, name: key, en: "", icon: "folder", glyph: "文", tone: ["#e9f0e0", "#c9dcb4", "#4c6b2f"], isGroup: false, parent: null, children: [] };
  }

  function getGroup(key) {
    if (catMap[key] && catMap[key].isGroup) return catMap[key];
    var p = groupOf[key];
    return p ? catMap[p] : getCategory(key);
  }

  function categoryPath(catKey) {
    var cat = getCategory(catKey);
    if (cat.isGroup) return cat.name;
    var g = getGroup(catKey);
    return g.key === cat.key ? cat.name : g.name + " · " + cat.name;
  }

  var posts = (window.BLOG_POSTS || [])
    .filter(function (p) {
      return !p.draft; /* 写作台里标记为草稿的文章不在站点展示 */
    })
    .slice()
    .sort(function (a, b) {
      return a.date < b.date ? 1 : a.date > b.date ? -1 : 0;
    });

  posts.forEach(function (p, idx) {
    p._index = idx;
    p._words = window.WakabaMD.countWords(p.body);
    p._minutes = Math.max(1, Math.ceil(p._words / 300));
    p._cat = getCategory(p.category);
    p._group = getGroup(p.category);
    p._path = categoryPath(p.category);
  });

  var postMap = {};
  posts.forEach(function (p) {
    postMap[p.slug] = p;
  });

  function getPost(slug) {
    return postMap[slug] || null;
  }

  function postsInGroup(groupKey) {
    return posts.filter(function (p) {
      return p._group.key === groupKey;
    });
  }

  function postsInCategory(catKey) {
    var cat = catMap[catKey];
    if (cat && cat.isGroup) return postsInGroup(catKey);
    return posts.filter(function (p) {
      return p.category === catKey;
    });
  }

  function allTags() {
    var map = {};
    posts.forEach(function (p) {
      (p.tags || []).forEach(function (t) {
        map[t] = (map[t] || 0) + 1;
      });
    });
    return Object.keys(map)
      .map(function (t) {
        return { name: t, count: map[t] };
      })
      .sort(function (a, b) {
        return b.count - a.count || a.name.localeCompare(b.name, "zh");
      });
  }

  function groupCount(groupKey) {
    return postsInGroup(groupKey).length;
  }

  function categoryCount(catKey) {
    return postsInCategory(catKey).length;
  }

  function totalWords() {
    return posts.reduce(function (s, p) {
      return s + p._words;
    }, 0);
  }

  function searchPosts(query) {
    var q = String(query || "").trim().toLowerCase();
    if (!q) return [];
    var terms = q.split(/\s+/).filter(Boolean);
    var results = [];
    posts.forEach(function (p) {
      var title = p.title.toLowerCase();
      var excerpt = (p.excerpt || "").toLowerCase();
      var tags = (p.tags || []).join(" ").toLowerCase();
      var cat = p._path.toLowerCase();
      var body = (p._plain || (p._plain = window.WakabaMD.stripMarkdown(p.body).toLowerCase()));
      var score = 0;
      var matched = true;
      terms.forEach(function (t) {
        var hit = 0;
        if (title.indexOf(t) !== -1) hit += 10;
        if (tags.indexOf(t) !== -1) hit += 6;
        if (cat.indexOf(t) !== -1) hit += 4;
        if (excerpt.indexOf(t) !== -1) hit += 3;
        if (body.indexOf(t) !== -1) hit += 1;
        if (!hit) matched = false;
        score += hit;
      });
      if (matched) results.push({ post: p, score: score });
    });
    results.sort(function (a, b) {
      return b.score - a.score || (a.post.date < b.post.date ? 1 : -1);
    });
    return results.map(function (r) {
      return r.post;
    });
  }

  function relatedPosts(post, limit) {
    var pool = posts.filter(function (p) {
      return p.slug !== post.slug;
    });
    pool.sort(function (a, b) {
      var sa = (a._group.key === post._group.key ? 4 : 0) + (a.category === post.category ? 3 : 0);
      var sb = (b._group.key === post._group.key ? 4 : 0) + (b.category === post.category ? 3 : 0);
      (a.tags || []).forEach(function (t) {
        if ((post.tags || []).indexOf(t) !== -1) sa += 1;
      });
      (b.tags || []).forEach(function (t) {
        if ((post.tags || []).indexOf(t) !== -1) sb += 1;
      });
      return sb - sa || (a.date < b.date ? 1 : -1);
    });
    return pool.slice(0, limit || 3);
  }

  /* ---------- 主题 ---------- */
  var THEME_COLORS = { light: "#f2f5ee", dark: "#0c1411" };

  var theme = {
    get: function () {
      return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
    },
    apply: function (t) {
      t = t === "dark" ? "dark" : "light";
      document.documentElement.setAttribute("data-theme", t);
      var meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute("content", THEME_COLORS[t]);
      try {
        localStorage.setItem("wakaba-theme", t);
      } catch (e) {}
      try {
        window.dispatchEvent(new CustomEvent("wakaba:theme", { detail: t }));
      } catch (e) {}
      return t;
    },
    toggle: function () {
      var next = this.get() === "dark" ? "light" : "dark";
      this.apply(next);
      return next;
    },
  };

  /* ---------- Toast ---------- */
  function toast(message, type) {
    var stack = document.getElementById("toastStack");
    if (!stack) return;
    var el = document.createElement("div");
    el.className = "toast" + (type === "warn" ? " is-warn" : "");
    el.setAttribute("role", "status");
    el.innerHTML = icon(type === "warn" ? "alert" : "circle-check") + "<span>" + esc(message) + "</span>";
    stack.appendChild(el);
    setTimeout(function () {
      el.classList.add("is-leaving");
      setTimeout(function () {
        el.remove();
      }, 320);
    }, 2600);
  }

  /* ---------- 认证 / 评论：服务端能力占位 ---------- */
  var auth = {
    enabled: !!cfg.auth.enabled,
    user: storageGet("wakaba-user", null),
    login: function (payload) {
      if (!this.enabled) {
        return Promise.resolve({
          ok: false,
          message: "演示环境：认证服务尚未接入，表单不会提交到任何服务器。",
        });
      }
      /* TODO: 接入 Supabase Auth：supabase.auth.signInWithPassword({ email, password }) */
      return Promise.resolve({ ok: false, message: "认证服务未配置" });
    },
    signup: function (payload) {
      if (!this.enabled) {
        return Promise.resolve({
          ok: false,
          message: "演示环境：注册服务尚未接入，后续将接入 Supabase Auth。",
        });
      }
      /* TODO: 接入 Supabase Auth：supabase.auth.signUp({ email, password, options: { data: { username } } }) */
      return Promise.resolve({ ok: false, message: "认证服务未配置" });
    },
    logout: function () {
      this.user = null;
      try {
        localStorage.removeItem("wakaba-user");
      } catch (e) {}
    },
  };

  var comments = {
    enabled: !!cfg.comments.enabled,
    load: function () {
      return Promise.resolve([]);
    },
    submit: function () {
      return Promise.resolve({ ok: false, message: "演示环境：评论服务尚未接入，后续将接入 Supabase 数据表。" });
    },
  };

  /* ---------- 运行天数 ---------- */
  function daysSince(dateISO) {
    var start = parseDate(dateISO);
    var now = new Date();
    var diff = Math.floor((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - start) / 86400000);
    return Math.max(1, diff + 1);
  }

  window.Store = {
    cfg: cfg,
    posts: posts,
    catMap: catMap,
    getCategory: getCategory,
    getGroup: getGroup,
    categoryPath: categoryPath,
    getPost: getPost,
    postsInGroup: postsInGroup,
    postsInCategory: postsInCategory,
    allTags: allTags,
    groupCount: groupCount,
    categoryCount: categoryCount,
    totalWords: totalWords,
    searchPosts: searchPosts,
    relatedPosts: relatedPosts,
    daysSince: daysSince,
    icon: icon,
    logo: logoSvg,
    esc: esc,
    storageGet: storageGet,
    storageSet: storageSet,
    debounce: debounce,
    pad2: pad2,
    parseDate: parseDate,
    toISO: toISO,
    formatDate: formatDate,
    formatWords: formatWords,
    theme: theme,
    toast: toast,
    auth: auth,
    comments: comments,
  };
})();
