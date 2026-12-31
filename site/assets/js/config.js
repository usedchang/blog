/* =========================================================
   config.js — 站点配置（改这里就能换成你自己的信息）
   ========================================================= */
window.BLOG_CONFIG = {
  site: {
    title: "若叶手记",
    en: "WAKABA NOTES",
    tagline: "不忘初心，方得始终",
    description:
      "憧憬成为人类的 xcpcer。这里记录算法、题解、游记，以及一些不值一提却舍不得忘的日常。",
    author: "usedchang",
    authorBio: "憧憬成为人类的 xcpcer",
    email: "2720389735@qq.com",
    since: "2024-06-01",
    oldBlog: "https://www.cnblogs.com/usedchang",
    icp: "",
    heroEyebrow: "WAKABA NOTES · VOL. 2026",
    announcement: {
      title: "小小声明",
      text: "除特别注明外，本站文章采用 CC BY-NC-SA 4.0 许可，转载请注明出处。背景插画为若叶睦同人作品，来源于网络，仅作个人非商业展示，侵删。",
    },
    footerQuote: "攀登山顶的拼搏本身足以充实一颗人心。",
    socials: [
      { name: "GitHub", icon: "github", url: "https://github.com/usedchang" },
      { name: "Codeforces", icon: "code", url: "https://codeforces.com/profile/usedchang" },
      { name: "邮箱", icon: "mail", url: "mailto:2720389735@qq.com" },
      { name: "旧版博客", icon: "external", url: "https://www.cnblogs.com/usedchang" },
    ],
  },

  /* 认证：仍为界面占位（后续可接 Supabase Auth） */
  auth: { enabled: false, provider: "supabase" },

  /* 评论：giscus（基于仓库 GitHub Discussions，无需服务器 / 数据库）；先关闭，想开启时把 enabled 改回 true */
  comments: {
    enabled: false,
    provider: "giscus",
    giscus: {
      repo: "usedchang/blog",
      repoId: "R_kgDOWoL4Hw",
      category: "Announcements",
      categoryId: "DIC_kwDOWoL4H84DO0o-",
      // hash 路由下 pathname 永远相同，这里用 specific + 文章 slug，保证每篇文章一个讨论帖
      mapping: "specific",
      strict: "0",
      reactionsEnabled: "1",
      inputPosition: "bottom",
      lang: "zh-CN",
    },
  },

  /* 首页每页文章数、文章页相关推荐数 */
  pageSize: 6,

  nav: [
    { label: "首页", href: "#/", key: "home", icon: "home" },
    { label: "题解", href: "#/posts?category=solution", key: "cat:solution", icon: "code" },
    { label: "笔记", href: "#/posts?category=notes", key: "cat:notes", icon: "book" },
    { label: "游记", href: "#/posts?category=travel", key: "cat:travel", icon: "mountain" },
    { label: "随记", href: "#/posts?category=essay", key: "cat:essay", icon: "feather" },
    { label: "CF 统计", href: "#/cf", key: "cf", icon: "activity" },
    { label: "学习计划", href: "#/plan", key: "plan", icon: "calendar" },
    { label: "友链", href: "#/friends", key: "friends", icon: "link" },
    { label: "关于", href: "#/about", key: "about", icon: "user" },
  ],

  /* 分类树：children 可省略；tone = [浅色, 深色, 文字色] */
  categories: [
    {
      key: "solution",
      name: "题解",
      en: "SOLUTIONS",
      icon: "code",
      glyph: "解",
      tone: ["#dff0e6", "#b7dcc8", "#2c6650"],
      desc: "把每一场比赛拆开、揉碎，再重新拼好。这里收录牛客、Codeforces、AtCoder 与校内赛的赛后复盘。",
      children: [
        {
          key: "nowcoder",
          name: "牛客",
          en: "Nowcoder",
          icon: "terminal",
          glyph: "NC",
          tone: ["#d9efe4", "#a9d8c2", "#286450"],
          desc: "牛客周赛与小白月赛题解",
        },
        {
          key: "codeforces",
          name: "Codeforces",
          en: "Codeforces",
          icon: "code",
          glyph: "CF",
          tone: ["#dde8f7", "#b3c9ee", "#34558a"],
          desc: "Div.2 / Div.3 赛后复盘",
        },
        {
          key: "atcoder",
          name: "AtCoder",
          en: "AtCoder",
          icon: "code",
          glyph: "AC",
          tone: ["#e4e7f7", "#bfc7ec", "#414f8f"],
          desc: "AtCoder Beginner Contest 题解",
        },
        {
          key: "contest",
          name: "校赛 / 邀请赛",
          en: "Contests",
          icon: "trophy",
          glyph: "赛",
          tone: ["#f7ecd3", "#ecd29a", "#7d5a1c"],
          desc: "校内赛与邀请赛题解",
        },
      ],
    },
    {
      key: "notes",
      name: "笔记",
      en: "NOTES",
      icon: "book",
      glyph: "笔",
      tone: ["#e9f0e0", "#c9dcb4", "#4c6b2f"],
      desc: "把算法、模板与思考整理成可以反复翻阅的 Markdown 笔记，方便自己复盘，也方便与你交流。",
      children: [
        {
          key: "dp",
          name: "动态规划",
          en: "DP",
          icon: "layers",
          glyph: "DP",
          tone: ["#e6efdb", "#c3dba9", "#47662c"],
          desc: "状态设计与各类优化",
        },
        {
          key: "math",
          name: "数学",
          en: "Math",
          icon: "sigma",
          glyph: "数",
          tone: ["#f6efd9", "#e8d5a3", "#7d5f22"],
          desc: "数论、组合与计数",
        },
        {
          key: "datastructure",
          name: "数据结构",
          en: "Data Structures",
          icon: "grid",
          glyph: "DS",
          tone: ["#d9ecec", "#add3d3", "#2c6161"],
          desc: "并查集、树状数组与线段树",
        },
      ],
    },
    {
      key: "travel",
      name: "游记",
      en: "JOURNEYS",
      icon: "mountain",
      glyph: "旅",
      tone: ["#fbe7da", "#f2c5ac", "#8a4b2a"],
      desc: "比赛、城市、遇见的人，和路上的风。用 Markdown 记下每一次出发。",
    },
    {
      key: "essay",
      name: "随记",
      en: "ESSAYS",
      icon: "feather",
      glyph: "记",
      tone: ["#f6e3e3", "#e8c1c1", "#8a4a4a"],
      desc: "一些不值一提，却舍不得忘记的日常。",
    },
  ],

  friends: [
    {
      name: "TesLongXiao",
      url: "https://www.teslongxiao.cn/",
      desc: "TesLongXiao 的个人主页。",
      initial: "T",
      tone: ["#7fb8a0", "#4a8b6d"],
    },
    {
      name: "MikanQWQ",
      url: "https://mikian-qwq.github.io/",
      desc: "一只普通大学生的博客，晴空、星轨、纸页与莱茵四套主题都很耐看。",
      initial: "M",
      tone: ["#7fa6cf", "#4a6fa5"],
    },
    {
      name: "旧版博客",
      url: "https://www.cnblogs.com/usedchang",
      desc: "usedchang 的博客园：旧版题解、学习笔记与一些随笔。",
      initial: "旧",
      tone: ["#d9b06a", "#b98a3e"],
    },
  ],

  /* ---------- 文章占位封面（未设置 cover 时兜底；替换同名文件即可换图） ---------- */
  placeholderCovers: {
    default: "assets/img/covers/default.webp",
    solution: "assets/img/covers/solution.webp",
    notes: "assets/img/covers/default.webp",
    travel: "assets/img/covers/travel.webp",
    essay: "assets/img/covers/essay.webp",
  },

  /* ---------- CF 统计演示数据（接入后端后替换） ---------- */
  cfDemo: {
    handle: "usedchang",
    rank: "Expert",
    rankColor: "#3b6fb5",
    rating: 1650,
    maxRating: 1650,
    solved: 438,
    contests: 37,
    streak: 12,
    maxStreak: 21,
    ratingHistory: [
      { name: "Good Bye 2025", short: "GB25", date: "2026-01-05", rating: 1124, delta: "+124", rank: 3210, solved: "3 / 7" },
      { name: "Round 1042 (Div. 3)", short: "1042", date: "2026-02-11", rating: 1206, delta: "+82", rank: 1876, solved: "4 / 7" },
      { name: "Round 1048 (Div. 3)", short: "1048", date: "2026-03-08", rating: 1178, delta: "-28", rank: 2903, solved: "3 / 7" },
      { name: "Round 1053 (Div. 3)", short: "1053", date: "2026-04-19", rating: 1291, delta: "+113", rank: 954, solved: "5 / 7" },
      { name: "Round 1057 (Div. 3)", short: "1057", date: "2026-05-24", rating: 1348, delta: "+57", rank: 733, solved: "4 / 7" },
      { name: "Round 1061 (Div. 3)", short: "1061", date: "2026-06-28", rating: 1312, delta: "-36", rank: 1562, solved: "3 / 7" },
      { name: "Round 1065 (Div. 3)", short: "1065", date: "2026-07-26", rating: 1405, delta: "+93", rank: 618, solved: "5 / 7" },
      { name: "Round 1069 (Div. 3)", short: "1069", date: "2026-08-23", rating: 1466, delta: "+61", rank: 507, solved: "5 / 7" },
      { name: "Round 1074 (Div. 3)", short: "1074", date: "2026-09-27", rating: 1440, delta: "-26", rank: 1320, solved: "4 / 7" },
      { name: "Round 1078 (Div. 3)", short: "1078", date: "2026-10-25", rating: 1538, delta: "+98", rank: 388, solved: "6 / 7" },
      { name: "Round 1083 (Div. 3)", short: "1083", date: "2026-11-29", rating: 1578, delta: "+40", rank: 559, solved: "5 / 7" },
      { name: "Round 1087 (Div. 3)", short: "1087", date: "2026-12-14", rating: 1650, delta: "+72", rank: 412, solved: "6 / 7" },
    ],
    /* 近 30 天每日提交数（最后一项是今天） */
    dailyCounts: [3, 7, 4, 6, 5, 0, 2, 0, 0, 5, 7, 0, 0, 0, 7, 2, 0, 4, 7, 0, 0, 5, 2, 0, 0, 3, 0, 5, 1, 0, 0, 7, 0, 1, 0, 0, 7, 4, 1, 0, 0, 3, 3, 0, 1, 7, 2, 6, 6, 0, 0, 0, 4, 7, 1, 7, 1, 0, 4, 6, 7, 1, 2, 2, 0, 7, 7, 0, 0, 0, 0, 0, 3, 6, 0, 1, 3, 7, 4, 4, 2, 6, 0, 0, 0, 5, 0, 4, 2, 0, 0, 0, 2, 0, 0, 0, 6, 0, 2, 0, 2, 2, 0, 0, 0, 1, 0, 4, 1, 0, 3, 0],
    difficulty: [
      { label: "800", count: 18 },
      { label: "1000", count: 16 },
      { label: "1200", count: 12 },
      { label: "1400", count: 9 },
      { label: "1600+", count: 5 },
    ],
    recent: [
      { name: "A. Only One Digit", rating: 800, time: "12-30 21:12", tags: "math · brute force" },
      { name: "B. The Third Side", rating: 1000, time: "12-30 21:31", tags: "greedy · implementation" },
      { name: "C. Count Good Numbers", rating: 1200, time: "12-30 22:05", tags: "math · combinatorics" },
      { name: "D. Array and Operations", rating: 1400, time: "12-30 22:48", tags: "dp · greedy" },
      { name: "A. Square Year", rating: 800, time: "12-27 19:04", tags: "math" },
      { name: "B. Not Quite Latin Square", rating: 900, time: "12-27 19:21", tags: "implementation" },
      { name: "C. The Trail", rating: 1300, time: "12-27 20:02", tags: "constructive algorithms" },
      { name: "D. Place of the Olympiad", rating: 1500, time: "12-27 21:16", tags: "binary search · greedy" },
    ],
  },

  /* 学习计划初始示例：key 为相对今天的天数偏移，status: none | done | part | todo */
  planSeed: {
    "0": [
      { text: "补完牛客周赛 176 的 D 题", status: "done" },
      { text: "背 20 个英语单词", status: "done" },
    ],
    "1": [{ text: "复习莫比乌斯反演笔记", status: "none" }],
    "2": [
      { text: "Codeforces 一场 Div.3", status: "none" },
      { text: "整理线性筛模板", status: "none" },
    ],
    "-1": [
      { text: "写 2026 年终总结", status: "done" },
      { text: "刷两题 1400 分的构造", status: "done" },
    ],
    "-2": [{ text: "补题：Round 1087 E", status: "done" }],
    "-4": [{ text: "学习斜率优化 DP", status: "todo" }],
    "5": [{ text: "组队训练：贵州邀请赛复盘", status: "none" }],
  },

  about: {
    intro: [
      "你好，我是 usedchang，一个还在努力「憧憬成为人类」的 xcpcer。",
      "这里是我的个人博客「若叶手记」。名字取自喜欢的角色若叶睦，也取「若叶」那种刚刚长出来、还带着一点稚气的绿。我把刷题时想明白的事、比赛后没舍得忘的瞬间，还有偶尔冒出来的碎碎念，都种在这片叶子里。",
      "如果某篇题解刚好帮你调出了一个卡了很久的 bug，或者某篇游记让你想起了某座城市，那就再好不过了。",
    ],
    experience: [
      { year: "2026", title: "第 51 届 ICPC 国际大学生程序设计竞赛亚洲区域赛沈阳站", medal: "铁牌", desc: "队伍：炫彩猫猫。ICPC 亚洲区域赛，收获一块铁牌。" },
      { year: "2026", title: "第 12 届 CCPC 中国大学生程序设计竞赛乐山站", medal: "铁牌", desc: "队伍：炫彩猫猫。CCPC 分站赛，收获一块铁牌。" },
      { year: "2026", title: "第 51 届 ICPC 国际大学生程序设计竞赛亚洲区域赛成都站", medal: "铁牌", desc: "队伍：炫彩猫猫。ICPC 亚洲区域赛，收获一块铁牌。" },
      { year: "2026", title: "贵州邀请赛", medal: "银牌", desc: "队伍：炫彩猫猫。第一次打邀请赛，也是第一次坐飞机。" },
      { year: "2026", title: "浙江省大学生程序设计竞赛", medal: "铜牌", desc: "队伍：炫彩猫猫。第一次打省赛，也是第一次线下赛。" },
      { year: "2026", title: "校程序设计竞赛 · 一等奖", desc: "在校内赛拿到了还不错的成绩，赛后被拉去给学弟学妹讲了两道题。" },
      { year: "2024", title: "开始写博客", desc: "把零散的题解从本地 Markdown 搬到了网上，从此有了这个小站的前身。" },
    ],
    skills: ["C++17 / 20", "数据结构与算法", "动态规划", "图论", "数论", "Vue 3", "TypeScript", "Supabase", "Markdown"],
  },
};
