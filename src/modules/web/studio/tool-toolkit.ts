import { studioIcon } from './studio-icons.js';
import { renderStudioPage } from './studio-shell.js';

export const STUDIO_TOOLKIT_CSS = `
.tk-app {
  --tk-bg: #0a0b0e;
  --tk-surface: #101217;
  --tk-surface-2: #151820;
  --tk-surface-3: #1c202a;
  --tk-hairline: rgba(255, 255, 255, 0.085);
  --tk-hairline-hi: rgba(255, 255, 255, 0.17);
  --tk-signal: #f59e0b;
  display: flex;
  flex-direction: column;
  width: 100%;
  flex: 1 1 auto;
  min-height: 0;
  height: 100%;
  overflow: hidden;
  background: var(--tk-bg);
  color: var(--st-ink, #f1f3f7);
  font-family: var(--st-font, 'Inter', sans-serif);
}

.tk-app .st-ico {
  flex-shrink: 0;
  display: inline-block;
  vertical-align: middle;
}

.tk-app .st-btn:disabled,
.tk-app .st-btn[aria-disabled="true"] {
  opacity: 0.65;
  color: #cbd5e1;
  background: var(--tk-surface-2);
  border-color: rgba(255, 255, 255, 0.22);
  box-shadow: none;
}

.tk-app .st-btn-accent:disabled,
.tk-app .st-btn-accent[aria-disabled="true"] {
  opacity: 0.82;
  color: #ccfbf1;
  background: rgba(20, 184, 166, 0.16);
  border-color: rgba(45, 212, 191, 0.48);
  box-shadow: none;
}

.tk-top-strip {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 7px 14px;
  background: var(--tk-surface);
  border-bottom: 1px solid var(--tk-hairline);
  flex-wrap: wrap;
  flex-shrink: 0;
}

.tk-title-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.tk-title-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-family: var(--st-brand, 'Space Grotesk', sans-serif);
  font-size: 12.5px;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--st-ink);
  white-space: nowrap;
}

.tk-tabs {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border-radius: 5px;
  background: var(--tk-bg);
  border: 1px solid var(--tk-hairline);
  overflow-x: auto;
  max-width: 100%;
}

.tk-tab {
  position: relative;
  height: 29px;
  padding: 0 10px;
  border-radius: 4px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--st-muted);
  font-size: 11.5px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.12s, color 0.12s, border-color 0.12s;
}
.tk-tab:hover {
  color: var(--st-ink);
  background: rgba(255, 255, 255, 0.035);
}
.tk-tab.active {
  color: var(--st-ink);
  background: var(--tk-surface-2);
  border-color: var(--tk-hairline-hi);
}
.tk-tab-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--tk-ac, var(--st-accent));
  opacity: 0.35;
  flex-shrink: 0;
  transition: opacity 0.12s;
}
.tk-tab.active .tk-tab-dot {
  opacity: 1;
}

.tk-panels {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  position: relative;
}

.tk-panel {
  display: none;
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 16px clamp(12px, 2vw, 24px) 28px;
}
.tk-panel.is-active {
  display: block;
}

.tk-container {
  max-width: 1360px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

/* ── Swiss Precision Section Header ── */
.tk-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--tk-hairline);
}

.tk-h1 {
  margin: 0;
  font-family: var(--st-brand);
  font-size: 16px;
  font-weight: 700;
  letter-spacing: -0.01em;
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
.tk-index {
  font-family: var(--st-mono);
  font-size: 11px;
  font-weight: 700;
  color: var(--st-muted);
  padding: 1px 6px;
  border-radius: 3px;
  border: 1px solid var(--tk-hairline);
  background: var(--tk-surface);
}

.tk-sub {
  margin: 4px 0 0;
  font-size: 12px;
  color: var(--st-muted);
}

/* ── Flattened Hairline Swiss Grid Panels ── */
.tk-split {
  display: grid;
  grid-template-columns: minmax(320px, 1fr) minmax(360px, 1.15fr);
  gap: 1px;
  background: var(--tk-hairline);
  border: 1px solid var(--tk-hairline);
  border-radius: 5px;
  overflow: hidden;
  align-items: stretch;
}

.tk-split-eq {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1px;
  background: var(--tk-hairline);
  border: 1px solid var(--tk-hairline);
  border-radius: 5px;
  overflow: hidden;
  align-items: stretch;
}

.tk-card {
  background: var(--tk-surface);
  border: 1px solid var(--tk-hairline);
  border-radius: 5px;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

.tk-split > .tk-card,
.tk-split-eq > .tk-card {
  border: 0;
  border-radius: 0;
}

.tk-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  padding-bottom: 9px;
  border-bottom: 1px solid var(--tk-hairline);
}

.tk-card-title {
  font-family: var(--st-mono);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--st-muted);
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.tk-drop {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 6px;
  padding: 20px 16px;
  border-radius: 4px;
  border: 1px dashed var(--tk-hairline-hi);
  background: var(--tk-bg);
  color: var(--st-muted);
  cursor: pointer;
  transition: border-color 0.12s, background 0.12s;
}
.tk-drop:hover {
  border-color: var(--st-accent);
  background: #0d1016;
  color: var(--st-ink);
}
.tk-drop.is-drag {
  border-style: solid;
  border-color: var(--st-accent);
  background: color-mix(in srgb, var(--st-accent) 9%, var(--tk-bg));
  color: var(--st-ink);
}
.tk-drop input[type="file"] {
  display: none;
}
.tk-drop-ic {
  width: 34px;
  height: 34px;
  border-radius: 4px;
  background: var(--tk-surface-2);
  border: 1px solid var(--tk-hairline);
  color: var(--st-ink);
  display: flex;
  align-items: center;
  justify-content: center;
}
.tk-drop-title {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--st-ink);
}
.tk-drop-sub {
  font-size: 11px;
  color: var(--st-muted);
}

.tk-row {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
}
.tk-between {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}
.tk-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.tk-field-lbl {
  font-family: var(--st-mono);
  font-size: 10.5px;
  font-weight: 600;
  text-transform: uppercase;
  color: var(--st-muted);
  letter-spacing: 0.04em;
}
.tk-check {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--st-muted);
  cursor: pointer;
  user-select: none;
}
.tk-check input {
  accent-color: var(--st-accent);
  cursor: pointer;
}
.tk-check:hover {
  color: var(--st-ink);
}

.tk-code {
  font-family: var(--st-mono);
  font-size: 12px;
  line-height: 1.55;
  background: var(--tk-bg);
  border: 1px solid var(--tk-hairline);
  border-radius: 4px;
  padding: 9px 11px;
  color: #e2e8f0;
  width: 100%;
  resize: vertical;
  tab-size: 2;
}
.tk-code:focus {
  outline: none;
  border-color: var(--st-accent);
}

.tk-pre {
  margin: 0;
  font-family: var(--st-mono);
  font-size: 12px;
  line-height: 1.55;
  background: var(--tk-bg);
  border: 1px solid var(--tk-hairline);
  border-radius: 4px;
  padding: 9px 11px;
  color: #e2e8f0;
  overflow: auto;
  max-height: 380px;
  white-space: pre-wrap;
  word-break: break-word;
}

.tk-pill-danger {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 7px;
  border-radius: 3px;
  border: 1px solid rgba(239, 68, 68, 0.42);
  background: rgba(239, 68, 68, 0.13);
  color: #fca5a5;
  font-family: var(--st-mono);
  font-size: 10.5px;
  font-weight: 600;
}

/* ── OCR Preview & Progress ── */
.tk-ocr-preview-box {
  position: relative;
  min-height: 160px;
  max-height: 350px;
  border-radius: 4px;
  border: 1px solid var(--tk-hairline);
  background: var(--tk-bg);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}
.tk-ocr-preview-box img {
  max-width: 100%;
  max-height: 340px;
  object-fit: contain;
}
.tk-progress-wrap {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 9px 11px;
  border-radius: 4px;
  border: 1px solid var(--tk-hairline);
  background: var(--tk-bg);
}
.tk-progress-wrap.is-hidden {
  display: none;
}

/* ── ZIP Lists & Preview ── */
.tk-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-height: 380px;
  overflow-y: auto;
}
.tk-list-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 9px;
  border-radius: 4px;
  border: 1px solid var(--tk-hairline);
  background: var(--tk-bg);
  transition: border-color 0.12s, background 0.12s;
}
.tk-list-item:hover {
  border-color: var(--tk-hairline-hi);
  background: var(--tk-surface-2);
}
.tk-list-item.is-selected {
  border-color: var(--st-accent-border);
  background: color-mix(in srgb, var(--st-accent) 9%, var(--tk-bg));
}
.tk-item-main {
  min-width: 0;
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  gap: 2px;
  cursor: pointer;
}
.tk-item-name {
  font-family: var(--st-mono);
  font-size: 12px;
  font-weight: 500;
  color: var(--st-ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.tk-item-meta {
  font-family: var(--st-mono);
  font-size: 10.5px;
  color: var(--st-muted);
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.tk-zip-preview {
  min-height: 240px;
  border-radius: 4px;
  border: 1px solid var(--tk-hairline);
  background: var(--tk-bg);
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  overflow: auto;
}
.tk-zip-preview img {
  max-width: 100%;
  max-height: 340px;
  object-fit: contain;
  margin: 0 auto;
  border-radius: 4px;
}

/* ── QR Studio ── */
.tk-qr-stage {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  padding: 20px;
  border-radius: 4px;
  border: 1px solid var(--tk-hairline);
  background-color: var(--tk-bg);
  background-image:
    linear-gradient(45deg, #12151d 25%, transparent 25%),
    linear-gradient(-45deg, #12151d 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, #12151d 75%),
    linear-gradient(-45deg, transparent 75%, #12151d 75%);
  background-size: 20px 20px;
  background-position: 0 0, 0 10px, 10px -10px, -10px 0;
  min-height: 330px;
}
.tk-qr-canvas {
  max-width: 292px;
  width: 100%;
  height: auto;
  border-radius: 4px;
  border: 1px solid var(--tk-hairline-hi);
}
.tk-color-pair {
  display: flex;
  align-items: center;
  gap: 6px;
}
.tk-color-swatch {
  width: 34px;
  height: 32px;
  padding: 2px;
  border-radius: 4px;
  border: 1px solid var(--tk-hairline);
  background: var(--tk-bg);
  cursor: pointer;
  flex-shrink: 0;
}
.tk-qr-preset {
  width: 22px;
  height: 22px;
  border-radius: 3px;
  border: 1px solid var(--tk-hairline-hi);
  cursor: pointer;
  padding: 0;
  transition: transform 0.1s;
}
.tk-qr-preset:hover {
  transform: scale(1.1);
}

/* ── EXIF Table ── */
.tk-exif-grid {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.tk-exif-row {
  display: grid;
  grid-template-columns: 48px minmax(160px, 1.3fr) minmax(180px, 1.4fr) auto;
  gap: 12px;
  align-items: center;
  padding: 8px 10px;
  border-radius: 4px;
  border: 1px solid var(--tk-hairline);
  background: var(--tk-bg);
}
.tk-exif-thumb {
  width: 48px;
  height: 48px;
  border-radius: 3px;
  object-fit: cover;
  border: 1px solid var(--tk-hairline);
  background: #08090c;
}
.tk-exif-tags {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: wrap;
}

/* ── Palette & Gradient ── */
.tk-palette-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}
.tk-swatch-card {
  border-radius: 4px;
  border: 1px solid var(--tk-hairline);
  background: var(--tk-bg);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  transition: border-color 0.12s;
}
.tk-swatch-card:hover {
  border-color: var(--tk-hairline-hi);
}
.tk-swatch-card.in-grad {
  border-color: var(--st-accent);
}
.tk-swatch-top {
  height: 74px;
  padding: 7px;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  cursor: pointer;
  position: relative;
}
.tk-swatch-pct {
  font-family: var(--st-mono);
  font-size: 10px;
  font-weight: 700;
  padding: 2px 5px;
  border-radius: 3px;
  background: rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(4px);
}
.tk-swatch-body {
  padding: 7px;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.tk-copy-line {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
  padding: 3px 6px;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.025);
  border: 1px solid transparent;
  font-family: var(--st-mono);
  font-size: 10.5px;
  color: var(--st-ink);
  cursor: pointer;
  text-align: left;
  transition: background 0.12s, border-color 0.12s;
}
.tk-copy-line:hover {
  background: var(--tk-surface-2);
  border-color: var(--tk-hairline-hi);
}
.tk-grad-banner {
  height: 106px;
  border-radius: 4px;
  border: 1px solid var(--tk-hairline-hi);
  position: relative;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  padding: 9px 12px;
}

/* ── Dev Tools: JSON / Diff / Hash / Base64 ── */
.tk-subtabs {
  display: inline-flex;
  gap: 2px;
  padding: 2px;
  border-radius: 5px;
  background: var(--tk-bg);
  border: 1px solid var(--tk-hairline);
}
.tk-dev-pane {
  display: none;
  flex-direction: column;
  gap: 12px;
}
.tk-dev-pane.is-active {
  display: flex;
}
.tk-json-k { color: #7dd3fc; }
.tk-json-s { color: #86efac; }
.tk-json-n { color: #fcd34d; }
.tk-json-b { color: #f59e0b; }
.tk-json-null { color: #f87171; }
.tk-err-box {
  padding: 9px 11px;
  border-radius: 4px;
  border: 1px solid rgba(239, 68, 68, 0.4);
  background: rgba(239, 68, 68, 0.1);
  color: #fecaca;
  font-family: var(--st-mono);
  font-size: 12px;
  white-space: pre-wrap;
}
.tk-diff-table {
  width: 100%;
  border-collapse: collapse;
  font-family: var(--st-mono);
  font-size: 11.5px;
  line-height: 1.5;
  background: var(--tk-bg);
}
.tk-diff-wrap {
  border: 1px solid var(--tk-hairline);
  border-radius: 4px;
  overflow: auto;
  max-height: 420px;
}
.tk-diff-table td {
  padding: 2px 8px;
  vertical-align: top;
  white-space: pre-wrap;
  word-break: break-word;
  border-bottom: 1px solid rgba(255, 255, 255, 0.03);
}
.tk-diff-ln {
  width: 38px;
  min-width: 38px;
  text-align: right;
  color: #64748b;
  user-select: none;
  border-right: 1px solid var(--tk-hairline);
  background: var(--tk-surface);
}
.tk-diff-del {
  background: rgba(239, 68, 68, 0.14);
  color: #fecaca;
}
.tk-diff-add {
  background: rgba(34, 197, 94, 0.14);
  color: #bbf7d0;
}
.tk-diff-empty {
  background: rgba(255, 255, 255, 0.012);
}
.tk-diff-mark-del {
  background: rgba(239, 68, 68, 0.38);
  border-radius: 2px;
}
.tk-diff-mark-add {
  background: rgba(34, 197, 94, 0.34);
  border-radius: 2px;
}

.tk-hash-row {
  display: grid;
  grid-template-columns: 76px minmax(0, 1fr) auto;
  gap: 8px;
  align-items: center;
  padding: 7px 10px;
  border-radius: 4px;
  border: 1px solid var(--tk-hairline);
  background: var(--tk-bg);
}
.tk-hash-val {
  font-family: var(--st-mono);
  font-size: 11.5px;
  color: #e2e8f0;
  word-break: break-all;
}
.tk-hash-row.is-match {
  border-color: rgba(34, 197, 94, 0.65);
  background: rgba(34, 197, 94, 0.1);
}

.tk-b64-preview {
  max-width: 100%;
  max-height: 220px;
  object-fit: contain;
  border-radius: 4px;
  border: 1px solid var(--tk-hairline);
  background: var(--tk-bg);
  margin: 0 auto;
}

@media (max-width: 980px) {
  .tk-split, .tk-split-eq {
    grid-template-columns: 1fr;
  }
  .tk-palette-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .tk-exif-row {
    grid-template-columns: 44px 1fr;
  }
}
@media (max-width: 560px) {
  .tk-palette-grid {
    grid-template-columns: 1fr;
  }
}
`;

