import { renderStudioPage } from './studio-shell.js';

export interface RenderStudioToolOptions {
  publicBaseUrl?: string | null;
}

const SHARED_TOOL_CSS = `
.td-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  padding: 7px 13px; border-radius: var(--st-radius); cursor: pointer;
  border: 1px solid var(--st-line-hi);
  background: var(--st-panel-2); color: var(--st-ink);
  font-size: 12.5px; font-weight: 600; white-space: nowrap;
  transition: background 0.14s, border-color 0.14s, transform 0.1s, box-shadow 0.14s;
}
.td-btn:hover:not(:disabled) {
  background: var(--st-panel-3); border-color: var(--st-accent);
}
.td-btn:active:not(:disabled) { transform: translateY(1px); }
.td-btn:disabled { opacity: 0.45; cursor: not-allowed; }
.td-btn-primary {
  background: var(--st-accent); border-color: var(--st-accent);
  color: var(--st-accent-ink); font-weight: 700;
  box-shadow: 0 6px 18px -8px color-mix(in srgb, var(--st-accent) 75%, transparent);
}
.td-btn-primary:hover:not(:disabled) {
  background: color-mix(in srgb, var(--st-accent) 88%, #fff);
  border-color: transparent; color: var(--st-accent-ink);
}
.td-btn-success {
  background: var(--st-ok); border-color: var(--st-ok); color: #031f0e; font-weight: 700;
}
.td-btn-success:hover:not(:disabled) {
  background: color-mix(in srgb, var(--st-ok) 88%, #fff); color: #031f0e;
}
.td-btn-danger {
  background: rgba(239, 68, 68, 0.14); border-color: rgba(239, 68, 68, 0.4); color: #fecaca;
}
.td-btn-danger:hover:not(:disabled) {
  background: rgba(239, 68, 68, 0.24); border-color: #ef4444;
}
.td-btn-sm { padding: 5px 10px; font-size: 11.5px; border-radius: var(--st-radius-sm); }

.td-input, .td-select {
  background: var(--st-bg);
  border: 1px solid var(--st-line-hi);
  border-radius: var(--st-radius-sm);
  padding: 6px 10px; color: var(--st-ink); font-size: 12.5px;
  outline: none; transition: border-color 0.14s, box-shadow 0.14s;
}
.td-input:focus, .td-select:focus {
  border-color: var(--st-accent);
  box-shadow: 0 0 0 2px var(--st-accent-soft);
}

.td-card {
  background: var(--st-panel);
  border: 1px solid var(--st-line);
  border-radius: var(--st-radius-lg);
}

.td-dropzone {
  position: relative;
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px;
  padding: 24px 16px; border-radius: var(--st-radius-lg); text-align: center; cursor: pointer;
  border: 1.5px dashed var(--st-accent-border);
  background: radial-gradient(circle at 50% 0%, var(--st-accent-soft), rgba(11, 12, 15, 0.72));
  transition: border-color 0.15s, background 0.15s;
}
.td-dropzone:hover, .td-dropzone.dragover {
  border-color: var(--st-accent);
  background: radial-gradient(circle at 50% 0%, color-mix(in srgb, var(--st-accent) 26%, transparent), rgba(16, 20, 28, 0.88));
}
.td-dropzone input[type="file"] { display: none; }
.td-drop-ico { font-size: 28px; line-height: 1; }
.td-drop-title { font-weight: 700; font-size: 13.5px; color: var(--st-ink); }
.td-drop-hint { font-size: 12px; color: var(--st-muted); }

.td-toggle {
  display: inline-flex; align-items: center; gap: 7px; cursor: pointer;
  font-size: 12.5px; font-weight: 600; color: var(--st-ink); user-select: none;
}
.td-toggle input { width: 15px; height: 15px; accent-color: var(--st-accent); cursor: pointer; }
.td-hidden { display: none !important; }
`;

const STUDIO_DOCS_CSS = `${SHARED_TOOL_CSS}
.docs-root {
  flex: 1 1 auto; min-height: 0;
  display: flex; flex-direction: column; overflow: hidden;
  background: var(--st-bg);
}
.docs-tabbar {
  flex: 0 0 auto;
  display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
  padding: 8px 16px;
  background: var(--st-panel); border-bottom: 1px solid var(--st-line);
}
.docs-tabs { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.docs-tab {
  display: inline-flex; align-items: center; gap: 8px;
  padding: 7px 14px; border-radius: var(--st-radius); cursor: pointer;
  border: 1px solid var(--st-line); background: var(--st-panel-2);
  color: var(--st-muted); font-size: 12.5px; font-weight: 700;
  transition: all 0.14s ease;
}
.docs-tab:hover { color: var(--st-ink); border-color: var(--st-line-hi); }
.docs-tab.active {
  background: var(--st-accent); border-color: var(--st-accent); color: var(--st-accent-ink);
  box-shadow: 0 6px 18px -8px color-mix(in srgb, var(--st-accent) 80%, transparent);
}
.docs-tab small { font-family: var(--st-mono); font-size: 10.5px; opacity: 0.8; font-weight: 600; }

.docs-scroll {
  flex: 1 1 auto; min-height: 0; overflow-y: auto; overflow-x: hidden;
  padding: 16px 20px 36px;
}
.docs-container { max-width: 1280px; margin: 0 auto; }

.pdf-head {
  display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
  padding: 12px 16px; border-bottom: 1px solid var(--st-line);
}
.pdf-engine-pill {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 4px 10px; border-radius: 999px; font-family: var(--st-mono); font-size: 11px; font-weight: 600;
  background: rgba(245, 158, 11, 0.14); border: 1px solid rgba(245, 158, 11, 0.42); color: #fde68a;
}
.pdf-engine-pill.ready {
  background: rgba(34, 197, 94, 0.14); border-color: rgba(34, 197, 94, 0.44); color: #bbf7d0;
}
.pdf-engine-pill.error {
  background: rgba(239, 68, 68, 0.14); border-color: rgba(239, 68, 68, 0.45); color: #fecaca;
}
.pdf-subtabs {
  display: flex; gap: 6px; flex-wrap: wrap; padding: 12px 16px 0;
}
.pdf-subtab {
  padding: 6px 12px; border-radius: var(--st-radius-sm); cursor: pointer;
  border: 1px solid var(--st-line); background: var(--st-panel-2);
  color: var(--st-muted); font-size: 12px; font-weight: 700; transition: all 0.14s;
}
.pdf-subtab:hover { color: var(--st-ink); border-color: var(--st-line-hi); }
.pdf-subtab.active {
  background: var(--st-accent-soft); border-color: var(--st-accent); color: var(--st-ink);
}
.pdf-op-body { padding: 16px; }

.merge-list { display: flex; flex-direction: column; gap: 8px; margin-top: 12px; }
.merge-item {
  display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
  padding: 9px 12px; border-radius: var(--st-radius);
  background: var(--st-panel-2); border: 1px solid var(--st-line);
}
.merge-item-info { display: flex; align-items: center; gap: 10px; min-width: 0; flex: 1; }
.merge-idx {
  width: 26px; height: 26px; border-radius: 6px; flex-shrink: 0;
  display: inline-flex; align-items: center; justify-content: center;
  background: var(--st-accent-soft); color: var(--st-accent);
  font-family: var(--st-mono); font-size: 11.5px; font-weight: 700;
}
.merge-name { font-weight: 600; font-size: 13px; word-break: break-word; }
.merge-meta { font-family: var(--st-mono); font-size: 11px; color: var(--st-muted); }
.merge-actions { display: flex; align-items: center; gap: 5px; }
.pdf-action-bar {
  display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
  margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--st-line);
}

.pages-toolbar {
  display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
  margin: 12px 0; padding: 9px 12px; border-radius: var(--st-radius);
  background: var(--st-panel-2); border: 1px solid var(--st-line);
}
.pages-group { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.pages-grid {
  display: grid; grid-template-columns: repeat(auto-fill, minmax(168px, 1fr));
  gap: 11px; margin-top: 10px;
}
.page-card {
  display: flex; flex-direction: column; gap: 7px; padding: 9px; border-radius: var(--st-radius);
  background: var(--st-panel-2); border: 1.5px solid var(--st-line);
  transition: border-color 0.14s, opacity 0.14s;
}
.page-card.selected { border-color: var(--st-accent); box-shadow: 0 0 0 2px var(--st-accent-soft); }
.page-card.deleted { opacity: 0.44; border-color: rgba(239, 68, 68, 0.55); }
.page-thumb-box {
  aspect-ratio: 3 / 4; border-radius: 6px; overflow: hidden;
  background: #0b0d13; display: flex; align-items: center; justify-content: center;
  cursor: pointer;
}
.page-thumb-box canvas {
  max-width: 92%; max-height: 92%; object-fit: contain; border-radius: 3px;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.5); transition: transform 0.18s ease;
}
.page-badge-row {
  display: flex; align-items: center; justify-content: space-between; gap: 6px;
  font-family: var(--st-mono); font-size: 11px;
}
.page-rot-pill {
  padding: 1px 6px; border-radius: 4px; background: var(--st-panel-3); color: var(--st-ink);
}
.page-card-btns { display: grid; grid-template-columns: repeat(3, 1fr); gap: 5px; }

.conv-mode-bar { display: flex; gap: 7px; flex-wrap: wrap; margin-bottom: 12px; }
.img-grid {
  display: grid; grid-template-columns: repeat(auto-fill, minmax(152px, 1fr));
  gap: 10px; margin-top: 12px;
}
.img-card {
  display: flex; flex-direction: column; gap: 6px; padding: 8px; border-radius: var(--st-radius);
  background: var(--st-panel-2); border: 1px solid var(--st-line);
}
.img-card img {
  width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: 5px; background: var(--st-bg);
}
.img-card-meta { font-family: var(--st-mono); font-size: 10.5px; color: var(--st-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.stamp-layout {
  display: grid; grid-template-columns: minmax(290px, 1fr) minmax(320px, 1.15fr); gap: 14px; margin-top: 14px;
}
@media (max-width: 920px) { .stamp-layout { grid-template-columns: 1fr; } }
.stamp-panel {
  display: flex; flex-direction: column; gap: 11px; padding: 14px; border-radius: var(--st-radius);
  background: var(--st-panel-2); border: 1px solid var(--st-line);
}
.stamp-sec-title {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  font-size: 13px; font-weight: 700;
}
.field-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; }
.field { display: flex; flex-direction: column; gap: 4px; font-size: 11.5px; color: var(--st-muted); }
.field input[type="range"] { width: 100%; accent-color: var(--st-accent); }
.sig-pad-wrap {
  border-radius: var(--st-radius); overflow: hidden; border: 1.5px solid var(--st-line-hi);
  background: #ffffff;
}
#sigPadCanvas { display: block; width: 100%; height: 142px; cursor: crosshair; touch-action: none; }
.sig-colors { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
.sig-color-btn {
  width: 22px; height: 22px; border-radius: 50%; cursor: pointer;
  border: 2px solid transparent; padding: 0;
}
.sig-color-btn.active { border-color: var(--st-accent); box-shadow: 0 0 0 2px var(--st-accent-soft); }
.stamp-preview-box {
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  min-height: 430px; padding: 12px; border-radius: var(--st-radius);
  background: #090b10; border: 1px solid var(--st-line);
}
.stamp-canvas-stage {
  position: relative; display: inline-block; max-width: 100%; line-height: 0; cursor: crosshair;
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.6); border-radius: 4px; overflow: hidden;
}
#stampPreviewCanvas, #stampOverlayCanvas { display: block; max-width: 100%; height: auto; }
#stampOverlayCanvas { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }

/* ── Tab 2: Smart Document Editor ── */
.editor-top {
  display: flex; align-items: center; justify-content: space-between; gap: 9px; flex-wrap: wrap;
  padding: 11px 14px; border-bottom: 1px solid var(--st-line);
}
.editor-title-input {
  flex: 1; min-width: 200px; font-weight: 700; font-size: 14px;
  background: var(--st-bg); border: 1px solid var(--st-line-hi);
  border-radius: var(--st-radius-sm); padding: 7px 11px; color: var(--st-ink);
}
.editor-templates {
  display: flex; align-items: center; gap: 6px; flex-wrap: wrap;
  padding: 8px 14px; border-bottom: 1px solid var(--st-line);
  background: rgba(255, 255, 255, 0.015);
}
.editor-toolbar {
  display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
  padding: 8px 14px; border-bottom: 1px solid var(--st-line);
}
.fmt-group { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; }
.fmt-btn {
  padding: 4px 8px; border-radius: var(--st-radius-xs); cursor: pointer;
  border: 1px solid var(--st-line); background: var(--st-panel-2);
  color: var(--st-ink); font-size: 11.5px; font-weight: 700; font-family: var(--st-mono);
  transition: all 0.12s;
}
.fmt-btn:hover { border-color: var(--st-accent); background: var(--st-accent-soft); }
.editor-ai-bar {
  display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
  padding: 7px 14px; border-bottom: 1px solid var(--st-line);
  background: linear-gradient(90deg, rgba(16, 185, 129, 0.1), rgba(59, 130, 246, 0.08), rgba(168, 85, 247, 0.08));
}
.ai-bar-left { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.ai-bar-label {
  display: inline-flex; align-items: center; gap: 5px;
  padding: 3px 8px; border-radius: 999px;
  background: rgba(16, 185, 129, 0.16); border: 1px solid rgba(16, 185, 129, 0.42);
  color: #a7f3d0; font-family: var(--st-mono); font-size: 10.5px; font-weight: 700; white-space: nowrap;
}
.ai-assist-btn {
  display: inline-flex; align-items: center; gap: 4px;
  padding: 4px 9px; border-radius: var(--st-radius-sm); cursor: pointer;
  border: 1px solid rgba(16, 185, 129, 0.34); background: rgba(16, 20, 28, 0.82);
  color: var(--st-ink); font-size: 11.5px; font-weight: 700; white-space: nowrap;
  transition: background 0.12s, border-color 0.12s, transform 0.08s;
}
.ai-assist-btn:hover:not(:disabled) {
  border-color: var(--st-accent); background: var(--st-accent-soft); transform: translateY(-1px);
}
.ai-assist-btn:disabled { opacity: 0.55; cursor: wait; }
.ai-bar-right { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.ai-bar-status { font-family: var(--st-mono); font-size: 11px; color: #6ee7b7; }
.editor-split {
  display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); min-height: 540px;
}
.editor-split.mode-edit { grid-template-columns: 1fr; }
.editor-split.mode-edit .editor-preview-pane { display: none; }
.editor-split.mode-preview { grid-template-columns: 1fr; }
.editor-split.mode-preview .editor-write-pane { display: none; }
@media (max-width: 900px) { .editor-split { grid-template-columns: 1fr; } }
.editor-write-pane { display: flex; flex-direction: column; border-right: 1px solid var(--st-line); }
#docMarkdownInput {
  width: 100%; flex: 1; min-height: 540px; resize: vertical;
  padding: 18px; border: 0; outline: none;
  background: var(--st-bg); color: var(--st-ink);
  font-family: var(--st-mono); font-size: 13px; line-height: 1.65;
}
.editor-preview-pane {
  padding: 18px; background: #0e1118; overflow-y: auto; max-height: 740px;
}
.paper-sheet {
  max-width: 720px; margin: 0 auto; padding: 34px 38px; border-radius: 6px;
  background: #ffffff; color: #111827;
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.45);
  font-family: var(--st-font); font-size: 14px; line-height: 1.66;
}
@media (max-width: 640px) { .paper-sheet { padding: 20px 16px; } }
.paper-sheet h1 { font-size: 24px; margin: 0 0 12px; padding-bottom: 7px; border-bottom: 2px solid #e2e8f0; color: #0f172a; }
.paper-sheet h2 { font-size: 18px; margin: 20px 0 9px; color: #0f172a; }
.paper-sheet h3 { font-size: 15px; margin: 15px 0 7px; color: #1e293b; }
.paper-sheet p { margin: 0 0 10px; }
.paper-sheet ul, .paper-sheet ol { margin: 0 0 11px; padding-left: 22px; }
.paper-sheet li { margin-bottom: 4px; }
.paper-sheet blockquote {
  margin: 11px 0; padding: 9px 14px; border-left: 4px solid #10b981;
  background: #ecfdf5; color: #064e3b; border-radius: 0 6px 6px 0;
}
.paper-sheet code {
  font-family: var(--st-mono); font-size: 12px; padding: 2px 5px; border-radius: 4px;
  background: #f1f5f9; color: #0f172a;
}
.paper-sheet pre {
  margin: 11px 0; padding: 12px 14px; border-radius: 7px; overflow-x: auto;
  background: #0f172a; color: #e2e8f0;
}
.paper-sheet pre code { background: transparent; color: inherit; padding: 0; }
.paper-sheet table { width: 100%; border-collapse: collapse; margin: 12px 0; font-size: 13px; }
.paper-sheet th, .paper-sheet td { border: 1px solid #cbd5e1; padding: 7px 9px; text-align: left; }
.paper-sheet th { background: #f1f5f9; font-weight: 700; color: #0f172a; }
.paper-sheet hr { border: 0; border-top: 1px solid #cbd5e1; margin: 16px 0; }
.paper-sheet a { color: #0284c7; text-decoration: underline; }
.editor-statusbar {
  display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
  padding: 8px 14px; border-top: 1px solid var(--st-line);
  font-family: var(--st-mono); font-size: 11px; color: var(--st-muted);
}

/* ── Tab 3: Full-Height Excalidraw Board ── */
.docs-board-panel {
  flex: 1 1 auto; min-height: 0;
  display: flex; flex-direction: column; overflow: hidden;
}
.board-bar {
  flex: 0 0 auto;
  display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
  padding: 8px 16px; background: var(--st-panel-2); border-bottom: 1px solid var(--st-line);
}
.board-frame-wrap {
  flex: 1 1 auto; min-height: 0; position: relative; background: #0b0c0f;
}
.board-frame-wrap iframe { width: 100%; height: 100%; border: 0; display: block; background: #fff; }
.board-placeholder {
  position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
  color: var(--st-muted); font-size: 13.5px;
}
`;

