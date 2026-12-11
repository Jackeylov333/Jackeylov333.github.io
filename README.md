# Jackeylov333 个人博客（Halo 风格极简静态框架）

一个零构建依赖、可直接托管在 **GitHub Pages** 的个人博客框架，参考 Halo 的清爽阅读美学设计，支持 Markdown 写作、文章封面图、自动目录（TOC）、分类、标签、时间轴归档、站内搜索（`Ctrl + K`）和深浅色主题切换。

## 目录结构

```text
├── index.html          # 网站入口页
├── css/style.css       # 全部样式（含日间 / 夜间模式与移动端适配）
├── js/
│   ├── config.js       # 站点配置（网站标题、头像、个人简介、社交链接）
│   ├── markdown.js     # 零依赖 Markdown 解析与目录提取
│   └── app.js          # 路由、列表、搜索、灯箱等核心逻辑
├── posts/
│   ├── posts.json      # 文章索引表（新增文章时在这里登记）
│   ├── about.md        # 「关于」页面内容
│   └── *.md            # 你的 Markdown 文章正文
└── images/             # 头像、封面图与文章配图
```

## 日常使用指南

### 1. 修改个人信息
打开 `js/config.js`，按中文注释修改网站标题、博主昵称、头像路径、个人简介和社交链接。

### 2. 发布一篇新文章
1. 在 `posts/` 目录下新建一个 Markdown 文件，例如 `posts/first-note.md`。
2. （可选）如果有封面图或插图，放到 `images/` 目录中。
3. 打开 `posts/posts.json`，在数组最前面添加一条记录：

```json
{
  "slug": "first-note",
  "title": "我的新文章标题",
  "date": "2026-12-12",
  "category": "随笔",
  "tags": ["生活", "记录"],
  "cover": "images/cover-notes.svg",
  "summary": "这里写一两句文章摘要，会显示在首页卡片上。",
  "file": "posts/first-note.md",
  "pinned": false,
  "readTime": "3 分钟"
}
```

### 3. 本地预览
在当前目录打开终端，运行本地静态服务器（例如 Python）：

```powershell
python -m http.server 8080
```

然后在浏览器访问 `http://localhost:8080` 即可预览。

### 4. 上传发布到 GitHub Pages

```powershell
git add .
git commit -m "Update blog"
git push
```

推送后等待 1~2 分钟，访问 `https://Jackeylov333.github.io` 即可看到更新后的网站。
