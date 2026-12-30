# 若叶手记 · Wakaba Notes

一个为 `usedchang` 重新设计的个人博客 UI：**若叶色**（鼠尾草绿 + 暖金 + 米白纸感）、水彩若叶睦背景、玻璃拟态卡片、无构建静态站点。

- 参考视觉：<https://anoth3r.top/>（astro-koharu / Shoka 风格）与 <https://github.com/Mikian-QWQ/Mikian-QWQ.github.io>（多皮肤 Butterfly）
- 内容结构：对齐老博客 <https://www.usedchang.cn/>（题解 / 笔记 / 游记 / 随记 / CF 统计 / 学习计划 / 友链 / 登录）
- 背景素材：若叶睦同人插画（来源网络，仅作个人非商业展示）

---

## 1. 快速预览

**Windows：双击 `start-site.bat`** —— 纯批处理，直接用默认浏览器打开 `site/index.html`；不需要 Python、不需要起服务（站点是纯静态的，`file://` 下 hash 路由、主题记忆、CF 实时 API 都正常）。

**Git Bash / macOS / Linux：`./start-site.sh`** —— 起本地 HTTP 服务并自动打开 `http://127.0.0.1:8080/`（端口被占用会自动顺延；`--port 9000 --no-browser` 可自定义）。

**也可以直接双击 `site/index.html`**，或者手动运行本地 HTTP 预览（更贴近线上环境；个别浏览器对 `file://` 限制较严时用它）：

```bash
python tools/site_server.py            # 默认 8080，自动开浏览器；--port 9000 --no-browser 可自定义
# 等价于：cd site && python -m http.server 8080
```

> 写作台（内容编辑）用另一个脚本 `start-editor.bat` / `start-editor.sh`，见第 9 节。
> 标题字体（霞鹜文楷屏幕版）与 KaTeX 公式渲染通过 unpkg CDN 异步加载；离线时会自动回退到系统楷体，公式以原文显示，不影响其他功能。

---

## 2. 功能一览

| 模块 | 说明 |
| --- | --- |
| 首页 | 全屏水彩 Hero（鼠标视差 + 叶片/金色光点粒子）、4 个快捷入口、置顶文章、分类筛选、最新文章、侧边栏（名片 / 公告 / 分类进度 / 标签云 / 随机漫步）、卷首语 |
| 文章列表 `#/posts` | 分类筛选、关键词搜索、排序（最新 / 最早 / 字数）、分页、空状态；筛选条件写入 URL（可分享、可前进后退） |
| 文章详情 `#/post/:slug` | 封面横幅、阅读进度条、Markdown 排版、代码高亮 + 复制 + 长代码折叠、提示块、表格、图片灯箱、右侧目录滚动跟随（移动端折叠目录）、字号调节、点赞（本地）、复制链接 / 分享、上一篇 / 下一篇、相关推荐、评论占位 |
| 归档 `#/archives` | 过去一年写作热力图 + 按年份时间轴 |
| 分类 `#/categories` | 分类卡片：子分类、最新文章、文章数 |
| 标签 `#/tags` | 按出现频次缩放的标签云 |
| CF 统计 `#/cf` | **实时读取 Codeforces 公开 API**（无需登录 / 数据库）：Rating 曲线（近 14 场）、近 30 天提交柱状图、近 30 天 AC 难度分布、近期 AC、近期比赛；支持输入任意 handle 查询并写入 URL（`#/cf?handle=xxx`），接口异常时自动回退演示数据 |
| 学习计划 `#/plan` | 可用的月历计划：点击日期、每天最多 3 件事、状态循环（未标记 → 已完成 → 部分完成 → 未完成）、本月完成率 / 连续打卡；数据存 `localStorage` |
| 友链 `#/friends` | 友链卡片 + 申请说明与模板 |
| 关于 `#/about` | 个人介绍、站点信息、功能特性、比赛经历、技能树、声明 |
| 登录 / 注册 `#/login` | 完整表单 UI（登录 / 注册切换、记住我、忘记密码），提交只提示「服务端尚未接入」 |
| 全局 | 深浅色切换（记忆偏好、首屏无闪烁）、搜索面板（`Ctrl/⌘ + K` 或 `/` 唤起，↑↓ 选择、Enter 打开、最近搜索）、移动端抽屉、返回顶部（带进度环）、Toast、404、`prefers-reduced-motion` 适配 |

---

## 3. 目录结构

