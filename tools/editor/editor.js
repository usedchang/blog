/* =========================================================
   若叶手记 · 本地写作台 editor.js
   ========================================================= */
(function () {
  "use strict";

  var $ = function (id) {
    return document.getElementById(id);
  };

  var AUTOSAVE_KEY = "wakaba-editor-draft-v1";

  var state = {
    posts: [],
    categories: [],
    tags: [],
    site: {},
    git: { isRepo: false },
    current: null,
    originalSlug: null,
    dirty: false,
    tab: "all",
    search: "",
    listCat: "",
    saving: false,
    uploadTarget: null,
    lastAutoAt: 0,
    backups: [],
  };

  var el = {};

  /* ---------- 基础工具 ---------- */
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function pad2(n) {
    return (n < 10 ? "0" : "") + n;
  }

  function todayISO() {
    var d = new Date();
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }

  function fmtNow() {
    var d = new Date();
    return todayISO() + " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes());
  }

  function fmtTime(ts) {
    var d = new Date(ts);
    return pad2(d.getHours()) + ":" + pad2(d.getMinutes());
  }

  function fmtSize(n) {
    n = Number(n) || 0;
    if (n < 1024) return n + " B";
    if (n < 1024 * 1024) return (n / 1024).toFixed(n < 10240 ? 1 : 0) + " KB";
    return (n / 1024 / 1024).toFixed(1) + " MB";
  }

  function toast(msg, type) {
    var t = document.createElement("div");
    t.className = "ed-toast" + (type === "warn" ? " is-warn" : "");
    t.textContent = msg;
    el.toastStack.appendChild(t);
    setTimeout(function () {
      t.classList.add("is-out");
      setTimeout(function () {
        t.remove();
      }, 320);
    }, 2600);
  }

  function apiGet(path) {
    return fetch(path, { cache: "no-store" }).then(function (r) {
      return r.json();
    });
  }

  function apiPost(path, data) {
    return fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data || {}),
    }).then(function (r) {
      return r
        .json()
        .catch(function () {
          return { ok: false, error: "服务器返回了无法解析的内容（HTTP " + r.status + "）" };
        });
    });
  }

  function copyText(text) {
    var fallback = function () {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.top = "-1000px";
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

  /* ---------- 分类 ---------- */
  function groupOf(catKey) {
    for (var i = 0; i < state.categories.length; i++) {
      var g = state.categories[i];
      if (g.key === catKey) return g.key;
      var ch = g.children || [];
      for (var j = 0; j < ch.length; j++) {
        if (ch[j].key === catKey) return g.key;
      }
    }
    return "";
  }

  function catLabel(key) {
    for (var i = 0; i < state.categories.length; i++) {
      var g = state.categories[i];
      if (g.key === key) return g.name;
      var ch = g.children || [];
      for (var j = 0; j < ch.length; j++) {
        if (ch[j].key === key) return g.name + " · " + ch[j].name;
      }
    }
    return key || "未分类";
  }

  function validCat(key) {
    if (!key) return false;
    for (var i = 0; i < state.categories.length; i++) {
      var g = state.categories[i];
      if (g.key === key) return true;
      var ch = g.children || [];
      for (var j = 0; j < ch.length; j++) {
        if (ch[j].key === key) return true;
      }
    }
    return false;
  }

  function firstLeafCategory() {
    for (var i = 0; i < state.categories.length; i++) {
      var g = state.categories[i];
      if (g.children && g.children.length) return g.children[0].key;
      if (g.key) return g.key;
    }
    return "essay";
  }

  function renderCategoryOptions() {
    var html = "";
    state.categories.forEach(function (g) {
      var ch = g.children || [];
      if (ch.length) {
        html += '<option value="' + esc(g.key) + '">' + esc(g.name + "（整类）") + "</option>";
        html += '<optgroup label="' + esc(g.name) + '">';
        ch.forEach(function (c) {
          html += '<option value="' + esc(c.key) + '">' + esc(g.name + " · " + c.name) + "</option>";
        });
        html += "</optgroup>";
      } else {
        html += '<option value="' + esc(g.key) + '">' + esc(g.name) + "</option>";
      }
    });
    el.fCategory.innerHTML = html;

    var opts = '<option value="">全部分类</option>';
    state.categories.forEach(function (g) {
      opts += '<option value="' + esc(g.key) + '">' + esc(g.name) + "</option>";
    });
    el.listCat.innerHTML = opts;
    el.listCat.value = state.listCat || "";
  }

  /* ---------- 列表 ---------- */
  function sortedPosts() {
    return state.posts.slice().sort(function (a, b) {
      var da = a.date || "";
      var db = b.date || "";
      if (da === db) return String(a.title).localeCompare(String(b.title), "zh");
      return da < db ? 1 : -1;
    });
  }

  function bodyWords(p) {
    try {
      if (window.WakabaMD) return window.WakabaMD.countWords(p.body || "");
    } catch (e) {}
    return String(p.body || "").length;
  }

  function renderList() {
    var all = sortedPosts();
    var pub = all.filter(function (p) {
      return !p.draft;
    });
    var drafts = all.filter(function (p) {
      return !!p.draft;
    });
    el.cntAll.textContent = all.length;
    el.cntPub.textContent = pub.length;
    el.cntDraft.textContent = drafts.length;

    var list = state.tab === "published" ? pub : state.tab === "draft" ? drafts : all;
    if (state.listCat) {
      list = list.filter(function (p) {
        return groupOf(p.category) === state.listCat;
      });
    }
    var kw = state.search.trim().toLowerCase();
    if (kw) {
      list = list.filter(function (p) {
        return (
          String(p.title || "").toLowerCase().indexOf(kw) !== -1 ||
          (p.tags || []).join(" ").toLowerCase().indexOf(kw) !== -1 ||
          String(p.slug || "").toLowerCase().indexOf(kw) !== -1 ||
          String(p.body || "").toLowerCase().indexOf(kw) !== -1
        );
      });
    }

    if (!list.length) {
      el.postList.innerHTML =
        '<div class="ed-empty-list">' + (kw || state.listCat ? "没有匹配的文章" : "还没有文章<br>点右上角「新建」开始吧") + "</div>";
      return;
    }

    var cur = state.current ? state.current.slug : null;
    el.postList.innerHTML = list
      .map(function (p) {
        var active = cur && p.slug === cur && state.originalSlug === p.slug;
        var words = bodyWords(p);
        return (
          '<button type="button" class="ed-item' +
          (active ? " is-active" : "") +
          '" data-slug="' +
          esc(p.slug) +
          '">' +
          "<b>" +
          esc(p.title || "（未命名）") +
          "</b>" +
          '<div class="ed-item-meta">' +
          "<span>" +
          esc(p.date || "") +
          "</span><span>" +
          esc(catLabel(p.category)) +
          "</span>" +
          (p.pinned ? '<span class="ed-badge pin">置顶</span>' : "") +
          (p.draft ? '<span class="ed-badge draft">草稿</span>' : "") +
          "</div>" +
          '<div class="ed-item-sub">' +
          "<span>" +
          words +
          " 字</span><span>" +
          esc(p.slug || "") +
          "</span></div>" +
          "</button>"
        );
      })
      .join("");
  }

  function renderGitBadge() {
    var g = state.git || {};
    var badge = el.gitBadge;
    badge.classList.remove("is-dirty", "is-warn");
    if (!g.isRepo) {
      badge.classList.add("is-warn");
      badge.textContent = "未初始化 Git 仓库";
      badge.title = "当前目录不是 Git 仓库，点击「发布到 GitHub」查看初始化步骤";
      return;
    }
    if (g.changes || g.ahead) {
      badge.classList.add("is-dirty");
      var parts = [];
      if (g.changes) parts.push(g.changes + " 处改动");
      if (g.ahead) parts.push(g.ahead + " 个提交待推送");
      badge.textContent = g.branch + " · " + parts.join(" · ");
    } else {
      badge.textContent = g.branch + " · 已同步";
    }
    badge.title =
      "分支：" +
      (g.branch || "—") +
      "\n远程：" +
      (g.remote || "未配置 origin") +
      "\n最近提交：" +
      (g.lastCommit || "—");
  }

  /* ---------- 状态栏 ---------- */
  function updateStatusBar() {
    var saveEl = el.stSave;
    if (!saveEl) return;
    saveEl.classList.toggle("is-dirty", !!state.dirty);
    if (state.dirty) {
      saveEl.innerHTML = "<i></i>未保存" + (state.lastAutoAt ? " · 已暂存 " + fmtTime(state.lastAutoAt) : "");
    } else {
      saveEl.innerHTML = "<i></i>已保存";
    }
    if (el.stAuto) {
      el.stAuto.textContent = state.lastAutoAt ? "自动暂存：" + fmtTime(state.lastAutoAt) : "自动暂存：未触发";
    }
  }

  function updateCounts() {
    var body = el.fBody.value || "";
    var words = window.WakabaMD ? window.WakabaMD.countWords(body) : body.length;
    var mins = Math.max(1, Math.ceil(words / 300));
    var lines = body ? body.split("\n").length : 0;
    el.mdStat.textContent = words + " 字 · 约 " + mins + " 分钟";
    if (el.stCount) el.stCount.textContent = lines + " 行 · " + words + " 字 · 约 " + mins + " 分钟";
  }

  function updateCursorInfo() {
    var ta = el.fBody;
    if (!ta || !el.stCursor) return;
    var pos = ta.selectionStart || 0;
    var before = ta.value.slice(0, pos);
    var lines = before.split("\n");
    var ln = lines.length;
    var col = lines[lines.length - 1].length + 1;
    var selLen = Math.abs((ta.selectionEnd || 0) - pos);
    el.stCursor.textContent = "Ln " + ln + ", Col " + col + (selLen ? " · 选中 " + selLen + " 字符" : "");
  }

  /* ---------- 本地自动暂存（防丢稿） ---------- */
  var autosaveTimer = null;

  function readDraft() {
    try {
      var raw = localStorage.getItem(AUTOSAVE_KEY);
      if (!raw) return null;
      var d = JSON.parse(raw);
      if (!d || !d.post) return null;
      return d;
    } catch (e) {
      return null;
    }
  }

  function clearDraft() {
    try {
      localStorage.removeItem(AUTOSAVE_KEY);
    } catch (e) {}
    state.lastAutoAt = 0;
    updateStatusBar();
  }

  function writeDraftNow() {
    if (!state.current || !state.dirty) return;
    syncFromForm();
    try {
      localStorage.setItem(
        AUTOSAVE_KEY,
        JSON.stringify({
          originalSlug: state.originalSlug,
          post: state.current,
          savedAt: Date.now(),
        })
      );
      state.lastAutoAt = Date.now();
      updateStatusBar();
    } catch (e) {}
  }

  function scheduleAutosave() {
    clearTimeout(autosaveTimer);
    autosaveTimer = setTimeout(writeDraftNow, 700);
  }

  function offerDraftRestore() {
    var draft = readDraft();
    if (!draft) return;
    var serverPost = null;
    if (draft.originalSlug) {
      for (var i = 0; i < state.posts.length; i++) {
        if (state.posts[i].slug === draft.originalSlug) {
          serverPost = state.posts[i];
          break;
        }
      }
    }
    // 草稿与服务端完全一致时直接忽略
    if (serverPost && !draft.originalSlug === false) {
      var same = true;
      var keys = ["title", "slug", "date", "excerpt", "category", "tags", "likes", "cover", "pinned", "math", "draft", "body"];
      for (var k = 0; k < keys.length; k++) {
        var a = JSON.stringify(serverPost[keys[k]] == null ? (keys[k] === "tags" ? [] : keys[k] === "likes" ? 0 : "") : serverPost[keys[k]]);
        var b = JSON.stringify(draft.post[keys[k]] == null ? (keys[k] === "tags" ? [] : keys[k] === "likes" ? 0 : "") : draft.post[keys[k]]);
        if (a !== b) {
          same = false;
          break;
        }
      }
      if (same) {
        clearDraft();
        return;
      }
    }
    var when = draft.savedAt ? new Date(draft.savedAt).toLocaleString("zh-CN", { hour12: false }) : "上次";
    var title = (draft.post && draft.post.title) || "（未命名草稿）";
    openModal({
      title: "发现未保存的草稿",
      body:
        '<p class="ed-modal-text">上次编辑《' +
        esc(title) +
        "》时有改动还没保存（" +
        esc(when) +
        "），要先恢复它吗？</p>" +
        '<p class="ed-modal-note">恢复后表单会回到上次编辑时的内容，记得按 Ctrl+S 保存；选择丢弃则忽略这份本地暂存。</p>',
      foot:
        '<button class="ed-btn" type="button" data-modal="discard">丢弃草稿</button>' +
        '<button class="ed-btn ed-btn-primary" type="button" data-modal="restore">恢复草稿</button>',
    });
    el.modalFoot.querySelector('[data-modal="discard"]').onclick = function () {
      clearDraft();
      closeModal();
    };
    el.modalFoot.querySelector('[data-modal="restore"]').onclick = function () {
      closeModal();
      var p = draft.post;
      var exists = false;
      for (var i = 0; i < state.posts.length; i++) {
        if (draft.originalSlug && state.posts[i].slug === draft.originalSlug) exists = true;
      }
      state.originalSlug = exists ? draft.originalSlug : null;
      state.current = JSON.parse(JSON.stringify(p));
      state.dirty = true;
      state.lastAutoAt = draft.savedAt || Date.now();
      fillForm(state.current);
      setDirtyUI(true);
      renderList();
      updateStatusBar();
      toast("已恢复草稿，记得 Ctrl+S 保存");
    };
  }

  /* ---------- 表单 ---------- */
  function updateCoverPreview() {
    var path = el.fCover.value.trim();
    if (!path) {
      el.coverPreview.innerHTML = "<span>无封面</span>";
      return;
    }
    el.coverPreview.innerHTML =
      '<img src="/preview/' + esc(path) + '" alt="封面预览" onerror="this.parentNode.innerHTML=\'<span>图片无法加载</span>\'">';
  }

  function updatePreviewLink() {
    var slug = el.fSlug.value.trim().toLowerCase();
    if (slug) {
      el.previewLink.href = "/preview/index.html#/post/" + encodeURIComponent(slug);
      el.previewLink.style.opacity = "";
    } else {
      el.previewLink.href = "/preview/index.html";
    }
    el.previewLink.title = el.fDraft.checked ? "草稿不会出现在站点中，取消草稿并保存后可预览" : "在新标签页打开站点中的这篇文章";
  }

  var previewTimer = null;

  function renderPreviewNow() {
    if (!state.current) {
      el.previewBody.innerHTML = "";
      el.previewMeta.innerHTML = "";
      return;
    }
    var md = el.fBody.value || "";
    var res = window.WakabaMD.render(md);
    el.previewBody.innerHTML = res.html || '<p style="color:var(--muted)">还没有正文内容，左侧写点什么吧。</p>';
    Array.prototype.forEach.call(el.previewBody.querySelectorAll("img"), function (img) {
      var src = img.getAttribute("src") || "";
      if (src && !/^(https?:|data:|\/)/i.test(src)) {
        img.setAttribute("src", "/preview/" + src.replace(/^\.?\//, ""));
      }
    });

    var title = el.fTitle.value.trim() || "（未填写标题）";
    var excerpt = el.fExcerpt.value.trim();
    var tags = parseTags(el.fTags.value);
    var chips = '<span class="pm-tag">' + esc(catLabel(el.fCategory.value)) + "</span>";
    if (el.fDate.value) chips += '<span class="pm-tag">' + esc(el.fDate.value) + "</span>";
    if (el.fDraft.checked) chips += '<span class="pm-tag" style="background:var(--gold-soft);color:var(--gold-deep)">草稿</span>';
    if (el.fPinned.checked) chips += '<span class="pm-tag">置顶</span>';
    tags.forEach(function (t) {
      chips += '<span class="pm-tag">#' + esc(t) + "</span>";
    });
    el.previewMeta.innerHTML =
      "<h1>" + esc(title) + "</h1>" + (excerpt ? "<p>" + esc(excerpt) + "</p>" : "") + '<div class="pm-tags">' + chips + "</div>";
  }

  function updatePreview() {
    clearTimeout(previewTimer);
    previewTimer = setTimeout(function () {
      renderPreviewNow();
      updateCounts();
    }, 140);
  }

  function parseTags(str) {
    var out = [];
    String(str || "")
      .split(/[,，、]/)
      .forEach(function (t) {
        t = t.trim();
        if (t && out.indexOf(t) === -1) out.push(t);
      });
    return out;
  }

  function fillForm(p) {
    el.fTitle.value = p.title || "";
    el.fSlug.value = p.slug || "";
    el.fDate.value = p.date || todayISO();
    el.fExcerpt.value = p.excerpt || "";
    el.fCategory.value = p.category || firstLeafCategory();
    el.fTags.value = (p.tags || []).join(", ");
    el.fLikes.value = p.likes || 0;
    el.fCover.value = p.cover || "";
    el.fPinned.checked = !!p.pinned;
    el.fMath.checked = !!p.math;
    el.fDraft.checked = !!p.draft;
    el.fBody.value = p.body || "";
    updateCoverPreview();
    updateCounts();
    renderPreviewNow();
    updatePreviewLink();
    updateCursorInfo();
    updateStatusBar();
  }

  function syncFromForm() {
    if (!state.current) return;
    var c = state.current;
    c.title = el.fTitle.value.trim();
    c.slug = el.fSlug.value.trim().toLowerCase();
    c.date = el.fDate.value;
    c.excerpt = el.fExcerpt.value.trim();
    c.category = el.fCategory.value;
    c.tags = parseTags(el.fTags.value);
    c.likes = Math.max(0, parseInt(el.fLikes.value, 10) || 0);
    c.cover = el.fCover.value.trim();
    c.pinned = el.fPinned.checked;
    c.math = el.fMath.checked;
    c.draft = el.fDraft.checked;
    c.body = el.fBody.value;
  }

  function setDirtyUI(on) {
    el.dirtyFlag.classList.toggle("is-on", !!on);
  }

  function markDirty() {
    if (!state.current) return;
    state.dirty = true;
    setDirtyUI(true);
    updateStatusBar();
    scheduleAutosave();
  }

  /* ---------- 选择 / 新建 ---------- */
  function selectPost(slug, opts) {
    var p = null;
    for (var i = 0; i < state.posts.length; i++) {
      if (state.posts[i].slug === slug) {
        p = state.posts[i];
        break;
      }
    }
    if (!p) return;
    clearTimeout(autosaveTimer);
    state.current = JSON.parse(JSON.stringify(p));
    state.originalSlug = p.slug;
    state.dirty = false;
    if (!(opts && opts.keepDraft)) clearDraft();
    setDirtyUI(false);
    fillForm(state.current);
    renderList();
    el.editorPane.scrollTop = 0;
  }

  function guardDirty(action) {
    if (!state.dirty) {
      action();
      return;
    }
    confirmModal("放弃未保存的修改？", "当前文章有改动还没保存，继续操作会丢失这些修改（本地暂存也会被清掉）。", "放弃修改", action, true);
  }

  function newPost() {
    guardDirty(doNewPost);
  }

  function doNewPost() {
    clearTimeout(autosaveTimer);
    state.tab = "all";
    Array.prototype.forEach.call(el.listTabs.querySelectorAll("button"), function (b) {
      b.classList.toggle("is-active", b.getAttribute("data-tab") === "all");
    });
    state.current = {
      slug: "",
      title: "",
      excerpt: "",
      date: todayISO(),
      category: firstLeafCategory(),
      tags: [],
      cover: "",
      pinned: false,
      math: false,
      draft: true,
      likes: 0,
      body: "## 写在前面\n\n",
    };
    state.originalSlug = null;
    state.dirty = false;
    clearDraft();
    setDirtyUI(false);
    fillForm(state.current);
    renderList();
    el.fTitle.focus();
    toast("已新建草稿：填好标题和正文后按 Ctrl+S 保存");
  }

  function autoSlug() {
    var base = "post-" + (el.fDate.value || todayISO()).replace(/-/g, "");
    var chars = "abcdefghijklmnopqrstuvwxyz";
    for (var n = 0; n < 20; n++) {
      var suffix = "";
      for (var i = 0; i < 3; i++) suffix += chars.charAt(Math.floor(Math.random() * chars.length));
      var slug = base + "-" + suffix;
      var exists = state.posts.some(function (p) {
        return p.slug === slug;
      });
      if (!exists) return slug;
    }
    return base + "-" + Date.now().toString(36);
  }

  /* ---------- 保存 / 删除 ---------- */
  function savePost(opts) {
    opts = opts || {};
    if (state.saving || !state.current) return Promise.resolve(false);
    syncFromForm();
    var c = state.current;

    if (!c.title) {
      toast("请先填写标题", "warn");
      el.fTitle.focus();
      return Promise.resolve(false);
    }
    if (!c.slug) {
      c.slug = autoSlug();
      el.fSlug.value = c.slug;
    }
    if (!/^[a-z0-9][a-z0-9-]*$/.test(c.slug)) {
      toast("slug 只能包含小写字母、数字和短横线，且以字母或数字开头", "warn");
      el.fSlug.focus();
      return Promise.resolve(false);
    }
    if (!c.date) {
      toast("请选择发布日期", "warn");
      return Promise.resolve(false);
    }
    if (!c.excerpt) {
      c.excerpt = String(c.body || "")
        .replace(/```[\s\S]*?```|~~~[\s\S]*?~~~/g, " ")
        .replace(/[#>*`\-\[\]()!|~]/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 70);
      el.fExcerpt.value = c.excerpt;
    }

    state.saving = true;
    el.btnSave.disabled = true;
    return apiPost("/api/posts", { post: c, originalSlug: state.originalSlug })
      .then(function (res) {
        state.saving = false;
        el.btnSave.disabled = false;
        if (!res.ok) {
          toast(res.error || "保存失败", "warn");
          return false;
        }
        state.posts = res.posts || state.posts;
        state.git = res.git || state.git;
        state.current = JSON.parse(JSON.stringify(res.post));
        state.originalSlug = res.post.slug;
        state.dirty = false;
        clearDraft();
        setDirtyUI(false);
        renderGitBadge();
        renderList();
        updatePreviewLink();
        if (!opts.silent) toast("已保存 · posts.js 已更新");
        return true;
      })
      .catch(function (err) {
        state.saving = false;
        el.btnSave.disabled = false;
        toast("保存失败：" + (err.message || err), "warn");
        return false;
      });
  }

  function deleteCurrent() {
    if (!state.originalSlug) {
      if (state.posts.length) selectPost(sortedPosts()[0].slug);
      else doNewPost();
      return;
    }
    var title = state.current.title || "未命名";
    confirmModal(
      "删除这篇文章？",
      "《" + title + "》会从 posts.js 中移除。保存到本地后，还需要「发布到 GitHub」线上才会消失。",
      "删除",
      function () {
        apiPost("/api/delete", { slug: state.originalSlug }).then(function (res) {
          if (!res.ok) {
            toast(res.error || "删除失败", "warn");
            return;
          }
          state.posts = res.posts || [];
          state.git = res.git || state.git;
          renderGitBadge();
          toast("已删除 · 记得发布到 GitHub");
          state.originalSlug = null;
          state.current = null;
          state.dirty = false;
          clearDraft();
          setDirtyUI(false);
          if (state.posts.length) selectPost(sortedPosts()[0].slug);
          else doNewPost();
        });
      },
      true
    );
  }

  /* ---------- Markdown 工具栏 ---------- */
  function onBodyChanged() {
    syncFromForm();
    markDirty();
    updatePreview();
    updatePreviewLink();
    updateCursorInfo();
  }

  function insertText(text, cursorOffset) {
    var ta = el.fBody;
    var s = ta.selectionStart;
    var e = ta.selectionEnd;
    ta.value = ta.value.slice(0, s) + text + ta.value.slice(e);
    var pos = s + (typeof cursorOffset === "number" ? cursorOffset : text.length);
    ta.focus();
    ta.setSelectionRange(pos, pos);
    onBodyChanged();
  }

  function replaceSel(text, cursorOffset) {
    var ta = el.fBody;
    var s = ta.selectionStart;
    var e = ta.selectionEnd;
    ta.value = ta.value.slice(0, s) + text + ta.value.slice(e);
    var pos = s + (typeof cursorOffset === "number" ? cursorOffset : text.length);
    ta.focus();
    ta.setSelectionRange(pos, pos);
    onBodyChanged();
  }

  function wrapSel(left, right, placeholder) {
    var ta = el.fBody;
    var s = ta.selectionStart;
    var e = ta.selectionEnd;
    var sel = ta.value.slice(s, e) || placeholder || "";
    ta.value = ta.value.slice(0, s) + left + sel + right + ta.value.slice(e);
    ta.focus();
    ta.setSelectionRange(s + left.length, s + left.length + sel.length);
    onBodyChanged();
  }

  function prefixLines(prefix) {
    var ta = el.fBody;
    var s = ta.selectionStart;
    var e = ta.selectionEnd;
    var val = ta.value;
    var lineStart = val.lastIndexOf("\n", s - 1) + 1;
    var lineEnd = val.indexOf("\n", e);
    if (lineEnd === -1) lineEnd = val.length;
    var block = val.slice(lineStart, lineEnd);
    var newBlock = block
      .split("\n")
      .map(function (l) {
        return prefix + l;
      })
      .join("\n");
    ta.value = val.slice(0, lineStart) + newBlock + val.slice(lineEnd);
    ta.focus();
    ta.setSelectionRange(lineStart + prefix.length, lineStart + newBlock.length);
    onBodyChanged();
  }

  function prefixOrdered() {
    var ta = el.fBody;
    var s = ta.selectionStart;
    var e = ta.selectionEnd;
    var val = ta.value;
    var lineStart = val.lastIndexOf("\n", s - 1) + 1;
    var lineEnd = val.indexOf("\n", e);
    if (lineEnd === -1) lineEnd = val.length;
    var lines = val.slice(lineStart, lineEnd).split("\n");
    var newBlock = lines
      .map(function (l, i) {
        return i + 1 + ". " + l;
      })
      .join("\n");
    ta.value = val.slice(0, lineStart) + newBlock + val.slice(lineEnd);
    ta.focus();
    ta.setSelectionRange(lineStart + 3, lineStart + newBlock.length);
    onBodyChanged();
  }

  function indentSelection(outdent) {
    var ta = el.fBody;
    var s = ta.selectionStart;
    var e = ta.selectionEnd;
    var val = ta.value;
    var lineStart = val.lastIndexOf("\n", s - 1) + 1;
    var lineEnd = val.indexOf("\n", e);
    if (lineEnd === -1) lineEnd = val.length;
    var block = val.slice(lineStart, lineEnd);
    var lines = block.split("\n");
    var removedFirst = 0;
    var addedFirst = 0;
    var newLines = lines.map(function (l, i) {
      if (outdent) {
        var m = l.match(/^ {1,2}/);
        var rm = m ? m[0].length : 0;
        if (i === 0) removedFirst = rm;
        return l.slice(rm);
      }
      if (i === 0) addedFirst = 2;
      return "  " + l;
    });
    var newBlock = newLines.join("\n");
    ta.value = val.slice(0, lineStart) + newBlock + val.slice(lineEnd);
    ta.focus();
    if (s === e) {
      var pos = s + (outdent ? -removedFirst : addedFirst);
      ta.setSelectionRange(pos, pos);
    } else {
      ta.setSelectionRange(lineStart, lineStart + newBlock.length);
    }
    onBodyChanged();
  }

  function ensureMathOn() {
    if (!el.fMath.checked) {
      el.fMath.checked = true;
      syncFromForm();
      markDirty();
      toast("已自动开启 KaTeX 公式开关");
    }
  }

  function handleMd(action) {
    var ta = el.fBody;
    if (action === "h2") return prefixLines("## ");
    if (action === "h3") return prefixLines("### ");
    if (action === "ul") return prefixLines("- ");
    if (action === "task") return prefixLines("- [ ] ");
    if (action === "ol") return prefixOrdered();
    if (action === "quote") return prefixLines("> ");
    if (action === "bold") return wrapSel("**", "**", "加粗文字");
    if (action === "italic") return wrapSel("*", "*", "斜体文字");
    if (action === "strike") return wrapSel("~~", "~~", "删除线文字");
    if (action === "code") return wrapSel("`", "`", "code");
    if (action === "link") return wrapSel("[", "](https://)", "链接文字");
    if (action === "math") {
      ensureMathOn();
      return wrapSel("$", "$", "x");
    }
    if (action === "mathblock") {
      ensureMathOn();
      var s0 = ta.selectionStart;
      var e0 = ta.selectionEnd;
      var sel0 = ta.value.slice(s0, e0);
      if (sel0) return replaceSel("$$\n" + sel0 + "\n$$\n", 3 + sel0.length);
      var pre = s0 > 0 && ta.value.charAt(s0 - 1) !== "\n" ? "\n" : "";
      return insertText(pre + "$$\n\n$$\n", pre.length + 3);
    }
    if (action === "codeblock") {
      var s = ta.selectionStart;
      var e = ta.selectionEnd;
      var sel = ta.value.slice(s, e);
      var pre = s > 0 && ta.value.charAt(s - 1) !== "\n" ? "\n" : "";
      if (sel) return replaceSel(pre + "~~~cpp\n" + sel + "\n~~~\n");
      return insertText(pre + "~~~cpp\n\n~~~\n", pre.length + 7);
    }
    if (action === "callout") return insertText("\n::: note 提示\n在这里写提示内容\n:::\n");
    if (action === "table")
      return insertText("\n| 列 1 | 列 2 | 列 3 |\n| --- | --- | --- |\n| 内容 | 内容 | 内容 |\n");
    if (action === "hr") return insertText("\n---\n");
    if (action === "image") return pickImage("body");
    if (action === "gallery") return openGallery("body");
  }

  /* ---------- 智能编辑：Enter 续列表 / Tab 缩进 ---------- */
  function handleSmartEnter(e) {
    var ta = el.fBody;
    if (ta.selectionStart !== ta.selectionEnd) return false;
    var pos = ta.selectionStart;
    var val = ta.value;
    var lineStart = val.lastIndexOf("\n", pos - 1) + 1;
    var lineEnd = val.indexOf("\n", pos);
    if (lineEnd === -1) lineEnd = val.length;
    if (pos !== lineEnd) return false;
    var line = val.slice(lineStart, pos);
    var m;
    var insert = null;
    var replaceLine = null;
    if ((m = line.match(/^(\s*)([-*+])\s+\[([ xX])\]\s+(.*)$/))) {
      if (m[4].trim()) insert = "\n" + m[1] + m[2] + " [ ] ";
      else replaceLine = m[1];
    } else if ((m = line.match(/^(\s*)([-*+])\s+(.*)$/))) {
      if (m[3].trim()) insert = "\n" + m[1] + m[2] + " ";
      else replaceLine = m[1];
    } else if ((m = line.match(/^(\s*)(\d+)\.\s+(.*)$/))) {
      if (m[3].trim()) insert = "\n" + m[1] + (parseInt(m[2], 10) + 1) + ". ";
      else replaceLine = m[1];
    } else if ((m = line.match(/^(\s*>\s?)(.*)$/))) {
      if (m[2].trim()) insert = "\n" + m[1];
      else replaceLine = m[1].replace(/\s*$/, "").replace(/>\s?$/, "");
    }
    if (insert === null && replaceLine === null) return false;
    e.preventDefault();
    if (replaceLine !== null) {
      ta.value = val.slice(0, lineStart) + replaceLine + val.slice(lineEnd);
      var p2 = lineStart + replaceLine.length;
      ta.setSelectionRange(p2, p2);
    } else {
      ta.value = val.slice(0, pos) + insert + val.slice(pos);
      var p3 = pos + insert.length;
      ta.setSelectionRange(p3, p3);
    }
    onBodyChanged();
    return true;
  }

  /* ---------- 图片上传（含压缩 / 粘贴 / 拖拽） ---------- */
  function pickImage(target) {
    state.uploadTarget = target;
    el.filePicker.value = "";
    el.filePicker.click();
  }

  function compressImage(file) {
    return new Promise(function (resolve) {
      if (!/^image\/(jpeg|png|webp)$/i.test(file.type)) return resolve(null);
      if (file.size < 500 * 1024) return resolve(null);
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var max = 2000;
        var w = img.naturalWidth || img.width;
        var h = img.naturalHeight || img.height;
        var scale = Math.min(1, max / Math.max(w, h));
        if (scale === 1 && file.size < 900 * 1024) {
          URL.revokeObjectURL(url);
          return resolve(null);
        }
        var cw = Math.max(1, Math.round(w * scale));
        var ch = Math.max(1, Math.round(h * scale));
        var canvas = document.createElement("canvas");
        canvas.width = cw;
        canvas.height = ch;
        var ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, cw, ch);
        URL.revokeObjectURL(url);
        canvas.toBlob(
          function (blob) {
            if (!blob || blob.size >= file.size) return resolve(null);
            var reader = new FileReader();
            reader.onload = function () {
              resolve({
                dataUrl: reader.result,
                name: String(file.name || "image").replace(/\.[^.]+$/, "") + ".webp",
                before: file.size,
                after: blob.size,
                w: cw,
                h: ch,
              });
            };
            reader.onerror = function () {
              resolve(null);
            };
            reader.readAsDataURL(blob);
          },
          "image/webp",
          0.86
        );
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        resolve(null);
      };
      img.src = url;
    });
  }

  function uploadFile(file, target) {
    if (!file || !/^image\//.test(file.type || "")) {
      toast("请选择图片文件", "warn");
      return Promise.resolve(null);
    }
    if (file.size > 20 * 1024 * 1024) {
      toast("图片超过 20MB，请压缩后再上传", "warn");
      return Promise.resolve(null);
    }
    toast("正在处理 " + (file.name || "图片") + "…");
    return compressImage(file)
      .then(function (c) {
        return new Promise(function (resolve) {
          if (c) return resolve(c.dataUrl);
          var fr = new FileReader();
          fr.onload = function () {
            resolve(fr.result);
          };
          fr.onerror = function () {
            resolve(null);
          };
          fr.readAsDataURL(file);
        }).then(function (dataUrl) {
          if (!dataUrl) {
            toast("读取图片失败", "warn");
            return null;
          }
          return apiPost("/api/upload", {
            filename: c ? c.name : file.name || "image.png",
            dataUrl: dataUrl,
          }).then(function (res) {
            if (!res || !res.ok) {
              toast((res && res.error) || "上传失败", "warn");
              return null;
            }
            if (c) {
              toast(
                "已压缩 " +
                  Math.round(c.before / 1024) +
                  "KB → " +
                  Math.round(c.after / 1024) +
                  "KB（" +
                  c.w +
                  "×" +
                  c.h +
                  "）"
              );
            }
            return res;
          });
        });
      })
      .catch(function (err) {
        toast("上传失败：" + (err.message || err), "warn");
        return null;
      });
  }

  function applyUploadedImage(res, target) {
    if (target === "cover") {
      el.fCover.value = res.path;
      updateCoverPreview();
      syncFromForm();
      markDirty();
      toast("封面已上传：" + res.path);
    } else {
      var alt = (el.fTitle.value.trim() || "配图").replace(/[\[\]]/g, "");
      insertText("![" + alt + "](" + res.path + ")");
      toast("图片已插入正文：" + res.path);
    }
  }

  function handleFilePicked() {
    var f = el.filePicker.files && el.filePicker.files[0];
    if (!f) return;
    var target = state.uploadTarget;
    uploadFile(f, target).then(function (res) {
      if (res) applyUploadedImage(res, target);
    });
  }

  function handlePaste(e) {
    var cd = e.clipboardData || window.clipboardData;
    if (!cd) return;
    var items = cd.items || [];
    var imgFile = null;
    for (var i = 0; i < items.length; i++) {
      if (items[i].kind === "file" && /^image\//.test(items[i].type)) {
        imgFile = items[i].getAsFile();
        break;
      }
    }
    if (!imgFile) return;
    e.preventDefault();
    uploadFile(imgFile, "body").then(function (res) {
      if (res) applyUploadedImage(res, "body");
    });
  }

  /* ---------- 拖拽导入（图片 / .md） ---------- */
  var dragDepth = 0;

  function isFileDrag(e) {
    var dt = e.dataTransfer;
    if (!dt) return false;
    var types = dt.types || [];
    for (var i = 0; i < types.length; i++) {
      if (types[i] === "Files") return true;
    }
    return false;
  }

  function handleDrop(e) {
    if (!isFileDrag(e)) return;
    e.preventDefault();
    dragDepth = 0;
    el.dropHint.classList.remove("is-on");
    var files = Array.prototype.slice.call((e.dataTransfer && e.dataTransfer.files) || []);
    if (!files.length) return;
    files.forEach(function (f) {
      if (/^image\//.test(f.type || "")) {
        uploadFile(f, "body").then(function (res) {
          if (res) applyUploadedImage(res, "body");
        });
      } else if (/\.(md|markdown|txt)$/i.test(f.name || "") || /text\/(markdown|plain)/.test(f.type || "")) {
        var fr = new FileReader();
        fr.onload = function () {
          importMarkdownText(String(fr.result || ""), f.name || "");
        };
        fr.readAsText(f, "utf-8");
      } else {
        toast("不支持的文件类型：" + (f.name || ""), "warn");
      }
    });
  }

  /* ---------- Markdown 导入 / 导出 ---------- */
  function parseFrontMatter(text) {
    // 统一换行符，兼容 Windows 下保存的 CRLF 文件
    text = String(text || "").replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
    if (!/^---\n/.test(text)) return { meta: {}, body: text };
    var end = text.indexOf("\n---", 3);
    if (end === -1) return { meta: {}, body: text };
    var head = text.slice(4, end);
    var body = text.slice(end + 4).replace(/^\n+/, "");
    var meta = {};
    head.split(/\r?\n/).forEach(function (line) {
      var m = line.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
      if (!m) return;
      var key = m[1];
      var val = m[2].trim();
      if (key === "tags") {
        val = val.replace(/^\[|\]$/g, "");
        meta.tags = val
          .split(/[,，、]/)
          .map(function (t) {
            return t.trim().replace(/^["']|["']$/g, "");
          })
          .filter(Boolean);
      } else if (val === "true" || val === "false") {
        meta[key] = val === "true";
      } else {
        meta[key] = val.replace(/^["']|["']$/g, "");
      }
    });
    return { meta: meta, body: body };
  }

  function buildFrontMatter() {
    syncFromForm();
    var c = state.current || {};
    var lines = ["---"];
    lines.push("slug: " + (c.slug || ""));
    lines.push("title: " + JSON.stringify(c.title || ""));
    lines.push("date: " + (c.date || todayISO()));
    lines.push("category: " + (c.category || ""));
    lines.push("tags: [" + (c.tags || []).join(", ") + "]");
    if (c.excerpt) lines.push("excerpt: " + JSON.stringify(c.excerpt));
    if (c.cover) lines.push("cover: " + c.cover);
    if (c.pinned) lines.push("pinned: true");
    if (c.math) lines.push("math: true");
    if (c.draft) lines.push("draft: true");
    if (c.likes) lines.push("likes: " + c.likes);
    lines.push("---");
    lines.push("");
    return lines.join("\n");
  }

  function exportMarkdown() {
    if (!state.current) return;
    var text = buildFrontMatter() + (el.fBody.value || "");
    var name = (el.fSlug.value.trim() || el.fTitle.value.trim() || "untitled").replace(/[\\/:*?"<>|\s]+/g, "-") + ".md";
    var blob = new Blob([text], { type: "text/markdown;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
    toast("已导出 " + name);
  }

  function applyImportedMarkdown(text, filename) {
    var parsed = parseFrontMatter(text);
    var meta = parsed.meta || {};
    var body = parsed.body || "";
    var title = meta.title || "";
    if (!title) {
      var h1 = body.match(/^\s*#\s+(.+)$/m);
      if (h1) title = h1[1].trim();
    }
    if (!title && filename) title = filename.replace(/\.[^.]+$/, "");

    if (!state.current) doNewPost();
    syncFromForm();
    var c = state.current;
    c.title = title || c.title;
    if (meta.slug) c.slug = String(meta.slug).toLowerCase();
    if (meta.date && /^\d{4}-\d{2}-\d{2}$/.test(meta.date)) c.date = meta.date;
    if (meta.category && validCat(meta.category)) c.category = meta.category;
    if (meta.tags && meta.tags.length) c.tags = meta.tags;
    if (meta.excerpt) c.excerpt = meta.excerpt;
    if (meta.cover) c.cover = String(meta.cover).replace(/^\//, "");
    if (typeof meta.pinned === "boolean") c.pinned = meta.pinned;
    if (typeof meta.math === "boolean") c.math = meta.math;
    if (typeof meta.draft === "boolean") c.draft = meta.draft;
    if (meta.likes) c.likes = Math.max(0, parseInt(meta.likes, 10) || 0);
    c.body = body;
    // 正文第一行 # 标题若已被当作 title 使用，保留原文不改动
    state.current = c;
    fillForm(c);
    markDirty();
    renderList();
    updatePreviewLink();
    toast("已导入 Markdown" + (title ? "：《" + title + "》" : ""));
  }

  function importMarkdownText(text, filename) {
    var needConfirm =
      state.current && (state.dirty || el.fBody.value.trim() !== "" || el.fTitle.value.trim() !== "");
    var run = function () {
      applyImportedMarkdown(text, filename);
    };
    if (needConfirm) {
      confirmModal(
        "导入 Markdown？",
        "导入会覆盖当前表单（标题、正文、标签等字段），当前未保存的修改会丢失。",
        "覆盖导入",
        run,
        true
      );
    } else {
      run();
    }
  }

  function handleMdPicked() {
    var f = el.mdPicker.files && el.mdPicker.files[0];
    if (!f) return;
    var fr = new FileReader();
    fr.onload = function () {
      importMarkdownText(String(fr.result || ""), f.name || "");
    };
    fr.readAsText(f, "utf-8");
    el.mdPicker.value = "";
  }

  /* ---------- 图库 ---------- */
  function openGallery(target) {
    openModal({
      title: "图库",
      body: '<div class="ed-gallery-wrap"><p class="ed-modal-note" style="margin-top:0">正在读取图片…</p></div>',
      foot: '<button class="ed-btn" type="button" data-modal="cancel">关闭</button>',
    });
    el.modalFoot.querySelector('[data-modal="cancel"]').onclick = closeModal;
    apiGet("/api/uploads")
      .then(function (res) {
        var wrap = el.modalBody.querySelector(".ed-gallery-wrap");
        if (!wrap) return;
        if (!res || !res.ok) {
          wrap.innerHTML = '<p class="ed-err">读取图库失败</p>';
          return;
        }
        var files = res.files || [];
        if (!files.length) {
          wrap.innerHTML =
            '<p class="ed-modal-note" style="margin-top:0">还没有上传过图片。点正文工具栏的「图片」或封面区的「上传封面」上传第一张吧。</p>';
          return;
        }
        wrap.innerHTML =
          '<p class="ed-modal-note" style="margin-top:0">点击图片即可' +
          (target === "cover" ? "设为封面" : "插入正文") +
          "；共 " +
          files.length +
          " 张。</p>" +
          '<div class="ed-gallery">' +
          files
            .map(function (f) {
              return (
                '<button type="button" class="ed-gal-item" data-path="' +
                esc(f.path) +
                '" title="' +
                esc(f.path + " · " + fmtSize(f.size)) +
                '">' +
                '<img src="/preview/' +
                esc(f.path) +
                '" alt="" loading="lazy" />' +
                '<span class="ed-gal-name">' +
                esc(f.name) +
                '</span><span class="ed-gal-meta">' +
                esc(f.time + " · " + fmtSize(f.size)) +
                "</span></button>"
              );
            })
            .join("") +
          "</div>";
      })
      .catch(function () {
        var wrap = el.modalBody.querySelector(".ed-gallery-wrap");
        if (wrap) wrap.innerHTML = '<p class="ed-err">读取图库失败</p>';
      });
  }

  function pickGalleryItem(path) {
    closeModal();
    if (state.uploadTarget === "cover" || state.galleryTarget === "cover") {
      el.fCover.value = path;
      updateCoverPreview();
      syncFromForm();
      markDirty();
      toast("已选择封面：" + path);
    } else {
      var alt = (el.fTitle.value.trim() || "配图").replace(/[\[\]]/g, "");
      insertText("![" + alt + "](" + path + ")");
      toast("已插入图片：" + path);
    }
  }

  /* ---------- 历史版本 ---------- */
  function openHistory() {
    openModal({
      title: "历史版本",
      body: '<div class="ed-history-wrap"><p class="ed-modal-note" style="margin-top:0">正在读取备份…</p></div>',
      foot: '<button class="ed-btn" type="button" data-modal="cancel">关闭</button>',
    });
    el.modalFoot.querySelector('[data-modal="cancel"]').onclick = closeModal;
    apiGet("/api/backups")
      .then(function (res) {
        var wrap = el.modalBody.querySelector(".ed-history-wrap");
        if (!wrap) return;
        if (!res || !res.ok) {
          wrap.innerHTML = '<p class="ed-err">读取备份失败</p>';
          return;
        }
        state.backups = res.backups || [];
        if (!state.backups.length) {
          wrap.innerHTML =
            '<p class="ed-modal-note" style="margin-top:0">还没有历史备份。每次保存文章前，写作台会把旧的 posts.js 备份到 <code>tools/editor/.backups/</code>（保留最近 30 份）。</p>';
          return;
        }
        wrap.innerHTML =
          '<p class="ed-modal-note" style="margin-top:0">每次保存前自动备份，最多保留 30 份；恢复前会先把当前版本再备份一次。</p>' +
          '<ul class="ed-history-list">' +
          state.backups
            .map(function (b) {
              return (
                '<li><div><b>' +
                esc(b.time) +
                "</b><span>" +
                esc(fmtSize(b.size)) +
                " · " +
                esc(b.name) +
                '</span></div><button type="button" class="ed-btn ed-btn-soft ed-btn-sm" data-restore="' +
                esc(b.name) +
                '">恢复</button></li>'
              );
            })
            .join("") +
          "</ul>";
      })
      .catch(function () {
        var wrap = el.modalBody.querySelector(".ed-history-wrap");
        if (wrap) wrap.innerHTML = '<p class="ed-err">读取备份失败</p>';
      });
  }

  function restoreBackup(name) {
    confirmModal(
      "恢复这个历史版本？",
      "posts.js 会回退到备份 " + name + " 的内容（当前版本会先自动备份，之后仍可再恢复回来）。",
      "恢复",
      function () {
        apiPost("/api/restore", { name: name }).then(function (res) {
          if (!res || !res.ok) {
            toast((res && res.error) || "恢复失败", "warn");
            return;
          }
          state.posts = res.posts || [];
          state.git = res.git || state.git;
          renderGitBadge();
          var keep = state.originalSlug;
          if (keep && state.posts.some(function (p) { return p.slug === keep; })) selectPost(keep);
          else if (state.posts.length) selectPost(sortedPosts()[0].slug);
          else doNewPost();
          renderList();
          toast("已恢复到 " + name + " · 记得发布到 GitHub");
        });
      },
      true
    );
  }

  /* ---------- 弹窗 ---------- */
  function openModal(o) {
    el.modalTitle.textContent = o.title || "";
    el.modalBody.innerHTML = o.body || "";
    el.modalFoot.innerHTML = o.foot || "";
    el.modal.classList.add("is-open");
    el.modal.setAttribute("aria-hidden", "false");
  }

  function closeModal() {
    el.modal.classList.remove("is-open");
    el.modal.setAttribute("aria-hidden", "true");
  }

  function confirmModal(title, text, okLabel, onOk, danger) {
    openModal({
      title: title,
      body: '<p class="ed-modal-text">' + esc(text) + "</p>",
      foot:
        '<button class="ed-btn" type="button" data-modal="cancel">取消</button>' +
        '<button class="ed-btn ' +
        (danger ? "ed-btn-danger" : "ed-btn-primary") +
        '" type="button" data-modal="ok">' +
        esc(okLabel) +
        "</button>",
    });
    el.modalFoot.querySelector('[data-modal="cancel"]').onclick = closeModal;
    el.modalFoot.querySelector('[data-modal="ok"]').onclick = function () {
      closeModal();
      if (onOk) onOk();
    };
  }

  function openHelp() {
    openModal({
      title: "快捷键与使用提示",
      body:
        '<div class="ed-help-grid">' +
        "<div><kbd>Ctrl</kbd>+<kbd>S</kbd><span>保存到 posts.js（自动留备份）</span></div>" +
        "<div><kbd>Ctrl</kbd>+<kbd>B</kbd> / <kbd>Ctrl</kbd>+<kbd>I</kbd><span>粗体 / 斜体</span></div>" +
        "<div><kbd>Tab</kbd> / <kbd>Shift</kbd>+<kbd>Tab</kbd><span>缩进 / 反缩进（支持多行选中）</span></div>" +
        "<div><kbd>Enter</kbd><span>在列表 / 引用末尾自动续行，空项再按回车退出</span></div>" +
        "<div><kbd>Ctrl</kbd>+<kbd>K</kbd><span>聚焦左侧搜索框</span></div>" +
        "<div><kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>N</kbd><span>新建文章</span></div>" +
        "<div><kbd>Esc</kbd><span>关闭弹窗</span></div>" +
        "</div>" +
        '<p class="ed-modal-note">• 直接把图片拖进正文或粘贴截图，会自动压缩后上传并插入。<br>• 把 <code>.md</code> 文件拖进来可以直接导入（支持 front-matter）。<br>• 未保存的修改会自动暂存在浏览器本地，刷新/重开后可以恢复。<br>• 每次保存前会把旧版 posts.js 备份到 <code>tools/editor/.backups/</code>，可在「历史版本」里恢复。<br>• 发布时会先保存、再 commit + push；SSH 失败会自动改用 HTTPS 重试。</p>',
      foot: '<button class="ed-btn ed-btn-primary" type="button" data-modal="ok">知道了</button>',
    });
    el.modalFoot.querySelector('[data-modal="ok"]').onclick = closeModal;
  }

  function refreshState(opts) {
    opts = opts || {};
    return apiGet("/api/state").then(function (res) {
      if (!res || !res.ok) throw new Error((res && res.error) || "无法连接本地服务");
      state.posts = res.posts || [];
      state.categories = res.categories || [];
      state.tags = res.tags || [];
      state.site = res.site || {};
      state.git = res.git || { isRepo: false };
      renderCategoryOptions();
      renderGitBadge();
      renderList();
      return res;
    });
  }

  function doRefresh() {
    guardDirty(function () {
      refreshState()
        .then(function () {
          var keep = state.originalSlug;
          if (keep && state.posts.some(function (p) { return p.slug === keep; })) selectPost(keep);
          else if (state.posts.length) selectPost(sortedPosts()[0].slug);
          else doNewPost();
          toast("已重新读取 posts.js");
        })
        .catch(function (err) {
          toast("刷新失败：" + (err.message || err), "warn");
        });
    });
  }

  function openPublishModal() {
    var g = state.git || {};
    if (!g.isRepo) {
      var cmds =
        "git init\n" +
        "git add -A\n" +
        'git commit -m "init: 若叶手记"\n' +
        "git branch -M main\n" +
        "git remote add origin git@github.com:usedchang/blog.git\n" +
        "git push -u origin main";
      openModal({
        title: "还没有关联 GitHub 仓库",
        body:
          '<p class="ed-modal-text">当前项目目录还不是 Git 仓库，所以暂时不能一键推送。在项目根目录按顺序执行下面几步初始化后，再回来点「发布到 GitHub」即可：</p>' +
          '<pre class="ed-code" id="gitCmds">' +
          esc(cmds) +
          "</pre>" +
          '<p class="ed-modal-note">之后在 Vercel 里导入这个 GitHub 仓库（Output Directory 填 <code>site</code>），每次 push 都会自动部署；再套一层 Cloudflare 域名即可走 CDN 加速。</p>',
        foot:
          '<button class="ed-btn" type="button" data-modal="cancel">关闭</button>' +
          '<button class="ed-btn ed-btn-primary" type="button" data-modal="copy">复制命令</button>',
      });
      el.modalFoot.querySelector('[data-modal="cancel"]').onclick = closeModal;
      el.modalFoot.querySelector('[data-modal="copy"]').onclick = function () {
        copyText(cmds).then(function (ok) {
          toast(ok ? "命令已复制" : "复制失败，请手动选择复制", ok ? "" : "warn");
        });
      };
      return;
    }

    var files = (g.files || [])
      .map(function (f) {
        return "<li>" + esc(f) + "</li>";
      })
      .join("");
    var postTitle = (state.current && state.current.title) || "";
    var defMsg = postTitle
      ? (state.originalSlug ? "content: 更新《" + postTitle + "》" : "content: 新增《" + postTitle + "》") +
        "（" +
        fmtNow() +
        "）"
      : "content: 更新文章（" + fmtNow() + "）";
    openModal({
      title: "发布到 GitHub",
      body:
        '<dl class="ed-kv">' +
        "<div><dt>分支</dt><dd>" +
        esc(g.branch || "—") +
        "</dd></div>" +
        "<div><dt>远程</dt><dd>" +
        esc(g.remote || "（未配置 origin）") +
        "</dd></div>" +
        "<div><dt>改动</dt><dd>" +
        (g.changes
          ? g.changes + " 个文件"
          : g.ahead
          ? "没有新的文件改动（有 " + g.ahead + " 个提交待推送）"
          : "工作区干净") +
        "</dd></div>" +
        "</dl>" +
        (g.changes
          ? '<ul class="ed-filelist">' + files + "</ul>"
          : g.ahead
          ? '<p class="ed-modal-note" style="margin-top:0">本地有 ' +
            g.ahead +
            " 个提交还没有推到 GitHub，点「保存并推送」会直接推送它们。</p>"
          : '<p class="ed-modal-note" style="margin-top:0">当前没有待提交的改动；如果刚改了文章，直接点「保存并推送」会先保存。</p>') +
        '<label class="ed-field" style="margin-top:14px"><span>提交说明（commit message）</span><input id="commitMsg" value="' +
        esc(defMsg) +
        '"></label>' +
        '<p class="ed-modal-note">点「保存并推送」会先保存当前文章，再执行 <code>git add / commit / push</code>（SSH 失败会自动尝试 HTTPS），随后同步 <code>gh-pages</code>。Vercel 收到推送后自动部署。</p>' +
        '<div id="publishResult"></div>',
      foot:
        '<button class="ed-btn" type="button" data-modal="cancel">取消</button>' +
        '<button class="ed-btn ed-btn-primary" type="button" data-modal="ok">保存并推送</button>',
    });
    var cancelBtn = el.modalFoot.querySelector('[data-modal="cancel"]');
    var okBtn = el.modalFoot.querySelector('[data-modal="ok"]');
    cancelBtn.onclick = closeModal;

    okBtn.onclick = function () {
      if (okBtn.disabled) return;
      okBtn.disabled = true;
      okBtn.textContent = "正在保存…";
      var run = function () {
        var msg = (document.getElementById("commitMsg").value || "").trim();
        okBtn.textContent = "正在推送…";
        apiPost("/api/publish", { message: msg })
          .then(function (res) {
            var box = document.getElementById("publishResult");
            var logHtml = res.log ? '<div class="ed-log">' + esc(res.log) + "</div>" : "";
            if (res.ok) {
              el.modalTitle.textContent = "发布成功";
              var links =
                '<p class="ed-ok" style="margin:12px 0 0">已推送到 GitHub，Vercel / Actions 将自动部署。</p>' +
                '<div class="ed-publish-links">' +
                (state.git.webUrl
                  ? '<a class="ed-btn ed-btn-soft" href="' + esc(state.git.webUrl + "/actions") + '" target="_blank" rel="noopener">查看 GitHub Actions ↗</a>'
                  : "") +
                '<a class="ed-btn ed-btn-ghost" href="/preview/index.html" target="_blank" rel="noopener">在本地站点查看 ↗</a>' +
                "</div>";
              if (box) box.innerHTML = links + logHtml;
              okBtn.textContent = "完成";
              okBtn.disabled = false;
              okBtn.onclick = closeModal;
              if (cancelBtn) cancelBtn.style.display = "none";
              toast("已推送到 GitHub · 等待自动部署");
              refreshState().catch(function () {});
            } else {
              if (box) box.innerHTML = '<p class="ed-err" style="margin:12px 0 0">' + esc(res.error || "发布失败") + "</p>" + logHtml;
              okBtn.textContent = "重试";
              okBtn.disabled = false;
              refreshState().catch(function () {});
            }
          })
          .catch(function (err) {
            var box = document.getElementById("publishResult");
            if (box) box.innerHTML = '<p class="ed-err" style="margin:12px 0 0">发布失败：' + esc(err.message || err) + "</p>";
            okBtn.textContent = "重试";
            okBtn.disabled = false;
          });
      };
      if (state.dirty) {
        savePost({ silent: true }).then(function (ok) {
          if (ok) run();
          else {
            okBtn.textContent = "保存失败，请检查";
            okBtn.disabled = false;
          }
        });
      } else {
        run();
      }
    };
  }

  /* ---------- 事件绑定 ---------- */
  function bindEvents() {
    el.btnNew.addEventListener("click", newPost);
    el.btnSave.addEventListener("click", function () {
      savePost();
    });
    el.btnPublish.addEventListener("click", openPublishModal);
    el.btnDelete.addEventListener("click", deleteCurrent);
    el.btnRefresh.addEventListener("click", doRefresh);
    el.btnImport.addEventListener("click", function () {
      el.mdPicker.value = "";
      el.mdPicker.click();
    });
    el.btnExport.addEventListener("click", exportMarkdown);
    el.btnHistory.addEventListener("click", openHistory);
    el.btnHelp.addEventListener("click", openHelp);
    el.mdPicker.addEventListener("change", handleMdPicked);

    el.listTabs.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-tab]");
      if (!btn) return;
      state.tab = btn.getAttribute("data-tab");
      Array.prototype.forEach.call(el.listTabs.querySelectorAll("button"), function (b) {
        b.classList.toggle("is-active", b === btn);
      });
      renderList();
    });

    el.listSearch.addEventListener("input", function () {
      state.search = el.listSearch.value;
      renderList();
    });

    el.listCat.addEventListener("change", function () {
      state.listCat = el.listCat.value;
      renderList();
    });

    el.postList.addEventListener("click", function (e) {
      var item = e.target.closest(".ed-item");
      if (!item) return;
      var slug = item.getAttribute("data-slug");
      if (slug === state.originalSlug && state.current && state.current.slug === slug) return;
      guardDirty(function () {
        selectPost(slug);
      });
    });

    /* 表单字段 */
    ["fTitle", "fSlug", "fDate", "fExcerpt", "fCategory", "fTags", "fLikes", "fCover", "fPinned", "fMath", "fDraft"].forEach(
      function (id) {
        var node = el[id];
        if (!node) return;
        var handler = function () {
          if (id === "fSlug") {
            var pos = el.fSlug.selectionStart;
            el.fSlug.value = el.fSlug.value.toLowerCase().replace(/\s+/g, "-");
            try {
              el.fSlug.setSelectionRange(pos, pos);
            } catch (e) {}
          }
          syncFromForm();
          markDirty();
          if (id === "fCover") updateCoverPreview();
          updatePreviewLink();
          updatePreview();
        };
        node.addEventListener("input", handler);
        node.addEventListener("change", handler);
      }
    );

    el.fBody.addEventListener("input", onBodyChanged);
    el.fBody.addEventListener("keyup", updateCursorInfo);
    el.fBody.addEventListener("click", updateCursorInfo);
    el.fBody.addEventListener("select", updateCursorInfo);
    el.fBody.addEventListener("paste", handlePaste);

    /* 预览里的站内链接在新标签页打开 */
    el.previewBody.addEventListener("click", function (e) {
      var a = e.target.closest("a");
      if (!a) return;
      var href = a.getAttribute("href") || "";
      if (href.indexOf("#/") === 0) {
        e.preventDefault();
        window.open("/preview/index.html" + href, "_blank");
      }
    });

    el.fBody.addEventListener("keydown", function (e) {
      var mod = e.ctrlKey || e.metaKey;
      if (e.isComposing) return;
      var key = (e.key || "").toLowerCase();
      if (mod && key === "b") {
        e.preventDefault();
        handleMd("bold");
      } else if (mod && key === "i") {
        e.preventDefault();
        handleMd("italic");
      } else if (e.key === "Tab") {
        e.preventDefault();
        indentSelection(e.shiftKey);
      } else if (e.key === "Enter" && !e.shiftKey && !mod) {
        handleSmartEnter(e);
      }
    });

    el.mdToolbar.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-md]");
      if (btn) handleMd(btn.getAttribute("data-md"));
    });

    el.btnCoverUpload.addEventListener("click", function () {
      pickImage("cover");
    });
    el.btnCoverGallery.addEventListener("click", function () {
      state.uploadTarget = "cover";
      state.galleryTarget = "cover";
      openGallery("cover");
    });
    el.btnCoverClear.addEventListener("click", function () {
      el.fCover.value = "";
      updateCoverPreview();
      syncFromForm();
      markDirty();
    });

    el.filePicker.addEventListener("change", handleFilePicked);

    /* 图库 / 历史版本列表（事件委托） */
    el.modalBody.addEventListener("click", function (e) {
      var gal = e.target.closest(".ed-gal-item");
      if (gal) {
        pickGalleryItem(gal.getAttribute("data-path"));
        return;
      }
      var rest = e.target.closest("[data-restore]");
      if (rest) restoreBackup(rest.getAttribute("data-restore"));
    });

    /* 拖拽导入 */
    ["dragenter", "dragover"].forEach(function (evt) {
      el.editorPane.addEventListener(evt, function (e) {
        if (!isFileDrag(e)) return;
        e.preventDefault();
        if (evt === "dragenter") dragDepth++;
        el.dropHint.classList.add("is-on");
      });
    });
    el.editorPane.addEventListener("dragleave", function (e) {
      if (!isFileDrag(e)) return;
      dragDepth = Math.max(0, dragDepth - 1);
      if (dragDepth === 0) el.dropHint.classList.remove("is-on");
    });
    el.editorPane.addEventListener("drop", handleDrop);

    /* 弹窗 */
    el.modalClose.addEventListener("click", closeModal);
    el.modal.addEventListener("click", function (e) {
      if (e.target === el.modal) closeModal();
    });

    /* 移动端预览切换 */
    el.btnPreviewToggle.addEventListener("click", function () {
      document.body.classList.toggle("show-preview");
    });

    /* 全局快捷键 */
    document.addEventListener("keydown", function (e) {
      var mod = e.ctrlKey || e.metaKey;
      var key = (e.key || "").toLowerCase();
      if (mod && key === "s") {
        e.preventDefault();
        if (!el.modal.classList.contains("is-open")) savePost();
      } else if (mod && e.altKey && key === "n") {
        e.preventDefault();
        newPost();
      } else if (mod && key === "k") {
        e.preventDefault();
        el.listSearch.focus();
        el.listSearch.select();
      } else if (e.key === "Escape") {
        if (el.modal.classList.contains("is-open")) closeModal();
      }
    });

    window.addEventListener("beforeunload", function (e) {
      if (state.dirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    });
  }

  /* ---------- 启动 ---------- */
  function init() {
    [
      "gitBadge",
      "btnOpenSite",
      "btnRefresh",
      "btnImport",
      "btnExport",
      "btnHistory",
      "btnHelp",
      "btnNew",
      "btnSave",
      "btnPublish",
      "listSearch",
      "listTabs",
      "listCat",
      "cntAll",
      "cntPub",
      "cntDraft",
      "postList",
      "fTitle",
      "dirtyFlag",
      "fSlug",
      "fDate",
      "fExcerpt",
      "fCategory",
      "fTags",
      "fLikes",
      "fCover",
      "coverPreview",
      "btnCoverUpload",
      "btnCoverGallery",
      "btnCoverClear",
      "fPinned",
      "fMath",
      "fDraft",
      "mdStat",
      "mdToolbar",
      "fBody",
      "dropHint",
      "btnDelete",
      "editorPane",
      "previewLink",
      "previewMeta",
      "previewBody",
      "toastStack",
      "modal",
      "modalTitle",
      "modalBody",
      "modalFoot",
      "modalClose",
      "filePicker",
      "mdPicker",
      "stSave",
      "stCursor",
      "stCount",
      "stAuto",
      "btnPreviewToggle",
    ].forEach(function (id) {
      el[id] = $(id);
    });

    bindEvents();

    apiGet("/api/state")
      .then(function (res) {
        if (!res || !res.ok) throw new Error((res && res.error) || "无法连接本地服务");
        state.posts = res.posts || [];
        state.categories = res.categories || [];
        state.tags = res.tags || [];
        state.site = res.site || {};
        state.git = res.git || { isRepo: false };
        renderCategoryOptions();
        renderGitBadge();
        renderList();
        if (state.posts.length) selectPost(sortedPosts()[0].slug, { keepDraft: true });
        else doNewPost();
        updateStatusBar();
        offerDraftRestore();
      })
      .catch(function (err) {
        toast("加载失败：" + (err.message || err), "warn");
        el.postList.innerHTML = '<div class="ed-empty-list">加载失败，请确认是通过 <code>python tools/editor/server.py</code> 打开的。</div>';
      });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
