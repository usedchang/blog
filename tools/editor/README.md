# 若叶手记 · 本地写作台

零依赖的本地可视化写作工具：写 Markdown、传图片、管理草稿，保存后写回 `site/assets/js/posts.js`，并可一键 `git commit + push` 触发 Vercel 部署。

## 启动

- **Windows**：双击项目根目录的 `start-editor.bat`
- **Git Bash / macOS / Linux**：在项目根目录执行 `./start-editor.sh`
- 或手动运行：`python tools/editor/server.py`（浏览器会自动打开 `http://127.0.0.1:8787`）

可选参数：`--port 9000 --no-browser`（脚本和 server.py 都支持）。

依赖：Python 3.9+（仅标准库）、Node.js 18+（读取 / 校验 `posts.js`）。

## Git 与 GitHub

本地仓库已初始化（分支 `main`），远程 `origin` 为 **`git@github.com:usedchang/blog.git`**（SSH）：

```bash
git push -u origin main        # 首次推送（之后在写作台里点「发布到 GitHub」即可）
```

如果换了新环境、还没关联远程，按写作台弹窗里的命令初始化即可。之后在 Vercel 导入该仓库（Output Directory 填 `site`），每次 push 自动部署；再在 Cloudflare 绑定域名并开启代理即可走 CDN 加速。

## 功能速览

- 文章列表：搜索 / 全部·已发布·草稿筛选
- 表单：标题、slug、日期、摘要、分类、标签、点赞数、封面、置顶 / 公式 / 草稿
- Markdown 工具栏 + 快捷键（`Ctrl+S` 保存、`Ctrl+B` 粗体、`Ctrl+I` 斜体、`Tab` 缩进）
- 右侧实时预览（复用站点的 `markdown.js` 与 `base.css`）
- 图片上传到 `site/assets/img/uploads/`
- 保存写入 `posts.js`（写后自动校验，失败回滚）
- 发布到 GitHub（弹窗填写 commit message）

更多说明见 `site/README.md` 第 9 节。
