import { escape } from '../render.js';

export interface RusKingdomsArtifactInfo {
  readonly id: 'launcher' | 'client-pack' | 'mod-jar' | 'rust-server';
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
  readonly launcher: RusKingdomsArtifactInfo;
  readonly clientPack: RusKingdomsArtifactInfo;
  readonly modJar: RusKingdomsArtifactInfo;
  readonly rustServer: RusKingdomsArtifactInfo;
  readonly mcAddress: string;
  readonly publicBaseUrl: string | null;
}

interface AaaFeatureItem {
  readonly icon: string;
  readonly tag: string;
  readonly title: string;
  readonly detail: string;
}

const AAA_FEATURES: readonly AaaFeatureItem[] = [
  {
    icon: '🏛',
    tag: 'UI / UX',
    title: 'Standalone Menu',
    detail: 'Фирменное главное меню RusTitleScreen с гербом Руси и мгновенным переходом в кампанию без серого ванильного GUI.',
  },
  {
    icon: '👑',
    tag: '1-Click Start',
    title: 'Instant Coronation & New Cities',
    detail: 'Моментальная коронация на уже отстроенной площади 1 из 5 столиц + основание собственных новых городов в любой точке карты.',
  },
  {
    icon: '⚔',
    tag: 'Grand Strategy',
    title: 'Resource Wars & Remote Armies',
    detail: 'Живые войны за нефть, сталь, зерно и титан, волны вторжений с военными трофеями и отправка армий через всю Россию.',
  },
  {
    icon: '🏗',
    tag: 'City Builder',
    title: '6 Districts & Factories (Lv.1–5)',
    detail: 'Физическое строительство и улучшение 6 кварталов (жильё, заводы, НПЗ, банки, наука, оборона) прямо в мире Minecraft.',
  },
  {
    icon: '📜',
    tag: 'CK3 / HOI4',
    title: '12-Quest Campaign & Decision Events',
    detail: 'Сюжетная кампания из 12 квестов и интерактивные 3-вариантные события политики, казны, стабильности и дипломатии.',
  },
  {
    icon: '🎨',
    tag: 'HD Assets',
    title: '32x32 HD Art & Custom OGG Audio',
    detail: 'Процедурные HD-текстуры 32x32, 64x64 скины солдат/граждан и синтезированная OGG-озвучка фанфар, пушек и маршей.',
  },
  {
    icon: '🚀',
    tag: 'Space Endgame',
    title: 'Space Boss Dreadnoughts',
    detail: 'Бои с космическими боссами-дредноутами, звёздные флоты в 8 системах, лазерные залпы и орбитальные десанты.',
  },
  {
    icon: '🏎',
    tag: 'NFS 44 Cars',
    title: 'Все тачки NFS Underground & Most Wanted + Тюнинг [U]',
    detail: '34 легенды NFS (BMW M3 GTR, Skyline R34, Supra MK4, RX-7, 350Z, Mustang GT, Gallardo, Carrera GT, Viper, Evo VIII, WRX STI) + 16 цветов, 8 винилов, неон, спойлеры, Widebody, N2O и дрифт!',
  },
  {
    icon: '🛣',
    tag: 'Motorways',
    title: '7-полосные трассы, мосты и тоннели между всеми 30 городами',
    detail: 'Широкие федеральные асфальтовые магистрали с белой разметкой, фонарями, тоннелями сквозь горы, мостами, порталами и придорожными пит-стопами для гонок на 300+ км/ч.',
  },
  {
    icon: '⚡',
    tag: '1-Click Launcher',
    title: 'Автономный лаунчер — игра без Minecraft и TLauncher',
    detail: 'Скачай один .exe с сайта, введи ник и нажми «ИГРАТЬ»: сам скачает Java 17, движок, Fabric, свежий мод, Sodium + Iris + Better Combat + шейдеры и откроет игру!',
  },
];

