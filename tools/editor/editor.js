/* =========================================================
   若叶手记 · 本地写作台 editor.js
   ========================================================= */
(function () {
  "use strict";

  var $ = function (id) {
    return document.getElementById(id);
  };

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
    saving: false,
    uploadTarget: null,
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
    var kw = state.search.trim().toLowerCase();
    if (kw) {
      list = list.filter(function (p) {
        return (
          String(p.title || "").toLowerCase().indexOf(kw) !== -1 ||
          (p.tags || []).join(" ").toLowerCase().indexOf(kw) !== -1 ||
          String(p.slug || "").toLowerCase().indexOf(kw) !== -1
        );
      });
    }

    if (!list.length) {
      el.postList.innerHTML = '<div class="ed-empty-list">' + (kw ? "没有匹配的文章" : "还没有文章<br>点右上角「新建文章」开始吧") + "</div>";
      return;
    }

    var cur = state.current ? state.current.slug : null;
    el.postList.innerHTML = list
      .map(function (p) {
        var active = cur && p.slug === cur && state.originalSlug === p.slug;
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
          "</div></button>"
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

  function updateMdStat() {
    var words = window.WakabaMD ? window.WakabaMD.countWords(el.fBody.value) : el.fBody.value.length;
    var mins = Math.max(1, Math.ceil(words / 300));
    el.mdStat.textContent = words + " 字 · 约 " + mins + " 分钟";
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
    /* 正文里的相对图片路径在预览面板中需要加上 /preview/ 前缀才能显示 */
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
      "<h1>" +
      esc(title) +
      "</h1>" +
      (excerpt ? "<p>" + esc(excerpt) + "</p>" : "") +
      '<div class="pm-tags">' +
      chips +
      "</div>";
  }

  function updatePreview() {
    clearTimeout(previewTimer);
    previewTimer = setTimeout(function () {
      renderPreviewNow();
      updateMdStat();
    }, 150);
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
    updateMdStat();
    renderPreviewNow();
    updatePreviewLink();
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
  }

  /* ---------- 选择 / 新建 ---------- */
  function selectPost(slug) {
    var p = null;
    for (var i = 0; i < state.posts.length; i++) {
      if (state.posts[i].slug === slug) {
        p = state.posts[i];
        break;
      }
    }
    if (!p) return;
    state.current = JSON.parse(JSON.stringify(p));
    state.originalSlug = p.slug;
    state.dirty = false;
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
    confirmModal("放弃未保存的修改？", "当前文章有改动还没保存，继续操作会丢失这些修改。", "放弃修改", action, true);
  }

  function newPost() {
    guardDirty(doNewPost);
  }

  function doNewPost() {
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
      // 还没保存过的新草稿：直接丢弃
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

  function handleMd(action) {
    var ta = el.fBody;
    if (action === "h2") return prefixLines("## ");
    if (action === "h3") return prefixLines("### ");
    if (action === "quote") return prefixLines("> ");
    if (action === "bold") return wrapSel("**", "**", "加粗文字");
    if (action === "italic") return wrapSel("*", "*", "斜体文字");
    if (action === "code") return wrapSel("`", "`", "code");
    if (action === "link") return wrapSel("[", "](https://)", "链接文字");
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
  }

  /* ---------- 图片上传 ---------- */
  function pickImage(target) {
    state.uploadTarget = target;
    el.filePicker.value = "";
    el.filePicker.click();
  }

  function handleFilePicked() {
    var f = el.filePicker.files && el.filePicker.files[0];
    if (!f) return;
    if (!/^image\//.test(f.type)) {
      toast("请选择图片文件", "warn");
      return;
    }
    if (f.size > 20 * 1024 * 1024) {
      toast("图片超过 20MB，请压缩后再上传", "warn");
      return;
    }
    var target = state.uploadTarget;
    toast("正在上传 " + f.name + "…");
    var reader = new FileReader();
    reader.onload = function () {
      apiPost("/api/upload", { filename: f.name, dataUrl: reader.result })
        .then(function (res) {
          if (!res.ok) {
            toast(res.error || "上传失败", "warn");
            return;
          }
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
        })
        .catch(function (err) {
          toast("上传失败：" + (err.message || err), "warn");
        });
    };
    reader.readAsDataURL(f);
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

  function refreshGit() {
    return apiGet("/api/state").then(function (res) {
      if (!res.ok) return;
      state.git = res.git || state.git;
      state.posts = res.posts || state.posts;
      renderGitBadge();
      renderList();
    });
  }

  function openPublishModal() {
    var g = state.git || {};
    if (!g.isRepo) {
      var cmds =
        'git init\n' +
        'git add -A\n' +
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
    var defMsg = "content: 更新文章（" + fmtNow() + "）";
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
        '<p class="ed-modal-note">点「保存并推送」会先保存当前文章，再执行 <code>git add / commit / push</code>。Vercel 收到推送后自动部署，Cloudflare CDN 通常 1–2 分钟生效。</p>' +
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
              if (box) box.innerHTML = '<p class="ed-ok" style="margin:12px 0 0">已推送到 GitHub，等待 Vercel 自动部署即可。</p>' + logHtml;
              okBtn.textContent = "完成";
              okBtn.disabled = false;
              okBtn.onclick = closeModal;
              if (cancelBtn) cancelBtn.style.display = "none";
              toast("已推送到 GitHub · Vercel 将自动部署");
              refreshGit();
            } else {
              if (box) box.innerHTML = '<p class="ed-err" style="margin:12px 0 0">' + esc(res.error || "发布失败") + "</p>" + logHtml;
              okBtn.textContent = "重试";
              okBtn.disabled = false;
              refreshGit();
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
        node.addEventListener("input", function () {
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
        });
        node.addEventListener("change", function () {
          syncFromForm();
          markDirty();
          if (id === "fCover") updateCoverPreview();
          updatePreviewLink();
          updatePreview();
        });
      }
    );

    el.fBody.addEventListener("input", onBodyChanged);

    /* 预览里的站内链接（#/post/…）在站点新标签页打开，而不是在编辑器里跳转 */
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
      if (mod && e.key.toLowerCase() === "b") {
        e.preventDefault();
        handleMd("bold");
      } else if (mod && e.key.toLowerCase() === "i") {
        e.preventDefault();
        handleMd("italic");
      } else if (e.key === "Tab") {
        e.preventDefault();
        insertText("  ");
      }
    });

    el.mdToolbar.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-md]");
      if (btn) handleMd(btn.getAttribute("data-md"));
    });

    el.btnCoverUpload.addEventListener("click", function () {
      pickImage("cover");
    });
    el.btnCoverClear.addEventListener("click", function () {
      el.fCover.value = "";
      updateCoverPreview();
      syncFromForm();
      markDirty();
    });

    el.filePicker.addEventListener("change", handleFilePicked);

    /* 弹窗 */
    el.modalClose.addEventListener("click", closeModal);
    el.modal.addEventListener("click", function (e) {
      if (e.target === el.modal) closeModal();
    });

    /* 全局快捷键 */
    document.addEventListener("keydown", function (e) {
      var mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === "s") {
        e.preventDefault();
        savePost();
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
      "btnNew",
      "btnSave",
      "btnPublish",
      "listSearch",
      "listTabs",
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
      "btnCoverClear",
      "fPinned",
      "fMath",
      "fDraft",
      "mdStat",
      "mdToolbar",
      "fBody",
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
        if (state.posts.length) selectPost(sortedPosts()[0].slug);
        else doNewPost();
      })
      .catch(function (err) {
        toast("加载失败：" + (err.message || err), "warn");
        el.postList.innerHTML = '<div class="ed-empty-list">加载失败，请确认是通过 <code>python tools/editor/server.py</code> 打开的。</div>';
      });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