function renderToolkitBodyHtml(): string {
  return `<div class="tk-app" id="tkApp">
  <div class="tk-top-strip">
    <div class="tk-title-wrap">
      <span class="tk-title-badge">${studioIcon('sliders', 14)}<span>GigaStudio Toolkit</span></span>
      <span class="st-badge st-badge-ok">100% LOCAL · 0 КЛЮЧЕЙ</span>
    </div>

    <div class="tk-tabs" role="tablist" aria-label="Инструменты Toolkit">
      <button type="button" class="tk-tab active" role="tab" aria-selected="true" data-tk-tab="ocr" style="--tk-ac:#10b981"><i class="tk-tab-dot" aria-hidden="true"></i>${studioIcon('scanText', 13)}<span>AI-OCR</span></button>
      <button type="button" class="tk-tab" role="tab" aria-selected="false" data-tk-tab="zip" style="--tk-ac:#38bdf8"><i class="tk-tab-dot" aria-hidden="true"></i>${studioIcon('fileArchive', 13)}<span>ZIP / .siq</span></button>
      <button type="button" class="tk-tab" role="tab" aria-selected="false" data-tk-tab="qr" style="--tk-ac:#f59e0b"><i class="tk-tab-dot" aria-hidden="true"></i>${studioIcon('qrCode', 13)}<span>QR-код</span></button>
      <button type="button" class="tk-tab" role="tab" aria-selected="false" data-tk-tab="exif" style="--tk-ac:#22c55e"><i class="tk-tab-dot" aria-hidden="true"></i>${studioIcon('shieldCheck', 13)}<span>EXIF / GPS</span></button>
      <button type="button" class="tk-tab" role="tab" aria-selected="false" data-tk-tab="palette" style="--tk-ac:#e11d48"><i class="tk-tab-dot" aria-hidden="true"></i>${studioIcon('palette', 13)}<span>Палитра</span></button>
      <button type="button" class="tk-tab" role="tab" aria-selected="false" data-tk-tab="dev" style="--tk-ac:#60a5fa"><i class="tk-tab-dot" aria-hidden="true"></i>${studioIcon('terminal', 13)}<span>Dev &amp; Text</span></button>
    </div>

    <span class="st-badge" id="tkGlobalHint">Ctrl+V — вставка скриншота</span>
  </div>

  <div class="tk-panels">
    <!-- ═══════════════════ 1. AI-OCR ═══════════════════ -->
    <section class="tk-panel is-active" id="tkPanelOcr" data-tk-panel="ocr" role="tabpanel">
      <div class="tk-container">
        <div class="tk-head">
          <div>
            <h1 class="tk-h1"><span class="tk-index">01</span>${studioIcon('scanText', 16)}<span>AI-OCR Скриншотов и Фото</span></h1>
            <p class="tk-sub">Локальная нейросеть Tesseract.js v5 (RU + EN) в WebAssembly — перетащите картинку или нажмите Ctrl+V, без облака и ключей.</p>
          </div>
          <div class="tk-row">
            <button type="button" class="st-btn st-btn-sm" id="tkOcrSampleBtn">${studioIcon('image', 13)}<span>Тестовый скрин</span></button>
            <button type="button" class="st-btn st-btn-ghost st-btn-sm" id="tkOcrClearBtn">${studioIcon('trash', 13)}<span>Сброс</span></button>
          </div>
        </div>

        <div class="tk-split">
          <div class="tk-card">
            <div class="tk-card-head">
              <span class="tk-card-title">${studioIcon('image', 13)}<span>Изображение и параметры</span></span>
              <span class="st-badge" id="tkOcrFileMeta">Нет файла</span>
            </div>

            <label class="tk-drop" id="tkOcrDrop">
              <input type="file" id="tkOcrInput" accept="image/*">
              <div class="tk-drop-ic">${studioIcon('scanText', 18)}</div>
              <div class="tk-drop-title">Перетащите фото / скриншот или нажмите Ctrl+V</div>
              <div class="tk-drop-sub">PNG, JPG, WebP, BMP · Обработка идёт локально на вашем CPU</div>
            </label>

            <div class="tk-ocr-preview-box" id="tkOcrPreviewBox" style="display:none">
              <img id="tkOcrPreviewImg" alt="Превью для OCR">
            </div>

            <div class="st-grid-2">
              <div class="tk-field">
                <label class="tk-field-lbl" for="tkOcrLang">Язык распознавания</label>
                <select class="st-select" id="tkOcrLang">
                  <option value="rus+eng" selected>Русский + English</option>
                  <option value="rus">Русский</option>
                  <option value="eng">English</option>
                </select>
              </div>
              <div class="tk-field" style="justify-content:flex-end">
                <label class="tk-check"><input type="checkbox" id="tkOcrAutoRun" checked> Автозапуск после вставки</label>
                <label class="tk-check"><input type="checkbox" id="tkOcrEnhance"> Повысить контраст (ЧБ скан)</label>
                <label class="tk-check"><input type="checkbox" id="tkOcrInvert"> Инвертировать цвета (тёмная тема)</label>
              </div>
            </div>

            <div class="tk-progress-wrap is-hidden" id="tkOcrProgressWrap">
              <div class="tk-between">
                <span class="st-mono" style="font-size:11.5px" id="tkOcrStatusText">Загрузка нейросети...</span>
                <span class="st-mono st-muted" style="font-size:11.5px" id="tkOcrPctText">0%</span>
              </div>
              <div class="st-progress" id="tkOcrProgressBar">
                <div class="st-progress-fill" id="tkOcrProgressFill"></div>
              </div>
            </div>

            <div class="tk-row">
              <button type="button" class="st-btn st-btn-accent" id="tkOcrRunBtn" disabled style="flex:1">${studioIcon('search', 14)}<span>Распознать текст</span></button>
              <button type="button" class="st-btn st-btn-danger" id="tkOcrCancelBtn" style="display:none">${studioIcon('stop', 12)}<span>Отмена</span></button>
            </div>
          </div>

          <div class="tk-card">
            <div class="tk-card-head">
              <span class="tk-card-title">${studioIcon('fileText', 13)}<span>Распознанный текст</span></span>
              <div class="tk-row">
                <span class="st-badge st-badge-ok" id="tkOcrConfBadge" style="display:none">Уверенность: —</span>
                <span class="st-badge" id="tkOcrTextStats">0 слов · 0 симв.</span>
              </div>
            </div>

            <textarea class="tk-code" id="tkOcrOutput" rows="15" placeholder="Здесь появится распознанный текст. Его можно сразу отредактировать, скопировать или отправить в GigaStudio Документы..."></textarea>

            <div class="tk-between">
              <div class="tk-row">
                <button type="button" class="st-btn st-btn-sm" id="tkOcrCopyBtn">${studioIcon('copy', 13)}<span>Копировать</span></button>
                <button type="button" class="st-btn st-btn-sm" id="tkOcrUnwrapBtn" title="Склеить разорванные переносы строк в абзацы">${studioIcon('listTree', 13)}<span>Убрать разрывы</span></button>
                <button type="button" class="st-btn st-btn-sm" id="tkOcrDownloadBtn">${studioIcon('download', 13)}<span>.txt</span></button>
              </div>
              <button type="button" class="st-btn st-btn-accent st-btn-sm" id="tkOcrDocsBtn">${studioIcon('fileText', 13)}<span>Открыть в Документах</span></button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ═══════════════════ 2. ZIP / .SIQ ═══════════════════ -->
    <section class="tk-panel" id="tkPanelZip" data-tk-panel="zip" role="tabpanel">
      <div class="tk-container">
        <div class="tk-head">
          <div>
            <h1 class="tk-h1"><span class="tk-index">02</span>${studioIcon('fileArchive', 16)}<span>ZIP Архиватор и Распаковщик (.zip / .siq)</span></h1>
            <p class="tk-sub">Чистый стандартный PKZIP с Store и Deflate через встроенный браузерный CompressionStream — без загрузок на сервер.</p>
          </div>
          <div class="tk-subtabs" role="tablist">
            <button type="button" class="st-tab active" data-zip-mode="pack">${studioIcon('upload', 13)}<span>Создать ZIP</span></button>
            <button type="button" class="st-tab" data-zip-mode="unpack">${studioIcon('folder', 13)}<span>Открыть ZIP / .siq</span></button>
          </div>
        </div>

        <!-- ZIP PACK -->
        <div id="tkZipPackPane" class="tk-split">
          <div class="tk-card">
            <div class="tk-card-head">
              <span class="tk-card-title">${studioIcon('plus', 13)}<span>Добавить файлы в архив</span></span>
              <span class="st-badge" id="tkZipPackStats">0 файлов · 0 B</span>
            </div>

            <label class="tk-drop" id="tkZipPackDrop">
              <input type="file" id="tkZipPackInput" multiple>
              <div class="tk-drop-ic">${studioIcon('fileArchive', 18)}</div>
              <div class="tk-drop-title">Перетащите любые файлы для упаковки в ZIP</div>
              <div class="tk-drop-sub">Можно добавлять несколько партий подряд — файлы накапливаются в очереди</div>
            </label>

            <div class="st-grid-2">
              <div class="tk-field">
                <label class="tk-field-lbl" for="tkZipName">Имя архива</label>
                <input type="text" class="st-input st-mono" id="tkZipName" value="gigastudio-archive.zip" placeholder="archive.zip">
              </div>
              <div class="tk-field">
                <label class="tk-field-lbl" for="tkZipMethod">Сжатие</label>
                <select class="st-select" id="tkZipMethod">
                  <option value="deflate" selected>Умное сжатие (Deflate)</option>
                  <option value="store">Без сжатия (Store · мгновенно)</option>
                </select>
              </div>
            </div>

            <div class="tk-row">
              <button type="button" class="st-btn st-btn-accent" id="tkZipBuildBtn" disabled style="flex:1">${studioIcon('download', 14)}<span>Собрать и скачать ZIP</span></button>
              <button type="button" class="st-btn st-btn-ghost" id="tkZipPackClearBtn">${studioIcon('trash', 13)}<span>Очистить</span></button>
            </div>
            <div class="st-mono st-muted" style="font-size:11.5px" id="tkZipBuildResult"></div>
          </div>

          <div class="tk-card">
            <div class="tk-card-head">
              <span class="tk-card-title">${studioIcon('layers', 13)}<span>Содержимое будущего архива</span></span>
              <span class="st-badge st-badge-ok" id="tkZipDeflateCap">Deflate готов</span>
            </div>
            <div class="tk-list" id="tkZipPackList">
              <div class="st-empty">Добавьте файлы слева, чтобы собрать стандартный .zip архив.</div>
            </div>
          </div>
        </div>

        <!-- ZIP UNPACK -->
        <div id="tkZipUnpackPane" class="tk-split" style="display:none">
          <div class="tk-card">
            <div class="tk-card-head">
              <span class="tk-card-title">${studioIcon('folder', 13)}<span>Инспектор архива (.zip / .siq)</span></span>
              <span class="st-badge" id="tkZipArchiveMeta">Архив не открыт</span>
            </div>

            <label class="tk-drop" id="tkZipUnpackDrop">
              <input type="file" id="tkZipUnpackInput" accept=".zip,.siq,.docx,.xlsx,.pptx,.epub,.jar,.apk,application/zip">
              <div class="tk-drop-ic">${studioIcon('folder', 18)}</div>
              <div class="tk-drop-title">Перетащите .zip или пакет SIGame (.siq)</div>
              <div class="tk-drop-sub">Список всех файлов, предпросмотр фото/аудио/текста и извлечение в 1 клик</div>
            </label>

            <div class="tk-row" id="tkZipFilterBar" style="display:none">
              <input type="text" class="st-input" id="tkZipFilterInput" placeholder="Фильтр файлов по имени..." style="flex:1">
              <span class="st-badge st-badge-accent" id="tkZipSiqBadge" style="display:none">SIGame .siq</span>
            </div>

            <div class="tk-list" id="tkZipUnpackList">
              <div class="st-empty">Откройте любой .zip или .siq архив для просмотра и распаковки.</div>
            </div>
          </div>

          <div class="tk-card">
            <div class="tk-card-head">
              <span class="tk-card-title">${studioIcon('search', 13)}<span>Предпросмотр файла</span></span>
              <div class="tk-row" id="tkZipPrevActions" style="display:none">
                <button type="button" class="st-btn st-btn-sm" id="tkZipPrevCopyBtn" style="display:none">${studioIcon('copy', 13)}<span>Копировать</span></button>
                <button type="button" class="st-btn st-btn-accent st-btn-sm" id="tkZipPrevExtractBtn">${studioIcon('download', 13)}<span>Извлечь файл</span></button>
              </div>
            </div>
            <div class="tk-zip-preview" id="tkZipPreview">
              <div class="st-empty">Нажмите на любой файл в архиве слева — картинки, аудио и текст (включая content.xml) откроются прямо здесь.</div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ═══════════════════ 3. QR-КОД ═══════════════════ -->
    <section class="tk-panel" id="tkPanelQr" data-tk-panel="qr" role="tabpanel">
      <div class="tk-container">
        <div class="tk-head">
          <div>
            <h1 class="tk-h1"><span class="tk-index">03</span>${studioIcon('qrCode', 16)}<span>Генератор QR-кодов (Pure-JS Reed-Solomon)</span></h1>
            <p class="tk-sub">Ссылки, Discord-инвайты, Wi-Fi и UTF-8 текст — кастомные цвета, скругления, логотип по центру, экспорт PNG и векторного SVG без внешних скриптов.</p>
          </div>
          <span class="st-badge st-badge-ok" id="tkQrEngineBadge">Pure-JS RS · ISO 18004</span>
        </div>

        <div class="tk-split">
          <div class="tk-card">
            <div class="tk-card-head">
              <span class="tk-card-title">${studioIcon('settings', 13)}<span>Содержимое и стиль</span></span>
              <div class="tk-subtabs" role="tablist">
                <button type="button" class="st-tab active" data-qr-type="url">${studioIcon('link', 12)}<span>URL</span></button>
                <button type="button" class="st-tab" data-qr-type="discord">Discord</button>
                <button type="button" class="st-tab" data-qr-type="wifi">Wi-Fi</button>
                <button type="button" class="st-tab" data-qr-type="text">${studioIcon('type', 12)}<span>Текст</span></button>
              </div>
            </div>

            <div id="tkQrFormUrl" class="tk-field">
              <label class="tk-field-lbl" for="tkQrUrlInput">Ссылка (URL)</label>
              <input type="url" class="st-input st-mono" id="tkQrUrlInput" value="https://discord.gg/gigastudio" placeholder="https://example.com">
            </div>

            <div id="tkQrFormDiscord" class="tk-field" style="display:none">
              <label class="tk-field-lbl" for="tkQrDiscordInput">Код приглашения или ссылка Discord</label>
              <input type="text" class="st-input st-mono" id="tkQrDiscordInput" value="gigastudio" placeholder="код (например AbCd123) или https://discord.gg/...">
            </div>

            <div id="tkQrFormWifi" style="display:none;flex-direction:column;gap:8px">
              <div class="st-grid-2">
                <div class="tk-field">
                  <label class="tk-field-lbl" for="tkQrWifiSsid">Имя сети (SSID)</label>
                  <input type="text" class="st-input" id="tkQrWifiSsid" value="GigaStudio_5G" placeholder="Название Wi-Fi">
                </div>
                <div class="tk-field">
                  <label class="tk-field-lbl" for="tkQrWifiPass">Пароль</label>
                  <input type="text" class="st-input st-mono" id="tkQrWifiPass" value="" placeholder="Пароль сети">
                </div>
              </div>
              <div class="tk-between">
                <div class="tk-field" style="min-width:160px">
                  <label class="tk-field-lbl" for="tkQrWifiEnc">Шифрование</label>
                  <select class="st-select" id="tkQrWifiEnc">
                    <option value="WPA" selected>WPA / WPA2 / WPA3</option>
                    <option value="WEP">WEP</option>
                    <option value="nopass">Открытая сеть (без пароля)</option>
                  </select>
                </div>
                <label class="tk-check" style="margin-top:16px"><input type="checkbox" id="tkQrWifiHidden"> Скрытая сеть</label>
              </div>
            </div>

            <div id="tkQrFormText" class="tk-field" style="display:none">
              <label class="tk-field-lbl" for="tkQrTextInput">Произвольный текст (поддерживает кириллицу UTF-8)</label>
              <textarea class="tk-code" id="tkQrTextInput" rows="3" placeholder="Любой текст, контакты или заметка...">Привет из GigaStudio!</textarea>
            </div>

            <div class="st-divider"></div>

            <div class="st-grid-2">
              <div class="tk-field">
                <label class="tk-field-lbl">Цвет модулей</label>
                <div class="tk-color-pair">
                  <input type="color" class="tk-color-swatch" id="tkQrFgPicker" value="#0b0f19">
                  <input type="text" class="st-input st-mono" id="tkQrFgHex" value="#0b0f19">
                </div>
              </div>
              <div class="tk-field">
                <label class="tk-field-lbl">Цвет фона</label>
                <div class="tk-color-pair">
                  <input type="color" class="tk-color-swatch" id="tkQrBgPicker" value="#ffffff">
                  <input type="text" class="st-input st-mono" id="tkQrBgHex" value="#ffffff">
                </div>
              </div>
            </div>

            <div class="tk-between">
              <div class="tk-row">
                <span class="tk-field-lbl">Пресеты:</span>
                <button type="button" class="tk-qr-preset" data-qr-preset="#0b0f19,#ffffff" style="background:linear-gradient(135deg,#0b0f19 50%,#ffffff 50%)" title="Классика"></button>
                <button type="button" class="tk-qr-preset" data-qr-preset="#10b981,#07110d" style="background:linear-gradient(135deg,#10b981 50%,#07110d 50%)" title="Emerald Dark"></button>
                <button type="button" class="tk-qr-preset" data-qr-preset="#5865f2,#ffffff" style="background:linear-gradient(135deg,#5865f2 50%,#ffffff 50%)" title="Discord Blurple"></button>
                <button type="button" class="tk-qr-preset" data-qr-preset="#f59e0b,#111318" style="background:linear-gradient(135deg,#f59e0b 50%,#111318 50%)" title="Braun Amber"></button>
                <button type="button" class="tk-qr-preset" data-qr-preset="#e11d48,#fff1f2" style="background:linear-gradient(135deg,#e11d48 50%,#fff1f2 50%)" title="Ruby"></button>
              </div>
              <label class="tk-check"><input type="checkbox" id="tkQrTransparent"> Прозрачный фон</label>
            </div>

            <div class="st-grid-3">
              <div class="tk-field">
                <label class="tk-field-lbl" for="tkQrStyle">Форма точек</label>
                <select class="st-select" id="tkQrStyle">
                  <option value="square">Квадраты</option>
                  <option value="rounded" selected>Скруглённые</option>
                  <option value="dots">Круглые точки</option>
                </select>
              </div>
              <div class="tk-field">
                <label class="tk-field-lbl" for="tkQrEcc">Коррекция ошибок</label>
                <select class="st-select" id="tkQrEcc">
                  <option value="L">L (7% · компакт)</option>
                  <option value="M" selected>M (15% · баланс)</option>
                  <option value="Q">Q (25% · надёжно)</option>
                  <option value="H">H (30% · под лого)</option>
                </select>
              </div>
              <div class="tk-field">
                <label class="tk-field-lbl" for="tkQrSize">Размер PNG</label>
                <select class="st-select" id="tkQrSize">
                  <option value="512">512 × 512</option>
                  <option value="1024" selected>1024 × 1024</option>
                  <option value="2048">2048 × 2048</option>
                </select>
              </div>
            </div>

            <div class="st-divider"></div>

            <div class="tk-between">
              <div class="tk-row">
                <label class="st-btn st-btn-sm" for="tkQrLogoInput" style="cursor:pointer">${studioIcon('image', 13)}<span>Добавить логотип в центр</span></label>
                <input type="file" id="tkQrLogoInput" accept="image/*" style="display:none">
                <button type="button" class="st-btn st-btn-ghost st-btn-sm" id="tkQrLogoClear" style="display:none">${studioIcon('close', 13)}<span>Убрать лого</span></button>
              </div>
              <span class="st-mono st-muted" style="font-size:11px" id="tkQrLogoName">Без логотипа</span>
            </div>

            <div class="st-slider-row" id="tkQrLogoControls" style="display:none">
              <div class="st-slider-head">
                <span class="st-slider-label">Размер логотипа</span>
                <span class="st-slider-val" id="tkQrLogoScaleVal">22%</span>
              </div>
              <input type="range" class="st-range" id="tkQrLogoScale" min="14" max="28" value="22" data-default="22">
            </div>
          </div>

          <div class="tk-card">
            <div class="tk-card-head">
              <span class="tk-card-title">${studioIcon('qrCode', 13)}<span>Превью QR-кода</span></span>
              <span class="st-badge" id="tkQrMatrixInfo">—</span>
            </div>

            <div class="tk-qr-stage">
              <canvas class="tk-qr-canvas" id="tkQrCanvas" width="512" height="512"></canvas>
              <div class="st-mono st-muted" style="font-size:11px;max-width:100%;word-break:break-all;text-align:center" id="tkQrPayloadPreview"></div>
            </div>

            <div class="tk-row">
              <button type="button" class="st-btn st-btn-accent" id="tkQrDlPng" style="flex:1">${studioIcon('download', 13)}<span>Скачать PNG</span></button>
              <button type="button" class="st-btn" id="tkQrDlSvg" style="flex:1">${studioIcon('download', 13)}<span>Скачать SVG</span></button>
              <button type="button" class="st-btn" id="tkQrCopyPng" title="Скопировать PNG в буфер">${studioIcon('copy', 13)}<span>Копировать</span></button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ═══════════════════ 4. EXIF / GPS ═══════════════════ -->
    <section class="tk-panel" id="tkPanelExif" data-tk-panel="exif" role="tabpanel">
      <div class="tk-container">
        <div class="tk-head">
          <div>
            <h1 class="tk-h1"><span class="tk-index">04</span>${studioIcon('shieldCheck', 16)}<span>Массовая очистка EXIF / GPS метаданных</span></h1>
            <p class="tk-sub">Для JPEG выполняется бинарный lossless-скраббинг (удаляются APP1 EXIF/XMP, APP13 IPTC, COM; ICC Display P3 и пиксели сохраняются на 100%). Для PNG/WebP или конвертации — чистый пересбор Canvas.</p>
          </div>
          <div class="tk-row">
            <span class="st-badge st-badge-ok">JPEG LOSSLESS</span>
            <span class="st-badge" id="tkExifCountBadge">0 / 30 фото</span>
            <button type="button" class="st-btn st-btn-ghost st-btn-sm" id="tkExifClearBtn">${studioIcon('trash', 13)}<span>Очистить</span></button>
          </div>
        </div>

        <div class="tk-card">
          <label class="tk-drop" id="tkExifDrop">
            <input type="file" id="tkExifInput" accept="image/jpeg,image/png,image/webp" multiple>
            <div class="tk-drop-ic">${studioIcon('shieldCheck', 18)}</div>
            <div class="tk-drop-title">Перетащите 1–30 фотографий (JPG / PNG / WebP)</div>
            <div class="tk-drop-sub">Удаление APP1 EXIF/GPS/XMP, APP13 IPTC, COM · Сохранение 0xFFE2 ICC-профилей · 100% локально</div>
          </label>

          <div class="tk-between">
            <div class="tk-row">
              <div class="tk-field" style="min-width:210px">
                <label class="tk-field-lbl" for="tkExifFormat">Формат сохранения</label>
                <select class="st-select" id="tkExifFormat">
                  <option value="same" selected>Исходный (JPEG без потерь)</option>
                  <option value="image/jpeg">JPEG (lossless для JPG)</option>
                  <option value="image/png">PNG (перекодирование)</option>
                  <option value="image/webp">WebP (перекодирование)</option>
                </select>
              </div>
              <div class="tk-field" style="min-width:170px">
                <label class="tk-field-lbl" for="tkExifQuality">Качество Canvas (<span id="tkExifQualityVal">92%</span>)</label>
                <input type="range" class="st-range" id="tkExifQuality" min="70" max="100" value="92" data-default="92">
              </div>
            </div>

            <div class="tk-row">
              <button type="button" class="st-btn st-btn-sm" id="tkExifReprocessBtn" disabled>${studioIcon('rotateCw', 13)}<span>Переочистить все</span></button>
              <button type="button" class="st-btn st-btn-accent st-btn-sm" id="tkExifZipAllBtn" disabled>${studioIcon('fileArchive', 13)}<span>Скачать все (ZIP)</span></button>
            </div>
          </div>

          <div class="tk-exif-grid" id="tkExifList">
            <div class="st-empty">Перетащите фото выше — инспектор проверит скрытые GPS-координаты, камеру, XMP/IPTC и подготовит чистые копии.</div>
          </div>
        </div>
      </div>
    </section>

    <!-- ═══════════════════ 5. ПАЛИТРА & CSS ═══════════════════ -->
    <section class="tk-panel" id="tkPanelPalette" data-tk-panel="palette" role="tabpanel">
      <div class="tk-container">
        <div class="tk-head">
          <div>
            <h1 class="tk-h1"><span class="tk-index">05</span>${studioIcon('palette', 16)}<span>Экстрактор Палитры и CSS-Градиентов</span></h1>
            <p class="tk-sub">K-Means++ кластеризация 8 доминантных цветов (HEX / RGB / HSL), конструктор CSS-градиентов и скачиваемая SVG-карточка палитры.</p>
          </div>
          <div class="tk-row">
            <button type="button" class="st-btn st-btn-sm" id="tkPalSampleBtn">${studioIcon('sparkles', 13)}<span>Демо-арт</span></button>
            <button type="button" class="st-btn st-btn-accent st-btn-sm" id="tkPalSvgBtn" disabled>${studioIcon('download', 13)}<span>Скачать .SVG палитру</span></button>
          </div>
        </div>

        <div class="tk-split">
          <div class="tk-card">
            <div class="tk-card-head">
              <span class="tk-card-title">${studioIcon('image', 13)}<span>Исходное изображение</span></span>
              <span class="st-badge" id="tkPalImgMeta">Нет изображения</span>
            </div>

            <label class="tk-drop" id="tkPalDrop">
              <input type="file" id="tkPalInput" accept="image/*">
              <div class="tk-drop-ic">${studioIcon('palette', 18)}</div>
              <div class="tk-drop-title">Перетащите картинку или нажмите Ctrl+V</div>
              <div class="tk-drop-sub">Мгновенное извлечение 8 доминантных цветов и подбор CSS-градиента</div>
            </label>

            <div class="tk-ocr-preview-box" id="tkPalPreviewBox" style="display:none">
              <img id="tkPalPreviewImg" alt="Превью палитры">
            </div>
          </div>

          <div class="tk-card">
            <div class="tk-card-head">
              <span class="tk-card-title">${studioIcon('sliders', 13)}<span>CSS-Градиент и код</span></span>
              <div class="tk-row">
                <select class="st-select" id="tkPalGradKind" style="width:auto;min-height:28px;padding:2px 8px">
                  <option value="linear" selected>Linear Gradient</option>
                  <option value="mesh">Mesh / Radial</option>
                  <option value="conic">Conic Gradient</option>
                </select>
                <button type="button" class="st-btn st-btn-sm" id="tkPalShuffleGradBtn">${studioIcon('rotateCw', 13)}<span>Вариант</span></button>
              </div>
            </div>

            <div class="tk-grad-banner" id="tkPalGradBanner" style="background:linear-gradient(135deg,#0f172a,#10b981,#f59e0b)">
              <span class="st-badge" style="background:rgba(0,0,0,0.58);color:#fff" id="tkPalGradLabel">135° · 3 цвета</span>
              <button type="button" class="st-btn st-btn-sm" id="tkPalCopyGradBtn">${studioIcon('copy', 13)}<span>Копировать CSS</span></button>
            </div>

            <div class="st-slider-row">
              <div class="st-slider-head">
                <span class="st-slider-label">Угол градиента</span>
                <span class="st-slider-val" id="tkPalAngleVal">135°</span>
              </div>
              <input type="range" class="st-range" id="tkPalAngle" min="0" max="360" value="135" data-default="135">
            </div>

            <pre class="tk-pre" id="tkPalCssCode" style="max-height:175px">/* Загрузите изображение, чтобы сгенерировать палитру и CSS-градиент */</pre>

            <div class="tk-row">
              <button type="button" class="st-btn st-btn-sm" id="tkPalCopyVarsBtn">${studioIcon('copy', 13)}<span>:root переменные</span></button>
              <button type="button" class="st-btn st-btn-sm" id="tkPalCopyJsonBtn">${studioIcon('copy', 13)}<span>JSON HEX</span></button>
            </div>
          </div>
        </div>

        <div class="tk-card">
          <div class="tk-card-head">
            <span class="tk-card-title">${studioIcon('grid', 13)}<span>8 Доминантных цветов (клик по цвету — в градиент, клик по коду — копировать)</span></span>
            <div class="tk-row">
              <select class="st-select" id="tkPalSort" style="width:auto;min-height:28px;padding:2px 8px">
                <option value="weight" selected>Сортировка: По доле %</option>
                <option value="luma">Сортировка: По яркости</option>
                <option value="hue">Сортировка: По оттенку</option>
              </select>
            </div>
          </div>
          <div class="tk-palette-grid" id="tkPalGrid">
            <div class="st-empty" style="grid-column:1/-1">Загрузите изображение или нажмите «Демо-арт» для извлечения палитры.</div>
          </div>
        </div>
      </div>
    </section>

    <!-- ═══════════════════ 6. DEV & TEXT ═══════════════════ -->
    <section class="tk-panel" id="tkPanelDev" data-tk-panel="dev" role="tabpanel">
      <div class="tk-container">
        <div class="tk-head">
          <div>
            <h1 class="tk-h1"><span class="tk-index">06</span>${studioIcon('terminal', 16)}<span>Dev &amp; Text Утилиты</span></h1>
            <p class="tk-sub">JSON валидатор/форматтер, side-by-side Text Diff, SHA-256 (WebCrypto + Pure-JS fallback для HTTP LAN) и UTF-8/Image Base64.</p>
          </div>
          <div class="tk-subtabs" role="tablist">
            <button type="button" class="st-tab active" data-dev-tab="json">JSON</button>
            <button type="button" class="st-tab" data-dev-tab="diff">Diff</button>
            <button type="button" class="st-tab" data-dev-tab="hash">Hash</button>
            <button type="button" class="st-tab" data-dev-tab="base64">Base64</button>
          </div>
        </div>

        <!-- DEV: JSON -->
        <div class="tk-dev-pane is-active" id="tkDevJson" data-dev-pane="json">
          <div class="tk-card">
            <div class="tk-between">
              <div class="tk-row">
                <button type="button" class="st-btn st-btn-accent st-btn-sm" id="tkJsonPretty2">Pretty (2)</button>
                <button type="button" class="st-btn st-btn-sm" id="tkJsonPretty4">Pretty (4)</button>
                <button type="button" class="st-btn st-btn-sm" id="tkJsonMinify">Minify</button>
                <button type="button" class="st-btn st-btn-sm" id="tkJsonSort">Сортировать ключи</button>
                <button type="button" class="st-btn st-btn-ghost st-btn-sm" id="tkJsonSample">Пример</button>
              </div>
              <div class="tk-row">
                <span class="st-badge" id="tkJsonStatusBadge">Ожидание JSON</span>
                <button type="button" class="st-btn st-btn-sm" id="tkJsonCopy">${studioIcon('copy', 13)}<span>Копировать</span></button>
                <button type="button" class="st-btn st-btn-sm" id="tkJsonDownload">${studioIcon('download', 13)}<span>.json</span></button>
              </div>
            </div>

            <div id="tkJsonErrBox" class="tk-err-box" style="display:none"></div>

            <div class="tk-split-eq">
              <div class="tk-card" style="padding:12px">
                <label class="tk-field-lbl" for="tkJsonInput">Ввод JSON (живая проверка синтаксиса)</label>
                <textarea class="tk-code" id="tkJsonInput" rows="16" placeholder='{"studio": "GigaStudio", "local": true}'></textarea>
              </div>
              <div class="tk-card" style="padding:12px">
                <div class="tk-between">
                  <span class="tk-field-lbl">Подсветка и структура</span>
                  <span class="st-mono st-muted" style="font-size:11px" id="tkJsonMeta">—</span>
                </div>
                <pre class="tk-pre" id="tkJsonHighlight" style="min-height:316px;max-height:420px"></pre>
              </div>
            </div>
          </div>
        </div>

        <!-- DEV: DIFF -->
        <div class="tk-dev-pane" id="tkDevDiff" data-dev-pane="diff">
          <div class="tk-card">
            <div class="tk-between">
              <div class="tk-row">
                <button type="button" class="st-btn st-btn-sm" id="tkDiffSwap">${studioIcon('split', 13)}<span>Поменять A/B</span></button>
                <button type="button" class="st-btn st-btn-ghost st-btn-sm" id="tkDiffSample">Пример</button>
                <label class="tk-check"><input type="checkbox" id="tkDiffIgnoreCase"> Игнор. регистр</label>
                <label class="tk-check"><input type="checkbox" id="tkDiffIgnoreWs"> Игнор. пробелы</label>
              </div>
              <div class="tk-row">
                <span class="st-badge st-badge-ok" id="tkDiffAddedBadge">+0</span>
                <span class="tk-pill-danger" id="tkDiffRemovedBadge">-0</span>
                <span class="st-badge" id="tkDiffSameBadge">=0</span>
                <button type="button" class="st-btn st-btn-sm" id="tkDiffCopyPatch">${studioIcon('copy', 13)}<span>Copy .diff</span></button>
              </div>
            </div>

            <div class="tk-split-eq">
              <div class="tk-card" style="padding:12px">
                <label class="tk-field-lbl" for="tkDiffA">Оригинал (A)</label>
                <textarea class="tk-code" id="tkDiffA" rows="8" placeholder="Вставьте исходный текст..."></textarea>
              </div>
              <div class="tk-card" style="padding:12px">
                <label class="tk-field-lbl" for="tkDiffB">Изменённый (B)</label>
                <textarea class="tk-code" id="tkDiffB" rows="8" placeholder="Вставьте новую версию текста..."></textarea>
              </div>
            </div>

            <div class="tk-diff-wrap">
              <table class="tk-diff-table" id="tkDiffTable">
                <tbody><tr><td class="st-muted" style="padding:18px;text-align:center">Введите тексты выше или нажмите «Пример» для сравнения side-by-side.</td></tr></tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- DEV: HASH -->
        <div class="tk-dev-pane" id="tkDevHash" data-dev-pane="hash">
          <div class="tk-split">
            <div class="tk-card">
              <div class="tk-card-head">
                <span class="tk-card-title">${studioIcon('upload', 13)}<span>Источник данных (Текст или Файл)</span></span>
                <span class="st-badge" id="tkHashSourceMeta">Текст · 0 B</span>
              </div>

              <div class="tk-field">
                <label class="tk-field-lbl" for="tkHashText">Текст для хеширования (WebCrypto + Pure-JS SHA-256)</label>
                <textarea class="tk-code" id="tkHashText" rows="5" placeholder="Введите текст для мгновенного SHA-256 / SHA-1 / SHA-512..."></textarea>
              </div>

              <label class="tk-drop" id="tkHashDrop">
                <input type="file" id="tkHashFileInput">
                <div class="tk-drop-ic">${studioIcon('shieldCheck', 18)}</div>
                <div class="tk-drop-title">Или перетащите любой файл для расчёта контрольной суммы</div>
                <div class="tk-drop-sub">Обработка локально через WebCrypto / Pure-JS SHA-256 · 0 байт в сеть</div>
              </label>
            </div>

            <div class="tk-card">
              <div class="tk-card-head">
                <span class="tk-card-title">${studioIcon('cpu', 13)}<span>Контрольные суммы</span></span>
                <label class="tk-check"><input type="checkbox" id="tkHashUpper"> UPPERCASE</label>
              </div>

              <div class="st-col" id="tkHashList">
                <div class="tk-hash-row" data-hash-row="SHA-256">
                  <span class="st-badge st-badge-accent">SHA-256</span>
                  <span class="tk-hash-val" id="tkHashVal256">—</span>
                  <button type="button" class="st-btn st-btn-sm" data-copy-hash="SHA-256" title="Копировать SHA-256" aria-label="Копировать SHA-256">${studioIcon('copy', 13)}</button>
                </div>
                <div class="tk-hash-row" data-hash-row="SHA-1">
                  <span class="st-badge">SHA-1</span>
                  <span class="tk-hash-val" id="tkHashVal1">—</span>
                  <button type="button" class="st-btn st-btn-sm" data-copy-hash="SHA-1" title="Копировать SHA-1" aria-label="Копировать SHA-1">${studioIcon('copy', 13)}</button>
                </div>
                <div class="tk-hash-row" data-hash-row="SHA-384">
                  <span class="st-badge">SHA-384</span>
                  <span class="tk-hash-val" id="tkHashVal384">—</span>
                  <button type="button" class="st-btn st-btn-sm" data-copy-hash="SHA-384" title="Копировать SHA-384" aria-label="Копировать SHA-384">${studioIcon('copy', 13)}</button>
                </div>
                <div class="tk-hash-row" data-hash-row="SHA-512">
                  <span class="st-badge">SHA-512</span>
                  <span class="tk-hash-val" id="tkHashVal512">—</span>
                  <button type="button" class="st-btn st-btn-sm" data-copy-hash="SHA-512" title="Копировать SHA-512" aria-label="Копировать SHA-512">${studioIcon('copy', 13)}</button>
                </div>
              </div>

              <div class="st-divider"></div>

              <div class="tk-field">
                <div class="tk-between">
                  <label class="tk-field-lbl" for="tkHashVerify">Сверить ожидаемый хеш</label>
                  <span class="st-badge" id="tkHashVerifyStatus">Вставьте контрольную сумму</span>
                </div>
                <input type="text" class="st-input st-mono" id="tkHashVerify" placeholder="Вставьте SHA-256 / SHA-1 / SHA-512 для мгновенной сверки...">
              </div>
            </div>
          </div>
        </div>

        <!-- DEV: BASE64 -->
        <div class="tk-dev-pane" id="tkDevBase64" data-dev-pane="base64">
          <div class="tk-split-eq">
            <div class="tk-card">
              <div class="tk-card-head">
                <span class="tk-card-title">${studioIcon('type', 13)}<span>Текст / Base64 (UTF-8)</span></span>
                <label class="tk-check"><input type="checkbox" id="tkB64UrlSafe"> URL-safe (- _)</label>
              </div>
              <div class="tk-field">
                <label class="tk-field-lbl" for="tkB64Plain">Обычный текст (UTF-8 / Кириллица)</label>
                <textarea class="tk-code" id="tkB64Plain" rows="6" placeholder="Введите текст для кодирования в Base64..."></textarea>
              </div>
              <div class="tk-row">
                <button type="button" class="st-btn st-btn-accent st-btn-sm" id="tkB64EncodeBtn">Кодировать в Base64</button>
                <button type="button" class="st-btn st-btn-sm" id="tkB64DecodeBtn">Декодировать в текст</button>
                <button type="button" class="st-btn st-btn-ghost st-btn-sm" id="tkB64CopyOut">${studioIcon('copy', 13)}<span>Копировать</span></button>
              </div>
              <div class="tk-field">
                <label class="tk-field-lbl" for="tkB64Encoded">Base64 строка</label>
                <textarea class="tk-code" id="tkB64Encoded" rows="6" placeholder="SGVsbG8gR2lnYVN0dWRpbyE="></textarea>
              </div>
            </div>

            <div class="tk-card">
              <div class="tk-card-head">
                <span class="tk-card-title">${studioIcon('image', 13)}<span>Картинка / Файл и Data URI</span></span>
                <span class="st-badge" id="tkB64FileMeta">Нет файла</span>
              </div>

              <label class="tk-drop" id="tkB64Drop">
                <input type="file" id="tkB64FileInput">
                <div class="tk-drop-ic">${studioIcon('upload', 18)}</div>
                <div class="tk-drop-title">Перетащите картинку или файл → Data URI</div>
                <div class="tk-drop-sub">Генерирует data:image/...;base64, готовый &lt;img&gt; и CSS url()</div>
              </label>

              <div class="tk-field">
                <label class="tk-field-lbl" for="tkB64DataUri">Data URI (можно вставить свой data:image/... для превью и скачивания)</label>
                <textarea class="tk-code" id="tkB64DataUri" rows="5" placeholder="data:image/png;base64,..."></textarea>
              </div>

              <div class="tk-row">
                <button type="button" class="st-btn st-btn-sm" id="tkB64CopyDataUri">${studioIcon('copy', 13)}<span>Data URI</span></button>
                <button type="button" class="st-btn st-btn-sm" id="tkB64CopyImgTag">${studioIcon('copy', 13)}<span>&lt;img&gt;</span></button>
                <button type="button" class="st-btn st-btn-sm" id="tkB64CopyCssUrl">${studioIcon('copy', 13)}<span>CSS url()</span></button>
                <button type="button" class="st-btn st-btn-accent st-btn-sm" id="tkB64DownloadBtn" disabled>${studioIcon('download', 13)}<span>Скачать файл</span></button>
              </div>

              <img class="tk-b64-preview" id="tkB64ImgPreview" alt="Превью Base64" style="display:none">
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>

  <footer class="st-statusbar">
    <span id="tkStatusLeft">AI-OCR · Готов к распознаванию (RU + EN)</span>
    <span id="tkStatusRight">0 байт в облако · WebAssembly / WebCrypto / Binary JPEG / Streams</span>
  </footer>
</div>`;
}