const VEHICLES_LIST: readonly { name: string; domain: string; speed: string; price: string; armed: boolean }[] = [
  { name: 'BMW M3 GTR (E46) MW #1', domain: 'Most Wanted', speed: '169→340 км/ч', price: '16 500 ₽', armed: false },
  { name: 'Nissan Skyline GT-R R34', domain: 'Underground', speed: '168→338 км/ч', price: '16 000 ₽', armed: false },
  { name: 'Porsche Carrera GT', domain: 'Most Wanted', speed: '181→364 км/ч', price: '24 000 ₽', armed: false },
  { name: 'Lamborghini Murciélago', domain: 'Most Wanted', speed: '179→358 км/ч', price: '22 000 ₽', armed: false },
  { name: 'Toyota Supra MK4 (2JZ)', domain: 'Underground', speed: '166→332 км/ч', price: '15 200 ₽', armed: false },
  { name: 'Nissan 350Z (Rachel UG2)', domain: 'Underground', speed: '157→315 км/ч', price: '13 200 ₽', armed: false },
  { name: 'Mazda RX-7 FD3S', domain: 'Underground', speed: '163→326 км/ч', price: '14 200 ₽', armed: false },
  { name: 'Ford Mustang GT (Razor)', domain: 'Most Wanted', speed: '148→296 км/ч', price: '11 500 ₽', armed: false },
  { name: 'Dodge Viper SRT-10 (#4)', domain: 'Most Wanted', speed: '166→332 км/ч', price: '16 000 ₽', armed: false },
  { name: 'Subaru WRX STI / Evo VIII', domain: 'Underground', speed: '160→320 км/ч', price: '13 500 ₽', armed: false },
  { name: 'Аурус Сенат VIP', domain: 'Люкс VIP', speed: '104→210 км/ч', price: '8 000 ₽', armed: false },
  { name: 'Броневик «Тигр»', domain: 'Броня', speed: '83 км/ч', price: '7 500 ₽', armed: true },
  { name: 'Мега-яхта «Олигарх»', domain: 'Яхта', speed: '97 км/ч', price: '18 000 ₽', armed: false },
  { name: 'Ударный Ка-52', domain: 'Боевой VTOL', speed: '137 км/ч', price: '28 000 ₽', armed: true },
  { name: 'Бизнес-джет VIP', domain: 'Авиация', speed: '205 км/ч', price: '35 000 ₽', armed: false },
  { name: 'Истребитель Су-57', domain: 'Сверхзвук', speed: '241 км/ч', price: '45 000 ₽', armed: true },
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
  const aaaFeaturesHtml = AAA_FEATURES.map(
    (f) => `<article class="rk-feat-card">
      <div class="rk-feat-top">
        <span class="rk-feat-ico">${f.icon}</span>
        <span class="rk-feat-tag">${escape(f.tag)}</span>
      </div>
      <h3>${escape(f.title)}</h3>
      <p>${escape(f.detail)}</p>
    </article>`,
  ).join('');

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
.rk-feat-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px}
.rk-feat-card{padding:15px;border-radius:14px;border:1px solid var(--line);background:linear-gradient(150deg,rgba(245,158,11,.07),rgba(5,8,18,.68));transition:border-color .15s ease,transform .15s ease}
.rk-feat-card:hover{border-color:rgba(245,158,11,.45);transform:translateY(-2px)}
.rk-feat-top{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px}
.rk-feat-ico{font-size:18px}
.rk-feat-tag{font-family:var(--mono);font-size:10.5px;padding:2px 8px;border-radius:999px;background:rgba(245,158,11,.14);border:1px solid rgba(245,158,11,.35);color:#fde68a}
.rk-feat-card h3{margin:0 0 6px;font-size:14.5px;color:#fff}
.rk-feat-card p{margin:0;font-size:12.5px;color:var(--muted);line-height:1.45}
.aaa-mode-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;margin-top:14px;padding:12px 15px;border-radius:12px;border:1px solid rgba(56,189,248,.35);background:rgba(14,165,233,.09);font-size:12.5px}
.aaa-mode-badge{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;background:rgba(34,197,94,.16);border:1px solid rgba(34,197,94,.45);color:#86efac;font-family:var(--mono);font-size:11px;font-weight:700}
.sec{margin-bottom:26px;padding:22px;border-radius:18px;border:1px solid var(--line);background:var(--panel)}
.sec-head{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:14px}
.sec h2{margin:0;font-size:20px}
.tabs{display:flex;gap:8px}
.tab-btn{padding:7px 14px;border-radius:10px;border:1px solid var(--line);background:transparent;color:var(--muted);cursor:pointer;font-weight:600;font-size:13px}
.tab-btn.on{background:var(--cyan);color:#05101d;border-color:var(--cyan)}
.canvas-box{position:relative;border-radius:14px;overflow:hidden;border:1px solid var(--line);background:#061121}
canvas{display:block;width:100%;height:460px;cursor:crosshair}
.map-tip{position:absolute;pointer-events:none;display:none;max-width:280px;padding:10px 12px;border-radius:10px;background:rgba(5,10,22,.94);border:1px solid rgba(245,158,11,.55);box-shadow:0 12px 30px rgba(0,0,0,.6);font-size:12px;color:#f1f5fc;z-index:5}
.map-tip b{color:#fbbf24;display:block;margin-bottom:2px;font-size:13px}
.map-tip small{color:#94a3b8;display:block;line-height:1.35}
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
  <span id="livePill" class="live-pill">MC 1.20.1 Fabric · v${escape(data.version)} AAA</span>
</header>

<main class="wrap">
  <section class="hero">
    <div class="eyebrow">Автономная игра v${escape(data.version)} AAA + NFS Edition · 44 авто · 30 городов · Космос · Запуск без Minecraft</div>
    <h1>Королевства Руси v${escape(data.version)} AAA</h1>
    <p>Полноценная гранд-стратегия и автосимулятор на базе Minecraft 1.20.1: <strong>не нужен ни Minecraft, ни TLauncher, ни Java</strong> — скачай 1 автономный лаунчер, введи ник и нажми «ИГРАТЬ»! 5 реальных столиц и 25 поселений России, соединённых 7-полосными асфальтовыми магистралями с мостами и тоннелями, 34 легенды NFS Underground &amp; Most Wanted + живой Тюнинг-Гараж [U] (покраска, 8 винилов, неон, спойлеры, Widebody, нитро N2O и дрифт), войны за ресурсы, 6 кварталов развития, 12 квестов и космические сражения.</p>
    <div class="hero-actions">
      <a class="rk-btn rk-btn-pri${data.launcher.available ? '' : ' rk-disabled'}" href="${escape(data.launcher.downloadUrl)}" download="${escape(data.launcher.fileName)}">▶ Скачать автономный лаунчер игры (${escape(data.launcher.sizeLabel)})</a>
      <div class="ip-box">
        <span>Сервер MC:</span>
        <strong id="mcAddr">${escape(data.mcAddress)}</strong>
        <button type="button" class="ip-copy" id="copyIpBtn">Копировать</button>
      </div>
    </div>
  </section>

  <section class="grid-3">
    ${renderArtifactCard(data.launcher, true)}
    ${renderArtifactCard(data.modJar, false)}
    ${renderArtifactCard(data.rustServer, false)}
  </section>

  <section class="sec">
    <div class="sec-head">
      <h2>Главные возможности v${escape(data.version)} AAA</h2>
      <span class="aaa-mode-badge">★ 32x32 HD · OGG SFX · Sodium + Iris + Better Combat + 3D</span>
    </div>
    <div class="rk-feat-grid">${aaaFeaturesHtml}</div>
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
      <canvas id="rkMap" width="1120" height="460"></canvas>
      <div id="mapTip" class="map-tip"></div>
    </div>
    <div class="keys">
      <span class="kbadge"><kbd>K</kbd> Карта России</span>
      <span class="kbadge"><kbd>J</kbd> Совет / HOI4 / ЦБ / Политика</span>
      <span class="kbadge"><kbd>M</kbd> Галактическая карта</span>
      <span class="kbadge"><kbd>V</kbd> Автосалон NFS (44 авто)</span>
      <span class="kbadge"><kbd>U</kbd> Тюнинг-Гараж NFS</span>
      <span class="kbadge"><kbd>F6–F8</kbd> Приказы дружине M&amp;B</span>
      <span class="kbadge"><kbd>R</kbd> Нитро N2O · <kbd>Space</kbd> Дрифт · <kbd>G</kbd> Автопилот</span>
    </div>
  </section>

  <section class="sec">
    <div class="sec-head"><h2>5 Королевств и Столиц (реальная архитектура)</h2></div>
    <div class="cap-grid">${capitalsHtml}</div>
  </section>

  <section class="sec">
    <div class="sec-head"><h2>44 вида 3D-транспорта: все легенды NFS Underground &amp; Most Wanted + VIP, Яхты и Авиация</h2></div>
    <div class="veh-grid">${vehiclesHtml}</div>
  </section>

  <section class="sec">
    <div class="sec-head">
      <h2>Запуск на чистом ПК за 3 шага (ничего стороннего качать не нужно!)</h2>
      <span class="aaa-mode-badge">★ 1 файл · Встроенная установка Java 17 + движка + шейдеров</span>
    </div>
    <div class="steps">
      <div class="step"><b>1. Скачай RusKingdoms-Launcher.exe</b><p>Нажми золотую кнопку «Скачать автономный лаунчер игры» выше — это единственный файл, который нужен с сайта.</p></div>
      <div class="step"><b>2. Запусти и введи имя правителя</b><p>Откроется фирменный лаунчер «Королевства Руси». Впиши ник, выбери объём RAM (4 ГБ рекомендуется) и оставь галочку «AAA Графика и Анимации».</p></div>
      <div class="step"><b>3. Нажми «▶ ИГРАТЬ»</b><p>Лаунчер сам скачает всё нужное (Java 17, движок, Fabric, свежий мод, Sodium, Iris, Better Combat, шейдеры) и сразу откроет игру! Повторные запуски — за 3 секунды.</p></div>
    </div>
    <div class="aaa-mode-bar">
      <span><strong>Автообновление:</strong> при каждом выходе новой версии мода лаунчер сам докачает обновление с сайта по SHA-256.</span>
      <span class="aaa-mode-badge">Резервный ZIP: <a href="${escape(data.clientPack.downloadUrl)}" style="color:#86efac">${escape(data.clientPack.fileName)}</a></span>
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
  const tipEl = document.getElementById('mapTip');
  const ctx = canvas ? canvas.getContext('2d') : null;
  let mode = 'russia';
  let hovered = null;

  // Authentic Russian Federation geographic landmass silhouette (Baltic, Kola, Arctic/Yamal/Taimyr, Siberia, Far East, Black/Caspian, Steppe)
  const russiaPoly = [
    [0.03,0.41],[0.05,0.29],[0.09,0.22],[0.12,0.12],[0.18,0.09],[0.23,0.16],[0.29,0.13],[0.36,0.15],
    [0.44,0.12],[0.50,0.14],[0.54,0.07],[0.60,0.05],[0.64,0.11],[0.71,0.08],[0.79,0.06],[0.87,0.08],
    [0.95,0.12],[0.98,0.24],[0.97,0.44],[0.95,0.64],[0.91,0.77],[0.84,0.82],[0.76,0.86],[0.66,0.89],
    [0.57,0.84],[0.48,0.77],[0.39,0.78],[0.32,0.86],[0.24,0.84],[0.18,0.76],[0.12,0.79],[0.06,0.71],[0.03,0.56]
  ];
  const uralPts = [[0.45,0.14],[0.455,0.26],[0.46,0.39],[0.455,0.52],[0.445,0.64],[0.435,0.74]];
  const rivers = [
    { name: 'Москва', pts: [[0.10,0.41],[0.14,0.44],[0.19,0.49],[0.21,0.56]] },
    { name: 'Волга', pts: [[0.09,0.30],[0.16,0.33],[0.27,0.47],[0.36,0.58],[0.35,0.70],[0.32,0.84]] },
    { name: 'Кама', pts: [[0.44,0.40],[0.43,0.54],[0.36,0.58]] },
    { name: 'Обь', pts: [[0.68,0.85],[0.67,0.72],[0.62,0.52],[0.55,0.24],[0.49,0.25],[0.52,0.11]] },
    { name: 'Иртыш', pts: [[0.56,0.76],[0.54,0.68],[0.50,0.54],[0.47,0.41],[0.47,0.25]] },
    { name: 'Енисей', pts: [[0.86,0.81],[0.84,0.61],[0.86,0.49],[0.86,0.28],[0.84,0.11]] },
  ];
  const capitals = [
    { name: 'Москва', kingdom: 'Московское Царство', desc: 'Треугольный Кремль, Спасская башня, Василий Блаженный, ГУМ, Москва-Сити, Зарядье', x: 0.14, y: 0.44, c: '#C8102E', r: 9.5, type: 'Столица' },
    { name: 'Казань', kingdom: 'Казанское Королевство', desc: 'Белокаменный Кремль, Кул-Шариф, Сююмбике, Дворец Земледельцев, Чаша, Миллениум', x: 0.36, y: 0.58, c: '#00A859', r: 9.5, type: 'Столица' },
    { name: 'Сургут', kingdom: 'Сургутская Республика', desc: 'Югорский вантовый мост, нефтепромысел, ГРЭС, Преображенский собор, Старый Сургут', x: 0.55, y: 0.24, c: '#2563EB', r: 9.5, type: 'Столица' },
    { name: 'Новосибирск', kingdom: 'Новосибирский Технополис', desc: 'НОВАТ с серебряным куполом, красный Бугринский мост, Академгородок, Технопарк «Гуси»', x: 0.67, y: 0.72, c: '#7C3AED', r: 9.5, type: 'Столица' },
    { name: 'Красноярск', kingdom: 'Красноярское Вече', desc: 'Коммунальный мост через о. Отдыха, Красноярская ГЭС, скалы «Столбы», часовня Параскевы', x: 0.86, y: 0.49, c: '#0D9488', r: 9.5, type: 'Столица' },
  ];
  const towns = [
    ['Тверь',0.09,0.31,'#C8102E','Город · Московское Царство','Северо-западный форпост на Волге'],
    ['Владимир',0.21,0.41,'#C8102E','Город · Московское Царство','Золотые ворота и ремёсла'],
    ['Тула',0.15,0.61,'#C8102E','Крепость · Московское Царство','Оружейная кузница и кремль'],
    ['Рязань',0.21,0.56,'#C8102E','Город · Московское Царство','Житница Оки'],
    ['с. Бородино',0.09,0.49,'#C8102E','Село · Московское Царство','Поле славы, обелиск и пашни'],
    ['Н.Новгород',0.27,0.47,'#00A859','Город · Казанское Королевство','Волжская ярмарка и пристань'],
    ['Наб.Челны',0.42,0.55,'#00A859','Город · Казанское Королевство','Автозавод и Кама'],
    ['Свияжск',0.32,0.64,'#00A859','Крепость · Казанское Королевство','Остров-крепость'],
    ['Елабуга',0.41,0.46,'#00A859','Село · Казанское Королевство','Купеческая слобода'],
    ['с. Арск',0.37,0.49,'#00A859','Село · Казанское Королевство','Хлебный край Поволжья'],
    ['Нижневартовск',0.63,0.20,'#2563EB','Нефтепосёлок · Сургут','Самотлорская нефть и вышки'],
    ['Ханты-Мансийск',0.47,0.25,'#2563EB','Город · Сургут','Слияние Оби и Иртыша'],
    ['Нефтеюганск',0.52,0.32,'#2563EB','Нефтепосёлок · Сургут','Нефтепромысел Югры'],
    ['Тобольск',0.47,0.41,'#2563EB','Крепость · Сургут','Белокаменный сибирский кремль'],
    ['п. Фёдоровский',0.57,0.14,'#2563EB','Село · Сургут','Северное месторождение'],
    ['Томск',0.71,0.56,'#7C3AED','Город · Новосибирск','Сибирские университеты и терема'],
    ['Омск',0.54,0.68,'#7C3AED','Крепость · Новосибирск','Иртышская крепость и Транссиб'],
    ['Барнаул',0.68,0.84,'#7C3AED','Город · Новосибирск','Алтайское зерно'],
    ['Бердск',0.64,0.78,'#7C3AED','Село · Новосибирск','Берег Обского моря'],
    ['с. Колывань',0.63,0.63,'#7C3AED','Село · Новосибирск','Сибирский тракт'],
    ['Ачинск',0.79,0.51,'#0D9488','Город · Красноярск','Глинозём и Транссиб'],
    ['Канск',0.93,0.47,'#0D9488','Город · Красноярск','Восточный тракт'],
    ['Дивногорск',0.83,0.61,'#0D9488','Крепость · Красноярск','Плотина Красноярской ГЭС'],
    ['Енисейск',0.86,0.28,'#0D9488','Город · Красноярск','Северный форпост Енисея'],
    ['с. Шушенское',0.86,0.75,'#0D9488','Село · Красноярск','Южные пашни Саян'],
  ];
  const railRoute = [[0.14,0.44],[0.21,0.41],[0.27,0.47],[0.36,0.58],[0.42,0.55],[0.54,0.68],[0.67,0.72],[0.79,0.51],[0.86,0.49],[0.93,0.47]];
  const northRoute = [[0.36,0.58],[0.47,0.41],[0.47,0.25],[0.52,0.32],[0.55,0.24],[0.63,0.20],[0.71,0.56],[0.67,0.72]];
  const systems = [
    { name: 'Орбита Земли', desc: 'Стартовый док всех 5 держав • Титан + Гелий-3', x: 0.11, y: 0.50, c: '#38BDF8' },
    { name: 'Луна «Селена»', desc: 'Месторождения Гелия-3 для орбитального флота', x: 0.22, y: 0.34, c: '#CBD5E1' },
    { name: 'Марс «Красная Сибирь»', desc: 'Купольные колонии и добыча титана', x: 0.35, y: 0.64, c: '#F97316' },
    { name: 'Пояс «Урал-Орбита»', desc: 'Астероидные шахты титана и верфи', x: 0.48, y: 0.30, c: '#A8A29E' },
    { name: 'Титан «Сургут-Газ»', desc: 'Углеводородные моря и криотопливо', x: 0.60, y: 0.68, c: '#F59E0B' },
    { name: 'Проксима «Казань-Звезда»', desc: 'Межзвёздный торговый форпост', x: 0.72, y: 0.34, c: '#10B981' },
    { name: 'Сириус «Академ-Орбита»', desc: 'Орбитальный научный кластер и антиматерия', x: 0.83, y: 0.62, c: '#8B5CF6' },
    { name: 'Альфа Центавра «Новый Енисей»', desc: 'Галактический рубеж • редкая антиматерия', x: 0.93, y: 0.38, c: '#14B8A6' },
  ];

  function draw() {
    if (!ctx || !canvas) return;
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    if (mode === 'russia') {
      // Deep Arctic / Black / Caspian Sea ocean backdrop
      const ocean = ctx.createLinearGradient(0, 0, 0, h);
      ocean.addColorStop(0, '#040e1d'); ocean.addColorStop(0.5, '#07172b'); ocean.addColorStop(1, '#051020');
      ctx.fillStyle = ocean; ctx.fillRect(0, 0, w, h);

      // Subtle lat/lon cartographic grid
      ctx.strokeStyle = 'rgba(148,163,184,0.08)'; ctx.lineWidth = 1;
      for (let gx = 1; gx < 10; gx++) { ctx.beginPath(); ctx.moveTo(gx*w/10, 0); ctx.lineTo(gx*w/10, h); ctx.stroke(); }
      for (let gy = 1; gy < 6; gy++) { ctx.beginPath(); ctx.moveTo(0, gy*h/6); ctx.lineTo(w, gy*h/6); ctx.stroke(); }

      // Clipped Russian Federation landmass with climate zones & oblast territory shading
      ctx.save();
      ctx.beginPath();
      russiaPoly.forEach((p, i) => i ? ctx.lineTo(p[0]*w, p[1]*h) : ctx.moveTo(p[0]*w, p[1]*h));
      ctx.closePath();
      const land = ctx.createLinearGradient(0, 0, w, h);
      land.addColorStop(0, '#163029'); land.addColorStop(0.38, '#17362e'); land.addColorStop(0.75, '#1d332d'); land.addColorStop(1, '#26342a');
      ctx.fillStyle = land; ctx.fill();
      ctx.clip();

      // Northern Arctic tundra snow band
      const snow = ctx.createLinearGradient(0, 0, 0, h * 0.34);
      snow.addColorStop(0, 'rgba(186,230,253,0.22)'); snow.addColorStop(1, 'rgba(186,230,253,0)');
      ctx.fillStyle = snow; ctx.fillRect(0, 0, w, h * 0.34);

      // Kingdom regional oblast influence zones
      capitals.forEach(c => {
        const rg = ctx.createRadialGradient(c.x*w, c.y*h, 12, c.x*w, c.y*h, 165);
        rg.addColorStop(0, c.c + '58'); rg.addColorStop(0.65, c.c + '22'); rg.addColorStop(1, c.c + '00');
        ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(c.x*w, c.y*h, 165, 0, Math.PI*2); ctx.fill();
      });

      // Ural mountain range ridge
      ctx.strokeStyle = 'rgba(203,213,225,0.38)'; ctx.lineWidth = 5;
      ctx.beginPath(); uralPts.forEach((p, i) => i ? ctx.lineTo(p[0]*w, p[1]*h) : ctx.moveTo(p[0]*w, p[1]*h)); ctx.stroke();
      ctx.fillStyle = 'rgba(226,232,240,0.55)'; ctx.font = '10px Inter,sans-serif';
      uralPts.forEach(p => ctx.fillText('▲', p[0]*w - 4, p[1]*h + 3));
      ctx.fillStyle = 'rgba(226,232,240,0.45)'; ctx.font = 'bold 10px monospace'; ctx.fillText('УРАЛЬСКИЕ ГОРЫ', 0.415*w, 0.21*h);

      // Lake Baikal
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0.925*w, 0.72*h); ctx.quadraticCurveTo(0.95*w, 0.65*h, 0.96*w, 0.59*h); ctx.stroke();

      // Detailed Russian river network
      rivers.forEach(rv => {
        ctx.strokeStyle = 'rgba(56,189,248,0.55)'; ctx.lineWidth = rv.name === 'Москва' || rv.name === 'Кама' ? 1.8 : 2.8;
        ctx.beginPath(); rv.pts.forEach((p, i) => i ? ctx.lineTo(p[0]*w, p[1]*h) : ctx.moveTo(p[0]*w, p[1]*h)); ctx.stroke();
        const mid = rv.pts[Math.floor(rv.pts.length / 2)];
        ctx.fillStyle = 'rgba(125,211,252,0.72)'; ctx.font = 'italic 10px Inter,sans-serif';
        ctx.fillText(rv.name, mid[0]*w + 5, mid[1]*h - 4);
      });
      ctx.restore();

      // Sea labels
      ctx.fillStyle = 'rgba(125,211,252,0.35)'; ctx.font = 'bold 10px monospace';
      ctx.fillText('БАРЕНЦЕВО И КАРСКОЕ МОРЯ', 0.26*w, 0.07*h);
      ctx.fillText('ЧЁРНОЕ МОРЕ', 0.05*w, 0.88*h);
      ctx.fillText('КАСПИЙСКОЕ МОРЕ', 0.23*w, 0.94*h);

      // Golden Russian Federation border outline
      ctx.beginPath();
      russiaPoly.forEach((p, i) => i ? ctx.lineTo(p[0]*w, p[1]*h) : ctx.moveTo(p[0]*w, p[1]*h));
      ctx.closePath();
      ctx.strokeStyle = 'rgba(245,158,11,0.75)'; ctx.lineWidth = 2.2; ctx.stroke();

      // Trans-Siberian Railway + Northern Oil Corridor
      ctx.strokeStyle = 'rgba(245,158,11,0.72)'; ctx.setLineDash([7, 4]); ctx.lineWidth = 2.2;
      ctx.beginPath(); railRoute.forEach((p, i) => i ? ctx.lineTo(p[0]*w, p[1]*h) : ctx.moveTo(p[0]*w, p[1]*h)); ctx.stroke();
      ctx.strokeStyle = 'rgba(148,163,184,0.42)'; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.5;
      ctx.beginPath(); northRoute.forEach((p, i) => i ? ctx.lineTo(p[0]*w, p[1]*h) : ctx.moveTo(p[0]*w, p[1]*h)); ctx.stroke();
      ctx.setLineDash([]);

      // 25 Regional Cities, Fortresses, Oil Towns & Villages
      towns.forEach(t => {
        const isH = hovered && hovered.name === t[0];
        ctx.fillStyle = '#07111f'; ctx.beginPath(); ctx.arc(t[1]*w, t[2]*h, isH ? 6.5 : 4.8, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = isH ? '#fbbf24' : t[3]; ctx.beginPath(); ctx.arc(t[1]*w, t[2]*h, isH ? 4.8 : 3.4, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = isH ? '#ffffff' : 'rgba(226,232,240,0.82)'; ctx.font = (isH ? 'bold ' : '') + '11px Inter,sans-serif';
        ctx.fillText(t[0], t[1]*w + 7, t[2]*h + 3);
      });

      // 5 Major Capitals
      capitals.forEach(c => {
        const isH = hovered && hovered.name === c.name;
        ctx.fillStyle = '#050812'; ctx.beginPath(); ctx.arc(c.x*w, c.y*h, c.r + (isH ? 4 : 2), 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = c.c; ctx.beginPath(); ctx.arc(c.x*w, c.y*h, c.r + (isH ? 1.5 : 0), 0, Math.PI*2); ctx.fill();
        ctx.strokeStyle = isH ? '#fbbf24' : '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#ffd700'; ctx.beginPath(); ctx.arc(c.x*w, c.y*h, 2.5, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.font = 'bold 13.5px Inter,sans-serif';
        ctx.fillText('★ ' + c.name, c.x*w + 13, c.y*h + 4);
      });
    } else {
      ctx.fillStyle = '#03050d'; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 160; i++) {
        const sx = (i * 97) % w, sy = (i * 53) % h;
        ctx.fillStyle = 'rgba(255,255,255,' + (0.2 + (i % 5) * 0.14) + ')';
        ctx.fillRect(sx, sy, 1.6, 1.6);
      }
      ctx.strokeStyle = 'rgba(56,189,248,0.34)'; ctx.lineWidth = 1.8;
      ctx.beginPath(); systems.forEach((s, i) => i ? ctx.lineTo(s.x*w, s.y*h) : ctx.moveTo(s.x*w, s.y*h)); ctx.stroke();
      systems.forEach((s, idx) => {
        const isH = hovered && hovered.name === s.name;
        const rg = ctx.createRadialGradient(s.x*w, s.y*h, 4, s.x*w, s.y*h, isH ? 62 : 48);
        rg.addColorStop(0, s.c + '77'); rg.addColorStop(1, s.c + '00');
        ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(s.x*w, s.y*h, isH ? 62 : 48, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = s.c; ctx.beginPath(); ctx.arc(s.x*w, s.y*h, isH ? 13 : 11, 0, Math.PI*2); ctx.fill();
        ctx.strokeStyle = isH ? '#fbbf24' : 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.ellipse(s.x*w, s.y*h, 22, 7.5, 0.25, 0, Math.PI*2); ctx.stroke();
        ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 12px Inter,sans-serif';
        ctx.fillText(s.name, s.x*w - 44, s.y*h + (idx % 2 === 0 ? -19 : 28));
      });
    }
  }
  draw();

  if (canvas && tipEl) {
    canvas.addEventListener('mousemove', (ev) => {
      const rect = canvas.getBoundingClientRect();
      const nx = (ev.clientX - rect.left) / rect.width;
      const ny = (ev.clientY - rect.top) / rect.height;
      let found = null;
      if (mode === 'russia') {
        for (const c of capitals) {
          if (Math.hypot((nx - c.x) * rect.width, (ny - c.y) * rect.height) < 16) {
            found = { name: c.name, sub: c.type + ' · ' + c.kingdom, desc: c.desc };
            break;
          }
        }
        if (!found) {
          for (const t of towns) {
            if (Math.hypot((nx - t[1]) * rect.width, (ny - t[2]) * rect.height) < 12) {
              found = { name: t[0], sub: t[4], desc: t[5] };
              break;
            }
          }
        }
      } else {
        for (const s of systems) {
          if (Math.hypot((nx - s.x) * rect.width, (ny - s.y) * rect.height) < 20) {
            found = { name: s.name, sub: 'Галактическая система', desc: s.desc };
            break;
          }
        }
      }
      hovered = found;
      draw();
      if (found) {
        tipEl.textContent = '';
        const b = document.createElement('b'); b.textContent = found.name;
        const s1 = document.createElement('small'); s1.textContent = found.sub;
        const s2 = document.createElement('small'); s2.textContent = found.desc;
        tipEl.append(b, s1, s2);
        tipEl.style.display = 'block';
        tipEl.style.left = Math.min(rect.width - 260, Math.max(8, ev.clientX - rect.left + 14)) + 'px';
        tipEl.style.top = Math.min(rect.height - 80, Math.max(8, ev.clientY - rect.top + 14)) + 'px';
      } else {
        tipEl.style.display = 'none';
      }
    });
    canvas.addEventListener('mouseleave', () => { hovered = null; tipEl.style.display = 'none'; draw(); });
  }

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