```
site/                          # 站点本体（部署这个目录）
├── index.html                 # 唯一入口：壳 + 搜索面板 + 灯箱 + 返回顶部 + 脚本加载顺序
├── README.md
└── assets/
    ├── css/
    │   ├── base.css           # 设计令牌（浅/深色）、重置、按钮、Markdown 正文、代码块、提示块、动画
    │   ├── layout.css         # 头部胶囊导航、抽屉、Hero、快捷入口、页头、首页栅格、页脚、搜索、登录、404
    │   └── components.css     # 文章卡片、置顶卡、侧边栏组件、分页、归档热力图、分类/标签、CF、学习计划、友链、关于
    ├── js/
    │   ├── config.js          # ★ 站点信息 / 导航 / 分类树 / 友链 / CF 兜底演示数据 / 计划种子 / 关于内容 / 功能开关
    │   ├── posts.js           # ★ 文章数据（Markdown 原文）
    │   ├── markdown.js        # 轻量 Markdown 渲染器 + 代码高亮 + 目录提取 + 字数统计
    │   ├── store.js           # 图标库、工具函数、主题、数据查询、Toast、认证/评论占位（Store.auth / Store.comments）
    │   ├── views.js           # 首页 / 列表 / 详情 / 归档 / 分类 / 标签 / 404
    │   ├── views-pages.js     # CF 统计 / 学习计划 / 友链 / 关于 / 登录
    │   └── app.js             # 哈希路由、头部/页脚/抽屉、搜索、Hero 粒子、滚动进度、目录跟随、全局动作
    └── img/
        ├── hero-mutsumi.webp  # 首页背景（1920×1080，由原图镜像放大优化）
        ├── portrait-mutsumi.webp
        ├── soft-mutsumi.webp  # 置顶文章封面
        ├── desk-mutsumi.webp  # 文章内图片
        ├── rain-mutsumi.webp  # 登录页左侧插画
        ├── avatar.webp / avatar.png / apple-touch-icon.png
        ├── og-cover.jpg       # 社交分享封面 1200×630
        └── favicon.svg

tools/                         # 本地工具（不随站点部署）
├── site_server.py             # 可选的本地 HTTP 预览服务（start-site.sh 调用）
└── editor/                    # 本地写作台
    ├── server.py              # Python 本地服务：读写 posts.js / 图片上传 / git 推送
    ├── index.html · editor.css · editor.js
    └── README.md

start-site.bat                     # Windows 纯批处理：直接打开 site/index.html（无需 Python）
start-site.sh                      # Git Bash / macOS / Linux：本地 HTTP 预览（默认 8080）
start-editor.bat / start-editor.sh # 一键启动写作台（默认 8787）
```

> 另有 `gh-pages` 分支：由 `site/` 通过 `git subtree` 生成，供 GitHub Pages 分支部署使用（根目录带 `.nojekyll`）。

路由采用 **hash 模式**（`#/post/nc-wk176`），静态托管无需任何重写规则；换成 Vue Router 的 `createWebHashHistory` 即可平滑迁移。

---

## 4. 改成你自己的内容

### 4.1 站点信息 —— `assets/js/config.js`

```js
site: {
  title: "若叶手记",
  en: "WAKABA NOTES",
  tagline: "把零散的思路，种成一片叶子。",
  description: "……",
  author: "usedchang",
  authorBio: "憧憬成为人类的 xcpcer",
  email: "2720389735@qq.com",
  since: "2024-06-01",          // 用于计算「已运行 N 天」
  oldBlog: "https://www.usedchang.cn/",
  heroNote: ["不忘初心，", "方得始终"],
  announcement: { title: "…", text: "…" },
  footerQuote: "攀登山顶的拼搏本身足以充实一颗人心。",
  socials: [ { name, icon, url } … ]   // icon 取 store.js 里的 Icons 名称
}
```

> 站点名、作者名沿用了老博客 `usedchang` 的信息，全部集中在 `config.js`，改一处即可全站生效。

### 4.2 新增一篇文章 —— `assets/js/posts.js`