const STUDIO_DROP_CSS = `${SHARED_TOOL_CSS}
.drop-root {
  flex: 1 1 auto; min-height: 0; overflow-y: auto; overflow-x: hidden;
  padding: 16px 20px 36px; background: var(--st-bg);
}
.drop-container { max-width: 1240px; margin: 0 auto; }

.drop-room-bar {
  display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
  padding: 12px 16px; margin-bottom: 16px;
}
.drop-room-left, .drop-room-right { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.room-code-badge {
  display: inline-flex; align-items: center; gap: 8px;
  padding: 6px 13px; border-radius: var(--st-radius);
  background: var(--st-accent-soft); border: 1.5px solid var(--st-accent-border);
  font-family: var(--st-mono); font-size: 14px; font-weight: 700; color: var(--st-ink); letter-spacing: 0.08em;
}
.sse-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--st-warn); box-shadow: 0 0 10px var(--st-warn); }
.sse-dot.live { background: var(--st-ok); box-shadow: 0 0 12px var(--st-ok); }
.sse-dot.err { background: var(--st-danger); box-shadow: 0 0 12px var(--st-danger); }

.drop-grid { display: grid; grid-template-columns: minmax(320px, 1.05fr) minmax(340px, 1fr); gap: 16px; }
@media (max-width: 940px) { .drop-grid { grid-template-columns: 1fr; } }

.radar-card, .transfer-card { padding: 16px; display: flex; flex-direction: column; gap: 13px; }
.radar-stage {
  position: relative; height: 330px; border-radius: var(--st-radius-lg); overflow: hidden;
  background: radial-gradient(circle at 50% 50%, color-mix(in srgb, var(--st-accent) 16%, transparent), #080a0f 72%);
  border: 1px solid var(--st-line);
}
.radar-ring {
  position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%);
  border-radius: 50%; border: 1px solid color-mix(in srgb, var(--st-accent) 26%, transparent); pointer-events: none;
}
.radar-ring.r1 { width: 112px; height: 112px; }
.radar-ring.r2 { width: 206px; height: 206px; }
.radar-ring.r3 { width: 300px; height: 300px; }
.radar-pulse {
  position: absolute; left: 50%; top: 50%; width: 84px; height: 84px;
  border-radius: 50%; border: 2px solid color-mix(in srgb, var(--st-accent) 48%, transparent);
  transform: translate(-50%, -50%) scale(0.45); opacity: 0; pointer-events: none;
  animation: radarWave 3.2s cubic-bezier(0.16, 1, 0.3, 1) infinite;
}
.radar-pulse.p2 { animation-delay: 1.6s; }
@keyframes radarWave {
  0% { transform: translate(-50%, -50%) scale(0.45); opacity: 0.72; }
  100% { transform: translate(-50%, -50%) scale(3.5); opacity: 0; }
}
.radar-sweep {
  position: absolute; left: 50%; top: 50%; width: 310px; height: 310px;
  margin-left: -155px; margin-top: -155px; border-radius: 50%; pointer-events: none;
  background: conic-gradient(from 0deg, color-mix(in srgb, var(--st-accent) 24%, transparent) 0deg, transparent 66deg, transparent 360deg);
  animation: radarSpin 5.5s linear infinite;
}
@keyframes radarSpin { to { transform: rotate(360deg); } }

.radar-self {
  position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%);
  z-index: 4; display: flex; flex-direction: column; align-items: center; gap: 4px; pointer-events: none;
}
.radar-self-orb {
  width: 54px; height: 54px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center; font-size: 22px;
  background: linear-gradient(135deg, var(--st-accent), #22c55e); color: #0b0c0f;
  box-shadow: 0 0 0 5px var(--st-accent-soft), 0 0 28px color-mix(in srgb, var(--st-accent) 52%, transparent);
}
.radar-self-label {
  padding: 2px 8px; border-radius: 999px; font-size: 11px; font-weight: 700;
  background: rgba(11, 12, 15, 0.9); border: 1px solid var(--st-accent-border); color: var(--st-ink);
  white-space: nowrap; max-width: 150px; overflow: hidden; text-overflow: ellipsis;
}

.peer-orbit-layer { position: absolute; inset: 0; z-index: 5; }
.peer-node {
  position: absolute; transform: translate(-50%, -50%);
  display: flex; flex-direction: column; align-items: center; gap: 3px; cursor: pointer;
  background: transparent; border: 0; padding: 0; transition: transform 0.15s ease;
}
.peer-node:hover { transform: translate(-50%, -50%) scale(1.07); }
.peer-node-orb {
  width: 48px; height: 48px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center; font-size: 20px;
  background: var(--st-panel-2); border: 2px solid var(--st-line-hi);
  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.6); transition: border-color 0.2s, box-shadow 0.2s;
}
.peer-node.ready .peer-node-orb {
  border-color: var(--st-ok);
  box-shadow: 0 0 0 5px rgba(34, 197, 94, 0.18), 0 0 22px rgba(34, 197, 94, 0.45);
}
.peer-node.selected .peer-node-orb {
  border-color: var(--st-accent);
  box-shadow: 0 0 0 5px var(--st-accent-soft), 0 0 26px color-mix(in srgb, var(--st-accent) 60%, transparent);
}
.peer-node-tag {
  padding: 2px 7px; border-radius: 999px; font-size: 10.5px; font-weight: 700;
  background: rgba(11, 12, 15, 0.92); border: 1px solid var(--st-line-hi); color: var(--st-ink);
  white-space: nowrap; max-width: 120px; overflow: hidden; text-overflow: ellipsis;
}
.peer-node-state { font-family: var(--st-mono); font-size: 9.5px; color: var(--st-muted); }
.peer-node.ready .peer-node-state { color: #86efac; }

.peer-list { display: flex; flex-direction: column; gap: 7px; }
.peer-row {
  display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
  padding: 9px 11px; border-radius: var(--st-radius);
  background: var(--st-panel-2); border: 1.5px solid var(--st-line);
  cursor: pointer; transition: border-color 0.14s, background 0.14s;
}
.peer-row.selected { border-color: var(--st-accent); background: var(--st-accent-soft); }
.peer-status-pill {
  padding: 2px 8px; border-radius: 999px; font-family: var(--st-mono); font-size: 10.5px; font-weight: 700;
  background: rgba(245, 158, 11, 0.15); color: #fde68a; border: 1px solid rgba(245, 158, 11, 0.4);
}
.peer-status-pill.ready {
  background: rgba(34, 197, 94, 0.15); color: #bbf7d0; border-color: rgba(34, 197, 94, 0.42);
}
.peer-status-pill.failed {
  background: rgba(239, 68, 68, 0.15); color: #fecaca; border-color: rgba(239, 68, 68, 0.42);
}

.zero-server-banner {
  display: flex; align-items: center; gap: 9px; padding: 9px 12px; border-radius: var(--st-radius);
  background: rgba(34, 197, 94, 0.1); border: 1px solid rgba(34, 197, 94, 0.3);
  font-size: 12px; color: #bbf7d0;
}
.transfer-opts {
  display: flex; align-items: center; justify-content: space-between; gap: 9px; flex-wrap: wrap;
  padding: 9px 12px; border-radius: var(--st-radius);
  background: var(--st-panel-2); border: 1px solid var(--st-line);
}
.transfers-list { display: flex; flex-direction: column; gap: 9px; max-height: 450px; overflow-y: auto; }
.tx-item {
  display: flex; flex-direction: column; gap: 7px; padding: 11px 12px; border-radius: var(--st-radius);
  background: var(--st-panel-2); border: 1px solid var(--st-line);
}
.tx-item.done { border-color: rgba(34, 197, 94, 0.45); }
.tx-item.error { border-color: rgba(239, 68, 68, 0.45); }
.tx-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.tx-title { font-weight: 700; font-size: 13px; word-break: break-word; }
.tx-dir {
  font-family: var(--st-mono); font-size: 10.5px; padding: 2px 6px; border-radius: 5px;
  background: var(--st-accent-soft); color: var(--st-accent);
}
.tx-dir.in { background: rgba(34, 197, 94, 0.16); color: #86efac; }
.tx-bar-track { width: 100%; height: 7px; border-radius: 999px; overflow: hidden; background: var(--st-panel-3); }
.tx-bar-fill {
  height: 100%; width: 0%; border-radius: 999px;
  background: linear-gradient(90deg, var(--st-accent), var(--st-ok));
  transition: width 0.12s linear;
}
.tx-meta {
  display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
  font-family: var(--st-mono); font-size: 11px; color: var(--st-muted);
}
.drop-pending-tray {
  display: flex; flex-direction: column; gap: 9px; padding: 11px 13px; border-radius: var(--st-radius);
  background: linear-gradient(135deg, rgba(245, 158, 11, 0.16), rgba(34, 197, 94, 0.09));
  border: 1.5px solid rgba(245, 158, 11, 0.55);
}
.drop-pending-head {
  display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
  font-size: 12.5px; font-weight: 700; color: #fde68a;
}
.drop-pending-item {
  display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
  padding: 7px 10px; border-radius: var(--st-radius-sm);
  background: rgba(11, 12, 15, 0.78); border: 1px solid var(--st-line-hi);
}
.drop-pending-name { font-weight: 700; font-size: 12.5px; word-break: break-word; color: var(--st-ink); }
.drop-pending-meta { font-family: var(--st-mono); font-size: 10.5px; color: var(--st-muted); }
.drop-pending-actions { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
`;

