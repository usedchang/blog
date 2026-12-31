/* =========================================================
   views-pages.js — CF 统计 / 学习计划 / 友链 / 关于 / 登录
   ========================================================= */
(function () {
  "use strict";

  var S = window.Store;
  var cfg = S.cfg;
  var icon = S.icon;
  var esc = S.esc;
  var H = window.Views.helpers;

  /* =======================================================
     CF 统计（实时读取 Codeforces 公开 API，无需登录 / 数据库）
     ======================================================= */
  var CF_API = "https://codeforces.com/api/";
  var cfCache = {};
  var CF_RANK_COLORS = {
    newbie: "#8a8a8a",
    pupil: "#2e9e5b",
    specialist: "#03a89e",
    expert: "#3b6fd4",
    "candidate master": "#aa4fb5",
    master: "#e69138",
    "international master": "#e69138",
    grandmaster: "#e05252",
    "international grandmaster": "#e05252",
    "legendary grandmaster": "#d92626",
  };

  function cfRankName(rank) {
    if (!rank) return "Unrated";
    return String(rank)
      .split(" ")
      .map(function (w) {
        return w.charAt(0).toUpperCase() + w.slice(1);
      })
      .join(" ");
  }

  function cfShortName(name) {
    var m;
    if ((m = name.match(/Educational Codeforces Round (\d+)/))) return "Edu" + m[1];
    if ((m = name.match(/Codeforces Round (\d+)/))) return m[1];
    if ((m = name.match(/Good Bye (\d{4})/))) return "GB" + m[1].slice(2);
    if ((m = name.match(/Hello (\d{4})/))) return "Hi" + m[1].slice(2);
    if ((m = name.match(/Global Round (\d+)/))) return "G" + m[1];
    if ((m = name.match(/Div\.?\s*(\d)/))) return "D" + m[1];
    return name.replace(/Codeforces|Round/gi, "").trim().slice(0, 5) || name.slice(0, 5);
  }

  function cfErrorText(comment) {
    var c = String(comment || "");
    if (/not found/i.test(c)) return "找不到这个 handle，请检查拼写";
    if (/rate|limit/i.test(c)) return "请求过于频繁，请稍后再试";
    return c || "Codeforces API 返回异常";
  }

  /* 把 CF API 的原始数据整理成页面需要的模型 */
  function buildCfModel(info, rating, submissions, handle) {
    var now = new Date();
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    var hist = (rating || []).map(function (r) {
      var d = new Date(r.ratingUpdateTimeSeconds * 1000);
      var delta = r.newRating - r.oldRating;
      return {
        name: r.contestName,
        short: cfShortName(r.contestName),
        date: S.toISO(d),
        ts: r.ratingUpdateTimeSeconds,
        rating: r.newRating,
        delta: (delta >= 0 ? "+" : "") + delta,
        rank: r.rank,
      };
    });

    var subs = (submissions || []).slice().sort(function (a, b) {
      return b.creationTimeSeconds - a.creationTimeSeconds;
    });

    var solvedSet = {};
    var solvedCount = 0;
    var recent = [];
    var seenRecent = {};
    var acByDay = {};
    var subByDay = {};
    var solved30 = {};
    var diffBuckets = { "800": 0, "1000": 0, "1200": 0, "1400": 0, "1600+": 0 };
    var thirtyStart = new Date(today.getTime() - 29 * 86400000).getTime() / 1000;

    subs.forEach(function (s) {
      var ts = s.creationTimeSeconds;
      var d = new Date(ts * 1000);
      var iso = S.toISO(d);
      subByDay[iso] = (subByDay[iso] || 0) + 1;
      if (s.verdict !== "OK" || !s.problem) return;
      acByDay[iso] = (acByDay[iso] || 0) + 1;
      var key = (s.problem.contestId || "?") + "-" + s.problem.index;
      if (!solvedSet[key]) {
        solvedSet[key] = true;
        solvedCount++;
      }
      if (ts >= thirtyStart && !solved30[key]) {
        solved30[key] = true;
        var pr = s.problem.rating;
        if (pr) {
          if (pr <= 800) diffBuckets["800"]++;
          else if (pr <= 1000) diffBuckets["1000"]++;
          else if (pr <= 1200) diffBuckets["1200"]++;
          else if (pr <= 1400) diffBuckets["1400"]++;
          else diffBuckets["1600+"]++;
        }
      }
      if (!seenRecent[key] && recent.length < 8) {
        seenRecent[key] = true;
        recent.push({
          name: s.problem.index + ". " + s.problem.name,
          rating: s.problem.rating || 0,
          time:
            S.pad2(d.getMonth() + 1) +
            "-" +
            S.pad2(d.getDate()) +
            " " +
            S.pad2(d.getHours()) +
            ":" +
            S.pad2(d.getMinutes()),
          tags: (s.problem.tags || []).slice(0, 3).join(" · "),
        });
      }
    });

    /* 提交热力图窗口：近 16 周（112 天），按周一对齐后正好铺满卡片 */
    var HEAT_DAYS = 112;
    var dailyCounts = [];
    for (var i = HEAT_DAYS - 1; i >= 0; i--) {
      var dd = new Date(today.getTime() - i * 86400000);
      dailyCounts.push(subByDay[S.toISO(dd)] || 0);
    }

    /* 连续打卡：以「当天有 AC」为准，从今天（今天没有则从昨天）往前数 */
    var hasAc = function (iso) {
      return !!acByDay[iso];
    };
    var cursor = new Date(today);
    var streak = 0;
    if (!hasAc(S.toISO(cursor))) cursor.setDate(cursor.getDate() - 1);
    while (hasAc(S.toISO(cursor))) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    }
    var acDays = Object.keys(acByDay).sort();
    var maxStreak = 0;
    var run = 0;
    var prevTs = null;
    acDays.forEach(function (iso) {
      var ts = S.parseDate(iso).getTime();
      run = prevTs !== null && Math.round((ts - prevTs) / 86400000) === 1 ? run + 1 : 1;
      if (run > maxStreak) maxStreak = run;
      prevTs = ts;
    });

    return {
      handle: info.handle || handle,
      rating: info.rating || 0,
      maxRating: info.maxRating || 0,
      rank: info.rank || "",
      maxRank: info.maxRank || "",
      avatar: info.avatar || "",
      organization: info.organization || "",
      solved: solvedCount,
      contests: hist.length,
      streak: streak,
      maxStreak: maxStreak,
      history: hist,
      dailyCounts: dailyCounts,
      difficulty: [
        { label: "800", count: diffBuckets["800"] },
        { label: "1000", count: diffBuckets["1000"] },
        { label: "1200", count: diffBuckets["1200"] },
        { label: "1400", count: diffBuckets["1400"] },
        { label: "1600+", count: diffBuckets["1600+"] },
      ],
      recent: recent,
      totalSubs: subs.length,
      demo: false,
    };
  }

  /* 接口不可用时的兜底演示数据（与真实数据同结构） */
  function demoModel() {
    var d = cfg.cfDemo;
    return {
      handle: d.handle,
      rating: d.rating,
      maxRating: d.maxRating,
      rank: d.rank,
      maxRank: d.maxRank || d.rank,
      avatar: "",
      organization: "",
      solved: d.solved,
      contests: d.contests,
      streak: d.streak,
      maxStreak: d.maxStreak,
      history: d.ratingHistory.map(function (h) {
        return { name: h.name, short: h.short, date: h.date, rating: h.rating, delta: h.delta, rank: h.rank };
      }),
      dailyCounts: d.dailyCounts.slice(),
      difficulty: d.difficulty.map(function (x) {
        return { label: x.label, count: x.count };
      }),
      recent: d.recent.slice(),
      totalSubs: 0,
      demo: true,
    };
  }

  function ratingChart(history) {
    var W = 640,
      Hh = 280,
      padL = 42,
      padR = 18,
      padT = 24,
      padB = 34;
    var innerW = W - padL - padR;
    var innerH = Hh - padT - padB;
    var ratings = history.map(function (h) {
      return h.rating;
    });
    var minR = Math.floor((Math.min.apply(null, ratings) - 80) / 100) * 100;
    var maxR = Math.ceil((Math.max.apply(null, ratings) + 80) / 100) * 100;
    var n = history.length;
    var x = function (i) {
      return padL + (n === 1 ? innerW / 2 : (i / (n - 1)) * innerW);
    };
    var y = function (v) {
      return padT + (1 - (v - minR) / (maxR - minR)) * innerH;
    };

    var svg = '<svg viewBox="0 0 ' + W + " " + Hh + '" role="img" aria-label="Rating 变化曲线">';
    svg +=
      '<defs><linearGradient id="cfArea" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" style="stop-color:var(--primary);stop-opacity:.34"/>' +
      '<stop offset="1" style="stop-color:var(--primary);stop-opacity:0"/>' +
      "</linearGradient></defs>";

    for (var t = 0; t <= 4; t++) {
      var val = Math.round(minR + ((maxR - minR) * t) / 4);
      var gy = y(val);
      svg +=
        '<line class="grid-line" x1="' +
        padL +
        '" y1="' +
        gy.toFixed(1) +
        '" x2="' +
        (W - padR) +
        '" y2="' +
        gy.toFixed(1) +
        '"/>' +
        '<text class="axis-label" x="' +
        (padL - 8) +
        '" y="' +
        (gy + 3.5).toFixed(1) +
        '" text-anchor="end">' +
        val +
        "</text>";
    }

    var pts = history.map(function (h, i) {
      return [x(i), y(h.rating)];
    });
    var line = pts
      .map(function (p, i) {
        return (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1);
      })
      .join(" ");
    var area =
      line +
      " L " +
      pts[pts.length - 1][0].toFixed(1) +
      " " +
      (Hh - padB) +
      " L " +
      pts[0][0].toFixed(1) +
      " " +
      (Hh - padB) +
      " Z";

    svg += '<path class="area" d="' + area + '"/>';
    svg += '<path class="line" d="' + line + '"/>';

    history.forEach(function (h, i) {
      var isBest = h.rating === Math.max.apply(null, ratings);
      svg +=
        '<circle class="dot' +
        (isBest ? " is-best" : "") +
        '" cx="' +
        pts[i][0].toFixed(1) +
        '" cy="' +
        pts[i][1].toFixed(1) +
        '" r="' +
        (isBest ? 5 : 3.6) +
        '"><title>' +
        esc(h.name + " · " + h.date + " · " + h.rating + "（" + h.delta + "）") +
        "</title></circle>";
      if (i % 2 === 0 || i === n - 1) {
        svg +=
          '<text class="axis-label" x="' +
          pts[i][0].toFixed(1) +
          '" y="' +
          (Hh - 12) +
          '" text-anchor="middle">' +
          esc(h.short) +
          "</text>";
      }
    });

    var last = pts[n - 1];
    svg +=
      '<text class="val-label" x="' +
      Math.min(last[0], W - padR - 4) +
      '" y="' +
      (last[1] - 12).toFixed(1) +
      '" text-anchor="end">' +
      ratings[n - 1] +
      "</text>";
    svg += "</svg>";
    return svg;
  }

  /* GitHub 风格贡献热力图：近 N 天，按周一对齐 */
  function cfHeatmap(dailyCounts) {
    var n = dailyCounts.length;
    var now = new Date();
    var end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var start = new Date(end.getFullYear(), end.getMonth(), end.getDate() - (n - 1));
    var byIso = {};
    for (var i = 0; i < n; i++) {
      var d0 = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      byIso[S.toISO(d0)] = dailyCounts[i] || 0;
    }
    var maxC = Math.max.apply(null, dailyCounts.concat([0]));
    // 起始列回退到所在周的周一（周一=0）
    var cursor = new Date(start.getFullYear(), start.getMonth(), start.getDate() - ((start.getDay() + 6) % 7));

    var cells = [];
    var cols = [];
    while (cursor <= end) {
      var inWindow = [];
      for (var dow = 0; dow < 7; dow++) {
        var day = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate());
        var iso = S.toISO(day);
        if (day < start || day > end) {
          cells.push('<span class="cf-cell is-empty" aria-hidden="true"></span>');
        } else {
          var c = byIso[iso] || 0;
          var lv = c === 0 ? 0 : Math.min(4, Math.max(1, Math.ceil((c / maxC) * 4)));
          cells.push('<span class="cf-cell lv-' + lv + '" title="' + iso + " · " + c + ' 次提交"></span>');
          inWindow.push(day);
        }
        cursor.setDate(cursor.getDate() + 1);
      }
      cols.push(inWindow);
    }

    // 月份标签：首列标当月；之后列中出现「1 号」时标新月
    var months = [];
    var lastMonth = -1;
    cols.forEach(function (days, idx) {
      if (!days.length) return;
      var labelMonth = -1;
      days.forEach(function (dd) {
        if (dd.getDate() === 1) labelMonth = dd.getMonth();
      });
      if (idx === 0 && labelMonth === -1) labelMonth = days[0].getMonth();
      if (labelMonth !== -1 && labelMonth !== lastMonth) {
        months.push({ idx: idx, label: labelMonth + 1 + "月" });
        lastMonth = labelMonth;
      }
    });
    var monthHtml = months
      .map(function (mo) {
        return '<span style="grid-column:' + (mo.idx + 1) + '">' + mo.label + "</span>";
      })
      .join("");

    var dows = ["周一", "", "周三", "", "周五", "", ""]
      .map(function (t) {
        return "<span>" + t + "</span>";
      })
      .join("");

    return (
      '<div class="cf-heat" style="--cols:' + cols.length + '">' +
      '<div class="cf-heat-months" style="--cols:' + cols.length + '">' + monthHtml + "</div>" +
      '<div class="cf-heat-body">' +
      '<div class="cf-heat-dows">' + dows + "</div>" +
      '<div class="cf-heat-grid">' + cells.join("") + "</div>" +
      "</div>" +
      '<div class="cf-heat-foot"><div class="cf-heat-legend"><span>Less</span>' +
      '<i class="cf-cell lv-0"></i><i class="cf-cell lv-1"></i><i class="cf-cell lv-2"></i><i class="cf-cell lv-3"></i><i class="cf-cell lv-4"></i>' +
      "<span>More</span></div></div>" +
      "</div>"
    );
  }

  function renderCfModel(m, isReal) {
    var hist = m.history || [];
    var chartHist = hist.slice(-14);
    var maxDaily = Math.max.apply(null, m.dailyCounts.concat([0]));
    var totalDaily = m.dailyCounts.reduce(function (a, b) {
      return a + b;
    }, 0);
    var today = new Date();
    var rankColor = CF_RANK_COLORS[String(m.rank).toLowerCase()] || "#8a8a8a";
    var initial = (m.handle || "?").charAt(0).toUpperCase();

    var heat = cfHeatmap(m.dailyCounts);
    var activeDays = m.dailyCounts.filter(function (c) {
      return c > 0;
    }).length;
    var avgDaily = m.dailyCounts.length ? (totalDaily / m.dailyCounts.length).toFixed(1) : "0.0";
    var heatStats =
      '<div class="cf-heat-stats">' +
      '<div><b>' + activeDays + "</b><span>活跃天数 / " + m.dailyCounts.length + "</span></div>" +
      '<div><b>' + maxDaily + "</b><span>单日最高提交</span></div>" +
      '<div><b>' + avgDaily + "</b><span>日均提交</span></div>" +
      "</div>";

    var maxDiff = Math.max.apply(
      null,
      m.difficulty.map(function (x) {
        return x.count;
      }).concat([0])
    );
    var diffTotal = m.difficulty.reduce(function (a, b) {
      return a + b.count;
    }, 0);
    var diffRows = m.difficulty
      .map(function (x) {
        return (
          '<div class="cf-diff-row"><span class="lv">' +
          esc(x.label) +
          '</span><span class="track"><i style="width:' +
          (maxDiff ? Math.round((x.count / maxDiff) * 100) : 0) +
          '%"></i></span><span class="n">' +
          x.count +
          "</span></div>"
        );
      })
      .join("");

    var recentRows = m.recent.length
      ? m.recent
          .map(function (r) {
            var lvl = r.rating >= 1600 ? 1600 : r.rating >= 1400 ? 1400 : r.rating >= 1200 ? 1200 : r.rating >= 1000 ? 1000 : 800;
            return (
              "<tr><td class=\"prob\">" +
              esc(r.name) +
              "<small>" +
              esc(r.tags) +
              "</small></td>" +
              "<td>" +
              (r.rating ? '<span class="rating-chip r-' + lvl + '">' + r.rating + "</span>" : '<span class="muted">—</span>') +
              "</td>" +
              '<td><span class="verdict-ac">✓ AC</span></td>' +
              "<td>" +
              esc(r.time) +
              "</td></tr>"
            );
          })
          .join("")
      : '<tr><td colspan="4" class="muted" style="text-align:center;padding:26px 10px">还没有 AC 记录，先去 A 一题吧</td></tr>';

    var contestRows = hist.length
      ? hist
          .slice(-6)
          .reverse()
          .map(function (h) {
            var up = String(h.delta).charAt(0) === "+";
            return (
              "<tr><td class=\"prob\">" +
              esc(h.name) +
              "<small>" +
              esc(h.date) +
              "</small></td>" +
              "<td>#" +
              h.rank +
              "</td>" +
              '<td class="' +
              (up ? "delta-up" : "delta-down") +
              '">' +
              esc(h.delta) +
              "</td>" +
              "<td><b>" +
              h.rating +
              "</b></td></tr>"
            );
          })
          .join("")
      : '<tr><td colspan="4" class="muted" style="text-align:center;padding:26px 10px">还没有 Rated 比赛记录</td></tr>';

    return (
      '<div class="cf-grid">' +
      '<section class="cf-card cf-profile reveal">' +
      '<div class="cf-avatar">' +
      (m.avatar ? '<img src="' + esc(m.avatar) + '" alt="' + esc(m.handle) + ' 的头像" loading="lazy" onerror="this.remove()">' : "") +
      "<span>" +
      esc(initial) +
      "</span></div>" +
      '<div class="cf-handle">' +
      esc(m.handle) +
      "</div>" +
      '<div class="cf-rank" style="--rank-color:' +
      rankColor +
      '"><i></i>' +
      esc(cfRankName(m.rank)) +
      (m.rating ? " · " + m.rating : "") +
      "</div>" +
      (m.organization ? '<p class="cf-org">' + esc(m.organization) + "</p>" : "") +
      '<div class="cf-stats">' +
      "<div><b>" +
      (m.rating || "—") +
      "</b><span>当前 Rating</span></div>" +
      "<div><b>" +
      (m.maxRating || "—") +
      "</b><span>最高 Rating</span></div>" +
      "<div><b>" +
      m.solved +
      "</b><span>通过题目</span></div>" +
      "<div><b>" +
      m.contests +
      "</b><span>参赛场次</span></div>" +
      "<div><b>" +
      m.streak +
      "</b><span>连续打卡</span></div>" +
      "<div><b>" +
      m.maxStreak +
      "</b><span>最长连续</span></div>" +
      "</div>" +
      '<p class="cf-note">' +
      icon("flame", "icon") +
      (isReal
        ? " 共读取 " + m.totalSubs + " 条提交记录" + (m.maxRank ? " · 最高段位 " + esc(cfRankName(m.maxRank)) : "")
        : " 最近状态不错，继续保持每天至少一道题。") +
      "</p>" +
      "</section>" +
      '<section class="cf-card reveal">' +
      "<h3>" +
      icon("trending-up") +
      "Rating 变化" +
      '<span class="chip chip-cat">近 ' +
      chartHist.length +
      " 场</span></h3>" +
      (chartHist.length
        ? '<div class="cf-chart">' + ratingChart(chartHist) + "</div>"
        : '<div class="empty-state" style="padding:40px 16px"><b>还没有 Rating 记录</b><p>打一场 Rated 比赛后这里就会出现曲线。</p></div>') +
      "</section>" +
      "</div>" +
      '<div class="cf-grid-2">' +
      '<section class="cf-card reveal">' +
      "<h3>" +
      icon("calendar") +
      (m.dailyCounts.length >= 56 && m.dailyCounts.length % 7 === 0
        ? "近 " + m.dailyCounts.length / 7 + " 周提交"
        : "近 " + m.dailyCounts.length + " 天提交") +
      '<span class="chip chip-cat">共 ' +
      totalDaily +
      " 次</span></h3>" +
      '<div class="cf-heat-wrap">' +
      heat +
      heatStats +
      "</div>" +
      "</section>" +
      '<section class="cf-card reveal">' +
      "<h3>" +
      icon("layers") +
      "近 30 天 AC 难度分布" +
      '<span class="chip chip-gold">' +
      diffTotal +
      " 题</span></h3>" +
      '<div class="cf-diff">' +
      diffRows +
      "</div>" +
      '<p class="muted" style="margin-top:14px;font-size:.78rem">' +
      (diffTotal ? "按最近 30 天去重后的 AC 题目统计。" : "最近 30 天还没有 AC 记录。") +
      "</p>" +
      "</section>" +
      "</div>" +
      '<div class="cf-grid-2">' +
      '<section class="cf-card reveal">' +
      "<h3>" +
      icon("circle-check") +
      "近期通过" +
      '<span class="chip chip-cat">最近 ' +
      m.recent.length +
      " 题</span></h3>" +
      '<div class="cf-table-wrap"><table class="cf-table"><thead><tr><th>题目</th><th>难度</th><th>结果</th><th>时间</th></tr></thead><tbody>' +
      recentRows +
      "</tbody></table></div>" +
      "</section>" +
      '<section class="cf-card reveal">' +
      "<h3>" +
      icon("trophy") +
      "近期比赛" +
      '<span class="chip chip-cat">最近 ' +
      Math.min(6, hist.length) +
      " 场</span></h3>" +
      '<div class="cf-table-wrap"><table class="cf-table"><thead><tr><th>比赛</th><th>排名</th><th>变化</th><th>Rating</th></tr></thead><tbody>' +
      contestRows +
      "</tbody></table></div>" +
      "</section>" +
      "</div>"
    );
  }

  function cfSkeleton() {
    return (
      '<div class="cf-grid">' +
      '<div class="cf-skeleton" style="height:356px"></div>' +
      '<div class="cf-skeleton" style="height:356px"></div>' +
      "</div>" +
      '<div class="cf-grid-2">' +
      '<div class="cf-skeleton" style="height:236px"></div>' +
      '<div class="cf-skeleton" style="height:236px"></div>' +
      "</div>"
    );
  }

  function cfInner(handle) {
    var st = cfCache[handle] || { status: "loading" };
    var html = "";

    if (st.status === "ok") {
      var t = new Date(st.at);
      html +=
        '<div class="cf-live">' +
        icon("circle-check") +
        "<span>数据来自 Codeforces 公开 API · <b>@" +
        esc(handle) +
        "</b> · 更新于 " +
        S.pad2(t.getHours()) +
        ":" +
        S.pad2(t.getMinutes()) +
        '</span><button class="section-link" type="button" data-cf-refresh>' +
        icon("refresh") +
        "刷新</button></div>";
    } else if (st.status === "error") {
      html +=
        '<div class="demo-banner">' +
        icon("alert") +
        "<div><b>查询失败</b> · " +
        esc(st.error) +
        "。下方展示的是演示数据，修改 handle 后可以重试。</div></div>";
    } else {
      html +=
        '<div class="cf-live is-loading">' +
        icon("refresh") +
        "<span>正在从 Codeforces 拉取 <b>@" +
        esc(handle) +
        "</b> 的数据…</span></div>";
    }

    html +=
      '<form class="cf-query" id="cfQuery" autocomplete="off">' +
      '<div class="field-control">' +
      icon("user") +
      '<input id="cfHandle" type="text" value="' +
      esc(handle) +
      '" placeholder="输入 Codeforces handle，如 tourist" aria-label="Codeforces handle" spellcheck="false">' +
      "</div>" +
      '<button class="btn btn-primary" type="submit">' +
      icon("search") +
      "查询</button>" +
      '<span class="muted" style="font-size:.8rem">直接读取公开 API · 无需登录与数据库</span>' +
      "</form>";

    if (st.status === "ok") {
      html += renderCfModel(st.data, true);
    } else if (st.status === "error") {
      html += renderCfModel(demoModel(), false);
    } else {
      html += cfSkeleton();
    }
    return html;
  }

  function fetchCf(handle) {
    cfCache[handle] = { status: "loading" };
    rerenderCf(handle);

    var ctrl = new AbortController();
    var timer = setTimeout(function () {
      ctrl.abort();
    }, 25000);
    var get = function (path) {
      return fetch(CF_API + path, { signal: ctrl.signal, cache: "no-store" }).then(function (r) {
        return r
          .json()
          .catch(function () {
            return null;
          })
          .then(function (j) {
            if (j && j.status === "FAILED") throw new Error(cfErrorText(j.comment));
            if (!r.ok) throw new Error("Codeforces 返回 HTTP " + r.status);
            return j;
          });
      });
    };

    Promise.all([
      get("user.info?handles=" + encodeURIComponent(handle)),
      get("user.rating?handle=" + encodeURIComponent(handle)),
      get("user.status?handle=" + encodeURIComponent(handle) + "&from=1&count=10000"),
    ])
      .then(function (res) {
        clearTimeout(timer);
        var info = res[0],
          rating = res[1],
          status = res[2];
        if (info.status !== "OK") throw new Error(cfErrorText(info.comment));
        if (rating.status !== "OK") throw new Error(cfErrorText(rating.comment));
        if (status.status !== "OK") throw new Error(cfErrorText(status.comment));
        var model = buildCfModel(info.result[0], rating.result || [], status.result || [], handle);
        cfCache[handle] = { status: "ok", data: model, at: Date.now() };
        rerenderCf(handle);
      })
      .catch(function (err) {
        clearTimeout(timer);
        var msg = err && err.message ? err.message : "网络错误";
        if (err && err.name === "AbortError") msg = "请求超时，请检查网络（Codeforces 在国内访问可能较慢）";
        else if (err instanceof TypeError) msg = "无法连接 Codeforces API（可能是网络或跨域限制）";
        cfCache[handle] = { status: "error", error: msg, at: Date.now() };
        rerenderCf(handle);
      });
  }

  function rerenderCf(handle) {
    var root = document.getElementById("cfRoot");
    if (!root || root.getAttribute("data-handle") !== handle) return;
    root.innerHTML = cfInner(handle);
    if (window.App && window.App.observeReveal) window.App.observeReveal(root);
  }

  function ensureCf(handle, force) {
    handle = String(handle || "").trim();
    if (!/^[A-Za-z0-9_.-]{1,32}$/.test(handle)) {
      cfCache[handle] = { status: "error", error: "handle 只能包含字母、数字、下划线、点和短横线", at: Date.now() };
      rerenderCf(handle);
      return;
    }
    var st = cfCache[handle];
    if (st && st.status === "loading") return;
    if (st && st.status === "ok" && !force) return;
    fetchCf(handle);
  }

  function cf(route) {
    var handle =
      (route && route.query && String(route.query.handle || "").trim()) ||
      (cfg.cfDemo && cfg.cfDemo.handle) ||
      "usedchang";
    return (
      H.pageHero({
        crumbs: [{ label: "首页", href: "#/" }, { label: "CF 统计" }],
        icon: "activity",
        title: "CF 统计",
        desc: "实时读取 Codeforces 公开数据：Rating 曲线、近 30 天提交、难度分布、近期 AC 与比赛记录。",
      }) +
      '<div class="container" id="cfRoot" data-handle="' +
      esc(handle) +
      '">' +
      cfInner(handle) +
      "</div>"
    );
  }

  function mountCf(route) {
    var root = document.getElementById("cfRoot");
    if (!root) return;
    var handle = root.getAttribute("data-handle") || "usedchang";

    if (!root._cfBound) {
      root._cfBound = true;
      root.addEventListener("submit", function (e) {
        if (!e.target || e.target.id !== "cfQuery") return;
        e.preventDefault();
        var val = (document.getElementById("cfHandle").value || "").trim();
        if (!val) {
          S.toast("请先输入 Codeforces handle", "warn");
          return;
        }
        var cur = window.App ? window.App.currentRoute() : { name: "cf", query: {} };
        if (cur.name === "cf" && (cur.query.handle || cfg.cfDemo.handle || "usedchang") === val) {
          ensureCf(val, true);
        } else {
          location.hash = "#/cf?handle=" + encodeURIComponent(val);
        }
      });
      root.addEventListener("click", function (e) {
        if (e.target.closest("[data-cf-refresh]")) {
          ensureCf(root.getAttribute("data-handle"), true);
        }
      });
    }
    ensureCf(handle, false);
  }

  /* =======================================================
     学习计划（localStorage）
     ======================================================= */
  var PLAN_KEY = "wakaba-plan-v1";
  var PLAN_MAX = 3;
  var PLAN_STATUS = {
    none: { label: "未标记", icon: "circle-dash", next: "done" },
    done: { label: "已完成", icon: "circle-check", next: "part" },
    part: { label: "部分完成", icon: "circle-half", next: "todo" },
    todo: { label: "未完成", icon: "circle", next: "none" },
  };
  var planData = null;
  var planView = null;
  var planSelected = null;

  function planToday() {
    var d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }

  function planInit() {
    if (planData) return;
    var stored = S.storageGet(PLAN_KEY, null);
    if (!stored || typeof stored !== "object") {
      stored = {};
      var today = planToday();
      Object.keys(cfg.planSeed).forEach(function (off) {
        var dt = new Date(today);
        dt.setDate(dt.getDate() + Number(off));
        stored[S.toISO(dt)] = cfg.planSeed[off].map(function (e) {
          return { text: e.text, status: e.status || "none" };
        });
      });
      S.storageSet(PLAN_KEY, stored);
    }
    planData = stored;
    var now = planToday();
    if (!planView) planView = { y: now.getFullYear(), m: now.getMonth() };
    if (!planSelected) planSelected = S.toISO(now);
  }

  function planPersist() {
    S.storageSet(PLAN_KEY, planData);
  }

  function planMonthStats(y, m) {
    var total = 0,
      done = 0,
      part = 0,
      todo = 0,
      none = 0,
      days = 0;
    Object.keys(planData).forEach(function (k) {
      var d = S.parseDate(k);
      if (d.getFullYear() !== y || d.getMonth() !== m) return;
      var evs = planData[k] || [];
      if (evs.length) days++;
      evs.forEach(function (e) {
        total++;
        if (e.status === "done") done++;
        else if (e.status === "part") part++;
        else if (e.status === "todo") todo++;
        else none++;
      });
    });
    return {
      total: total,
      done: done,
      part: part,
      todo: todo,
      none: none,
      days: days,
      rate: total ? Math.round((done / total) * 100) : 0,
    };
  }

  function planStreak() {
    var isPerfect = function (iso) {
      var evs = planData[iso];
      return !!evs && evs.length > 0 && evs.every(function (e) {
        return e.status === "done";
      });
    };
    var cursor = planToday();
    var streak = 0;
    if (!isPerfect(S.toISO(cursor))) cursor.setDate(cursor.getDate() - 1);
    while (isPerfect(S.toISO(cursor))) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  }

  function planInner() {
    planInit();
    var y = planView.y,
      m = planView.m;
    var todayIso = S.toISO(planToday());
    var stats = planMonthStats(y, m);
    var streak = planStreak();
    var first = new Date(y, m, 1);
    var offset = (first.getDay() + 6) % 7; // 周一开头
    var daysInMonth = new Date(y, m + 1, 0).getDate();
    var totalCells = Math.ceil((offset + daysInMonth) / 7) * 7;
    var weekNames = ["一", "二", "三", "四", "五", "六", "日"];

    var cells = "";
    for (var i = 0; i < totalCells; i++) {
      var dt = new Date(y, m, 1 - offset + i);
      var iso = S.toISO(dt);
      var evs = planData[iso] || [];
      var cls = ["cal-cell"];
      if (dt.getMonth() !== m) cls.push("is-other");
      if (iso === todayIso) cls.push("is-today");
      if (iso === planSelected) cls.push("is-selected");
      cells +=
        '<button class="' +
        cls.join(" ") +
        '" type="button" data-plan-day="' +
        iso +
        '" aria-label="' +
        iso +
        '">' +
        '<span class="cal-day">' +
        dt.getDate() +
        "</span>" +
        (iso === todayIso ? '<span class="cal-today-tag">今天</span>' : "") +
        evs
          .slice(0, 2)
          .map(function (e) {
            return '<span class="cal-ev st-' + e.status + '">' + esc(e.text || "（未填写）") + "</span>";
          })
          .join("") +
        (evs.length
          ? '<span class="cal-dots">' +
            evs
              .slice(0, 3)
              .map(function (e) {
                return '<i class="st-' + e.status + '"></i>';
              })
              .join("") +
            "</span>"
          : "") +
        "</button>";
    }

    var weekHead = weekNames
      .map(function (w) {
        return '<div class="cal-week">' + w + "</div>";
      })
      .join("");

    /* editor */
    var selDate = S.parseDate(planSelected);
    var selEvs = planData[planSelected] || [];
    var weekLabel = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"][selDate.getDay()];
    var editorRows = selEvs.length
      ? selEvs
          .map(function (e, idx) {
            var st = PLAN_STATUS[e.status] || PLAN_STATUS.none;
            return (
              '<div class="pe-row">' +
              '<button class="pe-status st-' +
              e.status +
              '" type="button" data-plan-cycle="' +
              idx +
              '" title="' +
              st.label +
              '，点击切换状态" aria-label="切换状态：' +
              st.label +
              '">' +
              icon(st.icon) +
              "</button>" +
              '<input class="pe-input" type="text" maxlength="40" value="' +
              esc(e.text) +
              '" placeholder="写点什么，比如：补完 Round 1087 的 E 题" data-plan-input="' +
              idx +
              '" aria-label="事件内容">' +
              '<button class="pe-del" type="button" data-plan-del="' +
              idx +
              '" aria-label="删除事件">' +
              icon("trash") +
              "</button></div>"
            );
          })
          .join("")
      : '<p class="plan-empty">这一天还没有安排。<br>点下面的按钮，写下第一件想做的事吧。</p>';

    return (
      '<div class="plan-stats">' +
      '<div class="stat-card"><span class="stat-icon">' +
      icon("trending-up") +
      "</span><div><b>" +
      stats.rate +
      '%</b><span>本月完成率</span></div></div>' +
      '<div class="stat-card"><span class="stat-icon" style="--si:#96691a;--si-bg:var(--gold-soft)">' +
      icon("flame") +
      "</span><div><b>" +
      streak +
      '</b><span>连续打卡（天）</span></div></div>' +
      '<div class="stat-card"><span class="stat-icon" style="--si:#3c6b97;--si-bg:var(--blue-soft)">' +
      icon("layers") +
      "</span><div><b>" +
      stats.total +
      "</b><span>本月事件</span></div></div>" +
      '<div class="stat-card"><span class="stat-icon" style="--si:#a2585c;--si-bg:var(--rose-soft)">' +
      icon("circle-check") +
      "</span><div><b>" +
      stats.done +
      "</b><span>本月已完成</span></div></div>" +
      "</div>" +
      '<div class="plan-layout">' +
      '<section class="cal-card">' +
      '<div class="cal-head">' +
      '<h3 class="cal-title">' +
      y +
      " 年 " +
      (m + 1) +
      " 月<small>MONTHLY PLAN</small></h3>" +
      '<div class="cal-nav">' +
      '<button class="icon-btn" type="button" data-plan-nav="prev" aria-label="上个月">' +
      icon("chevron-left") +
      "</button>" +
      '<button class="today-btn" type="button" data-plan-nav="today">回到今天</button>' +
      '<button class="icon-btn" type="button" data-plan-nav="next" aria-label="下个月">' +
      icon("chevron-right") +
      "</button>" +
      "</div>" +
      "</div>" +
      '<div class="cal-grid">' +
      weekHead +
      cells +
      "</div>" +
      "</section>" +
      '<div class="plan-side">' +
      '<section class="plan-editor">' +
      '<div class="plan-editor-head"><div><h3>' +
      (selDate.getMonth() + 1) +
      " 月 " +
      selDate.getDate() +
      " 日 · " +
      weekLabel +
      "</h3><span>" +
      (planSelected === todayIso ? "今天" : "计划安排") +
      " · 共 " +
      selEvs.length +
      " 件事</span></div>" +
      (planSelected === todayIso ? '<span class="chip chip-gold">今天</span>' : "") +
      "</div>" +
      '<div class="plan-legend"><span><i class="st-none"></i>未标记</span><span><i class="st-done"></i>已完成</span><span><i class="st-part"></i>部分完成</span><span><i class="st-todo"></i>未完成</span></div>' +
      editorRows +
      '<button class="pe-add" type="button" data-plan-add' +
      (selEvs.length >= PLAN_MAX ? " disabled" : "") +
      ">" +
      icon("plus") +
      "添加事件（" +
      selEvs.length +
      " / " +
      PLAN_MAX +
      "）</button>" +
      '<p class="plan-note">' +
      icon("info") +
      "点击左侧圆形按钮切换完成状态，内容会自动保存在本机浏览器里。</p>" +
      "</section>" +
      '<section class="plan-side-card">' +
      "<h4>" +
      icon("sparkles") +
      "怎么用" +
      "</h4>" +
      "<p>点击日历里的任意一天，在右侧写下当天的安排，每格最多 3 件。状态按「未标记 → 已完成 → 部分完成 → 未完成」循环切换。</p>" +
      "<p>本月已记录 " +
      stats.days +
      " 天、共 " +
      stats.total +
      " 件事，其中 " +
      stats.part +
      " 件完成了一部分、" +
      stats.todo +
      " 件还没做完。</p>" +
      "</section>" +
      "</div>" +
      "</div>"
    );
  }

  function plan() {
    return (
      H.pageHero({
        crumbs: [{ label: "首页", href: "#/" }, { label: "学习计划" }],
        icon: "calendar",
        title: "学习计划",
        desc: "按月份铺开每一天：选一个日期，写下今天想完成的事，再一点点把它们点亮。",
      }) +
      '<div class="container" id="planRoot">' +
      planInner() +
      "</div>"
    );
  }

  function mountPlan() {
    planInit();
    var root = document.getElementById("planRoot");
    if (!root) return;

    function rerender(focusInput) {
      root.innerHTML = planInner();
      if (typeof focusInput === "number") {
        var inp = root.querySelector('[data-plan-input="' + focusInput + '"]');
        if (inp) inp.focus();
      }
    }

    function selectDay(iso) {
      planSelected = iso;
      var d = S.parseDate(iso);
      planView = { y: d.getFullYear(), m: d.getMonth() };
    }

    root.addEventListener("click", function (e) {
      var nav = e.target.closest("[data-plan-nav]");
      if (nav) {
        var dir = nav.getAttribute("data-plan-nav");
        if (dir === "today") {
          var now = planToday();
          planView = { y: now.getFullYear(), m: now.getMonth() };
          planSelected = S.toISO(now);
        } else {
          var d = new Date(planView.y, planView.m + (dir === "next" ? 1 : -1), 1);
          planView = { y: d.getFullYear(), m: d.getMonth() };
        }
        rerender();
        return;
      }
      var day = e.target.closest("[data-plan-day]");
      if (day) {
        selectDay(day.getAttribute("data-plan-day"));
        rerender();
        return;
      }
      var add = e.target.closest("[data-plan-add]");
      if (add) {
        var evs = planData[planSelected] || (planData[planSelected] = []);
        if (evs.length < PLAN_MAX) {
          evs.push({ text: "", status: "none" });
          planPersist();
          rerender(evs.length - 1);
        }
        return;
      }
      var cyc = e.target.closest("[data-plan-cycle]");
      if (cyc) {
        var i = Number(cyc.getAttribute("data-plan-cycle"));
        var list = planData[planSelected] || [];
        if (list[i]) {
          list[i].status = (PLAN_STATUS[list[i].status] || PLAN_STATUS.none).next;
          planPersist();
          rerender();
        }
        return;
      }
      var del = e.target.closest("[data-plan-del]");
      if (del) {
        var j = Number(del.getAttribute("data-plan-del"));
        var arr = planData[planSelected] || [];
        arr.splice(j, 1);
        if (!arr.length) delete planData[planSelected];
        planPersist();
        rerender();
      }
    });

    root.addEventListener("input", function (e) {
      var inp = e.target.closest("[data-plan-input]");
      if (!inp) return;
      var idx = Number(inp.getAttribute("data-plan-input"));
      var list = planData[planSelected] || [];
      if (list[idx]) {
        list[idx].text = inp.value;
        planPersist();
      }
    });

    root.addEventListener("change", function (e) {
      var inp = e.target.closest("[data-plan-input]");
      if (inp) rerender();
    });
  }

  /* =======================================================
     友链
     ======================================================= */
  function friends() {
    var cards = cfg.friends
      .map(function (f, i) {
        return (
          '<a class="friend-card reveal" style="--delay:' +
          i * 70 +
          'ms" href="' +
          esc(f.url) +
          '" target="_blank" rel="noopener">' +
          '<span class="friend-avatar" style="--c1:' +
          f.tone[0] +
          ";--c2:" +
          f.tone[1] +
          '">' +
          esc(f.initial) +
          "</span>" +
          '<span class="friend-info"><b>' +
          esc(f.name) +
          "</b><p>" +
          esc(f.desc) +
          "</p></span>" +
          icon("arrow-up-right") +
          "</a>"
        );
      })
      .join("");

    return (
      H.pageHero({
        crumbs: [{ label: "首页", href: "#/" }, { label: "友链" }],
        icon: "link",
        title: "友链",
        desc: "山水有相逢，链接也是。这里是一些我常去串门的小站。",
      }) +
      '<div class="container">' +
      '<div class="friend-grid">' +
      cards +
      "</div>" +
      '<section class="apply-card reveal">' +
      "<div>" +
      "<h3>" +
      icon("sparkles") +
      "申请友链" +
      "</h3>" +
      "<p>欢迎交换友链。希望你的站点内容原创、能正常访问，并且已经稳定运行一段时间。</p>" +
      '<ul class="apply-list">' +
      "<li>" +
      icon("circle-check") +
      "先把本站加入你的友链列表</li>" +
      "<li>" +
      icon("circle-check") +
      "站点内容以原创为主，广告不要太多</li>" +
      "<li>" +
      icon("circle-check") +
      "把下面的信息发到邮箱，我看到后会尽快添加</li>" +
      "</ul>" +
      '<a class="btn btn-primary" href="mailto:' +
      esc(cfg.site.email) +
      '?subject=%E5%8F%8B%E9%93%BE%E7%94%B3%E8%AF%B7">' +
      icon("mail") +
      "发邮件申请</a>" +
      "</div>" +
      '<div class="apply-code">' +
      "<b>站点名称：</b>若叶手记<br>" +
      "<b>站点链接：</b>https://example.com<br>" +
      "<b>头像链接：</b>https://example.com/avatar.png<br>" +
      "<b>一句话简介：</b>憧憬成为人类的 xcpcer 的小站" +
      "</div>" +
      "</section>" +
      "</div>"
    );
  }

  /* =======================================================
     关于
     ======================================================= */
  function about() {
    var site = cfg.site;
    var a = cfg.about;
    var latest = S.posts[0];

    var exp = a.experience
      .map(function (e) {
        return (
          '<div class="exp-item' +
          (e.medal ? " is-medal" : "") +
          '"><span class="exp-year">' +
          esc(e.year) +
          '</span><div class="exp-body"><b>' +
          esc(e.title) +
          (e.medal
            ? '<span class="medal medal-' +
              (e.medal === "金牌" ? "gold" : e.medal === "银牌" ? "silver" : e.medal === "铜牌" ? "bronze" : "iron") +
              '">' +
              esc(e.medal) +
              "</span>"
            : "") +
          "</b><span>" +
          esc(e.desc) +
          "</span></div></div>"
        );
      })
      .join("");

    var skills = a.skills
      .map(function (s) {
        return '<span class="skill-chip">' + esc(s) + "</span>";
      })
      .join("");

    return (
      '<div class="about-page">' +
      '<div class="container" style="padding-top:112px">' +
      H.crumbs([{ label: "首页", href: "#/" }, { label: "关于" }]) +
      '<section class="about-hero reveal">' +
      '<div class="about-intro">' +
      '<span class="eyebrow">Hello, World</span>' +
      "<h1>你好，我是 <em>" +
      esc(site.author) +
      "</em></h1>" +
      "<p>" +
      esc(a.intro[0]) +
      "</p>" +
      "<p>" +
      esc(a.intro[1]) +
      "</p>" +
      '<div class="about-chips">' +
      '<span class="chip chip-cat">' +
      icon("leaf") +
      "若叶色主题</span>" +
      '<span class="chip chip-gold">xcpcer</span>' +
      '<span class="chip chip-blue">Vue + Supabase 预备役</span>' +
      "</div>" +
      '<div class="about-actions">' +
      '<a class="btn btn-primary" href="#/posts">' +
      icon("book") +
      "读读文章</a>" +
      '<a class="btn btn-outline" href="mailto:' +
      esc(site.email) +
      '">' +
      icon("mail") +
      "写封信</a>" +
      '<a class="btn btn-outline" href="' +
      esc(site.oldBlog) +
      '" target="_blank" rel="noopener">' +
      icon("external") +
      "旧版博客</a>" +
      "</div>" +
      "</div>" +
      '<figure class="about-portrait">' +
      '<img src="assets/img/portrait-mutsumi.webp" alt="若叶睦 · 背景插画" loading="lazy">' +
      "<figcaption>若叶睦</figcaption>" +
      "</figure>" +
      "</section>" +
      '<div class="about-grid">' +
      '<div class="about-main">' +
      '<section class="about-block reveal"><h2>' +
      icon("user") +
      "关于我</h2><p>" +
      esc(a.intro[2]) +
      "</p><p>除了刷题，我还在慢慢学着做点好看的东西：这个小站就是最近的作业。喜欢绿色、水彩、安静的雨天，以及一切能让人慢下来的事物。</p></section>" +
      '<section class="about-block reveal"><h2>' +
      icon("trophy") +
      "比赛经历</h2>" +
      '<div class="exp-list">' +
      exp +
      "</div></section>" +
      '<section class="about-block reveal"><h2>' +
      icon("sparkles") +
      "技能树</h2>" +
      '<div class="skill-cloud">' +
      skills +
      "</div></section>" +
      "</div>" +
      '<aside class="about-side">' +
      '<section class="side-card"><h3>' +
      icon("info") +
      "站点信息</h3>" +
      '<dl class="info-list">' +
      "<div><dt>建站时间</dt><dd>" +
      S.formatDate(site.since, "mono") +
      "</dd></div>" +
      "<div><dt>已运行</dt><dd>" +
      S.daysSince(site.since) +
      " 天</dd></div>" +
      "<div><dt>文章总数</dt><dd>" +
      S.posts.length +
      " 篇</dd></div>" +
      "<div><dt>累计字数</dt><dd>" +
      S.formatWords(S.totalWords()) +
      " 字</dd></div>" +
      "<div><dt>最近更新</dt><dd>" +
      S.formatDate(latest.date, "mono") +
      "</dd></div>" +
      "<div><dt>当前主题</dt><dd>若叶色 · Wakaba</dd></div>" +
      "</dl></section>" +
      '<section class="side-card"><h3>' +
      icon("send") +
      "找到我</h3>" +
      '<dl class="info-list">' +
      '<div><dt>邮箱</dt><dd><a href="mailto:' +
      esc(site.email) +
      '">' +
      esc(site.email) +
      "</a></dd></div>" +
      "<div><dt>旧版博客</dt><dd><a href=\"" +
      esc(site.oldBlog) +
      '" target="_blank" rel="noopener">cnblogs.com/usedchang</a></dd></div>' +
      "<div><dt>GitHub</dt><dd><a href=\"https://github.com/usedchang\" target=\"_blank\" rel=\"noopener\">github.com/usedchang</a></dd></div>" +
      "<div><dt>Codeforces</dt><dd><a href=\"https://codeforces.com/profile/usedchang\" target=\"_blank\" rel=\"noopener\">usedchang</a></dd></div>" +
      "</dl></section>" +
      '<section class="side-card"><h3>' +
      icon("shield") +
      "小小声明</h3>" +
      '<p style="font-size:.82rem;line-height:1.85;color:var(--ink-3)">' +
      esc(site.announcement.text) +
      "</p></section>" +
      "</aside>" +
      "</div>" +
      "</div>" +
      "</div>"
    );
  }

  /* =======================================================
     登录 / 注册（服务端占位）
     ======================================================= */
  function login() {
    var site = cfg.site;
    return (
      '<section class="login-wrap"><div class="container">' +
      '<div class="login-card">' +
      '<div class="login-visual">' +
      '<a class="brand" href="#/">' +
      '<span class="brand-mark">' +
      S.logo +
      "</span>" +
      '<span class="brand-text"><b>' +
      esc(site.title) +
      "</b><i>" +
      esc(site.en) +
      "</i></span></a>" +
      '<div class="login-quote"><p>若叶之下，<br>亦有花开。</p><span>登录后，继续记录你的算法旅程</span></div>' +
      "</div>" +
      '<div class="login-form">' +
      '<h1 id="authTitle">欢迎回来</h1>' +
      '<p class="lead" id="authLead">登录后可参与评论、同步学习计划与 CF 统计。</p>' +
      '<div class="auth-tabs" role="tablist">' +
      '<button class="auth-tab is-active" type="button" data-auth-tab="login" role="tab">登录</button>' +
      '<button class="auth-tab" type="button" data-auth-tab="signup" role="tab">注册</button>' +
      "</div>" +
      '<form class="auth-form" id="authForm" novalidate>' +
      '<div class="field" id="authUsernameField" hidden>' +
      "<label for=\"authUsername\">用户名</label>" +
      '<div class="field-control">' +
      icon("user") +
      '<input id="authUsername" name="username" type="text" maxlength="24" placeholder="想让大家怎么称呼你" autocomplete="nickname">' +
      "</div></div>" +
      '<div class="field"><label for="authEmail">邮箱</label>' +
      '<div class="field-control">' +
      icon("mail") +
      '<input id="authEmail" name="email" type="email" placeholder="you@example.com" autocomplete="email" required>' +
      "</div></div>" +
      '<div class="field"><label for="authPassword">密码</label>' +
      '<div class="field-control">' +
      icon("shield") +
      '<input id="authPassword" name="password" type="password" placeholder="至少 6 位" autocomplete="current-password" required>' +
      "</div></div>" +
      '<div class="field-row"><label class="checkbox"><input type="checkbox" checked> 记住我</label>' +
      '<button class="section-link" type="button" data-action="forgot-password">忘记密码？</button></div>' +
      '<button class="btn btn-primary btn-block" type="submit" id="authSubmit">' +
      icon("login") +
      "<span>登录</span></button>" +
      '<div class="auth-note" id="authNote">' +
      icon("info") +
      "<div><b>服务端尚未接入</b>当前为静态演示，表单不会提交到任何服务器。接入 Supabase Auth 后，这里将支持邮箱登录、注册、找回密码与评论身份校验。</div></div>" +
      "</form>" +
      '<p class="login-back"><span id="authSwitchText">还没有账号？</span> <button class="section-link" type="button" data-auth-tab="signup">去注册</button> · <a href="#/">返回首页</a></p>' +
      "</div>" +
      "</div>" +
      "</div></section>"
    );
  }

  function mountLogin() {
    var form = document.getElementById("authForm");
    if (!form) return;
    var mode = "login";
    var tabs = document.querySelectorAll("[data-auth-tab]");
    var title = document.getElementById("authTitle");
    var lead = document.getElementById("authLead");
    var userField = document.getElementById("authUsernameField");
    var submit = document.getElementById("authSubmit");
    var switchText = document.getElementById("authSwitchText");
    var note = document.getElementById("authNote");

    function setMode(next) {
      mode = next === "signup" ? "signup" : "login";
      tabs.forEach(function (t) {
        t.classList.toggle("is-active", t.getAttribute("data-auth-tab") === mode && t.classList.contains("auth-tab"));
      });
      if (userField) userField.hidden = mode !== "signup";
      if (title) title.textContent = mode === "signup" ? "加入若叶手记" : "欢迎回来";
      if (lead)
        lead.textContent =
          mode === "signup"
            ? "注册一个账号，把学习计划和评论记录同步到云端。"
            : "登录后可参与评论、同步学习计划与 CF 统计。";
      if (submit) submit.innerHTML = icon(mode === "signup" ? "sparkles" : "login") + "<span>" + (mode === "signup" ? "注册账号" : "登录") + "</span>";
      if (switchText) switchText.textContent = mode === "signup" ? "已经有账号了？" : "还没有账号？";
      var sw = document.querySelector(".login-back [data-auth-tab]");
      if (sw) sw.textContent = mode === "signup" ? "去登录" : "去注册";
      var pw = document.getElementById("authPassword");
      if (pw) pw.setAttribute("autocomplete", mode === "signup" ? "new-password" : "current-password");
    }

    document.querySelectorAll("[data-auth-tab]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        setMode(btn.getAttribute("data-auth-tab"));
      });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var email = (document.getElementById("authEmail").value || "").trim();
      var password = document.getElementById("authPassword").value || "";
      if (!email || !password) {
        S.toast("请先填写邮箱和密码", "warn");
        return;
      }
      var payload = { email: email, password: password, username: (document.getElementById("authUsername").value || "").trim() };
      var p = mode === "signup" ? S.auth.signup(payload) : S.auth.login(payload);
      Promise.resolve(p).then(function (res) {
        if (note) {
          note.style.transition = "transform .3s ease";
          note.style.transform = "scale(1.015)";
          setTimeout(function () {
            note.style.transform = "none";
          }, 260);
        }
        S.toast((res && res.message) || "服务尚未接入", "warn");
      });
    });
  }

  /* ---------- 注册到 Views ---------- */
  Object.assign(window.Views, {
    cf: cf,
    plan: plan,
    friends: friends,
    about: about,
    login: login,
  });
  Object.assign(window.Views.mount, {
    cf: mountCf,
    plan: mountPlan,
    login: mountLogin,
  });
})();