往 `window.BLOG_POSTS` 数组里加一个对象：

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `slug` | ✓ | 唯一标识，用于 `#/post/<slug>` 与本地点赞记录 |
| `title` / `excerpt` | ✓ | 标题、列表摘要 |
| `date` | ✓ | `YYYY-MM-DD`，列表 / 归档 / 热力图均按它计算 |
| `category` | ✓ | 填 `config.js` 中某个分类 key（`nowcoder` / `codeforces` / `contest` / `dp` / `math` / `datastructure` / `travel` / `essay`） |
| `tags` | ✓ | 字符串数组 |
| `body` | ✓ | Markdown 原文（模板字符串） |
| `cover` | | 封面图路径，有则详情页显示图片横幅、首页置顶卡显示图片 |
| `pinned` | | `true` 时作为首页置顶卡（只取第一篇） |
| `draft` | | `true` 时为草稿：仍保存在 `posts.js` 中，但站点不会展示（由本地写作台管理） |
| `likes` | | 初始点赞数 |
| `math` | | `true` 时加载 KaTeX 渲染 `$$…$$` 公式块 |
| `updated` | | 更新日期（可选） |

**写正文时的注意点**：正文在 JS 模板字符串里，代码围栏请用 `~~~`（支持 `~~~cpp` / `~~~bash` / `~~~markdown` 等），行内代码写成 `` \`code\` ``；需要 `\` 的地方（如 LaTeX）写双反斜杠 `\\`。

**支持的 Markdown 语法**

- 标题 `##` `###` `####`（自动生成锚点与目录；`##`/`###` 进入目录）
- 段落、**粗体**、*斜体*、~~删除线~~、==高亮==、行内代码、`[链接](url)`、图片 `![alt](src "caption")`（独占一行时渲染为带图注的 figure，点击放大）
- 围栏代码块（`~~~` 或 ```` ``` ````），支持 C/C++、Python、JS/TS、Bash、JSON、HTML 高亮；超过 24 行自动折叠
- 引用 `>`、有序 / 无序 / 嵌套 / 任务列表、表格、分割线 `---`
- 提示块：

  ```markdown
  ::: note 可选标题
  正文支持完整 Markdown。
  :::
  ```

  类型：`note`（绿）、`tip`（金）、`warn`（橙）、`danger`（红）
- 公式块：`$$ … $$`（需在文章对象里设置 `math: true`）

### 4.3 分类 —— `config.js` → `categories`

两级结构：一级分组（题解 / 笔记 / 游记 / 随记）可带 `children` 子分类；每项包含 `key`、`name`、`en`、`icon`、`glyph`（卡片封面上的大字）、`tone`（`[浅色, 深色, 文字色]`）、`desc`。`icon` 取 `store.js` 的 `Icons` 名称（如 `code` `terminal` `trophy` `book` `layers` `sigma` `grid` `mountain` `feather`）。

### 4.4 友链 / CF 数据 / 学习计划种子 / 关于页

- `friends`：`{ name, url, desc, initial, tone: [c1, c2] }`
- `cfDemo`：`handle`、`rank`、`rating`、`ratingHistory`（`name, short, date, rating, delta, rank, solved`）、`dailyCounts`（最后一项是今天）、`difficulty`、`recent`
- `planSeed`：key 为相对今天的天数偏移（`"0"` 今天、`"-1"` 昨天…），值为 `{ text, status }`，`status: none | done | part | todo`；仅在本机尚无计划数据时写入一次
- `about`：`intro`（三段）、`experience`、`skills`

### 4.5 换背景图 / 头像

替换 `assets/img/` 下的同名文件即可（建议先压缩成 WebP，长边 ≤ 1920px）：

| 文件 | 用途 | 当前尺寸（请使用同等或更高分辨率） |
| --- | --- | --- |
| `hero-mutsumi.webp` | 桌面端首页背景（人物在右侧构图） | 3840×2160（4K 原图镜像，未缩放） |
| `hero-mutsumi-sm.webp` | 移动端首页顶部插画（≤900px 时启用） | 1600×900 |
| `soft-mutsumi.webp` | 首页置顶文章（2026 年终总结）封面 | 2894×1930 |
| `portrait-mutsumi.webp` | 关于页竖图 | 2313×3276（原生原稿，未缩放） |
| `desk-mutsumi.webp` | 文章内插图（回程的车上） | 4016×2113 |
| `rain-mutsumi.webp` | 登录页左侧插画（夜色花海） | 860×1000 |
| `avatar.webp` | 头像（侧边栏 / 抽屉 / 作者框） | 400×400 |

> 清晰度的关键是「源图分辨率 ≥ 实际显示尺寸 × 2」。以上素材全部来自 4K 原图、高分辨率同人原稿或 1080p 动态壁纸预览帧，没有用小图放大；`hero-mutsumi.webp` 由 3840×2160 的 4K 原图直接镜像得到，`hero-mutsumi-sm.webp` 是同一原图的 1600×900 版本，由 `layout.css` 中 `max-width: 900px` 的媒体查询切换。更换素材时请保持同等或更高分辨率，并避免二次有损压缩。

---

## 5. 登录 / 评论 / 服务端：当前留空的位置

按需求，所有需要服务端的能力都只做了 UI 与占位，没有发起任何真实请求：

| 位置 | 现状 | 代码入口 |
| --- | --- | --- |
| 登录 / 注册页 | 表单、Tab 切换、校验提示完整；提交后仅 Toast 提示「认证服务尚未接入」 | `Store.auth.login / signup / logout`（`store.js`） |
| 文章评论区 | 展示「登录后参与讨论」占位框与「待接入 Supabase」标签 | `Store.comments`（`store.js`）+ `views.js` 中 `commentsHtml` |
| CF 统计 | **已接入真实数据**：浏览器直接请求 `codeforces.com/api/`（`user.info` / `user.rating` / `user.status`，该接口允许跨域），无需服务端与数据库；`config.js` 的 `cfDemo` 仅作为接口不可用时的兜底演示数据 | `views-pages.js` 的 `fetchCf()` / `buildCfModel()` |
| 学习计划 | **已可用的纯前端功能**，数据只存在本机 `localStorage`（`wakaba-plan-v1`） | `views-pages.js` 的 `Plan*` 函数 |
| 管理后台 | 由本地写作台 `tools/editor/` 承担（见第 9 节）；线上登录后台未实现 | — |

`config.js` 里预留了开关：

```js
auth: { enabled: false, provider: "supabase" },
comments: { enabled: false, provider: "supabase" },
```

### 5.1 接入 Supabase 的建议映射（对应老博客架构）

| 老博客能力 | 新站对应 | 建议 Supabase 资源 |
| --- | --- | --- |
| 邮箱密码登录、用户名、`is_admin` | `#/login`、头部登录按钮 | Supabase Auth（`signInWithPassword` / `signUp`）+ `profiles` 表 + `is_admin()` RPC |
| 题解 / 知识笔记 / 游记文章 | 文章列表、详情、归档、分类、标签 | `posts` 表：`slug, title, excerpt, body(markdown), date, updated, category, tags(text[]), cover, pinned, likes, status, author_id`，RLS 公开读已发布 |
| 文章评论 | 文章页评论区 | `comments` 表：`post_id, user_id, content, created_at`；`Store.comments.load / submit` 两个桩函数即可接上 |
| CF 每日统计、每日一题 | `#/cf` | 定时任务（Edge Function / GitHub Action）拉取 Codeforces API 写入 `cf_daily` / `cf_rating`，前端替换 `cfDemo` 数据源 |
| 学习计划 | `#/plan` | `study_plans` 表：`user_id, date, events(jsonb)`；未登录继续用 `localStorage`，登录后双向同步 |
| 管理 / 编辑 | — | 可复用 `posts` 表 + 管理员 RLS，做 `#/admin` 视图 |