export const STUDIO_DOCS_CLIENT_SCRIPT: string = String.raw`(function () {
  'use strict';

  var PDF_LIB_URL = 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js';
  var PDF_JS_URL = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js';
  var PDF_JS_WORKER = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
  var DOCS_STORAGE_KEY = 'gigastudio_smart_docs_v1';
  var BT = String.fromCharCode(96);
  var FENCE = BT + BT + BT;
  var RE_INLINE_CODE = new RegExp(BT + '([^' + BT + ']+)' + BT, 'g');
  var RE_FENCE_START = new RegExp('^\\s*' + FENCE);

  function toast(msg, kind) {
    if (window.STUDIO_API && typeof window.STUDIO_API.toast === 'function') {
      window.STUDIO_API.toast(msg, kind);
    }
  }

  function formatBytes(bytes) {
    if (!bytes || bytes < 1024) return (bytes || 0) + ' Б';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' КБ';
    if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(2) + ' МБ';
    return (bytes / (1024 * 1024 * 1024)).toFixed(2) + ' ГБ';
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function slugify(str) {
    var base = String(str || 'document')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9а-яё_-]+/gi, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60);
    return base || 'document';
  }

  function dateStamp() {
    var d = new Date();
    function p(n) { return n < 10 ? '0' + n : String(n); }
    return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes());
  }

  function downloadBlob(blob, filename) {
    if (window.STUDIO_API && typeof window.STUDIO_API.downloadBlob === 'function') {
      window.STUDIO_API.downloadBlob(blob, filename);
      return;
    }
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      if (a.parentNode) a.parentNode.removeChild(a);
      URL.revokeObjectURL(url);
    }, 1500);
  }

  function readFileBytes(file) {
    return file.arrayBuffer().then(function (ab) { return new Uint8Array(ab); });
  }

  function bindDropZone(zoneEl, inputEl, onFiles) {
    if (!zoneEl || !inputEl) return;
    zoneEl.addEventListener('click', function () { inputEl.click(); });
    inputEl.addEventListener('change', function () {
      if (inputEl.files && inputEl.files.length) {
        onFiles(Array.prototype.slice.call(inputEl.files));
        inputEl.value = '';
      }
    });
    zoneEl.addEventListener('dragover', function (e) {
      e.preventDefault();
      zoneEl.classList.add('dragover');
    });
    zoneEl.addEventListener('dragleave', function () {
      zoneEl.classList.remove('dragover');
    });
    zoneEl.addEventListener('drop', function (e) {
      e.preventDefault();
      zoneEl.classList.remove('dragover');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
        onFiles(Array.prototype.slice.call(e.dataTransfer.files));
      }
    });
  }

  // ── Top-Level Workspace Switcher (PDF / Editor / Excalidraw) ───────────────
  var boardMounted = false;
  var tabButtons = document.querySelectorAll('.docs-tab');
  var scrollWrap = document.getElementById('docsScrollWrap');
  var panelPdf = document.getElementById('panel-pdf');
  var panelEditor = document.getElementById('panel-editor');
  var panelBoard = document.getElementById('panel-board');

  function mountExcalidraw(forceReload) {
    var host = document.getElementById('excalidrawHost');
    if (!host) return;
    if (boardMounted && !forceReload) return;
    boardMounted = true;
    host.innerHTML = '';
    var iframe = document.createElement('iframe');
    iframe.src = 'https://excalidraw.com';
    iframe.title = 'Excalidraw — Схемы и Диаграммы';
    iframe.setAttribute('allow', 'clipboard-read; clipboard-write');
    iframe.setAttribute('allowfullscreen', 'true');
    host.appendChild(iframe);
  }

  function switchMainTab(tabId) {
    if (tabId !== 'pdf' && tabId !== 'editor' && tabId !== 'board') tabId = 'pdf';
    for (var i = 0; i < tabButtons.length; i++) {
      var b = tabButtons[i];
      var active = b.getAttribute('data-tab') === tabId;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', active ? 'true' : 'false');
    }
    if (scrollWrap) scrollWrap.classList.toggle('td-hidden', tabId === 'board');
    if (panelPdf) panelPdf.classList.toggle('td-hidden', tabId !== 'pdf');
    if (panelEditor) panelEditor.classList.toggle('td-hidden', tabId !== 'editor');
    if (panelBoard) panelBoard.classList.toggle('td-hidden', tabId !== 'board');
    if (tabId === 'board') {
      mountExcalidraw(false);
    }
    try { history.replaceState(null, '', '#' + tabId); } catch (_e) { /* ignore */ }
  }

  for (var ti = 0; ti < tabButtons.length; ti++) {
    tabButtons[ti].addEventListener('click', function () {
      switchMainTab(this.getAttribute('data-tab') || 'pdf');
    });
  }

  var reloadBoardBtn = document.getElementById('btnReloadBoard');
  if (reloadBoardBtn) {
    reloadBoardBtn.addEventListener('click', function () { mountExcalidraw(true); });
  }
  var fsBoardBtn = document.getElementById('btnFullscreenBoard');
  if (fsBoardBtn) {
    fsBoardBtn.addEventListener('click', function () {
      var host = document.getElementById('excalidrawHost');
      if (!host) return;
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(function () {});
      } else if (host.requestFullscreen) {
        host.requestFullscreen().catch(function () {});
      }
    });
  }

  // ── Dynamic CDN Loader for pdf-lib & pdf.js ────────────────────────────────
  var engineBadge = document.getElementById('pdfEngineBadge');
  var retryEngineBtn = document.getElementById('btnRetryPdfEngines');
  var enginesPromise = null;

  function loadExternalScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.crossOrigin = 'anonymous';
      s.onload = function () { resolve(); };
      s.onerror = function () { reject(new Error('Не удалось загрузить ' + src)); };
      document.head.appendChild(s);
    });
  }

  function setEngineStatus(state, text) {
    if (!engineBadge) return;
    engineBadge.className = 'pdf-engine-pill' + (state ? ' ' + state : '');
    engineBadge.textContent = text;
    if (retryEngineBtn) retryEngineBtn.classList.toggle('td-hidden', state !== 'error');
  }

  function ensurePdfEngines() {
    if (window.PDFLib && window.pdfjsLib) {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDF_JS_WORKER;
      setEngineStatus('ready', '✅ pdf-lib + pdf.js готовы · 100% локально');
      return Promise.resolve({ PDFLib: window.PDFLib, pdfjsLib: window.pdfjsLib });
    }
    if (enginesPromise) return enginesPromise;
    setEngineStatus('', '⏳ Загрузка pdf-lib + pdf.js...');
    enginesPromise = Promise.all([
      window.PDFLib ? Promise.resolve() : loadExternalScript(PDF_LIB_URL),
      window.pdfjsLib ? Promise.resolve() : loadExternalScript(PDF_JS_URL)
    ]).then(function () {
      if (!window.PDFLib || !window.pdfjsLib) {
        throw new Error('Движки PDF не инициализировались.');
      }
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDF_JS_WORKER;
      setEngineStatus('ready', '✅ pdf-lib + pdf.js готовы · 100% локально');
      return { PDFLib: window.PDFLib, pdfjsLib: window.pdfjsLib };
    }).catch(function (err) {
      enginesPromise = null;
      setEngineStatus('error', '⚠️ Ошибка загрузки CDN (проверьте сеть)');
      throw err;
    });
    return enginesPromise;
  }

  if (retryEngineBtn) {
    retryEngineBtn.addEventListener('click', function () {
      enginesPromise = null;
      ensurePdfEngines().catch(function (e) { toast(e.message, 'err'); });
    });
  }
  ensurePdfEngines().catch(function () {});

  // ── PDF Sub-Tabs ───────────────────────────────────────────────────────────
  var pdfSubTabs = document.querySelectorAll('.pdf-subtab[data-op]');
  var pdfOps = {
    merge: document.getElementById('pdfOp-merge'),
    pages: document.getElementById('pdfOp-pages'),
    convert: document.getElementById('pdfOp-convert'),
    stamp: document.getElementById('pdfOp-stamp')
  };
  for (var si = 0; si < pdfSubTabs.length; si++) {
    pdfSubTabs[si].addEventListener('click', function () {
      var op = this.getAttribute('data-op') || 'merge';
      for (var j = 0; j < pdfSubTabs.length; j++) {
        pdfSubTabs[j].classList.toggle('active', pdfSubTabs[j].getAttribute('data-op') === op);
      }
      Object.keys(pdfOps).forEach(function (k) {
        if (pdfOps[k]) pdfOps[k].classList.toggle('td-hidden', k !== op);
      });
      if (op === 'stamp') { setTimeout(initSigPad, 20); }
    });
  }

  // ── PDF Op 1: Merge PDFs ───────────────────────────────────────────────────
  var mergeItems = [];
  var mergeListEl = document.getElementById('mergeFileList');
  var mergeSummaryEl = document.getElementById('mergeSummary');
  var btnMergeRun = document.getElementById('btnMergeRun');
  var btnMergeClear = document.getElementById('btnMergeClear');

  function renderMergeList() {
    if (!mergeListEl || !mergeSummaryEl) return;
    mergeListEl.innerHTML = '';
    var totalPages = 0;
    var totalBytes = 0;
    mergeItems.forEach(function (item, idx) {
      totalPages += item.pageCount;
      totalBytes += item.size;
      var row = document.createElement('div');
      row.className = 'merge-item';

      var info = document.createElement('div');
      info.className = 'merge-item-info';
      info.innerHTML =
        '<span class="merge-idx">#' + (idx + 1) + '</span>' +
        '<div><div class="merge-name">' + escapeHtml(item.name) + '</div>' +
        '<div class="merge-meta">' + item.pageCount + ' стр. · ' + formatBytes(item.size) + '</div></div>';

      var acts = document.createElement('div');
      acts.className = 'merge-actions';

      var up = document.createElement('button');
      up.type = 'button';
      up.className = 'td-btn td-btn-sm';
      up.textContent = '▲';
      up.title = 'Выше';
      up.disabled = idx === 0;
      up.addEventListener('click', function () {
        var tmp = mergeItems[idx - 1];
        mergeItems[idx - 1] = mergeItems[idx];
        mergeItems[idx] = tmp;
        renderMergeList();
      });

      var down = document.createElement('button');
      down.type = 'button';
      down.className = 'td-btn td-btn-sm';
      down.textContent = '▼';
      down.title = 'Ниже';
      down.disabled = idx === mergeItems.length - 1;
      down.addEventListener('click', function () {
        var tmp = mergeItems[idx + 1];
        mergeItems[idx + 1] = mergeItems[idx];
        mergeItems[idx] = tmp;
        renderMergeList();
      });

      var del = document.createElement('button');
      del.type = 'button';
      del.className = 'td-btn td-btn-sm td-btn-danger';
      del.textContent = '✕';
      del.title = 'Удалить';
      del.addEventListener('click', function () {
        mergeItems.splice(idx, 1);
        renderMergeList();
      });

      acts.appendChild(up);
      acts.appendChild(down);
      acts.appendChild(del);
      row.appendChild(info);
      row.appendChild(acts);
      mergeListEl.appendChild(row);
    });

    mergeSummaryEl.textContent = mergeItems.length
      ? ('Файлов: ' + mergeItems.length + ' · Всего страниц: ' + totalPages + ' · ' + formatBytes(totalBytes))
      : 'Добавьте 2 или более PDF-файлов для объединения.';
    if (btnMergeRun) btnMergeRun.disabled = mergeItems.length < 2;
    if (btnMergeClear) btnMergeClear.disabled = mergeItems.length === 0;
  }

  bindDropZone(document.getElementById('mergeDropZone'), document.getElementById('mergeFileInput'), function (files) {
    ensurePdfEngines().then(function (eng) {
      var pdfFiles = files.filter(function (f) { return f.type === 'application/pdf' || /\.pdf$/i.test(f.name); });
      if (!pdfFiles.length) { toast('Выберите файлы формата PDF.', 'err'); return; }
      return pdfFiles.reduce(function (chain, file) {
        return chain.then(function () {
          return readFileBytes(file).then(function (bytes) {
            return eng.PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true }).then(function (doc) {
              mergeItems.push({ name: file.name, size: file.size, bytes: bytes, pageCount: doc.getPageCount() });
            });
          });
        });
      }, Promise.resolve()).then(function () {
        renderMergeList();
        toast('Добавлено PDF: ' + pdfFiles.length, 'ok');
      });
    }).catch(function (err) {
      toast('Ошибка чтения PDF: ' + (err && err.message ? err.message : err), 'err');
    });
  });

  if (btnMergeClear) {
    btnMergeClear.addEventListener('click', function () {
      mergeItems = [];
      renderMergeList();
    });
  }

  if (btnMergeRun) {
    btnMergeRun.addEventListener('click', function () {
      if (mergeItems.length < 2) return;
      btnMergeRun.disabled = true;
      btnMergeRun.textContent = '⏳ Объединяем...';
      ensurePdfEngines().then(function (eng) {
        return eng.PDFLib.PDFDocument.create().then(function (merged) {
          return mergeItems.reduce(function (chain, item) {
            return chain.then(function () {
              return eng.PDFLib.PDFDocument.load(item.bytes, { ignoreEncryption: true }).then(function (src) {
                return merged.copyPages(src, src.getPageIndices()).then(function (copied) {
                  copied.forEach(function (p) { merged.addPage(p); });
                });
              });
            });
          }, Promise.resolve()).then(function () { return merged.save(); });
        });
      }).then(function (outBytes) {
        downloadBlob(new Blob([outBytes], { type: 'application/pdf' }), 'merged-' + dateStamp() + '.pdf');
        toast('Готово! Объединённый PDF скачан.', 'ok');
      }).catch(function (err) {
        toast('Ошибка объединения: ' + (err && err.message ? err.message : err), 'err');
      }).finally(function () {
        btnMergeRun.textContent = '🔗 Объединить и скачать PDF';
        btnMergeRun.disabled = mergeItems.length < 2;
      });
    });
  }

  // ── PDF Op 2: Pages (Split / Delete / Rotate with real pdf.js thumbnails) ──
  var pagesState = { name: '', bytes: null, items: [], renderToken: 0 };
  var pagesWorkspaceEl = document.getElementById('pagesWorkspace');
  var pagesGridEl = document.getElementById('pagesGrid');
  var pagesStatusEl = document.getElementById('pagesStatus');
  var pageRangeInput = document.getElementById('pageRangeInput');

  function updatePagesStats() {
    if (!pagesStatusEl) return;
    var activeCount = 0;
    var selectedCount = 0;
    pagesState.items.forEach(function (it) {
      if (!it.deleted) activeCount++;
      if (it.selected) selectedCount++;
    });
    pagesStatusEl.textContent =
      pagesState.name + ' · Всего: ' + pagesState.items.length +
      ' · Остаётся: ' + activeCount + ' · Выбрано: ' + selectedCount;
    var saveBtn = document.getElementById('btnPagesSaveAll');
    var extBtn = document.getElementById('btnPagesExtract');
    if (saveBtn) saveBtn.disabled = activeCount === 0;
    if (extBtn) extBtn.disabled = selectedCount === 0;
  }

  function refreshPageCardVisual(idx) {
    var it = pagesState.items[idx];
    if (!it || !it.cardEl) return;
    it.cardEl.classList.toggle('selected', it.selected);
    it.cardEl.classList.toggle('deleted', it.deleted);
    if (it.canvasEl) it.canvasEl.style.transform = 'rotate(' + it.rotation + 'deg)';
    if (it.rotBadgeEl) it.rotBadgeEl.textContent = it.rotation ? ('+' + it.rotation + '°') : '0°';
    if (it.delBtnEl) it.delBtnEl.textContent = it.deleted ? '↩️' : '🗑️';
    if (it.selBtnEl) it.selBtnEl.textContent = it.selected ? '☑️' : '⬜';
  }

  function loadPagesPdf(file) {
    ensurePdfEngines().then(function (eng) {
      return readFileBytes(file).then(function (bytes) {
        var token = ++pagesState.renderToken;
        pagesState.name = file.name;
        pagesState.bytes = bytes;
        pagesState.items = [];
        if (pagesWorkspaceEl) pagesWorkspaceEl.classList.remove('td-hidden');
        if (pagesGridEl) pagesGridEl.innerHTML = '<div style="color:var(--st-muted);padding:10px;">⏳ Рендерим превью страниц...</div>';

        return eng.pdfjsLib.getDocument({ data: bytes.slice() }).promise.then(function (pdfDoc) {
          if (token !== pagesState.renderToken) return;
          if (pagesGridEl) pagesGridEl.innerHTML = '';
          var total = pdfDoc.numPages;

          for (var p = 1; p <= total; p++) {
            (function (pageIdx) {
              var card = document.createElement('div');
              card.className = 'page-card';

              var thumbBox = document.createElement('div');
              thumbBox.className = 'page-thumb-box';
              var cv = document.createElement('canvas');
              thumbBox.appendChild(cv);

              var badgeRow = document.createElement('div');
              badgeRow.className = 'page-badge-row';
              var numLabel = document.createElement('span');
              numLabel.textContent = 'Стр. ' + (pageIdx + 1);
              var rotBadge = document.createElement('span');
              rotBadge.className = 'page-rot-pill';
              rotBadge.textContent = '0°';
              badgeRow.appendChild(numLabel);
              badgeRow.appendChild(rotBadge);

              var btns = document.createElement('div');
              btns.className = 'page-card-btns';

              var selBtn = document.createElement('button');
              selBtn.type = 'button';
              selBtn.className = 'td-btn td-btn-sm';
              selBtn.textContent = '⬜';
              selBtn.title = 'Выбрать страницу';

              var rotBtn = document.createElement('button');
              rotBtn.type = 'button';
              rotBtn.className = 'td-btn td-btn-sm';
              rotBtn.textContent = '↻ 90°';
              rotBtn.title = 'Повернуть на 90°';

              var delBtn = document.createElement('button');
              delBtn.type = 'button';
              delBtn.className = 'td-btn td-btn-sm td-btn-danger';
              delBtn.textContent = '🗑️';
              delBtn.title = 'Удалить / вернуть';

              var item = {
                index: pageIdx,
                rotation: 0,
                deleted: false,
                selected: false,
                cardEl: card,
                canvasEl: cv,
                rotBadgeEl: rotBadge,
                selBtnEl: selBtn,
                delBtnEl: delBtn
              };
              pagesState.items.push(item);

              function toggleSelect() {
                item.selected = !item.selected;
                refreshPageCardVisual(pageIdx);
                updatePagesStats();
              }
              thumbBox.addEventListener('click', toggleSelect);
              selBtn.addEventListener('click', toggleSelect);
              rotBtn.addEventListener('click', function () {
                item.rotation = (item.rotation + 90) % 360;
                refreshPageCardVisual(pageIdx);
              });
              delBtn.addEventListener('click', function () {
                item.deleted = !item.deleted;
                refreshPageCardVisual(pageIdx);
                updatePagesStats();
              });

              btns.appendChild(selBtn);
              btns.appendChild(rotBtn);
              btns.appendChild(delBtn);
              card.appendChild(thumbBox);
              card.appendChild(badgeRow);
              card.appendChild(btns);
              if (pagesGridEl) pagesGridEl.appendChild(card);
            })(p - 1);
          }

          updatePagesStats();

          var seq = Promise.resolve();
          for (var rp = 1; rp <= total; rp++) {
            (function (pageNum) {
              seq = seq.then(function () {
                if (token !== pagesState.renderToken) return;
                return pdfDoc.getPage(pageNum).then(function (page) {
                  if (token !== pagesState.renderToken) return;
                  var vp1 = page.getViewport({ scale: 1 });
                  var scale = Math.min(210 / vp1.width, 270 / vp1.height, 0.72);
                  var vp = page.getViewport({ scale: scale });
                  var cv = pagesState.items[pageNum - 1].canvasEl;
                  cv.width = Math.max(1, Math.round(vp.width));
                  cv.height = Math.max(1, Math.round(vp.height));
                  return page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
                });
              });
            })(rp);
          }
          return seq;
        });
      });
    }).catch(function (err) {
      toast('Не удалось открыть PDF: ' + (err && err.message ? err.message : err), 'err');
    });
  }

  bindDropZone(document.getElementById('pagesDropZone'), document.getElementById('pagesFileInput'), function (files) {
    var f = files.find(function (x) { return x.type === 'application/pdf' || /\.pdf$/i.test(x.name); });
    if (!f) { toast('Выберите PDF-файл.', 'err'); return; }
    loadPagesPdf(f);
  });

  function exportPagesSubset(onlySelected) {
    if (!pagesState.bytes || !pagesState.items.length) return;
    var chosen = pagesState.items.filter(function (it) { return onlySelected ? it.selected : !it.deleted; });
    if (!chosen.length) { toast('Нет выбранных страниц для сохранения.', 'err'); return; }
    ensurePdfEngines().then(function (eng) {
      return Promise.all([
        eng.PDFLib.PDFDocument.load(pagesState.bytes, { ignoreEncryption: true }),
        eng.PDFLib.PDFDocument.create()
      ]).then(function (pair) {
        var src = pair[0];
        var out = pair[1];
        var indices = chosen.map(function (it) { return it.index; });
        return out.copyPages(src, indices).then(function (copied) {
          copied.forEach(function (pg, i) {
            var delta = chosen[i].rotation;
            if (delta) {
              var prev = pg.getRotation().angle || 0;
              pg.setRotation(eng.PDFLib.degrees((prev + delta) % 360));
            }
            out.addPage(pg);
          });
          return out.save();
        });
      });
    }).then(function (outBytes) {
      var base = slugify(pagesState.name.replace(/\.pdf$/i, ''));
      var suffix = onlySelected ? '-extracted' : '-edited';
      downloadBlob(new Blob([outBytes], { type: 'application/pdf' }), base + suffix + '.pdf');
      toast('Сохранено страниц: ' + chosen.length, 'ok');
    }).catch(function (err) {
      toast('Ошибка сохранения PDF: ' + (err && err.message ? err.message : err), 'err');
    });
  }

  var btnPagesSelectAll = document.getElementById('btnPagesSelectAll');
  var btnPagesSelectNone = document.getElementById('btnPagesSelectNone');
  var btnPagesSelectOdd = document.getElementById('btnPagesSelectOdd');
  var btnPagesSelectEven = document.getElementById('btnPagesSelectEven');
  var btnPagesRotateAll = document.getElementById('btnPagesRotateAll');
  var btnPagesReset = document.getElementById('btnPagesReset');
  var btnPagesApplyRange = document.getElementById('btnPagesApplyRange');
  var btnPagesSaveAll = document.getElementById('btnPagesSaveAll');
  var btnPagesExtract = document.getElementById('btnPagesExtract');

  if (btnPagesSelectAll) btnPagesSelectAll.addEventListener('click', function () {
    pagesState.items.forEach(function (it, i) { it.selected = true; refreshPageCardVisual(i); });
    updatePagesStats();
  });
  if (btnPagesSelectNone) btnPagesSelectNone.addEventListener('click', function () {
    pagesState.items.forEach(function (it, i) { it.selected = false; refreshPageCardVisual(i); });
    updatePagesStats();
  });
  if (btnPagesSelectOdd) btnPagesSelectOdd.addEventListener('click', function () {
    pagesState.items.forEach(function (it, i) { it.selected = (i + 1) % 2 === 1; refreshPageCardVisual(i); });
    updatePagesStats();
  });
  if (btnPagesSelectEven) btnPagesSelectEven.addEventListener('click', function () {
    pagesState.items.forEach(function (it, i) { it.selected = (i + 1) % 2 === 0; refreshPageCardVisual(i); });
    updatePagesStats();
  });
  if (btnPagesRotateAll) btnPagesRotateAll.addEventListener('click', function () {
    pagesState.items.forEach(function (it, i) { it.rotation = (it.rotation + 90) % 360; refreshPageCardVisual(i); });
  });
  if (btnPagesReset) btnPagesReset.addEventListener('click', function () {
    pagesState.items.forEach(function (it, i) { it.rotation = 0; it.deleted = false; it.selected = false; refreshPageCardVisual(i); });
    updatePagesStats();
  });
  if (btnPagesApplyRange) btnPagesApplyRange.addEventListener('click', function () {
    var raw = pageRangeInput ? pageRangeInput.value.trim() : '';
    if (!raw) return;
    var picked = {};
    var parts = raw.split(',');
    for (var k = 0; k < parts.length; k++) {
      var seg = parts[k].trim();
      var m = /^(\d+)\s*-\s*(\d+)$/.exec(seg);
      if (m) {
        var a = parseInt(m[1], 10);
        var b = parseInt(m[2], 10);
        var lo = Math.min(a, b);
        var hi = Math.max(a, b);
        for (var n = lo; n <= hi; n++) picked[n] = true;
      } else if (/^\d+$/.test(seg)) {
        picked[parseInt(seg, 10)] = true;
      }
    }
    pagesState.items.forEach(function (it, i) {
      it.selected = !!picked[i + 1];
      refreshPageCardVisual(i);
    });
    updatePagesStats();
    toast('Диапазон страниц применён.', 'ok');
  });
  if (btnPagesSaveAll) btnPagesSaveAll.addEventListener('click', function () { exportPagesSubset(false); });
  if (btnPagesExtract) btnPagesExtract.addEventListener('click', function () { exportPagesSubset(true); });

  // ── PDF Op 3: Images <-> PDF ───────────────────────────────────────────────
  var convModeBtns = document.querySelectorAll('.conv-mode-btn');
  var convImgPane = document.getElementById('convImgToPdfPane');
  var convPdfPane = document.getElementById('convPdfToImgPane');
  for (var ci = 0; ci < convModeBtns.length; ci++) {
    convModeBtns[ci].addEventListener('click', function () {
      var mode = this.getAttribute('data-conv') || 'img2pdf';
      for (var k = 0; k < convModeBtns.length; k++) {
        convModeBtns[k].classList.toggle('active', convModeBtns[k].getAttribute('data-conv') === mode);
      }
      if (convImgPane) convImgPane.classList.toggle('td-hidden', mode !== 'img2pdf');
      if (convPdfPane) convPdfPane.classList.toggle('td-hidden', mode !== 'pdf2img');
    });
  }

  // 3A: Images -> PDF
  var convImages = [];
  var imgListGrid = document.getElementById('convImgGrid');
  var btnImgToPdfRun = document.getElementById('btnImgToPdfRun');
  var btnImgToPdfClear = document.getElementById('btnImgToPdfClear');

  function renderConvImages() {
    if (!imgListGrid) return;
    imgListGrid.innerHTML = '';
    convImages.forEach(function (im, idx) {
      var card = document.createElement('div');
      card.className = 'img-card';
      var img = document.createElement('img');
      img.src = im.previewUrl;
      img.alt = im.name;
      var meta = document.createElement('div');
      meta.className = 'img-card-meta';
      meta.textContent = (idx + 1) + '. ' + im.name;

      var row = document.createElement('div');
      row.className = 'page-card-btns';
      var left = document.createElement('button');
      left.type = 'button'; left.className = 'td-btn td-btn-sm'; left.textContent = '◀'; left.disabled = idx === 0;
      left.addEventListener('click', function () {
        var t = convImages[idx - 1]; convImages[idx - 1] = convImages[idx]; convImages[idx] = t; renderConvImages();
      });
      var right = document.createElement('button');
      right.type = 'button'; right.className = 'td-btn td-btn-sm'; right.textContent = '▶'; right.disabled = idx === convImages.length - 1;
      right.addEventListener('click', function () {
        var t = convImages[idx + 1]; convImages[idx + 1] = convImages[idx]; convImages[idx] = t; renderConvImages();
      });
      var rm = document.createElement('button');
      rm.type = 'button'; rm.className = 'td-btn td-btn-sm td-btn-danger'; rm.textContent = '✕';
      rm.addEventListener('click', function () {
        URL.revokeObjectURL(im.previewUrl);
        convImages.splice(idx, 1);
        renderConvImages();
      });
      row.appendChild(left); row.appendChild(right); row.appendChild(rm);
      card.appendChild(img); card.appendChild(meta); card.appendChild(row);
      imgListGrid.appendChild(card);
    });
    if (btnImgToPdfRun) btnImgToPdfRun.disabled = convImages.length === 0;
    if (btnImgToPdfClear) btnImgToPdfClear.disabled = convImages.length === 0;
  }

  bindDropZone(document.getElementById('imgToPdfDrop'), document.getElementById('imgToPdfInput'), function (files) {
    var imgs = files.filter(function (f) { return /^image\//.test(f.type) || /\.(png|jpe?g|webp)$/i.test(f.name); });
    if (!imgs.length) { toast('Выберите изображения PNG, JPG или WebP.', 'err'); return; }
    imgs.forEach(function (f) {
      convImages.push({ file: f, name: f.name, type: f.type, previewUrl: URL.createObjectURL(f) });
    });
    renderConvImages();
    toast('Добавлено изображений: ' + imgs.length, 'ok');
  });

  if (btnImgToPdfClear) {
    btnImgToPdfClear.addEventListener('click', function () {
      convImages.forEach(function (x) { URL.revokeObjectURL(x.previewUrl); });
      convImages = [];
      renderConvImages();
    });
  }

  function convertImageFileToPngBytes(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        try {
          var c = document.createElement('canvas');
          c.width = img.naturalWidth || img.width;
          c.height = img.naturalHeight || img.height;
          c.getContext('2d').drawImage(img, 0, 0);
          c.toBlob(function (blob) {
            URL.revokeObjectURL(url);
            if (!blob) { reject(new Error('Не удалось декодировать изображение.')); return; }
            blob.arrayBuffer().then(function (ab) { resolve(new Uint8Array(ab)); }, reject);
          }, 'image/png');
        } catch (err) {
          URL.revokeObjectURL(url);
          reject(err);
        }
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('Повреждённое изображение: ' + file.name)); };
      img.src = url;
    });
  }

  if (btnImgToPdfRun) {
    btnImgToPdfRun.addEventListener('click', function () {
      if (!convImages.length) return;
      btnImgToPdfRun.disabled = true;
      btnImgToPdfRun.textContent = '⏳ Собираем PDF...';
      var layoutSel = document.getElementById('imgPdfLayout');
      var marginSel = document.getElementById('imgPdfMargin');
      var layout = layoutSel ? layoutSel.value : 'a4-portrait';
      var margin = marginSel ? parseInt(marginSel.value, 10) || 0 : 24;

      ensurePdfEngines().then(function (eng) {
        return eng.PDFLib.PDFDocument.create().then(function (doc) {
          return convImages.reduce(function (chain, item) {
            return chain.then(function () {
              var isJpg = item.type === 'image/jpeg' || /\.jpe?g$/i.test(item.name);
              var isPng = item.type === 'image/png' || /\.png$/i.test(item.name);
              var embedPromise;
              if (isJpg) {
                embedPromise = readFileBytes(item.file).then(function (b) { return doc.embedJpg(b); });
              } else if (isPng) {
                embedPromise = readFileBytes(item.file).then(function (b) { return doc.embedPng(b); });
              } else {
                embedPromise = convertImageFileToPngBytes(item.file).then(function (b) { return doc.embedPng(b); });
              }
              return embedPromise.then(function (embedded) {
                var iw = embedded.width;
                var ih = embedded.height;
                var pw, ph;
                if (layout === 'auto') {
                  pw = iw + margin * 2;
                  ph = ih + margin * 2;
                } else if (layout === 'a4-landscape') {
                  pw = 841.89; ph = 595.28;
                } else {
                  pw = 595.28; ph = 841.89;
                }
                var page = doc.addPage([pw, ph]);
                var availW = Math.max(10, pw - margin * 2);
                var availH = Math.max(10, ph - margin * 2);
                var scale = Math.min(availW / iw, availH / ih);
                var dw = iw * scale;
                var dh = ih * scale;
                page.drawImage(embedded, { x: (pw - dw) / 2, y: (ph - dh) / 2, width: dw, height: dh });
              });
            });
          }, Promise.resolve()).then(function () { return doc.save(); });
        });
      }).then(function (outBytes) {
        downloadBlob(new Blob([outBytes], { type: 'application/pdf' }), 'images-' + dateStamp() + '.pdf');
        toast('PDF из изображений готов!', 'ok');
      }).catch(function (err) {
        toast('Ошибка сборки PDF: ' + (err && err.message ? err.message : err), 'err');
      }).finally(function () {
        btnImgToPdfRun.textContent = '📑 Собрать и скачать PDF';
        btnImgToPdfRun.disabled = convImages.length === 0;
      });
    });
  }

  // 3B: PDF -> HD PNG (2x)
  var renderedPngs = [];
  var pdfToImgGrid = document.getElementById('pdfToImgGrid');
  var btnDownloadAllPngs = document.getElementById('btnDownloadAllPngs');
  var pdfToImgStatus = document.getElementById('pdfToImgStatus');

  function clearRenderedPngs() {
    renderedPngs.forEach(function (x) { URL.revokeObjectURL(x.url); });
    renderedPngs = [];
    if (pdfToImgGrid) pdfToImgGrid.innerHTML = '';
    if (btnDownloadAllPngs) btnDownloadAllPngs.disabled = true;
  }

  bindDropZone(document.getElementById('pdfToImgDrop'), document.getElementById('pdfToImgInput'), function (files) {
    var f = files.find(function (x) { return x.type === 'application/pdf' || /\.pdf$/i.test(x.name); });
    if (!f) { toast('Выберите PDF-файл.', 'err'); return; }
    clearRenderedPngs();
    var scaleSel = document.getElementById('pdfToImgScale');
    var scale = scaleSel ? parseFloat(scaleSel.value) || 2 : 2;
    var baseName = slugify(f.name.replace(/\.pdf$/i, ''));
    if (pdfToImgStatus) pdfToImgStatus.textContent = '⏳ Рендерим страницы в HD PNG (' + scale + '×)...';

    ensurePdfEngines().then(function (eng) {
      return readFileBytes(f).then(function (bytes) {
        return eng.pdfjsLib.getDocument({ data: bytes.slice() }).promise;
      }).then(function (pdfDoc) {
        var total = pdfDoc.numPages;
        var chain = Promise.resolve();
        for (var p = 1; p <= total; p++) {
          (function (pageNum) {
            chain = chain.then(function () {
              return pdfDoc.getPage(pageNum).then(function (page) {
                var vp = page.getViewport({ scale: scale });
                var cv = document.createElement('canvas');
                cv.width = Math.round(vp.width);
                cv.height = Math.round(vp.height);
                return page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise.then(function () {
                  return new Promise(function (res) {
                    cv.toBlob(function (blob) {
                      if (!blob) { res(); return; }
                      var url = URL.createObjectURL(blob);
                      var fname = baseName + '-page-' + pageNum + '.png';
                      renderedPngs.push({ blob: blob, url: url, name: fname, w: cv.width, h: cv.height });
                      if (pdfToImgGrid) {
                        var card = document.createElement('div');
                        card.className = 'img-card';
                        var img = document.createElement('img');
                        img.src = url;
                        img.alt = fname;
                        var meta = document.createElement('div');
                        meta.className = 'img-card-meta';
                        meta.textContent = 'Стр. ' + pageNum + ' · ' + cv.width + '×' + cv.height;
                        var dl = document.createElement('button');
                        dl.type = 'button';
                        dl.className = 'td-btn td-btn-sm td-btn-primary';
                        dl.textContent = '⬇️ PNG';
                        dl.addEventListener('click', function () { downloadBlob(blob, fname); });
                        card.appendChild(img); card.appendChild(meta); card.appendChild(dl);
                        pdfToImgGrid.appendChild(card);
                      }
                      if (pdfToImgStatus) pdfToImgStatus.textContent = 'Готово ' + pageNum + ' / ' + total + ' страниц';
                      res();
                    }, 'image/png');
                  });
                });
              });
            });
          })(p);
        }
        return chain.then(function () {
          if (btnDownloadAllPngs) btnDownloadAllPngs.disabled = renderedPngs.length === 0;
          toast('Отрендерено HD PNG: ' + renderedPngs.length, 'ok');
        });
      });
    }).catch(function (err) {
      if (pdfToImgStatus) pdfToImgStatus.textContent = 'Ошибка рендера.';
      toast('Ошибка конвертации PDF → PNG: ' + (err && err.message ? err.message : err), 'err');
    });
  });

  if (btnDownloadAllPngs) {
    btnDownloadAllPngs.addEventListener('click', function () {
      renderedPngs.forEach(function (item, idx) {
        setTimeout(function () { downloadBlob(item.blob, item.name); }, idx * 240);
      });
    });
  }

  // ── PDF Op 4: Watermark & Handwritten Signature Pad ────────────────────────
  var stampState = { name: '', bytes: null, pdfDocJs: null, numPages: 0, currentPage: 1, sigX: 0.72, sigY: 0.84 };
  var stampPreviewCanvas = document.getElementById('stampPreviewCanvas');
  var stampOverlayCanvas = document.getElementById('stampOverlayCanvas');
  var stampWorkspaceEl = document.getElementById('stampWorkspace');
  var stampPageLabel = document.getElementById('stampPageLabel');

  var sigCanvas = document.getElementById('sigPadCanvas');
  var sigStrokes = [];
  var activeStroke = null;
  var sigColor = '#0f172a';
  var sigWidth = 3;

  function initSigPad() {
    if (!sigCanvas) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var rect = sigCanvas.getBoundingClientRect();
    var w = Math.max(260, Math.round(rect.width || 420));
    var h = 142;
    sigCanvas.width = Math.round(w * dpr);
    sigCanvas.height = Math.round(h * dpr);
    var ctx = sigCanvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    redrawSigPad();
  }

  function drawStrokeList(ctx, strokes, offsetX, offsetY, scale) {
    strokes.forEach(function (st) {
      if (!st.pts.length) return;
      ctx.save();
      ctx.strokeStyle = st.color;
      ctx.lineWidth = st.width * scale;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      var p0 = st.pts[0];
      ctx.moveTo((p0.x - offsetX) * scale, (p0.y - offsetY) * scale);
      if (st.pts.length === 1) {
        ctx.lineTo((p0.x - offsetX) * scale + 0.5, (p0.y - offsetY) * scale + 0.5);
      } else {
        for (var i = 1; i < st.pts.length - 1; i++) {
          var midX = ((st.pts[i].x + st.pts[i + 1].x) / 2 - offsetX) * scale;
          var midY = ((st.pts[i].y + st.pts[i + 1].y) / 2 - offsetY) * scale;
          ctx.quadraticCurveTo((st.pts[i].x - offsetX) * scale, (st.pts[i].y - offsetY) * scale, midX, midY);
        }
        var last = st.pts[st.pts.length - 1];
        ctx.lineTo((last.x - offsetX) * scale, (last.y - offsetY) * scale);
      }
      ctx.stroke();
      ctx.restore();
    });
  }

  function redrawSigPad() {
    if (!sigCanvas) return;
    var ctx = sigCanvas.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = sigCanvas.width / dpr;
    var h = sigCanvas.height / dpr;
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(16, h - 30);
    ctx.lineTo(w - 16, h - 30);
    ctx.stroke();
    drawStrokeList(ctx, sigStrokes, 0, 0, 1);
    renderStampOverlay();
  }

  function buildTrimmedSignatureCanvas() {
    if (!sigStrokes.length) return null;
    var minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9, pad = 10;
    sigStrokes.forEach(function (st) {
      st.pts.forEach(function (pt) {
        if (pt.x < minX) minX = pt.x;
        if (pt.y < minY) minY = pt.y;
        if (pt.x > maxX) maxX = pt.x;
        if (pt.y > maxY) maxY = pt.y;
      });
    });
    if (maxX <= minX && maxY <= minY) return null;
    var w = Math.max(40, Math.ceil(maxX - minX + pad * 2));
    var h = Math.max(24, Math.ceil(maxY - minY + pad * 2));
    var out = document.createElement('canvas');
    var scale = 3;
    out.width = w * scale;
    out.height = h * scale;
    drawStrokeList(out.getContext('2d'), sigStrokes, minX - pad, minY - pad, scale);
    return out;
  }

  function getSigPosPreset(preset) {
    if (preset === 'br') return { x: 0.76, y: 0.87 };
    if (preset === 'bc') return { x: 0.5, y: 0.87 };
    if (preset === 'bl') return { x: 0.24, y: 0.87 };
    if (preset === 'center') return { x: 0.5, y: 0.5 };
    return { x: stampState.sigX, y: stampState.sigY };
  }

  function readStampOptions() {
    var wmEn = document.getElementById('wmEnable');
    var wmText = document.getElementById('wmText');
    var wmSize = document.getElementById('wmSize');
    var wmOpacity = document.getElementById('wmOpacity');
    var wmAngle = document.getElementById('wmAngle');
    var wmColor = document.getElementById('wmColor');
    var sigEn = document.getElementById('sigEnable');
    var sigPos = document.getElementById('sigPosition');
    var sigScale = document.getElementById('sigScale');
    var targetPages = document.getElementById('stampTargetPages');
    var preset = sigPos ? sigPos.value : 'br';
    var coords = preset === 'custom' ? { x: stampState.sigX, y: stampState.sigY } : getSigPosPreset(preset);
    return {
      wmEnabled: !!(wmEn && wmEn.checked),
      wmText: wmText ? wmText.value.trim() : '',
      wmSize: wmSize ? parseInt(wmSize.value, 10) || 54 : 54,
      wmOpacity: wmOpacity ? (parseInt(wmOpacity.value, 10) || 22) / 100 : 0.22,
      wmAngle: wmAngle ? parseInt(wmAngle.value, 10) : -35,
      wmColor: wmColor ? wmColor.value : '#ef4444',
      sigEnabled: !!(sigEn && sigEn.checked),
      sigWidthPct: sigScale ? (parseInt(sigScale.value, 10) || 26) / 100 : 0.26,
      sigX: coords.x,
      sigY: coords.y,
      targetPages: targetPages ? targetPages.value : 'all'
    };
  }

  function renderStampOverlay() {
    if (!stampPreviewCanvas || !stampOverlayCanvas || !stampPreviewCanvas.width) return;
    stampOverlayCanvas.width = stampPreviewCanvas.width;
    stampOverlayCanvas.height = stampPreviewCanvas.height;
    var ctx = stampOverlayCanvas.getContext('2d');
    var w = stampOverlayCanvas.width;
    var h = stampOverlayCanvas.height;
    ctx.clearRect(0, 0, w, h);

    var opts = readStampOptions();
    if (opts.wmEnabled && opts.wmText) {
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.rotate((opts.wmAngle * Math.PI) / 180);
      ctx.globalAlpha = opts.wmOpacity;
      ctx.fillStyle = opts.wmColor;
      var pxSize = Math.max(12, Math.round((opts.wmSize / 595) * w));
      ctx.font = '700 ' + pxSize + 'px Inter, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(opts.wmText, 0, 0);
      ctx.restore();
    }

    if (opts.sigEnabled && sigStrokes.length) {
      var sigTrim = buildTrimmedSignatureCanvas();
      if (sigTrim) {
        var drawW = w * opts.sigWidthPct;
        var drawH = drawW * (sigTrim.height / sigTrim.width);
        var cx = w * opts.sigX;
        var cy = h * opts.sigY;
        ctx.save();
        ctx.drawImage(sigTrim, cx - drawW / 2, cy - drawH / 2, drawW, drawH);
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.78)';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.5;
        ctx.strokeRect(cx - drawW / 2, cy - drawH / 2, drawW, drawH);
        ctx.restore();
      }
    }
  }

  function renderStampPreviewPage() {
    if (!stampState.pdfDocJs || !stampPreviewCanvas) return;
    if (stampPageLabel) stampPageLabel.textContent = 'Стр. ' + stampState.currentPage + ' / ' + stampState.numPages;
    stampState.pdfDocJs.getPage(stampState.currentPage).then(function (page) {
      var vp1 = page.getViewport({ scale: 1 });
      var scale = Math.min(520 / vp1.width, 620 / vp1.height, 1.35);
      var vp = page.getViewport({ scale: scale });
      stampPreviewCanvas.width = Math.round(vp.width);
      stampPreviewCanvas.height = Math.round(vp.height);
      return page.render({ canvasContext: stampPreviewCanvas.getContext('2d'), viewport: vp }).promise;
    }).then(renderStampOverlay);
  }

  if (sigCanvas) {
    initSigPad();
    window.addEventListener('resize', initSigPad);
    function getSigPoint(e) {
      var r = sigCanvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }
    sigCanvas.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      sigCanvas.setPointerCapture(e.pointerId);
      activeStroke = { color: sigColor, width: sigWidth, pts: [getSigPoint(e)] };
      sigStrokes.push(activeStroke);
      redrawSigPad();
    });
    sigCanvas.addEventListener('pointermove', function (e) {
      if (!activeStroke) return;
      e.preventDefault();
      activeStroke.pts.push(getSigPoint(e));
      redrawSigPad();
    });
    function endStroke() { activeStroke = null; }
    sigCanvas.addEventListener('pointerup', endStroke);
    sigCanvas.addEventListener('pointercancel', endStroke);
  }

  var sigColorBtns = document.querySelectorAll('.sig-color-btn');
  for (var sc = 0; sc < sigColorBtns.length; sc++) {
    sigColorBtns[sc].addEventListener('click', function () {
      sigColor = this.getAttribute('data-color') || '#0f172a';
      for (var k = 0; k < sigColorBtns.length; k++) sigColorBtns[k].classList.remove('active');
      this.classList.add('active');
    });
  }
  var sigWidthEl = document.getElementById('sigWidth');
  if (sigWidthEl) sigWidthEl.addEventListener('input', function () { sigWidth = parseFloat(this.value) || 3; });
  var btnSigUndo = document.getElementById('btnSigUndo');
  if (btnSigUndo) btnSigUndo.addEventListener('click', function () { sigStrokes.pop(); redrawSigPad(); });
  var btnSigClear = document.getElementById('btnSigClear');
  if (btnSigClear) btnSigClear.addEventListener('click', function () { sigStrokes = []; redrawSigPad(); });

  ['wmEnable', 'wmText', 'wmSize', 'wmOpacity', 'wmAngle', 'wmColor', 'sigEnable', 'sigPosition', 'sigScale'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', renderStampOverlay);
      el.addEventListener('change', renderStampOverlay);
    }
  });

  if (stampPreviewCanvas) {
    stampPreviewCanvas.addEventListener('click', function (e) {
      var r = stampPreviewCanvas.getBoundingClientRect();
      stampState.sigX = Math.max(0.05, Math.min(0.95, (e.clientX - r.left) / r.width));
      stampState.sigY = Math.max(0.05, Math.min(0.95, (e.clientY - r.top) / r.height));
      var posSel = document.getElementById('sigPosition');
      if (posSel) posSel.value = 'custom';
      renderStampOverlay();
    });
  }

  var btnStampPrev = document.getElementById('btnStampPrev');
  var btnStampNext = document.getElementById('btnStampNext');
  if (btnStampPrev) btnStampPrev.addEventListener('click', function () {
    if (stampState.currentPage > 1) { stampState.currentPage--; renderStampPreviewPage(); }
  });
  if (btnStampNext) btnStampNext.addEventListener('click', function () {
    if (stampState.currentPage < stampState.numPages) { stampState.currentPage++; renderStampPreviewPage(); }
  });

  bindDropZone(document.getElementById('stampDropZone'), document.getElementById('stampFileInput'), function (files) {
    var f = files.find(function (x) { return x.type === 'application/pdf' || /\.pdf$/i.test(x.name); });
    if (!f) { toast('Выберите PDF-файл.', 'err'); return; }
    ensurePdfEngines().then(function (eng) {
      return readFileBytes(f).then(function (bytes) {
        return eng.pdfjsLib.getDocument({ data: bytes.slice() }).promise.then(function (doc) {
          stampState.name = f.name;
          stampState.bytes = bytes;
          stampState.pdfDocJs = doc;
          stampState.numPages = doc.numPages;
          stampState.currentPage = 1;
          if (stampWorkspaceEl) stampWorkspaceEl.classList.remove('td-hidden');
          initSigPad();
          renderStampPreviewPage();
          toast('PDF загружен (' + doc.numPages + ' стр.)', 'ok');
        });
      });
    }).catch(function (err) {
      toast('Ошибка загрузки PDF: ' + (err && err.message ? err.message : err), 'err');
    });
  });

  function renderWatermarkPngBytes(text, color, fontSizePt, angleDeg, pageW, pageH) {
    var scale = 2;
    var c = document.createElement('canvas');
    c.width = Math.max(200, Math.round(pageW * scale));
    c.height = Math.max(200, Math.round(pageH * scale));
    var ctx = c.getContext('2d');
    ctx.translate(c.width / 2, c.height / 2);
    ctx.rotate((angleDeg * Math.PI) / 180);
    ctx.fillStyle = color;
    ctx.font = '700 ' + Math.round(fontSizePt * scale) + 'px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, 0);
    return new Promise(function (resolve, reject) {
      c.toBlob(function (blob) {
        if (!blob) { reject(new Error('Не удалось отрисовать водяной знак.')); return; }
        blob.arrayBuffer().then(function (ab) { resolve(new Uint8Array(ab)); }, reject);
      }, 'image/png');
    });
  }

  function canvasToPngBytes(canvas) {
    return new Promise(function (resolve, reject) {
      canvas.toBlob(function (blob) {
        if (!blob) { reject(new Error('Не удалось экспортировать подпись.')); return; }
        blob.arrayBuffer().then(function (ab) { resolve(new Uint8Array(ab)); }, reject);
      }, 'image/png');
    });
  }

  var btnStampApply = document.getElementById('btnStampApply');
  if (btnStampApply) {
    btnStampApply.addEventListener('click', function () {
      if (!stampState.bytes) { toast('Сначала загрузите PDF.', 'err'); return; }
      var opts = readStampOptions();
      var hasWm = opts.wmEnabled && !!opts.wmText;
      var hasSig = opts.sigEnabled && sigStrokes.length > 0;
      if (!hasWm && !hasSig) {
        toast('Включите водяной знак или нарисуйте подпись.', 'err');
        return;
      }
      btnStampApply.disabled = true;
      btnStampApply.textContent = '⏳ Применяем к PDF...';

      ensurePdfEngines().then(function (eng) {
        return eng.PDFLib.PDFDocument.load(stampState.bytes, { ignoreEncryption: true }).then(function (pdfDoc) {
          var pages = pdfDoc.getPages();
          var targetIndices = [];
          if (opts.targetPages === 'all') {
            for (var i = 0; i < pages.length; i++) targetIndices.push(i);
          } else if (opts.targetPages === 'first') {
            targetIndices.push(0);
          } else if (opts.targetPages === 'last') {
            targetIndices.push(pages.length - 1);
          } else {
            targetIndices.push(Math.max(0, Math.min(pages.length - 1, stampState.currentPage - 1)));
          }

          var sigPromise = Promise.resolve(null);
          if (hasSig) {
            var trim = buildTrimmedSignatureCanvas();
            if (trim) {
              sigPromise = canvasToPngBytes(trim).then(function (b) { return pdfDoc.embedPng(b); });
            }
          }

          return sigPromise.then(function (sigEmbedded) {
            return targetIndices.reduce(function (chain, idx) {
              return chain.then(function () {
                var page = pages[idx];
                var sz = page.getSize();
                var wmStep = Promise.resolve();
                if (hasWm) {
                  wmStep = renderWatermarkPngBytes(opts.wmText, opts.wmColor, opts.wmSize, opts.wmAngle, sz.width, sz.height)
                    .then(function (wmBytes) { return pdfDoc.embedPng(wmBytes); })
                    .then(function (wmImg) {
                      page.drawImage(wmImg, { x: 0, y: 0, width: sz.width, height: sz.height, opacity: opts.wmOpacity });
                    });
                }
                return wmStep.then(function () {
                  if (sigEmbedded) {
                    var sw = sz.width * opts.sigWidthPct;
                    var sh = sw * (sigEmbedded.height / sigEmbedded.width);
                    var x = sz.width * opts.sigX - sw / 2;
                    var y = sz.height * (1 - opts.sigY) - sh / 2;
                    page.drawImage(sigEmbedded, { x: x, y: y, width: sw, height: sh });
                  }
                });
              });
            }, Promise.resolve()).then(function () { return pdfDoc.save(); });
          });
        });
      }).then(function (outBytes) {
        var base = slugify(stampState.name.replace(/\.pdf$/i, ''));
        downloadBlob(new Blob([outBytes], { type: 'application/pdf' }), base + '-signed.pdf');
        toast('Готово! Подписанный PDF скачан.', 'ok');
      }).catch(function (err) {
        toast('Ошибка обработки PDF: ' + (err && err.message ? err.message : err), 'err');
      }).finally(function () {
        btnStampApply.disabled = false;
        btnStampApply.textContent = '✅ Применить и скачать PDF';
      });
    });
  }

  // ── Tab 2: Smart Document Editor (Notion / Docs Lite) ──────────────────────
  var docTitleInput = document.getElementById('docTitleInput');
  var docTextarea = document.getElementById('docMarkdownInput');
  var docPreviewEl = document.getElementById('docPreviewSheet');
  var docStatsEl = document.getElementById('docStats');
  var docSavedEl = document.getElementById('docSavedAt');
  var editorSplitEl = document.getElementById('editorSplit');

  var DOC_TEMPLATES = {
    resume: {
      title: 'Резюме — Александр Виноградов',
      body:
        '# Александр Виноградов\n' +
        '**Senior Frontend / Full-Stack Разработчик** · Москва / Удалённо · ' + BT + 'alex@example.com' + BT + ' · ' + BT + '@alex_dev' + BT + '\n\n' +
        '---\n\n' +
        '## О себе\n' +
        'Проектирую быстрые веб-приложения, real-time сервисы и дизайн-системы. Довожу продукт от идеи до продакшена с понятной архитектурой и измеримым бизнес-эффектом.\n\n' +
        '## Ключевые навыки\n' +
        '| Направление | Стек технологий |\n' +
        '| --- | --- |\n' +
        '| Frontend | TypeScript, React, Next.js, Canvas / WebGL, CSS Architecture |\n' +
        '| Backend | Node.js, Fastify, PostgreSQL, Redis, WebRTC, SSE |\n' +
        '| Инфраструктура | Docker, CI/CD, Linux, Playwright, Vitest |\n\n' +
        '## Опыт работы\n' +
        '### Ведущий разработчик — GigaTeam (2023 — н.в.)\n' +
        '- Запустил браузерную медиа-студию и P2P-обмен файлами без серверного хранения.\n' +
        '- Сократил время загрузки витрины на **48%** за счёт SSR и оптимизации бандла.\n' +
        '- Настроил сквозную типизацию TypeScript и автотесты, снизив регрессии на 60%.\n\n' +
        '### Full-Stack разработчик — NovaTech (2021 — 2023)\n' +
        '- Разработал систему аналитики и турнирных сеток для 15 000+ активных игроков.\n' +
        '- Внедрил кэширование Redis и ускорил ключевые API-запросы до **< 35 мс**.\n\n' +
        '## Образование\n' +
        '- **МГТУ им. Баумана** — Информатика и вычислительная техника (Бакалавриат)\n'
    },
    report: {
      title: 'Рабочий отчёт — Спринт #14',
      body:
        '# 📊 Рабочий отчёт: Спринт #14\n' +
        '> **Период:** 12–18 декабря · **Команда:** Платформа и Веб · **Статус:** 🟢 В графике\n\n' +
        '## Ключевые метрики\n' +
        '| Показатель | План | Факт | Статус |\n' +
        '| --- | --- | --- | --- |\n' +
        '| Закрытые задачи | 18 | 19 | ✅ +5% |\n' +
        '| Время ответа API (p95) | < 120 мс | 78 мс | ✅ Отлично |\n' +
        '| Критические баги | 0 | 0 | ✅ Чисто |\n\n' +
        '## Что сделано\n' +
        '- [x] Запущена локальная PDF-мастерская (объединение, страницы, подпись).\n' +
        '- [x] Реализован P2P AirDrop на WebRTC DataChannel с контролем буфера.\n' +
        '- [x] Обновлён экспорт документов в PDF, Word (' + BT + '.doc' + BT + '), HTML и Markdown.\n\n' +
        '## Риски и блокеры\n' +
        '- Нет критических блокеров. Рекомендуется добавить нагрузочное тестирование SSE-сигналинга.\n\n' +
        '## План на следующую неделю\n' +
        '1. Собрать обратную связь от участников сервера.\n' +
        '2. Добавить шаблоны презентаций и пакетную конвертацию изображений.\n'
    },
    notes: {
      title: 'Конспект — Архитектура WebRTC и P2P',
      body:
        '# 📚 Конспект: Как работает WebRTC P2P\n\n' +
        '## Главная идея\n' +
        '> WebRTC позволяет двум браузерам обмениваться данными **напрямую**, минуя центральный сервер. Сервер нужен только в первые 1–2 секунды для обмена адресами (сигналинг).\n\n' +
        '## Этапы установки соединения\n' +
        '1. **Сигналинг (SSE + POST)** — обмен SDP ' + BT + 'offer' + BT + ' / ' + BT + 'answer' + BT + ' и ICE-кандидатами.\n' +
        '2. **STUN-сервер** — помогает браузеру узнать свой внешний IP и порт за NAT.\n' +
        '3. **DTLS-шифрование** — весь трафик ' + BT + 'RTCDataChannel' + BT + ' шифруется сквозным ключом.\n\n' +
        '## Контроль скорости (Backpressure)\n' +
        FENCE + 'js\n' +
        'dc.bufferedAmountLowThreshold = 256 * 1024;\n' +
        'if (dc.bufferedAmount > 1024 * 1024) {\n' +
        '  await waitForBufferedAmountLow(dc);\n' +
        '}\n' +
        FENCE + '\n\n' +
        '## Чеклист на повторение\n' +
        '- [x] Понять разницу между STUN и TURN\n' +
        '- [x] Зачем буферизовать ранние ICE-кандидаты до ' + BT + 'setRemoteDescription' + BT + '\n' +
        '- [ ] Протестировать передачу файла 1 ГБ между ПК и телефоном\n'
    },
    spec: {
      title: 'План проекта — Запуск GigaStudio v1',
      body:
        '# 🚀 Спецификация: GigaStudio Web Suite\n\n' +
        '## 1. Цель проекта\n' +
        'Собрать единый браузерный набор профессиональных инструментов (видео, фото, аудио, PDF, документы, P2P AirDrop) без регистрации, подписок и отправки приватных файлов в облако.\n\n' +
        '## 2. Дорожная карта\n' +
        '| Этап | Модуль | Результат |\n' +
        '| --- | --- | --- |\n' +
        '| Фаза 1 | PDF-Мастерская | Merge, Split/Rotate, Images ↔ PDF, подпись |\n' +
        '| Фаза 2 | Умный Редактор | Split-превью, 4 шаблона, экспорт PDF / DOC / HTML / MD |\n' +
        '| Фаза 3 | Squad AirDrop | WebRTC P2P передача файлов без лимита размера |\n\n' +
        '## 3. Принципы качества\n' +
        '- **Приватность по умолчанию:** 0 байт пользовательских файлов на сервере.\n' +
        '- **Мгновенный старт:** никаких установок и аккаунтов — открыл ссылку и работаешь.\n' +
        '- **Чистый экспорт:** документы сразу готовы к печати или отправке коллегам.\n'
    }
  };

  function safeHref(url) {
    var trimmed = String(url || '').trim();
    if (/^(https?:\/\/|mailto:|#)/i.test(trimmed)) return trimmed;
    return '#';
  }

  function renderInlineMd(raw) {
    var s = escapeHtml(raw);
    s = s.replace(RE_INLINE_CODE, '<code>$1</code>');
    s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, function (_m, label, url) {
      return '<a href="' + escapeHtml(safeHref(url)) + '" target="_blank" rel="noopener noreferrer">' + label + '</a>';
    });
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/~~([^~]+)~~/g, '<del>$1</del>');
    s = s.replace(/(^|[^*])\*([^*]+)\*(?!\*)/g, '$1<em>$2</em>');
    return s;
  }

  function markdownToHtml(md) {
    var lines = String(md || '').replace(/\r\n/g, '\n').split('\n');
    var out = [];
    var i = 0;

    function isTableSep(line) {
      return /^\s*\|?(\s*:?-{3,}:?\s*\|)+\s*:?-{3,}:?\s*\|?\s*$/.test(line);
    }
    function splitRow(line) {
      var trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
      return trimmed.split('|').map(function (c) { return c.trim(); });
    }

    while (i < lines.length) {
      var line = lines[i];

      if (RE_FENCE_START.test(line)) {
        var codeLines = [];
        i++;
        while (i < lines.length && !RE_FENCE_START.test(lines[i])) {
          codeLines.push(escapeHtml(lines[i]));
          i++;
        }
        i++;
        out.push('<pre><code>' + codeLines.join('\n') + '</code></pre>');
        continue;
      }

      if (!line.trim()) { i++; continue; }

      if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
        out.push('<hr>');
        i++;
        continue;
      }

      var hm = /^(#{1,4})\s+(.+)$/.exec(line);
      if (hm) {
        var lvl = hm[1].length;
        out.push('<h' + lvl + '>' + renderInlineMd(hm[2]) + '</h' + lvl + '>');
        i++;
        continue;
      }

      if (line.indexOf('|') !== -1 && i + 1 < lines.length && isTableSep(lines[i + 1])) {
        var headers = splitRow(line);
        i += 2;
        var rows = [];
        while (i < lines.length && lines[i].trim() && lines[i].indexOf('|') !== -1) {
          rows.push(splitRow(lines[i]));
          i++;
        }
        var thHtml = headers.map(function (h) { return '<th>' + renderInlineMd(h) + '</th>'; }).join('');
        var tbHtml = rows.map(function (r) {
          return '<tr>' + headers.map(function (_h, ci) {
            return '<td>' + renderInlineMd(r[ci] || '') + '</td>';
          }).join('') + '</tr>';
        }).join('');
        out.push('<table><thead><tr>' + thHtml + '</tr></thead><tbody>' + tbHtml + '</tbody></table>');
        continue;
      }

      if (/^\s*>\s?/.test(line)) {
        var qLines = [];
        while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
          qLines.push(renderInlineMd(lines[i].replace(/^\s*>\s?/, '')));
          i++;
        }
        out.push('<blockquote>' + qLines.join('<br>') + '</blockquote>');
        continue;
      }

      if (/^\s*[-*+]\s+/.test(line)) {
        var uItems = [];
        while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
          var itemRaw = lines[i].replace(/^\s*[-*+]\s+/, '');
          var tm = /^\[([ xX])\]\s+(.*)$/.exec(itemRaw);
          if (tm) {
            var checked = tm[1].toLowerCase() === 'x';
            uItems.push('<li style="list-style:none;margin-left:-16px;">' + (checked ? '☑️ ' : '⬜ ') + renderInlineMd(tm[2]) + '</li>');
          } else {
            uItems.push('<li>' + renderInlineMd(itemRaw) + '</li>');
          }
          i++;
        }
        out.push('<ul>' + uItems.join('') + '</ul>');
        continue;
      }

      if (/^\s*\d+\.\s+/.test(line)) {
        var oItems = [];
        while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
          oItems.push('<li>' + renderInlineMd(lines[i].replace(/^\s*\d+\.\s+/, '')) + '</li>');
          i++;
        }
        out.push('<ol>' + oItems.join('') + '</ol>');
        continue;
      }

      var pLines = [];
      while (
        i < lines.length &&
        lines[i].trim() &&
        !RE_FENCE_START.test(lines[i]) &&
        !/^(#{1,4}\s|\s*>\s?|\s*[-*+]\s+|\s*\d+\.\s+|\s*(-{3,}|\*{3,})\s*$)/.test(lines[i])
      ) {
        if (lines[i].indexOf('|') !== -1 && i + 1 < lines.length && isTableSep(lines[i + 1])) break;
        pLines.push(renderInlineMd(lines[i]));
        i++;
      }
      out.push('<p>' + pLines.join('<br>') + '</p>');
    }

    return out.join('\n');
  }

  var saveTimer = null;
  function updateEditorPreview(scheduleSave) {
    if (!docTextarea || !docPreviewEl) return;
    var text = docTextarea.value;
    docPreviewEl.innerHTML = markdownToHtml(text) || '<p style="color:#64748b;">Начните печатать или выберите готовый шаблон сверху...</p>';

    var trimmed = text.trim();
    var words = trimmed ? trimmed.split(/\s+/).length : 0;
    var chars = text.length;
    var mins = Math.max(1, Math.ceil(words / 180));
    if (docStatsEl) {
      docStatsEl.textContent = 'Слов: ' + words + ' · Символов: ' + chars + ' · Чтение: ~' + mins + ' мин';
    }

    if (scheduleSave) {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(function () {
        try {
          var payload = {
            title: docTitleInput ? docTitleInput.value : 'Документ',
            content: text,
            savedAt: new Date().toLocaleTimeString('ru-RU')
          };
          localStorage.setItem(DOCS_STORAGE_KEY, JSON.stringify(payload));
          if (docSavedEl) docSavedEl.textContent = '💾 Автосохранено в ' + payload.savedAt;
        } catch (_e) { /* storage full */ }
      }, 320);
    }
  }

  (function initEditor() {
    if (!docTextarea) return;
    var loaded = null;
    try {
      var raw = localStorage.getItem(DOCS_STORAGE_KEY);
      if (raw) loaded = JSON.parse(raw);
    } catch (_e) { /* ignore */ }
    if (loaded && typeof loaded.content === 'string') {
      if (docTitleInput) docTitleInput.value = loaded.title || 'Документ';
      docTextarea.value = loaded.content;
      if (docSavedEl && loaded.savedAt) docSavedEl.textContent = '💾 Восстановлено (' + loaded.savedAt + ')';
    } else {
      if (docTitleInput) docTitleInput.value = DOC_TEMPLATES.spec.title;
      docTextarea.value = DOC_TEMPLATES.spec.body;
    }
    updateEditorPreview(false);
  })();

  if (docTextarea) {
    docTextarea.addEventListener('input', function () { updateEditorPreview(true); });
    docTextarea.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault(); applyFormat('bold');
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'i') {
        e.preventDefault(); applyFormat('italic');
      } else if (e.key === 'Tab') {
        e.preventDefault();
        var s = docTextarea.selectionStart;
        var en = docTextarea.selectionEnd;
        docTextarea.value = docTextarea.value.slice(0, s) + '  ' + docTextarea.value.slice(en);
        docTextarea.selectionStart = docTextarea.selectionEnd = s + 2;
        updateEditorPreview(true);
      }
    });
  }
  if (docTitleInput) {
    docTitleInput.addEventListener('input', function () { updateEditorPreview(true); });
  }

  function applyFormat(cmd) {
    if (!docTextarea) return;
    var start = docTextarea.selectionStart;
    var end = docTextarea.selectionEnd;
    var val = docTextarea.value;
    var sel = val.slice(start, end);
    var rep = '';
    var caretOffset = 0;

    if (cmd === 'h1') { rep = '# ' + (sel || 'Заголовок 1'); caretOffset = rep.length; }
    else if (cmd === 'h2') { rep = '## ' + (sel || 'Заголовок 2'); caretOffset = rep.length; }
    else if (cmd === 'bold') { rep = '**' + (sel || 'жирный текст') + '**'; caretOffset = rep.length - 2; }
    else if (cmd === 'italic') { rep = '*' + (sel || 'курсив') + '*'; caretOffset = rep.length - 1; }
    else if (cmd === 'ul') { rep = '- ' + (sel || 'Пункт списка'); caretOffset = rep.length; }
    else if (cmd === 'task') { rep = '- [ ] ' + (sel || 'Задача'); caretOffset = rep.length; }
    else if (cmd === 'quote') { rep = '> ' + (sel || 'Важная цитата или заметка'); caretOffset = rep.length; }
    else if (cmd === 'code') { rep = '\n' + FENCE + '\n' + (sel || '// код') + '\n' + FENCE + '\n'; caretOffset = rep.length - 5; }
    else if (cmd === 'table') {
      rep = '\n| Колонка 1 | Колонка 2 | Колонка 3 |\n| --- | --- | --- |\n| Значение 1 | Значение 2 | Значение 3 |\n';
      caretOffset = rep.length;
    } else if (cmd === 'hr') { rep = '\n---\n'; caretOffset = rep.length; }
    else if (cmd === 'link') { rep = '[' + (sel || 'Текст ссылки') + '](https://example.com)'; caretOffset = rep.length; }

    docTextarea.value = val.slice(0, start) + rep + val.slice(end);
    docTextarea.focus();
    docTextarea.selectionStart = docTextarea.selectionEnd = start + caretOffset;
    updateEditorPreview(true);
  }

  var fmtBtns = document.querySelectorAll('.fmt-btn[data-fmt]');
  for (var fi = 0; fi < fmtBtns.length; fi++) {
    fmtBtns[fi].addEventListener('click', function () { applyFormat(this.getAttribute('data-fmt') || ''); });
  }

  var tplBtns = document.querySelectorAll('.tpl-btn[data-tpl]');
  for (var tpi = 0; tpi < tplBtns.length; tpi++) {
    tplBtns[tpi].addEventListener('click', function () {
      var id = this.getAttribute('data-tpl');
      var tpl = DOC_TEMPLATES[id];
      if (!tpl || !docTextarea) return;
      if (docTitleInput) docTitleInput.value = tpl.title;
      docTextarea.value = tpl.body;
      updateEditorPreview(true);
      toast('Шаблон загружен: ' + tpl.title, 'ok');
    });
  }

  var btnClearDoc = document.getElementById('btnClearDoc');
  if (btnClearDoc && docTextarea) {
    btnClearDoc.addEventListener('click', function () {
      if (docTitleInput) docTitleInput.value = 'Новый документ';
      docTextarea.value = '# Новый документ\n\n';
      updateEditorPreview(true);
      toast('Документ очищен.', 'ok');
    });
  }

  var modeBtns = document.querySelectorAll('.view-mode-btn[data-mode]');
  for (var mi = 0; mi < modeBtns.length; mi++) {
    modeBtns[mi].addEventListener('click', function () {
      var m = this.getAttribute('data-mode') || 'split';
      for (var k = 0; k < modeBtns.length; k++) {
        modeBtns[k].classList.toggle('active', modeBtns[k].getAttribute('data-mode') === m);
      }
      if (editorSplitEl) {
        editorSplitEl.classList.remove('mode-edit', 'mode-preview');
        if (m === 'edit') editorSplitEl.classList.add('mode-edit');
        if (m === 'preview') editorSplitEl.classList.add('mode-preview');
      }
    });
  }

  // ── Keyless AI Text Assistant (window.STUDIO_AI.rewriteText) ───────────────
  var aiAssistBtns = document.querySelectorAll('.ai-assist-btn[data-ai-mode]');
  var docAiStatusEl = document.getElementById('docAiStatus');
  var btnDocAiUndo = document.getElementById('btnDocAiUndo');
  var aiUndoStack = [];
  var aiBusy = false;

  function applyTextareaEditWithUndo(start, end, replacement) {
    if (!docTextarea) return;
    var prevVal = docTextarea.value;
    aiUndoStack.push({
      value: prevVal,
      selStart: docTextarea.selectionStart,
      selEnd: docTextarea.selectionEnd
    });
    if (aiUndoStack.length > 20) aiUndoStack.shift();
    if (btnDocAiUndo) btnDocAiUndo.classList.remove('td-hidden');

    var expectedVal = prevVal.slice(0, start) + replacement + prevVal.slice(end);
    docTextarea.focus();
    docTextarea.setSelectionRange(start, end);
    var usedExec = false;
    try {
      usedExec = document.execCommand('insertText', false, replacement);
    } catch (_e) {
      usedExec = false;
    }
    if (!usedExec || docTextarea.value !== expectedVal) {
      docTextarea.value = expectedVal;
    }
    docTextarea.setSelectionRange(start, start + replacement.length);
    updateEditorPreview(true);
  }

  if (btnDocAiUndo && docTextarea) {
    btnDocAiUndo.addEventListener('click', function () {
      if (!aiUndoStack.length) return;
      var snap = aiUndoStack.pop();
      docTextarea.focus();
      docTextarea.value = snap.value;
      docTextarea.setSelectionRange(snap.selStart, snap.selEnd);
      updateEditorPreview(true);
      if (!aiUndoStack.length) btnDocAiUndo.classList.add('td-hidden');
      toast('↩️ Изменение AI отменено', 'ok');
    });
  }

  function runDocAiAssist(btnEl, mode) {
    if (aiBusy || !docTextarea) return;
    if (!window.STUDIO_AI || typeof window.STUDIO_AI.rewriteText !== 'function') {
      toast('Модуль STUDIO_AI недоступен на странице.', 'err');
      return;
    }
    var selStart = docTextarea.selectionStart;
    var selEnd = docTextarea.selectionEnd;
    var hasSel = selEnd > selStart;
    var sourceText = hasSel ? docTextarea.value.slice(selStart, selEnd) : docTextarea.value;
    if (!sourceText.trim()) {
      toast('Введите или выделите текст для AI-помощника.', 'warn');
      return;
    }

    aiBusy = true;
    var origLabel = btnEl.textContent;
    for (var i = 0; i < aiAssistBtns.length; i++) aiAssistBtns[i].disabled = true;
    btnEl.textContent = '⏳ ...';
    if (docAiStatusEl) {
      docAiStatusEl.textContent = hasSel ? '⏳ AI обновляет выделение...' : '⏳ AI обрабатывает документ...';
    }

    window.STUDIO_AI.rewriteText(sourceText, mode)
      .then(function (resultText) {
        var rStart = hasSel ? selStart : 0;
        var rEnd = hasSel ? selEnd : docTextarea.value.length;
        applyTextareaEditWithUndo(rStart, rEnd, resultText);
        toast('✨ AI обновил текст!', 'ok');
      })
      .catch(function (err) {
        toast('Ошибка AI: ' + (err && err.message ? err.message : 'не удалось получить ответ'), 'err');
      })
      .finally(function () {
        aiBusy = false;
        btnEl.textContent = origLabel;
        for (var j = 0; j < aiAssistBtns.length; j++) aiAssistBtns[j].disabled = false;
        if (docAiStatusEl) docAiStatusEl.textContent = '';
      });
  }

  for (var aiIdx = 0; aiIdx < aiAssistBtns.length; aiIdx++) {
    aiAssistBtns[aiIdx].addEventListener('click', function () {
      runDocAiAssist(this, this.getAttribute('data-ai-mode') || 'improve');
    });
  }

  function buildPrintableHtml(title, bodyHtml, forWord) {
    var ns = forWord
      ? ' xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"'
      : '';
    return '<!DOCTYPE html><html lang="ru"' + ns + '><head><meta charset="utf-8">' +
      '<title>' + escapeHtml(title) + '</title>' +
      '<style>' +
      '@page{size:A4;margin:16mm;}' +
      'body{font-family:Calibri,Inter,Segoe UI,Arial,sans-serif;font-size:11.5pt;line-height:1.6;color:#111827;max-width:760px;margin:28px auto;padding:0 20px;background:#fff;}' +
      'h1{font-size:22pt;margin:0 0 12px;padding-bottom:6px;border-bottom:2px solid #e2e8f0;color:#0f172a;}' +
      'h2{font-size:15pt;margin:18px 0 8px;color:#0f172a;}' +
      'h3{font-size:12.5pt;margin:14px 0 6px;color:#1e293b;}' +
      'p{margin:0 0 10px;}' +
      'ul,ol{margin:0 0 10px;padding-left:22px;}' +
      'blockquote{margin:10px 0;padding:9px 14px;border-left:4px solid #10b981;background:#ecfdf5;color:#064e3b;}' +
      'code{font-family:Consolas,monospace;font-size:10pt;background:#f1f5f9;padding:1px 4px;border-radius:4px;}' +
      'pre{background:#0f172a;color:#e2e8f0;padding:12px 14px;border-radius:6px;overflow-x:auto;}' +
      'pre code{background:transparent;color:inherit;padding:0;}' +
      'table{width:100%;border-collapse:collapse;margin:12px 0;}' +
      'th,td{border:1px solid #cbd5e1;padding:7px 9px;text-align:left;}' +
      'th{background:#f1f5f9;font-weight:700;}' +
      'hr{border:0;border-top:1px solid #cbd5e1;margin:16px 0;}' +
      '@media print{body{margin:0;padding:0;max-width:none;}}' +
      '</style></head><body>' + bodyHtml + '</body></html>';
  }

  var btnExpPdf = document.getElementById('btnExpPdf');
  var btnExpDoc = document.getElementById('btnExpDoc');
  var btnExpHtml = document.getElementById('btnExpHtml');
  var btnExpMd = document.getElementById('btnExpMd');

  if (btnExpPdf) {
    btnExpPdf.addEventListener('click', function () {
      var title = (docTitleInput && docTitleInput.value.trim()) || 'Документ';
      var html = buildPrintableHtml(title, markdownToHtml(docTextarea ? docTextarea.value : ''), false);
      var frame = document.createElement('iframe');
      frame.style.position = 'fixed';
      frame.style.right = '0';
      frame.style.bottom = '0';
      frame.style.width = '0';
      frame.style.height = '0';
      frame.style.border = '0';
      document.body.appendChild(frame);
      var doc = frame.contentDocument || (frame.contentWindow && frame.contentWindow.document);
      if (!doc || !frame.contentWindow) {
        if (frame.parentNode) frame.parentNode.removeChild(frame);
        toast('Не удалось открыть печать PDF.', 'err');
        return;
      }
      doc.open();
      doc.write(html);
      doc.close();
      setTimeout(function () {
        try {
          frame.contentWindow.focus();
          frame.contentWindow.print();
        } catch (_e) { /* ignore */ }
        setTimeout(function () {
          if (frame.parentNode) frame.parentNode.removeChild(frame);
        }, 3000);
      }, 220);
    });
  }

  if (btnExpDoc) {
    btnExpDoc.addEventListener('click', function () {
      var title = (docTitleInput && docTitleInput.value.trim()) || 'Документ';
      var html = '\ufeff' + buildPrintableHtml(title, markdownToHtml(docTextarea ? docTextarea.value : ''), true);
      downloadBlob(new Blob([html], { type: 'application/msword;charset=utf-8' }), slugify(title) + '.doc');
      toast('Скачан Word-документ (.doc)', 'ok');
    });
  }

  if (btnExpHtml) {
    btnExpHtml.addEventListener('click', function () {
      var title = (docTitleInput && docTitleInput.value.trim()) || 'Документ';
      var html = buildPrintableHtml(title, markdownToHtml(docTextarea ? docTextarea.value : ''), false);
      downloadBlob(new Blob([html], { type: 'text/html;charset=utf-8' }), slugify(title) + '.html');
      toast('Скачан HTML-документ (.html)', 'ok');
    });
  }

  if (btnExpMd) {
    btnExpMd.addEventListener('click', function () {
      var title = (docTitleInput && docTitleInput.value.trim()) || 'Документ';
      var md = docTextarea ? docTextarea.value : '';
      downloadBlob(new Blob([md], { type: 'text/markdown;charset=utf-8' }), slugify(title) + '.md');
      toast('Скачан Markdown (.md)', 'ok');
    });
  }

  var initHash = (location.hash || '').replace(/^#/, '');
  if (initHash === 'editor' || initHash === 'board' || initHash === 'pdf') {
    switchMainTab(initHash);
  }

  // ── Cross-Tool Handoff (OCR text from /studio/tools -> Smart Editor) ───────
  function applyDocsHandoffText(text, title) {
    var cleanText = String(text == null ? '' : text).trim();
    if (!cleanText || !docTextarea) return false;
    if (docTitleInput && typeof title === 'string' && title.trim()) {
      docTitleInput.value = title.trim();
    }
    docTextarea.value = cleanText;
    updateEditorPreview(true);
    switchMainTab('editor');
    toast('📄 Текст загружен в Умный Редактор!', 'ok');
    try {
      var u = new URL(location.href);
      if (u.searchParams.has('handoff')) {
        u.searchParams.delete('handoff');
        history.replaceState(null, '', u.pathname + u.search + '#editor');
      }
    } catch (_e) { /* ignore */ }
    return true;
  }

  function checkSessionDocsFallback() {
    try {
      var raw = sessionStorage.getItem('STUDIO_HANDOFF');
      if (!raw) return false;
      var parsed = JSON.parse(raw);
      if (!parsed || parsed.target !== 'docs') return false;
      if (typeof parsed.ts === 'number' && Date.now() - parsed.ts > 30 * 60 * 1000) {
        sessionStorage.removeItem('STUDIO_HANDOFF');
        return false;
      }
      sessionStorage.removeItem('STUDIO_HANDOFF');
      var txt = typeof parsed.content === 'string' ? parsed.content : (typeof parsed.text === 'string' ? parsed.text : '');
      return applyDocsHandoffText(txt, parsed.title || parsed.name || '');
    } catch (_e) {
      return false;
    }
  }

  (function checkDocsHandoff() {
    var hasHandoffParam = false;
    try {
      hasHandoffParam = new URLSearchParams(location.search).get('handoff') === '1';
    } catch (_e) {}

    var consumePromise = (window.STUDIO_HANDOFF && typeof window.STUDIO_HANDOFF.consume === 'function')
      ? Promise.resolve(window.STUDIO_HANDOFF.consume('docs')).catch(function () { return null; })
      : Promise.resolve(null);

    consumePromise.then(function (item) {
      if (item && item.data != null) {
        var meta = item.meta && typeof item.meta === 'object' ? item.meta : {};
        var title = meta.title || meta.name || '';
        if (typeof item.data === 'string') {
          if (applyDocsHandoffText(item.data, title)) return;
        } else if (item.data instanceof Blob) {
          return item.data.text().then(function (txt) {
            applyDocsHandoffText(txt, title);
          });
        }
      }
      if (checkSessionDocsFallback()) return;
      if (hasHandoffParam) {
        switchMainTab('editor');
        toast('📄 Текст открыт в Умном Редакторе!', 'ok');
      }
    }).catch(function () {});
  })();
})();`;

