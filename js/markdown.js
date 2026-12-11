/**
 * 轻量级零依赖 Markdown 解析器（支持标题目录提取、代码块、表格、引用、列表、图片、链接等）
 */
(function (global) {
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function sanitizeUrl(url) {
    const trimmed = (url || "").trim();
    if (/^(https?:|mailto:|\/|\.|#)/i.test(trimmed)) {
      return trimmed;
    }
    if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
      return trimmed;
    }
    return "#";
  }

  function stripFrontmatter(md) {
    return md.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "");
  }

  function renderInline(text) {
    const codeTokens = [];
    let out = text.replace(/`([^`\n]+)`/g, (_, code) => {
      const idx = codeTokens.length;
      codeTokens.push(`<code>${escapeHtml(code)}</code>`);
      return `\u0000CODE${idx}\u0000`;
    });

    out = escapeHtml(out);

    // Images ![alt](src)
    out = out.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g, (_, alt, src, title) => {
      const safeSrc = sanitizeUrl(src);
      const titleAttr = title ? ` title="${title}"` : "";
      return `<img src="${safeSrc}" alt="${alt}" loading="lazy"${titleAttr} />`;
    });

    // Links [text](href)
    out = out.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g, (_, label, href, title) => {
      const safeHref = sanitizeUrl(href);
      const isExternal = /^https?:\/\//i.test(safeHref);
      const targetAttr = isExternal ? ` target="_blank" rel="noopener noreferrer"` : "";
      const titleAttr = title ? ` title="${title}"` : "";
      return `<a href="${safeHref}"${targetAttr}${titleAttr}>${label}</a>`;
    });

    // Bold + Italic
    out = out.replace(/\*\*\*([^*]+)\*\*\*/g, "<strong><em>$1</em></strong>");
    out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    out = out.replace(/__([^_]+)__/g, "<strong>$1</strong>");
    out = out.replace(/\*([^*\n]+)\*/g, "<em>$1</em>");
    out = out.replace(/~~([^~]+)~~/g, "<del>$1</del>");

    // Restore inline code
    out = out.replace(/\u0000CODE(\d+)\u0000/g, (_, idx) => codeTokens[Number(idx)]);
    return out;
  }

  function parseTable(lines, startIndex) {
    const headerLine = lines[startIndex];
    const sepLine = lines[startIndex + 1];
    if (!sepLine || !/^\s*\|?(\s*:?-{3,}:?\s*\|)+\s*:?-{3,}:?\s*\|?\s*$/.test(sepLine)) {
      return null;
    }

    const splitRow = (row) =>
      row
        .trim()
        .replace(/^\|/, "")
        .replace(/\|$/, "")
        .split("|")
        .map((cell) => cell.trim());

    const headers = splitRow(headerLine);
    let i = startIndex + 2;
    const rows = [];
    while (i < lines.length && lines[i].includes("|") && lines[i].trim() !== "") {
      rows.push(splitRow(lines[i]));
      i++;
    }

    const thead = `<thead><tr>${headers.map((h) => `<th>${renderInline(h)}</th>`).join("")}</tr></thead>`;
    const tbody = `<tbody>${rows
      .map(
        (r) =>
          `<tr>${headers.map((_, idx) => `<td>${renderInline(r[idx] || "")}</td>`).join("")}</tr>`
      )
      .join("")}</tbody>`;

    return {
      html: `<table>${thead}${tbody}</table>`,
      nextIndex: i
    };
  }

  function parseMarkdown(rawMd) {
    const md = stripFrontmatter(rawMd || "").replace(/\r\n/g, "\n");
    const lines = md.split("\n");
    const htmlParts = [];
    const toc = [];
    let headingCount = 0;

    let i = 0;
    while (i < lines.length) {
      const line = lines[i];

      // Blank line
      if (/^\s*$/.test(line)) {
        i++;
        continue;
      }

      // Fenced code block ```lang
      const fenceMatch = line.match(/^```([\w+-]*)\s*$/);
      if (fenceMatch) {
        const lang = fenceMatch[1] || "text";
        const codeLines = [];
        i++;
        while (i < lines.length && !/^```\s*$/.test(lines[i])) {
          codeLines.push(lines[i]);
          i++;
        }
        if (i < lines.length) i++;
        const codeContent = escapeHtml(codeLines.join("\n"));
        htmlParts.push(
          `<div class="code-block-wrapper">` +
            `<div class="code-block-header"><span>${escapeHtml(lang)}</span><button type="button" class="copy-code-btn">复制</button></div>` +
            `<pre><code class="language-${escapeHtml(lang)}">${codeContent}</code></pre>` +
          `</div>`
        );
        continue;
      }

      // Horizontal rule
      if (/^\s*(?:---+|\*\*\*+|___+)\s*$/.test(line)) {
        htmlParts.push("<hr />");
        i++;
        continue;
      }

      // Headings
      const headingMatch = line.match(/^(#{1,6})\s+(.+?)\s*#*$/);
      if (headingMatch) {
        const level = headingMatch[1].length;
        const rawText = headingMatch[2].trim();
        headingCount++;
        const id = `heading-${headingCount}`;
        if (level >= 2 && level <= 4) {
          toc.push({ id, level, text: rawText.replace(/[`*_~]/g, "") });
        }
        htmlParts.push(`<h${level} id="${id}">${renderInline(rawText)}</h${level}>`);
        i++;
        continue;
      }

      // Table
      if (line.includes("|") && i + 1 < lines.length) {
        const tableRes = parseTable(lines, i);
        if (tableRes) {
          htmlParts.push(tableRes.html);
          i = tableRes.nextIndex;
          continue;
        }
      }

      // Blockquote
      if (/^\s*>\s?/.test(line)) {
        const quoteLines = [];
        while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
          quoteLines.push(lines[i].replace(/^\s*>\s?/, ""));
          i++;
        }
        const inner = parseMarkdown(quoteLines.join("\n")).html;
        htmlParts.push(`<blockquote>${inner}</blockquote>`);
        continue;
      }

      // Unordered list
      if (/^\s*[-*+]\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
          let itemText = lines[i].replace(/^\s*[-*+]\s+/, "");
          // Task list checkbox
          if (/^\[x\]\s+/i.test(itemText)) {
            itemText = "☑ " + itemText.replace(/^\[x\]\s+/i, "");
          } else if (/^\[\s\]\s+/.test(itemText)) {
            itemText = "☐ " + itemText.replace(/^\[\s\]\s+/, "");
          }
          items.push(`<li>${renderInline(itemText)}</li>`);
          i++;
        }
        htmlParts.push(`<ul>${items.join("")}</ul>`);
        continue;
      }

      // Ordered list
      if (/^\s*\d+\.\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
          const itemText = lines[i].replace(/^\s*\d+\.\s+/, "");
          items.push(`<li>${renderInline(itemText)}</li>`);
          i++;
        }
        htmlParts.push(`<ol>${items.join("")}</ol>`);
        continue;
      }

      // Paragraph
      const paraLines = [];
      while (
        i < lines.length &&
        !/^\s*$/.test(lines[i]) &&
        !/^```/.test(lines[i]) &&
        !/^#{1,6}\s+/.test(lines[i]) &&
        !/^\s*>\s?/.test(lines[i]) &&
        !/^\s*[-*+]\s+/.test(lines[i]) &&
        !/^\s*\d+\.\s+/.test(lines[i]) &&
        !/^\s*(?:---+|\*\*\*+|___+)\s*$/.test(lines[i])
      ) {
        paraLines.push(lines[i]);
        i++;
      }
      htmlParts.push(`<p>${renderInline(paraLines.join("<br />"))}</p>`);
    }

    return {
      html: htmlParts.join("\n"),
      toc
    };
  }

  function countWords(text) {
    const clean = stripFrontmatter(text || "")
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/[#>*`_\-\[\]()!|]/g, " ")
      .trim();
    const chineseChars = (clean.match(/[\u4e00-\u9fa5]/g) || []).length;
    const englishWords = (clean.replace(/[\u4e00-\u9fa5]/g, " ").match(/[a-zA-Z0-9]+/g) || []).length;
    return chineseChars + englishWords;
  }

  global.MiniMarkdown = {
    parse: parseMarkdown,
    countWords
  };
})(window);
