#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const readmePath = path.join(rootDir, 'README.md');
const docsDir = path.join(rootDir, 'docs');
const guideDir = path.join(docsDir, 'guide');

fs.mkdirSync(guideDir, { recursive: true });
fs.writeFileSync(path.join(docsDir, '.nojekyll'), '');

const readme = fs.readFileSync(readmePath, 'utf8');

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/`[^`]*`/g, (m) => m.slice(1, -1))
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderInline(md) {
  let s = escapeHtml(md);
  // Code spans
  s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
  // Bold
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  // Italic
  s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  // Links
  s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
  return s;
}

function markdownToHtml(md) {
  const lines = md.split(/\r?\n/);
  const out = [];
  let inCode = false;
  let codeLang = '';
  let codeLines = [];
  let inList = null; // 'ul' | 'ol'
  let inTable = false;
  let tableRows = [];

  const flushList = () => {
    if (inList) {
      out.push(`</${inList}>`);
      inList = null;
    }
  };

  const flushTable = () => {
    if (!inTable) return;
    const header = tableRows[0] || [];
    const body = tableRows.slice(2);
    out.push('<div class="table-wrap"><table><thead><tr>');
    for (const cell of header) out.push(`<th>${renderInline(cell)}</th>`);
    out.push('</tr></thead><tbody>');
    for (const row of body) {
      out.push('<tr>');
      for (const cell of row) out.push(`<td>${renderInline(cell)}</td>`);
      out.push('</tr>');
    }
    out.push('</tbody></table></div>');
    inTable = false;
    tableRows = [];
  };

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      flushList();
      flushTable();
      if (!inCode) {
        inCode = true;
        codeLang = line.trim().slice(3).trim();
        codeLines = [];
      } else {
        out.push(
          `<pre><code class="lang-${escapeHtml(codeLang || 'text')}">${escapeHtml(
            codeLines.join('\n')
          )}</code></pre>`
        );
        inCode = false;
      }
      continue;
    }

    if (inCode) {
      codeLines.push(line);
      continue;
    }

    if (line.trim().startsWith('|') && line.trim().endsWith('|')) {
      flushList();
      inTable = true;
      const cells = line
        .trim()
        .slice(1, -1)
        .split('|')
        .map((c) => c.trim());
      tableRows.push(cells);
      continue;
    } else if (inTable) {
      flushTable();
    }

    if (line.trim() === '' || line.trim() === '---') {
      flushList();
      if (line.trim() === '---') out.push('<hr />');
      continue;
    }

    const h3 = line.match(/^###\s+(.+)/);
    if (h3) {
      flushList();
      const id = slugify(h3[1]);
      out.push(`<h3 id="${id}">${renderInline(h3[1])}</h3>`);
      continue;
    }

    const h2 = line.match(/^##\s+(.+)/);
    if (h2) {
      flushList();
      const id = slugify(h2[1]);
      out.push(`<h2 id="${id}">${renderInline(h2[1])}</h2>`);
      continue;
    }

    const ul = line.match(/^\s*[-*]\s+(.+)/);
    if (ul) {
      if (inList !== 'ul') {
        flushList();
        inList = 'ul';
        out.push('<ul>');
      }
      out.push(`<li>${renderInline(ul[1])}</li>`);
      continue;
    }

    const ol = line.match(/^\s*\d+\.\s+(.+)/);
    if (ol) {
      if (inList !== 'ol') {
        flushList();
        inList = 'ol';
        out.push('<ol>');
      }
      out.push(`<li>${renderInline(ol[1])}</li>`);
      continue;
    }

    flushList();
    out.push(`<p>${renderInline(line)}</p>`);
  }

  flushList();
  flushTable();
  return out.join('\n');
}

// Split README by `## ` headings (skip Table of Contents)
const rawSections = readme.split(/\n(?=##\s+)/);
const introRaw = rawSections[0].replace(/^#\s+.+\n+/, '').trim();
const pages = [];

for (const block of rawSections.slice(1)) {
  const firstLine = block.split('\n')[0];
  const title = firstLine.replace(/^##\s+/, '').trim();
  if (/^table of contents$/i.test(title)) continue;
  const slug = slugify(title);
  const bodyMd = block.slice(firstLine.length).trim();
  const plainText = bodyMd.replace(/```[\s\S]*?```/g, '').replace(/[#*`|[\]()]/g, ' ').replace(/\s+/g, ' ').trim();
  pages.push({
    title,
    slug,
    filename: `${slug}.html`,
    bodyHtml: markdownToHtml(bodyMd),
    excerpt: plainText.slice(0, 160) + (plainText.length > 160 ? '…' : ''),
    searchText: plainText.slice(0, 800),
  });
}

// Write MicroPasts-branded docs.css
const docsCss = `:root {
  --mp-purple: #2c1f6d;
  --mp-purple-dark: #1f1550;
  --mp-pink: #ffd4cb;
  --mp-pastel: rgba(156, 194, 203, 0.16);
  --mp-ink: #120d1a;
  --mp-muted: #524c5c;
  --mp-border: rgba(44, 31, 109, 0.14);
}
* { box-sizing: border-box; }
body {
  margin: 0;
  font-family: "Public Sans", system-ui, -apple-system, sans-serif;
  color: var(--mp-ink);
  background: #fff;
  line-height: 1.65;
}
.topbar {
  position: sticky;
  top: 0;
  z-index: 20;
  background: var(--mp-purple);
  color: #fff;
  padding: 0.85rem 1.5rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  box-shadow: 0 2px 8px rgba(18, 13, 26, 0.12);
}
.brand {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  color: #fff;
  text-decoration: none;
  font-weight: 700;
}
.brand-badge {
  background: var(--mp-pink);
  color: var(--mp-purple);
  font-size: 0.7rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  padding: 0.2rem 0.45rem;
  border-radius: 4px;
  font-weight: 700;
}
.topbar-actions { display: flex; align-items: center; gap: 0.75rem; }
.topbar-actions a {
  color: #fff;
  text-decoration: none;
  font-size: 0.85rem;
  border: 1px solid rgba(255,255,255,0.28);
  padding: 0.35rem 0.75rem;
  border-radius: 6px;
}
.topbar-actions a:hover { background: rgba(255,255,255,0.12); }
.layout {
  max-width: 1200px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: 260px 1fr;
  gap: 2rem;
  padding: 2rem 1.5rem;
}
.sidebar {
  position: sticky;
  top: 4.5rem;
  align-self: start;
  border-right: 1px solid var(--mp-border);
  padding-right: 1.25rem;
}
.search-input {
  width: 100%;
  padding: 0.5rem 0.75rem;
  border: 1px solid var(--mp-border);
  border-radius: 6px;
  font-size: 0.85rem;
  margin-bottom: 1rem;
}
.search-results {
  list-style: none;
  padding: 0;
  margin: 0 0 1rem;
  background: var(--mp-pastel);
  border-radius: 6px;
}
.search-results li a {
  display: block;
  padding: 0.45rem 0.65rem;
  font-size: 0.82rem;
  color: var(--mp-purple);
  text-decoration: none;
}
.nav-list { list-style: none; padding: 0; margin: 0; }
.nav-list li { margin-bottom: 0.25rem; }
.nav-list a {
  display: block;
  padding: 0.4rem 0.65rem;
  border-radius: 6px;
  text-decoration: none;
  font-size: 0.88rem;
  color: var(--mp-muted);
}
.nav-list a:hover { background: var(--mp-pastel); color: var(--mp-purple); }
.nav-list a.active {
  background: var(--mp-purple);
  color: #fff;
  font-weight: 600;
}
.content { min-width: 0; }
.content h1 { font-size: 2rem; margin-top: 0; color: var(--mp-purple); }
.content h2 { font-size: 1.45rem; color: var(--mp-purple); margin-top: 2rem; }
.content h3 { font-size: 1.15rem; color: var(--mp-ink); margin-top: 1.5rem; }
.content pre {
  background: #120d1a;
  color: #f5f3ff;
  padding: 1rem;
  border-radius: 8px;
  overflow-x: auto;
  font-size: 0.84rem;
}
.content code {
  font-family: "JetBrains Mono", ui-monospace, monospace;
  background: var(--mp-pastel);
  padding: 0.12rem 0.35rem;
  border-radius: 4px;
  font-size: 0.86em;
}
.content pre code { background: transparent; padding: 0; }
.table-wrap { overflow-x: auto; margin: 1.25rem 0; }
table { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
th, td { border: 1px solid var(--mp-border); padding: 0.55rem 0.75rem; text-align: left; }
th { background: var(--mp-pastel); color: var(--mp-purple); }
.card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 1rem;
  margin-top: 1.5rem;
}
.card {
  display: block;
  text-decoration: none;
  color: inherit;
  border: 1px solid var(--mp-border);
  border-radius: 10px;
  padding: 1.1rem;
  transition: border-color 0.15s, box-shadow 0.15s;
}
.card:hover { border-color: var(--mp-purple); box-shadow: 0 4px 12px rgba(44,31,109,0.08); }
.card h3 { margin: 0 0 0.4rem; color: var(--mp-purple); font-size: 1rem; }
.card p { margin: 0; font-size: 0.84rem; color: var(--mp-muted); }
.pager {
  display: flex;
  justify-content: space-between;
  margin-top: 2.5rem;
  padding-top: 1.25rem;
  border-top: 1px solid var(--mp-border);
}
.pager a { color: var(--mp-purple); text-decoration: none; font-weight: 600; font-size: 0.9rem; }
footer {
  text-align: center;
  padding: 1.5rem;
  font-size: 0.8rem;
  color: var(--mp-muted);
  background: var(--mp-pastel);
  border-top: 1px solid var(--mp-border);
  margin-top: 3rem;
}
@media (max-width: 820px) {
  .layout { grid-template-columns: 1fr; }
  .sidebar { position: static; border-right: none; border-bottom: 1px solid var(--mp-border); padding-bottom: 1rem; }
}
`;

const docsJs = `(() => {
  const input = document.getElementById('doc-search');
  const results = document.getElementById('doc-search-results');
  if (!input || !results) return;
  let index = [];
  fetch('./search-index.json').then(r => r.json()).then(d => { index = d; }).catch(() => {});
  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    results.innerHTML = '';
    if (q.length < 2) return;
    const hits = index.filter(p => (p.title + ' ' + p.searchText).toLowerCase().includes(q)).slice(0, 6);
    for (const h of hits) {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = './' + h.filename;
      a.textContent = h.title;
      li.appendChild(a);
      results.appendChild(li);
    }
  });
})();
`;

function renderShell(title, activeFilename, mainHtml) {
  const navItems = [
    `<li><a href="./index.html" class="${activeFilename === 'index.html' ? 'active' : ''}">Overview</a></li>`,
    ...pages.map(
      (p) =>
        `<li><a href="./${p.filename}" class="${activeFilename === p.filename ? 'active' : ''}">${escapeHtml(
          p.title
        )}</a></li>`
    ),
  ].join('\n');

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(title)} · MicroPasts Linked Art Generator Docs</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Public+Sans:wght@400;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" />
    <link rel="stylesheet" href="./docs.css" />
  </head>
  <body>
    <header class="topbar">
      <a class="brand" href="./index.html">
        <img src="../micropasts-logo.jpg" alt="MicroPasts" style="height:28px;width:28px;border-radius:6px;object-fit:cover;border:1px solid rgba(255,255,255,0.25);" />
        <span class="brand-badge">MicroPasts</span>
        <span>Linked Art Generator · Docs</span>
      </a>
      <div class="topbar-actions">
        <a href="../index.html">Open App &rarr;</a>
        <a href="https://github.com/MicroPasts" target="_blank" rel="noreferrer">GitHub</a>
      </div>
    </header>
    <div class="layout">
      <aside class="sidebar">
        <input id="doc-search" class="search-input" type="search" placeholder="Search documentation..." aria-label="Search documentation" />
        <ul id="doc-search-results" class="search-results"></ul>
        <nav><ul class="nav-list">${navItems}</ul></nav>
      </aside>
      <main class="content">
        ${mainHtml}
      </main>
    </div>
    <footer>
      <strong>MicroPasts</strong> · Linked Art Generator Documentation — generated automatically from <code>README.md</code>.
    </footer>
    <script src="./docs.js"></script>
  </body>
</html>
`;
}

// Write index.html
const cardsHtml = pages
  .map(
    (p) => `<a class="card" href="./${p.filename}">
      <h3>${escapeHtml(p.title)}</h3>
      <p>${escapeHtml(p.excerpt)}</p>
    </a>`
  )
  .join('\n');

const indexMain = `<h1>MicroPasts · Linked Art Generator</h1>
${markdownToHtml(introRaw)}
<h2>Documentation Sections</h2>
<div class="card-grid">${cardsHtml}</div>`;

fs.writeFileSync(path.join(guideDir, 'index.html'), renderShell('Overview', 'index.html', indexMain));

// Write individual section pages
pages.forEach((p, idx) => {
  const prev = idx > 0 ? pages[idx - 1] : null;
  const next = idx < pages.length - 1 ? pages[idx + 1] : null;
  const pager = `<nav class="pager">
    <span>${prev ? `<a href="./${prev.filename}">&larr; ${escapeHtml(prev.title)}</a>` : '<a href="./index.html">&larr; Overview</a>'}</span>
    <span>${next ? `<a href="./${next.filename}">${escapeHtml(next.title)} &rarr;</a>` : ''}</span>
  </nav>`;
  const main = `<h1>${escapeHtml(p.title)}</h1>\n${p.bodyHtml}\n${pager}`;
  fs.writeFileSync(path.join(guideDir, p.filename), renderShell(p.title, p.filename, main));
});

fs.writeFileSync(path.join(guideDir, 'docs.css'), docsCss);
fs.writeFileSync(path.join(guideDir, 'docs.js'), docsJs);
fs.writeFileSync(
  path.join(guideDir, 'search-index.json'),
  JSON.stringify(
    pages.map((p) => ({ title: p.title, filename: p.filename, searchText: p.searchText })),
    null,
    2
  )
);

console.log(`Generated ${pages.length + 1} MicroPasts documentation pages in docs/guide/`);
