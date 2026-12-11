/**
 * 极简静态博客核心应用逻辑（Halo 风格布局）
 */
(function () {
  const cfg = window.BLOG_CONFIG || {};
  const state = {
    posts: [],
    aboutMd: "",
    activeTocObserver: null
  };

  // 本地 file:// 协议打开时的降级兜底数据（正常 HTTP / GitHub Pages 下会直接读取 posts/posts.json 与 .md 文件）
  const FALLBACK_POSTS = [
    {
      slug: "hello-halo-blog",
      title: "你好，欢迎来到我的个人博客",
      date: "2026-12-11",
      category: "建站记录",
      tags: ["GitHub Pages", "博客", "起步"],
      cover: "images/cover-welcome.svg",
      summary: "这是我的第一篇博客文章，记录如何用极简静态框架在 GitHub Pages 上搭建一个清爽的 Halo 风格个人写作空间。",
      file: "posts/hello-halo-blog.md",
      pinned: true,
      readTime: "3 分钟"
    },
    {
      slug: "markdown-guide",
      title: "Markdown 写作与排版效果演示",
      date: "2026-12-10",
      category: "写作指南",
      tags: ["Markdown", "排版", "效率"],
      cover: "images/cover-markdown.svg",
      summary: "一篇文章看懂本博客支持的 Markdown 语法：标题目录、代码块一键复制、表格、引用块、任务列表与图片灯箱。",
      file: "posts/markdown-guide.md",
      pinned: false,
      readTime: "4 分钟"
    },
    {
      slug: "weekend-notes",
      title: "周末随笔：在安静的角落记录日常",
      date: "2026-12-08",
      category: "生活随笔",
      tags: ["随笔", "思考", "图文"],
      cover: "images/cover-notes.svg",
      summary: "一篇图文混排的随笔示例，展示博客如何自然呈现长文阅读与插图，适合用来写日记、游记或摄影记录。",
      file: "posts/weekend-notes.md",
      pinned: false,
      readTime: "2 分钟"
    }
  ];

  // ---------- Utility Helpers ----------
  function $(selector) {
    return document.querySelector(selector);
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getCategoriesMap() {
    const map = new Map();
    state.posts.forEach((p) => {
      const cat = p.category || "未分类";
      map.set(cat, (map.get(cat) || 0) + 1);
    });
    return map;
  }

  function getTagsMap() {
    const map = new Map();
    state.posts.forEach((p) => {
      (p.tags || []).forEach((tag) => {
        map.set(tag, (map.get(tag) || 0) + 1);
      });
    });
    return map;
  }

  function socialIconSvg(icon) {
    if (icon === "github") {
      return `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.19-3.08-.12-.29-.52-1.46.11-3.04 0 0 .97-.31 3.17 1.18a10.9 10.9 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.58.23 2.75.11 3.04.74.8 1.19 1.83 1.19 3.08 0 4.41-2.69 5.39-5.26 5.67.41.36.78 1.07.78 2.15 0 1.55-.01 2.8-.01 3.18 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"/></svg>`;
    }
    return `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>`;
  }

  // ---------- Theme Handling ----------
  function initTheme() {
    const saved = localStorage.getItem("blog-theme");
    const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    const theme = saved || (prefersDark ? "dark" : "light");
    applyTheme(theme);

    const toggleBtn = $("#theme-toggle");
    if (toggleBtn) {
      toggleBtn.addEventListener("click", () => {
        const current = document.documentElement.getAttribute("data-theme") || "light";
        const next = current === "dark" ? "light" : "dark";
        localStorage.setItem("blog-theme", next);
        applyTheme(next);
      });
    }
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    const sunIcon = $("#icon-sun");
    const moonIcon = $("#icon-moon");
    if (sunIcon && moonIcon) {
      sunIcon.style.display = theme === "dark" ? "block" : "none";
      moonIcon.style.display = theme === "dark" ? "none" : "block";
    }
  }

  // ---------- Header & Footer Init ----------
  function initChrome() {
    document.title = cfg.siteTitle || "个人博客";
    const brandText = $("#brand-text");
    if (brandText) brandText.textContent = cfg.logoText || cfg.siteTitle || "My Blog";

    const hero = $("#hero-banner");
    if (hero && cfg.hero) {
      if (cfg.hero.backgroundImage) {
        hero.style.backgroundImage = `url('${cfg.hero.backgroundImage}')`;
      }
      $("#hero-title").textContent = cfg.hero.title || cfg.siteTitle || "";
      $("#hero-subtitle").textContent = cfg.hero.subtitle || cfg.siteSubtitle || "";
    }

    const footerEl = $("#site-footer-content");
    if (footerEl) {
      const currentYear = new Date().getFullYear();
      const startYear = (cfg.footer && cfg.footer.startYear) || currentYear;
      const yearLabel = startYear === currentYear ? `${currentYear}` : `${startYear} - ${currentYear}`;
      const authorName = (cfg.author && cfg.author.name) || cfg.siteTitle || "";
      const extraText = (cfg.footer && cfg.footer.text) || "";
      const icp = (cfg.footer && cfg.footer.icp) ? `<p>${escapeHtml(cfg.footer.icp)}</p>` : "";
      footerEl.innerHTML = `
        <p>&copy; ${yearLabel} ${escapeHtml(authorName)} · ${escapeHtml(extraText)}</p>
        ${icp}
      `;
    }

    // Mobile drawer
    const menuToggle = $("#menu-toggle");
    const mobileNav = $("#mobile-nav");
    if (menuToggle && mobileNav) {
      menuToggle.addEventListener("click", () => {
        mobileNav.classList.toggle("open");
      });
      mobileNav.addEventListener("click", (e) => {
        if (e.target.closest("a")) {
          mobileNav.classList.remove("open");
        }
      });
    }
  }

  // ---------- Search Modal ----------
  function initSearch() {
    const backdrop = $("#search-backdrop");
    const input = $("#search-input");
    const results = $("#search-results");
    const openBtn = $("#search-btn");
    const closeBtn = $("#search-close");

    function openSearch() {
      backdrop.classList.add("open");
      input.value = "";
      renderSearchResults("");
      setTimeout(() => input.focus(), 40);
    }

    function closeSearch() {
      backdrop.classList.remove("open");
    }

    function renderSearchResults(query) {
      const q = query.trim().toLowerCase();
      const matched = state.posts.filter((p) => {
        if (!q) return true;
        return (
          (p.title || "").toLowerCase().includes(q) ||
          (p.summary || "").toLowerCase().includes(q) ||
          (p.category || "").toLowerCase().includes(q) ||
          (p.tags || []).some((t) => t.toLowerCase().includes(q))
        );
      });

      if (matched.length === 0) {
        results.innerHTML = `<div class="search-empty">没有找到与 “${escapeHtml(query)}” 相关的文章</div>`;
        return;
      }

      results.innerHTML = matched
        .map(
          (p) => `
          <a class="search-result-item" href="#/post/${encodeURIComponent(p.slug)}">
            <div class="search-result-title">${escapeHtml(p.title)}</div>
            <div class="search-result-meta">${escapeHtml(p.date)} · ${escapeHtml(p.category || "未分类")} · ${(p.tags || []).map((t) => `#${escapeHtml(t)}`).join(" ")}</div>
          </a>
        `
        )
        .join("");
    }

    if (openBtn) openBtn.addEventListener("click", openSearch);
    if (closeBtn) closeBtn.addEventListener("click", closeSearch);

    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closeSearch();
    });

    results.addEventListener("click", (e) => {
      if (e.target.closest("a")) closeSearch();
    });

    input.addEventListener("input", () => renderSearchResults(input.value));

    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (backdrop.classList.contains("open")) {
          closeSearch();
        } else {
          openSearch();
        }
      } else if (e.key === "Escape" && backdrop.classList.contains("open")) {
        closeSearch();
      }
    });
  }

  // ---------- Image Lightbox ----------
  function initLightbox() {
    const lightbox = $("#lightbox");
    const lightboxImg = $("#lightbox-img");
    if (!lightbox || !lightboxImg) return;

    document.addEventListener("click", (e) => {
      const img = e.target.closest(".markdown-body img");
      if (img) {
        lightboxImg.src = img.src;
        lightboxImg.alt = img.alt || "";
        lightbox.classList.add("open");
      }
    });

    lightbox.addEventListener("click", () => {
      lightbox.classList.remove("open");
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && lightbox.classList.contains("open")) {
        lightbox.classList.remove("open");
      }
    });
  }

  // ---------- Data Loading ----------
  async function loadPostsIndex() {
    try {
      const res = await fetch("posts/posts.json", { cache: "no-cache" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      state.posts = sortPosts(Array.isArray(data) ? data : []);
    } catch (err) {
      console.warn("读取 posts/posts.json 失败，使用内置示例数据：", err);
      state.posts = sortPosts(FALLBACK_POSTS);
    }
  }

  function sortPosts(list) {
    return list.slice().sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) {
        return a.pinned ? -1 : 1;
      }
      return String(b.date || "").localeCompare(String(a.date || ""));
    });
  }

  async function fetchMarkdownFile(filePath, fallbackText) {
    try {
      const res = await fetch(filePath, { cache: "no-cache" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (err) {
      if (fallbackText) return fallbackText;
      return `> 提示：无法直接通过 \`file://\` 协议读取本地文件 \`${filePath}\`。请通过本地静态服务器预览，或推送至 GitHub Pages 后访问。`;
    }
  }

  // ---------- Sidebar Rendering ----------
  function renderSidebar({ activeCategory = "", activeTag = "", toc = null } = {}) {
    const sidebar = $("#sidebar");
    if (!sidebar) return;

    const categoriesMap = getCategoriesMap();
    const tagsMap = getTagsMap();
    const author = cfg.author || {};

    const socialsHtml = (author.socials || [])
      .map(
        (s) =>
          `<a class="social-link" href="${escapeHtml(s.url)}" target="_blank" rel="noopener noreferrer">${socialIconSvg(s.icon)}<span>${escapeHtml(s.name)}</span></a>`
      )
      .join("");

    const authorWidget = `
      <section class="widget author-card">
        <img class="author-avatar" src="${escapeHtml(author.avatar || "images/avatar.svg")}" alt="${escapeHtml(author.name || "Avatar")}" />
        <h2 class="author-name">${escapeHtml(author.name || "博主")}</h2>
        <p class="author-bio">${escapeHtml(author.bio || "")}</p>
        <div class="author-stats">
          <a class="stat-item" href="#/archives">
            <span class="stat-value">${state.posts.length}</span>
            <span class="stat-label">文章</span>
          </a>
          <a class="stat-item" href="#/categories">
            <span class="stat-value">${categoriesMap.size}</span>
            <span class="stat-label">分类</span>
          </a>
          <a class="stat-item" href="#/tags">
            <span class="stat-value">${tagsMap.size}</span>
            <span class="stat-label">标签</span>
          </a>
        </div>
        <div class="author-socials">${socialsHtml}</div>
      </section>
    `;

    const tocWidget =
      toc && toc.length > 0
        ? `
      <section class="widget">
        <h3 class="widget-title">文章目录</h3>
        <ul class="toc-list" id="toc-list">
          ${toc
            .map(
              (item) =>
                `<li><a class="toc-link toc-level-${item.level}" data-target="${item.id}" href="javascript:void(0)">${escapeHtml(item.text)}</a></li>`
            )
            .join("")}
        </ul>
      </section>
    `
        : "";

    const noticeWidget =
      cfg.notice && !toc
        ? `
      <section class="widget">
        <h3 class="widget-title">站点公告</h3>
        <p class="notice-text">${escapeHtml(cfg.notice)}</p>
      </section>
    `
        : "";

    const categoriesWidget = `
      <section class="widget">
        <h3 class="widget-title">文章分类</h3>
        <ul class="category-list">
          ${Array.from(categoriesMap.entries())
            .map(
              ([cat, count]) => `
            <li class="category-item">
              <a class="${activeCategory === cat ? "active" : ""}" href="#/category/${encodeURIComponent(cat)}">
                <span>${escapeHtml(cat)}</span>
                <span class="count-pill">${count}</span>
              </a>
            </li>
          `
            )
            .join("")}
        </ul>
      </section>
    `;

    const tagsWidget = `
      <section class="widget">
        <h3 class="widget-title">热门标签</h3>
        <div class="tag-cloud">
          ${Array.from(tagsMap.entries())
            .map(
              ([tag, count]) => `
            <a class="tag-cloud-item ${activeTag === tag ? "active" : ""}" href="#/tag/${encodeURIComponent(tag)}">
              # ${escapeHtml(tag)} (${count})
            </a>
          `
            )
            .join("")}
        </div>
      </section>
    `;

    sidebar.innerHTML = toc
      ? `${tocWidget}${authorWidget}`
      : `${authorWidget}${noticeWidget}${categoriesWidget}${tagsWidget}`;

    if (toc && toc.length > 0) {
      bindTocInteractions();
    }
  }

  function bindTocInteractions() {
    if (state.activeTocObserver) {
      state.activeTocObserver.disconnect();
      state.activeTocObserver = null;
    }

    const tocLinks = Array.from(document.querySelectorAll(".toc-link"));
    tocLinks.forEach((link) => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        const target = document.getElementById(link.dataset.target);
        if (target) {
          target.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      });
    });

    const headings = tocLinks
      .map((l) => document.getElementById(l.dataset.target))
      .filter(Boolean);

    if ("IntersectionObserver" in window && headings.length > 0) {
      state.activeTocObserver = new IntersectionObserver(
        (entries) => {
          const visible = entries.find((entry) => entry.isIntersecting);
          if (visible) {
            tocLinks.forEach((l) =>
              l.classList.toggle("active", l.dataset.target === visible.target.id)
            );
          }
        },
        { rootMargin: "-80px 0px -70% 0px", threshold: 0 }
      );
      headings.forEach((h) => state.activeTocObserver.observe(h));
    }
  }

  // ---------- Views ----------
  function setActiveNav(routeKey) {
    document.querySelectorAll("[data-nav]").forEach((el) => {
      el.classList.toggle("active", el.dataset.nav === routeKey);
    });
  }

  function toggleHero(show) {
    const hero = $("#hero-banner");
    if (hero) hero.style.display = show ? "flex" : "none";
  }

  function renderPostListView({ page = 1, category = "", tag = "" } = {}) {
    const isFiltered = Boolean(category || tag);
    toggleHero(!isFiltered && page === 1);
    setActiveNav(category ? "categories" : tag ? "tags" : "home");
    renderSidebar({ activeCategory: category, activeTag: tag });

    let filtered = state.posts;
    if (category) {
      filtered = filtered.filter((p) => (p.category || "未分类") === category);
    } else if (tag) {
      filtered = filtered.filter((p) => (p.tags || []).includes(tag));
    }

    const pageSize = cfg.pageSize || 6;
    const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    const currentPage = Math.min(Math.max(1, page), totalPages);
    const start = (currentPage - 1) * pageSize;
    const pagePosts = filtered.slice(start, start + pageSize);

    const filterBarHtml = isFiltered
      ? `
        <div class="filter-bar">
          <div class="filter-bar-title">
            ${category ? `分类：<span>${escapeHtml(category)}</span>` : `标签：<span>#${escapeHtml(tag)}</span>`}
            （共 ${filtered.length} 篇文章）
          </div>
          <a class="btn-ghost" href="#/">查看全部文章</a>
        </div>
      `
      : "";

    const cardsHtml =
      pagePosts.length === 0
        ? `<div class="empty-state">暂时还没有符合条件的文章。</div>`
        : `<div class="post-list">${pagePosts.map(renderPostCard).join("")}</div>`;

    let paginationHtml = "";
    if (!isFiltered && totalPages > 1) {
      const buttons = [];
      buttons.push(
        `<button class="page-btn" ${currentPage <= 1 ? "disabled" : ""} onclick="location.hash='#/page/${currentPage - 1}'">上一页</button>`
      );
      for (let p = 1; p <= totalPages; p++) {
        buttons.push(
          `<button class="page-btn ${p === currentPage ? "active" : ""}" onclick="location.hash='#/page/${p}'">${p}</button>`
        );
      }
      buttons.push(
        `<button class="page-btn" ${currentPage >= totalPages ? "disabled" : ""} onclick="location.hash='#/page/${currentPage + 1}'">下一页</button>`
      );
      paginationHtml = `<nav class="pagination" aria-label="分页导航">${buttons.join("")}</nav>`;
    }

    $("#content-area").innerHTML = `${filterBarHtml}${cardsHtml}${paginationHtml}`;
    document.title = isFiltered
      ? `${category || "#" + tag} - ${cfg.siteTitle}`
      : cfg.siteTitle || "个人博客";
  }

  function renderPostCard(post) {
    const postUrl = `#/post/${encodeURIComponent(post.slug)}`;
    const hasCover = Boolean(post.cover);
    const pinBadge = post.pinned ? `<span class="badge badge-pin">置顶</span>` : "";
    const catBadge = post.category
      ? `<a class="badge badge-category" href="#/category/${encodeURIComponent(post.category)}">${escapeHtml(post.category)}</a>`
      : "";

    const tagsHtml = (post.tags || [])
      .map((t) => `<a class="tag-chip" href="#/tag/${encodeURIComponent(t)}">#${escapeHtml(t)}</a>`)
      .join("");

    return `
      <article class="post-card ${hasCover ? "" : "no-cover"}">
        ${
          hasCover
            ? `<a class="post-card-cover" href="${postUrl}"><img src="${escapeHtml(post.cover)}" alt="${escapeHtml(post.title)}" loading="lazy" /></a>`
            : ""
        }
        <div class="post-card-body">
          <div>
            <div class="post-meta-top">
              ${pinBadge}
              ${catBadge}
            </div>
            <h2 class="post-card-title" style="margin-top:8px;">
              <a href="${postUrl}">${escapeHtml(post.title)}</a>
            </h2>
            <p class="post-card-summary" style="margin-top:8px;">${escapeHtml(post.summary || "")}</p>
          </div>
          <div class="post-card-footer">
            <div class="post-tags">${tagsHtml}</div>
            <div class="post-date-read">
              <span>${escapeHtml(post.date || "")}</span>
              ${post.readTime ? `<span>· ${escapeHtml(post.readTime)}</span>` : ""}
            </div>
          </div>
        </div>
      </article>
    `;
  }

  async function renderPostDetailView(slug) {
    toggleHero(false);
    setActiveNav("home");

    const idx = state.posts.findIndex((p) => p.slug === slug);
    if (idx === -1) {
      renderSidebar();
      $("#content-area").innerHTML = `
        <div class="empty-state">
          <p>未找到这篇文章。</p>
          <a class="btn-ghost" href="#/">返回首页</a>
        </div>
      `;
      return;
    }

    const post = state.posts[idx];
    const prevPost = idx > 0 ? state.posts[idx - 1] : null;
    const nextPost = idx < state.posts.length - 1 ? state.posts[idx + 1] : null;

    $("#content-area").innerHTML = `<div class="empty-state">正在加载文章内容...</div>`;

    const rawMd = await fetchMarkdownFile(post.file);
    const { html, toc } = window.MiniMarkdown.parse(rawMd);
    const words = window.MiniMarkdown.countWords(rawMd);
    const estMinutes = Math.max(1, Math.ceil(words / 350));

    renderSidebar({ toc });

    const tagsHtml = (post.tags || [])
      .map((t) => `<a class="tag-chip" href="#/tag/${encodeURIComponent(t)}">#${escapeHtml(t)}</a>`)
      .join("");

    const navHtml = `
      <nav class="article-nav" aria-label="上下篇导航">
        ${
          prevPost
            ? `<a class="article-nav-card" href="#/post/${encodeURIComponent(prevPost.slug)}"><div class="article-nav-label">← 上一篇</div><div class="article-nav-title">${escapeHtml(prevPost.title)}</div></a>`
            : `<div></div>`
        }
        ${
          nextPost
            ? `<a class="article-nav-card next" href="#/post/${encodeURIComponent(nextPost.slug)}"><div class="article-nav-label">下一篇 →</div><div class="article-nav-title">${escapeHtml(nextPost.title)}</div></a>`
            : `<div></div>`
        }
      </nav>
    `;

    $("#content-area").innerHTML = `
      <article class="article-shell">
        <nav class="breadcrumb" aria-label="面包屑">
          <a href="#/">首页</a>
          <span>/</span>
          <a href="#/category/${encodeURIComponent(post.category || "未分类")}">${escapeHtml(post.category || "未分类")}</a>
          <span>/</span>
          <span>正文</span>
        </nav>

        <header class="article-header">
          <h1 class="article-title">${escapeHtml(post.title)}</h1>
          <div class="article-meta">
            <span>发布于 ${escapeHtml(post.date || "")}</span>
            <span>·</span>
            <span>约 ${words} 字</span>
            <span>·</span>
            <span>预计阅读 ${post.readTime || estMinutes + " 分钟"}</span>
          </div>
        </header>

        ${
          post.cover
            ? `<figure class="article-cover"><img src="${escapeHtml(post.cover)}" alt="${escapeHtml(post.title)}" /></figure>`
            : ""
        }

        <div class="markdown-body">${html}</div>

        <div class="article-footer-tags">
          <span style="font-size:0.84rem;color:var(--text-muted);">标签：</span>
          ${tagsHtml || `<span style="font-size:0.84rem;color:var(--text-muted);">无</span>`}
        </div>
      </article>
      ${navHtml}
    `;

    // Bind copy buttons inside code blocks
    document.querySelectorAll(".copy-code-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const pre = btn.closest(".code-block-wrapper").querySelector("pre");
        const text = pre ? pre.innerText : "";
        try {
          await navigator.clipboard.writeText(text);
          btn.textContent = "已复制";
          setTimeout(() => {
            btn.textContent = "复制";
          }, 1600);
        } catch {
          btn.textContent = "复制失败";
        }
      });
    });

    document.title = `${post.title} - ${cfg.siteTitle}`;
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function renderArchivesView() {
    toggleHero(false);
    setActiveNav("archives");
    renderSidebar();

    const groups = new Map();
    state.posts.forEach((p) => {
      const year = (p.date || "其他").slice(0, 4);
      if (!groups.has(year)) groups.set(year, []);
      groups.get(year).push(p);
    });

    const yearsHtml = Array.from(groups.entries())
      .map(
        ([year, list]) => `
        <section class="archive-year">
          <h2 class="archive-year-title">${escapeHtml(year)} <span class="count-pill">${list.length} 篇</span></h2>
          <ul class="archive-list">
            ${list
              .map(
                (p) => `
              <li class="archive-item">
                <a class="archive-item-title" href="#/post/${encodeURIComponent(p.slug)}">${escapeHtml(p.title)}</a>
                <span class="archive-item-date">${escapeHtml((p.date || "").slice(5))}</span>
              </li>
            `
              )
              .join("")}
          </ul>
        </section>
      `
      )
      .join("");

    $("#content-area").innerHTML = `
      <div class="page-card">
        <h1 class="page-heading">文章归档</h1>
        <p class="page-desc">目前共发布 ${state.posts.length} 篇文章，按时间倒序排列。</p>
        ${yearsHtml || `<p style="color:var(--text-muted);">暂无文章</p>`}
      </div>
    `;
    document.title = `归档 - ${cfg.siteTitle}`;
  }

  function renderCategoriesOverview() {
    toggleHero(false);
    setActiveNav("categories");
    renderSidebar();

    const map = getCategoriesMap();
    $("#content-area").innerHTML = `
      <div class="page-card">
        <h1 class="page-heading">文章分类</h1>
        <p class="page-desc">共有 ${map.size} 个分类，点击即可筛选对应文章。</p>
        <div class="taxonomy-grid">
          ${Array.from(map.entries())
            .map(
              ([cat, count]) => `
            <a class="taxonomy-card" href="#/category/${encodeURIComponent(cat)}">
              <span>${escapeHtml(cat)}</span>
              <span class="count-pill">${count}</span>
            </a>
          `
            )
            .join("")}
        </div>
      </div>
    `;
    document.title = `分类 - ${cfg.siteTitle}`;
  }

  function renderTagsOverview() {
    toggleHero(false);
    setActiveNav("tags");
    renderSidebar();

    const map = getTagsMap();
    $("#content-area").innerHTML = `
      <div class="page-card">
        <h1 class="page-heading">标签云</h1>
        <p class="page-desc">共有 ${map.size} 个标签，探索你感兴趣的主题。</p>
        <div class="tag-cloud">
          ${Array.from(map.entries())
            .map(
              ([tag, count]) => `
            <a class="tag-cloud-item" style="font-size:0.94rem;padding:7px 14px;" href="#/tag/${encodeURIComponent(tag)}">
              # ${escapeHtml(tag)} (${count})
            </a>
          `
            )
            .join("")}
        </div>
      </div>
    `;
    document.title = `标签 - ${cfg.siteTitle}`;
  }

  async function renderAboutView() {
    toggleHero(false);
    setActiveNav("about");
    renderSidebar();

    if (!state.aboutMd) {
      state.aboutMd = await fetchMarkdownFile(
        "posts/about.md",
        `## 关于我\n\n你好！欢迎来到 **${cfg.siteTitle || "我的个人博客"}**。\n\n你可以在 \`posts/about.md\` 中自由编辑这段自我介绍。`
      );
    }
    const { html } = window.MiniMarkdown.parse(state.aboutMd);

    $("#content-area").innerHTML = `
      <article class="article-shell">
        <header class="article-header">
          <h1 class="article-title">关于本站</h1>
          <div class="article-meta"><span>个人介绍与建站说明</span></div>
        </header>
        <div class="markdown-body">${html}</div>
      </article>
    `;
    document.title = `关于 - ${cfg.siteTitle}`;
  }

  // ---------- Hash Router ----------
  function handleRoute() {
    const hash = decodeURIComponent((location.hash || "#/").replace(/^#/, ""));
    const parts = hash.split("/").filter(Boolean);

    if (parts.length === 0) {
      renderPostListView({ page: 1 });
      return;
    }

    const [route, param] = parts;
    switch (route) {
      case "page":
        renderPostListView({ page: parseInt(param, 10) || 1 });
        window.scrollTo({ top: 0, behavior: "smooth" });
        break;
      case "category":
        renderPostListView({ category: param || "" });
        window.scrollTo({ top: 0, behavior: "instant" });
        break;
      case "tag":
        renderPostListView({ tag: param || "" });
        window.scrollTo({ top: 0, behavior: "instant" });
        break;
      case "post":
        renderPostDetailView(param || "");
        break;
      case "archives":
        renderArchivesView();
        window.scrollTo({ top: 0, behavior: "instant" });
        break;
      case "categories":
        renderCategoriesOverview();
        window.scrollTo({ top: 0, behavior: "instant" });
        break;
      case "tags":
        renderTagsOverview();
        window.scrollTo({ top: 0, behavior: "instant" });
        break;
      case "about":
        renderAboutView();
        window.scrollTo({ top: 0, behavior: "instant" });
        break;
      default:
        renderPostListView({ page: 1 });
    }
  }

  // ---------- Bootstrap ----------
  async function bootstrap() {
    initTheme();
    initChrome();
    initSearch();
    initLightbox();
    await loadPostsIndex();
    window.addEventListener("hashchange", handleRoute);
    handleRoute();
  }

  document.addEventListener("DOMContentLoaded", bootstrap);
})();
