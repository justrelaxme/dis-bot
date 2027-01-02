import { escape } from '../render.js';

export interface RusKingdomsArtifactInfo {
  readonly id: 'client-pack' | 'mod-jar' | 'rust-server';
  readonly title: string;
  readonly badge: string;
  readonly fileName: string;
  readonly downloadUrl: string;
  readonly contentType: string;
  readonly version: string;
  readonly available: boolean;
  readonly sizeBytes: number;
  readonly sizeLabel: string;
  readonly sha256: string;
  readonly requirements: string;
}

export interface RusKingdomsPageData {
  readonly version: string;
  readonly clientPack: RusKingdomsArtifactInfo;
  readonly modJar: RusKingdomsArtifactInfo;
  readonly rustServer: RusKingdomsArtifactInfo;
  readonly mcAddress: string;
  readonly publicBaseUrl: string | null;
}

const VEHICLES_LIST: readonly { name: string; domain: string; speed: string; price: string; armed: boolean }[] = [
  { name: 'Аурус Сенат VIP', domain: 'Авто', speed: '174 км/ч', price: '8 000 ₽', armed: false },
  { name: 'Гелендваген Люкс', domain: 'Внедорожник', speed: '150 км/ч', price: '6 000 ₽', armed: false },
  { name: 'Спорткар Маруся GT', domain: 'Суперкар', speed: '234 км/ч', price: '12 000 ₽', armed: false },
  { name: 'Броневик «Тигр»', domain: 'Броня', speed: '138 км/ч', price: '7 500 ₽', armed: true },
  { name: 'Мега-яхта «Олигарх»', domain: 'Яхта', speed: '162 км/ч', price: '18 000 ₽', armed: false },
  { name: 'Катер «Метеор»', domain: 'Речной флот', speed: '198 км/ч', price: '9 500 ₽', armed: true },
  { name: 'Вертолёт «Ансат VIP»', domain: 'Вертолёт', speed: '216 км/ч', price: '22 000 ₽', armed: false },
  { name: 'Ударный Ка-52', domain: 'Боевой VTOL', speed: '228 км/ч', price: '28 000 ₽', armed: true },
  { name: 'Бизнес-джет VIP', domain: 'Авиация', speed: '342 км/ч', price: '35 000 ₽', armed: false },
  { name: 'Истребитель Су-57', domain: 'Сверхзвук', speed: '402 км/ч', price: '45 000 ₽', armed: true },
];

const CAPITALS_LIST: readonly {
  name: string;
  color: string;
  currency: string;
  regime: string;
  landmarks: string;
}[] = [
  {
    name: 'Москва',
    color: '#C8102E',
    currency: 'Московский рубль (₽М)',
    regime: 'Монархия / Царство',
    landmarks: 'Треугольный Кремль, Спасская башня, Василий Блаженный, ГУМ, Москва-Сити, Зарядье, космодром «Восток»',
  },
  {
    name: 'Казань',
    color: '#00A859',
    currency: 'Казанский алтын (АК)',
    regime: 'Торговая гильдия',
    landmarks: 'Белокаменный Кремль на холме, Кул-Шариф, падающая Сююмбике, Дворец Земледельцев, Чаша, мост Миллениум',
  },
  {
    name: 'Сургут',
    color: '#2563EB',
    currency: 'Югорский нефтерубль (₽Н)',
    regime: 'Федеративная республика',
    landmarks: 'Югорский вантовый мост, нефтекачалки и буровая, Сургутская ГРЭС, Преображенский собор, Старый Сургут',
  },
  {
    name: 'Новосибирск',
    color: '#7C3AED',
    currency: 'Сибирский рубль (₽С)',
    regime: 'Технократия',
    landmarks: 'НОВАТ с серебряным куполом, красный Бугринский мост, Академгородок и башни «Гуси», вокзал-Главный',
  },
  {
    name: 'Красноярск',
    color: '#0D9488',
    currency: 'Енисейский золотой (ЗЕ)',
    regime: 'Вече / Парламент',
    landmarks: 'Коммунальный мост через о. Отдыха, Красноярская ГЭС, скалы «Столбы», часовня Параскевы, Биг-Бен',
  },
];