export const STUDIO_DROP_CLIENT_SCRIPT: string = String.raw`(function () {
  'use strict';

  var CHUNK_SIZE = 64 * 1024;
  var BUFFER_LOW_THRESHOLD = 256 * 1024;
  var MAX_BUFFERED_AMOUNT = 1024 * 1024;
  var COMPACT_THRESHOLD_BYTES = 32 * 1024 * 1024;
  var ICE_SERVERS = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' }
  ];
  var NAME_KEY = 'gigastudio_drop_name_v1';
  var PEER_KEY = 'gigastudio_drop_peer_v1';

  function toast(msg, kind) {
    if (window.STUDIO_API && typeof window.STUDIO_API.toast === 'function') {
      window.STUDIO_API.toast(msg, kind);
    }
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatBytes(bytes) {
    if (!bytes || bytes < 1024) return (bytes || 0) + ' Б';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' КБ';
    if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(2) + ' МБ';
    return (bytes / (1024 * 1024 * 1024)).toFixed(2) + ' ГБ';
  }

  function formatEta(seconds) {
    if (!isFinite(seconds) || seconds < 0) return '—';
    if (seconds < 1) return '< 1 сек';
    if (seconds < 60) return Math.ceil(seconds) + ' сек';
    var m = Math.floor(seconds / 60);
    var s = Math.ceil(seconds % 60);
    return m + ' мин ' + s + ' сек';
  }

  function randomCode(len) {
    var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    var out = '';
    var arr = new Uint8Array(len);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(arr);
    } else {
      for (var i = 0; i < len; i++) arr[i] = Math.floor(Math.random() * 256);
    }
    for (var j = 0; j < len; j++) out += chars.charAt(arr[j] % chars.length);
    return out;
  }

  function detectDevice() {
    var ua = navigator.userAgent || '';
    if (/iPhone|Android.*Mobile|Windows Phone/i.test(ua)) return 'Mobile';
    if (/iPad|Tablet|Android/i.test(ua)) return 'Tablet';
    return 'Desktop';
  }

  function deviceIcon(dev) {
    if (dev === 'Mobile') return '📱';
    if (dev === 'Tablet') return '📲';
    return '💻';
  }

  function getOrCreatePeerId() {
    try {
      var saved = sessionStorage.getItem(PEER_KEY);
      if (saved && /^[a-zA-Z0-9_-]{6,40}$/.test(saved)) return saved;
      var created = 'p_' + randomCode(10).toLowerCase();
      sessionStorage.setItem(PEER_KEY, created);
      return created;
    } catch (_e) {
      return 'p_' + randomCode(10).toLowerCase();
    }
  }

  function getOrCreateName(device) {
    try {
      var saved = localStorage.getItem(NAME_KEY);
      if (saved && saved.trim()) return saved.trim().slice(0, 28);
    } catch (_e) { /* ignore */ }
    var prefix = device === 'Mobile' ? 'Телефон' : (device === 'Tablet' ? 'Планшет' : 'ПК');
    return prefix + '-' + randomCode(3);
  }

  function sanitizeRoom(raw) {
    var clean = String(raw || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 24);
    return clean.length >= 3 ? clean : '';
  }

  var myDevice = detectDevice();
  var myPeerId = getOrCreatePeerId();
  var myName = getOrCreateName(myDevice);
  var params = new URLSearchParams(location.search);
  var currentRoom = sanitizeRoom(params.get('room')) || ('DROP-' + randomCode(4));

  var roomCodeDisplay = document.getElementById('dropRoomCode');
  var sseDot = document.getElementById('dropSseDot');
  var sseLabel = document.getElementById('dropSseLabel');
  var selfLabelEl = document.getElementById('radarSelfLabel');
  var peerOrbitEl = document.getElementById('peerOrbitLayer');
  var peerListEl = document.getElementById('peerList');
  var joinRoomInput = document.getElementById('joinRoomInput');
  var deviceNameInput = document.getElementById('deviceNameInput');
  var autoDownloadToggle = document.getElementById('autoDownloadToggle');
  var sendAllToggle = document.getElementById('sendAllToggle');
  var targetHintEl = document.getElementById('dropTargetHint');
  var transfersListEl = document.getElementById('transfersList');
  var btnClearFinished = document.getElementById('btnClearFinishedTx');
  var pendingTrayEl = document.getElementById('dropPendingTray');

  if (deviceNameInput) deviceNameInput.value = myName;
  if (selfLabelEl) selfLabelEl.textContent = myName + ' (Вы)';

  var eventSource = null;
  var peersMap = {};
  var selectedPeerId = null;
  var transfers = [];
  var pendingHandoffFiles = [];

  function updateRoomUrl() {
    if (roomCodeDisplay) roomCodeDisplay.textContent = currentRoom;
    try {
      var u = new URL(location.href);
      u.searchParams.set('room', currentRoom);
      history.replaceState(null, '', u.pathname + u.search);
    } catch (_e) { /* ignore */ }
  }

  function setSseState(cls, text) {
    if (sseDot) sseDot.className = 'sse-dot' + (cls ? ' ' + cls : '');
    if (sseLabel) sseLabel.textContent = text;
  }

  function triggerDownloadBlob(blob, filename) {
    if (window.STUDIO_API && typeof window.STUDIO_API.downloadBlob === 'function') {
      window.STUDIO_API.downloadBlob(blob, filename);
      return;
    }
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      if (a.parentNode) a.parentNode.removeChild(a);
      URL.revokeObjectURL(url);
    }, 2000);
  }

  function postSignal(toPeerId, payload) {
    return fetch('/api/studio/drop/' + encodeURIComponent(currentRoom) + '/signal', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ fromPeerId: myPeerId, toPeerId: toPeerId, payload: payload })
    }).catch(function () { /* ignore transient */ });
  }

  function closePeerConnection(peerId) {
    var p = peersMap[peerId];
    if (!p) return;
    try { if (p.dc) p.dc.close(); } catch (_e) {}
    try { if (p.pc) p.pc.close(); } catch (_e) {}
    delete peersMap[peerId];
    if (selectedPeerId === peerId) selectedPeerId = null;
  }

  function closeAllPeers() {
    Object.keys(peersMap).forEach(closePeerConnection);
    selectedPeerId = null;
  }

  function ensureSelectedPeer() {
    var ids = Object.keys(peersMap);
    if (!ids.length) { selectedPeerId = null; return; }
    if (!selectedPeerId || !peersMap[selectedPeerId]) {
      var readyId = ids.find(function (id) { return peersMap[id].state === 'ready'; });
      selectedPeerId = readyId || ids[0];
    }
  }

  function renderPeersUi() {
    ensureSelectedPeer();
    var ids = Object.keys(peersMap);

    if (peerOrbitEl) {
      peerOrbitEl.innerHTML = '';
      var count = ids.length;
      ids.forEach(function (id, idx) {
        var p = peersMap[id];
        var angle = -Math.PI / 2 + (idx * 2 * Math.PI) / Math.max(1, count);
        var rx = count <= 4 ? 34 : 38;
        var ry = count <= 4 ? 33 : 37;
        var leftPct = 50 + Math.cos(angle) * rx;
        var topPct = 50 + Math.sin(angle) * ry;

        var node = document.createElement('button');
        node.type = 'button';
        node.className = 'peer-node' + (p.state === 'ready' ? ' ready' : '') + (selectedPeerId === id ? ' selected' : '');
        node.style.left = leftPct.toFixed(1) + '%';
        node.style.top = topPct.toFixed(1) + '%';
        node.innerHTML =
          '<span class="peer-node-orb">' + deviceIcon(p.device) + '</span>' +
          '<span class="peer-node-tag">' + escapeHtml(p.name) + '</span>' +
          '<span class="peer-node-state">' + (p.state === 'ready' ? '🟢 P2P' : (p.state === 'failed' ? '🔴 Ошибка' : '🟡 Коннект')) + '</span>';

        node.addEventListener('click', function () {
          selectedPeerId = id;
          if (sendAllToggle) sendAllToggle.checked = false;
          renderPeersUi();
          toast('Выбран получатель: ' + p.name, 'ok');
        });

        node.addEventListener('dragover', function (e) { e.preventDefault(); selectedPeerId = id; });
        node.addEventListener('drop', function (e) {
          e.preventDefault();
          selectedPeerId = id;
          if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
            enqueueFilesToTargets(Array.prototype.slice.call(e.dataTransfer.files), [id]);
          }
        });

        peerOrbitEl.appendChild(node);
      });
    }

    if (peerListEl) {
      peerListEl.innerHTML = '';
      if (!ids.length) {
        peerListEl.innerHTML =
          '<div style="padding:13px;border-radius:var(--st-radius);border:1px dashed var(--st-line);color:var(--st-muted);font-size:12.5px;text-align:center;">' +
          'Ожидаем устройства в комнате <strong>' + escapeHtml(currentRoom) + '</strong>.<br>' +
          'Откройте ссылку на втором устройстве или отправьте другу!</div>';
      } else {
        ids.forEach(function (id) {
          var p = peersMap[id];
          var row = document.createElement('div');
          row.className = 'peer-row' + (selectedPeerId === id ? ' selected' : '');
          var statusText = p.state === 'ready' ? '🟢 P2P Готов' : (p.state === 'failed' ? '🔴 Переподключить' : '🟡 Сигналинг...');
          var statusCls = p.state === 'ready' ? 'ready' : (p.state === 'failed' ? 'failed' : '');
          row.innerHTML =
            '<div style="display:flex;align-items:center;gap:9px;">' +
            '<span style="font-size:19px;">' + deviceIcon(p.device) + '</span>' +
            '<div><div style="font-weight:700;font-size:13px;">' + escapeHtml(p.name) + '</div>' +
            '<div style="font-family:var(--st-mono);font-size:10.5px;color:var(--st-muted);">' + escapeHtml(p.device) + ' · ID ' + escapeHtml(id.slice(0, 8)) + '</div></div></div>' +
            '<span class="peer-status-pill ' + statusCls + '">' + statusText + '</span>';

          row.addEventListener('click', function () {
            selectedPeerId = id;
            if (p.state === 'failed') {
              reconnectPeer(id);
            } else {
              renderPeersUi();
            }
          });
          peerListEl.appendChild(row);
        });
      }
    }

    if (targetHintEl) {
      var readyCount = ids.filter(function (id) { return peersMap[id].state === 'ready'; }).length;
      if (!ids.length) {
        targetHintEl.textContent = 'Нет подключённых устройств — поделитесь ссылкой на комнату.';
      } else if (sendAllToggle && sendAllToggle.checked) {
        targetHintEl.textContent = 'Отправка всем готовым устройствам (' + readyCount + ' из ' + ids.length + ')';
      } else if (selectedPeerId && peersMap[selectedPeerId]) {
        var sp = peersMap[selectedPeerId];
        targetHintEl.textContent = 'Получатель: ' + sp.name + (sp.state === 'ready' ? ' (прямой P2P-канал открыт)' : ' (устанавливаем соединение...)');
      }
    }
    renderPendingHandoffTray();
  }

  function renderPendingHandoffTray() {
    if (!pendingTrayEl) return;
    if (!pendingHandoffFiles.length) {
      pendingTrayEl.classList.add('td-hidden');
      pendingTrayEl.innerHTML = '';
      return;
    }

    var ids = Object.keys(peersMap);
    var readyIds = ids.filter(function (id) {
      return peersMap[id] && peersMap[id].dc && peersMap[id].dc.readyState === 'open';
    });
    var canSend = readyIds.length > 0;
    var targetLabel = '';
    if (canSend) {
      if (sendAllToggle && sendAllToggle.checked) {
        targetLabel = 'всем (' + readyIds.length + ')';
      } else if (selectedPeerId && peersMap[selectedPeerId] && peersMap[selectedPeerId].dc && peersMap[selectedPeerId].dc.readyState === 'open') {
        targetLabel = peersMap[selectedPeerId].name;
      } else {
        targetLabel = peersMap[readyIds[0]].name;
      }
    }

    pendingTrayEl.classList.remove('td-hidden');
    pendingTrayEl.innerHTML = '';

    var head = document.createElement('div');
    head.className = 'drop-pending-head';
    head.innerHTML =
      '<span>⚡ Файл из GigaStudio готов к P2P-передаче</span>' +
      '<span style="font-family:var(--st-mono);font-size:10.5px;color:' + (canSend ? '#86efac' : '#fde68a') + ';">' +
        (canSend ? ('🟢 Канал открыт → ' + escapeHtml(targetLabel)) : '⏳ Подключите устройство по ссылке комнаты') +
      '</span>';
    pendingTrayEl.appendChild(head);

    pendingHandoffFiles.forEach(function (file, idx) {
      var row = document.createElement('div');
      row.className = 'drop-pending-item';

      var info = document.createElement('div');
      info.innerHTML =
        '<div class="drop-pending-name">📎 ' + escapeHtml(file.name) + '</div>' +
        '<div class="drop-pending-meta">' + formatBytes(file.size) + ' · ' + escapeHtml(file.type || 'application/octet-stream') + '</div>';

      var acts = document.createElement('div');
      acts.className = 'drop-pending-actions';

      var sendBtn = document.createElement('button');
      sendBtn.type = 'button';
      sendBtn.className = 'td-btn td-btn-sm td-btn-primary';
      sendBtn.textContent = canSend ? ('⚡ Отправить → ' + targetLabel) : '⏳ Ждём P2P-канал...';
      sendBtn.disabled = !canSend;
      sendBtn.addEventListener('click', function () {
        var targets = null;
        if (!(sendAllToggle && sendAllToggle.checked)) {
          if (selectedPeerId && peersMap[selectedPeerId] && peersMap[selectedPeerId].dc && peersMap[selectedPeerId].dc.readyState === 'open') {
            targets = [selectedPeerId];
          } else if (readyIds.length) {
            targets = [readyIds[0]];
          }
        }
        enqueueFilesToTargets([file], targets);
        pendingHandoffFiles.splice(idx, 1);
        renderPendingHandoffTray();
      });

      var dlBtn = document.createElement('button');
      dlBtn.type = 'button';
      dlBtn.className = 'td-btn td-btn-sm';
      dlBtn.textContent = '💾';
      dlBtn.title = 'Скачать копию';
      dlBtn.addEventListener('click', function () {
        triggerDownloadBlob(file, file.name);
      });

      var rmBtn = document.createElement('button');
      rmBtn.type = 'button';
      rmBtn.className = 'td-btn td-btn-sm td-btn-danger';
      rmBtn.textContent = '✕';
      rmBtn.title = 'Убрать из очереди';
      rmBtn.addEventListener('click', function () {
        pendingHandoffFiles.splice(idx, 1);
        renderPendingHandoffTray();
      });

      acts.appendChild(sendBtn);
      acts.appendChild(dlBtn);
      acts.appendChild(rmBtn);
      row.appendChild(info);
      row.appendChild(acts);
      pendingTrayEl.appendChild(row);
    });
  }

  function createTransferCard(tx) {
    transfers.unshift(tx);
    if (!transfersListEl) return;
    var empty = transfersListEl.querySelector('.tx-empty');
    if (empty && empty.parentNode) empty.parentNode.removeChild(empty);

    var el = document.createElement('div');
    el.className = 'tx-item';
    el.innerHTML =
      '<div class="tx-head">' +
        '<div style="display:flex;align-items:center;gap:7px;min-width:0;flex:1;">' +
          '<span class="tx-dir ' + (tx.dir === 'in' ? 'in' : 'out') + '">' + (tx.dir === 'in' ? '⬇️ ВХОДЯЩИЙ' : '⬆️ ИСХОДЯЩИЙ') + '</span>' +
          '<span class="tx-title">' + escapeHtml(tx.name) + '</span>' +
        '</div>' +
        '<div class="tx-actions" style="display:flex;gap:5px;"></div>' +
      '</div>' +
      '<div class="tx-bar-track"><div class="tx-bar-fill"></div></div>' +
      '<div class="tx-meta"><span class="tx-progress-txt">Подготовка...</span><span class="tx-speed-txt">0.00 МБ/с · ETA —</span></div>';

    tx.el = el;
    tx.barEl = el.querySelector('.tx-bar-fill');
    tx.progEl = el.querySelector('.tx-progress-txt');
    tx.speedEl = el.querySelector('.tx-speed-txt');
    tx.actionsEl = el.querySelector('.tx-actions');

    if (tx.dir === 'out') {
      var cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'td-btn td-btn-sm td-btn-danger';
      cancelBtn.textContent = '✕ Отмена';
      cancelBtn.addEventListener('click', function () {
        tx.cancelled = true;
        cancelBtn.disabled = true;
      });
      tx.cancelBtn = cancelBtn;
      tx.actionsEl.appendChild(cancelBtn);
    }

    transfersListEl.insertBefore(el, transfersListEl.firstChild);
  }

  function updateTransferCard(tx) {
    if (!tx.el) return;
    var pct = tx.size > 0 ? Math.min(100, (tx.transferred / tx.size) * 100) : 100;
    if (tx.barEl) tx.barEl.style.width = pct.toFixed(1) + '%';
    if (tx.progEl) {
      tx.progEl.textContent =
        tx.peerName + ' · ' + formatBytes(tx.transferred) + ' / ' + formatBytes(tx.size) + ' (' + pct.toFixed(0) + '%)';
    }
    if (tx.speedEl) {
      if (tx.status === 'done') {
        var avg = tx.avgMbPerSec ? tx.avgMbPerSec.toFixed(2) : '0.00';
        tx.speedEl.textContent = '✅ Завершено · ' + avg + ' МБ/с';
      } else if (tx.status === 'error' || tx.status === 'cancelled') {
        tx.speedEl.textContent = tx.errorMsg || 'Отменено';
      } else {
        var speedMb = tx.speedBps / (1024 * 1024);
        var remBytes = Math.max(0, tx.size - tx.transferred);
        var etaSec = tx.speedBps > 100 ? (remBytes / tx.speedBps) : Infinity;
        tx.speedEl.textContent = speedMb.toFixed(2) + ' МБ/с · ETA ' + formatEta(etaSec);
      }
    }
    tx.el.classList.toggle('done', tx.status === 'done');
    tx.el.classList.toggle('error', tx.status === 'error' || tx.status === 'cancelled');
  }

  if (btnClearFinished) {
    btnClearFinished.addEventListener('click', function () {
      transfers = transfers.filter(function (tx) {
        if (tx.status === 'active') return true;
        tx.blob = null;
        if (tx.el && tx.el.parentNode) tx.el.parentNode.removeChild(tx.el);
        return false;
      });
      if (!transfers.length && transfersListEl) {
        transfersListEl.innerHTML =
          '<div class="tx-empty" style="padding:22px 12px;text-align:center;color:var(--st-muted);font-size:12.5px;border:1px dashed var(--st-line);border-radius:var(--st-radius);">' +
          'Здесь появятся активные и завершённые передачи с живой скоростью МБ/с и ETA.</div>';
      }
    });
  }

  // ── WebRTC PeerConnection & DataChannel Setup ──────────────────────────────
  function bindDataChannel(peer, dc) {
    peer.dc = dc;
    dc.binaryType = 'arraybuffer';
    dc.bufferedAmountLowThreshold = BUFFER_LOW_THRESHOLD;

    dc.onopen = function () {
      peer.state = 'ready';
      renderPeersUi();
      toast('P2P-канал открыт: ' + peer.name, 'ok');
      drainSendQueue(peer);
    };

    dc.onclose = function () {
      if (peersMap[peer.peerId] === peer) {
        peer.state = 'connecting';
        renderPeersUi();
      }
    };

    dc.onerror = function () {
      if (peersMap[peer.peerId] === peer) {
        peer.state = 'failed';
        renderPeersUi();
      }
    };

    dc.onmessage = function (ev) {
      if (typeof ev.data === 'string') {
        var msg;
        try { msg = JSON.parse(ev.data); } catch (_e) { return; }
        handleControlMessage(peer, msg);
      } else if (ev.data instanceof ArrayBuffer) {
        handleIncomingChunk(peer, ev.data);
      } else if (ev.data instanceof Blob) {
        ev.data.arrayBuffer().then(function (ab) { handleIncomingChunk(peer, ab); });
      }
    };
  }

  function handleControlMessage(peer, msg) {
    if (!msg || typeof msg.type !== 'string') return;

    if (msg.type === 'file-start') {
      var tx = {
        id: String(msg.transferId || randomCode(8)),
        dir: 'in',
        peerId: peer.peerId,
        peerName: peer.name,
        name: String(msg.name || 'file.bin'),
        mime: String(msg.mime || 'application/octet-stream'),
        size: Number(msg.size) || 0,
        transferred: 0,
        chunks: [],
        chunksBytes: 0,
        compactedBlobs: [],
        startedAt: performance.now(),
        lastTickAt: performance.now(),
        lastTickBytes: 0,
        speedBps: 0,
        status: 'active'
      };
      peer.activeIncoming = tx;
      createTransferCard(tx);
      updateTransferCard(tx);
      return;
    }

    if (msg.type === 'file-cancel') {
      var cur = peer.activeIncoming;
      if (cur && cur.id === msg.transferId) {
        cur.status = 'cancelled';
        cur.errorMsg = 'Отправитель отменил передачу';
        cur.chunks = [];
        cur.compactedBlobs = [];
        peer.activeIncoming = null;
        updateTransferCard(cur);
      }
      return;
    }

    if (msg.type === 'file-end') {
      var inc = peer.activeIncoming;
      if (!inc || inc.id !== msg.transferId) return;
      peer.activeIncoming = null;

      var parts = inc.compactedBlobs.concat(inc.chunks);
      var finalBlob = new Blob(parts, { type: inc.mime });
      inc.chunks = [];
      inc.compactedBlobs = [];
      inc.blob = finalBlob;
      inc.transferred = finalBlob.size || inc.size;
      inc.status = 'done';
      var elapsedSec = Math.max(0.05, (performance.now() - inc.startedAt) / 1000);
      inc.avgMbPerSec = (inc.transferred / (1024 * 1024)) / elapsedSec;
      updateTransferCard(inc);

      if (inc.actionsEl) {
        var saveBtn = document.createElement('button');
        saveBtn.type = 'button';
        saveBtn.className = 'td-btn td-btn-sm td-btn-success';
        saveBtn.textContent = '💾 Скачать (' + formatBytes(finalBlob.size) + ')';
        saveBtn.addEventListener('click', function () {
          triggerDownloadBlob(finalBlob, inc.name);
        });
        inc.actionsEl.appendChild(saveBtn);
      }

      if (autoDownloadToggle && autoDownloadToggle.checked) {
        triggerDownloadBlob(finalBlob, inc.name);
        toast('Файл получен и сохранён: ' + inc.name, 'ok');
      } else {
        toast('Файл получен! Нажмите «Скачать»: ' + inc.name, 'ok');
      }

      try {
        if (peer.dc && peer.dc.readyState === 'open') {
          peer.dc.send(JSON.stringify({ type: 'file-ack', transferId: inc.id, status: 'done' }));
        }
      } catch (_e) { /* ignore */ }
    }
  }

  function handleIncomingChunk(peer, arrayBuffer) {
    var inc = peer.activeIncoming;
    if (!inc || inc.status !== 'active') return;
    inc.chunks.push(arrayBuffer);
    inc.chunksBytes += arrayBuffer.byteLength;
    inc.transferred += arrayBuffer.byteLength;

    if (inc.chunksBytes >= COMPACT_THRESHOLD_BYTES) {
      inc.compactedBlobs.push(new Blob(inc.chunks));
      inc.chunks = [];
      inc.chunksBytes = 0;
    }

    var now = performance.now();
    var dt = (now - inc.lastTickAt) / 1000;
    if (dt >= 0.14 || inc.transferred >= inc.size) {
      var instBps = (inc.transferred - inc.lastTickBytes) / Math.max(0.05, dt);
      inc.speedBps = inc.speedBps ? (inc.speedBps * 0.65 + instBps * 0.35) : instBps;
      inc.lastTickAt = now;
      inc.lastTickBytes = inc.transferred;
      updateTransferCard(inc);
    }
  }

  function createPeerConnection(peerInfo) {
    var existing = peersMap[peerInfo.peerId];
    if (existing) {
      existing.name = peerInfo.name;
      existing.device = peerInfo.device;
      return existing;
    }

    var pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    var peer = {
      peerId: peerInfo.peerId,
      name: peerInfo.name,
      device: peerInfo.device,
      pc: pc,
      dc: null,
      state: 'connecting',
      iceQueue: [],
      sendQueue: [],
      sending: false,
      activeIncoming: null
    };
    peersMap[peerInfo.peerId] = peer;

    pc.onicecandidate = function (ev) {
      if (ev.candidate) {
        postSignal(peer.peerId, { type: 'ice', candidate: ev.candidate.toJSON() });
      }
    };

    pc.oniceconnectionstatechange = function () {
      var st = pc.iceConnectionState;
      if (st === 'failed' || st === 'disconnected') {
        peer.state = 'failed';
        renderPeersUi();
      }
    };

    pc.ondatachannel = function (ev) {
      bindDataChannel(peer, ev.channel);
    };

    var isInitiator = myPeerId < peer.peerId;
    if (isInitiator) {
      var dc = pc.createDataChannel('drop-files', { ordered: true });
      bindDataChannel(peer, dc);
      pc.createOffer().then(function (offer) {
        return pc.setLocalDescription(offer);
      }).then(function () {
        if (pc.localDescription) {
          postSignal(peer.peerId, { type: 'offer', sdp: pc.localDescription.toJSON() });
        }
      }).catch(function () {
        peer.state = 'failed';
        renderPeersUi();
      });
    }

    return peer;
  }

  function reconnectPeer(peerId) {
    var old = peersMap[peerId];
    if (!old) return;
    var info = { peerId: old.peerId, name: old.name, device: old.device };
    closePeerConnection(peerId);
    var fresh = createPeerConnection(info);
    if (myPeerId >= peerId) {
      var dc = fresh.pc.createDataChannel('drop-files', { ordered: true });
      bindDataChannel(fresh, dc);
      fresh.pc.createOffer().then(function (offer) {
        return fresh.pc.setLocalDescription(offer);
      }).then(function () {
        if (fresh.pc.localDescription) {
          postSignal(fresh.peerId, { type: 'offer', sdp: fresh.pc.localDescription.toJSON() });
        }
      }).catch(function () {});
    }
    renderPeersUi();
  }

  function flushIceQueue(peer) {
    if (!peer.pc.remoteDescription) return;
    while (peer.iceQueue.length) {
      var cand = peer.iceQueue.shift();
      peer.pc.addIceCandidate(new RTCIceCandidate(cand)).catch(function () {});
    }
  }

  function handleIncomingSignal(data) {
    var fromId = data.fromPeerId;
    var payload = data.payload;
    if (!fromId || !payload) return;

    var peer = peersMap[fromId];
    if (!peer) {
      peer = createPeerConnection({ peerId: fromId, name: data.fromName || 'Устройство', device: 'Desktop' });
      renderPeersUi();
    }

    if (payload.type === 'offer' && payload.sdp) {
      peer.pc.setRemoteDescription(new RTCSessionDescription(payload.sdp)).then(function () {
        flushIceQueue(peer);
        return peer.pc.createAnswer();
      }).then(function (answer) {
        return peer.pc.setLocalDescription(answer);
      }).then(function () {
        if (peer.pc.localDescription) {
          postSignal(fromId, { type: 'answer', sdp: peer.pc.localDescription.toJSON() });
        }
      }).catch(function () {
        peer.state = 'failed';
        renderPeersUi();
      });
    } else if (payload.type === 'answer' && payload.sdp) {
      peer.pc.setRemoteDescription(new RTCSessionDescription(payload.sdp)).then(function () {
        flushIceQueue(peer);
      }).catch(function () {});
    } else if (payload.type === 'ice' && payload.candidate) {
      if (peer.pc.remoteDescription) {
        peer.pc.addIceCandidate(new RTCIceCandidate(payload.candidate)).catch(function () {});
      } else {
        peer.iceQueue.push(payload.candidate);
      }
    }
  }

  // ── 64 KB Backpressure-Controlled File Streaming ───────────────────────────
  function waitForDrain(dc) {
    return new Promise(function (resolve) {
      if (dc.readyState !== 'open' || dc.bufferedAmount <= BUFFER_LOW_THRESHOLD) {
        resolve();
        return;
      }
      var done = false;
      function finish() {
        if (done) return;
        done = true;
        dc.removeEventListener('bufferedamountlow', finish);
        clearInterval(poll);
        resolve();
      }
      dc.addEventListener('bufferedamountlow', finish);
      var poll = setInterval(function () {
        if (dc.readyState !== 'open' || dc.bufferedAmount <= BUFFER_LOW_THRESHOLD) finish();
      }, 25);
    });
  }

  function sendSingleFile(peer, job) {
    var dc = peer.dc;
    var tx = job.tx;
    var file = job.file;
    if (!dc || dc.readyState !== 'open') {
      tx.status = 'error';
      tx.errorMsg = 'P2P-канал закрыт';
      updateTransferCard(tx);
      return Promise.resolve();
    }

    tx.startedAt = performance.now();
    tx.lastTickAt = tx.startedAt;
    tx.lastTickBytes = 0;

    dc.send(JSON.stringify({
      type: 'file-start',
      transferId: tx.id,
      name: file.name,
      size: file.size,
      mime: file.type || 'application/octet-stream'
    }));

    var offset = 0;

    function pump() {
      if (tx.cancelled) {
        try {
          if (dc.readyState === 'open') dc.send(JSON.stringify({ type: 'file-cancel', transferId: tx.id }));
        } catch (_e) {}
        tx.status = 'cancelled';
        tx.errorMsg = 'Передача отменена';
        updateTransferCard(tx);
        return Promise.resolve();
      }
      if (dc.readyState !== 'open') {
        tx.status = 'error';
        tx.errorMsg = 'Соединение прервано';
        updateTransferCard(tx);
        return Promise.resolve();
      }
      if (offset >= file.size) {
        return waitForDrain(dc).then(function () {
          if (dc.readyState === 'open') {
            dc.send(JSON.stringify({ type: 'file-end', transferId: tx.id, totalBytes: file.size }));
          }
          tx.transferred = file.size;
          tx.status = 'done';
          var sec = Math.max(0.05, (performance.now() - tx.startedAt) / 1000);
          tx.avgMbPerSec = (file.size / (1024 * 1024)) / sec;
          if (tx.cancelBtn) tx.cancelBtn.classList.add('td-hidden');
          updateTransferCard(tx);
          toast('Отправлено: ' + file.name + ' → ' + peer.name, 'ok');
        });
      }

      var drainStep = dc.bufferedAmount >= MAX_BUFFERED_AMOUNT ? waitForDrain(dc) : Promise.resolve();
      return drainStep.then(function () {
        if (tx.cancelled || dc.readyState !== 'open') return pump();
        var slice = file.slice(offset, offset + CHUNK_SIZE);
        return slice.arrayBuffer().then(function (buf) {
          if (tx.cancelled || dc.readyState !== 'open') return pump();
          dc.send(buf);
          offset += buf.byteLength;
          tx.transferred = offset;

          var now = performance.now();
          var dt = (now - tx.lastTickAt) / 1000;
          if (dt >= 0.12 || offset >= file.size) {
            var instBps = (offset - tx.lastTickBytes) / Math.max(0.05, dt);
            tx.speedBps = tx.speedBps ? (tx.speedBps * 0.65 + instBps * 0.35) : instBps;
            tx.lastTickAt = now;
            tx.lastTickBytes = offset;
            updateTransferCard(tx);
          }
          return pump();
        });
      });
    }

    return pump().catch(function (err) {
      tx.status = 'error';
      tx.errorMsg = err && err.message ? err.message : 'Ошибка передачи';
      updateTransferCard(tx);
    });
  }

  function drainSendQueue(peer) {
    if (peer.sending || !peer.sendQueue.length || !peer.dc || peer.dc.readyState !== 'open') return;
    peer.sending = true;
    var job = peer.sendQueue.shift();
    sendSingleFile(peer, job).finally(function () {
      peer.sending = false;
      drainSendQueue(peer);
    });
  }

  function enqueueFilesToTargets(files, explicitPeerIds) {
    if (!files || !files.length) return;
    var targets = explicitPeerIds;
    if (!targets) {
      if (sendAllToggle && sendAllToggle.checked) {
        targets = Object.keys(peersMap).filter(function (id) { return peersMap[id].state === 'ready'; });
      } else if (selectedPeerId && peersMap[selectedPeerId]) {
        targets = [selectedPeerId];
      } else {
        targets = [];
      }
    }
    var readyTargets = targets.filter(function (id) {
      return peersMap[id] && peersMap[id].dc && peersMap[id].dc.readyState === 'open';
    });
    if (!readyTargets.length) {
      toast('Нет готового P2P-получателя. Дождитесь статуса «🟢 P2P Готов».', 'err');
      return;
    }

    readyTargets.forEach(function (peerId) {
      var peer = peersMap[peerId];
      files.forEach(function (file) {
        var tx = {
          id: 'tx_' + randomCode(8),
          dir: 'out',
          peerId: peer.peerId,
          peerName: peer.name,
          name: file.name,
          size: file.size,
          transferred: 0,
          speedBps: 0,
          status: 'active',
          cancelled: false
        };
        createTransferCard(tx);
        updateTransferCard(tx);
        peer.sendQueue.push({ file: file, tx: tx });
      });
      drainSendQueue(peer);
    });
  }

  // ── SSE Connection Lifecycle ───────────────────────────────────────────────
  function connectRoom(roomId) {
    if (eventSource) {
      try { eventSource.close(); } catch (_e) {}
      eventSource = null;
    }
    closeAllPeers();
    currentRoom = roomId;
    updateRoomUrl();
    renderPeersUi();
    setSseState('', 'Подключаемся к ' + currentRoom + '...');

    var url =
      '/api/studio/drop/' + encodeURIComponent(currentRoom) +
      '/events?peerId=' + encodeURIComponent(myPeerId) +
      '&name=' + encodeURIComponent(myName) +
      '&device=' + encodeURIComponent(myDevice);

    eventSource = new EventSource(url);

    eventSource.onopen = function () {
      setSseState('live', 'Сигналинг активен · ' + currentRoom);
    };

    eventSource.onerror = function () {
      setSseState('err', 'Переподключение сигналинга...');
    };

    eventSource.addEventListener('peers', function (ev) {
      var data;
      try { data = JSON.parse(ev.data); } catch (_e) { return; }
      var remoteIds = {};
      (data.peers || []).forEach(function (p) {
        if (p.peerId === myPeerId) return;
        remoteIds[p.peerId] = true;
        createPeerConnection(p);
      });
      Object.keys(peersMap).forEach(function (id) {
        if (!remoteIds[id]) closePeerConnection(id);
      });
      renderPeersUi();
    });

    eventSource.addEventListener('signal', function (ev) {
      var data;
      try { data = JSON.parse(ev.data); } catch (_e) { return; }
      handleIncomingSignal(data);
    });
  }

  // ── UI Event Listeners ─────────────────────────────────────────────────────
  var dropZone = document.getElementById('airDropZone');
  var dropInput = document.getElementById('airDropInput');
  if (dropZone && dropInput) {
    dropZone.addEventListener('click', function () { dropInput.click(); });
    dropInput.addEventListener('change', function () {
      if (dropInput.files && dropInput.files.length) {
        enqueueFilesToTargets(Array.prototype.slice.call(dropInput.files), null);
        dropInput.value = '';
      }
    });
    dropZone.addEventListener('dragover', function (e) { e.preventDefault(); dropZone.classList.add('dragover'); });
    dropZone.addEventListener('dragleave', function () { dropZone.classList.remove('dragover'); });
    dropZone.addEventListener('drop', function (e) {
      e.preventDefault();
      dropZone.classList.remove('dragover');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
        enqueueFilesToTargets(Array.prototype.slice.call(e.dataTransfer.files), null);
      }
    });
  }

  var btnCopyLink = document.getElementById('btnCopyDropLink');
  if (btnCopyLink) {
    btnCopyLink.addEventListener('click', function () {
      var link = location.origin + '/studio/drop?room=' + encodeURIComponent(currentRoom);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(link).then(function () {
          toast('Ссылка скопирована: ' + currentRoom, 'ok');
        }).catch(function () {
          toast('Ссылка: ' + link, 'ok');
        });
      } else {
        var ta = document.createElement('textarea');
        ta.value = link;
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); toast('Ссылка скопирована!', 'ok'); } catch (_e) {}
        document.body.removeChild(ta);
      }
    });
  }

  var btnNewRoom = document.getElementById('btnNewDropRoom');
  if (btnNewRoom) {
    btnNewRoom.addEventListener('click', function () {
      connectRoom('DROP-' + randomCode(4));
      toast('Создана новая комната AirDrop.', 'ok');
    });
  }

  var btnJoinRoom = document.getElementById('btnJoinDropRoom');
  function joinFromInput() {
    var code = sanitizeRoom(joinRoomInput ? joinRoomInput.value : '');
    if (!code) { toast('Введите код комнаты (от 3 символов, например DROP-7X4K).', 'err'); return; }
    if (joinRoomInput) joinRoomInput.value = '';
    connectRoom(code);
    toast('Подключено к комнате ' + code, 'ok');
  }
  if (btnJoinRoom) btnJoinRoom.addEventListener('click', joinFromInput);
  if (joinRoomInput) joinRoomInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') joinFromInput(); });

  var btnApplyName = document.getElementById('btnApplyDeviceName');
  if (btnApplyName && deviceNameInput) {
    btnApplyName.addEventListener('click', function () {
      var clean = deviceNameInput.value.trim().slice(0, 28);
      if (!clean) return;
      myName = clean;
      try { localStorage.setItem(NAME_KEY, myName); } catch (_e) {}
      if (selfLabelEl) selfLabelEl.textContent = myName + ' (Вы)';
      connectRoom(currentRoom);
      toast('Имя устройства обновлено: ' + myName, 'ok');
    });
  }

  if (sendAllToggle) {
    sendAllToggle.addEventListener('change', renderPeersUi);
  }

  window.addEventListener('beforeunload', function () {
    try { if (eventSource) eventSource.close(); } catch (_e) {}
    closeAllPeers();
  });

  function queueHandoffBlob(blob, meta) {
    if (!blob || !(blob instanceof Blob)) return false;
    var m = meta && typeof meta === 'object' ? meta : {};
    var mime = (typeof m.mimeType === 'string' && m.mimeType) || (typeof m.type === 'string' && m.type) || blob.type || 'application/octet-stream';
    var defaultExt = mime.indexOf('png') !== -1 ? 'png' : (mime.indexOf('webm') !== -1 ? 'webm' : (mime.indexOf('mp4') !== -1 ? 'mp4' : 'bin'));
    var rawName = (typeof m.name === 'string' && m.name.trim()) ? m.name.trim() : ('gigastudio-file.' + defaultExt);
    var file = (blob instanceof File && blob.name) ? blob : new File([blob], rawName, { type: mime });
    pendingHandoffFiles.push(file);
    renderPendingHandoffTray();
    toast('⚡ Файл готов к P2P-передаче!', 'ok');
    try {
      var u = new URL(location.href);
      var changed = false;
      if (u.searchParams.has('handoff')) { u.searchParams.delete('handoff'); changed = true; }
      if (u.searchParams.has('from')) { u.searchParams.delete('from'); changed = true; }
      if (changed) history.replaceState(null, '', u.pathname + u.search);
    } catch (_e) { /* ignore */ }
    return true;
  }

  function consumeLegacyThumbDropIdb() {
    return new Promise(function (resolve) {
      if (typeof indexedDB === 'undefined' || !indexedDB) { resolve(null); return; }
      try {
        var req = indexedDB.open('gigastudio_drop_handoff_v1', 1);
        req.onupgradeneeded = function () {
          var db = req.result;
          if (!db.objectStoreNames.contains('pending')) db.createObjectStore('pending');
        };
        req.onerror = function () { resolve(null); };
        req.onsuccess = function () {
          var db = req.result;
          if (!db.objectStoreNames.contains('pending')) {
            try { db.close(); } catch (_e) {}
            resolve(null);
            return;
          }
          try {
            var tx = db.transaction('pending', 'readwrite');
            var store = tx.objectStore('pending');
            var found = null;
            var gReq = store.get('latest');
            gReq.onsuccess = function () {
              found = gReq.result || null;
              if (found) store.delete('latest');
            };
            tx.oncomplete = function () {
              try { db.close(); } catch (_e2) {}
              if (found && found.blob instanceof Blob && (!found.ts || Date.now() - found.ts <= 30 * 60 * 1000)) {
                resolve({ data: found.blob, meta: { name: found.name, type: found.type } });
              } else {
                resolve(null);
              }
            };
            tx.onerror = function () { try { db.close(); } catch (_e3) {} resolve(null); };
          } catch (_e4) {
            try { db.close(); } catch (_e5) {}
            resolve(null);
          }
        };
      } catch (_e6) {
        resolve(null);
      }
    });
  }

  function checkDropHandoff() {
    var primary = (window.STUDIO_HANDOFF && typeof window.STUDIO_HANDOFF.consume === 'function')
      ? Promise.resolve(window.STUDIO_HANDOFF.consume('drop')).catch(function () { return null; })
      : Promise.resolve(null);

    primary.then(function (item) {
      if (item && item.data instanceof Blob) {
        queueHandoffBlob(item.data, item.meta);
        return;
      }
      return consumeLegacyThumbDropIdb().then(function (legacy) {
        if (legacy && legacy.data instanceof Blob) {
          queueHandoffBlob(legacy.data, legacy.meta);
        }
      });
    }).catch(function () {});
  }

  connectRoom(currentRoom);
  checkDropHandoff();
})();`;

