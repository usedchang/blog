# 若叶手记 · Wakaba Notes

usedchang 的个人博客：<https://usedchang.github.io/blog/>

- **`site/`** — 博客本体（纯静态 HTML / CSS / JS，hash 路由，可直接静态托管）
- **`tools/editor/`** — 本地写作台（Python + Node）：Markdown 编辑、实时预览、图片上传、草稿、一键推送 GitHub
- **`start-site.bat` / `start-site.sh`** — 一键预览站点
- **`start-editor.bat` / `start-editor.sh`** — 一键启动写作台
- **`gh-pages` 分支** — 由 `site/` 经 `git subtree` 生成，GitHub Pages 从这里发布

## 快速开始

| 我想…… | Windows | Git Bash / macOS / Linux |
| --- | --- | --- |
| 预览博客 | 双击 `start-site.bat` | `./start-site.sh` |
| 写文章 / 发布 | 双击 `start-editor.bat` | `./start-editor.sh` |

写作台启动后访问 <http://127.0.0.1:8787/>：写完 `Ctrl+S` 保存，点「发布到 GitHub」会提交并推送 `main`，同时自动同步 `gh-pages` 触发 Pages 更新。需要 Python 3.9+ 与 Node.js 18+。

## 修改内容

- 文章：`site/assets/js/posts.js`（或直接用写作台）
- 站点信息 / 分类 / 友链 / 关于页：`site/assets/js/config.js`
- 图片素材：`site/assets/img/`

## 部署

GitHub Pages：**Settings → Pages → Source** 选 `Deploy from a branch` → `gh-pages` / `(root)`。

更多说明（功能、写作台、Markdown 语法、自定义域名、素材来源）见 [site/README.md](site/README.md)。
