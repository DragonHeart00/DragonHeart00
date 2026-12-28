// Draws the pictures for the profile page. No packages needed.
//   GITHUB_TOKEN=… node scripts/build.mjs           fetches fresh numbers, writes dist/*.svg and assets/header.svg
//   node scripts/build.mjs calendar.json langs.json the same from saved answers
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const LOGIN = 'DragonHeart00';
const C = { bg: '#0b1123', line: '#25304f', text: '#edf1fb', soft: '#a9b5d0', blue: '#8fb0ff', warm: '#ffb48f' };
// Quiet to busy: one blue, from dark to light. The single busiest day gets the warm colour.
const RAMP = ['#18223f', '#2c468c', '#4468c9', '#6d93f5', '#a9c4ff'];
const SANS = `-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif`;
const MONO = `ui-monospace,SFMono-Regular,Menlo,Consolas,monospace`;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const num = (n) => n.toLocaleString('en-US');
const day = (d) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-US', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const month = (d) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
const shade = (hex, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
const svg = (w, h, title, css, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title><style>text{font-family:${SANS};fill:${C.text}}.s{fill:${C.soft}}${css}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>${body}</svg>\n`;
const panel = (w, h) => `<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="16" fill="${C.bg}" stroke="${C.line}"/>`;

async function ask(query) {
  const r = await fetch('https://api.github.com/graphql', { method: 'POST', headers: { authorization: `bearer ${process.env.GITHUB_TOKEN}`, 'content-type': 'application/json' }, body: JSON.stringify({ query }) });
  const j = await r.json();
  if (!r.ok || j.errors) throw new Error(JSON.stringify(j.errors ?? j));
  return j;
}
const [calFile, langFile] = process.argv.slice(2);
const cal = (calFile ? JSON.parse(readFileSync(calFile, 'utf8')) : await ask(`{user(login:"${LOGIN}"){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}}}`)).data.user.contributionsCollection.contributionCalendar;
const repos = (langFile ? JSON.parse(readFileSync(langFile, 'utf8')) : await ask(`{user(login:"${LOGIN}"){repositories(first:100,ownerAffiliations:OWNER,isFork:false,privacy:PUBLIC){nodes{languages(first:10,orderBy:{field:SIZE,direction:DESC}){nodes{name}}}}}}`)).data.user.repositories.nodes;

const days = cal.weeks.flatMap((w) => w.contributionDays);
const max = Math.max(1, ...days.map((d) => d.contributionCount));
const best = days.find((d) => d.contributionCount === max);
const active = days.filter((d) => d.contributionCount).length;
let run = 0, streak = 0;
for (const d of days) { run = d.contributionCount ? run + 1 : 0; streak = Math.max(streak, run); }
const busy = days.map((d) => d.contributionCount).filter(Boolean).sort((a, b) => a - b);
const cut = [0.25, 0.5, 0.75].map((q) => busy[Math.floor(q * busy.length)] ?? 1);
const level = (n) => (n ? 1 + cut.filter((c) => n > c).length : 0);
const plural = (n, w) => `${num(n)} ${w}${n === 1 ? '' : 's'}`;

function header() {
  const W = 900, H = 350, rays = [];
  for (let i = 0; i < 46; i++) {
    const x = -20 + i * 21, base = 205 + 46 * Math.sin(i * 0.31) + 16 * Math.sin(i * 0.83), tall = 130 + 70 * Math.abs(Math.sin(i * 1.7));
    rays.push(`<rect x="${x}" y="${(base - tall).toFixed(0)}" width="${13 + (i * 7) % 12}" height="${tall.toFixed(0)}" fill="url(#ray)" opacity="${(0.3 + 0.45 * Math.abs(Math.sin(i * 0.47 + 0.6))).toFixed(2)}" style="animation:sway ${6 + (i * 5) % 7}s ease-in-out ${-(i * 3) % 9}s infinite alternate"/>`);
  }
  const stars = Array.from({ length: 34 }, (_, i) => `<circle cx="${(i * 173.7) % 900 | 0}" cy="${(i * 67.3) % 150 | 0}" r="${0.6 + (i % 3) * 0.35}" fill="#dfe8ff" opacity=".55"/>`).join('');
  const rows = [['cmd', 'whoami'], ['out', 'Dragon Of North'], ['cmd', 'git log --oneline'], ['2025', 'Applikationsspecialist', 'Københavns Universitet'], ['2024', 'Coder-AI Training', 'Outlier'], ['2023', 'React Native udvikler', 'TG Iværksætteri']];
  let y = 100, t = 0.5;
  const term = rows.map(([k, a, b]) => {
    const at = `class="m" style="animation:on .01s ${(t += k === 'cmd' ? 0.7 : 0.25).toFixed(2)}s both"`;
    const top = y; y += b ? 39 : 25;
    if (k === 'cmd') return `<g ${at}><text class="m" x="536" y="${top}" fill="${C.warm}" style="fill:${C.warm}">❯</text><text class="m" x="556" y="${top}">${a}</text></g>`;
    if (k === 'out') return `<text ${at.replace('class="m"', 'class="m s"')} x="556" y="${top}">${a}</text>`;
    return `<g ${at}><text class="m" x="536" y="${top}" style="fill:${C.blue}">${k}</text><text class="m" x="584" y="${top}">${a}</text><text class="m s" x="584" y="${top + 17}">${b}</text></g>`;
  }).join('');
  return svg(W, H, 'Sulaiman Kasas, Software Engineer in Copenhagen', `.m{font:13.5px ${MONO}}@keyframes on{from{opacity:0}}@keyframes sway{from{transform:translateX(-14px);opacity:.12}}@keyframes blink{50%{opacity:0}}`, `
<defs><clipPath id="c"><rect width="${W}" height="${H}" rx="18"/></clipPath>
<linearGradient id="sky" x2="0" y2="1"><stop stop-color="#080d1b"/><stop offset=".6" stop-color="#16214a"/><stop offset="1" stop-color="#4a3a5e"/></linearGradient>
<radialGradient id="sun" cx=".62" cy="1.12" r=".62"><stop stop-color="#ff9a6b" stop-opacity=".85"/><stop offset=".5" stop-color="#e07a86" stop-opacity=".32"/><stop offset="1" stop-color="#e07a86" stop-opacity="0"/></radialGradient>
<linearGradient id="ray" x2="0" y2="1"><stop stop-color="#3f74ff" stop-opacity="0"/><stop offset=".72" stop-color="#4b82ff"/><stop offset=".95" stop-color="#b09bff"/><stop offset="1" stop-color="#b09bff" stop-opacity="0"/></linearGradient>
<filter id="soft" x="-10%" y="-20%" width="120%" height="140%"><feGaussianBlur stdDeviation="9 7"/></filter></defs>
<g clip-path="url(#c)"><rect width="${W}" height="${H}" fill="url(#sky)"/>${stars}<g filter="url(#soft)">${rays.join('')}</g><rect width="${W}" height="${H}" fill="url(#sun)"/></g>
<text x="44" y="150" font-size="60" font-weight="700" letter-spacing="-2.4">Sulaiman</text><text x="44" y="210" font-size="60" font-weight="700" letter-spacing="-2.4">Kasas</text>
<text x="46" y="252" font-size="23" font-weight="500" style="fill:${C.warm}">Software Engineer</text><text x="46" y="280" font-size="15.5" style="fill:#d5def3">Copenhagen, Denmark</text>
<rect x="512" y="36" width="352" height="278" rx="14" fill="#0a1020" fill-opacity=".84" stroke="#a0b9ff" stroke-opacity=".2"/><path d="M512 74H864" stroke="#a0b9ff" stroke-opacity=".17"/>
<circle cx="534" cy="55" r="5" fill="${C.warm}"/><circle cx="551" cy="55" r="5" fill="#3a4668"/><circle cx="568" cy="55" r="5" fill="#3a4668"/><text class="m s" x="588" y="59.5" style="font-size:12px">sulaiman@kasas: ~</text>
${term}<rect x="536" y="${y - 10}" width="8" height="15" fill="${C.warm}" style="animation:blink 1.1s steps(1) infinite"/>`);
}

function city() {
  const W = 900, H = 480, ax = 12.6, ay = 5, ox = 126, oy = 128, tall = 118;
  const at = (w, d) => [ox + (w - d) * ax, oy + (w + d) * ay];
  const p = (...pts) => pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const g = 0.09, seen = new Set(), labels = [], blocks = [];
  let flag = '';
  cal.weeks.forEach((week, w) => {
    const m = month(week.contributionDays[0].date);
    if (!seen.has(m) || (w > 45 && !labels.some(([n, x]) => n === m && x > 45))) { if (!seen.has(m) || w - labels.findLast(([n]) => n === m)[1] > 40) labels.push([m, w]); seen.add(m); }
    const cells = week.contributionDays.map((d) => {
      const wd = new Date(`${d.date}T00:00:00Z`).getUTCDay(), n = d.contributionCount, h = n ? 3 + (n / max) * tall : 0;
      const col = d === best && n ? C.warm : RAMP[level(n)];
      const [a, b, c, e] = [at(w + g, wd + g), at(w + 1 - g, wd + g), at(w + 1 - g, wd + 1 - g), at(w + g, wd + 1 - g)];
      const up = ([x, y]) => [x, y - h];
      if (d === best && n) { const [x, y] = up(a); flag = `<path d="M${x} ${y - 4}v-20" stroke="${C.warm}" stroke-width="1.5"/><text x="${x}" y="${y - 47}" text-anchor="middle" font-size="15" font-weight="600">${num(n)} in one day</text><text class="s" x="${x}" y="${y - 30}" text-anchor="middle" font-size="13">${day(d.date)}</text>`; }
      return (h ? `<polygon points="${p(up(e), up(c), c, e)}" fill="${shade(col, 0.5)}"/><polygon points="${p(up(c), up(b), b, c)}" fill="${shade(col, 0.7)}"/>` : '') + `<polygon points="${p(up(a), up(b), up(c), up(e))}" fill="${col}"/>`;
    }).join('');
    blocks.push(`<g style="animation:up .7s cubic-bezier(.2,.8,.2,1) ${(w * 0.022).toFixed(2)}s both">${cells}</g>`);
  });
  const names = labels.filter(([, w], i) => i === labels.length - 1 || labels[i + 1][1] - w > 2).map(([m, w]) => { const [x, y] = at(w + 0.5, 7.4); return `<text class="s" x="${(x - 4).toFixed(0)}" y="${(y + 15).toFixed(0)}" font-size="12.5" text-anchor="middle">${m}</text>`; }).join('');
  const stat = (x, v, l) => `<text x="${x}" y="418" font-size="27" font-weight="650" letter-spacing="-.5">${v}</text><text class="s" x="${x}" y="441" font-size="14">${l}</text>`;
  return svg(W, H, `${plural(cal.totalContributions, 'contribution')} in the last year, drawn as a city. Busiest day: ${day(best.date)} with ${max}. Longest streak: ${plural(streak, 'day')}.`, `@keyframes up{from{opacity:0;transform:translateY(16px)}}`,
    `${panel(W, H)}<text x="860" y="82" text-anchor="end" font-size="50" font-weight="700" letter-spacing="-1.8">${num(cal.totalContributions)}</text><text class="s" x="860" y="108" text-anchor="end" font-size="15.5">contributions in the last year</text>${blocks.join('')}${names}<g style="animation:up .6s 1.5s both">${flag}</g>${stat(40, plural(streak, 'day'), 'longest streak')}${stat(190, plural(active, 'day'), 'with activity')}`);
}

function weekly() {
  const W = 900, H = 270, L = 40, R = 860, T = 84, B = 226;
  const v = cal.weeks.map((w) => w.contributionDays.reduce((s, d) => s + d.contributionCount, 0)), top = Math.max(1, ...v), k = v.indexOf(top);
  const x = (i) => L + (i / (v.length - 1)) * (R - L), y = (n) => B - (n / top) * (B - T);
  const line = v.map((n, i) => { if (!i) return `M${x(0)} ${y(n).toFixed(1)}`; const m = ((x(i - 1) + x(i)) / 2).toFixed(1); return `C${m} ${y(v[i - 1]).toFixed(1)} ${m} ${y(n).toFixed(1)} ${x(i).toFixed(1)} ${y(n).toFixed(1)}`; }).join('');
  const step = [100, 200, 250, 500, 1000, 50, 20, 10, 5, 2, 1].filter((s) => top / s >= 2 && top / s <= 4.5)[0] ?? Math.max(1, Math.round(top / 3));
  let grid = '';
  for (let n = step; n <= top; n += step) grid += `<path d="M${L} ${y(n).toFixed(1)}H${R}" stroke="${C.line}"/><text class="s" x="${L}" y="${(y(n) - 5).toFixed(1)}" font-size="12">${num(n)}</text>`;
  let prev = '', lastX = -99;
  const months = cal.weeks.map((w, i) => { const m = month(w.contributionDays[0].date); if (m === prev) return ''; prev = m; if (x(i) - lastX < 40 || x(i) > R - 20) return ''; lastX = x(i); return `<text class="s" x="${x(i).toFixed(0)}" y="${B + 22}" font-size="12.5">${m}</text>`; }).join('');
  const side = x(k) > 700 ? ['end', -12] : ['start', 12];
  return svg(W, H, `Contributions per week. The busiest week had ${top}.`, `.l{stroke-dasharray:1;animation:draw 2s ease-out both}@keyframes draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}@keyframes on{from{opacity:0}}`,
    `<defs><linearGradient id="f" x2="0" y2="1"><stop stop-color="${C.blue}" stop-opacity=".34"/><stop offset="1" stop-color="${C.blue}" stop-opacity="0"/></linearGradient></defs>${panel(W, H)}<text x="${L}" y="44" font-size="18" font-weight="600">Contributions per week</text>${grid}<path d="M${L} ${B}H${R}" stroke="#3a4668"/>