function buildDocsBodyHtml(): string {
  return `<div class="docs-root">
  <div class="docs-tabbar">
    <div class="docs-tabs" id="docsTabBar" role="tablist">
      <button type="button" class="docs-tab active" data-tab="pdf" role="tab" aria-selected="true">
        <span>📑 PDF-Мастерская</span>
        <small>Merge · Split · Подпись</small>
      </button>
      <button type="button" class="docs-tab" data-tab="editor" role="tab" aria-selected="false">
        <span>📝 Умный Редактор</span>
        <small>Notion / Docs Lite</small>
      </button>
      <button type="button" class="docs-tab" data-tab="board" role="tab" aria-selected="false">
        <span>📐 Схемы и Диаграммы</span>
        <small>Excalidraw</small>
      </button>
    </div>
    <span style="font-family:var(--st-mono);font-size:11px;color:var(--st-muted);">🔒 100% локально в браузере — файлы никуда не отправляются</span>
  </div>

  <div id="docsScrollWrap" class="docs-scroll">
    <div class="docs-container">
      <!-- ══ TAB 1: PDF WORKBENCH ══ -->
      <section id="panel-pdf" class="td-card">
        <div class="pdf-head">
          <div>
            <strong>📑 PDF-Мастерская</strong>
            <span style="color:var(--st-muted);font-size:12px;margin-left:8px;">Объединение, нарезка, конвертация и подпись прямо на вашем устройстве</span>
          </div>
          <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">
            <span id="pdfEngineBadge" class="pdf-engine-pill">⏳ Загрузка pdf-lib + pdf.js...</span>
            <button type="button" id="btnRetryPdfEngines" class="td-btn td-btn-sm td-hidden">🔄 Повторить</button>
          </div>
        </div>

        <div class="pdf-subtabs">
          <button type="button" class="pdf-subtab active" data-op="merge">🔗 Объединить PDF</button>
          <button type="button" class="pdf-subtab" data-op="pages">✂️ Страницы (Разбить / Удалить / Повернуть)</button>
          <button type="button" class="pdf-subtab" data-op="convert">🖼️ Картинки ↔ PDF</button>
          <button type="button" class="pdf-subtab" data-op="stamp">✍️ Водяной знак &amp; Подпись</button>
        </div>

        <!-- Op 1: Merge -->
        <div id="pdfOp-merge" class="pdf-op-body">
          <div id="mergeDropZone" class="td-dropzone">
            <input id="mergeFileInput" type="file" accept="application/pdf,.pdf" multiple>
            <div class="td-drop-ico">🔗</div>
            <div class="td-drop-title">Перетащите несколько PDF сюда или нажмите для выбора</div>
            <div class="td-drop-hint">Меняйте порядок стрелками ▲ / ▼ и склейте в один файл за 1 клик</div>
          </div>
          <div id="mergeFileList" class="merge-list"></div>
          <div class="pdf-action-bar">
            <span id="mergeSummary" style="font-family:var(--st-mono);font-size:11.5px;color:var(--st-muted);">Добавьте 2 или более PDF-файлов для объединения.</span>
            <div style="display:flex;gap:7px;flex-wrap:wrap;">
              <button type="button" id="btnMergeClear" class="td-btn td-btn-danger" disabled>🗑️ Очистить</button>
              <button type="button" id="btnMergeRun" class="td-btn td-btn-primary" disabled>🔗 Объединить и скачать PDF</button>
            </div>
          </div>
        </div>

        <!-- Op 2: Pages -->
        <div id="pdfOp-pages" class="pdf-op-body td-hidden">
          <div id="pagesDropZone" class="td-dropzone">
            <input id="pagesFileInput" type="file" accept="application/pdf,.pdf">
            <div class="td-drop-ico">✂️</div>
            <div class="td-drop-title">Загрузите PDF — покажем визуальные миниатюры каждой страницы</div>
            <div class="td-drop-hint">Кликайте по страницам: поворот 90°, удаление лишнего или извлечение выбранных в новый PDF</div>
          </div>

          <div id="pagesWorkspace" class="td-hidden">
            <div class="pages-toolbar">
              <div class="pages-group">
                <button type="button" id="btnPagesSelectAll" class="td-btn td-btn-sm">☑️ Все</button>
                <button type="button" id="btnPagesSelectNone" class="td-btn td-btn-sm">⬜ Снять</button>
                <button type="button" id="btnPagesSelectOdd" class="td-btn td-btn-sm">Нечётные</button>
                <button type="button" id="btnPagesSelectEven" class="td-btn td-btn-sm">Чётные</button>
                <button type="button" id="btnPagesRotateAll" class="td-btn td-btn-sm">↻ Все +90°</button>
                <button type="button" id="btnPagesReset" class="td-btn td-btn-sm">↩️ Сброс</button>
              </div>
              <div class="pages-group">
                <input id="pageRangeInput" class="td-input" style="width:142px;" placeholder="Напр. 1-3, 5">
                <button type="button" id="btnPagesApplyRange" class="td-btn td-btn-sm">Применить</button>
              </div>
            </div>
            <div id="pagesStatus" style="font-family:var(--st-mono);font-size:11.5px;color:var(--st-muted);"></div>
            <div id="pagesGrid" class="pages-grid"></div>
            <div class="pdf-action-bar">
              <span style="font-size:12px;color:var(--st-muted);">Клик по миниатюре выделяет страницу для извлечения</span>
              <div style="display:flex;gap:7px;flex-wrap:wrap;">
                <button type="button" id="btnPagesExtract" class="td-btn" disabled>✂️ Извлечь выбранные</button>
                <button type="button" id="btnPagesSaveAll" class="td-btn td-btn-primary" disabled>💾 Сохранить итоговый PDF</button>
              </div>
            </div>
          </div>
        </div>

        <!-- Op 3: Images <-> PDF -->
        <div id="pdfOp-convert" class="pdf-op-body td-hidden">
          <div class="conv-mode-bar">
            <button type="button" class="pdf-subtab conv-mode-btn active" data-conv="img2pdf">🖼️ Картинки → PDF</button>
            <button type="button" class="pdf-subtab conv-mode-btn" data-conv="pdf2img">📸 PDF → HD PNG (2×)</button>
          </div>

          <div id="convImgToPdfPane">
            <div id="imgToPdfDrop" class="td-dropzone">
              <input id="imgToPdfInput" type="file" accept="image/png,image/jpeg,image/webp" multiple>
              <div class="td-drop-ico">🖼️</div>
              <div class="td-drop-title">Перетащите PNG / JPG / WebP изображения</div>
              <div class="td-drop-hint">Соберём аккуратный PDF формата A4 или точный Auto-Fit под размер каждого кадра</div>
            </div>
            <div id="convImgGrid" class="img-grid"></div>
            <div class="pdf-action-bar">
              <div style="display:flex;gap:7px;flex-wrap:wrap;align-items:center;">
                <select id="imgPdfLayout" class="td-select">
                  <option value="a4-portrait">📄 A4 Портрет</option>
                  <option value="a4-landscape">🖼️ A4 Альбомная</option>
                  <option value="auto">📐 Auto-Fit (под картинку)</option>
                </select>
                <select id="imgPdfMargin" class="td-select">
                  <option value="0">Поля: 0 мм</option>
                  <option value="24" selected>Поля: 10 мм</option>
                  <option value="48">Поля: 20 мм</option>
                </select>
              </div>
              <div style="display:flex;gap:7px;flex-wrap:wrap;">
                <button type="button" id="btnImgToPdfClear" class="td-btn td-btn-danger" disabled>🗑️ Очистить</button>
                <button type="button" id="btnImgToPdfRun" class="td-btn td-btn-primary" disabled>📑 Собрать и скачать PDF</button>
              </div>
            </div>
          </div>

          <div id="convPdfToImgPane" class="td-hidden">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:9px;flex-wrap:wrap;margin-bottom:10px;">
              <label style="font-size:12.5px;color:var(--st-muted);display:flex;align-items:center;gap:8px;">
                Качество рендера:
                <select id="pdfToImgScale" class="td-select">
                  <option value="1.5">1.5× Стандарт</option>
                  <option value="2" selected>2× HD (рекомендуется)</option>
                  <option value="3">3× Ультра 4K</option>
                </select>
              </label>
              <button type="button" id="btnDownloadAllPngs" class="td-btn td-btn-primary" disabled>⬇️ Скачать все PNG</button>
            </div>
            <div id="pdfToImgDrop" class="td-dropzone">
              <input id="pdfToImgInput" type="file" accept="application/pdf,.pdf">
              <div class="td-drop-ico">📸</div>
              <div class="td-drop-title">Загрузите PDF для экспорта страниц в HD PNG</div>
              <div class="td-drop-hint">Каждая страница рендерится локально через pdf.js в высоком разрешении</div>
            </div>
            <div id="pdfToImgStatus" style="margin-top:9px;font-family:var(--st-mono);font-size:11.5px;color:var(--st-muted);"></div>
            <div id="pdfToImgGrid" class="img-grid"></div>
          </div>
        </div>

        <!-- Op 4: Watermark & Signature -->
        <div id="pdfOp-stamp" class="pdf-op-body td-hidden">
          <div id="stampDropZone" class="td-dropzone">
            <input id="stampFileInput" type="file" accept="application/pdf,.pdf">
            <div class="td-drop-ico">✍️</div>
            <div class="td-drop-title">Загрузите PDF для водяного знака или рукописной подписи</div>
            <div class="td-drop-hint">Живое превью на странице + полная поддержка кириллицы и плавной подписи мышью / пальцем</div>
          </div>

          <div id="stampWorkspace" class="stamp-layout td-hidden">
            <div class="stamp-panel">
              <div class="stamp-sec-title">
                <span>💧 Диагональный водяной знак</span>
                <label class="td-toggle"><input id="wmEnable" type="checkbox" checked> Вкл</label>
              </div>
              <input id="wmText" class="td-input" value="КОНФИДЕНЦИАЛЬНО" placeholder="Текст водяного знака">
              <div class="field-grid">
                <label class="field">Размер шрифта <input id="wmSize" type="range" min="22" max="110" value="54"></label>
                <label class="field">Прозрачность (%) <input id="wmOpacity" type="range" min="6" max="80" value="22"></label>
                <label class="field">Угол поворота <input id="wmAngle" type="range" min="-65" max="65" value="-35"></label>
                <label class="field">Цвет текста <input id="wmColor" type="color" value="#ef4444" style="width:100%;height:30px;border-radius:6px;border:1px solid var(--st-line);background:transparent;"></label>
              </div>

              <hr style="border:0;border-top:1px solid var(--st-line);margin:2px 0;">

              <div class="stamp-sec-title">
                <span>✍️ Рукописная подпись</span>
                <label class="td-toggle"><input id="sigEnable" type="checkbox" checked> Вкл</label>
              </div>
              <div class="sig-pad-wrap">
                <canvas id="sigPadCanvas"></canvas>
              </div>
              <div style="display:flex;align-items:center;justify-content:space-between;gap:7px;flex-wrap:wrap;">
                <div class="sig-colors">
                  <button type="button" class="sig-color-btn active" data-color="#0f172a" style="background:#0f172a;" title="Чёрные чернила"></button>
                  <button type="button" class="sig-color-btn" data-color="#1d4ed8" style="background:#1d4ed8;" title="Синяя ручка"></button>
                  <button type="button" class="sig-color-btn" data-color="#dc2626" style="background:#dc2626;" title="Красная печать"></button>
                  <input id="sigWidth" type="range" min="1.5" max="7" step="0.5" value="3" style="width:82px;accent-color:var(--st-accent);" title="Толщина пера">
                </div>
                <div style="display:flex;gap:5px;">
                  <button type="button" id="btnSigUndo" class="td-btn td-btn-sm">↩️ Штрих</button>
                  <button type="button" id="btnSigClear" class="td-btn td-btn-sm td-btn-danger">🧹 Очистить</button>
                </div>
              </div>

              <div class="field-grid">
                <label class="field">Позиция подписи
                  <select id="sigPosition" class="td-select">
                    <option value="br" selected>Снизу справа</option>
                    <option value="bc">Снизу по центру</option>
                    <option value="bl">Снизу слева</option>
                    <option value="center">По центру</option>
                    <option value="custom">Точка клика на превью</option>
                  </select>
                </label>
                <label class="field">Размер подписи <input id="sigScale" type="range" min="14" max="50" value="26"></label>
              </div>

              <label class="field">Применить к страницам
                <select id="stampTargetPages" class="td-select">
                  <option value="current">Только текущая страница превью</option>
                  <option value="all" selected>Все страницы PDF</option>
                  <option value="first">Только 1-я страница</option>
                  <option value="last">Только последняя страница</option>
                </select>
              </label>

              <button type="button" id="btnStampApply" class="td-btn td-btn-primary">✅ Применить и скачать PDF</button>
            </div>

            <div class="stamp-preview-box">
              <div style="display:flex;align-items:center;justify-content:space-between;width:100%;margin-bottom:9px;gap:8px;flex-wrap:wrap;">
                <span style="font-size:11.5px;color:var(--st-muted);">💡 Кликните в любое место страницы, чтобы поставить подпись туда</span>
                <div style="display:flex;align-items:center;gap:5px;">
                  <button type="button" id="btnStampPrev" class="td-btn td-btn-sm">◀</button>
                  <span id="stampPageLabel" style="font-family:var(--st-mono);font-size:11.5px;">Стр. 1 / 1</span>
                  <button type="button" id="btnStampNext" class="td-btn td-btn-sm">▶</button>
                </div>
              </div>
              <div class="stamp-canvas-stage">
                <canvas id="stampPreviewCanvas"></canvas>
                <canvas id="stampOverlayCanvas"></canvas>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- ══ TAB 2: SMART DOCUMENT EDITOR ══ -->
      <section id="panel-editor" class="td-card td-hidden">
        <div class="editor-top">
          <input id="docTitleInput" class="editor-title-input" placeholder="Название документа..." value="План проекта — Запуск GigaStudio v1">
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" id="btnExpPdf" class="td-btn td-btn-primary td-btn-sm">🖨️ Сохранить в PDF</button>
            <button type="button" id="btnExpDoc" class="td-btn td-btn-sm">📘 Скачать .DOC (Word)</button>
            <button type="button" id="btnExpHtml" class="td-btn td-btn-sm">🌐 Скачать .HTML</button>
            <button type="button" id="btnExpMd" class="td-btn td-btn-sm">📝 Скачать .MD</button>
          </div>
        </div>

        <div class="editor-templates">
          <span style="font-size:11.5px;color:var(--st-muted);font-weight:600;margin-right:3px;">Шаблоны:</span>
          <button type="button" class="td-btn td-btn-sm tpl-btn" data-tpl="resume">📄 Резюме</button>
          <button type="button" class="td-btn td-btn-sm tpl-btn" data-tpl="report">📊 Рабочий отчёт</button>
          <button type="button" class="td-btn td-btn-sm tpl-btn" data-tpl="notes">📚 Конспект / Заметки</button>
          <button type="button" class="td-btn td-btn-sm tpl-btn" data-tpl="spec">🚀 План проекта / Спека</button>
        </div>

        <div class="editor-toolbar">
          <div class="fmt-group">
            <button type="button" class="fmt-btn" data-fmt="h1" title="Заголовок 1">H1</button>
            <button type="button" class="fmt-btn" data-fmt="h2" title="Заголовок 2">H2</button>
            <button type="button" class="fmt-btn" data-fmt="bold" title="Жирный (Ctrl+B)">B</button>
            <button type="button" class="fmt-btn" data-fmt="italic" title="Курсив (Ctrl+I)"><i>I</i></button>
            <button type="button" class="fmt-btn" data-fmt="ul" title="Список">• List</button>
            <button type="button" class="fmt-btn" data-fmt="task" title="Чеклист">☑ Task</button>
            <button type="button" class="fmt-btn" data-fmt="quote" title="Цитата">❝ Quote</button>
            <button type="button" class="fmt-btn" data-fmt="code" title="Код">&lt;/&gt; Code</button>
            <button type="button" class="fmt-btn" data-fmt="table" title="Таблица">⊞ Table</button>
            <button type="button" class="fmt-btn" data-fmt="hr" title="Разделитель">― HR</button>
            <button type="button" class="fmt-btn" data-fmt="link" title="Ссылка">🔗 Link</button>
          </div>
          <div class="fmt-group">
            <button type="button" class="pdf-subtab view-mode-btn active" data-mode="split">◫ Сплит</button>
            <button type="button" class="pdf-subtab view-mode-btn" data-mode="edit">✏️ Текст</button>
            <button type="button" class="pdf-subtab view-mode-btn" data-mode="preview">👁️ Лист</button>
          </div>
        </div>

        <div class="editor-ai-bar" id="docAiBar">
          <div class="ai-bar-left">
            <span class="ai-bar-label">✨ AI-Помощник (0 ключей)</span>
            <button type="button" class="ai-assist-btn" data-ai-mode="improve" title="Улучшить стиль и читаемость">✨ Улучшить</button>
            <button type="button" class="ai-assist-btn" data-ai-mode="shorten" title="Сократить без потери смысла">✂️ Сократить</button>
            <button type="button" class="ai-assist-btn" data-ai-mode="fix_grammar" title="Исправить орфографию и пунктуацию">✅ Ошибки</button>
            <button type="button" class="ai-assist-btn" data-ai-mode="translate_en" title="Перевести на английский">🇬🇧 EN</button>
            <button type="button" class="ai-assist-btn" data-ai-mode="translate_ru" title="Перевести на русский">🇷🇺 RU</button>
            <button type="button" class="ai-assist-btn" data-ai-mode="outline" title="Составить структурированный план">📋 План</button>
          </div>
          <div class="ai-bar-right">
            <span id="docAiStatus" class="ai-bar-status"></span>
            <button type="button" id="btnDocAiUndo" class="td-btn td-btn-sm td-hidden" title="Отменить последнее изменение AI">↩️ Отменить</button>
          </div>
        </div>

        <div id="editorSplit" class="editor-split">
          <div class="editor-write-pane">
            <textarea id="docMarkdownInput" spellcheck="true" placeholder="Пишите текст в Markdown..."></textarea>
          </div>
          <div class="editor-preview-pane">
            <article id="docPreviewSheet" class="paper-sheet"></article>
          </div>
        </div>

        <div class="editor-statusbar">
          <span id="docStats">Слов: 0 · Символов: 0 · Чтение: ~1 мин</span>
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <span id="docSavedAt">💾 Автосохранение в localStorage активно</span>
            <button type="button" id="btnClearDoc" class="td-btn td-btn-sm td-btn-danger">🗑️ Очистить</button>
          </div>
        </div>
      </section>
    </div>
  </div>

  <!-- ══ TAB 3: FULL-HEIGHT EXCALIDRAW BOARD ══ -->
  <section id="panel-board" class="docs-board-panel td-hidden">
    <div class="board-bar">
      <div>
        <strong>📐 Схемы и Диаграммы (Excalidraw)</strong>
        <span style="color:var(--st-muted);font-size:12px;margin-left:8px;">Бесконечный холст для блок-схем, архитектуры и визуальных заметок</span>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;">
        <button type="button" id="btnFullscreenBoard" class="td-btn td-btn-sm">⛶ На весь экран</button>
        <button type="button" id="btnReloadBoard" class="td-btn td-btn-sm">🔄 Перезагрузить</button>
        <a class="td-btn td-btn-sm" href="https://excalidraw.com" target="_blank" rel="noopener noreferrer">↗ Открыть отдельно</a>
      </div>
    </div>
    <div id="excalidrawHost" class="board-frame-wrap">
      <div class="board-placeholder">⏳ Загружаем холст Excalidraw...</div>
    </div>
  </section>
</div>`;
}

