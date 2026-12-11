这篇文章用来演示本博客支持的常见 Markdown 排版效果，你可以直接当作写文章时的参考手册。

## 文字样式与引用

在正文中可以使用 **加粗文字**、*斜体文字*、~~删除线~~，以及行内代码例如 `git push origin main`，也可以插入外部链接例如 [GitHub 官网](https://github.com)。

> 好的写作工具应当退居幕后，让读者把全部注意力放在文字与思考上。

## 代码块与一键复制

支持标注编程语言名称，并在右上角提供一键复制按钮：

```bash
# 本地修改文章后推送到 GitHub Pages
git add .
git commit -m "发布新文章"
git push
```

也可以放一段 JavaScript 或 Python 示例：

```javascript
function greet(name) {
  return `你好，${name}！欢迎来到我的博客。`;
}
console.log(greet("朋友"));
```

## 列表与待办事项

### 无序与任务列表

- [x] 创建 GitHub Pages 仓库
- [x] 搭建 Halo 风格极简博客框架
- [ ] 修改 `js/config.js` 里的个人简介和头像
- [ ] 写下第一篇属于自己的原创文章

### 有序步骤

1. 构思文章主题与提纲
2. 用 Markdown 写下正文与配图
3. 本地预览排版效果后推送发布

## 表格支持

| 文件 / 目录 | 作用说明 | 是否常改 |
| :--- | :--- | :--- |
| `js/config.js` | 站点名称、头像、简介、社交链接配置 | 偶尔修改 |
| `posts/posts.json` | 文章索引清单（标题、日期、分类、封面） | 发新文时修改 |
| `posts/*.md` | 每篇文章的 Markdown 正文 | 经常新增 |
| `images/` | 头像、封面图和文章配图 | 经常新增 |

## 图片插入与点击放大

在文章中直接用标准 Markdown 语法即可插图，点击下方图片可以体验灯箱放大效果：

![写作与代码封面示例](images/cover-markdown.svg)
