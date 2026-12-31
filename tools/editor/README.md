# 若叶手记 · 本地写作台

零依赖的本地可视化写作工具：写 Markdown、传图片、管理草稿，保存后写回 `site/assets/js/posts.js`，并可一键 `git commit + push` 触发 Vercel / GitHub Actions 部署。

## 启动

- **Windows**：双击项目根目录的 `start-editor.bat`
- **Git Bash / macOS / Linux**：在项目根目录执行 `./start-editor.sh`
- 或手动运行：`python tools/editor/server.py`（浏览器会自动打开 `http://127.0.0.1:8787`）

可选参数：`--port 9000 --no-browser`（脚本和 server.py 都支持；端口被占用会自动顺延到下一个）。

依赖：Python 3.9+（仅标准库）、Node.js 18+（读取 / 校验 `posts.js`）。

## 功能速览

**编辑**
- 三栏布局：文章列表（搜索标题/标签/正文、全部/已发布/草稿、分类筛选）/ 表单 + Markdown 编辑器 / 实时预览（复用站点 `markdown.js` 与 `base.css`）
- 工具栏：H2/H3、粗体、斜体、删除线、行内代码、代码块、无序/有序/任务列表、引用、提示块、行内公式 `$…$`、公式块 `$$…$$`（会自动打开 KaTeX 开关）、表格、图片、图库、链接、分割线
- 智能编辑：列表 / 引用按回车自动续行、空项回车退出；`Tab` / `Shift+Tab` 支持多行缩进与反缩进；`Ctrl+B/I`、`Ctrl+S`
- 自动暂存：未保存的修改每 0.7 秒暂存到浏览器本地，刷新 / 重开后弹出「恢复草稿」
- 状态栏：保存状态、光标行列、行数/字数/预计阅读时间、自动暂存时间

**图片与文件**
- 拖入图片、粘贴截图、或点「图片」上传，自动插入正文；大于 500KB 的图片会先在浏览器压缩为 WebP（最长边 2000px）再上传
- 封面：上传、从图库选择、移除；预览实时显示
- 图库：列出 `assets/img/uploads/` 与 `assets/img/covers/` 里的图片，可一键设为封面或插入正文
- 导入 / 导出 Markdown：导出带 front-matter 的 `.md`；导入支持 front-matter（slug/title/date/category/tags/cover/pinned/math/draft）或普通 `.md`（取 `# 标题` 或文件名），也可以直接把 `.md` 拖进编辑器

**保存与发布**
- 保存（`Ctrl+S`）写回 `posts.js`，写入前自动备份、写入后用 Node 校验，失败自动回滚
- 历史版本：每次保存前把旧 `posts.js` 备份到 `tools/editor/.backups/`（保留最近 30 份），可在「历史版本」里一键恢复
- 发布到 GitHub：弹窗显示分支 / 远程 / 改动文件，默认 commit message 会带上文章标题；执行 `git add / commit / push`（SSH 失败会自动改用 HTTPS 重试），随后同步 `gh-pages`；成功后给出 GitHub Actions 链接
- 发布成功前不会自动上线；工作区 / 暂存草稿状态都在状态栏与顶栏徽标里可见

## 快捷键

| 快捷键 | 作用 |
| --- | --- |
| `Ctrl+S` | 保存到 posts.js |
| `Ctrl+B` / `Ctrl+I` | 粗体 / 斜体 |
| `Tab` / `Shift+Tab` | 缩进 / 反缩进（支持多行） |
| `Enter` | 列表 / 引用自动续行 |
| `Ctrl+K` | 聚焦左侧搜索 |
| `Ctrl+Alt+N` | 新建文章 |
| `Esc` | 关闭弹窗 |

## Git 与 GitHub

本地仓库已初始化（分支 `main`），远程 `origin` 为 **`git@github.com:usedchang/blog.git`**（SSH）：

```bash
git push -u origin main        # 首次推送（之后在写作台里点「发布到 GitHub」即可）
```

之后在 Vercel 导入该仓库（Output Directory 填 `site`），每次 push 自动部署；GitHub Pages 工作流也会自动发布 `site/`。

更多说明见 `site/README.md`。