function buildDropBodyHtml(): string {
  return `<div class="drop-root">
  <div class="drop-container">
    <section class="td-card drop-room-bar">
      <div class="drop-room-left">
        <span class="room-code-badge">
          <span id="dropSseDot" class="sse-dot"></span>
          <span id="dropRoomCode">DROP-....</span>
        </span>
        <button type="button" id="btnCopyDropLink" class="td-btn td-btn-primary td-btn-sm">🔗 Скопировать ссылку</button>
        <button type="button" id="btnNewDropRoom" class="td-btn td-btn-sm">🎲 Новая комната</button>
        <span id="dropSseLabel" style="font-family:var(--st-mono);font-size:11.5px;color:var(--st-muted);">Подключаемся...</span>
      </div>
      <div class="drop-room-right">
        <input id="deviceNameInput" class="td-input" style="width:140px;" maxlength="28" placeholder="Имя устройства">
        <button type="button" id="btnApplyDeviceName" class="td-btn td-btn-sm">✏️ Имя</button>
        <input id="joinRoomInput" class="td-input" style="width:146px;text-transform:uppercase;font-family:var(--st-mono);" maxlength="24" placeholder="Код: DROP-7X4K">
        <button type="button" id="btnJoinDropRoom" class="td-btn td-btn-sm">Войти</button>
      </div>
    </section>

    <div class="drop-grid">
      <section class="td-card radar-card">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <strong>📡 Радар P2P устройств</strong>
          <span style="font-family:var(--st-mono);font-size:11px;color:var(--st-muted);">WebRTC DTLS · STUN Google + Cloudflare</span>
        </div>

        <div class="radar-stage" aria-label="Радар P2P устройств">
          <div class="radar-ring r1"></div>
          <div class="radar-ring r2"></div>
          <div class="radar-ring r3"></div>
          <div class="radar-pulse"></div>
          <div class="radar-pulse p2"></div>
          <div class="radar-sweep"></div>
          <div class="radar-self">
            <div class="radar-self-orb">📡</div>
            <span id="radarSelfLabel" class="radar-self-label">Вы</span>
          </div>
          <div id="peerOrbitLayer" class="peer-orbit-layer"></div>
        </div>

        <div style="font-size:12px;font-weight:700;color:var(--st-muted);">Подключённые устройства (кликните для выбора или перетащите файл на узел):</div>
        <div id="peerList" class="peer-list"></div>
      </section>

      <section class="td-card transfer-card">
        <div class="zero-server-banner">
          <span>🔐</span>
          <span><strong>0 байт на сервере:</strong> прямая потоковая передача чанками 64 КБ с контролем буфера напрямую в браузер друга (50 МБ, 1 ГБ, 10 ГБ+).</span>
        </div>

        <div id="dropPendingTray" class="drop-pending-tray td-hidden"></div>

        <div id="airDropZone" class="td-dropzone">
          <input id="airDropInput" type="file" multiple>
          <div class="td-drop-ico">⚡</div>
          <div class="td-drop-title">Перетащите ЛЮБЫЕ файлы сюда или нажмите для выбора</div>
          <div id="dropTargetHint" class="td-drop-hint">Подключите второе устройство по ссылке комнаты</div>
        </div>

        <div class="transfer-opts">
          <label class="td-toggle">
            <input id="sendAllToggle" type="checkbox">
            <span>Отправлять всем в комнате</span>
          </label>
          <label class="td-toggle">
            <input id="autoDownloadToggle" type="checkbox">
            <span>⚡ Автосохранение входящих</span>
          </label>
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <strong style="font-size:13.5px;">📦 Передачи файлов</strong>
          <div style="display:flex;align-items:center;gap:8px;">
            <span style="font-family:var(--st-mono);font-size:11px;color:var(--st-muted);">64 КБ чанки · E2E DTLS</span>
            <button type="button" id="btnClearFinishedTx" class="td-btn td-btn-sm">🧹 Очистить</button>
          </div>
        </div>

        <div id="transfersList" class="transfers-list">
          <div class="tx-empty" style="padding:22px 12px;text-align:center;color:var(--st-muted);font-size:12.5px;border:1px dashed var(--st-line);border-radius:var(--st-radius);">
            Здесь появятся активные и завершённые передачи с живой скоростью МБ/с и ETA.
          </div>
        </div>
      </section>
    </div>
  </div>
</div>`;
}

