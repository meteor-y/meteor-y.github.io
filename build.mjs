import { readFileSync, writeFileSync, cpSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { marked } from 'marked';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const read = file => readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
const p = JSON.parse(read('profile.json'));
const projects = JSON.parse(read('projects.json'));
const companion = read('cat.html');
const esc = s => String(s).replaceAll('&', '&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const github = 'https://github.com/' + encodeURIComponent(p.github);
const ghIcon = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .7a11.6 11.6 0 0 0-3.67 22.6c.58.1.79-.25.79-.56v-2.17c-3.22.7-3.9-1.37-3.9-1.37-.53-1.34-1.29-1.7-1.29-1.7-1.05-.72.08-.71.08-.71 1.16.08 1.78 1.2 1.78 1.2 1.03 1.77 2.71 1.26 3.37.97.1-.75.41-1.26.74-1.55-2.57-.29-5.28-1.29-5.28-5.73 0-1.27.45-2.3 1.19-3.11-.12-.3-.52-1.48.11-3.07 0 0 .97-.31 3.19 1.19a11.1 11.1 0 0 1 5.8 0c2.21-1.5 3.18-1.19 3.18-1.19.64 1.59.24 2.77.12 3.07.74.81 1.19 1.84 1.19 3.11 0 4.45-2.71 5.43-5.29 5.72.42.36.79 1.06.79 2.15v3.19c0 .31.21.67.8.56A11.6 11.6 0 0 0 12 .7Z"/></svg>`;
const ghLink = `<a class="icon" href="${github}" aria-label="GitHub 主页">${ghIcon}</a>`;
const mail = p.email ? `<a class="icon" href="mailto:${esc(p.email)}" aria-label="写邮件"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="2" y="4" width="20" height="16" rx="3"/><path d="m3 6 9 7 9-7"/></svg></a>` : '';
const trail = `<svg class="trail" viewBox="0 0 100 22" fill="none" aria-hidden="true"><path d="M1 20 C34 -6 61 30 99 1" stroke="currentColor" stroke-width="1.2"/></svg>`;

function page(title, body, home=false) {
  const base = home ? '' : '../';
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="${esc(p.intro)}">
<title>${esc(title)}</title>
<link rel="icon" href="${base}images/meteor.svg">
<link rel="stylesheet" href="${base}style.css">
<link rel="stylesheet" href="${base}cat.css">
</head>
<body>
<header><div class="top">
  <a class="wordmark" href="${base}index.html"><img src="${base}images/meteor.svg" width="69" height="34" alt="">${esc(p.name)}</a>
  <nav aria-label="主导航">
    <a href="${base}#projects">项目</a><a href="${base}#essays">随笔</a>${ghLink}
  </nav>
</div></header>
${body}
<script src="${base}cat.js"></script>
</body>
</html>`;
}

// Only the static output under dist is deployed.
rmSync('dist', {recursive:true, force:true});
mkdirSync('dist/essays', {recursive:true});
for (const file of ['images','style.css','flow.js','essays.js','cat.css','cat.js']) cpSync(file, 'dist/'+file, {recursive:true});
const supportCodes = readdirSync('images').filter(name => /^(wechat|alipay|support)\.(png|jpg|jpeg|webp)$/i.test(name));
if (supportCodes.length) {
  const images = supportCodes.map(name => {
    const label = /^wechat/i.test(name) ? '微信收款码' : /^alipay/i.test(name) ? '支付宝收款码' : '收款码';
    return `<img class="code" src="../images/${name}" alt="${label}">`;
  });
  mkdirSync('dist/support', {recursive:true});
  writeFileSync('dist/support/index.html', read('support.html').replace('<!-- payment -->', images.join('\n')));
}
const essaysPerPage = 1;
if (!Number.isInteger(essaysPerPage) || essaysPerPage < 1) throw Error('每页随笔数必须是正整数');
const essayAnchor = n => n === 1 ? 'essays' : 'essays-' + n;
const entries = [];
for (const file of readdirSync('essays').filter(f=>f.endsWith('.md')).sort().reverse()) {
  const [heading, ...lines] = read('essays/'+file).trim().split(/\r?\n/);
  if (!/^#\s+\S/.test(heading)) throw Error(file+' 的第一行应为 # 文章标题');
  const title = heading.slice(1).trim();
  const text = lines.join('\n').trim();
  const slug = file.slice(0,-3) + '.html';
  const label = esc(title) + trail;
  if (text) {
    const pageNumber = Math.floor(entries.length / essaysPerPage) + 1;
    const article = `<div class="reading-room">${companion}<main class="reader"><article><h1>${esc(title)}</h1>${marked.parse(text)}</article><a href="../index.html#${essayAnchor(pageNumber)}">返回随笔</a></main></div>`;
    writeFileSync('dist/essays/'+slug, page(title+' · '+p.name, article));
    entries.push(`<a class="essay" href="essays/${encodeURIComponent(slug)}">${label}</a>`);
  } else {
    entries.push(`<div class="essay">${label}</div>`);
  }
}
const rows = projects.map(item=>{
  const link = new URL(item.url);
  if (link.protocol !== 'https:') throw Error('请使用 HTTPS 项目链接');
  return `<li><a href="${esc(link.href)}" class="row">
  <span class="name">${esc(item.name)}</span>
  <span class="desc">${esc(item.description)}</span>
  <span class="tech">${esc(item.tech)}</span></a></li>`;
}).join('\n');
const home = `<div class="scene">
<canvas id="sky" aria-hidden="true"></canvas>
<img id="onion" src="images/onion.svg" alt="" width="38" height="44" hidden>
<main>
  <aside>
    <div class="profile">
    <button type="button" class="avatar-touch" aria-label="点一下头像，给星团送花" title="给星团送花"><img id="avatar" src="${esc(p.avatar)}" alt="${esc(p.name)} 的头像" width="180" height="180"></button>
    <div class="identity">
      <div class="signature">${esc(p.name)}</div>
      <a class="handle" href="${github}">@${esc(p.github)}</a>
      <div class="actions">${ghLink}${mail}
        <button type="button" id="motion" class="icon" aria-label="暂停流星动画" title="暂停流星动画" hidden>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path class="pause" d="M9.5 9v6m5-6v6"/><path class="play" d="M10 8.5v7l5.5-3.5Z"/></svg>
        </button>
      </div>
    </div>
    <div class="interests">${p.interests.map(esc).join('<span>·</span>')}</div>
    </div>
    ${companion}
  </aside>
  <div class="content">
    <div class="intro"><h1>${esc(p.greeting)}</h1><p>${esc(p.intro)}</p></div>
    <section id="projects">
      <h2>项目</h2>
      <ul>${rows}</ul>
    </section>
    <section id="essays">
      <h2>随笔</h2>
      <hr>
      <nav class="pager" aria-label="随笔分页" hidden>
        <div class="pager-controls">
          <button type="button" class="prev">上一页</button>
          <div class="numbers"></div>
          <button type="button" class="next">下一页</button>
        </div>
        <div class="pager-info">
          <span class="total"></span>
          <form class="jump" novalidate>
            <label>跳至 <input aria-label="跳至第几页" type="number" min="1" step="1" inputmode="numeric" enterkeyhint="go"> 页</label>
          </form>
        </div>
      </nav>
      <div class="essay-list" data-page-size="${essaysPerPage}" aria-live="polite" aria-atomic="true">
        ${entries.join('\n') || '<p>暂无随笔</p>'}
      </div>
    </section>
  </div>
</main>
</div>
<script src="essays.js"></script>
<script src="flow.js"></script>`;
writeFileSync('dist/index.html',page(p.name,home,true));