接入步骤建议：

1. 在 `index.html` 引入 `@supabase/supabase-js`（CDN 或迁移到 Vue 工程后 npm 安装）；
2. 新建 `assets/js/api.js`，初始化 client，实现 `fetchPosts()`、`login()`、`signup()`、`loadComments()`、`submitComment()`、`syncPlan()`；
3. 把 `posts.js` 的静态数组替换为 `fetchPosts()` 的结果（字段结构保持一致即可，`views.js` 无需改动）；
4. 把 `Store.auth.login / signup` 换成真实调用，并把 `config.auth.enabled` 设为 `true`；
5. `config.comments.enabled = true` 后，`views.js` 会隐藏占位评论框，此时在 `mountPost` 中挂载真实评论组件。

### 5.2 迁移到 Vue 3 时

- `views.js` / `views-pages.js` 中每个函数都是「`(route) => HTML 字符串`」，可以 1:1 拆成页面组件；`store.js` 对应 Pinia store；`markdown.js` 可直接作为工具函数或换用 `markdown-it`。
- 路由表见 `app.js` 的 `ROUTES`，直接映射为 `createWebHashHistory` 的 routes。
- 设计令牌（颜色 / 圆角 / 阴影 / 字体）都在 `base.css` 顶部，可整体拷贝为全局样式。

---

## 6. 设计说明

