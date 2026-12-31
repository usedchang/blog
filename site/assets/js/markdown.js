/* =========================================================
   markdown.js — 轻量 Markdown 渲染器 + 代码高亮
   支持：标题（h2–h4 + 目录）、段落、粗斜体、行内代码、围栏代码块、
        引用、有序/无序/嵌套/任务列表、表格、分割线、图片（灯箱）、
        ::: note/tip/warn/danger 提示块、链接
   ========================================================= */
(function () {
  "use strict";

  var escapeText = function (s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  };

  var escapeAttr = function (s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  };

  /* ---------- 内联 SVG（避免依赖图标库） ---------- */
  var SVG_COPY =
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>';
  var CALLOUT_ICONS = {
    note: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 7.6v.2"/></svg>',
    tip: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18h6"/><path d="M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.5.4.8 1 .8 1.7h5.6c0-.7.3-1.3.8-1.7A6 6 0 0 0 12 3Z"/></svg>',
    warn: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M10.3 3.9 2.6 17.2A2 2 0 0 0 4.3 20h15.4a2 2 0 0 0 1.7-2.8L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4"/><path d="M12 16.4v.2"/></svg>',
    danger: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/></svg>',
  };
  var CALLOUT_TITLES = { note: "提示", tip: "小贴士", warn: "注意", danger: "警告" };
  var LANG_LABELS = {
    cpp: "C++",
    c: "C",
    py: "Python",
    python: "Python",
    js: "JavaScript",
    ts: "TypeScript",
    bash: "Bash",
    sh: "Shell",
    shell: "Bash",
    json: "JSON",
    markdown: "Markdown",
    md: "Markdown",
    html: "HTML",
    css: "CSS",
    text: "Text",
  };

  /* ---------- 代码高亮 ---------- */
  var CPP_KW =
    "alignas|alignof|and|and_eq|asm|auto|bitand|bitor|bool|break|case|catch|char|char8_t|char16_t|char32_t|class|compl|concept|const|consteval|constexpr|constinit|const_cast|continue|co_await|co_return|co_yield|decltype|default|delete|do|double|dynamic_cast|else|enum|explicit|export|extern|false|float|for|friend|goto|if|inline|int|long|mutable|namespace|new|noexcept|not|not_eq|nullptr|operator|or|or_eq|private|protected|public|register|reinterpret_cast|requires|return|short|signed|sizeof|static|static_assert|static_cast|struct|switch|template|this|thread_local|throw|true|try|typedef|typeid|typename|union|unsigned|using|virtual|void|volatile|wchar_t|while|xor|xor_eq|vector|string|pair|map|set|queue|deque|stack|array|bitset|priority_queue|unordered_map|unordered_set|multiset|long_long|size_t|ll|int64_t|uint64_t|int32_t|uint32_t|std";

  var HL_CONFIG = {
    cpp: {
      re: new RegExp(
        "(\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/)" + // 1 comment
          "|(\"(?:\\\\.|[^\"\\\\\\n])*\"|'(?:\\\\.|[^'\\\\\\n])*')" + // 2 string
          "|(^[ \\t]*#[^\\n]*)" + // 3 preprocessor
          "|(\\b\\d+(?:\\.\\d+)?(?:[eE][+-]?\\d+)?\\b)" + // 4 number
          "|(\\b(?:" +
          CPP_KW +
          ")\\b)" + // 5 keyword
          "|([A-Za-z_]\\w*)(?=\\s*\\()", // 6 function
        "gm"
      ),
      classes: ["com", "str", "pre", "num", "kw", "fn"],
    },
    py: {
      re: /(#[^\n]*)|("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(\b(?:def|class|return|if|elif|else|for|while|in|not|and|or|import|from|as|with|try|except|finally|raise|lambda|pass|break|continue|None|True|False|is|global|nonlocal|yield|assert|del|async|await|self)\b)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)(?=\s*\()/g,
      classes: ["com", "str", "kw", "num", "fn"],
    },
    js: {
      re: /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(`(?:\\.|[^`\\])*`|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(\b(?:const|let|var|function|return|if|else|for|while|of|in|new|class|extends|import|export|from|default|async|await|try|catch|finally|throw|typeof|instanceof|null|undefined|true|false|this|switch|case|break|continue|do|delete|void|yield)\b)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)(?=\s*\()/g,
      classes: ["com", "str", "kw", "num", "fn"],
    },
    sh: {
      re: /(#[^\n]*)|("(?:\\.|[^"\\])*"|'[^']*')|(\b(?:if|then|else|elif|fi|for|in|do|done|while|case|esac|function|echo|cd|export|local|return|exit|set|seq|grep|awk|sed|cat|mkdir|rm|cp|mv|sudo|apt|npm|git)\b)|(\s--?[A-Za-z][\w-]*)/g,
      classes: ["com", "str", "kw", "op"],
    },
    json: {
      re: /("(?:\\.|[^"\\])*")(?=\s*:)|("(?:\\.|[^"\\])*")|(\b(?:true|false|null)\b)|(-?\d+(?:\.\d+)?)/g,
      classes: ["fn", "str", "kw", "num"],
    },
    html: {
      re: /(<!--[\s\S]*?-->)|(<\/?[A-Za-z][\w-]*)|("[^"]*")|([A-Za-z-]+)(?==)/g,
      classes: ["com", "kw", "str", "fn"],
    },
  };

  function normalizeLang(lang) {
    var l = String(lang || "").toLowerCase();
    if (l === "c++" || l === "cc" || l === "cxx") l = "cpp";
    if (l === "javascript" || l === "jsx" || l === "typescript" || l === "ts" || l === "tsx") l = "js";
    if (l === "python" || l === "py3") l = "py";
    if (l === "shell" || l === "zsh" || l === "console") l = "sh";
    return l;
  }

  function highlight(code, lang) {
    var l = normalizeLang(lang);
    var cfg = HL_CONFIG[l];
    if (!cfg) return escapeText(code);
    var re = new RegExp(cfg.re.source, cfg.re.flags);
    var out = "";
    var last = 0;
    var m;
    while ((m = re.exec(code)) !== null) {
      if (m[0].length === 0) {
        re.lastIndex++;
        continue;
      }
      out += escapeText(code.slice(last, m.index));
      var cls = "";
      for (var g = 1; g < m.length; g++) {
        if (m[g] !== undefined) {
          cls = cfg.classes[g - 1] || "";
          break;
        }
      }
      out += cls ? '<span class="tok-' + cls + '">' + escapeText(m[0]) + "</span>" : escapeText(m[0]);
      last = m.index + m[0].length;
    }
    out += escapeText(code.slice(last));
    return out;
  }

  /* ---------- 内联渲染 ---------- */
  function renderInline(text) {
    var codes = [];
    var maths = [];
    var s = escapeText(text);

    // 行内代码
    s = s.replace(/`([^`\n]+)`/g, function (_, c) {
      codes.push(c);
      return "\u0000" + (codes.length - 1) + "\u0000";
    });

    // 行内公式：先占位，避免 $...$ / \(...\) 里的 * _ 等被下面的强调规则误伤
    s = s.replace(/\$([^$\n]+?)\$/g, function (_, m) {
      maths.push("$" + m + "$");
      return "\u0001" + (maths.length - 1) + "\u0001";
    });
    s = s.replace(/\\\(([^\n]+?)\\\)/g, function (_, m) {
      maths.push("\\(" + m + "\\)");
      return "\u0001" + (maths.length - 1) + "\u0001";
    });

    // 行内图片
    s = s.replace(/!\[([^\]]*)\]\((\S+?)(?:\s+"([^"]*)")?\)/g, function (_, alt, src, title) {
      return (
        '<img class="inline-img" src="' +
        escapeAttr(src) +
        '" alt="' +
        escapeAttr(alt) +
        '"' +
        (title ? ' title="' + escapeAttr(title) + '"' : "") +
        ' loading="lazy" data-lightbox>'
      );
    });

    // 链接
    s = s.replace(/\[([^\]]+)\]\((\S+?)(?:\s+"([^"]*)")?\)/g, function (_, label, href, title) {
      var external = /^https?:\/\//i.test(href);
      return (
        '<a href="' +
        escapeAttr(href) +
        '"' +
        (title ? ' title="' + escapeAttr(title) + '"' : "") +
        (external ? ' target="_blank" rel="noopener noreferrer"' : "") +
        ">" +
        label +
        "</a>"
      );
    });

    // 强调
    s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, "$1<em>$2</em>");
    s = s.replace(/~~([^~]+)~~/g, "<del>$1</del>");
    s = s.replace(/==([^=]+)==/g, "<mark>$1</mark>");
    s = s.replace(/\n/g, "<br>");

    // 还原行内代码
    s = s.replace(/\u0000(\d+)\u0000/g, function (_, i) {
      return "<code>" + codes[Number(i)] + "</code>";
    });
    // 还原行内公式
    s = s.replace(/\u0001(\d+)\u0001/g, function (_, i) {
      return maths[Number(i)];
    });
    return s;
  }

  /* ---------- 块级解析 ---------- */
  var LIST_RE = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
  var FENCE_RE = /^\s*(`{3,}|~{3,})\s*([\w+#.-]*)\s*$/;
  var HEADING_RE = /^(#{1,4})\s+(.+?)\s*#*\s*$/;
  var HR_RE = /^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/;
  var CALLOUT_RE = /^:::\s*(note|tip|warn|danger)\s*(.*)$/;
  var TABLE_SEP_RE = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;

  function indentWidth(s) {
    var w = 0;
    for (var i = 0; i < s.length; i++) {
      if (s[i] === " ") w += 1;
      else if (s[i] === "\t") w += 4;
      else break;
    }
    return w;
  }

  function isTableStart(lines, i) {
    return (
      i + 1 < lines.length &&
      lines[i].indexOf("|") !== -1 &&
      TABLE_SEP_RE.test(lines[i + 1]) &&
      lines[i].trim() !== ""
    );
  }

  function isBlockStart(lines, i) {
    var line = lines[i];
    if (!line.trim()) return true;
    if (FENCE_RE.test(line)) return true;
    if (HEADING_RE.test(line)) return true;
    if (CALLOUT_RE.test(line)) return true;
    if (/^\s*>/.test(line)) return true;
    if (LIST_RE.test(line)) return true;
    if (HR_RE.test(line)) return true;
    if (isTableStart(lines, i)) return true;
    return false;
  }

  function splitTableRow(line) {
    var s = line.trim();
    if (s.charAt(0) === "|") s = s.slice(1);
    if (s.charAt(s.length - 1) === "|") s = s.slice(0, -1);
    return s.split("|").map(function (c) {
      return c.trim();
    });
  }

  function parseList(lines, start, ctx) {
    var first = lines[start].match(LIST_RE);
    var baseIndent = indentWidth(first[1]);
    var ordered = /\d/.test(first[2]);
    var html = ordered ? "<ol>" : "<ul>";
    var i = start;

    while (i < lines.length) {
      var line = lines[i];
      if (!line.trim()) {
        // 空行：向后看是否仍属于同一个列表
        var j = i + 1;
        while (j < lines.length && !lines[j].trim()) j++;
        if (j < lines.length) {
          var mj = lines[j].match(LIST_RE);
          if (mj && indentWidth(mj[1]) >= baseIndent) {
            i = j;
            continue;
          }
        }
        break;
      }
      var m = line.match(LIST_RE);
      if (!m) break;
      var indent = indentWidth(m[1]);
      if (indent < baseIndent) break;

      if (indent > baseIndent) {
        // 嵌套列表：挂到上一个 li 里
        var sub = parseList(lines, i, ctx);
        if (/<\/li>$/.test(html)) {
          html = html.replace(/<\/li>$/, sub.html + "</li>");
        } else {
          html += sub.html;
        }
        i = sub.next;
        continue;
      }

      var itemOrdered = /\d/.test(m[2]);
      if (itemOrdered !== ordered) break;

      var text = m[3];
      var task = "";
      var tm = text.match(/^\[([ xX])\]\s+(.*)$/);
      if (tm) {
        task = '<input type="checkbox" disabled' + (tm[1].toLowerCase() === "x" ? " checked" : "") + ">";
        text = tm[2];
      }
      i++;
      // 续行（缩进比当前项更深、但不是列表项）
      while (i < lines.length) {
        var l = lines[i];
        if (!l.trim()) break;
        if (LIST_RE.test(l)) break;
        if (indentWidth(l) > baseIndent && !isBlockStart(lines, i)) {
          text += "\n" + l.trim();
          i++;
        } else break;
      }
      html += '<li class="' + (task ? "task-item" : "") + '">' + task + renderInline(text) + "</li>";
    }
    html += ordered ? "</ol>" : "</ul>";
    return { html: html, next: i };
  }

  function parseBlocks(lines, ctx) {
    var out = "";
    var i = 0;
    var n = lines.length;

    while (i < n) {
      var line = lines[i];

      if (!line.trim()) {
        i++;
        continue;
      }

      // 围栏代码块
      var fm = line.match(FENCE_RE);
      if (fm) {
        var fence = fm[1];
        var fenceChar = fence.charAt(0);
        var fenceLen = fence.length;
        var lang = fm[2] || "text";
        var buf = [];
        i++;
        while (i < n) {
          var close = lines[i].match(/^\s*(`{3,}|~{3,})\s*$/);
          if (close && close[1].charAt(0) === fenceChar && close[1].length >= fenceLen) {
            i++;
            break;
          }
          buf.push(lines[i]);
          i++;
        }
        var raw = buf.join("\n");
        var lineCount = buf.length;
        var isLong = lineCount > 24;
        var label = LANG_LABELS[normalizeLang(lang)] || lang.toUpperCase() || "TEXT";
        out +=
          '<div class="code-block' +
          (isLong ? " is-long" : "") +
          '" data-lang="' +
          escapeAttr(normalizeLang(lang)) +
          '">' +
          '<div class="code-head">' +
          '<span class="code-dots"><i></i><i></i><i></i></span>' +
          '<span class="code-lang">' +
          escapeText(label) +
          "</span>" +
          '<button class="code-copy" type="button" data-action="copy-code" aria-label="复制代码">' +
          SVG_COPY +
          "<span>复制</span></button>" +
          "</div>" +
          '<pre><code class="language-' +
          escapeAttr(normalizeLang(lang)) +
          '">' +
          highlight(raw, lang) +
          "</code></pre>" +
          (isLong
            ? '<button class="code-expand" type="button" data-action="expand-code">展开全部 ↓</button>'
            : "") +
          "</div>";
        continue;
      }

      // 提示块
      var cm = line.match(CALLOUT_RE);
      if (cm) {
        var type = cm[1];
        var title = cm[2].trim() || CALLOUT_TITLES[type];
        var inner = [];
        i++;
        while (i < n && !/^:::\s*$/.test(lines[i])) {
          inner.push(lines[i]);
          i++;
        }
        if (i < n) i++; // 跳过结束标记
        out +=
          '<div class="callout callout-' +
          type +
          '"><div class="callout-head">' +
          (CALLOUT_ICONS[type] || "") +
          "<b>" +
          renderInline(title) +
          "</b></div>" +
          '<div class="callout-body">' +
          parseBlocks(inner, ctx) +
          "</div></div>";
        continue;
      }

      // 标题
      var hm = line.match(HEADING_RE);
      if (hm) {
        var level = Math.max(2, Math.min(4, hm[1].length));
        var rawText = hm[2];
        var id = "h-" + ctx.seq++;
        var plain = rawText
          .replace(/`([^`]*)`/g, "$1")
          .replace(/\*\*([^*]+)\*\*/g, "$1")
          .replace(/\*([^*]+)\*/g, "$1")
          .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
          .trim();
        if (level <= 3) ctx.toc.push({ id: id, text: plain, level: level });
        out +=
          "<h" +
          level +
          ' id="' +
          id +
          '">' +
          renderInline(rawText) +
          '<button type="button" class="anchor" data-scroll-to="' +
          id +
          '" aria-label="跳到本节">#</button></h' +
          level +
          ">";
        i++;
        continue;
      }

      // 分割线
      if (HR_RE.test(line)) {
        out += '<hr class="leaf-hr">';
        i++;
        continue;
      }

      // 数学块 $$ ... $$（交给 KaTeX auto-render 处理）
      if (/^\s*\$\$/.test(line)) {
        var mathLines = [];
        var firstTrim = line.trim();
        var closed = false;
        // 单行形式：$$ x = 1 $$
        if (firstTrim.length > 4 && firstTrim.slice(0, 2) === "$$" && firstTrim.slice(-2) === "$$") {
          mathLines.push(firstTrim);
          closed = true;
          i++;
        } else {
          mathLines.push(line);
          i++;
          // 多行形式：闭合行必须是单独一行 $$（避免把相邻公式的 $$$$ 误当闭合）
          while (i < n) {
            mathLines.push(lines[i]);
            if (lines[i].trim() === "$$") {
              closed = true;
              i++;
              break;
            }
            i++;
          }
        }
        out += '<div class="math-block">' + escapeText(mathLines.join("\n")) + "</div>";
        continue;
      }

      // 引用
      if (/^\s*>/.test(line)) {
        var q = [];
        while (i < n && /^\s*>/.test(lines[i])) {
          q.push(lines[i].replace(/^\s*>\s?/, ""));
          i++;
        }
        out += "<blockquote>" + parseBlocks(q, ctx) + "</blockquote>";
        continue;
      }

      // 表格
      if (isTableStart(lines, i)) {
        var head = splitTableRow(lines[i]);
        var aligns = splitTableRow(lines[i + 1]).map(function (c) {
          if (/^:.*:$/.test(c)) return "center";
          if (/^:/.test(c)) return "left";
          if (/:$/.test(c)) return "right";
          return "";
        });
        i += 2;
        var rows = [];
        while (i < n && lines[i].trim() && lines[i].indexOf("|") !== -1) {
          rows.push(splitTableRow(lines[i]));
          i++;
        }
        var t = '<div class="table-wrap"><table><thead><tr>';
        head.forEach(function (c, idx) {
          t += "<th" + (aligns[idx] ? ' style="text-align:' + aligns[idx] + '"' : "") + ">" + renderInline(c) + "</th>";
        });
        t += "</tr></thead><tbody>";
        rows.forEach(function (r) {
          t += "<tr>";
          for (var k = 0; k < head.length; k++) {
            t += "<td" + (aligns[k] ? ' style="text-align:' + aligns[k] + '"' : "") + ">" + renderInline(r[k] || "") + "</td>";
          }
          t += "</tr>";
        });
        t += "</tbody></table></div>";
        out += t;
        continue;
      }

      // 列表
      if (LIST_RE.test(line)) {
        var list = parseList(lines, i, ctx);
        out += list.html;
        i = list.next;
        continue;
      }

      // 单独一行的图片 → figure
      var imgOnly = line.trim().match(/^!\[([^\]]*)\]\((\S+?)(?:\s+"([^"]*)")?\)$/);
      if (imgOnly) {
        out +=
          '<figure class="md-figure"><img src="' +
          escapeAttr(imgOnly[2]) +
          '" alt="' +
          escapeAttr(imgOnly[1]) +
          '" loading="lazy" data-lightbox>' +
          (imgOnly[3] ? "<figcaption>" + renderInline(imgOnly[3]) + "</figcaption>" : "") +
          "</figure>";
        i++;
        continue;
      }

      // 段落
      var para = [line];
      i++;
      while (i < n && !isBlockStart(lines, i)) {
        para.push(lines[i]);
        i++;
      }
      out += "<p>" + renderInline(para.join("\n")) + "</p>";
    }

    return out;
  }

  /* ---------- 对外 API ---------- */
  function render(src, options) {
    var ctx = { toc: [], seq: 1 };
    var lines = String(src || "").replace(/\r\n?/g, "\n").split("\n");
    var html = parseBlocks(lines, ctx);
    return { html: html, toc: ctx.toc };
  }

  function stripMarkdown(src) {
    return String(src || "")
      .replace(/\r\n?/g, "\n")
      .replace(/^:::\s*\w*\s*.*$/gm, "")
      .replace(/^:::\s*$/gm, "")
      .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      .replace(/[`*_~#>|-]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function countWords(src) {
    var text = stripMarkdown(src);
    var cjk = (text.match(/[\u3400-\u9fff]/g) || []).length;
    var latin = (text.match(/[A-Za-z0-9_]+/g) || []).length;
    return cjk + latin;
  }

  function readingTime(src) {
    var words = countWords(src);
    return Math.max(1, Math.round(words / 350));
  }

  window.WakabaMD = {
    render: render,
    highlight: highlight,
    escapeText: escapeText,
    escapeAttr: escapeAttr,
    stripMarkdown: stripMarkdown,
    countWords: countWords,
    readingTime: readingTime,
  };
})();