<path d="${line}L${R} ${B}L${L} ${B}Z" fill="url(#f)" style="animation:on 1s 1s both"/><path class="l" pathLength="1" d="${line}" fill="none" stroke="${C.blue}" stroke-width="2.5" stroke-linejoin="round"/>
<g style="animation:on .4s 1.6s both"><circle cx="${x(k).toFixed(1)}" cy="${y(top)}" r="5" fill="${C.warm}" stroke="${C.bg}" stroke-width="2"/><text x="${(x(k) + side[1]).toFixed(1)}" y="${y(top) + 1}" text-anchor="${side[0]}" font-size="14" font-weight="600">${num(top)}, the busiest week</text></g>${months}`);
}

function languages() {
  const skip = new Set(['Makefile', 'CMake', 'Dockerfile', 'Batchfile', 'Shell', 'Hack', 'Procfile']);
  const count = {};
  for (const r of repos) for (const l of r.languages.nodes) if (!skip.has(l.name)) count[l.name] = (count[l.name] ?? 0) + 1;
  const list = Object.entries(count).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 10);
  const W = 900, H = 74 + Math.ceil(list.length / 2) * 36 + 18, top = list[0]?.[1] ?? 1, half = Math.ceil(list.length / 2);
  const bars = list.map(([name, n], i) => {
    const X = i < half ? 40 : 470, y = 74 + (i % half) * 36, w = Math.max(8, (n / top) * 230);
    return `<text x="${X}" y="${y + 15}" font-size="14.5">${esc(name)}</text><path d="M${X + 130} ${y + 3}h${(w - 4).toFixed(1)}a4 4 0 0 1 4 4v6a4 4 0 0 1 -4 4h-${(w - 4).toFixed(1)}z" fill="${RAMP[3]}" style="transform-origin:${X + 130}px 0;animation:grow .8s cubic-bezier(.2,.8,.2,1) ${(i * 0.06).toFixed(2)}s both"/><text class="s" x="${(X + 130 + w + 9).toFixed(1)}" y="${y + 15}" font-size="14">${n}</text>`;
  }).join('');
  return svg(W, H, `Languages by number of public repositories: ${list.map(([n, c]) => `${n} ${c}`).join(', ')}.`, `@keyframes grow{from{transform:scaleX(0)}}`, `${panel(W, H)}<text x="40" y="44" font-size="18" font-weight="600">Languages</text><text class="s" x="860" y="44" text-anchor="end" font-size="14">public repositories that use each one</text>${bars}`);
}

mkdirSync('dist', { recursive: true }); mkdirSync('assets', { recursive: true });
writeFileSync('assets/header.svg', header());
for (const [n, f] of Object.entries({ city, weekly, languages })) writeFileSync(`dist/${n}.svg`, f());
