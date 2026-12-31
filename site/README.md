# 若叶手记 · Wakaba Notes

> 不忘初心，方得始终。

usedchang 的个人博客：**若叶色**（鼠尾草绿 + 暖金 + 米白纸感）、若叶睦水彩背景、无构建静态站。

- 线上地址：<https://usedchang.github.io/blog/>
- 旧版博客：<https://www.usedchang.cn/>
- 参考视觉：<https://anoth3r.top/>、<https://github.com/Mikian-QWQ/Mikian-QWQ.github.io>

## 快速开始

| 我想…… | Windows | Git Bash / macOS / Linux |
| --- | --- | --- |
| 预览博客 | 双击 `start-site.bat` | `./start-site.sh` |
| 写文章 / 发布 | 双击 `start-editor.bat` | `./start-editor.sh` |

- **站点是纯静态的**：`start-site.bat` 直接用默认浏览器打开 `site/index.html`，不需要 Python；`start-site.sh` 会起本地 HTTP 服务（默认 `http://127.0.0.1:8080/`，端口占用自动顺延）。
- **写作台**需要 Python 3.9+ 与 Node.js 18+，启动后自动打开 `http://127.0.0.1:8787/`。
- 也可以直接双击 `site/index.html`，或 `python tools/site_server.py` 起 HTTP 预览。

## 功能

- **首页**：Hero 视差 + 叶片 / 金色光点粒子、置顶文章、分类筛选、侧边栏（名片 / 小小声明 / 分类 / 标签 / 随机漫步）、卷首语
- **文章**：分类 / 标签 / 搜索 / 排序 / 分页；Markdown 排版、代码高亮 + 复制 + 折叠、提示块、目录跟随、阅读进度、KaTeX 公式、图片灯箱、字号、点赞、相关推荐
- **CF 统计** `#/cf`：实时读取 Codeforces 公开 API（Rating 曲线、近 30 天提交、难度分布、近期 AC 与比赛），支持任意 handle，无需登录 / 数据库
- **学习计划** `#/plan`：月历、每天最多 3 件事、四态切换、完成率 / 连续打卡（存本机 `localStorage`）
- **其他**：归档热力图、分类、标签、友链、关于、404、深浅色、全局搜索（`Ctrl/⌘ + K`）
- **写作台** `tools/editor/`：可视化编辑、实时预览、图片上传、草稿、一键 `git commit + push`

## 目录结构

```
site/                          # 博客本体（部署这个目录）
├── index.html
├── assets/css/                # base（设计令牌 + 正文排版）/ layout / components
├── assets/js/                 # config.js（站点配置）· posts.js（文章）· markdown.js · store.js
│                              # views.js · views-pages.js · app.js（路由与交互）
└── assets/img/                # 背景 / 头像 / 封面 / 上传图片（uploads/）

tools/
├── site_server.py             # 可选的本地 HTTP 预览服务（start-site.sh 调用）
└── editor/                    # 本地写作台（server.py + 前端页面）

start-site.bat / .sh           # 一键预览站点
start-editor.bat / .sh         # 一键启动写作台
```

> `gh-pages` 分支：由 `site/` 经 `git subtree` 生成，作为 GitHub Pages 的备选发布源。

## 写文章

**方式一：写作台（推荐）** —— 双击 `start-editor.bat` → 新建 / 编辑 → `Ctrl+S` 保存 → 「发布到 GitHub → 保存并推送」。发布时会推送 `main` 并自动同步 `gh-pages`，Vercel / Pages 随后更新。

**方式二：手动编辑**

- 文章：`site/assets/js/posts.js` 的 `window.BLOG_POSTS` 数组
  - 字段：`slug` `title` `excerpt` `date` `category` `tags` `body` `cover` `pinned` `math` `draft` `likes` `updated`
  - 正文是 Markdown：`##` 标题、`**粗体**`、`` `行内代码` ``、`~~~cpp` 代码块、表格、`::: note 标题 … :::` 提示块（`note` / `tip` / `warn` / `danger`）、`$$ … $$` 公式（需 `math: true`）、`![alt](路径 "图注")` 图片
- 站点信息 / 分类 / 友链 / 关于页 / 首页文案：`site/assets/js/config.js`
- 换图：替换 `site/assets/img/` 下同名文件（建议源图宽度 ≥ 显示宽度 × 2）；未设置 `cover` 的文章会按分类取 `assets/img/covers/` 下的占位封面（对应 `config.js` 的 `placeholderCovers`）

## 部署

- **GitHub Pages（GitHub Actions，推荐）**：`.github/workflows/deploy-pages.yml` 会在推送到 `main` 且涉及 `site/**` 时自动发布 `site/`；仓库 **Settings → Pages → Source** 选 **GitHub Actions** 即可。
  - 备选：仓库同时维护了 `gh-pages` 分支（`site/` 的 subtree，写作台发布时会自动同步）；若 Actions 不可用，把 Source 改成 **Deploy from a branch → `gh-pages` / `(root)`** 即可，手动同步用 `git subtree push --prefix site origin gh-pages`。
- **自定义域名（可选）**：Settings → Pages → Custom domain 填域名 → Cloudflare 加 `CNAME`（如 `blog` → `usedchang.github.io`）→ 证书签发后勾选 Enforce HTTPS。
- **Vercel / Cloudflare Pages**：导入仓库，Build command 留空，Output Directory 填 `site`。
- **自有服务器**：Nginx 指向 `site/` 即可。

## 留空 / 待接入

登录注册、评论、线上管理后台目前只有界面占位（`Store.auth` / `Store.comments`，`config.js` 中 `auth.enabled` / `comments.enabled`），后续可接 Supabase Auth + 数据表；日常更新用本地写作台即可。

## 素材与许可

- 若叶睦同人插画来源于网络公开检索（motionbgs 4K 原图、acg17 收录的 Pixiv 作品、元气壁纸预览帧），仅作个人非商业展示，版权归原作者；替换 `site/assets/img/` 同名文件即可换图。
- 标题字体（霞鹜文楷屏幕版，`assets/fonts/lxgwwenkai/`）与 KaTeX（`assets/vendor/katex/`）已自托管，不再依赖外部 CDN；离线时标题回退系统楷体。
- 示例文章为原创占位内容，可按需替换。