function renderArtifactCard(a: RusKingdomsArtifactInfo, primary: boolean): string {
  const shortHash = `${a.sha256.slice(0, 12)}…${a.sha256.slice(-8)}`;
  return `<article class="rk-dl-card${primary ? ' rk-dl-primary' : ''}">
    <div class="rk-dl-top">
      <span class="rk-badge">${escape(a.badge)}</span>
      <span class="rk-size">${escape(a.sizeLabel)}</span>
    </div>
    <h3>${escape(a.title)}</h3>
    <p class="rk-req">${escape(a.requirements)}</p>
    <div class="rk-hash">SHA-256: <code>${escape(shortHash)}</code></div>
    <a class="rk-btn${primary ? ' rk-btn-pri' : ''}${a.available ? '' : ' rk-disabled'}" href="${escape(a.downloadUrl)}" download="${escape(a.fileName)}">
      ${a.available ? `⬇ Скачать ${escape(a.fileName)}` : 'Сборка не приложена'}
    </a>
  </article>`;
}

export function renderRusKingdomsPage(data: RusKingdomsPageData): string {
  const capitalsHtml = CAPITALS_LIST.map(
    (c) => `<div class="rk-cap-card" style="--cap:${c.color}">
      <div class="rk-cap-head">
        <span class="rk-dot"></span>
        <strong>${escape(c.name)}</strong>
        <span class="rk-cap-reg">${escape(c.regime)}</span>
      </div>
      <div class="rk-cap-cur">Валюта: ${escape(c.currency)}</div>
      <p>${escape(c.landmarks)}</p>
    </div>`,
  ).join('');

  const vehiclesHtml = VEHICLES_LIST.map(
    (v) => `<div class="rk-veh">
      <div class="rk-veh-top">
        <strong>${escape(v.name)}</strong>
        <span class="rk-veh-tag${v.armed ? ' rk-armed' : ''}">${v.armed ? '⚔ ' : ''}${escape(v.domain)}</span>
      </div>
      <div class="rk-veh-meta">
        <span>${escape(v.speed)}</span>
        <span>${escape(v.price)}</span>
      </div>
    </div>`,
  ).join('');

  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<title>Королевства Руси v${escape(data.version)} — Minecraft 1.20.1 + HOI4 + Mount &amp; Blade + Космос</title>
<meta name="description" content="Гранд-стратегия в Minecraft 1.20.1 Fabric: 5 реальных столиц и 25 сёл России, HOI4, Mount &amp; Blade, 10 видов 3D-транспорта, космос, звездолёты и быстрый Rust сервер-бот.">
<meta name="theme-color" content="#050812">
<style>
:root{--bg:#050812;--panel:rgba(13,19,35,.82);--line:rgba(255,255,255,.09);--ink:#f1f5fc;--muted:#94a3b8;--gold:#f59e0b;--red:#e11d48;--cyan:#38bdf8;--green:#22c55e;--mono:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
*{box-sizing:border-box}
body{margin:0;background:radial-gradient(ellipse 80% 50% at 50% -10%,rgba(225,29,72,.16),transparent 60%),radial-gradient(ellipse 60% 40% at 85% 15%,rgba(56,189,248,.12),transparent 55%),var(--bg);color:var(--ink);font-family:Inter,system-ui,-apple-system,Segoe UI,sans-serif;line-height:1.5}
.topbar{position:sticky;top:0;z-index:20;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:12px clamp(16px,4vw,40px);background:rgba(5,8,18,.84);backdrop-filter:blur(16px);border-bottom:1px solid var(--line)}
.nav{display:flex;gap:8px;flex-wrap:wrap}
.chip{padding:6px 12px;border-radius:999px;border:1px solid var(--line);color:var(--muted);text-decoration:none;font-size:12px;font-family:var(--mono)}
.chip:hover{color:var(--ink);border-color:rgba(255,255,255,.22)}
.chip.on{background:var(--gold);color:#090d16;border-color:var(--gold);font-weight:700}
.wrap{max-width:1180px;margin:0 auto;padding:32px clamp(16px,4vw,32px) 64px}
.hero{padding:28px;border-radius:20px;border:1px solid var(--line);background:linear-gradient(135deg,rgba(200,16,46,.16),rgba(13,19,35,.9) 48%,rgba(14,165,233,.14));margin-bottom:24px}
.eyebrow{display:inline-flex;align-items:center;gap:8px;font-family:var(--mono);font-size:12px;color:var(--gold);text-transform:uppercase;letter-spacing:.08em}
.live-pill{display:inline-flex;align-items:center;gap:6px;padding:3px 10px;border-radius:999px;background:rgba(34,197,94,.14);border:1px solid rgba(34,197,94,.35);color:#86efac;font-size:11px;font-family:var(--mono)}
.hero h1{margin:10px 0 8px;font-size:clamp(28px,4.5vw,44px);line-height:1.08;letter-spacing:-.03em}
.hero p{margin:0 0 18px;color:var(--muted);max-width:820px;font-size:15px}
.hero-actions{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.ip-box{display:inline-flex;align-items:center;gap:8px;padding:10px 14px;border-radius:12px;background:rgba(5,8,18,.75);border:1px solid var(--line);font-family:var(--mono);font-size:13px}
.ip-copy{padding:5px 10px;border-radius:8px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.06);color:var(--ink);cursor:pointer;font-size:12px}
.ip-copy:hover{background:rgba(255,255,255,.14)}
.grid-3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin-bottom:26px}
@media(max-width:900px){.grid-3{grid-template-columns:1fr}}
.rk-dl-card{display:flex;flex-direction:column;padding:18px;border-radius:16px;border:1px solid var(--line);background:var(--panel)}
.rk-dl-primary{border-color:rgba(245,158,11,.5);box-shadow:0 0 32px rgba(245,158,11,.12)}
.rk-dl-top{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;font-family:var(--mono);font-size:11px}
.rk-badge{color:var(--cyan)}
.rk-size{color:var(--gold);font-weight:700}
.rk-dl-card h3{margin:0 0 6px;font-size:17px}
.rk-req{margin:0 0 10px;color:var(--muted);font-size:13px;flex:1}
.rk-hash{font-family:var(--mono);font-size:11px;color:#64748b;margin-bottom:12px}
.rk-btn{display:inline-flex;justify-content:center;align-items:center;gap:8px;padding:11px 16px;border-radius:11px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.06);color:var(--ink);text-decoration:none;font-weight:700;font-size:13px}
.rk-btn:hover{background:rgba(255,255,255,.13)}
.rk-btn-pri{background:linear-gradient(135deg,#f59e0b,#ea580c);border-color:transparent;color:#080c14}
.rk-btn-pri:hover{filter:brightness(1.08)}
.rk-disabled{opacity:.45;pointer-events:none}
.sec{margin-bottom:26px;padding:22px;border-radius:18px;border:1px solid var(--line);background:var(--panel)}
.sec-head{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:14px}
.sec h2{margin:0;font-size:20px}
.tabs{display:flex;gap:8px}
.tab-btn{padding:7px 14px;border-radius:10px;border:1px solid var(--line);background:transparent;color:var(--muted);cursor:pointer;font-weight:600;font-size:13px}
.tab-btn.on{background:var(--cyan);color:#05101d;border-color:var(--cyan)}
.canvas-box{position:relative;border-radius:14px;overflow:hidden;border:1px solid var(--line);background:#07111f}
canvas{display:block;width:100%;height:360px}
.cap-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px}
.rk-cap-card{padding:14px;border-radius:14px;border:1px solid var(--line);border-top:3px solid var(--cap);background:rgba(5,8,18,.6)}
.rk-cap-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px}
.rk-dot{width:10px;height:10px;border-radius:50%;background:var(--cap)}
.rk-cap-reg{font-size:11px;color:var(--muted);font-family:var(--mono)}
.rk-cap-cur{font-size:12px;color:var(--gold);margin-bottom:6px;font-family:var(--mono)}
.rk-cap-card p{margin:0;font-size:12.5px;color:var(--muted)}
.veh-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px}
.rk-veh{padding:12px;border-radius:12px;border:1px solid var(--line);background:rgba(5,8,18,.58)}
.rk-veh-top{display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;font-size:13px}
.rk-veh-tag{font-size:10.5px;font-family:var(--mono);padding:2px 7px;border-radius:999px;background:rgba(56,189,248,.14);color:#7dd3fc}
.rk-veh-tag.rk-armed{background:rgba(225,29,72,.18);color:#fda4af}
.rk-veh-meta{display:flex;justify-content:space-between;font-family:var(--mono);font-size:12px;color:var(--muted)}
.steps{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px}
.step{padding:14px;border-radius:14px;border:1px solid var(--line);background:rgba(5,8,18,.55)}
.step b{display:block;color:var(--gold);margin-bottom:4px;font-size:14px}
.step p{margin:0;font-size:13px;color:var(--muted)}
.keys{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}
.kbadge{padding:6px 10px;border-radius:9px;border:1px solid var(--line);background:rgba(255,255,255,.04);font-family:var(--mono);font-size:12px}
.kbadge kbd{color:var(--gold);font-weight:700}
</style>
</head>
<body>
<header class="topbar">
  <div class="nav">
    <a class="chip" href="/">← Главная</a>
    <a class="chip" href="/apps">Софт</a>
    <a class="chip on" href="/ruskingdoms">Королевства Руси</a>
  </div>
  <span id="livePill" class="live-pill">MC 1.20.1 Fabric · v${escape(data.version)}</span>
</header>

<main class="wrap">
  <section class="hero">
    <div class="eyebrow">Minecraft 1.20.1 Fabric · HOI4 + Mount &amp; Blade + Космос · Кооп-фракции</div>
    <h1>Королевства Руси v${escape(data.version)}</h1>
    <p>5 детализированных столиц России по реальной географии (Москва, Казань, Сургут, Новосибирск, Красноярск) + 25 окружающих городов и сёл, кооперативные фракции для нескольких игроков, политика и 6 валют с ЦБ, 21 фокус HOI4, отряды и осады Mount &amp; Blade, 10 видов 3D-транспорта, отдельное измерение Космоса и пилотируемые звездолёты.</p>
    <div class="hero-actions">
      <a class="rk-btn rk-btn-pri${data.clientPack.available ? '' : ' rk-disabled'}" href="${escape(data.clientPack.downloadUrl)}" download="${escape(data.clientPack.fileName)}">⬇ Скачать клиент и установить за 1 клик (${escape(data.clientPack.sizeLabel)})</a>
      <div class="ip-box">
        <span>Сервер MC:</span>
        <strong id="mcAddr">${escape(data.mcAddress)}</strong>
        <button type="button" class="ip-copy" id="copyIpBtn">Копировать</button>
      </div>
    </div>
  </section>

  <section class="grid-3">
    ${renderArtifactCard(data.clientPack, true)}
    ${renderArtifactCard(data.modJar, false)}
    ${renderArtifactCard(data.rustServer, false)}
  </section>

  <section class="sec">
    <div class="sec-head">
      <h2>Интерактивная карта кампании (30 поселений и 8 звёздных систем)</h2>
      <div class="tabs">
        <button type="button" class="tab-btn on" data-map-mode="russia">Карта России (30 городов)</button>
        <button type="button" class="tab-btn" data-map-mode="galaxy">Галактика (8 систем)</button>
      </div>
    </div>
    <div class="canvas-box">
      <canvas id="rkMap" width="1120" height="360"></canvas>
    </div>
    <div class="keys">
      <span class="kbadge"><kbd>K</kbd> Карта России</span>
      <span class="kbadge"><kbd>J</kbd> Совет / HOI4 / ЦБ / Политика</span>
      <span class="kbadge"><kbd>M</kbd> Галактическая карта</span>
      <span class="kbadge"><kbd>V</kbd> Автосалон, авиация и верфь</span>
      <span class="kbadge"><kbd>F6–F8</kbd> Приказы дружине M&amp;B</span>
      <span class="kbadge"><kbd>R</kbd> Форсаж · <kbd>G</kbd> Автопилот к городу</span>
    </div>
  </section>

  <section class="sec">
    <div class="sec-head"><h2>5 Королевств и Столиц (реальная архитектура)</h2></div>
    <div class="cap-grid">${capitalsHtml}</div>
  </section>

  <section class="sec">
    <div class="sec-head"><h2>10 видов 3D-транспорта (заправка нефтью, автопилот, форсаж)</h2></div>
    <div class="veh-grid">${vehiclesHtml}</div>
  </section>

  <section class="sec">
    <div class="sec-head"><h2>Как быстро запустить и играть</h2></div>
    <div class="steps">
      <div class="step"><b>1. Скачай клиентский пакет</b><p>Нажми кнопку «Скачать клиент и установить за 1 клик», распакуй ZIP и запусти <code>install_client.bat</code>.</p></div>
      <div class="step"><b>2. Автоустановка Fabric 1.20.1</b><p>Скрипт сам найдёт Java 17, установит Fabric Loader + Fabric API, положит мод в <code>mods</code> и добавит сервер.</p></div>
      <div class="step"><b>3. Врывайся в игру</b><p>Запусти профиль <code>fabric-loader-1.20.1</code>, пропиши <code>/rus give</code> и <code>/rus build moscow</code> (или зайди на сервер)!</p></div>
    </div>
  </section>
</main>

<script>
(() => {
  const copyBtn = document.getElementById('copyIpBtn');
  const mcAddr = document.getElementById('mcAddr');
  if (copyBtn && mcAddr) {
    copyBtn.addEventListener('click', () => {
      navigator.clipboard?.writeText(mcAddr.textContent || '').then(() => {
        copyBtn.textContent = 'Скопировано!';
        setTimeout(() => { copyBtn.textContent = 'Копировать'; }, 1800);
      }).catch(() => {});
    });
  }

  const canvas = document.getElementById('rkMap');
  const ctx = canvas ? canvas.getContext('2d') : null;
  let mode = 'russia';
  const capitals = [
    { name: 'Москва', x: 0.14, y: 0.44, c: '#C8102E', r: 9 },
    { name: 'Казань', x: 0.36, y: 0.58, c: '#00A859', r: 9 },
    { name: 'Сургут', x: 0.55, y: 0.24, c: '#2563EB', r: 9 },
    { name: 'Новосибирск', x: 0.67, y: 0.72, c: '#7C3AED', r: 9 },
    { name: 'Красноярск', x: 0.86, y: 0.49, c: '#0D9488', r: 9 },
  ];
  const towns = [
    ['Тверь',0.08,0.31,'#C8102E'],['Владимир',0.22,0.41,'#C8102E'],['Тула',0.15,0.62,'#C8102E'],['Рязань',0.21,0.56,'#C8102E'],['Бородино',0.09,0.49,'#C8102E'],
    ['Н.Новгород',0.27,0.48,'#00A859'],['Наб.Челны',0.43,0.55,'#00A859'],['Свияжск',0.32,0.64,'#00A859'],['Елабуга',0.42,0.46,'#00A859'],['Арск',0.38,0.49,'#00A859'],
    ['Нижневартовск',0.63,0.20,'#2563EB'],['Ханты-Мансийск',0.47,0.25,'#2563EB'],['Нефтеюганск',0.52,0.32,'#2563EB'],['Тобольск',0.47,0.41,'#2563EB'],['Фёдоровский',0.57,0.14,'#2563EB'],
    ['Томск',0.71,0.56,'#7C3AED'],['Омск',0.54,0.68,'#7C3AED'],['Барнаул',0.68,0.84,'#7C3AED'],['Бердск',0.64,0.78,'#7C3AED'],['Колывань',0.63,0.63,'#7C3AED'],
    ['Ачинск',0.79,0.51,'#0D9488'],['Канск',0.93,0.47,'#0D9488'],['Дивногорск',0.84,0.60,'#0D9488'],['Енисейск',0.86,0.28,'#0D9488'],['Шушенское',0.86,0.75,'#0D9488'],
  ];
  const systems = [
    { name: 'Орбита Земли', x: 0.12, y: 0.50, c: '#38BDF8' },
    { name: 'Луна «Селена»', x: 0.23, y: 0.34, c: '#CBD5E1' },
    { name: 'Марс «Красная Сибирь»', x: 0.36, y: 0.62, c: '#F97316' },
    { name: 'Пояс «Урал-Орбита»', x: 0.49, y: 0.30, c: '#A8A29E' },
    { name: 'Титан «Сургут-Газ»', x: 0.61, y: 0.68, c: '#F59E0B' },
    { name: 'Проксима «Казань»', x: 0.72, y: 0.34, c: '#10B981' },
    { name: 'Сириус «Академ»', x: 0.82, y: 0.60, c: '#8B5CF6' },
    { name: 'Альфа Центавра', x: 0.92, y: 0.38, c: '#14B8A6' },
  ];

  function draw() {
    if (!ctx || !canvas) return;
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    if (mode === 'russia') {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#091526'); g.addColorStop(1, '#0d1f33');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      // Stylized rivers
      ctx.strokeStyle = 'rgba(56,189,248,0.28)'; ctx.lineWidth = 3;
      [[[0.30,0.18],[0.36,0.58],[0.31,0.92]],[[0.55,0.08],[0.55,0.24],[0.67,0.72],[0.69,0.92]],[[0.86,0.08],[0.86,0.49],[0.84,0.88]]].forEach(pts => {
        ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0]*w, p[1]*h) : ctx.moveTo(p[0]*w, p[1]*h)); ctx.stroke();
      });
      // Trans-Siberian rail
      ctx.strokeStyle = 'rgba(245,158,11,0.45)'; ctx.setLineDash([6, 4]); ctx.lineWidth = 2;
      ctx.beginPath(); capitals.forEach((c, i) => i ? ctx.lineTo(c.x*w, c.y*h) : ctx.moveTo(c.x*w, c.y*h)); ctx.stroke();
      ctx.setLineDash([]);
      // Influence halos
      capitals.forEach(c => {
        const rg = ctx.createRadialGradient(c.x*w, c.y*h, 4, c.x*w, c.y*h, 110);
        rg.addColorStop(0, c.c + '44'); rg.addColorStop(1, c.c + '00');
        ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(c.x*w, c.y*h, 110, 0, Math.PI*2); ctx.fill();
      });
      // 25 Towns & Villages
      towns.forEach(t => {
        ctx.fillStyle = t[3]; ctx.beginPath(); ctx.arc(t[1]*w, t[2]*h, 3.6, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = 'rgba(226,232,240,0.75)'; ctx.font = '11px Inter,sans-serif'; ctx.fillText(t[0], t[1]*w + 6, t[2]*h + 3);
      });
      // 5 Capitals
      capitals.forEach(c => {
        ctx.fillStyle = c.c; ctx.beginPath(); ctx.arc(c.x*w, c.y*h, c.r, 0, Math.PI*2); ctx.fill();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#ffffff'; ctx.font = 'bold 13px Inter,sans-serif'; ctx.fillText('★ ' + c.name, c.x*w + 13, c.y*h + 4);
      });
    } else {
      ctx.fillStyle = '#03050d'; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 120; i++) {
        const sx = (i * 97) % w, sy = (i * 53) % h;
        ctx.fillStyle = 'rgba(255,255,255,' + (0.2 + (i % 5) * 0.14) + ')';
        ctx.fillRect(sx, sy, 1.5, 1.5);
      }
      ctx.strokeStyle = 'rgba(56,189,248,0.28)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); systems.forEach((s, i) => i ? ctx.lineTo(s.x*w, s.y*h) : ctx.moveTo(s.x*w, s.y*h)); ctx.stroke();
      systems.forEach((s, idx) => {
        const rg = ctx.createRadialGradient(s.x*w, s.y*h, 4, s.x*w, s.y*h, 46);
        rg.addColorStop(0, s.c + '66'); rg.addColorStop(1, s.c + '00');
        ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(s.x*w, s.y*h, 46, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = s.c; ctx.beginPath(); ctx.arc(s.x*w, s.y*h, 11, 0, Math.PI*2); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(s.x*w, s.y*h, 20, 7, 0.25, 0, Math.PI*2); ctx.stroke();
        ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 12px Inter,sans-serif';
        ctx.fillText(s.name, s.x*w - 42, s.y*h + (idx % 2 === 0 ? -18 : 26));
      });
    }
  }
  draw();

  document.querySelectorAll('[data-map-mode]').forEach(btn => {
    btn.addEventListener('click', () => {
      mode = btn.getAttribute('data-map-mode') || 'russia';
      document.querySelectorAll('[data-map-mode]').forEach(b => b.classList.toggle('on', b === btn));
      draw();
    });
  });

  fetch('/api/ruskingdoms/state').then(r => r.json()).then(st => {
    const pill = document.getElementById('livePill');
    if (pill && st && st.live && st.data) {
      const online = Array.isArray(st.data.players) ? st.data.players.length : 0;
      pill.textContent = 'LIVE · День ' + (st.data.current_day || 1) + ' · Игроков: ' + online;
    }
  }).catch(() => {});
})();
</script>
</body>
</html>`;
}
