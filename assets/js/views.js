/* =========================================================
   views.js — 页面视图（返回 HTML 字符串，mount 负责交互）
   ========================================================= */
(function () {
  "use strict";

  var S = window.Store;
  var MD = window.WakabaMD;
  var cfg = S.cfg;
  var icon = S.icon;
  var esc = S.esc;

  /* =======================================================
     通用组件
     ======================================================= */
  function toneStyle(cat) {
    return "--c1:" + cat.tone[0] + ";--c2:" + cat.tone[1] + ";--c-ink:" + cat.tone[2];
  }

  function coverHtml(cat, extra, img) {
    return (
      '<div class="cover ' +
      (extra || "") +
      (img ? " has-img" : "") +
      '" style="' +
      toneStyle(cat) +
      '">' +
      (img
        ? '<img src="' + esc(img) + '" alt="" loading="lazy" decoding="async" />'
        : '<span class="cover-glyph">' +
          esc(cat.glyph) +
          "</span>" +
          '<span class="cover-icon">' +
          icon(cat.icon) +
          "</span>") +
      "</div>"
    );
  }

  function catChip(post) {
    return (
      '<a class="chip chip-cat" href="#/posts?category=' +
      post.category +
      '">' +
      esc(post._path) +
      "</a>"
    );
  }

  function tagLinks(tags) {
    return (tags || [])
      .map(function (t) {
        return '<a href="#/posts?tag=' + encodeURIComponent(t) + '">#' + esc(t) + "</a>";
      })
      .join("");
  }

  function crumbs(items) {
    var html = '<nav class="crumbs" aria-label="面包屑">';
    items.forEach(function (it, i) {
      if (i > 0) html += '<span class="sep">/</span>';
      if (it.href) html += '<a href="' + it.href + '">' + esc(it.label) + "</a>";
      else html += '<span class="current">' + esc(it.label) + "</span>";
    });
    return html + "</nav>";
  }

  function pageHero(o) {
    return (
      '<section class="page-hero">' +
      '<div class="container">' +
      crumbs(o.crumbs || [{ label: "首页", href: "#/" }, { label: o.plainTitle || o.title }]) +
      (o.icon ? '<div class="page-hero-icon" style="margin-top:16px">' + icon(o.icon) + "</div>" : "") +
      '<h1 class="page-hero-title">' + o.title + "</h1>" +
      (o.desc ? '<p class="page-hero-desc">' + o.desc + "</p>" : "") +
      (o.extra || "") +
      "</div>" +
      '<div class="page-hero-mark" aria-hidden="true">' + icon(o.mark || o.icon || "leaf") + "</div>" +
      "</section>"
    );
  }

  /* 文章封面：优先 post.cover；否则用占位封面（游记/随记有专属图，其余统一默认图） */
  function postCover(post) {
    if (post.cover) return post.cover;
    var map = (cfg && cfg.placeholderCovers) || {};
    var g = post._group && post._group.key;
    var pick = (g && map[g]) || map.default || "";
    return typeof pick === "string" ? pick : pick[0] || map.default || "";
  }

  function postCard(post, idx) {
    var cover = postCover(post);
    return (
      '<article class="post-card reveal" style="--delay:' +
      Math.min(idx || 0, 6) * 55 +
      'ms">' +
      '<a class="post-thumb cover' +
      (cover ? " has-img" : "") +
      '" style="' +
      toneStyle(post._cat) +
      '" href="#/post/' +
      post.slug +
      '" aria-hidden="true" tabindex="-1">' +
      (cover
        ? '<img src="' +
          esc(cover) +
          '" alt="" loading="lazy" decoding="async" />'
        : '<span class="cover-glyph">' +
          esc(post._cat.glyph) +
          "</span>" +
          '<span class="cover-icon">' +
          icon(post._cat.icon) +
          "</span>") +
      "</a>" +
      '<div class="post-body">' +
      '<div class="post-meta">' +
      catChip(post) +
      '<span class="meta-item">' +
      icon("calendar") +
      S.formatDate(post.date, "mono") +
      "</span>" +
      '<span class="meta-item">' +
      icon("clock") +
      post._minutes +
      " 分钟</span>" +
      "</div>" +
      '<h3 class="post-title"><a href="#/post/' +
      post.slug +
      '">' +
      esc(post.title) +
      "</a></h3>" +
      '<p class="post-excerpt">' +
      esc(post.excerpt) +
      "</p>" +
      '<div class="post-foot">' +
      '<div class="post-tags">' +
      tagLinks(post.tags) +
      "</div>" +
      '<span class="post-arrow" aria-hidden="true">' +
      icon("arrow-right") +
      "</span>" +
      "</div>" +
      "</div>" +
      "</article>"
    );
  }

  function widgetProfile() {
    var site = cfg.site;
    var socials = site.socials
      .slice(0, 4)
      .map(function (s) {
        return (
          '<a href="' +
          esc(s.url) +
          '" target="_blank" rel="noopener" title="' +
          esc(s.name) +
          '" aria-label="' +
          esc(s.name) +
          '">' +
          icon(s.icon) +
          "</a>"
        );
      })
      .join("");
    return (
      '<section class="widget profile-widget">' +
      '<div class="profile-top"><div class="avatar-ring"><img src="assets/img/avatar.webp" alt="' +
      esc(site.author) +
      '" width="92" height="92"></div><span class="status-dot" title="在线"></span></div>' +
      '<h3 class="profile-name">' +
      esc(site.author) +
      "</h3>" +
      '<p class="profile-bio">' +
      esc(site.authorBio) +
      "</p>" +
      '<div class="profile-socials">' +
      socials +
      "</div>" +
      '<div class="profile-stats">' +
      "<div><b>" +
      S.posts.length +
      "</b><span>文章</span></div>" +
      "<div><b>" +
      cfg.categories.length +
      "</b><span>分类</span></div>" +
      "<div><b>" +
      S.allTags().length +
      "</b><span>标签</span></div>" +
      "</div>" +
      "</section>"
    );
  }

  function widgetAnnounce() {
    var a = cfg.site.announcement;
    return (
      '<section class="widget announce-widget">' +
      '<div class="announce-icon">' +
      icon("leaf") +
      "</div>" +
      "<div><h4>" +
      esc(a.title) +
      "</h4><p>" +
      esc(a.text) +
      "</p></div>" +
      "</section>"
    );
  }

  function widgetCategories() {
    var max = 1;
    cfg.categories.forEach(function (g) {
      max = Math.max(max, S.groupCount(g.key));
    });
    var rows = cfg.categories
      .map(function (g) {
        var n = S.groupCount(g.key);
        var pct = Math.max(8, Math.round((n / max) * 100));
        return (
          '<a class="cat-row" href="#/posts?category=' +
          g.key +
          '" style="--c:' +
          g.tone[2] +
          ";--c-soft:" +
          g.tone[0] +
          '">' +
          '<span class="cat-row-top"><span class="name"><i class="cat-dot"></i>' +
          esc(g.name) +
          '</span><span class="num">' +
          n +
          " 篇</span></span>" +
          '<span class="cat-bar"><i style="width:' +
          pct +
          '%"></i></span>' +
          "</a>"
        );
      })
      .join("");
    return (
      '<section class="widget">' +
      '<div class="widget-head">' +
      icon("folder") +
      "<h3>分类</h3><span class=\"count\">共 " +
      S.posts.length +
      " 篇</span></div>" +
      '<div class="cat-rows">' +
      rows +
      "</div>" +
      "</section>"
    );
  }

  function widgetTags() {
    var tags = S.allTags().slice(0, 16);
    return (
      '<section class="widget">' +
      '<div class="widget-head">' +
      icon("tag") +
      "<h3>标签云</h3>" +
      '<a class="count" href="#/tags">全部 →</a></div>' +
      '<div class="tag-cloud">' +
      tags
        .map(function (t) {
          return (
            '<a class="tag-pill" href="#/posts?tag=' +
            encodeURIComponent(t.name) +
            '">' +
            esc(t.name) +
            "<sup>" +
            t.count +
            "</sup></a>"
          );
        })
        .join("") +
      "</div>" +
      "</section>"
    );
  }

  function widgetRandom() {
    return (
      '<section class="widget random-widget">' +
      '<button class="random-btn" type="button" data-action="random-post">' +
      '<span class="rnd-icon">' +
      icon("shuffle") +
      "</span>" +
      "<span>随机漫步<br><small style=\"font-weight:400;color:var(--muted);font-size:.76rem\">不知道看什么？让叶子替你选一篇</small></span>" +
      '<span class="icon-arrow">' +
      icon("arrow-right") +
      "</span>" +
      "</button>" +
      "</section>"
    );
  }

  /* =======================================================
     首页
     ======================================================= */
  var homeFilter = "all";

  function homeListHtml() {
    var pinned = S.posts.filter(function (p) {
      return p.pinned;
    })[0];
    var list = S.posts.filter(function (p) {
      return !pinned || p.slug !== pinned.slug;
    });
    if (homeFilter !== "all") {
      list = list.filter(function (p) {
        return p._group.key === homeFilter;
      });
    }
    var shown = list.slice(0, 5);
    if (!shown.length) {
      return '<div class="empty-state">' +
        icon("leaf") +
        "<b>这里还没有文章</b><p>换个分类看看吧。</p></div>";
    }
    return shown
      .map(function (p, i) {
        return postCard(p, i);
      })
      .join("");
  }

  function home() {
    var site = cfg.site;
    var pinned = S.posts.filter(function (p) {
      return p.pinned;
    })[0];
    var tags = S.allTags();

    var quick = [
      { href: "#/plan", icon: "calendar", title: "学习计划", desc: "安排下一步训练", color: "#96691a", bg: "#f8eed8" },
      { href: "#/cf", icon: "activity", title: "CF 统计", desc: "把每天的训练变成记录", color: "#3c6b97", bg: "#e3edf8" },
      { href: "#/posts?category=solution", icon: "code", title: "题解", desc: "牛客 / CF / 校赛复盘", color: "#2c6650", bg: "#deeee3" },
      { href: "#/archives", icon: "archive", title: "归档", desc: "按时间翻翻旧文章", color: "#a2585c", bg: "#f7e7e7" },
    ]
      .map(function (q) {
        return (
          '<a class="quick-item" href="' +
          q.href +
          '">' +
          '<span class="quick-icon" style="--qi:' +
          q.color +
          ";--qi-bg:" +
          q.bg +
          '">' +
          icon(q.icon) +
          "</span>" +
          '<span class="quick-text"><b>' +
          q.title +
          "</b><span>" +
          q.desc +
          "</span></span>" +
          '<span class="quick-arrow">' +
          icon("arrow-right") +
          "</span></a>"
        );
      })
      .join("");

    var chips =
      '<button class="filter-chip' +
      (homeFilter === "all" ? " is-active" : "") +
      '" type="button" data-home-filter="all">全部<span class="n">' +
      S.posts.filter(function (p) {
        return !pinned || p.slug !== pinned.slug;
      }).length +
      "</span></button>" +
      cfg.categories
        .map(function (g) {
          return (
            '<button class="filter-chip' +
            (homeFilter === g.key ? " is-active" : "") +
            '" type="button" data-home-filter="' +
            g.key +
            '">' +
            esc(g.name) +
            '<span class="n">' +
            S.groupCount(g.key) +
            "</span></button>"
          );
        })
        .join("");

    var pinnedHtml = pinned
      ? '<article class="pinned-card reveal">' +
        '<div class="pinned-body">' +
        '<span class="pin-badge">' +
        icon("pin") +
        "置顶</span>" +
        '<div class="post-meta">' +
        catChip(pinned) +
        '<span class="meta-item">' +
        icon("calendar") +
        S.formatDate(pinned.date, "mono") +
        "</span>" +
        '<span class="meta-item">' +
        icon("clock") +
        pinned._minutes +
        " 分钟</span>" +
        "</div>" +
        '<h3 class="post-title"><a href="#/post/' +
        pinned.slug +
        '">' +
        esc(pinned.title) +
        "</a></h3>" +
        '<p class="post-excerpt">' +
        esc(pinned.excerpt) +
        "</p>" +
        '<div class="post-foot">' +
        '<div class="post-tags">' +
        tagLinks(pinned.tags) +
        "</div>" +
        '<a class="read-more" href="#/post/' +
        pinned.slug +
        '">阅读全文' +
        icon("arrow-right") +
        "</a>" +
        "</div>" +
        "</div>" +
        '<div class="pinned-art">' +
        (postCover(pinned)
          ? '<img src="' + esc(postCover(pinned)) + '" alt="' + esc(pinned.title) + '">'
          : coverHtml(pinned._cat)) +
        "</div>" +
        "</article>"
      : "";

    return (
      /* Hero */
      '<section class="hero" id="hero">' +
      '<div class="hero-bg" id="heroBg" aria-hidden="true"></div>' +
      '<div class="hero-veil" aria-hidden="true"></div>' +
      '<canvas class="hero-canvas" id="heroCanvas" aria-hidden="true"></canvas>' +
      '<div class="container hero-inner">' +
      '<div class="hero-copy">' +
      '<span class="hero-eyebrow"><span class="dot"></span>' +
      esc(site.heroEyebrow) +
      "</span>" +
      '<h1 class="hero-title">若叶<span class="accent">手记</span></h1>' +
      '<p class="hero-tagline">' +
      esc(site.tagline) +
      "</p>" +
      '<p class="hero-desc">' +
      esc(site.description) +
      "</p>" +
      '<div class="hero-actions">' +
      '<a class="btn btn-primary btn-lg" href="#/posts">开始阅读' +
      icon("arrow-right", "icon-arrow") +
      "</a>" +
      '<a class="btn btn-ghost btn-lg" href="#/about">关于我</a>' +
      "</div>" +
      '<div class="hero-stats">' +
      "<div><b>" +
      S.posts.length +
      "</b><span>篇文章</span></div>" +
      "<div><b>" +
      cfg.categories.length +
      "</b><span>个分类</span></div>" +
      "<div><b>" +
      tags.length +
      "</b><span>个标签</span></div>" +
      "<div><b>" +
      S.formatWords(S.totalWords()) +
      "</b><span>字记录</span></div>" +
      "</div>" +
      '<a class="hero-scroll" href="#latest" data-action="scroll-latest"><span class="mouse"></span>Scroll · 向下看看</a>' +
      "</div>" +
      "</div>" +
      "</section>" +
      /* Quick entries */
      '<section class="container quick-wrap"><div class="quick-grid">' +
      quick +
      "</div></section>" +
      /* Main grid */
      '<section class="container home-grid" id="latest">' +
      '<div class="home-main">' +
      pinnedHtml +
      '<div class="section-head">' +
      '<div><span class="eyebrow">Latest Posts</span><h2>最新文章</h2>' +
      '<p class="section-desc">把最近想明白的事，写下来。</p></div>' +
      '<div class="filter-chips" id="homeFilter">' +
      chips +
      "</div>" +
      "</div>" +
      '<div class="post-list" id="homePostList">' +
      homeListHtml() +
      "</div>" +
      '<div class="list-more" style="margin-top:26px;text-align:center">' +
      '<a class="btn btn-outline" href="#/posts">查看全部 ' +
      S.posts.length +
      " 篇文章" +
      icon("arrow-right", "icon-arrow") +
      "</a></div>" +
      "</div>" +
      '<aside class="sidebar" aria-label="侧边栏">' +
      widgetProfile() +
      widgetAnnounce() +
      widgetCategories() +
      widgetTags() +
      widgetRandom() +
      "</aside>" +
      "</section>" +
      /* quote strip */
      '<section class="container"><div class="leaf-quote reveal">' +
      '<span class="lq-mark">' +
      icon("quote") +
      "</span>" +
      "<p>" +
      esc(site.footerQuote) +
      "</p>" +
      "<span class=\"lq-by\">— " +
      esc(site.author) +
      "</span></div></section>"
    );
  }

  function mountHome() {
    var wrap = document.getElementById("homeFilter");
    var list = document.getElementById("homePostList");
    if (wrap && list) {
      wrap.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-home-filter]");
        if (!btn) return;
        homeFilter = btn.getAttribute("data-home-filter");
        wrap.querySelectorAll(".filter-chip").forEach(function (b) {
          b.classList.toggle("is-active", b === btn);
        });
        list.innerHTML = homeListHtml();
        if (window.App && window.App.observeReveal) window.App.observeReveal(list);
      });
    }
  }

  /* =======================================================
     文章列表
     ======================================================= */
  function postsUrl(params) {
    var q = [];
    Object.keys(params).forEach(function (k) {
      var v = params[k];
      if (v === undefined || v === null || v === "" || (k === "sort" && v === "new") || (k === "page" && Number(v) <= 1)) return;
      q.push(k + "=" + encodeURIComponent(v));
    });
    return "#/posts" + (q.length ? "?" + q.join("&") : "");
  }

  function posts(route) {
    var q = route.query || {};
    var catKey = q.category || "";
    var tag = q.tag || "";
    var searchQ = (q.q || "").trim();
    var sort = q.sort || "new";
    var page = Math.max(1, parseInt(q.page || "1", 10) || 1);

    var list = S.posts.slice();
    var title = "全部文章";
    var desc = "所有已经写下的文字，按时间从新到旧排列。";
    var crumbLabel = "文章";
    var catObj = null;

    if (catKey) {
      catObj = S.catMap[catKey];
      if (catObj) {
        list = S.postsInCategory(catKey);
        title = catObj.name;
        desc = catObj.desc || "";
        crumbLabel = catObj.name;
      } else {
        catKey = "";
      }
    }
    if (tag) {
      list = list.filter(function (p) {
        return (p.tags || []).indexOf(tag) !== -1;
      });
      title = "#" + tag;
      desc = "标签「" + tag + "」下的全部文章。";
      crumbLabel = "#" + tag;
    }
    if (searchQ) {
      var hits = S.searchPosts(searchQ).map(function (p) {
        return p.slug;
      });
      list = list.filter(function (p) {
        return hits.indexOf(p.slug) !== -1;
      });
      list.sort(function (a, b) {
        return hits.indexOf(a.slug) - hits.indexOf(b.slug);
      });
      title = "搜索「" + searchQ + "」";
      desc = "在标题、摘要、标签与正文中搜索。";
      crumbLabel = "搜索";
    }
    if (sort === "old") {
      list.sort(function (a, b) {
        return a.date < b.date ? -1 : 1;
      });
    } else if (sort === "words") {
      list.sort(function (a, b) {
        return b._words - a._words;
      });
    } else {
      list.sort(function (a, b) {
        return a.date < b.date ? 1 : -1;
      });
    }

    var pageSize = cfg.pageSize;
    var totalPages = Math.max(1, Math.ceil(list.length / pageSize));
    page = Math.min(page, totalPages);
    var pageItems = list.slice((page - 1) * pageSize, page * pageSize);

    var chips =
      '<a class="filter-chip' +
      (!catKey ? " is-active" : "") +
      '" href="' +
      postsUrl({ tag: tag, q: searchQ, sort: sort }) +
      '">全部<span class="n">' +
      S.posts.length +
      "</span></a>" +
      cfg.categories
        .map(function (g) {
          return (
            '<a class="filter-chip' +
            (catKey === g.key ? " is-active" : "") +
            '" href="' +
            postsUrl({ category: g.key, tag: tag, q: searchQ, sort: sort }) +
            '">' +
            esc(g.name) +
            '<span class="n">' +
            S.groupCount(g.key) +
            "</span></a>"
          );
        })
        .join("");

    var activeFilters = "";
    if (tag || searchQ || catKey) {
      activeFilters = '<div class="active-filters"><span>当前筛选：</span>';
      if (catKey && catObj) {
        activeFilters +=
          '<a class="chip chip-cat" href="' +
          postsUrl({ tag: tag, q: searchQ, sort: sort }) +
          '">' +
          esc(catObj.name) +
          " ×</a>";
      }
      if (tag) {
        activeFilters +=
          '<a class="chip chip-cat" href="' +
          postsUrl({ category: catKey, q: searchQ, sort: sort }) +
          '">#' +
          esc(tag) +
          " ×</a>";
      }
      if (searchQ) {
        activeFilters +=
          '<a class="chip chip-cat" href="' +
          postsUrl({ category: catKey, tag: tag, sort: sort }) +
          '">搜索：' +
          esc(searchQ) +
          " ×</a>";
      }
      activeFilters +=
        '<a class="section-link" style="margin-left:6px" href="#/posts">清空筛选</a></div>';
    }

    var listHtml = pageItems.length
      ? pageItems
          .map(function (p, i) {
            return postCard(p, i);
          })
          .join("")
      : '<div class="empty-state">' +
        icon("search") +
        "<b>没有找到相关的文章</b><p>换一个关键词，或者清空筛选条件试试。</p>" +
        '<a class="btn btn-soft btn-sm" href="#/posts">清空筛选</a></div>';

    var pager = "";
    if (totalPages > 1) {
      var prevUrl = postsUrl({ category: catKey, tag: tag, q: searchQ, sort: sort, page: page - 1 });
      var nextUrl = postsUrl({ category: catKey, tag: tag, q: searchQ, sort: sort, page: page + 1 });
      pager = '<nav class="pagination" aria-label="分页">';
      pager +=
        '<a class="page-btn' +
        (page <= 1 ? " is-disabled" : "") +
        '" href="' +
        prevUrl +
        '">' +
        icon("chevron-left") +
        "上一页</a>";
      for (var i = 1; i <= totalPages; i++) {
        pager +=
          '<a class="page-btn' +
          (i === page ? " is-active" : "") +
          '" href="' +
          postsUrl({ category: catKey, tag: tag, q: searchQ, sort: sort, page: i }) +
          '">' +
          i +
          "</a>";
      }
      pager +=
        '<a class="page-btn' +
        (page >= totalPages ? " is-disabled" : "") +
        '" href="' +
        nextUrl +
        '">下一页' +
        icon("chevron-right") +
        "</a></nav>";
    }

    return (
      pageHero({
        crumbs:
          crumbLabel === "文章"
            ? [{ label: "首页", href: "#/" }, { label: "文章" }]
            : [{ label: "首页", href: "#/" }, { label: "文章", href: "#/posts" }, { label: crumbLabel }],
        plainTitle: crumbLabel,
        icon: catObj ? catObj.icon : searchQ ? "search" : tag ? "tag" : "book",
        mark: catObj ? catObj.icon : "book",
        title: esc(title),
        desc: esc(desc),
      }) +
      '<div class="container">' +
      '<form class="filter-bar" id="postsFilter" role="search">' +
      '<label class="filter-search">' +
      icon("search") +
      '<input type="search" name="q" id="postsSearchInput" placeholder="搜索标题、标签或正文…" value="' +
      esc(searchQ) +
      '" aria-label="搜索文章" autocomplete="off">' +
      "</label>" +
      '<div class="filter-chips">' +
      chips +
      "</div>" +
      '<select class="filter-select" id="postsSort" aria-label="排序方式">' +
      '<option value="new"' +
      (sort === "new" ? " selected" : "") +
      ">最新发布</option>" +
      '<option value="old"' +
      (sort === "old" ? " selected" : "") +
      ">最早发布</option>" +
      '<option value="words"' +
      (sort === "words" ? " selected" : "") +
      ">字数最多</option>" +
      "</select>" +
      "</form>" +
      activeFilters +
      '<div class="filter-result"><span>共找到 <b>' +
      list.length +
      "</b> 篇文章" +
      (totalPages > 1 ? " · 第 " + page + " / " + totalPages + " 页" : "") +
      "</span>" +
      '<span class="muted">按' +
      (sort === "old" ? "发布时间从早到晚" : sort === "words" ? "字数从多到少" : "发布时间从新到旧") +
      "排列</span></div>" +
      '<div class="post-list" id="postsList">' +
      listHtml +
      "</div>" +
      pager +
      "</div>"
    );
  }

  function mountPosts() {
    var form = document.getElementById("postsFilter");
    var input = document.getElementById("postsSearchInput");
    var sortSel = document.getElementById("postsSort");
    if (!form || !input) return;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var q = input.value.trim();
      var cur = window.App ? window.App.currentRoute() : { query: {} };
      var params = {
        category: cur.query.category || "",
        tag: cur.query.tag || "",
        q: q,
        sort: sortSel ? sortSel.value : "new",
      };
      window.location.hash = postsUrl(params);
    });
    if (sortSel) {
      sortSel.addEventListener("change", function () {
        var cur = window.App ? window.App.currentRoute() : { query: {} };
        window.location.hash = postsUrl({
          category: cur.query.category || "",
          tag: cur.query.tag || "",
          q: cur.query.q || "",
          sort: sortSel.value,
        });
      });
    }
  }

  /* =======================================================
     文章详情
     ======================================================= */
  function katexLoad(cb) {
    if (window.renderMathInElement) {
      cb();
      return;
    }
    if (!document.getElementById("katexCss")) {
      var link = document.createElement("link");
      link.id = "katexCss";
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/katex@0.16.11/dist/katex.min.css";
      document.head.appendChild(link);
    }
    var tryRender = function () {
      if (window.renderMathInElement) cb();
    };
    var existing = document.getElementById("katexJs");
    if (existing) {
      existing.addEventListener("load", tryRender);
      return;
    }
    var script = document.createElement("script");
    script.id = "katexJs";
    script.src = "https://unpkg.com/katex@0.16.11/dist/katex.min.js";
    script.async = true;
    script.onload = function () {
      var auto = document.createElement("script");
      auto.src = "https://unpkg.com/katex@0.16.11/dist/contrib/auto-render.min.js";
      auto.onload = tryRender;
      document.head.appendChild(auto);
    };
    document.head.appendChild(script);
  }

  function post(route) {
    var slug = route.params.slug;
    var p = S.getPost(slug);
    if (!p) return notFound();
    var r = MD.render(p.body);
    var idx = S.posts.indexOf(p);
    var newer = idx > 0 ? S.posts[idx - 1] : null;
    var older = idx < S.posts.length - 1 ? S.posts[idx + 1] : null;
    var related = S.relatedPosts(p, 3);
    var liked = !!S.storageGet("wakaba-likes", {})[p.slug];

    var tocLinks = r.toc
      .map(function (t) {
        return (
          '<a href="javascript:void(0)" data-scroll-to="' +
          t.id +
          '" class="' +
          (t.level === 3 ? "lv3" : "") +
          '">' +
          esc(t.text) +
          "</a>"
        );
      })
      .join("");

    var tocDesktop = r.toc.length
      ? '<aside class="article-toc" aria-label="文章目录">' +
        "<h4>" +
        icon("layers") +
        "目录</h4>" +
        '<nav class="toc-list">' +
        tocLinks +
        "</nav></aside>"
      : "";

    var tocMobile = r.toc.length
      ? '<details class="toc-mobile"><summary>' +
        icon("layers") +
        "目录 · " +
        r.toc.length +
        ' 节<span class="chev">' +
        icon("chevron-down") +
        "</span></summary>" +
        '<nav class="toc-list">' +
        tocLinks +
        "</nav></details>"
      : "";

    var commentsCfg = cfg.comments || {};
    var commentsHtml = "";
    if (commentsCfg.enabled && commentsCfg.provider === "giscus") {
      commentsHtml =
        '<div class="comments-block" id="comments">' +
        '<div class="comments-head">' +
        icon("message") +
        "<h3>评论</h3>" +
        '<span class="chip chip-gold">GitHub 登录后发言</span></div>' +
        '<div class="giscus-host" id="giscusHost" data-giscus-term="' +
        esc(p.slug) +
        '"></div>' +
        '<p class="comment-hint">' +
        icon("info") +
        "评论由 GitHub Discussions 提供，使用 GitHub 账号登录后即可发言与回复。</p>" +
        "</div>";
    }

    return (
      '<article class="post-page">' +
      /* banner */
      '<header class="article-banner' +
      (p.cover ? " has-cover" : "") +
      '">' +
      (p.cover
        ? '<div class="article-banner-bg" style="background-image:url(\'' + esc(p.cover) + '\')" aria-hidden="true"></div>'
        : "") +
      '<div class="article-banner-mark" aria-hidden="true">' +
      icon(p._group.icon) +
      "</div>" +
      '<div class="container">' +
      crumbs([
        { label: "首页", href: "#/" },
        { label: p._group.name, href: "#/posts?category=" + p._group.key },
        { label: p.title },
      ]) +
      "<h1>" +
      esc(p.title) +
      "</h1>" +
      '<div class="article-meta">' +
      '<span>' +
      icon("calendar") +
      S.formatDate(p.date) +
      "</span>" +
      '<span>' +
      icon("clock") +
      "约 " +
      p._minutes +
      " 分钟读完</span>" +
      '<span>' +
      icon("edit") +
      p._words +
      " 字</span>" +
      '<a href="#/posts?category=' +
      p.category +
      '" style="display:inline-flex;align-items:center;gap:6px">' +
      icon("folder") +
      esc(p._path) +
      "</a>" +
      "</div>" +
      '<div class="article-tags">' +
      (p.tags || [])
        .map(function (t) {
          return (
            '<a href="#/posts?tag=' +
            encodeURIComponent(t) +
            '">#' +
            esc(t) +
            "</a>"
          );
        })
        .join("") +
      "</div>" +
      "</div>" +
      "</header>" +
      /* body */
      '<div class="container article-wrap">' +
      '<div class="article-grid' +
      (r.toc.length ? "" : " no-toc") +
      '">' +
      '<div class="article-card">' +
      '<div class="article-tools">' +
      '<span class="article-tools-left">' +
      icon("book") +
      "正文" +
      (p.updated ? " · 更新于 " + S.formatDate(p.updated, "mono") : "") +
      "</span>" +
      '<div class="article-tools-right">' +
      '<button class="tool-btn text-btn" type="button" data-action="font-dec" title="减小字号" aria-label="减小字号">A-</button>' +
      '<button class="tool-btn text-btn" type="button" data-action="font-inc" title="增大字号" aria-label="增大字号">A+</button>' +
      '<button class="tool-btn" type="button" data-action="copy-link" title="复制本文链接">' +
      icon("link") +
      "<span>复制链接</span></button>" +
      "</div>" +
      "</div>" +
      tocMobile +
      '<div class="prose" id="articleProse">' +
      r.html +
      "</div>" +
      '<div class="article-end">' +
      '<div class="article-end-tags"><span class="label">标签</span>' +
      (p.tags || [])
        .map(function (t) {
          return (
            '<a class="chip chip-tag" href="#/posts?tag=' +
            encodeURIComponent(t) +
            '">#' +
            esc(t) +
            "</a>"
          );
        })
        .join("") +
      "</div>" +
      '<div class="article-actions">' +
      '<button class="action-btn' +
      (liked ? " is-liked" : "") +
      '" type="button" data-action="like-post" data-slug="' +
      p.slug +
      '" aria-pressed="' +
      (liked ? "true" : "false") +
      '">' +
      icon("heart") +
      '<span class="like-label">' +
      (liked ? "已喜欢" : "喜欢") +
      '</span><span class="like-count">' +
      (p.likes + (liked ? 1 : 0)) +
      "</span></button>" +
      '<button class="action-btn" type="button" data-action="copy-link">' +
      icon("copy") +
      "<span>复制链接</span></button>" +
      '<button class="action-btn" type="button" data-action="share-post" data-title="' +
      esc(p.title) +
      '">' +
      icon("share") +
      "<span>分享</span></button>" +
      '<span class="article-updated">最后更新于 ' +
      S.formatDate(p.updated || p.date, "mono") +
      "</span>" +
      "</div>" +
      '<div class="author-box">' +
      '<img src="assets/img/avatar.webp" alt="' +
      esc(cfg.site.author) +
      '" width="58" height="58">' +
      "<div><b>" +
      esc(cfg.site.author) +
      "</b><p>" +
      esc(cfg.site.authorBio) +
      " · 写算法，也写一些别的。</p></div>" +
      '<a class="btn btn-soft btn-sm" href="#/about">关于我</a>' +
      "</div>" +
      commentsHtml +
      "</div>" +
      "</div>" +
      tocDesktop +
      "</div>" +
      /* prev / next */
      '<div class="post-nav">' +
      (newer
        ? '<a class="prev" href="#/post/' +
          newer.slug +
          '"><span>' +
          icon("arrow-left") +
          "上一篇</span><b>" +
          esc(newer.title) +
          "</b></a>"
        : '<div class="post-nav-ghost">' + icon("leaf") + "已经是最新一篇了</div>") +
      (older
        ? '<a class="next" href="#/post/' +
          older.slug +
          '"><span>下一篇' +
          icon("arrow-right") +
          "</span><b>" +
          esc(older.title) +
          "</b></a>"
        : '<div class="post-nav-ghost">' + icon("leaf") + "已经是最早一篇了</div>") +
      "</div>" +
      "</div>" +
      /* related */
      (related.length
        ? '<section class="related"><div class="related-head">' +
          icon("sparkles") +
          "<h3>你可能还想读</h3></div>" +
          '<div class="related-grid">' +
          related
            .map(function (rp) {
              return (
                '<a class="related-card" href="#/post/' +
                rp.slug +
                '">' +
                coverHtml(rp._cat, "", postCover(rp)) +
                "<b>" +
                esc(rp.title) +
                "</b>" +
                "<span>" +
                S.formatDate(rp.date, "mono") +
                " · " +
                rp._minutes +
                " 分钟 · " +
                esc(rp._group.name) +
                "</span></a>"
              );
            })
            .join("") +
          "</div></section>"
        : "") +
      "</article>"
    );
  }

  /* ---------- giscus 评论（按文章 slug 映射，滚动到附近再加载） ---------- */
  var giscusObserver = null;
  var giscusLoadedTerm = null;

  function giscusTheme() {
    return document.documentElement.getAttribute("data-theme") === "dark" ? "transparent_dark" : "light";
  }

  function loadGiscus(host) {
    var term = host.getAttribute("data-giscus-term") || "";
    if (giscusLoadedTerm === term) return;
    giscusLoadedTerm = term;
    var g = (cfg.comments && cfg.comments.giscus) || {};
    host.innerHTML = "";
    var s = document.createElement("script");
    s.src = "https://giscus.app/client.js";
    s.async = true;
    s.crossOrigin = "anonymous";
    s.setAttribute("data-repo", g.repo || "");
    s.setAttribute("data-repo-id", g.repoId || "");
    s.setAttribute("data-category", g.category || "");
    s.setAttribute("data-category-id", g.categoryId || "");
    s.setAttribute("data-mapping", g.mapping || "specific");
    s.setAttribute("data-term", term);
    s.setAttribute("data-strict", g.strict || "0");
    s.setAttribute("data-reactions-enabled", g.reactionsEnabled || "1");
    s.setAttribute("data-emit-metadata", "0");
    s.setAttribute("data-input-position", g.inputPosition || "bottom");
    s.setAttribute("data-theme", giscusTheme());
    s.setAttribute("data-lang", g.lang || "zh-CN");
    host.appendChild(s);
  }

  function initGiscus() {
    if (giscusObserver) {
      giscusObserver.disconnect();
      giscusObserver = null;
    }
    giscusLoadedTerm = null;
    var commentsCfg = cfg.comments || {};
    if (!commentsCfg.enabled || commentsCfg.provider !== "giscus") return;
    var host = document.getElementById("giscusHost");
    if (!host) return;
    if (!("IntersectionObserver" in window)) {
      loadGiscus(host);
      return;
    }
    giscusObserver = new IntersectionObserver(
      function (entries) {
        for (var i = 0; i < entries.length; i++) {
          if (entries[i].isIntersecting) {
            giscusObserver.disconnect();
            giscusObserver = null;
            loadGiscus(host);
            break;
          }
        }
      },
      { rootMargin: "500px 0px" }
    );
    giscusObserver.observe(host);
  }

  function mountPost(route) {
    var p = S.getPost(route.params.slug);
    if (!p) return;
    if (p.math) {
      katexLoad(function () {
        var el = document.getElementById("articleProse");
        if (!el) return;
        try {
          window.renderMathInElement(el, {
            delimiters: [
              { left: "$$", right: "$$", display: true },
              { left: "$", right: "$", display: false },
              { left: "\\(", right: "\\)", display: false },
            ],
            throwOnError: false,
            ignoredTags: ["script", "noscript", "style", "textarea", "pre", "code"],
          });
        } catch (e) {}
      });
    }
    initGiscus();
  }

  /* =======================================================
     归档
     ======================================================= */
  function archives() {
    /* heatmap: 过去 52 周 */
    var today = new Date();
    today.setHours(0, 0, 0, 0);
    var start = new Date(today);
    start.setDate(start.getDate() - 364);
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7)); // 周一为一周开始

    var counts = {};
    S.posts.forEach(function (p) {
      counts[p.date] = (counts[p.date] || 0) + 1;
    });

    var weeks = [];
    var cursor = new Date(start);
    while (cursor <= today) {
      var col = [];
      for (var d = 0; d < 7; d++) {
        var iso = S.toISO(cursor);
        col.push(iso);
        cursor.setDate(cursor.getDate() + 1);
      }
      weeks.push(col);
    }
    var monthLabels = [];
    var lastMonth = -1;
    var lastLabelWeek = -10;
    weeks.forEach(function (col, wi) {
      var first = S.parseDate(col[0]);
      var m = first.getMonth();
      if (m !== lastMonth) {
        if (wi - lastLabelWeek >= 2) {
          monthLabels.push(m + 1 + "月");
          lastLabelWeek = wi;
        } else {
          monthLabels.push("");
        }
        lastMonth = m;
      } else {
        monthLabels.push("");
      }
    });

    var hmHtml = "";
    weeks.forEach(function (col) {
      col.forEach(function (iso) {
        var c = counts[iso] || 0;
        var lv = c >= 3 ? 4 : c === 2 ? 3 : c === 1 ? 2 : 0;
        hmHtml +=
          '<span class="hm-cell' +
          (lv ? " l" + lv : "") +
          '" title="' +
          iso +
          " · " +
          c +
          ' 篇"></span>';
      });
    });

    var years = {};
    S.posts.forEach(function (p) {
      var y = p.date.slice(0, 4);
      (years[y] = years[y] || []).push(p);
    });
    var yearKeys = Object.keys(years).sort(function (a, b) {
      return b - a;
    });

    var timeline = yearKeys
      .map(function (y) {
        var items = years[y]
          .slice()
          .sort(function (a, b) {
            return a.date < b.date ? 1 : -1;
          })
          .map(function (p) {
            return (
              '<a class="tl-item" href="#/post/' +
              p.slug +
              '">' +
              '<span class="tl-date">' +
              p.date.slice(5) +
              "</span>" +
              '<span class="tl-title">' +
              esc(p.title) +
              "</span>" +
              '<span class="tl-cat">' +
              esc(p._cat.name) +
              "</span></a>"
            );
          })
          .join("");
        return (
          '<h2 class="tl-year">' +
          y +
          "<span>" +
          years[y].length +
          " 篇</span></h2>" +
          items
        );
      })
      .join("");

    var weekCount = weeks.length;

    return (
      pageHero({
        crumbs: [{ label: "首页", href: "#/" }, { label: "归档" }],
        icon: "archive",
        title: "归档",
        desc: "时间会记得每一片叶子落下的声音。",
      }) +
      '<div class="container">' +
      '<section class="heatmap-card reveal">' +
      '<div class="heatmap-head"><h3>' +
      icon("calendar") +
      "写作热力图</h3><span class=\"sub\">过去一年 · 共 " +
      S.posts.length +
      " 篇 · " +
      S.formatWords(S.totalWords()) +
      " 字</span></div>" +
      '<div class="heatmap-scroll">' +
      '<div class="heatmap-months" style="grid-template-columns:repeat(' +
      weekCount +
      ',16px)">' +
      monthLabels
        .map(function (m) {
          return "<span>" + m + "</span>";
        })
        .join("") +
      "</div>" +
      '<div class="heatmap" style="grid-template-columns:repeat(' +
      weekCount +
      ',12px)">' +
      hmHtml +
      "</div>" +
      "</div>" +
      '<div class="heatmap-legend">少' +
      '<span class="hm-cell"></span><span class="hm-cell l1"></span><span class="hm-cell l2"></span><span class="hm-cell l3"></span><span class="hm-cell l4"></span>多</div>' +
      "</section>" +
      '<div class="timeline">' +
      timeline +
      "</div>" +
      "</div>"
    );
  }

  /* =======================================================
     分类
     ======================================================= */
  function categories() {
    var cards = cfg.categories
      .map(function (g) {
        var total = S.groupCount(g.key);
        var subs = (g.children || [])
          .map(function (c) {
            return (
              '<a class="cat-sub" href="#/posts?category=' +
              c.key +
              '">' +
              esc(c.name) +
              "<b>" +
              S.categoryCount(c.key) +
              "</b></a>"
            );
          })
          .join("");
        var latest = S.postsInGroup(g.key)
          .slice(0, 3)
          .map(function (p) {
            return (
              '<a class="cat-post" href="#/post/' +
              p.slug +
              '">' +
              esc(p.title) +
              '<span class="date">' +
              S.formatDate(p.date, "short") +
              "</span></a>"
            );
          })
          .join("");
        return (
          '<article class="cat-card reveal" style="' +
          toneStyle(g) +
          '">' +
          '<div class="cat-head">' +
          '<span class="cat-icon">' +
          icon(g.icon) +
          "</span>" +
          "<div><h2 class=\"cat-name\">" +
          esc(g.name) +
          '</h2><span class="cat-en">' +
          esc(g.en) +
          "</span></div>" +
          "</div>" +
          '<p class="cat-desc">' +
          esc(g.desc) +
          "</p>" +
          (subs ? '<div class="cat-subs">' + subs + "</div>" : "") +
          '<div class="cat-posts">' +
          latest +
          "</div>" +
          '<div class="cat-foot"><span class="total"><b>' +
          total +
          "</b>篇文章</span>" +
          '<a class="section-link" href="#/posts?category=' +
          g.key +
          '">查看全部' +
          icon("arrow-right", "icon-arrow") +
          "</a></div>" +
          "</article>"
        );
      })
      .join("");

    return (
      pageHero({
        crumbs: [{ label: "首页", href: "#/" }, { label: "分类" }],
        icon: "grid",
        title: "分类",
        desc: "按主题整理的全部内容，点击卡片或子分类查看对应文章。",
      }) +
      '<div class="container"><div class="cat-grid">' +
      cards +
      "</div></div>"
    );
  }

  /* =======================================================
     标签
     ======================================================= */
  function tags() {
    var tags = S.allTags();
    var max = tags.reduce(function (m, t) {
      return Math.max(m, t.count);
    }, 1);
    var html = tags
      .map(function (t) {
        var scale = (0.95 + ((t.count - 1) / Math.max(1, max - 1)) * 0.65).toFixed(2);
        return (
          '<a class="tag-big" style="--s:' +
          scale +
          '" href="#/posts?tag=' +
          encodeURIComponent(t.name) +
          '">' +
          esc(t.name) +
          "<sup>" +
          t.count +
          "</sup></a>"
        );
      })
      .join("");

    return (
      pageHero({
        crumbs: [{ label: "首页", href: "#/" }, { label: "标签" }],
        icon: "tag",
        title: "标签",
        desc: "像叶子上的脉络，标签把散落的文章连在一起。",
        extra:
          '<div class="page-hero-tags"><span class="chip chip-cat">共 ' +
          tags.length +
          ' 个标签</span><span class="chip chip-gold">' +
          S.posts.length +
          " 篇文章</span></div>",
      }) +
      '<div class="container"><div class="tag-cloud-big">' +
      html +
      "</div></div>"
    );
  }

  /* =======================================================
     404
     ======================================================= */
  function notFound() {
    return (
      '<section class="nf">' +
      '<div class="nf-bg" aria-hidden="true"></div>' +
      '<div class="nf-inner">' +
      '<span class="nf-leaf">' +
      icon("leaf") +
      "</span>" +
      '<div class="nf-code">404</div>' +
      "<h1>这片叶子被风吹走了</h1>" +
      "<p>你要找的页面不存在，或者它已经被移到了别的地方。<br>不如回到首页，或者随便读一篇文章？</p>" +
      '<div class="nf-actions">' +
      '<a class="btn btn-primary" href="#/">' +
      icon("home") +
      "回到首页</a>" +
      '<button class="btn btn-outline" type="button" data-action="random-post">' +
      icon("shuffle") +
      "随机漫步</button>" +
      '<button class="btn btn-outline" type="button" data-action="open-search">' +
      icon("search") +
      "搜索文章</button>" +
      "</div>" +
      "</div>" +
      "</section>"
    );
  }

  window.Views = {
    home: home,
    posts: posts,
    post: post,
    archives: archives,
    categories: categories,
    tags: tags,
    notFound: notFound,
    helpers: {
      pageHero: pageHero,
      crumbs: crumbs,
      postCard: postCard,
      coverHtml: coverHtml,
      toneStyle: toneStyle,
      catChip: catChip,
      widgetProfile: widgetProfile,
      widgetCategories: widgetCategories,
      widgetTags: widgetTags,
    },
    mount: {
      home: mountHome,
      posts: mountPosts,
      post: mountPost,
    },
  };
})();