- **色彩**：浅色 `#f2f5ee` 米白底 + 鼠尾草绿 `#4a8b6d` + 暖金 `#d8a23e`；深色 `#0c1411` 深林底 + 薄荷绿 `#7ec6a2` + 暖金 `#e6c06a`。全部为 CSS 变量，改 `base.css` 顶部即可换主题。
- **字体**：标题与引文使用霞鹜文楷屏幕版（CDN，失败回退系统楷体），正文使用系统无衬线字体栈，代码使用 JetBrains Mono / Cascadia / Consolas 栈。
- **形态**：胶囊玻璃导航、22–28px 圆角卡片、柔和绿色投影、极低透明度噪点与三处径向光晕叠加出纸感。
- **动效**：首屏文字错峰淡入、Hero 鼠标视差、叶片与金色光点粒子、卡片 hover 抬升、滚动 reveal、目录高亮、点赞心跳；全部尊重 `prefers-reduced-motion`。
- **响应式**：1140px 收起主导航为抽屉；1024px 侧边栏改为两列；900px 以下 Hero 改为「顶部插画 + 下方文字」；640px 以下移动端卡片、日历、表格、登录页均有专门布局。

---

## 7. 部署

站点是纯静态的（hash 路由、相对路径），上传 `site/` 目录即可，无需配置 rewrite。

### 7.1 GitHub Pages（gh-pages 分支部署）

仓库里维护了一个 `gh-pages` 分支，内容就是 `site/` 的静态文件（由 `git subtree` 生成，根目录带 `.nojekyll`）。GitHub Pages 直接从该分支发布，**不依赖 Actions runner**。

1. 打开仓库 **Settings → Pages → Build and deployment**，**Source** 选 **Deploy from a branch**，Branch 选 **`gh-pages`**、目录选 **`/(root)`**，点 **Save**
2. 等 30–60 秒，访问 **<https://usedchang.github.io/blog/>**

更新流程：

- 写作台发布（「发布到 GitHub」）时会自动推送 `main` 并同步 `gh-pages`，无需额外操作；
- 手动改文件后执行 `git push` 的话，再执行一次 `git subtree push --prefix site origin gh-pages`（或在写作台里点一次发布）；
- 首次切换时，如果 Actions 里还留着之前卡在 `Queued` 的 `Deploy site to GitHub Pages` 任务，点进去 Cancel 即可。

> 备注：最初用的是 GitHub Actions 工作流（`deploy-pages.yml`），但该仓库的 run 一直排队、长时间不分配 runner，于是改成了更稳妥的 `gh-pages` 分支部署（工作流文件在历史提交 `871b843` 中保留，想换回 Actions 时可参考）。仓库名是 `blog`，属于 project site，地址带 `/blog/` 前缀；站内全部是相对路径 + hash 路由，无需改配置。GitHub Pages 免费版要求仓库为 Public（当前已是公开仓库）。

### 7.2 自定义域名（可选）

- 在仓库 **Settings → Pages → Custom domain** 填入域名（如 `blog.usedchang.cn`），GitHub 会在仓库生成 `CNAME` 记录；
- 在 Cloudflare DNS 添加一条 `CNAME`：`blog` → `usedchang.github.io`；
- 验证通过后勾选 **Enforce HTTPS**；Cloudflare 代理（橙色云朵）建议在证书签发完成后再开，SSL 模式选 **Full** 或 **Full (strict)**。
- 换成自定义域名后，站点会从根路径提供，无需改动任何代码。

### 7.3 其他平台

- **Vercel / Netlify / Cloudflare Pages**：Build command 留空，Output directory 填 `site`；可与 GitHub Pages 同时存在（Vercel 预览更方便，Pages 免费稳定）。
- **自有服务器（老博客同款）**：Nginx 直接指向 `site/` 即可。

---

## 8. 素材与许可

- 页面背景 / 头像 / 封面使用的 **若叶睦** 插画来源于网络公开检索结果，仅用于个人非商业的界面演示，版权归原作者所有；若你有更合适的授权图源，直接替换 `assets/img/` 下同名文件即可：
  - 首页主背景：motionbgs.com 的 4K 静态帧（3840×2160）；
  - 置顶封面、文章插图、登录页插画、关于页竖图：Pixiv 同人作品（经 acg17.com《若叶睦壁纸特辑》收录，原图托管于新浪相册），分别保留了 2894×1930、4016×2113、860×1000、2313×3276 的分辨率；
  - 头像：元气壁纸 1080×1920 动态壁纸预览帧裁切。
  原图仅做镜像 / 裁切 / WebP 压缩，没有用小图放大。