export function renderStudioDocsPage(options?: RenderStudioToolOptions): string {
  return renderStudioPage({
    activeTool: 'docs',
    title: 'PDF-Мастерская, Умный Редактор и Схемы',
    subtitle:
      'Локальная обработка PDF (Merge, Split/Rotate, Картинки ↔ PDF, Водяной знак и Подпись), умный редактор с экспортом в PDF/Word/HTML/MD и схемы Excalidraw.',
    bodyHtml: buildDocsBodyHtml(),
    extraCss: STUDIO_DOCS_CSS,
    clientScript: STUDIO_DOCS_CLIENT_SCRIPT,
    publicBaseUrl: options?.publicBaseUrl ?? null,
  });
}

export function renderStudioDropPage(options?: RenderStudioToolOptions): string {
  return renderStudioPage({
    activeTool: 'drop',
    title: '⚡ Squad P2P AirDrop — Передача файлов без лимитов',
    subtitle:
      'Прямая шифрованная передача файлов любого размера браузер-в-браузер через WebRTC DataChannel. 0 байт на сервере.',
    bodyHtml: buildDropBodyHtml(),
    extraCss: STUDIO_DROP_CSS,
    clientScript: STUDIO_DROP_CLIENT_SCRIPT,
    publicBaseUrl: options?.publicBaseUrl ?? null,
  });
}