export const STUDIO_TOOLKIT_CLIENT_SCRIPT: string = String.raw`(function () {
  'use strict';

  const API = window.STUDIO_API || {};

  // Crisp 1.75px inline SVG helper for dynamic rows/buttons
  const SVG_ICONS = {
    download: '<path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M4 19h16"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    close: '<path d="M18 6 6 18"/><path d="M6 6l12 12"/>',
    check: '<path d="M20 6 9 17l-5-5"/>'
  };

  function svgIco(name, size) {
    const s = size || 13;
    return '<svg class="st-ico" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (SVG_ICONS[name] || '') + '</svg>';
  }

  function toast(msg, kind) {
    if (typeof API.toast === 'function') {
      API.toast(msg, kind);
      return;
    }
    const el = document.getElementById('tkStatusLeft');
    if (el) el.textContent = String(msg || '');
  }

  function esc(s) {
    if (typeof API.esc === 'function') return API.esc(s);
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtBytes(bytes) {
    if (typeof API.fmtBytes === 'function') return API.fmtBytes(bytes);
    let n = Number(bytes);
    if (!isFinite(n) || n <= 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB'];
    let i = 0;
    while (n >= 1024 && i < units.length - 1) {
      n /= 1024;
      i += 1;
    }
    return n.toFixed(i === 0 ? 0 : n >= 10 ? 1 : 2) + ' ' + units[i];
  }

  function downloadBlob(blob, filename) {
    if (typeof API.downloadBlob === 'function') {
      API.downloadBlob(blob, filename);
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || 'gigastudio-export';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      a.remove();
      URL.revokeObjectURL(url);
    }, 1500);
  }

  async function copyText(text, label) {
    const str = String(text == null ? '' : text);
    if (!str) {
      toast('Нечего копировать', 'warn');
      return false;
    }
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(str);
      } else {
        const ta = document.createElement('textarea');
        ta.value = str;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      toast((label || 'Скопировано') + ' в буфер обмена', 'ok');
      return true;
    } catch (_e) {
      toast('Не удалось скопировать в буфер', 'err');
      return false;
    }
  }

  const loadedScripts = {};
  function loadScriptOnce(url) {
    if (loadedScripts[url]) return loadedScripts[url];
    loadedScripts[url] = new Promise(function (resolve, reject) {
      const s = document.createElement('script');
      s.src = url;
      s.async = true;
      s.crossOrigin = 'anonymous';
      s.onload = function () { resolve(); };
      s.onerror = function () {
        delete loadedScripts[url];
        reject(new Error('Не удалось загрузить скрипт: ' + url));
      };
      document.head.appendChild(s);
    });
    return loadedScripts[url];
  }

  function wireDropzone(zoneEl, inputEl, onFiles) {
    if (!zoneEl || !inputEl) return;
    let dragDepth = 0;
    zoneEl.addEventListener('dragenter', function (ev) {
      ev.preventDefault();
      dragDepth += 1;
      zoneEl.classList.add('is-drag');
    });
    zoneEl.addEventListener('dragover', function (ev) {
      ev.preventDefault();
      if (ev.dataTransfer) ev.dataTransfer.dropEffect = 'copy';
    });
    zoneEl.addEventListener('dragleave', function (ev) {
      ev.preventDefault();
      dragDepth = Math.max(0, dragDepth - 1);
      if (dragDepth === 0) zoneEl.classList.remove('is-drag');
    });
    zoneEl.addEventListener('drop', function (ev) {
      ev.preventDefault();
      dragDepth = 0;
      zoneEl.classList.remove('is-drag');
      const dt = ev.dataTransfer;
      if (dt && dt.files && dt.files.length > 0) {
        onFiles(Array.from(dt.files));
      }
    });
    inputEl.addEventListener('change', function () {
      if (inputEl.files && inputEl.files.length > 0) {
        onFiles(Array.from(inputEl.files));
      }
      inputEl.value = '';
    });
  }

  // ═══════════════════════════════════════════════════════════════
  // TOP-LEVEL TOOL TABS + PER-TAB FOOTER STATUS (NEVER STALE!)
  // ═══════════════════════════════════════════════════════════════
  const VALID_TABS = ['ocr', 'zip', 'qr', 'exif', 'palette', 'dev'];
  let activeTab = 'ocr';
  const tabBtns = Array.from(document.querySelectorAll('[data-tk-tab]'));
  const tabPanels = Array.from(document.querySelectorAll('[data-tk-panel]'));
  const globalHintEl = document.getElementById('tkGlobalHint');
  const statusLeftEl = document.getElementById('tkStatusLeft');

  const TAB_HINTS = {
    ocr: 'Ctrl+V — мгновенная вставка скриншота в OCR',
    zip: 'Pure-JS PKZIP + CompressionStream',
    qr: 'Pure-JS Reed-Solomon · PNG / SVG + Логотип',
    exif: 'Бинарный JPEG Lossless + APP1/IPTC/COM',
    palette: 'K-Means++ 8 цветов + CSS + SVG',
    dev: 'JSON · LCS Diff · SHA-256 · Base64'
  };

  const TAB_STATUS_DEFAULTS = {
    ocr: 'AI-OCR · Готов к распознаванию (RU + EN)',
    zip: 'ZIP / .siq · Готов к упаковке и распаковке',
    qr: 'QR-код · Pure-JS Reed-Solomon (ISO 18004)',
    exif: 'EXIF / GPS · Бинарный JPEG Lossless-скраббер готов',
    palette: 'Палитра · K-Means++ (8 цветов) + CSS / SVG',
    dev: 'Dev & Text · JSON · LCS Diff · SHA-256 · Base64'
  };

  const tabStatus = {
    ocr: TAB_STATUS_DEFAULTS.ocr,
    zip: TAB_STATUS_DEFAULTS.zip,
    qr: TAB_STATUS_DEFAULTS.qr,
    exif: TAB_STATUS_DEFAULTS.exif,
    palette: TAB_STATUS_DEFAULTS.palette,
    dev: TAB_STATUS_DEFAULTS.dev
  };

  function setStatus(leftText, tabId) {
    const targetTab = tabId || activeTab;
    if (leftText) {
      tabStatus[targetTab] = leftText;
    }
    if (statusLeftEl && targetTab === activeTab) {
      statusLeftEl.textContent = tabStatus[activeTab] || TAB_STATUS_DEFAULTS[activeTab] || '';
    }
  }

  function activateTab(tabId, pushHash) {
    if (VALID_TABS.indexOf(tabId) === -1) tabId = 'ocr';
    activeTab = tabId;
    tabBtns.forEach(function (btn) {
      const on = btn.getAttribute('data-tk-tab') === tabId;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    tabPanels.forEach(function (p) {
      p.classList.toggle('is-active', p.getAttribute('data-tk-panel') === tabId);
    });
    if (globalHintEl) globalHintEl.textContent = TAB_HINTS[tabId] || '';
    // Immediately refresh bottom status bar for the active tab (never stale from another tab!)
    if (statusLeftEl) {
      statusLeftEl.textContent = tabStatus[tabId] || TAB_STATUS_DEFAULTS[tabId] || '';
    }
    if (pushHash) {
      try {
        history.replaceState(null, '', '#' + tabId);
      } catch (_e) { /* ignore */ }
    }
    if (tabId === 'qr') {
      renderQrPreview();
    }
  }

  tabBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      activateTab(btn.getAttribute('data-tk-tab') || 'ocr', true);
    });
  });

  // ═══════════════════════════════════════════════════════════════
  // SHARED PURE-JS PKZIP ENGINE (CRC32 + STORE + DEFLATE-RAW)
  // ═══════════════════════════════════════════════════════════════
  const CRC32_TABLE = (function () {
    const t = new Uint32Array(256);
    for (let i = 0; i < 256; i += 1) {
      let c = i;
      for (let k = 0; k < 8; k += 1) {
        c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      }
      t[i] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i += 1) {
      c = CRC32_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    }
    return (c ^ 0xffffffff) >>> 0;
  }

  const HAS_DEFLATE_RAW = (function () {
    try {
      if (typeof CompressionStream !== 'function' || typeof DecompressionStream !== 'function') return false;
      new CompressionStream('deflate-raw');
      return true;
    } catch (_e) {
      return false;
    }
  })();

  async function deflateRawBytes(bytes) {
    const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'));
    const ab = await new Response(stream).arrayBuffer();
    return new Uint8Array(ab);
  }

  async function inflateRawBytes(bytes) {
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    const ab = await new Response(stream).arrayBuffer();
    return new Uint8Array(ab);
  }

  const INCOMPRESSIBLE_EXT_RE = /\.(jpg|jpeg|png|webp|gif|avif|mp4|webm|mkv|mov|mp3|ogg|m4a|aac|flac|zip|7z|rar|gz|br|zst|siq|pdf)$/i;

  function toDosDateTime(ts) {
    const d = new Date(ts || Date.now());
    const year = Math.max(1980, Math.min(2107, d.getFullYear()));
    const dosTime = ((d.getHours() & 0x1f) << 11) | ((d.getMinutes() & 0x3f) << 5) | ((d.getSeconds() >> 1) & 0x1f);
    const dosDate = (((year - 1980) & 0x7f) << 9) | (((d.getMonth() + 1) & 0x0f) << 5) | (d.getDate() & 0x1f);
    return { dosTime: dosTime, dosDate: dosDate };
  }

  async function buildZipBlob(entries, useDeflate) {
    const enc = new TextEncoder();
    const localParts = [];
    const cdParts = [];
    let offset = 0;
    const usedNames = {};

    for (let i = 0; i < entries.length; i += 1) {
      const entry = entries[i];
      let cleanName = String(entry.name || ('file_' + (i + 1))).replace(/\\/g, '/').replace(/^\/+/, '');
      if (usedNames[cleanName]) {
        const dot = cleanName.lastIndexOf('.');
        const suffix = '_' + (usedNames[cleanName] + 1);
        usedNames[cleanName] += 1;
        cleanName = dot > 0 ? cleanName.slice(0, dot) + suffix + cleanName.slice(dot) : cleanName + suffix;
      } else {
        usedNames[cleanName] = 1;
      }

      const nameBytes = enc.encode(cleanName);
      const rawBytes = entry.bytes instanceof Uint8Array ? entry.bytes : new Uint8Array(entry.bytes);
      const fileCrc = crc32(rawBytes);
      let payload = rawBytes;
      let method = 0;

      if (useDeflate && HAS_DEFLATE_RAW && rawBytes.length > 64 && !INCOMPRESSIBLE_EXT_RE.test(cleanName)) {
        try {
          const comp = await deflateRawBytes(rawBytes);
          if (comp.length < rawBytes.length) {
            payload = comp;
            method = 8;
          }
        } catch (_e) {
          payload = rawBytes;
          method = 0;
        }
      }

      const dt = toDosDateTime(entry.lastModified);
      const lfh = new Uint8Array(30 + nameBytes.length);
      const lv = new DataView(lfh.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true);
      lv.setUint16(8, method, true);
      lv.setUint16(10, dt.dosTime, true);
      lv.setUint16(12, dt.dosDate, true);
      lv.setUint32(14, fileCrc, true);
      lv.setUint32(18, payload.length, true);
      lv.setUint32(22, rawBytes.length, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      lfh.set(nameBytes, 30);

      localParts.push(lfh, payload);

      const cdfh = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(cdfh.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, method, true);
      cv.setUint16(12, dt.dosTime, true);
      cv.setUint16(14, dt.dosDate, true);
      cv.setUint32(16, fileCrc, true);
      cv.setUint32(20, payload.length, true);
      cv.setUint32(24, rawBytes.length, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      cdfh.set(nameBytes, 46);

      cdParts.push(cdfh);
      offset += lfh.length + payload.length;
    }

    let cdSize = 0;
    for (let i = 0; i < cdParts.length; i += 1) cdSize += cdParts[i].length;

    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, cdSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    return new Blob(localParts.concat(cdParts, [eocd]), { type: 'application/zip' });
  }

  const CP866_HIGH =
    'АБВГДЕЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдежзийклмноп░▒▓│┤╡╢╖╕╣║╗╝╜╛┐└┴┬├─┼╞╟╚╔╩╦╠═╬╧╨╤╥╙╘╒╓╫╪┘┌█▄▌▐▀' +
    'рстуфхцчшщъыьэюяЁёЄєЇїЎў°∙·√№¤■\u00a0';

  function decodeZipFilename(bytes, isUtf8) {
    if (isUtf8) {
      return new TextDecoder('utf-8').decode(bytes);
    }
    try {
      return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } catch (_e) {
      let out = '';
      for (let i = 0; i < bytes.length; i += 1) {
        const b = bytes[i];
        out += b < 128 ? String.fromCharCode(b) : (CP866_HIGH[b - 128] || '?');
      }
      return out;
    }
  }

  function parseZipEntries(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer);
    const dv = new DataView(arrayBuffer);
    if (bytes.length < 22) throw new Error('Файл слишком мал для ZIP-архива');

    const minPos = Math.max(0, bytes.length - 65557);
    let eocdPos = -1;
    for (let pos = bytes.length - 22; pos >= minPos; pos -= 1) {
      if (dv.getUint32(pos, true) === 0x06054b50) {
        const commentLen = dv.getUint16(pos + 20, true);
        if (pos + 22 + commentLen === bytes.length) {
          eocdPos = pos;
          break;
        }
      }
    }
    if (eocdPos === -1) throw new Error('Не найдена сигнатура ZIP (EOCD)');

    const totalEntries = dv.getUint16(eocdPos + 10, true);
    const cdSize = dv.getUint32(eocdPos + 12, true);
    const cdOffset = dv.getUint32(eocdPos + 16, true);
    if (cdOffset + cdSize > bytes.length) throw new Error('Повреждён каталог ZIP-архива');

    const entries = [];
    let p = cdOffset;
    for (let i = 0; i < totalEntries && p + 46 <= cdOffset + cdSize; i += 1) {
      if (dv.getUint32(p, true) !== 0x02014b50) break;
      const flags = dv.getUint16(p + 8, true);
      const method = dv.getUint16(p + 10, true);
      const entryCrc = dv.getUint32(p + 16, true);
      const compSize = dv.getUint32(p + 20, true);
      const uncompSize = dv.getUint32(p + 24, true);
      const nameLen = dv.getUint16(p + 28, true);
      const extraLen = dv.getUint16(p + 30, true);
      const commentLen = dv.getUint16(p + 32, true);
      const localOffset = dv.getUint32(p + 42, true);
      const nameBytes = bytes.subarray(p + 46, p + 46 + nameLen);
      const name = decodeZipFilename(nameBytes, (flags & 0x0800) !== 0);
      p += 46 + nameLen + extraLen + commentLen;

      if (name.endsWith('/')) continue;
      entries.push({
        index: entries.length,
        name: name,
        method: method,
        encrypted: (flags & 0x0001) !== 0,
        crc: entryCrc,
        compSize: compSize,
        uncompSize: uncompSize,
        localOffset: localOffset
      });
    }
    return { bytes: bytes, dv: dv, entries: entries };
  }

  async function extractZipEntryBytes(archive, entry) {
    if (entry.encrypted) throw new Error('Файл защищён паролем (шифрование ZIP не поддерживается)');
    const off = entry.localOffset;
    if (off + 30 > archive.bytes.length || archive.dv.getUint32(off, true) !== 0x04034b50) {
      throw new Error('Повреждён локальный заголовок записи');
    }
    const localNameLen = archive.dv.getUint16(off + 26, true);
    const localExtraLen = archive.dv.getUint16(off + 28, true);
    const dataStart = off + 30 + localNameLen + localExtraLen;
    const dataEnd = dataStart + entry.compSize;
    if (dataEnd > archive.bytes.length) throw new Error('Выход за пределы архива');
    const compBytes = archive.bytes.subarray(dataStart, dataEnd);

    if (entry.method === 0) {
      return compBytes.slice();
    }
    if (entry.method === 8) {
      if (!HAS_DEFLATE_RAW) throw new Error('Ваш браузер не поддерживает DecompressionStream(deflate-raw)');
      return await inflateRawBytes(compBytes);
    }
    throw new Error('Неподдерживаемый метод сжатия ZIP: #' + entry.method);
  }

  // ═══════════════════════════════════════════════════════════════
  // TOOL 1: AI-OCR (TESSERACT.JS v5 CDN + SAME-ORIGIN TESSDATA + STUDIO_HANDOFF.save)
  // ═══════════════════════════════════════════════════════════════
  const TESSERACT_CDN = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
  const ocrDrop = document.getElementById('tkOcrDrop');
  const ocrInput = document.getElementById('tkOcrInput');
  const ocrPreviewBox = document.getElementById('tkOcrPreviewBox');
  const ocrPreviewImg = document.getElementById('tkOcrPreviewImg');
  const ocrFileMeta = document.getElementById('tkOcrFileMeta');
  const ocrLangSel = document.getElementById('tkOcrLang');
  const ocrAutoRun = document.getElementById('tkOcrAutoRun');
  const ocrEnhance = document.getElementById('tkOcrEnhance');
  const ocrInvert = document.getElementById('tkOcrInvert');
  const ocrRunBtn = document.getElementById('tkOcrRunBtn');
  const ocrCancelBtn = document.getElementById('tkOcrCancelBtn');
  const ocrProgWrap = document.getElementById('tkOcrProgressWrap');
  const ocrStatusText = document.getElementById('tkOcrStatusText');
  const ocrPctText = document.getElementById('tkOcrPctText');
  const ocrProgFill = document.getElementById('tkOcrProgressFill');
  const ocrOutput = document.getElementById('tkOcrOutput');
  const ocrConfBadge = document.getElementById('tkOcrConfBadge');
  const ocrTextStats = document.getElementById('tkOcrTextStats');
  const ocrCopyBtn = document.getElementById('tkOcrCopyBtn');
  const ocrUnwrapBtn = document.getElementById('tkOcrUnwrapBtn');
  const ocrDownloadBtn = document.getElementById('tkOcrDownloadBtn');
  const ocrDocsBtn = document.getElementById('tkOcrDocsBtn');
  const ocrSampleBtn = document.getElementById('tkOcrSampleBtn');
  const ocrClearBtn = document.getElementById('tkOcrClearBtn');

  let ocrFile = null;
  let ocrObjectUrl = null;
  let cachedOcrWorker = null;
  let cachedOcrLang = '';
  let ocrActiveWorker = null;
  let ocrCancelled = false;
  let ocrRunning = false;

  function handleOcrLogger(m) {
    if (ocrCancelled || !ocrRunning || !m) return;
    const pct = typeof m.progress === 'number' ? m.progress * 100 : 0;
    const st = String(m.status || '');
    const weighted = st.indexOf('recognizing') !== -1 ? (25 + pct * 0.75) : (5 + pct * 0.2);
    setOcrProgress(weighted, translateOcrStatus(st, pct));
  }

  async function disposeCachedOcrWorker() {
    const worker = cachedOcrWorker;
    cachedOcrWorker = null;
    cachedOcrLang = '';
    if (ocrActiveWorker === worker) ocrActiveWorker = null;
    if (worker) {
      try { await worker.terminate(); } catch (_e) { /* ignore */ }
    }
  }

  window.addEventListener('pagehide', function () {
    const worker = cachedOcrWorker || ocrActiveWorker;
    cachedOcrWorker = null;
    cachedOcrLang = '';
    ocrActiveWorker = null;
    if (worker) {
      try {
        const termRes = worker.terminate();
        if (termRes && typeof termRes.catch === 'function') {
          termRes.catch(function () {});
        }
      } catch (_e) { /* ignore */ }
    }
  });

  function updateOcrTextStats() {
    if (!ocrOutput || !ocrTextStats) return;
    const text = ocrOutput.value;
    const trimmed = text.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    ocrTextStats.textContent = words + ' слов · ' + text.length + ' симв.';
  }

  if (ocrOutput) {
    ocrOutput.addEventListener('input', updateOcrTextStats);
  }

  function translateOcrStatus(status, pct) {
    const p = Math.round(Math.max(0, Math.min(100, pct)));
    const st = String(status || '').toLowerCase();
    if (st.indexOf('loading tesseract core') !== -1) return 'Загрузка WASM-ядра...';
    if (st.indexOf('initializing tesseract') !== -1) return 'Инициализация нейросети...';
    if (st.indexOf('loading language') !== -1) return 'Загрузка языковой модели (RU/EN)...';
    if (st.indexOf('initializing api') !== -1) return 'Подготовка OCR движка...';
    if (st.indexOf('recognizing text') !== -1) return 'Распознавание текста ' + p + '%';
    return status ? ('Нейросеть: ' + status) : 'Обработка...';
  }

  function setOcrProgress(pct, label) {
    if (!ocrProgWrap) return;
    ocrProgWrap.classList.remove('is-hidden');
    const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
    if (ocrProgFill) ocrProgFill.style.width = clamped.toFixed(1) + '%';
    if (ocrPctText) ocrPctText.textContent = Math.round(clamped) + '%';
    if (ocrStatusText && label) ocrStatusText.textContent = label;
  }

  function loadOcrImage(file) {
    if (!file) return;
    if (ocrObjectUrl) URL.revokeObjectURL(ocrObjectUrl);
    ocrFile = file;
    ocrObjectUrl = URL.createObjectURL(file);
    if (ocrPreviewImg) ocrPreviewImg.src = ocrObjectUrl;
    if (ocrPreviewBox) ocrPreviewBox.style.display = 'flex';
    if (ocrFileMeta) ocrFileMeta.textContent = (file.name || 'clipboard.png') + ' · ' + fmtBytes(file.size);
    if (ocrRunBtn) ocrRunBtn.disabled = false;
    if (ocrConfBadge) ocrConfBadge.style.display = 'none';
    setStatus('AI-OCR · Загружено: ' + (file.name || 'Скриншот из буфера'), 'ocr');
    if (ocrAutoRun && ocrAutoRun.checked && !ocrRunning) {
      runOcr();
    }
  }

  async function buildOcrSource(file) {
    const needEnhance = !!(ocrEnhance && ocrEnhance.checked);
    const needInvert = !!(ocrInvert && ocrInvert.checked);
    if (!needEnhance && !needInvert) return file;

    const bmp = await createImageBitmap(file);
    const canvas = document.createElement('canvas');
    canvas.width = bmp.width;
    canvas.height = bmp.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      bmp.close();
      return file;
    }
    ctx.drawImage(bmp, 0, 0);
    bmp.close();

    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      let r = d[i];
      let g = d[i + 1];
      let b = d[i + 2];
      if (needInvert) {
        r = 255 - r;
        g = 255 - g;
        b = 255 - b;
      }
      if (needEnhance) {
        let gray = 0.299 * r + 0.587 * g + 0.114 * b;
        gray = (gray - 128) * 1.65 + 128;
        gray = Math.max(0, Math.min(255, gray));
        r = gray;
        g = gray;
        b = gray;
      }
      d[i] = r;
      d[i + 1] = g;
      d[i + 2] = b;
    }
    ctx.putImageData(imgData, 0, 0);
    return canvas;
  }

  async function runOcr() {
    if (!ocrFile || ocrRunning) return;
    ocrRunning = true;
    ocrCancelled = false;
    if (ocrRunBtn) ocrRunBtn.disabled = true;
    if (ocrCancelBtn) ocrCancelBtn.style.display = '';
    if (ocrConfBadge) ocrConfBadge.style.display = 'none';
    const lang = ocrLangSel ? ocrLangSel.value : 'rus+eng';
    const t0 = performance.now();

    try {
      const langPath = window.location.origin + '/api/studio/tessdata';
      const hasCachedWorker = !!(cachedOcrWorker && cachedOcrLang === lang);
      if (hasCachedWorker) {
        setOcrProgress(18, 'Распознавание текста (кэш)...');
      } else {
        setOcrProgress(4, 'Загрузка нейросети Tesseract.js v5...');
        if (!window.Tesseract) {
          await loadScriptOnce(TESSERACT_CDN);
        }
        if (ocrCancelled) return;
        if (!window.Tesseract) throw new Error('Tesseract.js не инициализировался');
      }

      const source = await buildOcrSource(ocrFile);
      if (ocrCancelled) return;

      let result = null;
      if (typeof window.Tesseract.createWorker === 'function') {
        let worker = cachedOcrWorker && cachedOcrLang === lang ? cachedOcrWorker : null;
        if (!worker) {
          if (cachedOcrWorker) {
            await disposeCachedOcrWorker();
            if (ocrCancelled) return;
          }
          worker = await window.Tesseract.createWorker(lang, 1, {
            langPath: langPath,
            gzip: true,
            logger: handleOcrLogger,
          });
          if (ocrCancelled) {
            try { await worker.terminate(); } catch (_e) { /* ignore */ }
            return;
          }
          cachedOcrWorker = worker;
          cachedOcrLang = lang;
        }
        ocrActiveWorker = worker;
        try {
          result = await worker.recognize(source);
        } catch (recErr) {
          if (cachedOcrWorker === worker) {
            cachedOcrWorker = null;
            cachedOcrLang = '';
          }
          try { await worker.terminate(); } catch (_e) { /* ignore */ }
          throw recErr;
        } finally {
          if (ocrActiveWorker === worker) ocrActiveWorker = null;
        }
      } else {
        result = await window.Tesseract.recognize(source, lang, {
          langPath: langPath,
          gzip: true,
          logger: handleOcrLogger,
        });
      }

      if (ocrCancelled) return;
      const text = result && result.data && typeof result.data.text === 'string' ? result.data.text.trim() : '';
      const conf = result && result.data && typeof result.data.confidence === 'number' ? Math.round(result.data.confidence) : null;
      const elapsed = ((performance.now() - t0) / 1000).toFixed(1);

      if (ocrOutput) ocrOutput.value = text;
      updateOcrTextStats();
      setOcrProgress(100, 'Готово за ' + elapsed + ' сек');
      if (ocrConfBadge && conf != null) {
        ocrConfBadge.textContent = 'Уверенность: ' + conf + '%';
        ocrConfBadge.style.display = '';
      }
      toast(text ? 'Текст распознан за ' + elapsed + ' сек' : 'Текст на изображении не найден', text ? 'ok' : 'warn');
      setStatus('AI-OCR · Распознано за ' + elapsed + ' сек' + (conf != null ? ' (' + conf + '%)' : ''), 'ocr');
    } catch (err) {
      if (!ocrCancelled) {
        const msg = err && err.message ? err.message : String(err);
        setOcrProgress(0, 'Ошибка: ' + msg);
        toast('Ошибка AI-OCR: ' + msg, 'err');
      }
    } finally {
      ocrRunning = false;
      if (ocrRunBtn) ocrRunBtn.disabled = !ocrFile;
      if (ocrCancelBtn) ocrCancelBtn.style.display = 'none';
    }
  }

  wireDropzone(ocrDrop, ocrInput, function (files) {
    if (files[0]) loadOcrImage(files[0]);
  });

  if (ocrRunBtn) ocrRunBtn.addEventListener('click', runOcr);

  if (ocrCancelBtn) {
    ocrCancelBtn.addEventListener('click', async function () {
      ocrCancelled = true;
      const worker = ocrActiveWorker || cachedOcrWorker;
      ocrActiveWorker = null;
      if (cachedOcrWorker === worker) {
        cachedOcrWorker = null;
        cachedOcrLang = '';
      }
      if (worker) {
        try { await worker.terminate(); } catch (_e) { /* ignore */ }
      }
      setOcrProgress(0, 'Отменено пользователем');
      toast('Распознавание остановлено', 'warn');
    });
  }

  if (ocrCopyBtn) {
    ocrCopyBtn.addEventListener('click', function () {
      copyText(ocrOutput ? ocrOutput.value : '', 'Текст OCR');
    });
  }

  if (ocrUnwrapBtn) {
    ocrUnwrapBtn.addEventListener('click', function () {
      if (!ocrOutput || !ocrOutput.value.trim()) return;
      const cleaned = ocrOutput.value
        .replace(/\r\n/g, '\n')
        .replace(/([a-zA-Zа-яА-ЯёЁ0-9,;:])\n([a-zа-яё0-9])/g, '$1 $2')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
      ocrOutput.value = cleaned;
      updateOcrTextStats();
      toast('Лишние переносы строк убраны', 'ok');
    });
  }

  if (ocrDownloadBtn) {
    ocrDownloadBtn.addEventListener('click', function () {
      const text = ocrOutput ? ocrOutput.value : '';
      if (!text.trim()) {
        toast('Нет текста для скачивания', 'warn');
        return;
      }
      const base = ocrFile && ocrFile.name ? ocrFile.name.replace(/\.[^.]+$/, '') : 'ocr-text';
      downloadBlob(new Blob([text], { type: 'text/plain;charset=utf-8' }), base + '-ocr.txt');
      toast('Файл .txt скачан', 'ok');
    });
  }

  if (ocrClearBtn) {
    ocrClearBtn.addEventListener('click', function () {
      if (ocrObjectUrl) URL.revokeObjectURL(ocrObjectUrl);
      ocrObjectUrl = null;
      ocrFile = null;
      if (ocrPreviewBox) ocrPreviewBox.style.display = 'none';
      if (ocrPreviewImg) ocrPreviewImg.removeAttribute('src');
      if (ocrFileMeta) ocrFileMeta.textContent = 'Нет файла';
      if (ocrOutput) ocrOutput.value = '';
      if (ocrRunBtn) ocrRunBtn.disabled = true;
      if (ocrProgWrap) ocrProgWrap.classList.add('is-hidden');
      if (ocrConfBadge) ocrConfBadge.style.display = 'none';
      updateOcrTextStats();
      setStatus(TAB_STATUS_DEFAULTS.ocr, 'ocr');
    });
  }

  if (ocrSampleBtn) {
    ocrSampleBtn.addEventListener('click', function () {
      const c = document.createElement('canvas');
      c.width = 760;
      c.height = 280;
      const ctx = c.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 34px Inter, Arial, sans-serif';
      ctx.fillText('GigaStudio AI-OCR Demo', 44, 72);
      ctx.font = '26px Inter, Arial, sans-serif';
      ctx.fillStyle = '#1e293b';
      ctx.fillText('Привет! Это локальное распознавание текста.', 44, 134);
      ctx.fillText('Работает в браузере без ключей и облака.', 44, 182);
      ctx.font = '22px monospace';
      ctx.fillStyle = '#0f766e';
      ctx.fillText('RU + EN · Tesseract.js v5 · 100% Local', 44, 236);
      c.toBlob(function (blob) {
        if (!blob) return;
        const sampleFile = new File([blob], 'demo-ocr-ru-en.png', { type: 'image/png' });
        loadOcrImage(sampleFile);
      }, 'image/png');
    });
  }

  // Handoff to /studio/docs directly via window.STUDIO_HANDOFF.save('docs', ...)
  async function handoffOcrToDocs() {
    const text = ocrOutput ? ocrOutput.value.trim() : '';
    if (!text) {
      toast('Сначала распознайте или введите текст', 'warn');
      return;
    }
    const baseName = ocrFile && ocrFile.name ? ocrFile.name.replace(/\.[^.]+$/, '') : 'ocr-result';
    const title = 'OCR · ' + baseName;
    const filename = 'ocr-result.txt';
    const mdContent = '# ' + title + '\n\n' + text + '\n';
    const nowTime = new Date().toLocaleTimeString('ru-RU');

    try {
      localStorage.setItem('gigastudio_smart_docs_v1', JSON.stringify({
        title: title,
        content: mdContent,
        savedAt: nowTime
      }));
    } catch (_e) { /* storage full */ }

    try {
      sessionStorage.setItem('STUDIO_HANDOFF', JSON.stringify({
        target: 'docs',
        kind: 'text',
        title: title,
        name: filename,
        text: mdContent,
        content: mdContent,
        mime: 'text/plain',
        ts: Date.now()
      }));
    } catch (_e) { /* ignore */ }

    if (window.STUDIO_HANDOFF && typeof window.STUDIO_HANDOFF.save === 'function') {
      try {
        await window.STUDIO_HANDOFF.save('docs', mdContent, {
          name: filename,
          title: title,
          mime: 'text/plain',
          source: 'toolkit-ocr'
        });
      } catch (_e) { /* fallback to storage */ }
    }

    toast('Открываем текст в GigaStudio Документах...', 'ok');
    setTimeout(function () {
      window.location.href = '/studio/docs?handoff=1';
    }, 80);
  }

  if (ocrDocsBtn) {
    ocrDocsBtn.addEventListener('click', handoffOcrToDocs);
  }

  // ═══════════════════════════════════════════════════════════════
  // TOOL 2: ZIP ARCHIVER & UNPACKER (.zip / .siq)
  // ═══════════════════════════════════════════════════════════════
  const zipModeBtns = Array.from(document.querySelectorAll('[data-zip-mode]'));
  const zipPackPane = document.getElementById('tkZipPackPane');
  const zipUnpackPane = document.getElementById('tkZipUnpackPane');
  const zipPackDrop = document.getElementById('tkZipPackDrop');
  const zipPackInput = document.getElementById('tkZipPackInput');
  const zipPackList = document.getElementById('tkZipPackList');
  const zipPackStats = document.getElementById('tkZipPackStats');
  const zipNameInput = document.getElementById('tkZipName');
  const zipMethodSel = document.getElementById('tkZipMethod');
  const zipBuildBtn = document.getElementById('tkZipBuildBtn');
  const zipPackClearBtn = document.getElementById('tkZipPackClearBtn');
  const zipBuildResult = document.getElementById('tkZipBuildResult');
  const zipDeflateCap = document.getElementById('tkZipDeflateCap');

  const zipUnpackDrop = document.getElementById('tkZipUnpackDrop');
  const zipUnpackInput = document.getElementById('tkZipUnpackInput');
  const zipArchiveMeta = document.getElementById('tkZipArchiveMeta');
  const zipFilterBar = document.getElementById('tkZipFilterBar');
  const zipFilterInput = document.getElementById('tkZipFilterInput');
  const zipSiqBadge = document.getElementById('tkZipSiqBadge');
  const zipUnpackList = document.getElementById('tkZipUnpackList');
  const zipPreviewEl = document.getElementById('tkZipPreview');
  const zipPrevActions = document.getElementById('tkZipPrevActions');
  const zipPrevCopyBtn = document.getElementById('tkZipPrevCopyBtn');
  const zipPrevExtractBtn = document.getElementById('tkZipPrevExtractBtn');

  if (zipDeflateCap) {
    zipDeflateCap.textContent = HAS_DEFLATE_RAW ? 'Deflate-Raw активен' : 'Только Store';
  }

  zipModeBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      const mode = btn.getAttribute('data-zip-mode');
      zipModeBtns.forEach(function (b) { b.classList.toggle('active', b === btn); });
      if (zipPackPane) zipPackPane.style.display = mode === 'pack' ? '' : 'none';
      if (zipUnpackPane) zipUnpackPane.style.display = mode === 'unpack' ? '' : 'none';
    });
  });

  let packQueue = [];

  function renderZipPackQueue() {
    if (!zipPackList) return;
    let totalBytes = 0;
    for (let i = 0; i < packQueue.length; i += 1) totalBytes += packQueue[i].size;
    if (zipPackStats) zipPackStats.textContent = packQueue.length + ' файлов · ' + fmtBytes(totalBytes);
    if (zipBuildBtn) zipBuildBtn.disabled = packQueue.length === 0;

    if (packQueue.length === 0) {
      zipPackList.innerHTML = '<div class="st-empty">Добавьте файлы слева, чтобы собрать стандартный .zip архив.</div>';
      return;
    }

    zipPackList.innerHTML = packQueue.map(function (item, idx) {
      return '<div class="tk-list-item">' +
        '<div class="tk-item-main">' +
          '<div class="tk-item-name" title="' + esc(item.relName) + '">' + esc(item.relName) + '</div>' +
          '<div class="tk-item-meta"><span>' + esc(fmtBytes(item.size)) + '</span><span>' + esc(item.type || 'binary') + '</span></div>' +
        '</div>' +
        '<button type="button" class="st-icon-btn" data-zip-rm="' + idx + '" title="Убрать" aria-label="Убрать">' + svgIco('close', 13) + '</button>' +
      '</div>';
    }).join('');
  }

  wireDropzone(zipPackDrop, zipPackInput, function (files) {
    files.forEach(function (f) {
      packQueue.push({
        file: f,
        relName: f.webkitRelativePath || f.name,
        size: f.size,
        type: f.type
      });
    });
    renderZipPackQueue();
    toast('Добавлено файлов в архив: ' + files.length, 'ok');
  });

  if (zipPackList) {
    zipPackList.addEventListener('click', function (ev) {
      const btn = ev.target && ev.target.closest ? ev.target.closest('[data-zip-rm]') : null;
      if (!btn) return;
      const idx = Number(btn.getAttribute('data-zip-rm'));
      if (idx >= 0 && idx < packQueue.length) {
        packQueue.splice(idx, 1);
        renderZipPackQueue();
      }
    });
  }

  if (zipPackClearBtn) {
    zipPackClearBtn.addEventListener('click', function () {
      packQueue = [];
      if (zipBuildResult) zipBuildResult.textContent = '';
      renderZipPackQueue();
      setStatus(TAB_STATUS_DEFAULTS.zip, 'zip');
    });
  }

  if (zipBuildBtn) {
    zipBuildBtn.addEventListener('click', async function () {
      if (packQueue.length === 0) return;
      zipBuildBtn.disabled = true;
      const t0 = performance.now();
      try {
        const useDeflate = zipMethodSel ? zipMethodSel.value === 'deflate' : true;
        let origTotal = 0;
        const entries = [];
        for (let i = 0; i < packQueue.length; i += 1) {
          const it = packQueue[i];
          const ab = await it.file.arrayBuffer();
          origTotal += ab.byteLength;
          entries.push({
            name: it.relName,
            bytes: new Uint8Array(ab),
            lastModified: it.file.lastModified
          });
        }
        const zipBlob = await buildZipBlob(entries, useDeflate);
        const ms = Math.max(1, Math.round(performance.now() - t0));
        let outName = (zipNameInput && zipNameInput.value.trim()) ? zipNameInput.value.trim() : 'gigastudio-archive.zip';
        if (!/\.zip$/i.test(outName)) outName += '.zip';
        downloadBlob(zipBlob, outName);

        const savedPct = origTotal > 0 ? Math.round((1 - zipBlob.size / origTotal) * 100) : 0;
        const summary = 'Готово за ' + ms + ' мс · ' + fmtBytes(origTotal) + ' → ' + fmtBytes(zipBlob.size) +
          (savedPct > 0 ? (' (-' + savedPct + '%)') : ' (Store)');
        if (zipBuildResult) zipBuildResult.textContent = summary;
        toast('ZIP архив собран и скачан (' + fmtBytes(zipBlob.size) + ')', 'ok');
        setStatus('ZIP · ' + summary, 'zip');
      } catch (err) {
        toast('Ошибка сборки ZIP: ' + (err && err.message ? err.message : String(err)), 'err');
      } finally {
        zipBuildBtn.disabled = packQueue.length === 0;
      }
    });
  }

  let currentArchive = null;
  let selectedZipEntry = null;
  let previewObjectUrl = null;
  let previewTextCache = '';

  function guessMime(name) {
    const ext = (name.split('.').pop() || '').toLowerCase();
    const map = {
      png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif',
      webp: 'image/webp', svg: 'image/svg+xml', bmp: 'image/bmp', ico: 'image/x-icon',
      mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg', m4a: 'audio/mp4', flac: 'audio/flac',
      mp4: 'video/mp4', webm: 'video/webm',
      txt: 'text/plain', md: 'text/markdown', json: 'application/json', xml: 'application/xml',
      html: 'text/html', css: 'text/css', js: 'text/javascript', ts: 'text/plain',
      csv: 'text/csv', yaml: 'text/yaml', yml: 'text/yaml', ini: 'text/plain', log: 'text/plain',
      pdf: 'application/pdf'
    };
    return map[ext] || 'application/octet-stream';
  }

  function renderZipUnpackList() {
    if (!zipUnpackList || !currentArchive) return;
    const q = (zipFilterInput ? zipFilterInput.value : '').trim().toLowerCase();
    const filtered = currentArchive.entries.filter(function (en) {
      return !q || en.name.toLowerCase().indexOf(q) !== -1;
    });

    if (filtered.length === 0) {
      zipUnpackList.innerHTML = '<div class="st-empty">Ничего не найдено по фильтру.</div>';
      return;
    }

    zipUnpackList.innerHTML = filtered.slice(0, 500).map(function (en) {
      const sel = selectedZipEntry && selectedZipEntry.index === en.index;
      const ratio = en.uncompSize > 0 ? Math.round((1 - en.compSize / en.uncompSize) * 100) : 0;
      const mBadge = en.method === 8 ? 'DEFLATE' : en.method === 0 ? 'STORE' : ('#' + en.method);
      return '<div class="tk-list-item' + (sel ? ' is-selected' : '') + '">' +
        '<div class="tk-item-main" data-zip-prev="' + en.index + '">' +
          '<div class="tk-item-name" title="' + esc(en.name) + '">' + esc(en.name) + '</div>' +
          '<div class="tk-item-meta">' +
            '<span>' + esc(fmtBytes(en.uncompSize)) + '</span>' +
            '<span>' + esc(mBadge) + (ratio > 0 ? (' -' + ratio + '%') : '') + '</span>' +
          '</div>' +
        '</div>' +
        '<button type="button" class="st-btn st-btn-sm" data-zip-ext="' + en.index + '" title="Извлечь файл" aria-label="Извлечь файл">' + svgIco('download', 13) + '</button>' +
      '</div>';
    }).join('');
  }

  async function previewZipEntry(entry) {
    if (!currentArchive || !entry || !zipPreviewEl) return;
    selectedZipEntry = entry;
    renderZipUnpackList();
    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
      previewObjectUrl = null;
    }
    previewTextCache = '';
    if (zipPrevActions) zipPrevActions.style.display = 'flex';
    if (zipPrevCopyBtn) zipPrevCopyBtn.style.display = 'none';
    zipPreviewEl.innerHTML = '<div class="st-empty">Распаковка предпросмотра...</div>';

    try {
      const data = await extractZipEntryBytes(currentArchive, entry);
      const mime = guessMime(entry.name);
      const header = '<div class="tk-between" style="border-bottom:1px solid var(--tk-hairline);padding-bottom:8px">' +
        '<span class="st-mono" style="font-size:12px;word-break:break-all">' + esc(entry.name) + '</span>' +
        '<span class="st-badge">' + esc(fmtBytes(data.length)) + '</span>' +
      '</div>';

      if (mime.indexOf('image/') === 0) {
        const blob = new Blob([data], { type: mime });
        previewObjectUrl = URL.createObjectURL(blob);
        zipPreviewEl.innerHTML = header + '<img src="' + esc(previewObjectUrl) + '" alt="' + esc(entry.name) + '">';
      } else if (mime.indexOf('audio/') === 0) {
        const blob = new Blob([data], { type: mime });
        previewObjectUrl = URL.createObjectURL(blob);
        zipPreviewEl.innerHTML = header + '<audio controls src="' + esc(previewObjectUrl) + '" style="width:100%;margin-top:8px"></audio>';
      } else if (mime.indexOf('text/') === 0 || mime === 'application/json' || mime === 'application/xml') {
        const slice = data.length > 200000 ? data.subarray(0, 200000) : data;
        const text = new TextDecoder('utf-8').decode(slice);
        previewTextCache = text;
        if (zipPrevCopyBtn) zipPrevCopyBtn.style.display = '';
        const truncNote = data.length > 200000 ? '\n\n... [показаны первые 200 KB, скачайте файл целиком]' : '';
        zipPreviewEl.innerHTML = header + '<pre class="tk-pre" style="max-height:360px">' + esc(text + truncNote) + '</pre>';
      } else {
        const hexArr = [];
        const maxHex = Math.min(256, data.length);
        for (let i = 0; i < maxHex; i += 1) {
          hexArr.push(data[i].toString(16).padStart(2, '0'));
        }
        zipPreviewEl.innerHTML = header +
          '<div class="st-muted" style="font-size:12px">Бинарный файл (' + esc(mime) + '). Первые ' + maxHex + ' байт (HEX):</div>' +
          '<pre class="tk-pre">' + esc(hexArr.join(' ')) + '</pre>';
      }
    } catch (err) {
      zipPreviewEl.innerHTML = '<div class="tk-err-box">Не удалось распаковать: ' + esc(err && err.message ? err.message : String(err)) + '</div>';
    }
  }

  async function extractAndDownloadZipEntry(entry) {
    if (!currentArchive || !entry) return;
    try {
      const data = await extractZipEntryBytes(currentArchive, entry);
      const mime = guessMime(entry.name);
      const baseName = entry.name.split('/').pop() || 'extracted-file';
      downloadBlob(new Blob([data], { type: mime }), baseName);
      toast('Извлечён: ' + baseName, 'ok');
    } catch (err) {
      toast('Ошибка извлечения: ' + (err && err.message ? err.message : String(err)), 'err');
    }
  }

  wireDropzone(zipUnpackDrop, zipUnpackInput, async function (files) {
    const file = files[0];
    if (!file) return;
    try {
      const ab = await file.arrayBuffer();
      currentArchive = parseZipEntries(ab);
      selectedZipEntry = null;
      if (zipArchiveMeta) {
        zipArchiveMeta.textContent = file.name + ' · ' + currentArchive.entries.length + ' файлов (' + fmtBytes(file.size) + ')';
      }
      if (zipFilterBar) zipFilterBar.style.display = 'flex';
      if (zipFilterInput) zipFilterInput.value = '';
      const hasContentXml = currentArchive.entries.some(function (e) {
        return e.name.toLowerCase() === 'content.xml';
      });
      if (zipSiqBadge) {
        zipSiqBadge.style.display = (hasContentXml || /\.siq$/i.test(file.name)) ? '' : 'none';
      }
      renderZipUnpackList();
      if (zipPreviewEl) {
        zipPreviewEl.innerHTML = '<div class="st-empty">Выберите любой файл слева для предпросмотра или нажмите кнопку извлечения.</div>';
      }
      if (zipPrevActions) zipPrevActions.style.display = 'none';
      toast('Открыт архив: ' + currentArchive.entries.length + ' файлов', 'ok');
      setStatus('ZIP · Открыт ' + file.name + ' (' + currentArchive.entries.length + ' файлов)', 'zip');
    } catch (err) {
      toast('Ошибка чтения ZIP: ' + (err && err.message ? err.message : String(err)), 'err');
    }
  });

  if (zipFilterInput) zipFilterInput.addEventListener('input', renderZipUnpackList);

  if (zipUnpackList) {
    zipUnpackList.addEventListener('click', function (ev) {
      const extBtn = ev.target && ev.target.closest ? ev.target.closest('[data-zip-ext]') : null;
      if (extBtn && currentArchive) {
        const idx = Number(extBtn.getAttribute('data-zip-ext'));
        extractAndDownloadZipEntry(currentArchive.entries[idx]);
        return;
      }
      const prevEl = ev.target && ev.target.closest ? ev.target.closest('[data-zip-prev]') : null;
      if (prevEl && currentArchive) {
        const idx = Number(prevEl.getAttribute('data-zip-prev'));
        previewZipEntry(currentArchive.entries[idx]);
      }
    });
  }

  if (zipPrevExtractBtn) {
    zipPrevExtractBtn.addEventListener('click', function () {
      if (selectedZipEntry) extractAndDownloadZipEntry(selectedZipEntry);
    });
  }
  if (zipPrevCopyBtn) {
    zipPrevCopyBtn.addEventListener('click', function () {
      copyText(previewTextCache, 'Текст из архива');
    });
  }

  // ═══════════════════════════════════════════════════════════════
  // TOOL 3: QR-CODE GENERATOR (100% NATIVE PURE-JS REED-SOLOMON)
  // ═══════════════════════════════════════════════════════════════
  const PureQR = (function () {
    const GF_EXP = new Uint8Array(512);
    const GF_LOG = new Uint8Array(256);
    (function initGF() {
      let x = 1;
      for (let i = 0; i < 255; i += 1) {
        GF_EXP[i] = x;
        GF_LOG[x] = i;
        x <<= 1;
        if (x & 0x100) x ^= 0x11d;
      }
      for (let i = 255; i < 512; i += 1) GF_EXP[i] = GF_EXP[i - 255];
    })();

    function gfMul(a, b) {
      return (a === 0 || b === 0) ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
    }

    function rsGenPoly(deg) {
      let poly = [1];
      for (let i = 0; i < deg; i += 1) {
        const next = new Array(poly.length + 1).fill(0);
        const factor = GF_EXP[i];
        for (let j = 0; j < poly.length; j += 1) {
          next[j] ^= poly[j];
          next[j + 1] ^= gfMul(poly[j], factor);
        }
        poly = next;
      }
      return poly;
    }

    function rsCompute(data, ecLen) {
      const gen = rsGenPoly(ecLen);
      const rem = new Uint8Array(ecLen);
      for (let i = 0; i < data.length; i += 1) {
        const factor = data[i] ^ rem[0];
        for (let j = 0; j < ecLen - 1; j += 1) rem[j] = rem[j + 1];
        rem[ecLen - 1] = 0;
        if (factor !== 0) {
          for (let j = 0; j < ecLen; j += 1) {
            rem[j] ^= gfMul(gen[j + 1], factor);
          }
        }
      }
      return rem;
    }

    const ALIGN_POS = [
      [], [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34],
      [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]
    ];

    const EC_TABLE = [
      null,
      [[7, 1, 19, 0, 0], [10, 1, 16, 0, 0], [13, 1, 13, 0, 0], [17, 1, 9, 0, 0]],
      [[10, 1, 34, 0, 0], [16, 1, 28, 0, 0], [22, 1, 22, 0, 0], [28, 1, 16, 0, 0]],
      [[15, 1, 55, 0, 0], [26, 1, 44, 0, 0], [18, 2, 17, 0, 0], [22, 2, 13, 0, 0]],
      [[20, 1, 80, 0, 0], [18, 2, 32, 0, 0], [26, 2, 24, 0, 0], [16, 4, 9, 0, 0]],
      [[26, 1, 108, 0, 0], [24, 2, 43, 0, 0], [18, 2, 15, 2, 16], [22, 2, 11, 2, 12]],
      [[18, 2, 68, 0, 0], [16, 4, 27, 0, 0], [24, 4, 19, 0, 0], [28, 4, 15, 0, 0]],
      [[20, 2, 78, 0, 0], [18, 4, 31, 0, 0], [18, 2, 14, 4, 15], [26, 4, 13, 1, 14]],
      [[24, 2, 97, 0, 0], [22, 2, 38, 2, 39], [22, 4, 18, 2, 19], [26, 4, 14, 2, 15]],
      [[30, 2, 116, 0, 0], [22, 3, 36, 2, 37], [20, 4, 16, 4, 17], [24, 4, 12, 4, 13]],
      [[18, 2, 68, 2, 69], [26, 4, 43, 1, 44], [24, 6, 19, 2, 20], [28, 6, 15, 2, 16]]
    ];

    const EC_FMT_BITS = [1, 0, 3, 2];

    function formatBits(ecIdx, mask) {
      const data = (EC_FMT_BITS[ecIdx] << 3) | mask;
      let rem = data << 10;
      for (let i = 14; i >= 10; i -= 1) {
        if ((rem >>> i) & 1) rem ^= 0x537 << (i - 10);
      }
      return ((data << 10) | rem) ^ 0x5412;
    }

    function versionBits(ver) {
      let rem = ver << 12;
      for (let i = 17; i >= 12; i -= 1) {
        if ((rem >>> i) & 1) rem ^= 0x1f25 << (i - 12);
      }
      return (ver << 12) | rem;
    }

    function maskFn(mask, r, c) {
      switch (mask) {
        case 0: return ((r + c) & 1) === 0;
        case 1: return (r & 1) === 0;
        case 2: return (c % 3) === 0;
        case 3: return ((r + c) % 3) === 0;
        case 4: return (((r >> 1) + Math.floor(c / 3)) & 1) === 0;
        case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
        case 6: return ((((r * c) % 2) + ((r * c) % 3)) & 1) === 0;
        default: return ((((r + c) % 2) + ((r * c) % 3)) & 1) === 0;
      }
    }

    function encode(text, ecLetter) {
      const ecMap = { L: 0, M: 1, Q: 2, H: 3 };
      const ecIdx = ecMap[ecLetter] !== undefined ? ecMap[ecLetter] : 1;
      const bytes = new TextEncoder().encode(text || ' ');
      let ver = 0;
      for (let v = 1; v <= 10; v += 1) {
        const spec = EC_TABLE[v][ecIdx];
        const capBytes = spec[1] * spec[2] + spec[3] * spec[4];
        const hdrBits = 4 + (v < 10 ? 8 : 16);
        if (hdrBits + bytes.length * 8 <= capBytes * 8) {
          ver = v;
          break;
        }
      }
      if (!ver) throw new Error('Слишком длинный текст для QR V10 — сократите текст или выберите коррекцию L/M');

      const spec = EC_TABLE[ver][ecIdx];
      const ecLen = spec[0];
      const g1B = spec[1];
      const g1D = spec[2];
      const g2B = spec[3];
      const g2D = spec[4];
      const totalDataCW = g1B * g1D + g2B * g2D;

      const bits = [];
      function pushBits(val, len) {
        for (let i = len - 1; i >= 0; i -= 1) bits.push((val >>> i) & 1);
      }
      pushBits(0x4, 4);
      pushBits(bytes.length, ver < 10 ? 8 : 16);
      for (let i = 0; i < bytes.length; i += 1) pushBits(bytes[i], 8);
      const maxBits = totalDataCW * 8;
      const termLen = Math.min(4, maxBits - bits.length);
      pushBits(0, termLen);
      while (bits.length % 8 !== 0) bits.push(0);
      const dataCW = [];
      for (let i = 0; i < bits.length; i += 8) {
        let b = 0;
        for (let k = 0; k < 8; k += 1) b = (b << 1) | bits[i + k];
        dataCW.push(b);
      }
      const pads = [0xec, 0x11];
      let pi = 0;
      while (dataCW.length < totalDataCW) {
        dataCW.push(pads[pi & 1]);
        pi += 1;
      }

      const dBlocks = [];
      const eBlocks = [];
      let ptr = 0;
      for (let i = 0; i < g1B; i += 1) {
        const blk = dataCW.slice(ptr, ptr + g1D);
        ptr += g1D;
        dBlocks.push(blk);
        eBlocks.push(rsCompute(blk, ecLen));
      }
      for (let i = 0; i < g2B; i += 1) {
        const blk = dataCW.slice(ptr, ptr + g2D);
        ptr += g2D;
        dBlocks.push(blk);
        eBlocks.push(rsCompute(blk, ecLen));
      }

      const finalCW = [];
      const maxDataLen = Math.max(g1D, g2D);
      for (let i = 0; i < maxDataLen; i += 1) {
        for (let b = 0; b < dBlocks.length; b += 1) {
          if (i < dBlocks[b].length) finalCW.push(dBlocks[b][i]);
        }
      }
      for (let i = 0; i < ecLen; i += 1) {
        for (let b = 0; b < eBlocks.length; b += 1) {
          finalCW.push(eBlocks[b][i]);
        }
      }

      const n = ver * 4 + 17;
      const grid = new Int8Array(n * n);
      const isFunc = new Uint8Array(n * n);

      function setFn(r, c, dark) {
        if (r < 0 || c < 0 || r >= n || c >= n) return;
        grid[r * n + c] = dark ? 1 : 0;
        isFunc[r * n + c] = 1;
      }

      function drawFinder(tr, tc) {
        for (let dr = -1; dr <= 7; dr += 1) {
          for (let dc = -1; dc <= 7; dc += 1) {
            const r = tr + dr;
            const c = tc + dc;
            if (r < 0 || c < 0 || r >= n || c >= n) continue;
            const dark = (dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6) &&
              (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
            setFn(r, c, dark);
          }
        }
      }

      drawFinder(0, 0);
      drawFinder(0, n - 7);
      drawFinder(n - 7, 0);

      for (let i = 8; i < n - 8; i += 1) {
        setFn(6, i, (i & 1) === 0);
        setFn(i, 6, (i & 1) === 0);
      }

      const align = ALIGN_POS[ver];
      for (let i = 0; i < align.length; i += 1) {
        for (let j = 0; j < align.length; j += 1) {
          const ar = align[i];
          const ac = align[j];
          if (isFunc[ar * n + ac]) continue;
          for (let dr = -2; dr <= 2; dr += 1) {
            for (let dc = -2; dc <= 2; dc += 1) {
              const dist = Math.max(Math.abs(dr), Math.abs(dc));
              setFn(ar + dr, ac + dc, dist === 0 || dist === 2);
            }
          }
        }
      }

      for (let i = 0; i <= 8; i += 1) {
        if (i !== 6) {
          isFunc[8 * n + i] = 1;
          isFunc[i * n + 8] = 1;
        }
      }
      for (let i = 0; i < 8; i += 1) {
        isFunc[8 * n + (n - 1 - i)] = 1;
        isFunc[(n - 1 - i) * n + 8] = 1;
      }
      setFn(n - 8, 8, true);

      if (ver >= 7) {
        const vb = versionBits(ver);
        for (let i = 0; i < 18; i += 1) {
          const bit = ((vb >>> i) & 1) === 1;
          const a = Math.floor(i / 3);
          const b = n - 11 + (i % 3);
          setFn(a, b, bit);
          setFn(b, a, bit);
        }
      }

      let bitIdx = 0;
      const totalBits = finalCW.length * 8;
      let upward = true;
      for (let col = n - 1; col >= 1; col -= 2) {
        if (col === 6) col -= 1;
        for (let step = 0; step < n; step += 1) {
          const r = upward ? (n - 1 - step) : step;
          for (let dx = 0; dx < 2; dx += 1) {
            const c = col - dx;
            if (!isFunc[r * n + c]) {
              let dark = 0;
              if (bitIdx < totalBits) {
                dark = (finalCW[bitIdx >> 3] >>> (7 - (bitIdx & 7))) & 1;
                bitIdx += 1;
              }
              grid[r * n + c] = dark;
            }
          }
        }
        upward = !upward;
      }

      function applyFormat(mat, mask) {
        const fb = formatBits(ecIdx, mask);
        const coords1 = [
          [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
          [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]
        ];
        for (let i = 0; i < 15; i += 1) {
          const bit = (fb >>> (14 - i)) & 1;
          mat[coords1[i][0] * n + coords1[i][1]] = bit;
          if (i < 7) mat[(n - 1 - i) * n + 8] = bit;
          else mat[8 * n + (n - 15 + i)] = bit;
        }
      }

      function scorePenalty(mat) {
        let pen = 0;
        for (let r = 0; r < n; r += 1) {
          let run = 1;
          for (let c = 1; c < n; c += 1) {
            if (mat[r * n + c] === mat[r * n + c - 1]) {
              run += 1;
              if (run === 5) pen += 3;
              else if (run > 5) pen += 1;
            } else run = 1;
          }
        }
        for (let c = 0; c < n; c += 1) {
          let run = 1;
          for (let r = 1; r < n; r += 1) {
            if (mat[r * n + c] === mat[(r - 1) * n + c]) {
              run += 1;
              if (run === 5) pen += 3;
              else if (run > 5) pen += 1;
            } else run = 1;
          }
        }
        for (let r = 0; r < n - 1; r += 1) {
          for (let c = 0; c < n - 1; c += 1) {
            const v = mat[r * n + c];
            if (v === mat[r * n + c + 1] && v === mat[(r + 1) * n + c] && v === mat[(r + 1) * n + c + 1]) pen += 3;
          }
        }
        let dark = 0;
        for (let i = 0; i < n * n; i += 1) dark += mat[i];
        pen += Math.floor(Math.abs((dark * 100) / (n * n) - 50) / 5) * 10;
        return pen;
      }

      let bestMat = null;
      let bestPen = Infinity;
      for (let m = 0; m < 8; m += 1) {
        const cand = grid.slice();
        for (let r = 0; r < n; r += 1) {
          for (let c = 0; c < n; c += 1) {
            if (!isFunc[r * n + c] && maskFn(m, r, c)) {
              cand[r * n + c] ^= 1;
            }
          }
        }
        applyFormat(cand, m);
        const pen = scorePenalty(cand);
        if (pen < bestPen) {
          bestPen = pen;
          bestMat = cand;
        }
      }

      return {
        size: n,
        version: ver,
        engine: 'Pure-JS RS',
        get: function (r, c) { return bestMat[r * n + c] === 1; }
      };
    }

    return { encode: encode };
  })();

  const qrTypeBtns = Array.from(document.querySelectorAll('[data-qr-type]'));
  const qrFormUrl = document.getElementById('tkQrFormUrl');
  const qrFormDiscord = document.getElementById('tkQrFormDiscord');
  const qrFormWifi = document.getElementById('tkQrFormWifi');
  const qrFormText = document.getElementById('tkQrFormText');
  const qrUrlInput = document.getElementById('tkQrUrlInput');
  const qrDiscordInput = document.getElementById('tkQrDiscordInput');
  const qrWifiSsid = document.getElementById('tkQrWifiSsid');
  const qrWifiPass = document.getElementById('tkQrWifiPass');
  const qrWifiEnc = document.getElementById('tkQrWifiEnc');
  const qrWifiHidden = document.getElementById('tkQrWifiHidden');
  const qrTextInput = document.getElementById('tkQrTextInput');
  const qrFgPicker = document.getElementById('tkQrFgPicker');
  const qrFgHex = document.getElementById('tkQrFgHex');
  const qrBgPicker = document.getElementById('tkQrBgPicker');
  const qrBgHex = document.getElementById('tkQrBgHex');
  const qrTransparent = document.getElementById('tkQrTransparent');
  const qrStyleSel = document.getElementById('tkQrStyle');
  const qrEccSel = document.getElementById('tkQrEcc');
  const qrSizeSel = document.getElementById('tkQrSize');
  const qrLogoInput = document.getElementById('tkQrLogoInput');
  const qrLogoClear = document.getElementById('tkQrLogoClear');
  const qrLogoName = document.getElementById('tkQrLogoName');
  const qrLogoControls = document.getElementById('tkQrLogoControls');
  const qrLogoScale = document.getElementById('tkQrLogoScale');
  const qrLogoScaleVal = document.getElementById('tkQrLogoScaleVal');
  const qrCanvas = document.getElementById('tkQrCanvas');
  const qrPayloadPreview = document.getElementById('tkQrPayloadPreview');
  const qrMatrixInfo = document.getElementById('tkQrMatrixInfo');
  const qrEngineBadge = document.getElementById('tkQrEngineBadge');
  const qrDlPng = document.getElementById('tkQrDlPng');
  const qrDlSvg = document.getElementById('tkQrDlSvg');
  const qrCopyPng = document.getElementById('tkQrCopyPng');

  let qrMode = 'url';
  let qrLogoImg = null;
  let qrLogoDataUrl = null;
  let qrLastMatrix = null;

  function wifiEscape(s) {
    return String(s || '').replace(/([\\;,:"])/g, '\\$1');
  }

  function getQrPayload() {
    if (qrMode === 'url') {
      return (qrUrlInput ? qrUrlInput.value.trim() : '') || 'https://discord.gg/gigastudio';
    }
    if (qrMode === 'discord') {
      const raw = (qrDiscordInput ? qrDiscordInput.value.trim() : '') || 'gigastudio';
      if (/^https?:\/\//i.test(raw)) return raw;
      return 'https://discord.gg/' + raw.replace(/^discord\.gg\//i, '').replace(/^\/+/, '');
    }
    if (qrMode === 'wifi') {
      const ssid = wifiEscape(qrWifiSsid ? qrWifiSsid.value : '');
      const pass = wifiEscape(qrWifiPass ? qrWifiPass.value : '');
      const enc = qrWifiEnc ? qrWifiEnc.value : 'WPA';
      const hidden = qrWifiHidden && qrWifiHidden.checked ? 'true' : 'false';
      return 'WIFI:T:' + enc + ';S:' + ssid + ';P:' + (enc === 'nopass' ? '' : pass) + ';H:' + hidden + ';;';
    }
    return (qrTextInput ? qrTextInput.value : '') || 'GigaStudio';
  }

  function isFinderModule(r, c, n) {
    return (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);
  }

  function drawQrToCanvas(canvas, matrix, pxSize) {
    canvas.width = pxSize;
    canvas.height = pxSize;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const fg = (qrFgHex && /^#[0-9a-fA-F]{6}$/.test(qrFgHex.value.trim())) ? qrFgHex.value.trim() : '#0b0f19';
    const bg = (qrBgHex && /^#[0-9a-fA-F]{6}$/.test(qrBgHex.value.trim())) ? qrBgHex.value.trim() : '#ffffff';
    const transparent = !!(qrTransparent && qrTransparent.checked);
    const style = qrStyleSel ? qrStyleSel.value : 'rounded';
    const quiet = 3;
    const totalMods = matrix.size + quiet * 2;
    const cell = pxSize / totalMods;

    ctx.clearRect(0, 0, pxSize, pxSize);
    if (!transparent) {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, pxSize, pxSize);
    }

    ctx.fillStyle = fg;
    const n = matrix.size;
    for (let r = 0; r < n; r += 1) {
      for (let c = 0; c < n; c += 1) {
        if (!matrix.get(r, c)) continue;
        const x = (c + quiet) * cell;
        const y = (r + quiet) * cell;
        if (style === 'dots' && !isFinderModule(r, c, n)) {
          ctx.beginPath();
          ctx.arc(x + cell * 0.5, y + cell * 0.5, cell * 0.44, 0, Math.PI * 2);
          ctx.fill();
        } else if (style === 'rounded') {
          const rad = cell * (isFinderModule(r, c, n) ? 0.16 : 0.34);
          const w = cell + 0.35;
          ctx.beginPath();
          ctx.moveTo(x + rad, y);
          ctx.lineTo(x + w - rad, y);
          ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
          ctx.lineTo(x + w, y + w - rad);
          ctx.quadraticCurveTo(x + w, y + w, x + w - rad, y + w);
          ctx.lineTo(x + rad, y + w);
          ctx.quadraticCurveTo(x, y + w, x, y + w - rad);
          ctx.lineTo(x, y + rad);
          ctx.quadraticCurveTo(x, y, x + rad, y);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillRect(x, y, Math.ceil(cell + 0.3), Math.ceil(cell + 0.3));
        }
      }
    }

    if (qrLogoImg) {
      const pct = (qrLogoScale ? Number(qrLogoScale.value) : 22) / 100;
      const box = pxSize * pct;
      const pad = box * 0.12;
      const bx = (pxSize - box) / 2;
      const by = (pxSize - box) / 2;
      const r = box * 0.2;

      ctx.save();
      ctx.fillStyle = transparent ? '#ffffff' : bg;
      ctx.beginPath();
      ctx.moveTo(bx + r, by);
      ctx.lineTo(bx + box - r, by);
      ctx.quadraticCurveTo(bx + box, by, bx + box, by + r);
      ctx.lineTo(bx + box, by + box - r);
      ctx.quadraticCurveTo(bx + box, by + box, bx + box - r, by + box);
      ctx.lineTo(bx + r, by + box);
      ctx.quadraticCurveTo(bx, by + box, bx, by + box - r);
      ctx.lineTo(bx, by + r);
      ctx.quadraticCurveTo(bx, by, bx + r, by);
      ctx.closePath();
      ctx.fill();
      ctx.clip();

      const inner = box - pad * 2;
      const ratio = Math.min(inner / qrLogoImg.naturalWidth, inner / qrLogoImg.naturalHeight);
      const dw = qrLogoImg.naturalWidth * ratio;
      const dh = qrLogoImg.naturalHeight * ratio;
      ctx.drawImage(qrLogoImg, (pxSize - dw) / 2, (pxSize - dh) / 2, dw, dh);
      ctx.restore();
    }
  }

  function buildQrSvgString(matrix) {
    const fg = (qrFgHex && /^#[0-9a-fA-F]{6}$/.test(qrFgHex.value.trim())) ? qrFgHex.value.trim() : '#0b0f19';
    const bg = (qrBgHex && /^#[0-9a-fA-F]{6}$/.test(qrBgHex.value.trim())) ? qrBgHex.value.trim() : '#ffffff';
    const transparent = !!(qrTransparent && qrTransparent.checked);
    const style = qrStyleSel ? qrStyleSel.value : 'rounded';
    const quiet = 3;
    const n = matrix.size;
    const total = n + quiet * 2;
    const parts = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + total + ' ' + total + '" width="1024" height="1024" shape-rendering="geometricPrecision">'
    ];
    if (!transparent) {
      parts.push('<rect width="' + total + '" height="' + total + '" fill="' + bg + '"/>');
    }
    parts.push('<g fill="' + fg + '">');
    for (let r = 0; r < n; r += 1) {
      for (let c = 0; c < n; c += 1) {
        if (!matrix.get(r, c)) continue;
        const x = c + quiet;
        const y = r + quiet;
        if (style === 'dots' && !isFinderModule(r, c, n)) {
          parts.push('<circle cx="' + (x + 0.5) + '" cy="' + (y + 0.5) + '" r="0.44"/>');
        } else if (style === 'rounded') {
          const rx = isFinderModule(r, c, n) ? '0.16' : '0.32';
          parts.push('<rect x="' + x + '" y="' + y + '" width="1.02" height="1.02" rx="' + rx + '"/>');
        } else {
          parts.push('<rect x="' + x + '" y="' + y + '" width="1.02" height="1.02"/>');
        }
      }
    }
    parts.push('</g>');

    if (qrLogoDataUrl) {
      const pct = (qrLogoScale ? Number(qrLogoScale.value) : 22) / 100;
      const box = total * pct;
      const pad = box * 0.12;
      const bx = (total - box) / 2;
      const by = (total - box) / 2;
      const rad = box * 0.2;
      parts.push(
        '<defs><clipPath id="qrLogoClip"><rect x="' + bx.toFixed(2) + '" y="' + by.toFixed(2) +
        '" width="' + box.toFixed(2) + '" height="' + box.toFixed(2) + '" rx="' + rad.toFixed(2) + '"/></clipPath></defs>'
      );
      parts.push(
        '<rect x="' + bx.toFixed(2) + '" y="' + by.toFixed(2) + '" width="' + box.toFixed(2) +
        '" height="' + box.toFixed(2) + '" rx="' + rad.toFixed(2) + '" fill="' + (transparent ? '#ffffff' : bg) + '"/>'
      );
      parts.push(
        '<image href="' + qrLogoDataUrl + '" x="' + (bx + pad).toFixed(2) + '" y="' + (by + pad).toFixed(2) +
        '" width="' + (box - pad * 2).toFixed(2) + '" height="' + (box - pad * 2).toFixed(2) +
        '" preserveAspectRatio="xMidYMid meet" clip-path="url(#qrLogoClip)"/>'
      );
    }
    parts.push('</svg>');
    return parts.join('');
  }

  function renderQrPreview() {
    if (!qrCanvas) return;
    const payload = getQrPayload();
    const ecc = qrEccSel ? qrEccSel.value : 'M';
    if (qrPayloadPreview) qrPayloadPreview.textContent = payload;
    try {
      const matrix = PureQR.encode(payload, ecc);
      qrLastMatrix = matrix;
      drawQrToCanvas(qrCanvas, matrix, 512);
      const infoText = 'V' + matrix.version + ' · ' + matrix.size + '×' + matrix.size + ' · ECC-' + ecc;
      if (qrMatrixInfo) qrMatrixInfo.textContent = infoText;
      if (qrEngineBadge) qrEngineBadge.textContent = 'Pure-JS RS · ISO 18004';
      setStatus('QR-код · ' + infoText, 'qr');
    } catch (err) {
      if (qrMatrixInfo) qrMatrixInfo.textContent = 'Ошибка';
      toast(err && err.message ? err.message : 'Не удалось закодировать QR', 'err');
    }
  }

  qrTypeBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      qrMode = btn.getAttribute('data-qr-type') || 'url';
      qrTypeBtns.forEach(function (b) { b.classList.toggle('active', b === btn); });
      if (qrFormUrl) qrFormUrl.style.display = qrMode === 'url' ? 'flex' : 'none';
      if (qrFormDiscord) qrFormDiscord.style.display = qrMode === 'discord' ? 'flex' : 'none';
      if (qrFormWifi) qrFormWifi.style.display = qrMode === 'wifi' ? 'flex' : 'none';
      if (qrFormText) qrFormText.style.display = qrMode === 'text' ? 'flex' : 'none';
      renderQrPreview();
    });
  });

  [qrUrlInput, qrDiscordInput, qrWifiSsid, qrWifiPass, qrWifiEnc, qrWifiHidden, qrTextInput, qrTransparent, qrStyleSel, qrEccSel]
    .forEach(function (el) {
      if (!el) return;
      el.addEventListener('input', renderQrPreview);
      el.addEventListener('change', renderQrPreview);
    });

  if (qrFgPicker && qrFgHex) {
    qrFgPicker.addEventListener('input', function () { qrFgHex.value = qrFgPicker.value; renderQrPreview(); });
    qrFgHex.addEventListener('input', function () {
      if (/^#[0-9a-fA-F]{6}$/.test(qrFgHex.value.trim())) qrFgPicker.value = qrFgHex.value.trim();
      renderQrPreview();
    });
  }
  if (qrBgPicker && qrBgHex) {
    qrBgPicker.addEventListener('input', function () { qrBgHex.value = qrBgPicker.value; renderQrPreview(); });
    qrBgHex.addEventListener('input', function () {
      if (/^#[0-9a-fA-F]{6}$/.test(qrBgHex.value.trim())) qrBgPicker.value = qrBgHex.value.trim();
      renderQrPreview();
    });
  }

  Array.from(document.querySelectorAll('[data-qr-preset]')).forEach(function (btn) {
    btn.addEventListener('click', function () {
      const pair = (btn.getAttribute('data-qr-preset') || '').split(',');
      if (pair.length === 2) {
        if (qrFgPicker) qrFgPicker.value = pair[0];
        if (qrFgHex) qrFgHex.value = pair[0];
        if (qrBgPicker) qrBgPicker.value = pair[1];
        if (qrBgHex) qrBgHex.value = pair[1];
        if (qrTransparent) qrTransparent.checked = false;
        renderQrPreview();
      }
    });
  });

  function loadQrLogoFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function () {
      const dataUrl = String(reader.result || '');
      const img = new Image();
      img.onload = function () {
        qrLogoImg = img;
        qrLogoDataUrl = dataUrl;
        if (qrLogoName) qrLogoName.textContent = file.name;
        if (qrLogoClear) qrLogoClear.style.display = '';
        if (qrLogoControls) qrLogoControls.style.display = '';
        if (qrEccSel && qrEccSel.value !== 'H') {
          qrEccSel.value = 'H';
          toast('Коррекция ошибок переключена на H (30%) для надёжного сканирования с логотипом', 'ok');
        }
        renderQrPreview();
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  }

  if (qrLogoInput) {
    qrLogoInput.addEventListener('change', function () {
      if (qrLogoInput.files && qrLogoInput.files[0]) loadQrLogoFile(qrLogoInput.files[0]);
      qrLogoInput.value = '';
    });
  }
  if (qrLogoClear) {
    qrLogoClear.addEventListener('click', function () {
      qrLogoImg = null;
      qrLogoDataUrl = null;
      if (qrLogoName) qrLogoName.textContent = 'Без логотипа';
      if (qrLogoClear) qrLogoClear.style.display = 'none';
      if (qrLogoControls) qrLogoControls.style.display = 'none';
      renderQrPreview();
    });
  }
  if (qrLogoScale) {
    qrLogoScale.addEventListener('input', function () {
      if (qrLogoScaleVal) qrLogoScaleVal.textContent = qrLogoScale.value + '%';
      renderQrPreview();
    });
  }

  if (qrDlPng) {
    qrDlPng.addEventListener('click', function () {
      if (!qrLastMatrix) return;
      const exportSize = Number(qrSizeSel ? qrSizeSel.value : 1024) || 1024;
      const off = document.createElement('canvas');
      drawQrToCanvas(off, qrLastMatrix, exportSize);
      off.toBlob(function (blob) {
        if (!blob) return;
        downloadBlob(blob, 'gigastudio-qr-' + exportSize + 'px.png');
        toast('PNG QR-код (' + exportSize + 'px) скачан', 'ok');
      }, 'image/png');
    });
  }

  if (qrDlSvg) {
    qrDlSvg.addEventListener('click', function () {
      if (!qrLastMatrix) return;
      const svg = buildQrSvgString(qrLastMatrix);
      downloadBlob(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), 'gigastudio-qr.svg');
      toast('Векторный SVG QR-код скачан', 'ok');
    });
  }

  if (qrCopyPng) {
    qrCopyPng.addEventListener('click', function () {
      if (!qrLastMatrix) return;
      const off = document.createElement('canvas');
      drawQrToCanvas(off, qrLastMatrix, 1024);
      off.toBlob(async function (blob) {
        if (!blob) return;
        try {
          if (navigator.clipboard && typeof window.ClipboardItem === 'function') {
            await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })]);
            toast('QR-код (PNG) скопирован в буфер', 'ok');
          } else {
            downloadBlob(blob, 'gigastudio-qr.png');
            toast('Браузер не поддерживает копирование PNG — файл скачан', 'warn');
          }
        } catch (_e) {
          toast('Не удалось скопировать PNG в буфер', 'err');
        }
      }, 'image/png');
    });
  }

  // ═══════════════════════════════════════════════════════════════
  // TOOL 4: BULK EXIF / GPS INSPECTOR & LOSSLESS BINARY JPEG SCRUBBER
  // ═══════════════════════════════════════════════════════════════
  const exifDrop = document.getElementById('tkExifDrop');
  const exifInput = document.getElementById('tkExifInput');
  const exifFormatSel = document.getElementById('tkExifFormat');
  const exifQualityRange = document.getElementById('tkExifQuality');
  const exifQualityVal = document.getElementById('tkExifQualityVal');
  const exifReprocessBtn = document.getElementById('tkExifReprocessBtn');
  const exifZipAllBtn = document.getElementById('tkExifZipAllBtn');
  const exifClearBtn = document.getElementById('tkExifClearBtn');
  const exifCountBadge = document.getElementById('tkExifCountBadge');
  const exifListEl = document.getElementById('tkExifList');

  let exifItems = [];

  function readAscii(bytes, start, len) {
    let s = '';
    const end = Math.min(bytes.length, start + len);
    for (let i = start; i < end; i += 1) {
      if (bytes[i] === 0) break;
      if (bytes[i] >= 32 && bytes[i] <= 126) s += String.fromCharCode(bytes[i]);
    }
    return s.trim();
  }

  function inspectImageMetadata(ab) {
    const bytes = new Uint8Array(ab);
    const dv = new DataView(ab);
    const info = {
      isJpeg: false,
      hasExif: false,
      hasGps: false,
      gpsText: '',
      camera: '',
      software: '',
      dateTime: '',
      hasXmp: false,
      hasIcc: false,
      hasIptc: false,
      hasComment: false,
      pngChunks: []
    };

    if (bytes.length >= 4 && bytes[0] === 0xff && bytes[1] === 0xd8) {
      info.isJpeg = true;
      let off = 2;
      while (off + 4 <= bytes.length) {
        if (bytes[off] !== 0xff) break;
        while (off < bytes.length && bytes[off] === 0xff) off += 1;
        if (off >= bytes.length) break;
        const marker = bytes[off];
        off += 1;
        if (marker === 0xd9 || marker === 0xda) break;
        if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) continue;
        if (off + 2 > bytes.length) break;
        const segLen = dv.getUint16(off, false);
        if (segLen < 2 || off + segLen > bytes.length) break;
        const payloadStart = off + 2;
        const payloadLen = segLen - 2;

        if (marker === 0xe1 && payloadLen > 6) {
          const sig = readAscii(bytes, payloadStart, 6);
          if (sig === 'Exif') {
            info.hasExif = true;
            parseTiffExif(bytes, dv, payloadStart + 6, payloadStart + payloadLen, info);
          } else if (readAscii(bytes, payloadStart, 28).indexOf('ns.adobe.com/xap') !== -1) {
            info.hasXmp = true;
          }
        } else if (marker === 0xe2 && payloadLen > 12) {
          if (readAscii(bytes, payloadStart, 11) === 'ICC_PROFILE') info.hasIcc = true;
        } else if (marker === 0xed) {
          info.hasIptc = true;
        } else if (marker === 0xfe) {
          info.hasComment = true;
        }
        off += segLen;
      }
      return info;
    }

    if (bytes.length >= 16 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
      let off = 8;
      while (off + 12 <= bytes.length) {
        const len = dv.getUint32(off, false);
        const type = readAscii(bytes, off + 4, 4);
        if (type === 'eXIf') info.hasExif = true;
        if (type === 'tEXt' || type === 'iTXt' || type === 'zTXt' || type === 'tIME') {
          if (info.pngChunks.indexOf(type) === -1) info.pngChunks.push(type);
        }
        if (type === 'iCCP') info.hasIcc = true;
        if (type === 'IEND') break;
        off += 12 + len;
      }
      return info;
    }

    if (bytes.length >= 16 && readAscii(bytes, 0, 4) === 'RIFF' && readAscii(bytes, 8, 4) === 'WEBP') {
      let off = 12;
      while (off + 8 <= bytes.length) {
        const fourcc = readAscii(bytes, off, 4);
        const size = dv.getUint32(off + 4, true);
        if (fourcc === 'EXIF') info.hasExif = true;
        if (fourcc === 'XMP') info.hasXmp = true;
        if (fourcc === 'ICCP') info.hasIcc = true;
        off += 8 + size + (size & 1);
      }
    }
    return info;
  }

  function parseTiffExif(bytes, dv, tiffStart, limit, info) {
    if (tiffStart + 8 > limit) return;
    const endian = bytes[tiffStart] === 0x49 && bytes[tiffStart + 1] === 0x49 ? true :
      (bytes[tiffStart] === 0x4d && bytes[tiffStart + 1] === 0x4d ? false : null);
    if (endian === null) return;
    if (dv.getUint16(tiffStart + 2, endian) !== 42) return;
    const ifd0Off = dv.getUint32(tiffStart + 4, endian);

    function getIfdString(entryOff, count) {
      if (count <= 0) return '';
      const pos = count <= 4 ? (entryOff + 8) : (tiffStart + dv.getUint32(entryOff + 8, endian));
      if (pos < tiffStart || pos >= limit) return '';
      return readAscii(bytes, pos, Math.min(count, limit - pos));
    }

    function readRational(pos) {
      if (pos + 8 > limit) return 0;
      const num = dv.getUint32(pos, endian);
      const den = dv.getUint32(pos + 4, endian);
      return den ? (num / den) : 0;
    }

    function walkGps(gpsOff) {
      const base = tiffStart + gpsOff;
      if (base + 2 > limit) return;
      const cnt = dv.getUint16(base, endian);
      let latRef = 'N';
      let lonRef = 'E';
      let lat = null;
      let lon = null;
      for (let i = 0; i < cnt; i += 1) {
        const ep = base + 2 + i * 12;
        if (ep + 12 > limit) break;
        const tag = dv.getUint16(ep, endian);
        const count = dv.getUint32(ep + 4, endian);
        if (tag === 0x0001) latRef = getIfdString(ep, count) || 'N';
        else if (tag === 0x0003) lonRef = getIfdString(ep, count) || 'E';
        else if (tag === 0x0002 && count >= 3) {
          const valPos = tiffStart + dv.getUint32(ep + 8, endian);
          lat = readRational(valPos) + readRational(valPos + 8) / 60 + readRational(valPos + 16) / 3600;
        } else if (tag === 0x0004 && count >= 3) {
          const valPos = tiffStart + dv.getUint32(ep + 8, endian);
          lon = readRational(valPos) + readRational(valPos + 8) / 60 + readRational(valPos + 16) / 3600;
        }
      }
      if (lat !== null && lon !== null && isFinite(lat) && isFinite(lon)) {
        info.gpsText = lat.toFixed(3) + '° ' + latRef + ', ' + lon.toFixed(3) + '° ' + lonRef;
      }
    }

    const base = tiffStart + ifd0Off;
    if (base + 2 > limit) return;
    const count = dv.getUint16(base, endian);
    let make = '';
    let model = '';
    for (let i = 0; i < count; i += 1) {
      const ep = base + 2 + i * 12;
      if (ep + 12 > limit) break;
      const tag = dv.getUint16(ep, endian);
      const valCount = dv.getUint32(ep + 4, endian);
      if (tag === 0x010f) make = getIfdString(ep, valCount);
      else if (tag === 0x0110) model = getIfdString(ep, valCount);
      else if (tag === 0x0131) info.software = getIfdString(ep, valCount);
      else if (tag === 0x0132) info.dateTime = getIfdString(ep, valCount);
      else if (tag === 0x8825) {
        info.hasGps = true;
        walkGps(dv.getUint32(ep + 8, endian));
      }
    }
    if (make || model) {
      info.camera = (model && model.toLowerCase().indexOf(make.toLowerCase()) !== -1) ? model : (make + ' ' + model).trim();
    }
  }

  /**
   * Lossless Binary JPEG EXIF/XMP/IPTC/COM Scrubber.
   * Strips 0xFFE1 (APP1 EXIF/XMP), 0xFFED (APP13 IPTC), and 0xFFFE (COM) directly at byte level
   * while preserving 0xFFE2 (ICC_PROFILE Display P3/sRGB) and 100% original DCT scan data.
   */
  function stripJpegMetadataLossless(ab) {
    const bytes = new Uint8Array(ab);
    const dv = new DataView(ab);
    if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;

    const chunks = [bytes.subarray(0, 2)];
    let off = 2;
    let foundSos = false;
    let width = 0;
    let height = 0;
    let strippedCount = 0;
    let keptIcc = false;

    while (off < bytes.length) {
      if (bytes[off] !== 0xff) return null;
      const segStart = off;
      while (off < bytes.length && bytes[off] === 0xff) off += 1;
      if (off >= bytes.length) return null;
      const marker = bytes[off];
      off += 1;

      if (marker === 0x00) return null;
      if (marker === 0xda) {
        // Start of Scan (SOS) — preserve compressed image scan data verbatim to EOF
        chunks.push(bytes.subarray(segStart));
        foundSos = true;
        break;
      }
      if (marker === 0xd9) {
        chunks.push(bytes.subarray(segStart, off));
        break;
      }
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) {
        chunks.push(bytes.subarray(segStart, off));
        continue;
      }
      if (off + 2 > bytes.length) return null;
      const segLen = dv.getUint16(off, false);
      if (segLen < 2 || off + segLen > bytes.length) return null;
      const segEnd = off + segLen;

      // Read frame dimensions from SOF0/SOF1/SOF2/SOF3 markers
      if ((marker >= 0xc0 && marker <= 0xc3) || (marker >= 0xc5 && marker <= 0xc7) || (marker >= 0xc9 && marker <= 0xcb)) {
        if (segLen >= 7) {
          height = dv.getUint16(off + 3, false);
          width = dv.getUint16(off + 5, false);
        }
      }

      // Strip APP1 (0xE1 EXIF/GPS/XMP), APP13 (0xED IPTC), COM (0xFE comment)
      if (marker === 0xe1 || marker === 0xed || marker === 0xfe) {
        strippedCount += 1;
      } else {
        if (marker === 0xe2 && segLen > 14 && readAscii(bytes, off + 2, 11) === 'ICC_PROFILE') {
          keptIcc = true;
        }
        chunks.push(bytes.subarray(segStart, segEnd));
      }
      off = segEnd;
    }

    if (!foundSos) return null;
    return {
      blob: new Blob(chunks, { type: 'image/jpeg' }),
      width: width,
      height: height,
      strippedCount: strippedCount,
      keptIcc: keptIcc
    };
  }

  async function cleanSinglePhoto(item) {
    const chosenFmt = exifFormatSel ? exifFormatSel.value : 'same';
    const rawAb = item.rawAb || await item.file.arrayBuffer();
    item.rawAb = rawAb;
    const rawBytes = new Uint8Array(rawAb);
    const isSourceJpeg = rawBytes.length >= 4 && rawBytes[0] === 0xff && rawBytes[1] === 0xd8;
    const keepJpeg = isSourceJpeg && (chosenFmt === 'same' || chosenFmt === 'image/jpeg');
    const base = item.file.name.replace(/\.[^.]+$/, '');

    // Fast lossless binary JPEG scrub — 0% quality loss, preserves 0xFFE2 ICC Display P3!
    if (keepJpeg) {
      const lossless = stripJpegMetadataLossless(rawAb);
      if (lossless) {
        item.cleanBlob = lossless.blob;
        item.width = lossless.width || item.width;
        item.height = lossless.height || item.height;
        item.cleanMode = 'lossless';
        item.keptIcc = lossless.keptIcc;
        item.cleanName = base + '_clean.jpg';
        item.status = 'done';
        return;
      }
    }

    // Fallback to Canvas for PNG / WebP or format conversion
    let outMime = chosenFmt === 'same' ? (item.file.type || 'image/jpeg') : chosenFmt;
    if (outMime !== 'image/jpeg' && outMime !== 'image/png' && outMime !== 'image/webp') {
      outMime = 'image/jpeg';
    }
    const quality = (exifQualityRange ? Number(exifQualityRange.value) : 92) / 100;

    const bmp = await createImageBitmap(item.file);
    item.width = bmp.width;
    item.height = bmp.height;
    const canvas = document.createElement('canvas');
    canvas.width = bmp.width;
    canvas.height = bmp.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      bmp.close();
      throw new Error('Canvas 2D недоступен');
    }
    if (outMime === 'image/jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(bmp, 0, 0);
    bmp.close();

    const cleanBlob = await new Promise(function (resolve, reject) {
      canvas.toBlob(function (b) {
        if (b) resolve(b);
        else reject(new Error('Не удалось закодировать изображение'));
      }, outMime, quality);
    });

    const ext = outMime === 'image/png' ? '.png' : outMime === 'image/webp' ? '.webp' : '.jpg';
    item.cleanBlob = cleanBlob;
    item.cleanMode = 'canvas';
    item.keptIcc = false;
    item.cleanName = base + '_clean' + ext;
    item.status = 'done';
  }

  function renderExifList() {
    if (!exifListEl) return;
    if (exifCountBadge) exifCountBadge.textContent = exifItems.length + ' / 30 фото';
    const hasDone = exifItems.some(function (it) { return !!it.cleanBlob; });
    if (exifReprocessBtn) exifReprocessBtn.disabled = exifItems.length === 0;
    if (exifZipAllBtn) exifZipAllBtn.disabled = !hasDone;

    if (exifItems.length === 0) {
      exifListEl.innerHTML = '<div class="st-empty">Перетащите фото выше — инспектор проверит скрытые GPS-координаты, камеру, XMP/IPTC и подготовит чистые копии.</div>';
      return;
    }

    exifListEl.innerHTML = exifItems.map(function (it, idx) {
      const m = it.meta || {};
      const badges = [];
      if (it.cleanMode === 'lossless') {
        badges.push('<span class="st-badge st-badge-ok" title="Бинарное удаление без перекодирования пикселей">LOSSLESS</span>');
      }
      if (it.keptIcc) {
        badges.push('<span class="st-badge st-badge-accent" title="Цветовой профиль 0xFFE2 ICC сохранён">ICC OK</span>');
      }
      if (m.hasGps) {
        badges.push('<span class="tk-pill-danger" title="Координаты удалены в копии">GPS' + (m.gpsText ? (': ' + esc(m.gpsText)) : ' НАЙДЕН') + '</span>');
      }
      if (m.camera) badges.push('<span class="st-badge st-badge-warn">CAM: ' + esc(m.camera.slice(0, 26)) + '</span>');
      if (m.dateTime) badges.push('<span class="st-badge">DATE: ' + esc(m.dateTime.slice(0, 19)) + '</span>');
      if (m.software) badges.push('<span class="st-badge">SW: ' + esc(m.software.slice(0, 20)) + '</span>');
      if (m.hasExif && !m.hasGps && !m.camera) badges.push('<span class="st-badge st-badge-warn">APP1 EXIF</span>');
      if (m.hasXmp) badges.push('<span class="st-badge">XMP</span>');
      if (m.hasIptc) badges.push('<span class="st-badge">IPTC</span>');
      if (m.hasComment) badges.push('<span class="st-badge">COM</span>');
      if (m.pngChunks && m.pngChunks.length) badges.push('<span class="st-badge st-badge-warn">PNG: ' + esc(m.pngChunks.join(',')) + '</span>');
      if (!m.hasGps && !m.camera && !m.hasExif && !m.hasXmp && !m.hasIptc && !m.hasComment && !(m.pngChunks && m.pngChunks.length)) {
        badges.push('<span class="st-badge">Чистый исходник</span>');
      }

      const sizeLine = it.cleanBlob
        ? (fmtBytes(it.file.size) + ' → ' + fmtBytes(it.cleanBlob.size) + (it.width ? (' · ' + it.width + '×' + it.height) : ''))
        : fmtBytes(it.file.size);

      return '<div class="tk-exif-row">' +
        '<img class="tk-exif-thumb" src="' + esc(it.thumbUrl) + '" alt="">' +
        '<div style="min-width:0">' +
          '<div class="tk-item-name" title="' + esc(it.file.name) + '">' + esc(it.file.name) + '</div>' +
          '<div class="tk-item-meta"><span>' + esc(sizeLine) + '</span>' +
            (it.cleanBlob ? '<span style="color:#86efac">' + (it.cleanMode === 'lossless' ? 'Очищено (0% потерь)' : 'Очищено (Canvas)') + '</span>' : '<span>Обработка...</span>') +
          '</div>' +
        '</div>' +
        '<div class="tk-exif-tags">' + badges.join('') + '</div>' +
        '<div class="tk-row">' +
          '<button type="button" class="st-btn st-btn-accent st-btn-sm" data-exif-dl="' + idx + '"' + (it.cleanBlob ? '' : ' disabled') + '>' + svgIco('download', 12) + '<span>Скачать</span></button>' +
          '<button type="button" class="st-icon-btn" data-exif-rm="' + idx + '" title="Убрать" aria-label="Убрать">' + svgIco('close', 13) + '</button>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  async function addExifFiles(files) {
    const images = files.filter(function (f) { return /^image\/(jpeg|png|webp)$/i.test(f.type) || /\.(jpe?g|png|webp)$/i.test(f.name); });
    if (images.length === 0) {
      toast('Поддерживаются JPG, PNG и WebP', 'warn');
      return;
    }
    const room = 30 - exifItems.length;
    if (room <= 0) {
      toast('Достигнут лимит 30 фото — очистите список', 'warn');
      return;
    }
    const batch = images.slice(0, room);
    if (images.length > room) {
      toast('Добавлено ' + batch.length + ' фото (лимит пакета — 30)', 'warn');
    }

    let gpsFound = 0;
    let losslessCount = 0;
    for (let i = 0; i < batch.length; i += 1) {
      const f = batch[i];
      const ab = await f.arrayBuffer();
      const meta = inspectImageMetadata(ab);
      if (meta.hasGps) gpsFound += 1;
      const item = {
        file: f,
        rawAb: ab,
        thumbUrl: URL.createObjectURL(f),
        meta: meta,
        cleanBlob: null,
        cleanName: '',
        cleanMode: 'canvas',
        keptIcc: false,
        width: 0,
        height: 0,
        status: 'pending'
      };
      exifItems.push(item);
      renderExifList();
      try {
        await cleanSinglePhoto(item);
        if (item.cleanMode === 'lossless') losslessCount += 1;
      } catch (_e) {
        item.status = 'error';
      }
      renderExifList();
    }

    toast(
      gpsFound > 0
        ? ('Очищено ' + batch.length + ' фото (удалены GPS в ' + gpsFound + ')')
        : ('Очищено ' + batch.length + ' фото от EXIF/метаданных' + (losslessCount > 0 ? ' (JPEG lossless)' : '')),
      'ok'
    );
    setStatus('EXIF / GPS · Очищено ' + exifItems.length + ' фото' + (losslessCount > 0 ? ' · Lossless JPEG' : ''), 'exif');
  }

  wireDropzone(exifDrop, exifInput, addExifFiles);

  if (exifQualityRange) {
    exifQualityRange.addEventListener('input', function () {
      if (exifQualityVal) exifQualityVal.textContent = exifQualityRange.value + '%';
    });
  }

  if (exifReprocessBtn) {
    exifReprocessBtn.addEventListener('click', async function () {
      for (let i = 0; i < exifItems.length; i += 1) {
        await cleanSinglePhoto(exifItems[i]);
      }
      renderExifList();
      toast('Все фото пересобраны с новыми настройками', 'ok');
    });
  }

  if (exifZipAllBtn) {
    exifZipAllBtn.addEventListener('click', async function () {
      const ready = exifItems.filter(function (it) { return !!it.cleanBlob; });
      if (ready.length === 0) return;
      exifZipAllBtn.disabled = true;
      try {
        const entries = [];
        for (let i = 0; i < ready.length; i += 1) {
          const ab = await ready[i].cleanBlob.arrayBuffer();
          entries.push({ name: ready[i].cleanName, bytes: new Uint8Array(ab) });
        }
        const zipBlob = await buildZipBlob(entries, false);
        downloadBlob(zipBlob, 'gigastudio-clean-photos.zip');
        toast('ZIP с ' + ready.length + ' чистыми фото скачан', 'ok');
      } finally {
        exifZipAllBtn.disabled = false;
      }
    });
  }

  if (exifClearBtn) {
    exifClearBtn.addEventListener('click', function () {
      exifItems.forEach(function (it) { URL.revokeObjectURL(it.thumbUrl); });
      exifItems = [];
      renderExifList();
      setStatus(TAB_STATUS_DEFAULTS.exif, 'exif');
    });
  }

  if (exifListEl) {
    exifListEl.addEventListener('click', function (ev) {
      const dlBtn = ev.target && ev.target.closest ? ev.target.closest('[data-exif-dl]') : null;
      if (dlBtn) {
        const it = exifItems[Number(dlBtn.getAttribute('data-exif-dl'))];
        if (it && it.cleanBlob) {
          downloadBlob(it.cleanBlob, it.cleanName);
          toast('Скачан чистый файл: ' + it.cleanName, 'ok');
        }
        return;
      }
      const rmBtn = ev.target && ev.target.closest ? ev.target.closest('[data-exif-rm]') : null;
      if (rmBtn) {
        const idx = Number(rmBtn.getAttribute('data-exif-rm'));
        if (idx >= 0 && idx < exifItems.length) {
          URL.revokeObjectURL(exifItems[idx].thumbUrl);
          exifItems.splice(idx, 1);
          renderExifList();
        }
      }
    });
  }

  // ═══════════════════════════════════════════════════════════════
  // TOOL 5: PALETTE EXTRACTOR (K-MEANS++ 8 COLORS) & CSS GRADIENTS
  // ═══════════════════════════════════════════════════════════════
  const palDrop = document.getElementById('tkPalDrop');
  const palInput = document.getElementById('tkPalInput');
  const palPreviewBox = document.getElementById('tkPalPreviewBox');
  const palPreviewImg = document.getElementById('tkPalPreviewImg');
  const palImgMeta = document.getElementById('tkPalImgMeta');
  const palGrid = document.getElementById('tkPalGrid');
  const palSortSel = document.getElementById('tkPalSort');
  const palGradKind = document.getElementById('tkPalGradKind');
  const palAngleRange = document.getElementById('tkPalAngle');
  const palAngleVal = document.getElementById('tkPalAngleVal');
  const palGradBanner = document.getElementById('tkPalGradBanner');
  const palGradLabel = document.getElementById('tkPalGradLabel');
  const palCssCode = document.getElementById('tkPalCssCode');
  const palCopyGradBtn = document.getElementById('tkPalCopyGradBtn');
  const palCopyVarsBtn = document.getElementById('tkPalCopyVarsBtn');
  const palCopyJsonBtn = document.getElementById('tkPalCopyJsonBtn');
  const palShuffleGradBtn = document.getElementById('tkPalShuffleGradBtn');
  const palSvgBtn = document.getElementById('tkPalSvgBtn');
  const palSampleBtn = document.getElementById('tkPalSampleBtn');

  let paletteColors = [];
  let paletteSelectedIdx = [0, 1, 2];
  let paletteImageName = 'palette';
  let palObjectUrl = null;

  function rgbToHex(r, g, b) {
    return '#' + [r, g, b].map(function (v) {
      return Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
    }).join('').toUpperCase();
  }

  function rgbToHsl(r, g, b) {
    const rn = r / 255;
    const gn = g / 255;
    const bn = b / 255;
    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    const d = max - min;
    let h = 0;
    const l = (max + min) / 2;
    const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
    if (d !== 0) {
      if (max === rn) h = ((gn - bn) / d) % 6;
      else if (max === gn) h = (bn - rn) / d + 2;
      else h = (rn - gn) / d + 4;
      h = Math.round(h * 60);
      if (h < 0) h += 360;
    }
    return { h: h, s: Math.round(s * 100), l: Math.round(l * 100) };
  }

  function extractKMeansPalette(imgSource, k) {
    const maxDim = 150;
    const scale = Math.min(1, maxDim / Math.max(imgSource.width, imgSource.height));
    const w = Math.max(1, Math.round(imgSource.width * scale));
    const h = Math.max(1, Math.round(imgSource.height * scale));
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    if (!ctx) return [];
    ctx.drawImage(imgSource, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h).data;

    const pixels = [];
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 128) continue;
      pixels.push([data[i], data[i + 1], data[i + 2]]);
    }
    if (pixels.length === 0) return [];

    const centers = [];
    let bestSeed = 0;
    let bestScore = -1;
    const stride = Math.max(1, Math.floor(pixels.length / 1500));
    for (let i = 0; i < pixels.length; i += stride) {
      const p = pixels[i];
      const spread = Math.max(p[0], p[1], p[2]) - Math.min(p[0], p[1], p[2]);
      if (spread > bestScore) {
        bestScore = spread;
        bestSeed = i;
      }
    }
    centers.push(pixels[bestSeed].slice());

    while (centers.length < k) {
      let farIdx = 0;
      let maxMinDist = -1;
      for (let i = 0; i < pixels.length; i += stride) {
        const p = pixels[i];
        let minD = Infinity;
        for (let j = 0; j < centers.length; j += 1) {
          const dr = p[0] - centers[j][0];
          const dg = p[1] - centers[j][1];
          const db = p[2] - centers[j][2];
          const d = dr * dr + dg * dg + db * db;
          if (d < minD) minD = d;
        }
        if (minD > maxMinDist) {
          maxMinDist = minD;
          farIdx = i;
        }
      }
      if (maxMinDist <= 4) break;
      centers.push(pixels[farIdx].slice());
    }

    const kk = centers.length;
    const counts = new Int32Array(kk);
    const sumR = new Float64Array(kk);
    const sumG = new Float64Array(kk);
    const sumB = new Float64Array(kk);

    for (let iter = 0; iter < 14; iter += 1) {
      counts.fill(0);
      sumR.fill(0);
      sumG.fill(0);
      sumB.fill(0);

      for (let i = 0; i < pixels.length; i += 1) {
        const p = pixels[i];
        let best = 0;
        let bestD = Infinity;
        for (let j = 0; j < kk; j += 1) {
          const dr = p[0] - centers[j][0];
          const dg = p[1] - centers[j][1];
          const db = p[2] - centers[j][2];
          const d = dr * dr + dg * dg + db * db;
          if (d < bestD) {
            bestD = d;
            best = j;
          }
        }
        counts[best] += 1;
        sumR[best] += p[0];
        sumG[best] += p[1];
        sumB[best] += p[2];
      }

      for (let j = 0; j < kk; j += 1) {
        if (counts[j] > 0) {
          centers[j][0] = sumR[j] / counts[j];
          centers[j][1] = sumG[j] / counts[j];
          centers[j][2] = sumB[j] / counts[j];
        }
      }
    }

    const total = pixels.length;
    const result = [];
    for (let j = 0; j < kk; j += 1) {
      if (counts[j] === 0) continue;
      const r = Math.round(centers[j][0]);
      const g = Math.round(centers[j][1]);
      const b = Math.round(centers[j][2]);
      const hsl = rgbToHsl(r, g, b);
      const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      result.push({
        r: r,
        g: g,
        b: b,
        hex: rgbToHex(r, g, b),
        rgb: 'rgb(' + r + ', ' + g + ', ' + b + ')',
        hsl: 'hsl(' + hsl.h + ', ' + hsl.s + '%, ' + hsl.l + '%)',
        hue: hsl.h,
        sat: hsl.s,
        luma: luma,
        pct: Math.max(0.1, (counts[j] / total) * 100),
        ink: luma > 145 ? '#0b0c0f' : '#ffffff'
      });
    }
    return result;
  }

  function getSortedPalette() {
    const mode = palSortSel ? palSortSel.value : 'weight';
    const arr = paletteColors.slice();
    if (mode === 'luma') arr.sort(function (a, b) { return b.luma - a.luma; });
    else if (mode === 'hue') arr.sort(function (a, b) { return a.hue - b.hue; });
    else arr.sort(function (a, b) { return b.pct - a.pct; });
    return arr;
  }

  function buildGradientCss() {
    const sorted = getSortedPalette();
    const chosen = paletteSelectedIdx
      .map(function (idx) { return sorted[idx]; })
      .filter(Boolean);
    const stops = chosen.length >= 2 ? chosen : sorted.slice(0, Math.min(3, sorted.length));
    if (stops.length < 2) return { cssBg: 'linear-gradient(135deg, #10b981, #f59e0b)', snippet: '', label: '—' };

    const angle = palAngleRange ? Number(palAngleRange.value) : 135;
    const kind = palGradKind ? palGradKind.value : 'linear';
    let cssBg = '';
    if (kind === 'conic') {
      const list = stops.map(function (c) { return c.hex; }).concat([stops[0].hex]).join(', ');
      cssBg = 'conic-gradient(from ' + angle + 'deg at 50% 50%, ' + list + ')';
    } else if (kind === 'mesh') {
      const c0 = stops[0].hex;
      const c1 = stops[1].hex;
      const c2 = (stops[2] || stops[0]).hex;
      const c3 = (stops[3] || stops[1]).hex;
      cssBg = 'radial-gradient(at 15% 20%, ' + c0 + ' 0px, transparent 58%), ' +
        'radial-gradient(at 85% 25%, ' + c1 + ' 0px, transparent 56%), ' +
        'radial-gradient(at 75% 88%, ' + c2 + ' 0px, transparent 58%), ' +
        'linear-gradient(' + angle + 'deg, ' + c3 + ', ' + c0 + ')';
    } else {
      cssBg = 'linear-gradient(' + angle + 'deg, ' + stops.map(function (c) { return c.hex; }).join(', ') + ')';
    }

    const snippet = '/* GigaStudio Palette Gradient */\nbackground: ' + cssBg + ';';
    return {
      cssBg: cssBg,
      snippet: snippet,
      label: angle + '° · ' + stops.length + ' цвета (' + kind + ')'
    };
  }

  function renderPaletteUI() {
    const sorted = getSortedPalette();
    if (palSvgBtn) palSvgBtn.disabled = sorted.length === 0;
    if (!palGrid) return;
    if (sorted.length === 0) {
      palGrid.innerHTML = '<div class="st-empty" style="grid-column:1/-1">Загрузите изображение или нажмите «Демо-арт» для извлечения палитры.</div>';
      return;
    }

    const grad = buildGradientCss();
    if (palGradBanner) palGradBanner.style.background = grad.cssBg;
    if (palGradLabel) palGradLabel.textContent = grad.label;
    if (palCssCode) palCssCode.textContent = grad.snippet;

    palGrid.innerHTML = sorted.map(function (c, idx) {
      const inGrad = paletteSelectedIdx.indexOf(idx) !== -1;
      return '<div class="tk-swatch-card' + (inGrad ? ' in-grad' : '') + '">' +
        '<div class="tk-swatch-top" data-pal-toggle="' + idx + '" style="background:' + c.hex + ';color:' + c.ink + '" title="Клик — включить/убрать из градиента">' +
          '<span class="tk-swatch-pct" style="color:#fff">' + c.pct.toFixed(1) + '%</span>' +
          (inGrad ? '<span class="tk-swatch-pct" style="color:#86efac">GRAD</span>' : '') +
        '</div>' +
        '<div class="tk-swatch-body">' +
          '<button type="button" class="tk-copy-line" data-pal-copy="' + esc(c.hex) + '"><span>' + esc(c.hex) + '</span>' + svgIco('copy', 11) + '</button>' +
          '<button type="button" class="tk-copy-line" data-pal-copy="' + esc(c.rgb) + '"><span>' + esc(c.rgb) + '</span>' + svgIco('copy', 11) + '</button>' +
          '<button type="button" class="tk-copy-line" data-pal-copy="' + esc(c.hsl) + '"><span>' + esc(c.hsl) + '</span>' + svgIco('copy', 11) + '</button>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  async function processPaletteFile(file) {
    if (!file) return;
    if (palObjectUrl) URL.revokeObjectURL(palObjectUrl);
    palObjectUrl = URL.createObjectURL(file);
    paletteImageName = (file.name || 'palette').replace(/\.[^.]+$/, '');
    if (palPreviewImg) palPreviewImg.src = palObjectUrl;
    if (palPreviewBox) palPreviewBox.style.display = 'flex';

    try {
      const bmp = await createImageBitmap(file);
      if (palImgMeta) palImgMeta.textContent = (file.name || 'image') + ' · ' + bmp.width + '×' + bmp.height;
      paletteColors = extractKMeansPalette(bmp, 8);
      bmp.close();
      paletteSelectedIdx = [0, 1, 2].filter(function (i) { return i < paletteColors.length; });
      renderPaletteUI();
      toast('Извлечено ' + paletteColors.length + ' доминантных цветов', 'ok');
      setStatus('Палитра · ' + paletteColors.length + ' цветов из ' + (file.name || 'изображения'), 'palette');
    } catch (err) {
      toast('Ошибка анализа палитры: ' + (err && err.message ? err.message : String(err)), 'err');
    }
  }

  wireDropzone(palDrop, palInput, function (files) {
    if (files[0]) processPaletteFile(files[0]);
  });

  if (palGrid) {
    palGrid.addEventListener('click', function (ev) {
      const copyBtn = ev.target && ev.target.closest ? ev.target.closest('[data-pal-copy]') : null;
      if (copyBtn) {
        copyText(copyBtn.getAttribute('data-pal-copy'), 'Цвет');
        return;
      }
      const toggleEl = ev.target && ev.target.closest ? ev.target.closest('[data-pal-toggle]') : null;
      if (toggleEl) {
        const idx = Number(toggleEl.getAttribute('data-pal-toggle'));
        const pos = paletteSelectedIdx.indexOf(idx);
        if (pos !== -1) {
          if (paletteSelectedIdx.length > 2) paletteSelectedIdx.splice(pos, 1);
          else toast('Для градиента нужно минимум 2 цвета', 'warn');
        } else {
          if (paletteSelectedIdx.length >= 4) paletteSelectedIdx.shift();
          paletteSelectedIdx.push(idx);
        }
        renderPaletteUI();
      }
    });
  }

  if (palSortSel) palSortSel.addEventListener('change', renderPaletteUI);
  if (palGradKind) palGradKind.addEventListener('change', renderPaletteUI);
  if (palAngleRange) {
    palAngleRange.addEventListener('input', function () {
      if (palAngleVal) palAngleVal.textContent = palAngleRange.value + '°';
      renderPaletteUI();
    });
  }
  if (palShuffleGradBtn) {
    palShuffleGradBtn.addEventListener('click', function () {
      const len = paletteColors.length;
      if (len < 2) return;
      const pool = [];
      for (let i = 0; i < len; i += 1) pool.push(i);
      for (let i = pool.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = pool[i];
        pool[i] = pool[j];
        pool[j] = tmp;
      }
      paletteSelectedIdx = pool.slice(0, Math.min(3, len));
      if (palAngleRange) {
        palAngleRange.value = String(Math.floor(Math.random() * 12) * 30);
        if (palAngleVal) palAngleVal.textContent = palAngleRange.value + '°';
      }
      renderPaletteUI();
    });
  }

  if (palCopyGradBtn) {
    palCopyGradBtn.addEventListener('click', function () {
      copyText(buildGradientCss().snippet, 'CSS градиент');
    });
  }
  if (palCopyVarsBtn) {
    palCopyVarsBtn.addEventListener('click', function () {
      const sorted = getSortedPalette();
      if (sorted.length === 0) return;
      const css = ':root {\n' + sorted.map(function (c, i) {
        return '  --palette-' + (i + 1) + ': ' + c.hex + '; /* ' + c.pct.toFixed(1) + '% */';
      }).join('\n') + '\n}';
      copyText(css, 'CSS :root переменные');
    });
  }
  if (palCopyJsonBtn) {
    palCopyJsonBtn.addEventListener('click', function () {
      const sorted = getSortedPalette();
      if (sorted.length === 0) return;
      copyText(JSON.stringify(sorted.map(function (c) { return c.hex; }), null, 2), 'JSON палитра');
    });
  }

  if (palSvgBtn) {
    palSvgBtn.addEventListener('click', function () {
      const sorted = getSortedPalette();
      if (sorted.length === 0) return;
      const w = 1200;
      const h = 640;
      const gradStops = sorted.slice(0, 4).map(function (c, i, arr) {
        const pct = arr.length > 1 ? Math.round((i / (arr.length - 1)) * 100) : 0;
        return '<stop offset="' + pct + '%" stop-color="' + c.hex + '"/>';
      }).join('');

      const tiles = sorted.map(function (c, i) {
        const col = i % 4;
        const row = Math.floor(i / 4);
        const x = 40 + col * 284;
        const y = 94 + row * 204;
        return '<g transform="translate(' + x + ',' + y + ')">' +
          '<rect width="264" height="184" rx="10" fill="#101217" stroke="rgba(255,255,255,0.12)"/>' +
          '<rect x="10" y="10" width="244" height="92" rx="6" fill="' + c.hex + '"/>' +
          '<text x="20" y="128" fill="#f1f3f7" font-family="JetBrains Mono,monospace" font-size="17" font-weight="700">' + c.hex + '</text>' +
          '<text x="244" y="128" text-anchor="end" fill="#8b93a6" font-family="JetBrains Mono,monospace" font-size="13">' + c.pct.toFixed(1) + '%</text>' +
          '<text x="20" y="150" fill="#94a3b8" font-family="JetBrains Mono,monospace" font-size="11.5">' + c.rgb + '</text>' +
          '<text x="20" y="168" fill="#94a3b8" font-family="JetBrains Mono,monospace" font-size="11.5">' + c.hsl + '</text>' +
        '</g>';
      }).join('');

      const svg = '<?xml version="1.0" encoding="UTF-8"?>' +
        '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' +
        '<defs><linearGradient id="palGrad" x1="0%" y1="0%" x2="100%" y2="0%">' + gradStops + '</linearGradient></defs>' +
        '<rect width="' + w + '" height="' + h + '" fill="#0a0b0e"/>' +
        '<text x="40" y="54" fill="#f1f3f7" font-family="Inter,sans-serif" font-size="26" font-weight="700">GigaStudio Palette · ' + esc(paletteImageName) + '</text>' +
        '<text x="1160" y="54" text-anchor="end" fill="#8b93a6" font-family="JetBrains Mono,monospace" font-size="14">8 DOMINANT COLORS · K-MEANS++</text>' +
        tiles +
        '<rect x="40" y="516" width="1120" height="84" rx="10" fill="url(#palGrad)"/>' +
        '</svg>';

      downloadBlob(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), paletteImageName + '-palette.svg');
      toast('SVG-карточка палитры скачана', 'ok');
    });
  }

  if (palSampleBtn) {
    palSampleBtn.addEventListener('click', function () {
      const c = document.createElement('canvas');
      c.width = 480;
      c.height = 300;
      const ctx = c.getContext('2d');
      if (!ctx) return;
      const g = ctx.createLinearGradient(0, 0, 480, 300);
      g.addColorStop(0, '#0f172a');
      g.addColorStop(0.35, '#1e3a5f');
      g.addColorStop(0.7, '#be123c');
      g.addColorStop(1, '#f59e0b');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 480, 300);
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.arc(110, 210, 72, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(360, 95, 62, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.arc(245, 145, 42, 0, Math.PI * 2);
      ctx.fill();
      c.toBlob(function (b) {
        if (b) processPaletteFile(new File([b], 'editorial-demo.png', { type: 'image/png' }));
      }, 'image/png');
    });
  }

  // ═══════════════════════════════════════════════════════════════
  // TOOL 6: DEV & TEXT UTILITIES (JSON / DIFF / HASH / BASE64)
  // ═══════════════════════════════════════════════════════════════
  const devTabBtns = Array.from(document.querySelectorAll('[data-dev-tab]'));
  const devPanes = Array.from(document.querySelectorAll('[data-dev-pane]'));

  devTabBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      const target = btn.getAttribute('data-dev-tab');
      devTabBtns.forEach(function (b) { b.classList.toggle('active', b === btn); });
      devPanes.forEach(function (p) { p.classList.toggle('is-active', p.getAttribute('data-dev-pane') === target); });
    });
  });

  // ── 6A: JSON ──
  const jsonInput = document.getElementById('tkJsonInput');
  const jsonHighlight = document.getElementById('tkJsonHighlight');
  const jsonErrBox = document.getElementById('tkJsonErrBox');
  const jsonStatusBadge = document.getElementById('tkJsonStatusBadge');
  const jsonMeta = document.getElementById('tkJsonMeta');
  const jsonPretty2 = document.getElementById('tkJsonPretty2');
  const jsonPretty4 = document.getElementById('tkJsonPretty4');
  const jsonMinify = document.getElementById('tkJsonMinify');
  const jsonSort = document.getElementById('tkJsonSort');
  const jsonSample = document.getElementById('tkJsonSample');
  const jsonCopy = document.getElementById('tkJsonCopy');
  const jsonDownload = document.getElementById('tkJsonDownload');

  function sortJsonDeep(val) {
    if (Array.isArray(val)) return val.map(sortJsonDeep);
    if (val && typeof val === 'object') {
      const out = {};
      Object.keys(val).sort().forEach(function (k) {
        out[k] = sortJsonDeep(val[k]);
      });
      return out;
    }
    return val;
  }

  function countJsonStats(val, depth) {
    const d = depth || 0;
    if (Array.isArray(val)) {
      let keys = 0;
      let maxD = d + 1;
      for (let i = 0; i < val.length; i += 1) {
        const sub = countJsonStats(val[i], d + 1);
        keys += sub.keys;
        if (sub.maxD > maxD) maxD = sub.maxD;
      }
      return { keys: keys, maxD: maxD };
    }
    if (val && typeof val === 'object') {
      const ks = Object.keys(val);
      let keys = ks.length;
      let maxD = d + 1;
      for (let i = 0; i < ks.length; i += 1) {
        const sub = countJsonStats(val[ks[i]], d + 1);
        keys += sub.keys;
        if (sub.maxD > maxD) maxD = sub.maxD;
      }
      return { keys: keys, maxD: maxD };
    }
    return { keys: 0, maxD: d };
  }

  function highlightJsonHtml(jsonStr) {
    const escaped = esc(jsonStr);
    return escaped.replace(
      /(&quot;(?:\\u[a-fA-F0-9]{4}|\\[^u]|[^\\&]|&(?!quot;))*&quot;(\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g,
      function (match, _g1, isKey) {
        if (isKey) return '<span class="tk-json-k">' + match + '</span>';
        if (match.indexOf('&quot;') === 0) return '<span class="tk-json-s">' + match + '</span>';
        if (match === 'true' || match === 'false') return '<span class="tk-json-b">' + match + '</span>';
        if (match === 'null') return '<span class="tk-json-null">' + match + '</span>';
        return '<span class="tk-json-n">' + match + '</span>';
      }
    );
  }

  function locateJsonError(raw, errMsg) {
    let line = null;
    let col = null;
    const lcMatch = errMsg.match(/line\s+(\d+)\s+column\s+(\d+)/i);
    if (lcMatch) {
      line = Number(lcMatch[1]);
      col = Number(lcMatch[2]);
    } else {
      const posMatch = errMsg.match(/position\s+(\d+)/i);
      if (posMatch) {
        const pos = Math.min(raw.length, Number(posMatch[1]));
        const before = raw.slice(0, pos);
        const lines = before.split('\n');
        line = lines.length;
        col = lines[lines.length - 1].length + 1;
      }
    }
    if (!line) return errMsg;
    const allLines = raw.split('\n');
    const offending = allLines[line - 1] || '';
    const caret = ' '.repeat(Math.max(0, (col || 1) - 1)) + '^';
    return 'Ошибка синтаксиса (строка ' + line + ', колонка ' + col + '): ' + errMsg + '\n\n' +
      String(line).padStart(4, ' ') + ' | ' + offending + '\n' +
      '     | ' + caret;
  }

  function validateJsonLive() {
    if (!jsonInput) return null;
    const raw = jsonInput.value;
    if (!raw.trim()) {
      if (jsonErrBox) jsonErrBox.style.display = 'none';
      if (jsonStatusBadge) {
        jsonStatusBadge.className = 'st-badge';
        jsonStatusBadge.textContent = 'Пусто';
      }
      if (jsonHighlight) jsonHighlight.textContent = '';
      if (jsonMeta) jsonMeta.textContent = '0 B';
      return null;
    }
    try {
      const parsed = JSON.parse(raw);
      if (jsonErrBox) jsonErrBox.style.display = 'none';
      if (jsonStatusBadge) {
        jsonStatusBadge.className = 'st-badge st-badge-ok';
        jsonStatusBadge.textContent = 'Валидный JSON';
      }
      const stats = countJsonStats(parsed, 0);
      const rootType = Array.isArray(parsed) ? ('Array[' + parsed.length + ']') : (parsed === null ? 'null' : typeof parsed);
      if (jsonMeta) {
        jsonMeta.textContent = rootType + ' · ключей: ' + stats.keys + ' · глубина: ' + stats.maxD + ' · ' + fmtBytes(new TextEncoder().encode(raw).length);
      }
      const pretty = JSON.stringify(parsed, null, 2);
      if (jsonHighlight) {
        jsonHighlight.innerHTML = pretty.length > 150000 ? esc(pretty.slice(0, 150000) + '\n...') : highlightJsonHtml(pretty);
      }
      return parsed;
    } catch (err) {
      const msg = err && err.message ? err.message : String(err);
      if (jsonErrBox) {
        jsonErrBox.textContent = locateJsonError(raw, msg);
        jsonErrBox.style.display = '';
      }
      if (jsonStatusBadge) {
        jsonStatusBadge.className = 'tk-pill-danger';
        jsonStatusBadge.textContent = 'Ошибка JSON';
      }
      if (jsonMeta) jsonMeta.textContent = 'Невалидный синтаксис';
      return null;
    }
  }

  if (jsonInput) jsonInput.addEventListener('input', validateJsonLive);
  if (jsonPretty2) jsonPretty2.addEventListener('click', function () {
    const p = validateJsonLive();
    if (p !== null && jsonInput) { jsonInput.value = JSON.stringify(p, null, 2); validateJsonLive(); }
  });
  if (jsonPretty4) jsonPretty4.addEventListener('click', function () {
    const p = validateJsonLive();
    if (p !== null && jsonInput) { jsonInput.value = JSON.stringify(p, null, 4); validateJsonLive(); }
  });
  if (jsonMinify) jsonMinify.addEventListener('click', function () {
    const p = validateJsonLive();
    if (p !== null && jsonInput) { jsonInput.value = JSON.stringify(p); validateJsonLive(); }
  });
  if (jsonSort) jsonSort.addEventListener('click', function () {
    const p = validateJsonLive();
    if (p !== null && jsonInput) { jsonInput.value = JSON.stringify(sortJsonDeep(p), null, 2); validateJsonLive(); toast('Ключи отсортированы по алфавиту', 'ok'); }
  });
  if (jsonSample) jsonSample.addEventListener('click', function () {
    if (!jsonInput) return;
    jsonInput.value = JSON.stringify({
      studio: 'GigaStudio Toolkit',
      localOnly: true,
      version: 2,
      tools: ['AI-OCR', 'ZIP/.siq', 'QR', 'EXIF', 'Palette', 'Dev'],
      privacy: { cloudUploads: 0, apiKeys: null }
    }, null, 2);
    validateJsonLive();
  });
  if (jsonCopy) jsonCopy.addEventListener('click', function () {
    copyText(jsonInput ? jsonInput.value : '', 'JSON');
  });
  if (jsonDownload) jsonDownload.addEventListener('click', function () {
    const val = jsonInput ? jsonInput.value : '';
    if (!val.trim()) return;
    downloadBlob(new Blob([val], { type: 'application/json;charset=utf-8' }), 'formatted.json');
  });

  // ── 6B: LIVE SIDE-BY-SIDE TEXT DIFF (LCS) ──
  const diffA = document.getElementById('tkDiffA');
  const diffB = document.getElementById('tkDiffB');
  const diffIgnoreCase = document.getElementById('tkDiffIgnoreCase');
  const diffIgnoreWs = document.getElementById('tkDiffIgnoreWs');
  const diffSwap = document.getElementById('tkDiffSwap');
  const diffSample = document.getElementById('tkDiffSample');
  const diffCopyPatch = document.getElementById('tkDiffCopyPatch');
  const diffAddedBadge = document.getElementById('tkDiffAddedBadge');
  const diffRemovedBadge = document.getElementById('tkDiffRemovedBadge');
  const diffSameBadge = document.getElementById('tkDiffSameBadge');
  const diffTable = document.getElementById('tkDiffTable');

  let lastUnifiedPatch = '';

  function normalizeDiffLine(line) {
    let s = line;
    if (diffIgnoreWs && diffIgnoreWs.checked) s = s.replace(/\s+/g, ' ').trim();
    if (diffIgnoreCase && diffIgnoreCase.checked) s = s.toLowerCase();
    return s;
  }

  function computeLineDiff(linesA, linesB) {
    const m = linesA.length;
    const n = linesB.length;
    const normA = linesA.map(normalizeDiffLine);
    const normB = linesB.map(normalizeDiffLine);

    if (m * n > 400000) {
      const ops = [];
      const max = Math.max(m, n);
      for (let i = 0; i < max; i += 1) {
        if (i < m && i < n && normA[i] === normB[i]) {
          ops.push({ type: 'eq', a: linesA[i], b: linesB[i], la: i + 1, lb: i + 1 });
        } else {
          if (i < m) ops.push({ type: 'del', a: linesA[i], la: i + 1 });
          if (i < n) ops.push({ type: 'add', b: linesB[i], lb: i + 1 });
        }
      }
      return ops;
    }

    const dp = new Int32Array((m + 1) * (n + 1));
    const stride = n + 1;
    for (let i = m - 1; i >= 0; i -= 1) {
      for (let j = n - 1; j >= 0; j -= 1) {
        if (normA[i] === normB[j]) {
          dp[i * stride + j] = dp[(i + 1) * stride + (j + 1)] + 1;
        } else {
          const d1 = dp[(i + 1) * stride + j];
          const d2 = dp[i * stride + (j + 1)];
          dp[i * stride + j] = d1 >= d2 ? d1 : d2;
        }
      }
    }

    const ops = [];
    let i = 0;
    let j = 0;
    while (i < m && j < n) {
      if (normA[i] === normB[j]) {
        ops.push({ type: 'eq', a: linesA[i], b: linesB[j], la: i + 1, lb: j + 1 });
        i += 1;
        j += 1;
      } else if (dp[(i + 1) * stride + j] >= dp[i * stride + (j + 1)]) {
        ops.push({ type: 'del', a: linesA[i], la: i + 1 });
        i += 1;
      } else {
        ops.push({ type: 'add', b: linesB[j], lb: j + 1 });
        j += 1;
      }
    }
    while (i < m) { ops.push({ type: 'del', a: linesA[i], la: i + 1 }); i += 1; }
    while (j < n) { ops.push({ type: 'add', b: linesB[j], lb: j + 1 }); j += 1; }
    return ops;
  }

  function highlightInlineDiff(a, b) {
    let prefix = 0;
    const minLen = Math.min(a.length, b.length);
    while (prefix < minLen && a[prefix] === b[prefix]) prefix += 1;
    let suffix = 0;
    while (suffix < (minLen - prefix) && a[a.length - 1 - suffix] === b[b.length - 1 - suffix]) suffix += 1;
    const aMid = a.slice(prefix, a.length - suffix);
    const bMid = b.slice(prefix, b.length - suffix);
    return {
      htmlA: esc(a.slice(0, prefix)) + (aMid ? ('<span class="tk-diff-mark-del">' + esc(aMid) + '</span>') : '') + esc(a.slice(a.length - suffix)),
      htmlB: esc(b.slice(0, prefix)) + (bMid ? ('<span class="tk-diff-mark-add">' + esc(bMid) + '</span>') : '') + esc(b.slice(b.length - suffix))
    };
  }

  function renderDiff() {
    if (!diffA || !diffB || !diffTable) return;
    const textA = diffA.value;
    const textB = diffB.value;
    if (!textA && !textB) {
      diffTable.innerHTML = '<tbody><tr><td class="st-muted" style="padding:18px;text-align:center">Введите тексты выше или нажмите «Пример» для сравнения side-by-side.</td></tr></tbody>';
      if (diffAddedBadge) diffAddedBadge.textContent = '+0';
      if (diffRemovedBadge) diffRemovedBadge.textContent = '-0';
      if (diffSameBadge) diffSameBadge.textContent = '=0';
      lastUnifiedPatch = '';
      return;
    }

    const linesA = textA.replace(/\r\n/g, '\n').split('\n');
    const linesB = textB.replace(/\r\n/g, '\n').split('\n');
    const ops = computeLineDiff(linesA, linesB);

    let added = 0;
    let removed = 0;
    let same = 0;
    const patchLines = ['--- A (Оригинал)', '+++ B (Изменённый)'];
    const rows = [];

    let idx = 0;
    while (idx < ops.length) {
      const op = ops[idx];
      if (op.type === 'eq') {
        same += 1;
        patchLines.push(' ' + op.a);
        rows.push(
          '<tr>' +
            '<td class="tk-diff-ln">' + op.la + '</td><td>' + esc(op.a) + '</td>' +
            '<td class="tk-diff-ln">' + op.lb + '</td><td>' + esc(op.b) + '</td>' +
          '</tr>'
        );
        idx += 1;
      } else {
        const dels = [];
        const adds = [];
        while (idx < ops.length && ops[idx].type !== 'eq') {
          if (ops[idx].type === 'del') { dels.push(ops[idx]); removed += 1; patchLines.push('-' + ops[idx].a); }
          else { adds.push(ops[idx]); added += 1; patchLines.push('+' + ops[idx].b); }
          idx += 1;
        }
        const pairs = Math.max(dels.length, adds.length);
        for (let k = 0; k < pairs; k += 1) {
          const d = dels[k];
          const a = adds[k];
          if (d && a) {
            const hl = highlightInlineDiff(d.a, a.b);
            rows.push(
              '<tr>' +
                '<td class="tk-diff-ln">' + d.la + '</td><td class="tk-diff-del">' + hl.htmlA + '</td>' +
                '<td class="tk-diff-ln">' + a.lb + '</td><td class="tk-diff-add">' + hl.htmlB + '</td>' +
              '</tr>'
            );
          } else if (d) {
            rows.push(
              '<tr>' +
                '<td class="tk-diff-ln">' + d.la + '</td><td class="tk-diff-del">' + esc(d.a) + '</td>' +
                '<td class="tk-diff-ln"></td><td class="tk-diff-empty"></td>' +
              '</tr>'
            );
          } else if (a) {
            rows.push(
              '<tr>' +
                '<td class="tk-diff-ln"></td><td class="tk-diff-empty"></td>' +
                '<td class="tk-diff-ln">' + a.lb + '</td><td class="tk-diff-add">' + esc(a.b) + '</td>' +
              '</tr>'
            );
          }
        }
      }
    }

    lastUnifiedPatch = patchLines.join('\n');
    if (diffAddedBadge) diffAddedBadge.textContent = '+' + added;
    if (diffRemovedBadge) diffRemovedBadge.textContent = '-' + removed;
    if (diffSameBadge) diffSameBadge.textContent = '=' + same;
    diffTable.innerHTML = '<tbody>' + rows.join('') + '</tbody>';
  }

  [diffA, diffB, diffIgnoreCase, diffIgnoreWs].forEach(function (el) {
    if (!el) return;
    el.addEventListener('input', renderDiff);
    el.addEventListener('change', renderDiff);
  });

  if (diffSwap) {
    diffSwap.addEventListener('click', function () {
      if (!diffA || !diffB) return;
      const tmp = diffA.value;
      diffA.value = diffB.value;
      diffB.value = tmp;
      renderDiff();
    });
  }
  if (diffSample) {
    diffSample.addEventListener('click', function () {
      if (!diffA || !diffB) return;
      diffA.value = 'server: GigaStudio v1\nmode: cloud\nocr: disabled\nmaxFileSizeMB: 25\nprivacy: standard';
      diffB.value = 'server: GigaStudio v2\nmode: 100% local\nocr: Tesseract.js v5 (RU+EN)\nzip: CompressionStream\nmaxFileSizeMB: unlimited\nprivacy: zero-upload';
      renderDiff();
    });
  }
  if (diffCopyPatch) {
    diffCopyPatch.addEventListener('click', function () {
      copyText(lastUnifiedPatch, 'Unified Diff');
    });
  }

  // ── 6C: WEBCRYPTO HASH + PURE-JS SHA-256 FALLBACK FOR PLAIN HTTP LAN IPS ──
  const SHA256_K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ]);

  function sha256PureHex(bytes) {
    const len = bytes.length;
    const bitLenHi = Math.floor((len * 8) / 4294967296);
    const bitLenLo = (len * 8) >>> 0;
    const padLen = ((len + 9 + 63) >> 6) << 6;
    const buf = new Uint8Array(padLen);
    buf.set(bytes);
    buf[len] = 0x80;
    const dv = new DataView(buf.buffer);
    dv.setUint32(padLen - 8, bitLenHi, false);
    dv.setUint32(padLen - 4, bitLenLo, false);

    let h0 = 0x6a09e667;
    let h1 = 0xbb67ae85;
    let h2 = 0x3c6ef372;
    let h3 = 0xa54ff53a;
    let h4 = 0x510e527f;
    let h5 = 0x9b05688c;
    let h6 = 0x1f83d9ab;
    let h7 = 0x5be0cd19;
    const w = new Uint32Array(64);

    for (let off = 0; off < padLen; off += 64) {
      for (let i = 0; i < 16; i += 1) {
        w[i] = dv.getUint32(off + i * 4, false);
      }
      for (let i = 16; i < 64; i += 1) {
        const s0 = ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^ ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^ (w[i - 15] >>> 3);
        const s1 = ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^ ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (let i = 0; i < 64; i += 1) {
        const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        const ch = (e & f) ^ ((~e) & g);
        const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
        const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const temp2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + temp1) >>> 0;
        d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
      }
      h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
      h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
    }

    const words = [h0, h1, h2, h3, h4, h5, h6, h7];
    let hex = '';
    for (let i = 0; i < 8; i += 1) {
      hex += words[i].toString(16).padStart(8, '0');
    }
    return hex;
  }

  const hashText = document.getElementById('tkHashText');
  const hashDrop = document.getElementById('tkHashDrop');
  const hashFileInput = document.getElementById('tkHashFileInput');
  const hashSourceMeta = document.getElementById('tkHashSourceMeta');
  const hashUpper = document.getElementById('tkHashUpper');
  const hashVerify = document.getElementById('tkHashVerify');
  const hashVerifyStatus = document.getElementById('tkHashVerifyStatus');
  const hashVals = {
    'SHA-256': document.getElementById('tkHashVal256'),
    'SHA-1': document.getElementById('tkHashVal1'),
    'SHA-384': document.getElementById('tkHashVal384'),
    'SHA-512': document.getElementById('tkHashVal512')
  };
  let lastHashes = {};
  let hashSeq = 0;

  function bufToHex(ab) {
    const arr = new Uint8Array(ab);
    let out = '';
    for (let i = 0; i < arr.length; i += 1) {
      out += arr[i].toString(16).padStart(2, '0');
    }
    return out;
  }

  function renderHashDisplay() {
    const up = !!(hashUpper && hashUpper.checked);
    const expected = (hashVerify ? hashVerify.value : '').trim().toLowerCase().replace(/\s+/g, '');
    let matchedAlg = '';

    ['SHA-256', 'SHA-1', 'SHA-384', 'SHA-512'].forEach(function (alg) {
      const hex = lastHashes[alg] || '';
      const el = hashVals[alg];
      if (el) {
        if (!hex) el.textContent = '—';
        else if (/^[0-9a-f]+$/i.test(hex)) el.textContent = up ? hex.toUpperCase() : hex;
        else el.textContent = hex;
      }
      const isMatch = Boolean(expected && hex && /^[0-9a-f]+$/i.test(hex) && expected === hex);
      if (isMatch) matchedAlg = alg;
      const row = document.querySelector('[data-hash-row="' + alg + '"]');
      if (row) row.classList.toggle('is-match', isMatch);
    });

    if (hashVerifyStatus) {
      if (!expected) {
        hashVerifyStatus.className = 'st-badge';
        hashVerifyStatus.textContent = 'Вставьте контрольную сумму';
      } else if (matchedAlg) {
        hashVerifyStatus.className = 'st-badge st-badge-ok';
        hashVerifyStatus.textContent = 'Совпадает (' + matchedAlg + ')';
      } else {
        hashVerifyStatus.className = 'tk-pill-danger';
        hashVerifyStatus.textContent = 'Не совпадает';
      }
    }
  }

  async function computeHashesFromBuffer(ab, label) {
    const seq = ++hashSeq;
    const t0 = performance.now();
    const hasSubtle = !!(window.crypto && window.crypto.subtle && typeof window.crypto.subtle.digest === 'function');

    if (hasSubtle) {
      try {
        const algs = ['SHA-256', 'SHA-1', 'SHA-384', 'SHA-512'];
        const digests = await Promise.all(algs.map(function (alg) {
          return window.crypto.subtle.digest(alg, ab);
        }));
        if (seq !== hashSeq) return;
        const ms = Math.max(1, Math.round(performance.now() - t0));
        for (let i = 0; i < algs.length; i += 1) {
          lastHashes[algs[i]] = bufToHex(digests[i]);
        }
        if (hashSourceMeta) hashSourceMeta.textContent = label + ' · ' + fmtBytes(ab.byteLength) + ' · ' + ms + ' мс';
        renderHashDisplay();
        return;
      } catch (_e) {
        // Fall through to pure-JS SHA-256 if WebCrypto rejects in insecure origin
      }
    }

    // Pure-JS FIPS 180-4 SHA-256 fallback (works on plain HTTP LAN IPs without crypto.subtle!)
    const sha256 = sha256PureHex(new Uint8Array(ab));
    if (seq !== hashSeq) return;
    const ms = Math.max(1, Math.round(performance.now() - t0));
    lastHashes['SHA-256'] = sha256;
    lastHashes['SHA-1'] = 'Требует HTTPS (WebCrypto)';
    lastHashes['SHA-384'] = 'Требует HTTPS (WebCrypto)';
    lastHashes['SHA-512'] = 'Требует HTTPS (WebCrypto)';
    if (hashSourceMeta) hashSourceMeta.textContent = label + ' · ' + fmtBytes(ab.byteLength) + ' · ' + ms + ' мс · Pure-JS SHA-256';
    renderHashDisplay();
  }

  if (hashText) {
    hashText.addEventListener('input', function () {
      const bytes = new TextEncoder().encode(hashText.value);
      computeHashesFromBuffer(bytes.buffer, 'Текст');
    });
  }
  if (hashUpper) hashUpper.addEventListener('change', renderHashDisplay);
  if (hashVerify) hashVerify.addEventListener('input', renderHashDisplay);

  wireDropzone(hashDrop, hashFileInput, async function (files) {
    const f = files[0];
    if (!f) return;
    try {
      const ab = await f.arrayBuffer();
      await computeHashesFromBuffer(ab, 'Файл: ' + f.name);
      toast('Хеши файла ' + f.name + ' рассчитаны', 'ok');
    } catch (err) {
      toast('Ошибка хеширования: ' + (err && err.message ? err.message : String(err)), 'err');
    }
  });

  Array.from(document.querySelectorAll('[data-copy-hash]')).forEach(function (btn) {
    btn.addEventListener('click', function () {
      const alg = btn.getAttribute('data-copy-hash');
      const hex = lastHashes[alg];
      if (!hex || !/^[0-9a-f]+$/i.test(hex)) {
        toast('Хеш ' + alg + ' недоступен на HTTP (используйте SHA-256)', 'warn');
        return;
      }
      const up = !!(hashUpper && hashUpper.checked);
      copyText(up ? hex.toUpperCase() : hex, alg);
    });
  });

  // ── 6D: BASE64 (UTF-8 TEXT + IMAGE/FILE DATA URI) ──
  const b64Plain = document.getElementById('tkB64Plain');
  const b64Encoded = document.getElementById('tkB64Encoded');
  const b64UrlSafe = document.getElementById('tkB64UrlSafe');
  const b64EncodeBtn = document.getElementById('tkB64EncodeBtn');
  const b64DecodeBtn = document.getElementById('tkB64DecodeBtn');
  const b64CopyOut = document.getElementById('tkB64CopyOut');
  const b64Drop = document.getElementById('tkB64Drop');
  const b64FileInput = document.getElementById('tkB64FileInput');
  const b64FileMeta = document.getElementById('tkB64FileMeta');
  const b64DataUri = document.getElementById('tkB64DataUri');
  const b64CopyDataUri = document.getElementById('tkB64CopyDataUri');
  const b64CopyImgTag = document.getElementById('tkB64CopyImgTag');
  const b64CopyCssUrl = document.getElementById('tkB64CopyCssUrl');
  const b64DownloadBtn = document.getElementById('tkB64DownloadBtn');
  const b64ImgPreview = document.getElementById('tkB64ImgPreview');

  let b64CurrentFilename = 'decoded-file';

  function bytesToBase64(bytes, urlSafe) {
    let bin = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    let out = btoa(bin);
    if (urlSafe) out = out.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return out;
  }

  function base64ToBytes(str) {
    let clean = str.trim().replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
    while (clean.length % 4 !== 0) clean += '=';
    const bin = atob(clean);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
    return out;
  }

  if (b64EncodeBtn) {
    b64EncodeBtn.addEventListener('click', function () {
      if (!b64Plain || !b64Encoded) return;
      const bytes = new TextEncoder().encode(b64Plain.value);
      b64Encoded.value = bytesToBase64(bytes, !!(b64UrlSafe && b64UrlSafe.checked));
      toast('Закодировано в Base64 (' + bytes.length + ' байт)', 'ok');
    });
  }

  if (b64DecodeBtn) {
    b64DecodeBtn.addEventListener('click', function () {
      if (!b64Plain || !b64Encoded) return;
      try {
        const bytes = base64ToBytes(b64Encoded.value);
        b64Plain.value = new TextDecoder('utf-8').decode(bytes);
        toast('Декодировано из Base64 (' + bytes.length + ' байт)', 'ok');
      } catch (_e) {
        toast('Некорректная Base64 строка', 'err');
      }
    });
  }

  if (b64CopyOut) {
    b64CopyOut.addEventListener('click', function () {
      copyText(b64Encoded ? b64Encoded.value : '', 'Base64');
    });
  }

  function refreshDataUriPreview() {
    if (!b64DataUri) return;
    const val = b64DataUri.value.trim();
    if (!val) {
      if (b64ImgPreview) b64ImgPreview.style.display = 'none';
      if (b64DownloadBtn) b64DownloadBtn.disabled = true;
      return;
    }
    const isDataUri = /^data:([^;]+);base64,/i.test(val);
    const isImg = /^data:image\//i.test(val);
    if (b64ImgPreview) {
      if (isImg) {
        b64ImgPreview.src = val;
        b64ImgPreview.style.display = '';
      } else {
        b64ImgPreview.style.display = 'none';
      }
    }
    if (b64DownloadBtn) b64DownloadBtn.disabled = !isDataUri && val.length < 4;
  }

  wireDropzone(b64Drop, b64FileInput, function (files) {
    const f = files[0];
    if (!f) return;
    b64CurrentFilename = f.name || 'file';
    const reader = new FileReader();
    reader.onload = function () {
      const uri = String(reader.result || '');
      if (b64DataUri) b64DataUri.value = uri;
      if (b64FileMeta) b64FileMeta.textContent = f.name + ' · ' + fmtBytes(f.size) + ' → ' + fmtBytes(uri.length) + ' URI';
      refreshDataUriPreview();
      toast('Файл сконвертирован в Base64 Data URI', 'ok');
    };
    reader.readAsDataURL(f);
  });

  if (b64DataUri) b64DataUri.addEventListener('input', refreshDataUriPreview);
  if (b64CopyDataUri) b64CopyDataUri.addEventListener('click', function () { copyText(b64DataUri ? b64DataUri.value.trim() : '', 'Data URI'); });
  if (b64CopyImgTag) b64CopyImgTag.addEventListener('click', function () {
    const v = b64DataUri ? b64DataUri.value.trim() : '';
    if (v) copyText('<img src="' + v + '" alt="">', 'HTML <img>');
  });
  if (b64CopyCssUrl) b64CopyCssUrl.addEventListener('click', function () {
    const v = b64DataUri ? b64DataUri.value.trim() : '';
    if (v) copyText('background-image: url("' + v + '");', 'CSS url()');
  });

  if (b64DownloadBtn) {
    b64DownloadBtn.addEventListener('click', function () {
      const val = b64DataUri ? b64DataUri.value.trim() : '';
      if (!val) return;
      try {
        let mime = 'application/octet-stream';
        let rawB64 = val;
        const m = val.match(/^data:([^;]+);base64,([\s\S]+)$/i);
        if (m) {
          mime = m[1];
          rawB64 = m[2];
        }
        const bytes = base64ToBytes(rawB64);
        const extMap = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp', 'image/gif': '.gif', 'image/svg+xml': '.svg', 'application/pdf': '.pdf' };
        const name = b64CurrentFilename.indexOf('.') !== -1 ? b64CurrentFilename : ('decoded' + (extMap[mime] || '.bin'));
        downloadBlob(new Blob([bytes], { type: mime }), name);
        toast('Декодированный файл скачан (' + fmtBytes(bytes.length) + ')', 'ok');
      } catch (_e) {
        toast('Не удалось декодировать Data URI / Base64', 'err');
      }
    });
  }

  // ═══════════════════════════════════════════════════════════════
  // GLOBAL CTRL+V PASTE HANDLER FOR SCREENSHOTS & IMAGES
  // ═══════════════════════════════════════════════════════════════
  document.addEventListener('paste', function (ev) {
    const cd = ev.clipboardData;
    if (!cd || !cd.items) return;
    let imgFile = null;
    for (let i = 0; i < cd.items.length; i += 1) {
      const it = cd.items[i];
      if (it && it.kind === 'file' && it.type && it.type.indexOf('image/') === 0) {
        imgFile = it.getAsFile();
        break;
      }
    }
    if (!imgFile) return;

    ev.preventDefault();
    const namedFile = new File([imgFile], 'screenshot-' + Date.now() + '.png', { type: imgFile.type || 'image/png' });
    if (activeTab === 'palette') {
      processPaletteFile(namedFile);
      toast('Скриншот из буфера загружен в Палитру', 'ok');
    } else if (activeTab === 'exif') {
      addExifFiles([namedFile]);
    } else if (activeTab === 'qr') {
      loadQrLogoFile(namedFile);
      toast('Скриншот установлен как логотип QR', 'ok');
    } else {
      if (activeTab !== 'ocr') activateTab('ocr', true);
      loadOcrImage(namedFile);
      toast('Скриншот из буфера загружен в AI-OCR', 'ok');
    }
  });

  // ═══════════════════════════════════════════════════════════════
  // INIT FROM URL HASH + DEFAULT HASH EMPTY COMPUTATION
  // ═══════════════════════════════════════════════════════════════
  const initHash = (window.location.hash || '').replace(/^#/, '').toLowerCase();
  activateTab(VALID_TABS.indexOf(initHash) !== -1 ? initHash : 'ocr', false);
  computeHashesFromBuffer(new ArrayBuffer(0), 'Пусто');
})();`;

export function renderStudioToolkitPage(options?: {
  publicBaseUrl?: string | null;
}): string {
  return renderStudioPage({
    activeTool: 'toolkit',
    title: 'GigaStudio Toolkit — AI-OCR, ZIP, QR, EXIF, Палитра и Dev-утилиты',
    subtitle:
      'Швейцарский нож для файлов 100% в браузере: AI-OCR (RU+EN) с Ctrl+V, ZIP/.siq архиватор, нативный Pure-JS QR с логотипом, lossless JPEG EXIF-скраббер, экстрактор палитры и JSON/Diff/SHA-256/Base64.',
    extraCss: STUDIO_TOOLKIT_CSS,
    bodyHtml: renderToolkitBodyHtml(),
    clientScript: STUDIO_TOOLKIT_CLIENT_SCRIPT,
    publicBaseUrl: options?.publicBaseUrl ?? null,
  });
}