- 标题字体 [LXGW WenKai Screen](https://unpkg.com/lxgw-wenkai-screen-webfont@1.1.0/style.css)（SIL OFL 1.1）、公式渲染 [KaTeX](https://katex.org/)（MIT）通过 unpkg 加载。
- 本站代码可自由修改使用；文章示例内容为原创占位文本（人物与赛事经历参考了老博客公开信息，可按需替换）。

---

## 9. 本地写作台（tools/editor）

`tools/editor/` 是一个本地运行的可视化写作工具，用来解决「实时更新题解 / 游记」的问题：写完保存 → 一键 `git commit + push` → Vercel 自动部署 → Cloudflare CDN 生效。

### 启动

- **Windows**：双击项目根目录的 `start-editor.bat`（会自动检查 Node / Python 并打开浏览器）
- **Git Bash / macOS / Linux**：`./start-editor.sh`
- 也可以手动运行：`python tools/editor/server.py`（默认 `http://127.0.0.1:8787`，自动打开浏览器；`--port 9000 --no-browser` 可自定义）

依赖：Python 3.9+（仅标准库）与 Node.js 18+（用于读取 / 校验 `posts.js`）。

### Git 与远程仓库

项目已初始化本地 Git 仓库（分支 `main`），远程 `origin` 指向 **`git@github.com:usedchang/blog.git`**（SSH）。首次推送执行一次 `git push -u origin main` 即可；之后在写作台里点「发布到 GitHub → 保存并推送」会自动 `git add / commit / push`（没有上游分支时自动 `-u origin main`）。

### 功能

- **左侧文章列表**：搜索、按「全部 / 已发布 / 草稿」筛选，显示置顶 / 草稿标记
- **中间表单**：标题、slug、日期、摘要、分类、标签、点赞数、封面图（可上传）、置顶 / 数学公式 / 草稿开关
- **Markdown 编辑器**：H2/H3、粗体、斜体、行内代码、代码块、引用、提示块、表格、图片、链接、分割线按钮；`Ctrl+S` 保存、`Ctrl+B/I`、`Tab` 缩进
- **右侧实时预览**：直接使用站点同一份 `markdown.js` 与 `base.css`，排版与线上一致
- **图片上传**：自动保存到 `site/assets/img/uploads/`，正文插图 / 封面都可一键上传
- **保存**：直接改写 `site/assets/js/posts.js`（写入前备份、写入后自动用 Node 校验，失败自动回滚）
- **发布到 GitHub**：弹窗显示分支 / 远程 / 改动文件，填写 commit message 后执行 `git add -A && git commit && git push`
- **草稿**：新建文章默认「草稿」，站点不展示；取消勾选并保存后才会出现在线上
- **打开站点**：`/preview/` 直接托管 `site/`，可在编辑器里核对本地最新效果

### 推荐工作流

1. **首次使用**：在项目根目录初始化 Git 并关联 GitHub（写作台弹窗里也给了可复制的命令）
2. **写作**：`新建文章` → 填写 → `Ctrl+S` 保存 → 右侧预览 / 「在站点中打开」核对
3. **发布**：`发布到 GitHub` → `保存并推送` → Vercel 自动构建 → 1–2 分钟后线上生效
4. **可选**：在 Cloudflare 里给自定义域名开启代理（橙色云朵），静态资源即走 CDN 加速

### 继续用写作台，还是换成数据库 + 登录后台？

- **继续用写作台（现阶段推荐）**：个人博客、每周几篇、想零运维零成本、文章需要版本管理；Git 本身就是最可靠的「草稿箱 + 回滚」。静态页面 + CDN 的访问速度也最好。
- **换成 Supabase / 数据库后台**：需要手机上随时写、多人协作、实时评论 / 点赞、定时发布、或者文章多到不想每次触发构建。届时可保留 `site/` 作为前端，把 `Store.posts` 换成 Supabase 查询，并用 `auth` + RLS 做分权（见第 5 节映射）。

---

## 10. 已知留空 / 后续可做

- 登录、注册、找回密码的真实服务端（Supabase Auth）
- 评论系统与评论审核
- 学习计划跨设备同步（目前仅 `localStorage`）
- 管理后台（题解 / 游记 / 友链的增删改）
- 多语言、RSS、站点统计（老博客的「CF 每日一题 / 每日统计」可在 Vue 版中补全）

