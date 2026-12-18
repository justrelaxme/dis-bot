import { studioIcon } from './studio-icons.js';
import { renderStudioPage } from './studio-shell.js';

export interface RenderStudioToolOptions {
  publicBaseUrl?: string | null;
}

const LOCAL_ICON_PATHS = {
  cursor: '<path d="M5 3l14 7.2-6.2 1.8L10.2 19 5 3z"/>',
  rect: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/>',
  diamond: '<polygon points="12,3 21,12 12,21 3,12"/>',
  circle: '<ellipse cx="12" cy="12" rx="9" ry="7"/>',
  arrowUpRight: '<path d="M6 18L18 6"/><path d="M9 6h9v9"/>',
  line: '<path d="M5 19L19 5"/>',
  eraser: '<path d="M20 20H9l-5-5 10-10 7 7-7 7"/><path d="M9 11l6 6"/>',
  moon: '<path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z"/>',
  zoomIn: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.8-3.8"/><path d="M11 8v6"/><path d="M8 11h6"/>',
  zoomOut: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.8-3.8"/><path d="M8 11h6"/>',
  refresh: '<path d="M21 12a9 9 0 0 1-15.4 6.4L3 16"/><path d="M3 12a9 9 0 0 1 15.4-6.4L21 8"/><path d="M3 20v-4h4"/><path d="M21 4v4h-4"/>',
  printer: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 14h12v7H6z"/>',
  fileCode: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M10 13l-2 2 2 2"/><path d="M14 13l2 2-2 2"/>',
  droplet: '<path d="M12 2.7l5.7 6.8a7.5 7.5 0 1 1-11.4 0L12 2.7z"/>',
  eye: '<path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>',
  broadcast: '<circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none"/><path d="M8.5 8.5a5 5 0 0 0 0 7"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M5.6 5.6a9 9 0 0 0 0 12.8"/><path d="M18.4 5.6a9 9 0 0 1 0 12.8"/>',
  diagram: '<rect x="3" y="4" width="6.5" height="5.5" rx="1.5"/><rect x="14.5" y="14.5" width="6.5" height="5.5" rx="1.5"/><path d="M9.5 6.8h4a2 2 0 0 1 2 2v5.7"/><path d="M13 12.2l2.5 2.3 2.5-2.3"/>',
  square: '<rect x="4" y="4" width="16" height="16" rx="2.5"/>',
  checkSquare: '<rect x="4" y="4" width="16" height="16" rx="2.5"/><path d="M8.5 12.2l2.4 2.4 4.8-5.2"/>',
  table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18"/><path d="M3 15h18"/><path d="M9 10v10"/><path d="M15 10v10"/>',
  quote: '<path d="M10 11H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h4v6zm0 0v2a4 4 0 0 1-4 4"/><path d="M20 11h-4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h4v6zm0 0v2a4 4 0 0 1-4 4"/>',
} as const;

type LocalIconName = keyof typeof LOCAL_ICON_PATHS;

function localIcon(name: LocalIconName, size = 15, extraClass = ''): string {
  const cls = extraClass ? ` class="st-ico ${extraClass}"` : ' class="st-ico"';
  return `<svg${cls} width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${LOCAL_ICON_PATHS[name]}</svg>`;
}

const SHARED_TOOL_CSS = `
.st-ico { flex-shrink: 0; vertical-align: middle; }

.td-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  padding: 6px 12px; border-radius: var(--st-radius-sm); cursor: pointer;
  border: 1px solid var(--st-line-hi);
  background: var(--st-panel-2); color: var(--st-ink);
  font-size: 12px; font-weight: 600; white-space: nowrap;
  transition: background 0.14s, border-color 0.14s, color 0.14s, transform 0.08s;
}
.td-btn:hover:not(:disabled) {
  background: var(--st-panel-3); border-color: var(--st-accent);
}
.td-btn:active:not(:disabled) { transform: translateY(1px); }
.td-btn:disabled { opacity: 0.42; cursor: not-allowed; }
.td-btn-primary {
  background: var(--st-accent); border-color: var(--st-accent);
  color: var(--st-accent-ink); font-weight: 700;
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
  background: rgba(239, 68, 68, 0.12); border-color: rgba(239, 68, 68, 0.35); color: #fca5a5;
}
.td-btn-danger:hover:not(:disabled) {
  background: rgba(239, 68, 68, 0.22); border-color: #ef4444; color: #fecaca;
}
.td-btn-ghost {
  background: transparent; border-color: var(--st-line); color: var(--st-muted);
}
.td-btn-ghost:hover:not(:disabled) {
  background: var(--st-panel-2); border-color: var(--st-line-hi); color: var(--st-ink);
}
.td-btn-sm { padding: 4px 9px; font-size: 11.5px; border-radius: var(--st-radius-sm); }
.td-btn-icon { width: 28px; height: 28px; padding: 0; }

.td-input, .td-select {
  background: var(--st-bg);
  border: 1px solid var(--st-line-hi);
  border-radius: var(--st-radius-sm);
  padding: 5px 9px; color: var(--st-ink); font-size: 12px;
  outline: none; transition: border-color 0.14s, box-shadow 0.14s;
}
.td-input:focus, .td-select:focus {
  border-color: var(--st-accent);
  box-shadow: 0 0 0 2px var(--st-accent-soft);
}

.td-dropzone {
  position: relative;
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 7px;
  padding: 20px 16px; border-radius: var(--st-radius); text-align: center; cursor: pointer;
  border: 1px dashed var(--st-accent-border);
  background: linear-gradient(180deg, color-mix(in srgb, var(--st-accent) 7%, transparent), rgba(11, 12, 15, 0.4));
  transition: border-color 0.15s, background 0.15s;
}
.td-dropzone:hover, .td-dropzone.dragover {
  border-color: var(--st-accent);
  background: linear-gradient(180deg, color-mix(in srgb, var(--st-accent) 16%, transparent), rgba(16, 20, 28, 0.65));
}
.td-dropzone input[type="file"] { display: none; }
.td-drop-ico {
  width: 38px; height: 38px; border-radius: 999px;
  display: inline-flex; align-items: center; justify-content: center;
  background: var(--st-accent-soft); border: 1px solid var(--st-accent-border);
  color: var(--st-accent);
}
.td-drop-title { font-weight: 600; font-size: 13px; color: var(--st-ink); }
.td-drop-hint { font-size: 11.5px; color: var(--st-muted); }

.td-toggle {
  display: inline-flex; align-items: center; gap: 6px; cursor: pointer;
  font-size: 12px; font-weight: 500; color: var(--st-ink); user-select: none;
}
.td-toggle input { width: 14px; height: 14px; accent-color: var(--st-accent); cursor: pointer; }
.td-kbd {
  display: inline-flex; align-items: center; justify-content: center;
  padding: 1px 5px; border-radius: 4px;
  border: 1px solid var(--st-line-hi); background: rgba(255, 255, 255, 0.05);
  font-family: var(--st-mono); font-size: 10px; font-weight: 600; color: var(--st-muted);
}
.td-hidden { display: none !important; }
`;

const STUDIO_DOCS_CSS = `${SHARED_TOOL_CSS}
.docs-root {
  flex: 1 1 auto; min-height: 0;
  display: flex; flex-direction: column; overflow: hidden;
  background: var(--st-bg);
}

/* ── Compact Flat Header Tab Strip ── */
.docs-tabbar {
  flex: 0 0 42px; height: 42px;
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  padding: 0 14px;
  background: var(--st-panel); border-bottom: 1px solid var(--st-line);
}
.docs-tabs { display: flex; align-items: stretch; gap: 2px; height: 100%; }
.docs-tab {
  position: relative;
  display: inline-flex; align-items: center; gap: 7px;
  padding: 0 14px; height: 100%; cursor: pointer;
  border: 0; background: transparent;
  color: var(--st-muted); font-size: 12.5px; font-weight: 600;
  transition: color 0.14s, background 0.14s;
}
.docs-tab:hover { color: var(--st-ink); background: rgba(255, 255, 255, 0.03); }
.docs-tab.active {
  color: var(--st-ink);
  background: linear-gradient(180deg, transparent, color-mix(in srgb, var(--st-accent) 10%, transparent));
}
.docs-tab.active::after {
  content: ''; position: absolute; left: 8px; right: 8px; bottom: 0; height: 2px;
  border-radius: 2px 2px 0 0; background: var(--st-accent);
}
.docs-tab small {
  font-family: var(--st-mono); font-size: 10px; color: var(--st-muted); font-weight: 500;
}
.docs-tab.active small { color: color-mix(in srgb, var(--st-accent) 85%, #fff); }
.docs-tabbar-right { display: flex; align-items: center; gap: 8px; }
.pdf-engine-pill {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 3px 9px; border-radius: 999px;
  font-family: var(--st-mono); font-size: 10.5px; font-weight: 500;
  background: var(--st-panel-2); border: 1px solid var(--st-line); color: var(--st-muted);
}
.pdf-engine-dot {
  width: 6px; height: 6px; border-radius: 50%; background: var(--st-warn); flex-shrink: 0;
}
.pdf-engine-pill.ready { color: var(--st-ink); border-color: var(--st-line-hi); }
.pdf-engine-pill.ready .pdf-engine-dot { background: var(--st-ok); }
.pdf-engine-pill.error {
  background: rgba(239, 68, 68, 0.12); border-color: rgba(239, 68, 68, 0.4); color: #fecaca;
}
.pdf-engine-pill.error .pdf-engine-dot { background: var(--st-danger); }

/* ── Tab 1: Flat Darkroom Split PDF Workbench ── */
.pdf-workspace {
  flex: 1 1 auto; min-height: 0;
  display: flex; overflow: hidden;
  background: var(--st-bg);
}
.pdf-rail {
  flex: 0 0 228px; width: 228px;
  display: flex; flex-direction: column; justify-content: space-between;
  padding: 12px 10px;
  background: var(--st-panel); border-right: 1px solid var(--st-line);
  overflow-y: auto;
}
.pdf-rail-head {
  padding: 2px 8px 10px;
  font-size: 10.5px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase;
  color: var(--st-muted);
}
.pdf-subtabs { display: flex; flex-direction: column; gap: 4px; }
.pdf-subtab {
  display: flex; align-items: flex-start; gap: 9px; text-align: left;
  padding: 9px 10px; border-radius: var(--st-radius-sm); cursor: pointer;
  border: 1px solid transparent; background: transparent;
  color: var(--st-muted); font-size: 12px; font-weight: 600;
  transition: background 0.14s, border-color 0.14s, color 0.14s;
}
.pdf-subtab:hover { color: var(--st-ink); background: rgba(255, 255, 255, 0.03); }
.pdf-subtab.active {
  background: var(--st-accent-soft); border-color: var(--st-accent-border); color: var(--st-ink);
}
.pdf-subtab .st-ico { margin-top: 1px; color: var(--st-muted); }
.pdf-subtab.active .st-ico { color: var(--st-accent); }
.pdf-subtab-meta { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.pdf-subtab-sub { font-size: 10.5px; font-weight: 400; color: var(--st-muted); }
.pdf-rail-foot {
  margin-top: 14px; padding-top: 10px; border-top: 1px solid var(--st-line);
  display: flex; flex-direction: column; gap: 6px;
  font-family: var(--st-mono); font-size: 10.5px; color: var(--st-muted);
}

.pdf-stage {
  flex: 1 1 auto; min-width: 0; min-height: 0;
  overflow-y: auto; padding: 20px 24px 32px;
}
.pdf-stage-inner { max-width: 1040px; margin: 0 auto; }
.pdf-stage .td-dropzone { padding: 26px 20px; }
.pdf-op-head {
  display: flex; align-items: baseline; justify-content: space-between; gap: 10px; flex-wrap: wrap;
  margin-bottom: 14px; padding-bottom: 10px; border-bottom: 1px solid var(--st-line);
}
.pdf-op-title { font-size: 14px; font-weight: 700; color: var(--st-ink); display: inline-flex; align-items: center; gap: 7px; }
.pdf-op-desc { font-size: 12px; color: var(--st-muted); }

/* ── Minimal 3-Step Empty-State PDF Workflow Strip ── */
.pdf-workflow-strip {
  margin-top: 16px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: stretch;
  gap: 10px;
}
.pdf-wf-step {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 13px 14px;
  border-radius: var(--st-radius);
  background: var(--st-panel);
  border: 1px solid var(--st-line);
}
.pdf-wf-ico {
  width: 30px;
  height: 30px;
  flex-shrink: 0;
  border-radius: var(--st-radius-sm);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--st-accent-soft);
  border: 1px solid var(--st-accent-border);
  color: var(--st-accent);
}
.pdf-wf-body {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}
.pdf-wf-title {
  font-size: 12px;
  font-weight: 600;
  color: var(--st-ink);
  line-height: 1.3;
}
.pdf-wf-sub {
  font-size: 11px;
  color: var(--st-muted);
  line-height: 1.4;
}
.pdf-wf-arrow {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--st-muted);
  opacity: 0.65;
}
@media (max-width: 780px) {
  .pdf-workflow-strip {
    grid-template-columns: 1fr;
    gap: 8px;
  }
  .pdf-wf-arrow {
    display: none;
  }
}

@media (max-width: 860px) {
  .pdf-workspace { flex-direction: column; }
  .pdf-rail {
    flex: 0 0 auto; width: 100%; border-right: 0; border-bottom: 1px solid var(--st-line);
    padding: 8px 12px;
  }
  .pdf-rail-head, .pdf-rail-foot, .pdf-subtab-sub { display: none; }
  .pdf-subtabs { flex-direction: row; flex-wrap: wrap; }
  .pdf-subtab { padding: 6px 10px; }
}

.merge-list { display: flex; flex-direction: column; gap: 6px; margin-top: 12px; }
.merge-item {
  display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
  padding: 8px 11px; border-radius: var(--st-radius-sm);
  background: var(--st-panel); border: 1px solid var(--st-line);
}
.merge-item-info { display: flex; align-items: center; gap: 10px; min-width: 0; flex: 1; }
.merge-idx {
  width: 24px; height: 24px; border-radius: 5px; flex-shrink: 0;
  display: inline-flex; align-items: center; justify-content: center;
  background: var(--st-accent-soft); color: var(--st-accent);
  font-family: var(--st-mono); font-size: 11px; font-weight: 700;
}
.merge-name { font-weight: 600; font-size: 12.5px; word-break: break-word; }
.merge-meta { font-family: var(--st-mono); font-size: 10.5px; color: var(--st-muted); }
.merge-actions { display: flex; align-items: center; gap: 4px; }
.pdf-action-bar {
  display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
  margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--st-line);
}

.pages-toolbar {
  display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
  margin: 12px 0; padding: 8px 10px; border-radius: var(--st-radius-sm);
  background: var(--st-panel); border: 1px solid var(--st-line);
}
.pages-group { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }
.pages-grid {
  display: grid; grid-template-columns: repeat(auto-fill, minmax(158px, 1fr));
  gap: 10px; margin-top: 10px;
}
.page-card {
  display: flex; flex-direction: column; gap: 6px; padding: 8px; border-radius: var(--st-radius-sm);
  background: var(--st-panel); border: 1px solid var(--st-line);
  transition: border-color 0.14s, opacity 0.14s;
}
.page-card.selected { border-color: var(--st-accent); box-shadow: 0 0 0 1.5px var(--st-accent-soft); }
.page-card.deleted { opacity: 0.42; border-color: rgba(239, 68, 68, 0.55); }
.page-thumb-box {
  aspect-ratio: 3 / 4; border-radius: 5px; overflow: hidden;
  background: #08090c; display: flex; align-items: center; justify-content: center;
  cursor: pointer;
}
.page-thumb-box canvas {
  max-width: 92%; max-height: 92%; object-fit: contain; border-radius: 2px;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.5); transition: transform 0.16s ease;
}
.page-badge-row {
  display: flex; align-items: center; justify-content: space-between; gap: 6px;
  font-family: var(--st-mono); font-size: 10.5px; color: var(--st-muted);
}
.page-rot-pill {
  padding: 1px 5px; border-radius: 4px; background: var(--st-panel-2); color: var(--st-ink);
}
.page-card-btns { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; }

.conv-mode-bar { display: inline-flex; gap: 4px; padding: 3px; border-radius: var(--st-radius-sm); background: var(--st-panel); border: 1px solid var(--st-line); margin-bottom: 12px; }
.conv-mode-btn {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 5px 11px; border-radius: var(--st-radius-xs); cursor: pointer;
  border: 0; background: transparent; color: var(--st-muted); font-size: 12px; font-weight: 600;
  transition: background 0.12s, color 0.12s;
}
.conv-mode-btn:hover { color: var(--st-ink); }
.conv-mode-btn.active { background: var(--st-accent-soft); color: var(--st-ink); }

.img-grid {
  display: grid; grid-template-columns: repeat(auto-fill, minmax(146px, 1fr));
  gap: 9px; margin-top: 12px;
}
.img-card {
  display: flex; flex-direction: column; gap: 6px; padding: 7px; border-radius: var(--st-radius-sm);
  background: var(--st-panel); border: 1px solid var(--st-line);
}
.img-card img {
  width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: 4px; background: var(--st-bg);
}
.img-card-meta { font-family: var(--st-mono); font-size: 10.5px; color: var(--st-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.stamp-layout {
  display: grid; grid-template-columns: minmax(290px, 1fr) minmax(320px, 1.15fr); gap: 14px; margin-top: 12px;
}
@media (max-width: 920px) { .stamp-layout { grid-template-columns: 1fr; } }
.stamp-panel {
  display: flex; flex-direction: column; gap: 10px; padding: 13px; border-radius: var(--st-radius-sm);
  background: var(--st-panel); border: 1px solid var(--st-line);
}
.stamp-sec-title {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  font-size: 12.5px; font-weight: 700;
}
.stamp-sec-label { display: inline-flex; align-items: center; gap: 6px; }
.field-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.field { display: flex; flex-direction: column; gap: 4px; font-size: 11px; color: var(--st-muted); }
.field input[type="range"] { width: 100%; accent-color: var(--st-accent); }
.sig-pad-wrap {
  border-radius: var(--st-radius-sm); overflow: hidden; border: 1px solid var(--st-line-hi);
  background: #ffffff;
}
#sigPadCanvas { display: block; width: 100%; height: 126px; cursor: crosshair; touch-action: none; }
.sig-colors { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.sig-color-btn {
  width: 20px; height: 20px; border-radius: 50%; cursor: pointer;
  border: 2px solid transparent; padding: 0;
}
.sig-color-btn.active { border-color: var(--st-accent); box-shadow: 0 0 0 2px var(--st-accent-soft); }
.stamp-preview-box {
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  min-height: 400px; padding: 12px; border-radius: var(--st-radius-sm);
  background: #080a0f; border: 1px solid var(--st-line);
}
.stamp-canvas-stage {
  position: relative; display: inline-block; max-width: 100%; line-height: 0; cursor: crosshair;
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.55); border-radius: 3px; overflow: hidden;
}
#stampPreviewCanvas, #stampOverlayCanvas { display: block; max-width: 100%; height: auto; }
#stampOverlayCanvas { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }

/* ── Tab 2: Flat Full-Height Split Document Editor ── */
.editor-workspace {
  flex: 1 1 auto; min-height: 0;
  display: flex; flex-direction: column; overflow: hidden;
  background: var(--st-bg);
}
.editor-top {
  flex: 0 0 auto;
  display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
  padding: 7px 14px; background: var(--st-panel); border-bottom: 1px solid var(--st-line);
}
.editor-title-input {
  flex: 1 1 200px; min-width: 180px; max-width: 380px;
  font-weight: 700; font-size: 13px;
  background: var(--st-bg); border: 1px solid var(--st-line-hi);
  border-radius: var(--st-radius-sm); padding: 5px 10px; color: var(--st-ink);
}
.editor-tpl-group { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; }
.editor-export-group { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }

.editor-bars-row {
  flex: 0 0 auto;
  display: flex; flex-direction: column;
  border-bottom: 1px solid var(--st-line);
}
.editor-toolbar {
  display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
  padding: 5px 14px; background: var(--st-bg); border-bottom: 1px solid var(--st-line);
}
.fmt-group { display: flex; align-items: center; gap: 3px; flex-wrap: wrap; }
.fmt-btn {
  display: inline-flex; align-items: center; gap: 4px;
  height: 26px; padding: 0 7px; border-radius: var(--st-radius-xs); cursor: pointer;
  border: 1px solid transparent; background: transparent;
  color: var(--st-muted); font-size: 11.5px; font-weight: 600; font-family: var(--st-mono);
  transition: background 0.12s, color 0.12s, border-color 0.12s;
}
.fmt-btn:hover { color: var(--st-ink); background: var(--st-panel-2); border-color: var(--st-line); }
.view-mode-group {
  display: inline-flex; gap: 2px; padding: 2px; border-radius: var(--st-radius-sm);
  background: var(--st-panel); border: 1px solid var(--st-line);
}
.view-mode-btn {
  display: inline-flex; align-items: center; gap: 5px;
  padding: 3px 9px; border-radius: var(--st-radius-xs); cursor: pointer;
  border: 0; background: transparent; color: var(--st-muted); font-size: 11.5px; font-weight: 600;
}
.view-mode-btn:hover { color: var(--st-ink); }
.view-mode-btn.active { background: var(--st-accent-soft); color: var(--st-ink); }

.editor-ai-bar {
  display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
  padding: 5px 14px;
  background: linear-gradient(90deg, rgba(16, 185, 129, 0.08), rgba(56, 189, 248, 0.04) 55%, transparent);
}
.ai-bar-left { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }
.ai-bar-label {
  display: inline-flex; align-items: center; gap: 5px;
  padding: 2px 8px; border-radius: var(--st-radius-xs);
  background: var(--st-accent-soft); border: 1px solid var(--st-accent-border);
  color: #a7f3d0; font-family: var(--st-mono); font-size: 10.5px; font-weight: 700; white-space: nowrap;
}
.ai-assist-btn {
  display: inline-flex; align-items: center; gap: 5px;
  height: 26px; padding: 0 9px; border-radius: var(--st-radius-xs); cursor: pointer;
  border: 1px solid var(--st-line); background: var(--st-panel);
  color: var(--st-ink); font-size: 11.5px; font-weight: 600; white-space: nowrap;
  transition: background 0.12s, border-color 0.12s;
}
.ai-assist-btn:hover:not(:disabled) {
  border-color: var(--st-accent); background: var(--st-accent-soft);
}
.ai-assist-btn:disabled { opacity: 0.5; cursor: wait; }
.ai-bar-right { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.ai-bar-status { font-family: var(--st-mono); font-size: 11px; color: #6ee7b7; }

.editor-split {
  flex: 1 1 auto; min-height: 0;
  display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  overflow: hidden;
}
.editor-split.mode-edit { grid-template-columns: 1fr; }
.editor-split.mode-edit .editor-preview-pane { display: none; }
.editor-split.mode-preview { grid-template-columns: 1fr; }
.editor-split.mode-preview .editor-write-pane { display: none; }
@media (max-width: 900px) { .editor-split { grid-template-columns: 1fr; overflow-y: auto; } }
.editor-write-pane {
  min-height: 0; display: flex; flex-direction: column;
  border-right: 1px solid var(--st-line); background: var(--st-bg);
}
#docMarkdownInput {
  width: 100%; flex: 1 1 auto; min-height: 0; resize: none; overflow-y: auto;
  padding: 18px 22px; border: 0; outline: none;
  background: var(--st-bg); color: var(--st-ink);
  font-family: var(--st-mono); font-size: 13px; line-height: 1.65;
}
.editor-preview-pane {
  min-height: 0; padding: 18px 22px; background: #0d1016; overflow-y: auto;
}
.paper-sheet {
  max-width: 720px; margin: 0 auto; padding: 32px 38px; border-radius: 4px;
  background: #ffffff; color: #111827;
  box-shadow: 0 12px 34px rgba(0, 0, 0, 0.42);
  font-family: var(--st-font); font-size: 14px; line-height: 1.66;
}
@media (max-width: 640px) { .paper-sheet { padding: 20px 16px; } }
.paper-sheet h1 { font-size: 23px; margin: 0 0 12px; padding-bottom: 7px; border-bottom: 2px solid #e2e8f0; color: #0f172a; }
.paper-sheet h2 { font-size: 17px; margin: 18px 0 8px; color: #0f172a; }
.paper-sheet h3 { font-size: 14.5px; margin: 14px 0 6px; color: #1e293b; }
.paper-sheet p { margin: 0 0 10px; }
.paper-sheet ul, .paper-sheet ol { margin: 0 0 11px; padding-left: 22px; }
.paper-sheet li { margin-bottom: 4px; }
.paper-sheet li.md-task { list-style: none; margin-left: -18px; display: flex; align-items: baseline; gap: 7px; }
.paper-sheet .md-chk {
  display: inline-flex; align-items: center; justify-content: center;
  width: 14px; height: 14px; border-radius: 3px; flex-shrink: 0;
  border: 1.5px solid #94a3b8; color: transparent; transform: translateY(2px);
}
.paper-sheet .md-chk.checked { background: #10b981; border-color: #10b981; color: #ffffff; }
.paper-sheet blockquote {
  margin: 11px 0; padding: 9px 14px; border-left: 3.5px solid #10b981;
  background: #ecfdf5; color: #064e3b; border-radius: 0 4px 4px 0;
}
.paper-sheet code {
  font-family: var(--st-mono); font-size: 12px; padding: 2px 5px; border-radius: 4px;
  background: #f1f5f9; color: #0f172a;
}
.paper-sheet pre {
  margin: 11px 0; padding: 12px 14px; border-radius: 6px; overflow-x: auto;
  background: #0f172a; color: #e2e8f0;
}
.paper-sheet pre code { background: transparent; color: inherit; padding: 0; }
.paper-sheet table { width: 100%; border-collapse: collapse; margin: 12px 0; font-size: 13px; }
.paper-sheet th, .paper-sheet td { border: 1px solid #cbd5e1; padding: 7px 9px; text-align: left; }
.paper-sheet th { background: #f1f5f9; font-weight: 700; color: #0f172a; }
.paper-sheet hr { border: 0; border-top: 1px solid #cbd5e1; margin: 16px 0; }
.paper-sheet a { color: #0284c7; text-decoration: underline; }

.editor-statusbar {
  flex: 0 0 32px; height: 32px;
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  padding: 0 14px; background: var(--st-panel); border-top: 1px solid var(--st-line);
  font-family: var(--st-mono); font-size: 11px; color: var(--st-muted);
}

/* ── Tab 3: Native HTML5 Infinite Vector Whiteboard ── */
.docs-board-panel {
  flex: 1 1 auto; min-height: 0;
  display: flex; flex-direction: column; overflow: hidden;
  background: #0c0e13;
}
.wb-toolbar {
  flex: 0 0 auto;
  display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
  padding: 6px 12px;
  background: var(--st-panel); border-bottom: 1px solid var(--st-line);
  user-select: none;
}
.wb-group { display: inline-flex; align-items: center; gap: 3px; flex-wrap: wrap; }
.wb-sep { width: 1px; height: 20px; background: var(--st-line); margin: 0 4px; flex-shrink: 0; }
.wb-tool-btn {
  display: inline-flex; align-items: center; justify-content: center;
  width: 30px; height: 30px; padding: 0; border-radius: var(--st-radius-sm);
  border: 1px solid transparent; background: transparent; color: var(--st-muted);
  cursor: pointer; transition: background 0.12s, color 0.12s, border-color 0.12s;
}
.wb-tool-btn:hover { background: var(--st-panel-2); color: var(--st-ink); }
.wb-tool-btn.active {
  background: var(--st-accent-soft); border-color: var(--st-accent-border); color: var(--st-accent);
}
.wb-swatch {
  width: 18px; height: 18px; border-radius: 50%; padding: 0; cursor: pointer;
  border: 2px solid rgba(255, 255, 255, 0.15);
  transition: transform 0.1s, box-shadow 0.12s;
}
.wb-swatch:hover { transform: scale(1.12); }
.wb-swatch.active {
  border-color: #ffffff; box-shadow: 0 0 0 2px var(--st-accent);
}
.wb-stroke-btn {
  display: inline-flex; align-items: center; justify-content: center;
  width: 26px; height: 26px; padding: 0; border-radius: var(--st-radius-xs);
  border: 1px solid transparent; background: transparent; color: var(--st-muted); cursor: pointer;
}
.wb-stroke-btn:hover { background: var(--st-panel-2); color: var(--st-ink); }
.wb-stroke-btn.active {
  background: var(--st-panel-3); border-color: var(--st-line-hi); color: var(--st-ink);
}
.wb-zoom-btn {
  min-width: 46px; height: 26px; padding: 0 7px; border-radius: var(--st-radius-xs);
  border: 1px solid var(--st-line); background: var(--st-bg);
  color: var(--st-ink); font-family: var(--st-mono); font-size: 11px; font-weight: 600;
  cursor: pointer;
}
.wb-zoom-btn:hover { border-color: var(--st-accent); }

.wb-stage {
  flex: 1 1 auto; min-height: 0; position: relative; overflow: hidden;
  background: #0c0e13; touch-action: none; user-select: none;
}
.wb-stage.light-board { background: #f8fafc; }
.wb-canvas { display: block; width: 100%; height: 100%; cursor: default; }
.wb-text-editor {
  position: absolute; z-index: 20;
  min-width: 120px; min-height: 32px; padding: 5px 8px;
  border: 1.5px solid var(--st-accent); border-radius: 4px;
  background: rgba(15, 18, 25, 0.94); color: #f8fafc;
  font-family: var(--st-font); font-size: 15px; font-weight: 600; line-height: 1.35;
  outline: none; resize: none; overflow: hidden;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
}
.wb-stage.light-board .wb-text-editor {
  background: rgba(255, 255, 255, 0.96); color: #0f172a;
}
.wb-hud {
  position: absolute; left: 12px; bottom: 12px; z-index: 10; pointer-events: none;
  display: inline-flex; align-items: center; gap: 10px;
  padding: 5px 10px; border-radius: var(--st-radius-sm);
  background: rgba(13, 15, 20, 0.82); border: 1px solid var(--st-line);
  font-family: var(--st-mono); font-size: 10.5px; color: var(--st-muted);
  backdrop-filter: blur(6px);
}
.wb-stage.light-board .wb-hud {
  background: rgba(255, 255, 255, 0.88); border-color: rgba(15, 23, 42, 0.14); color: #475569;
}
`;

const STUDIO_DROP_CSS = `${SHARED_TOOL_CSS}
.drop-root {
  flex: 1 1 auto; min-height: 0;
  display: flex; flex-direction: column; overflow: hidden;
  background: var(--st-bg);
}

/* ── Slim Edge-to-Edge Room Bar ── */
.drop-room-bar {
  flex: 0 0 auto; min-height: 46px;
  display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
  padding: 6px 16px;
  background: var(--st-panel); border-bottom: 1px solid var(--st-line);
}
.drop-room-left, .drop-room-right { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
.room-code-badge {
  display: inline-flex; align-items: center; gap: 7px;
  height: 28px; padding: 0 11px; border-radius: var(--st-radius-sm);
  background: var(--st-accent-soft); border: 1px solid var(--st-accent-border);
  font-family: var(--st-mono); font-size: 13px; font-weight: 700; color: var(--st-ink); letter-spacing: 0.08em;
}
.sse-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--st-warn); flex-shrink: 0; }
.sse-dot.live { background: var(--st-ok); box-shadow: 0 0 8px rgba(34, 197, 94, 0.7); }
.sse-dot.err { background: var(--st-danger); box-shadow: 0 0 8px rgba(239, 68, 68, 0.7); }

/* ── Balanced Full-Height 2-Column Split Workspace ── */
.drop-workspace {
  flex: 1 1 auto; min-height: 0;
  display: grid; grid-template-columns: minmax(380px, 44%) minmax(0, 1fr);
  overflow: hidden;
}
@media (max-width: 960px) {
  .drop-root { overflow-y: auto; }
  .drop-workspace { grid-template-columns: 1fr; overflow: visible; }
}

.drop-pane-left {
  min-height: 0; display: flex; flex-direction: column;
  border-right: 1px solid var(--st-line);
  background: var(--st-bg); overflow-y: auto;
}
@media (max-width: 960px) { .drop-pane-left { border-right: 0; border-bottom: 1px solid var(--st-line); } }

.drop-section {
  padding: 13px 16px; border-bottom: 1px solid var(--st-line);
  display: flex; flex-direction: column; gap: 10px;
}
.drop-section:last-child { border-bottom: 0; flex: 1 1 auto; }
.drop-sec-head {
  display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
}
.drop-sec-title {
  display: inline-flex; align-items: center; gap: 6px;
  font-size: 12px; font-weight: 700; letter-spacing: 0.03em; color: var(--st-ink);
}
.drop-sec-mono { font-family: var(--st-mono); font-size: 10.5px; color: var(--st-muted); }

/* ── Compact Radar ── */
.radar-stage {
  position: relative; height: 226px; border-radius: var(--st-radius); overflow: hidden;
  background: radial-gradient(circle at 50% 50%, color-mix(in srgb, var(--st-accent) 13%, transparent), #08090d 72%);
  border: 1px solid var(--st-line);
}
.radar-ring {
  position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%);
  border-radius: 50%; border: 1px solid color-mix(in srgb, var(--st-accent) 22%, transparent); pointer-events: none;
}
.radar-ring.r1 { width: 84px; height: 84px; }
.radar-ring.r2 { width: 152px; height: 152px; }
.radar-ring.r3 { width: 216px; height: 216px; }
.radar-pulse {
  position: absolute; left: 50%; top: 50%; width: 64px; height: 64px;
  border-radius: 50%; border: 1.5px solid color-mix(in srgb, var(--st-accent) 44%, transparent);
  transform: translate(-50%, -50%) scale(0.45); opacity: 0; pointer-events: none;
  animation: radarWave 3.2s cubic-bezier(0.16, 1, 0.3, 1) infinite;
}
.radar-pulse.p2 { animation-delay: 1.6s; }
@keyframes radarWave {
  0% { transform: translate(-50%, -50%) scale(0.45); opacity: 0.68; }
  100% { transform: translate(-50%, -50%) scale(3.4); opacity: 0; }
}
.radar-sweep {
  position: absolute; left: 50%; top: 50%; width: 224px; height: 224px;
  margin-left: -112px; margin-top: -112px; border-radius: 50%; pointer-events: none;
  background: conic-gradient(from 0deg, color-mix(in srgb, var(--st-accent) 20%, transparent) 0deg, transparent 64deg, transparent 360deg);
  animation: radarSpin 5.5s linear infinite;
}
@keyframes radarSpin { to { transform: rotate(360deg); } }

.radar-self {
  position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%);
  z-index: 4; display: flex; flex-direction: column; align-items: center; gap: 4px; pointer-events: none;
}
.radar-self-orb {
  width: 44px; height: 44px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  background: var(--st-accent); color: var(--st-accent-ink);
  box-shadow: 0 0 0 4px var(--st-accent-soft), 0 0 22px color-mix(in srgb, var(--st-accent) 45%, transparent);
}
.radar-self-label {
  padding: 2px 8px; border-radius: 999px; font-size: 10.5px; font-weight: 700;
  background: rgba(11, 12, 15, 0.92); border: 1px solid var(--st-accent-border); color: var(--st-ink);
  white-space: nowrap; max-width: 148px; overflow: hidden; text-overflow: ellipsis;
}

.peer-orbit-layer { position: absolute; inset: 0; z-index: 5; }
.peer-node {
  position: absolute; transform: translate(-50%, -50%);
  display: flex; flex-direction: column; align-items: center; gap: 3px; cursor: pointer;
  background: transparent; border: 0; padding: 0; transition: transform 0.14s ease;
}
.peer-node:hover { transform: translate(-50%, -50%) scale(1.06); }
.peer-node-orb {
  width: 40px; height: 40px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  background: var(--st-panel-2); border: 1.5px solid var(--st-line-hi); color: var(--st-ink);
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.55); transition: border-color 0.2s, box-shadow 0.2s;
}
.peer-node.ready .peer-node-orb {
  border-color: var(--st-ok); color: #86efac;
  box-shadow: 0 0 0 4px rgba(34, 197, 94, 0.16);
}
.peer-node.selected .peer-node-orb {
  border-color: var(--st-accent);
  box-shadow: 0 0 0 4px var(--st-accent-soft);
}
.peer-node-tag {
  padding: 1px 7px; border-radius: 999px; font-size: 10px; font-weight: 700;
  background: rgba(11, 12, 15, 0.92); border: 1px solid var(--st-line-hi); color: var(--st-ink);
  white-space: nowrap; max-width: 116px; overflow: hidden; text-overflow: ellipsis;
}
.peer-node-state {
  display: inline-flex; align-items: center; gap: 4px;
  font-family: var(--st-mono); font-size: 9.5px; color: var(--st-muted);
}
.peer-node.ready .peer-node-state { color: #86efac; }
.status-dot { width: 6px; height: 6px; border-radius: 50%; display: inline-block; background: var(--st-warn); flex-shrink: 0; }
.status-dot.ready { background: var(--st-ok); }
.status-dot.failed { background: var(--st-danger); }

/* ── Built-In Pure-JS QR Pairing Strip ── */
.qr-strip {
  display: flex; align-items: center; gap: 14px;
  padding: 12px 16px; border-bottom: 1px solid var(--st-line);
  background: var(--st-panel);
}
.qr-frame {
  flex: 0 0 124px; width: 124px; height: 124px; padding: 7px;
  border-radius: var(--st-radius); background: #ffffff;
  display: flex; align-items: center; justify-content: center;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.35);
}
#dropQrCanvas {
  width: 110px; height: 110px; display: block;
  image-rendering: pixelated; image-rendering: crisp-edges;
}
.qr-info { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
.qr-title {
  display: inline-flex; align-items: center; gap: 6px;
  font-size: 12.5px; font-weight: 700; color: var(--st-ink);
}
.qr-desc { font-size: 11.5px; color: var(--st-muted); line-height: 1.4; }
.qr-url {
  padding: 4px 8px; border-radius: var(--st-radius-xs);
  background: var(--st-bg); border: 1px solid var(--st-line);
  font-family: var(--st-mono); font-size: 10.5px; color: var(--st-muted);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.qr-actions { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }

.peer-list { display: flex; flex-direction: column; gap: 6px; }
.peer-row {
  display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
  padding: 8px 10px; border-radius: var(--st-radius-sm);
  background: var(--st-panel); border: 1px solid var(--st-line);
  cursor: pointer; transition: border-color 0.14s, background 0.14s;
}
.peer-row.selected { border-color: var(--st-accent); background: var(--st-accent-soft); }
.peer-status-pill {
  display: inline-flex; align-items: center; gap: 5px;
  padding: 2px 8px; border-radius: 999px; font-family: var(--st-mono); font-size: 10px; font-weight: 600;
  background: rgba(245, 158, 11, 0.12); color: #fde68a; border: 1px solid rgba(245, 158, 11, 0.35);
}
.peer-status-pill.ready {
  background: rgba(34, 197, 94, 0.12); color: #bbf7d0; border-color: rgba(34, 197, 94, 0.38);
}
.peer-status-pill.failed {
  background: rgba(239, 68, 68, 0.12); color: #fecaca; border-color: rgba(239, 68, 68, 0.38);
}

/* ── Right Pane: Dropzone + Queue + Full-Height Transfer Log ── */
.drop-pane-right {
  min-height: 0; display: flex; flex-direction: column; overflow: hidden;
  background: var(--st-bg);
}
.zero-server-strip {
  flex: 0 0 auto;
  display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
  padding: 8px 18px; border-bottom: 1px solid var(--st-line);
  background: rgba(16, 185, 129, 0.05);
  font-size: 11.5px; color: var(--st-muted);
}
.zero-server-lead { display: inline-flex; align-items: center; gap: 7px; color: var(--st-ink); }
.zero-server-lead .st-ico { color: var(--st-ok); }
.drop-right-body {
  flex: 1 1 auto; min-height: 0;
  display: flex; flex-direction: column; gap: 12px;
  padding: 14px 18px 16px; overflow: hidden;
}
.drop-hotkeys-row {
  display: inline-flex; align-items: center; gap: 12px; flex-wrap: wrap; margin-top: 2px;
  font-size: 11px; color: var(--st-muted);
}
.drop-hotkey-chip { display: inline-flex; align-items: center; gap: 5px; }

.transfer-opts {
  flex: 0 0 auto;
  display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
  padding: 8px 12px; border-radius: var(--st-radius-sm);
  background: var(--st-panel); border: 1px solid var(--st-line);
}
.transfer-opts-left { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }

.transfers-head {
  flex: 0 0 auto;
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
}
.transfers-list {
  flex: 1 1 auto; min-height: 120px;
  display: flex; flex-direction: column; gap: 8px; overflow-y: auto;
}
.tx-empty {
  flex: 1 1 auto; min-height: 120px;
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px;
  padding: 20px 16px; text-align: center;
  border: 1px dashed var(--st-line); border-radius: var(--st-radius);
  background: rgba(255, 255, 255, 0.012);
  color: var(--st-muted); font-size: 12px;
}
.tx-empty-title { font-weight: 600; color: var(--st-ink); font-size: 12.5px; }

.tx-item {
  display: flex; flex-direction: column; gap: 6px; padding: 10px 12px; border-radius: var(--st-radius-sm);
  background: var(--st-panel); border: 1px solid var(--st-line);
}
.tx-item.done { border-color: rgba(34, 197, 94, 0.42); }
.tx-item.error { border-color: rgba(239, 68, 68, 0.42); }
.tx-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.tx-title { font-weight: 600; font-size: 12.5px; word-break: break-word; }
.tx-dir {
  display: inline-flex; align-items: center; gap: 4px;
  font-family: var(--st-mono); font-size: 10px; font-weight: 700; padding: 2px 6px; border-radius: 4px;
  background: var(--st-accent-soft); color: var(--st-accent);
}
.tx-dir.in { background: rgba(34, 197, 94, 0.14); color: #86efac; }
.tx-bar-track { width: 100%; height: 6px; border-radius: 999px; overflow: hidden; background: var(--st-panel-3); }
.tx-bar-fill {
  height: 100%; width: 0%; border-radius: 999px;
  background: linear-gradient(90deg, var(--st-accent), var(--st-ok));
  transition: width 0.12s linear;
}
.tx-meta {
  display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
  font-family: var(--st-mono); font-size: 10.5px; color: var(--st-muted);
}

.drop-pending-tray {
  flex: 0 0 auto;
  display: flex; flex-direction: column; gap: 7px; padding: 10px 12px; border-radius: var(--st-radius-sm);
  background: color-mix(in srgb, var(--st-accent) 9%, var(--st-panel));
  border: 1px solid var(--st-accent-border);
}
.drop-pending-head {
  display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
  font-size: 12px; font-weight: 700; color: var(--st-ink);
}
.drop-pending-item {
  display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
  padding: 6px 9px; border-radius: var(--st-radius-xs);
  background: rgba(11, 12, 15, 0.72); border: 1px solid var(--st-line);
}
.drop-pending-name {
  display: inline-flex; align-items: center; gap: 6px;
  font-weight: 600; font-size: 12px; word-break: break-word; color: var(--st-ink);
}
.drop-pending-meta { font-family: var(--st-mono); font-size: 10.5px; color: var(--st-muted); }
.drop-pending-actions { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }
`;

export const STUDIO_DOCS_CLIENT_SCRIPT: string = String.raw`(function () {
  'use strict';

  var PDF_LIB_URL = 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js';
  var PDF_JS_URL = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js';
  var PDF_JS_WORKER = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
  var DOCS_STORAGE_KEY = 'gigastudio_smart_docs_v1';
  var WB_STORAGE_KEY = 'gigastudio_whiteboard_v1';
  var BT = String.fromCharCode(96);
  var FENCE = BT + BT + BT;
  var RE_INLINE_CODE = new RegExp(BT + '([^' + BT + ']+)' + BT, 'g');
  var RE_FENCE_START = new RegExp('^\\s*' + FENCE);

  var SVG_PATHS = {
    up: '<path d="M18 15l-6-6-6 6"/>',
    down: '<path d="M6 9l6 6 6-6"/>',
    left: '<path d="M15 6l-6 6 6 6"/>',
    right: '<path d="M9 6l6 6-6 6"/>',
    close: '<path d="M18 6 6 18"/><path d="M6 6l12 12"/>',
    trash: '<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/><path d="M10 11v6"/><path d="M14 11v6"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    rotate: '<path d="M21 12a9 9 0 1 1-2.6-6.4L21 8"/><path d="M21 3v5h-5"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    checkSq: '<rect x="4" y="4" width="16" height="16" rx="2.5"/><path d="M8.5 12.2l2.4 2.4 4.8-5.2"/>',
    sq: '<rect x="4" y="4" width="16" height="16" rx="2.5"/>',
    download: '<path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M4 19h16"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="M4.9 4.9l1.4 1.4"/><path d="M17.7 17.7l1.4 1.4"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="M4.9 19.1l1.4-1.4"/><path d="M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z"/>'
  };

  function ico(name, size) {
    var sz = size || 13;
    return '<svg class="st-ico" width="' + sz + '" height="' + sz + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (SVG_PATHS[name] || '') + '</svg>';
  }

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

  // ── Top-Level Workspace Switcher (PDF / Editor / Vector Whiteboard) ────────
  var activeMainTab = 'pdf';
  var tabButtons = document.querySelectorAll('.docs-tab');
  var panelPdf = document.getElementById('panel-pdf');
  var panelEditor = document.getElementById('panel-editor');
  var panelBoard = document.getElementById('panel-board');
  var pdfEngineWrap = document.getElementById('pdfEngineWrap');
  var whiteboardApi = null;

  function switchMainTab(tabId) {
    if (tabId !== 'pdf' && tabId !== 'editor' && tabId !== 'board') tabId = 'pdf';
    activeMainTab = tabId;
    for (var i = 0; i < tabButtons.length; i++) {
      var b = tabButtons[i];
      var active = b.getAttribute('data-tab') === tabId;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', active ? 'true' : 'false');
    }
    if (panelPdf) panelPdf.classList.toggle('td-hidden', tabId !== 'pdf');
    if (panelEditor) panelEditor.classList.toggle('td-hidden', tabId !== 'editor');
    if (panelBoard) panelBoard.classList.toggle('td-hidden', tabId !== 'board');
    if (pdfEngineWrap) pdfEngineWrap.classList.toggle('td-hidden', tabId !== 'pdf');
    if (tabId === 'board' && whiteboardApi) {
      whiteboardApi.onShow();
    }
    try { history.replaceState(null, '', '#' + tabId); } catch (_e) { /* ignore */ }
  }

  for (var ti = 0; ti < tabButtons.length; ti++) {
    tabButtons[ti].addEventListener('click', function () {
      switchMainTab(this.getAttribute('data-tab') || 'pdf');
    });
  }

  // ── Dynamic CDN Loader for pdf-lib & pdf.js ────────────────────────────────
  var engineBadge = document.getElementById('pdfEngineBadge');
  var engineText = document.getElementById('pdfEngineText');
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
    if (engineBadge) engineBadge.className = 'pdf-engine-pill' + (state ? ' ' + state : '');
    if (engineText) engineText.textContent = text;
    if (retryEngineBtn) retryEngineBtn.classList.toggle('td-hidden', state !== 'error');
  }

  function ensurePdfEngines() {
    if (window.PDFLib && window.pdfjsLib) {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDF_JS_WORKER;
      setEngineStatus('ready', 'pdf-lib + pdf.js готовы');
      return Promise.resolve({ PDFLib: window.PDFLib, pdfjsLib: window.pdfjsLib });
    }
    if (enginesPromise) return enginesPromise;
    setEngineStatus('', 'Загрузка pdf-lib + pdf.js...');
    enginesPromise = Promise.all([
      window.PDFLib ? Promise.resolve() : loadExternalScript(PDF_LIB_URL),
      window.pdfjsLib ? Promise.resolve() : loadExternalScript(PDF_JS_URL)
    ]).then(function () {
      if (!window.PDFLib || !window.pdfjsLib) {
        throw new Error('Движки PDF не инициализировались.');
      }
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDF_JS_WORKER;
      setEngineStatus('ready', 'pdf-lib + pdf.js готовы');
      return { PDFLib: window.PDFLib, pdfjsLib: window.pdfjsLib };
    }).catch(function (err) {
      enginesPromise = null;
      setEngineStatus('error', 'Ошибка загрузки PDF CDN');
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
  var mergeWorkflowEl = document.getElementById('mergeWorkflowStrip');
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
      up.className = 'td-btn td-btn-sm td-btn-icon';
      up.innerHTML = ico('up', 13);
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
      down.className = 'td-btn td-btn-sm td-btn-icon';
      down.innerHTML = ico('down', 13);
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
      del.className = 'td-btn td-btn-sm td-btn-icon td-btn-danger';
      del.innerHTML = ico('close', 13);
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
    if (mergeWorkflowEl) mergeWorkflowEl.classList.toggle('td-hidden', mergeItems.length > 0);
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
      var origHtml = btnMergeRun.innerHTML;
      btnMergeRun.disabled = true;
      btnMergeRun.textContent = 'Объединяем...';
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
        btnMergeRun.innerHTML = origHtml;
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
    if (it.delBtnEl) it.delBtnEl.innerHTML = it.deleted ? ico('undo', 13) : ico('trash', 13);
    if (it.selBtnEl) it.selBtnEl.innerHTML = it.selected ? ico('checkSq', 13) : ico('sq', 13);
  }

  function loadPagesPdf(file) {
    ensurePdfEngines().then(function (eng) {
      return readFileBytes(file).then(function (bytes) {
        var token = ++pagesState.renderToken;
        pagesState.name = file.name;
        pagesState.bytes = bytes;
        pagesState.items = [];
        if (pagesWorkspaceEl) pagesWorkspaceEl.classList.remove('td-hidden');
        var pagesWorkflowEl = document.getElementById('pagesWorkflowStrip');
        if (pagesWorkflowEl) pagesWorkflowEl.classList.add('td-hidden');
        if (pagesGridEl) pagesGridEl.innerHTML = '<div style="color:var(--st-muted);padding:10px;">Рендерим превью страниц...</div>';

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
              selBtn.innerHTML = ico('sq', 13);
              selBtn.title = 'Выбрать страницу';

              var rotBtn = document.createElement('button');
              rotBtn.type = 'button';
              rotBtn.className = 'td-btn td-btn-sm';
              rotBtn.innerHTML = ico('rotate', 12) + '<span>90°</span>';
              rotBtn.title = 'Повернуть на 90°';

              var delBtn = document.createElement('button');
              delBtn.type = 'button';
              delBtn.className = 'td-btn td-btn-sm td-btn-danger';
              delBtn.innerHTML = ico('trash', 13);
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
      left.type = 'button'; left.className = 'td-btn td-btn-sm'; left.innerHTML = ico('left', 12); left.disabled = idx === 0; left.title = 'Влево';
      left.addEventListener('click', function () {
        var t = convImages[idx - 1]; convImages[idx - 1] = convImages[idx]; convImages[idx] = t; renderConvImages();
      });
      var right = document.createElement('button');
      right.type = 'button'; right.className = 'td-btn td-btn-sm'; right.innerHTML = ico('right', 12); right.disabled = idx === convImages.length - 1; right.title = 'Вправо';
      right.addEventListener('click', function () {
        var t = convImages[idx + 1]; convImages[idx + 1] = convImages[idx]; convImages[idx] = t; renderConvImages();
      });
      var rm = document.createElement('button');
      rm.type = 'button'; rm.className = 'td-btn td-btn-sm td-btn-danger'; rm.innerHTML = ico('close', 12); rm.title = 'Удалить';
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
      var origHtml = btnImgToPdfRun.innerHTML;
      btnImgToPdfRun.disabled = true;
      btnImgToPdfRun.textContent = 'Собираем PDF...';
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
        toast('PDF из изображений готов.', 'ok');
      }).catch(function (err) {
        toast('Ошибка сборки PDF: ' + (err && err.message ? err.message : err), 'err');
      }).finally(function () {
        btnImgToPdfRun.innerHTML = origHtml;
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
    if (pdfToImgStatus) pdfToImgStatus.textContent = 'Рендерим страницы в HD PNG (' + scale + '×)...';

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
                        dl.innerHTML = ico('download', 12) + '<span>PNG</span>';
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
    var h = 126;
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
    ctx.moveTo(16, h - 26);
    ctx.lineTo(w - 16, h - 26);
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
      var scale = Math.min(500 / vp1.width, 580 / vp1.height, 1.35);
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
          var stampWorkflowEl = document.getElementById('stampWorkflowStrip');
          if (stampWorkflowEl) stampWorkflowEl.classList.add('td-hidden');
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
      var origHtml = btnStampApply.innerHTML;
      btnStampApply.disabled = true;
      btnStampApply.textContent = 'Применяем к PDF...';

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
        btnStampApply.innerHTML = origHtml;
      });
    });
  }

  // ── Tab 2: Smart Document Editor (Docs Lite) ───────────────────────────────
  var docTitleInput = document.getElementById('docTitleInput');
  var docTextarea = document.getElementById('docMarkdownInput');
  var docPreviewEl = document.getElementById('docPreviewSheet');
  var docStatsEl = document.getElementById('docStats');
  var docSavedEl = document.getElementById('docSavedAt');
  var editorSplitEl = document.getElementById('editorSplit');

  var DOC_TEMPLATES = {
    resume: {
      title: 'Резюме — Иван Соколов',
      body:
        '# Иван Соколов\n' +
        '**Senior Frontend / Full-Stack Разработчик** · Москва / Удалённо · ' + BT + 'ivan.sokolov@example.com' + BT + ' · ' + BT + '@sokolov_dev' + BT + '\n\n' +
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
        '# Рабочий отчёт: Спринт #14\n' +
        '> **Период:** 12–18 декабря · **Команда:** Платформа и Веб · **Статус:** В графике\n\n' +
        '## Ключевые метрики\n' +
        '| Показатель | План | Факт | Статус |\n' +
        '| --- | --- | --- | --- |\n' +
        '| Закрытые задачи | 18 | 19 | +5% |\n' +
        '| Время ответа API (p95) | < 120 мс | 78 мс | В норме |\n' +
        '| Критические баги | 0 | 0 | Чисто |\n\n' +
        '## Что сделано\n' +
        '- [x] Запущена локальная PDF-мастерская (объединение, страницы, подпись).\n' +
        '- [x] Реализован P2P AirDrop на WebRTC DataChannel с контролем буфера.\n' +
        '- [x] Обновлён экспорт документов в PDF, Word (' + BT + '.doc' + BT + '), HTML и Markdown.\n\n' +
        '## Риски и блокеры\n' +
        '- Нет критических блокеров. Рекомендуется добавить нагрузочное тестирование SSE-сигналинга.\n\n' +
        '## План на следующую неделю\n' +
        '1. Собрать обратную связь от участников команды.\n' +
        '2. Добавить шаблоны спецификаций и пакетную конвертацию изображений.\n'
    },
    notes: {
      title: 'Конспект — Архитектура WebRTC и P2P',
      body:
        '# Конспект: Как работает WebRTC P2P\n\n' +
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
        '# Спецификация: GigaStudio Web Suite\n\n' +
        '## 1. Цель проекта\n' +
        'Собрать единый браузерный набор профессиональных инструментов (видео, фото, аудио, PDF, документы, доска схем и P2P AirDrop) без регистрации, подписок и отправки приватных файлов в облако.\n\n' +
        '## 2. Дорожная карта\n' +
        '| Этап | Модуль | Результат |\n' +
        '| --- | --- | --- |\n' +
        '| Фаза 1 | PDF-Мастерская | Merge, Split/Rotate, Images / PDF, подпись |\n' +
        '| Фаза 2 | Редактор & Доска | Split-превью, векторная доска схем, экспорт PNG/SVG/PDF |\n' +
        '| Фаза 3 | Squad AirDrop | WebRTC P2P передача файлов с QR-подключением |\n\n' +
        '## 3. Принципы качества\n' +
        '- **Приватность по умолчанию:** 0 байт пользовательских файлов на сервере.\n' +
        '- **Мгновенный старт:** никаких установок и аккаунтов — открыл ссылку и работаешь.\n' +
        '- **Чистый экспорт:** документы и схемы сразу готовы к печати или отправке коллегам.\n'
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
            uItems.push(
              '<li class="md-task"><span class="md-chk' + (checked ? ' checked' : '') + '">' +
              (checked ? ico('check', 10) : '') +
              '</span><span>' + renderInlineMd(tm[2]) + '</span></li>'
            );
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
          if (docSavedEl) docSavedEl.textContent = 'Автосохранено в ' + payload.savedAt;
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
      if (docSavedEl && loaded.savedAt) docSavedEl.textContent = 'Восстановлено (' + loaded.savedAt + ')';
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
      toast('Изменение AI отменено', 'ok');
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
    var origHtml = btnEl.innerHTML;
    for (var i = 0; i < aiAssistBtns.length; i++) aiAssistBtns[i].disabled = true;
    btnEl.textContent = 'Обработка...';
    if (docAiStatusEl) {
      docAiStatusEl.textContent = hasSel ? 'AI обновляет выделение...' : 'AI обрабатывает документ...';
    }

    window.STUDIO_AI.rewriteText(sourceText, mode)
      .then(function (resultText) {
        var rStart = hasSel ? selStart : 0;
        var rEnd = hasSel ? selEnd : docTextarea.value.length;
        applyTextareaEditWithUndo(rStart, rEnd, resultText);
        toast('AI обновил текст.', 'ok');
      })
      .catch(function (err) {
        toast('Ошибка AI: ' + (err && err.message ? err.message : 'не удалось получить ответ'), 'err');
      })
      .finally(function () {
        aiBusy = false;
        btnEl.innerHTML = origHtml;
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
      'li.md-task{list-style:none;margin-left:-16px;}' +
      '.md-chk{display:inline-block;width:11px;height:11px;border:1px solid #64748b;margin-right:6px;vertical-align:middle;}' +
      '.md-chk.checked{background:#10b981;border-color:#10b981;}' +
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

  function exportDocPdf() {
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
  }

  if (btnExpPdf) btnExpPdf.addEventListener('click', exportDocPdf);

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

  // ── Tab 3: 100% Native HTML5 Canvas Infinite Vector Whiteboard ─────────────
  (function initWhiteboard() {
    var stage = document.getElementById('wbStage');
    var canvas = document.getElementById('wbCanvas');
    var textEditor = document.getElementById('wbTextEditor');
    var hudToolEl = document.getElementById('wbHudTool');
    var hudCountEl = document.getElementById('wbHudCount');
    var zoomLabelBtn = document.getElementById('wbZoomReset');
    var themeToggleBtn = document.getElementById('wbThemeToggle');
    if (!stage || !canvas) return;
    var ctx = canvas.getContext('2d');

    var PALETTE = {
      ivory: { dark: '#f1f5f9', light: '#0f172a', fillDark: 'rgba(241,245,249,0.08)', fillLight: 'rgba(15,23,42,0.05)' },
      ruby: { dark: '#f43f5e', light: '#e11d48', fillDark: 'rgba(244,63,94,0.14)', fillLight: 'rgba(225,29,72,0.10)' },
      amber: { dark: '#f59e0b', light: '#d97706', fillDark: 'rgba(245,158,11,0.14)', fillLight: 'rgba(217,119,6,0.10)' },
      emerald: { dark: '#10b981', light: '#059669', fillDark: 'rgba(16,185,129,0.14)', fillLight: 'rgba(5,150,105,0.10)' },
      sapphire: { dark: '#38bdf8', light: '#0284c7', fillDark: 'rgba(56,189,248,0.14)', fillLight: 'rgba(2,132,199,0.10)' },
      violet: { dark: '#a855f7', light: '#7c3aed', fillDark: 'rgba(168,85,247,0.14)', fillLight: 'rgba(124,58,237,0.10)' }
    };

    var TOOL_LABELS = {
      select: 'Выбор / Перемещение (V)',
      rect: 'Прямоугольник (R)',
      diamond: 'Ромб (D)',
      ellipse: 'Овал (O)',
      arrow: 'Стрелка (A)',
      line: 'Линия (L)',
      pencil: 'Кисть (P)',
      text: 'Текст (T)',
      eraser: 'Ластик (E)'
    };

    var nextId = 1;
    function genId() { return 'el_' + (nextId++) + '_' + Math.floor(Math.random() * 10000); }

    function createStarterElements() {
      return [
        { id: genId(), type: 'text', x: -96, y: -116, text: 'Архитектура цикла', color: 'ivory', fontSize: 15, strokeWidth: 2 },
        { id: genId(), type: 'rect', x: -372, y: -48, w: 192, h: 96, color: 'sapphire', strokeWidth: 2, text: 'Идея\nКонцепт и цель' },
        { id: genId(), type: 'arrow', x1: -172, y1: 0, x2: -102, y2: 0, color: 'ivory', strokeWidth: 2 },
        { id: genId(), type: 'rect', x: -96, y: -48, w: 192, h: 96, color: 'violet', strokeWidth: 2, text: 'Прототип\nСхема и проверка' },
        { id: genId(), type: 'arrow', x1: 102, y1: 0, x2: 172, y2: 0, color: 'ivory', strokeWidth: 2 },
        { id: genId(), type: 'rect', x: 180, y: -48, w: 192, h: 96, color: 'emerald', strokeWidth: 2, text: 'Релиз\nСборка и деплой' }
      ];
    }

    var state = {
      elements: [],
      selectedId: null,
      tool: 'select',
      color: 'sapphire',
      strokeWidth: 2.5,
      lightMode: false,
      view: { x: 0, y: 0, zoom: 1 },
      undoStack: [],
      redoStack: [],
      spaceDown: false,
      centeredOnce: false,
      editingId: null,
      editingNewPos: null,
      cssW: 800,
      cssH: 500
    };

    var drag = null;
    var hoveredEraseId = null;

    function cloneElements(list) {
      return JSON.parse(JSON.stringify(list));
    }

    function saveBoardLocal() {
      try {
        localStorage.setItem(WB_STORAGE_KEY, JSON.stringify({
          elements: state.elements,
          lightMode: state.lightMode
        }));
      } catch (_e) { /* ignore */ }
    }

    function pushHistory() {
      state.undoStack.push(cloneElements(state.elements));
      if (state.undoStack.length > 60) state.undoStack.shift();
      state.redoStack = [];
      saveBoardLocal();
      updateHud();
    }

    function resolveStroke(colorKey) {
      var entry = PALETTE[colorKey] || PALETTE.ivory;
      return state.lightMode ? entry.light : entry.dark;
    }

    function resolveFill(colorKey) {
      var entry = PALETTE[colorKey] || PALETTE.ivory;
      return state.lightMode ? entry.fillLight : entry.fillDark;
    }

    function screenToWorld(sx, sy) {
      return {
        x: (sx - state.view.x) / state.view.zoom,
        y: (sy - state.view.y) / state.view.zoom
      };
    }

    function worldToScreen(wx, wy) {
      return {
        x: wx * state.view.zoom + state.view.x,
        y: wy * state.view.zoom + state.view.y
      };
    }

    function getElById(id) {
      if (!id) return null;
      for (var i = 0; i < state.elements.length; i++) {
        if (state.elements[i].id === id) return state.elements[i];
      }
      return null;
    }

    function measureTextBox(el) {
      var fs = el.fontSize || 16;
      var lines = String(el.text || '').split('\n');
      ctx.save();
      ctx.font = '600 ' + fs + 'px Inter, -apple-system, sans-serif';
      var maxW = 48;
      for (var i = 0; i < lines.length; i++) {
        var m = ctx.measureText(lines[i] || ' ').width;
        if (m > maxW) maxW = m;
      }
      ctx.restore();
      return { x: el.x, y: el.y, w: Math.ceil(maxW + 12), h: Math.max(fs * 1.4, lines.length * fs * 1.38 + 6) };
    }

    function getElementBounds(el) {
      if (el.type === 'rect' || el.type === 'diamond' || el.type === 'ellipse') {
        var rx = el.w < 0 ? el.x + el.w : el.x;
        var ry = el.h < 0 ? el.y + el.h : el.y;
        return { x: rx, y: ry, w: Math.abs(el.w), h: Math.abs(el.h) };
      }
      if (el.type === 'line' || el.type === 'arrow') {
        var lx = Math.min(el.x1, el.x2);
        var ly = Math.min(el.y1, el.y2);
        return { x: lx, y: ly, w: Math.abs(el.x2 - el.x1), h: Math.abs(el.y2 - el.y1) };
      }
      if (el.type === 'pencil' && el.points && el.points.length) {
        var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        for (var i = 0; i < el.points.length; i++) {
          var p = el.points[i];
          if (p.x < minX) minX = p.x;
          if (p.y < minY) minY = p.y;
          if (p.x > maxX) maxX = p.x;
          if (p.y > maxY) maxY = p.y;
        }
        return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
      }
      if (el.type === 'text') {
        return measureTextBox(el);
      }
      return { x: 0, y: 0, w: 0, h: 0 };
    }

    function distToSegment(px, py, x1, y1, x2, y2) {
      var dx = x2 - x1;
      var dy = y2 - y1;
      var lenSq = dx * dx + dy * dy;
      if (lenSq < 0.0001) return Math.hypot(px - x1, py - y1);
      var t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
      return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
    }

    function hitTestElement(el, wx, wy) {
      var tol = Math.max(8, 10 / state.view.zoom);
      if (el.type === 'rect') {
        var b = getElementBounds(el);
        return wx >= b.x - tol && wx <= b.x + b.w + tol && wy >= b.y - tol && wy <= b.y + b.h + tol;
      }
      if (el.type === 'ellipse') {
        var eb = getElementBounds(el);
        var cx = eb.x + eb.w / 2;
        var cy = eb.y + eb.h / 2;
        var rx = Math.max(6, eb.w / 2 + tol);
        var ry = Math.max(6, eb.h / 2 + tol);
        var nx = (wx - cx) / rx;
        var ny = (wy - cy) / ry;
        return nx * nx + ny * ny <= 1;
      }
      if (el.type === 'diamond') {
        var db = getElementBounds(el);
        var dcx = db.x + db.w / 2;
        var dcy = db.y + db.h / 2;
        var drx = Math.max(6, db.w / 2 + tol);
        var dry = Math.max(6, db.h / 2 + tol);
        return Math.abs(wx - dcx) / drx + Math.abs(wy - dcy) / dry <= 1;
      }
      if (el.type === 'line' || el.type === 'arrow') {
        return distToSegment(wx, wy, el.x1, el.y1, el.x2, el.y2) <= tol;
      }
      if (el.type === 'pencil' && el.points && el.points.length) {
        if (el.points.length === 1) {
          return Math.hypot(wx - el.points[0].x, wy - el.points[0].y) <= tol;
        }
        for (var i = 0; i < el.points.length - 1; i++) {
          if (distToSegment(wx, wy, el.points[i].x, el.points[i].y, el.points[i + 1].x, el.points[i + 1].y) <= tol) {
            return true;
          }
        }
        return false;
      }
      if (el.type === 'text') {
        var tb = measureTextBox(el);
        return wx >= tb.x - 6 && wx <= tb.x + tb.w + 6 && wy >= tb.y - 6 && wy <= tb.y + tb.h + 6;
      }
      return false;
    }

    function findTopElementAt(wx, wy) {
      for (var i = state.elements.length - 1; i >= 0; i--) {
        if (hitTestElement(state.elements[i], wx, wy)) return state.elements[i];
      }
      return null;
    }

    function getHandles(el) {
      if (!el) return [];
      if (el.type === 'rect' || el.type === 'diamond' || el.type === 'ellipse') {
        var b = getElementBounds(el);
        return [
          { id: 'nw', x: b.x, y: b.y },
          { id: 'ne', x: b.x + b.w, y: b.y },
          { id: 'se', x: b.x + b.w, y: b.y + b.h },
          { id: 'sw', x: b.x, y: b.y + b.h }
        ];
      }
      if (el.type === 'line' || el.type === 'arrow') {
        return [
          { id: 'p1', x: el.x1, y: el.y1 },
          { id: 'p2', x: el.x2, y: el.y2 }
        ];
      }
      return [];
    }

    function findHandleAt(el, wx, wy) {
      var handles = getHandles(el);
      var r = 9 / state.view.zoom;
      for (var i = 0; i < handles.length; i++) {
        if (Math.hypot(wx - handles[i].x, wy - handles[i].y) <= r) return handles[i];
      }
      return null;
    }

    function drawRoundedRectPath(c, x, y, w, h, r) {
      var rad = Math.min(r, w / 2, h / 2);
      c.beginPath();
      c.moveTo(x + rad, y);
      c.lineTo(x + w - rad, y);
      c.quadraticCurveTo(x + w, y, x + w, y + rad);
      c.lineTo(x + w, y + h - rad);
      c.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
      c.lineTo(x + rad, y + h);
      c.quadraticCurveTo(x, y + h, x, y + h - rad);
      c.lineTo(x, y + rad);
      c.quadraticCurveTo(x, y, x + rad, y);
      c.closePath();
    }

    function drawCenteredShapeText(c, text, cx, cy, strokeHex) {
      if (!text || !String(text).trim()) return;
      var lines = String(text).split('\n');
      c.save();
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      var lineH = 20;
      var startY = cy - ((lines.length - 1) * lineH) / 2;
      for (var i = 0; i < lines.length; i++) {
        var isSub = i > 0;
        c.font = (isSub ? '500 12px' : '700 14.5px') + ' Inter, -apple-system, sans-serif';
        c.fillStyle = isSub ? (state.lightMode ? '#475569' : '#94a3b8') : (state.lightMode ? '#0f172a' : '#f8fafc');
        if (i === 0 && lines.length === 1) c.fillStyle = strokeHex === '#f1f5f9' ? '#f8fafc' : c.fillStyle;
        c.fillText(lines[i], cx, startY + i * lineH);
      }
      c.restore();
    }

    function drawElement(c, el, isHoverErase) {
      var stroke = isHoverErase ? '#ef4444' : resolveStroke(el.color);
      var fill = isHoverErase ? 'rgba(239,68,68,0.18)' : resolveFill(el.color);
      var sw = el.strokeWidth || 2.5;
      c.save();
      c.strokeStyle = stroke;
      c.fillStyle = fill;
      c.lineWidth = sw;
      c.lineCap = 'round';
      c.lineJoin = 'round';

      if (el.type === 'rect') {
        var b = getElementBounds(el);
        drawRoundedRectPath(c, b.x, b.y, b.w, b.h, 10);
        c.fill();
        c.stroke();
        if (el.id !== state.editingId) drawCenteredShapeText(c, el.text, b.x + b.w / 2, b.y + b.h / 2, stroke);
      } else if (el.type === 'diamond') {
        var db = getElementBounds(el);
        var cx = db.x + db.w / 2;
        var cy = db.y + db.h / 2;
        c.beginPath();
        c.moveTo(cx, db.y);
        c.lineTo(db.x + db.w, cy);
        c.lineTo(cx, db.y + db.h);
        c.lineTo(db.x, cy);
        c.closePath();
        c.fill();
        c.stroke();
        if (el.id !== state.editingId) drawCenteredShapeText(c, el.text, cx, cy, stroke);
      } else if (el.type === 'ellipse') {
        var eb = getElementBounds(el);
        var ecx = eb.x + eb.w / 2;
        var ecy = eb.y + eb.h / 2;
        c.beginPath();
        c.ellipse(ecx, ecy, Math.max(1, eb.w / 2), Math.max(1, eb.h / 2), 0, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        if (el.id !== state.editingId) drawCenteredShapeText(c, el.text, ecx, ecy, stroke);
      } else if (el.type === 'line' || el.type === 'arrow') {
        c.beginPath();
        c.moveTo(el.x1, el.y1);
        c.lineTo(el.x2, el.y2);
        c.stroke();
        if (el.type === 'arrow') {
          var ang = Math.atan2(el.y2 - el.y1, el.x2 - el.x1);
          var headLen = Math.max(11, sw * 4.5);
          c.beginPath();
          c.moveTo(el.x2, el.y2);
          c.lineTo(el.x2 - headLen * Math.cos(ang - 0.44), el.y2 - headLen * Math.sin(ang - 0.44));
          c.lineTo(el.x2 - headLen * Math.cos(ang + 0.44), el.y2 - headLen * Math.sin(ang + 0.44));
          c.closePath();
          c.fillStyle = stroke;
          c.fill();
        }
      } else if (el.type === 'pencil' && el.points && el.points.length) {
        c.beginPath();
        c.moveTo(el.points[0].x, el.points[0].y);
        if (el.points.length === 1) {
          c.lineTo(el.points[0].x + 0.5, el.points[0].y + 0.5);
        } else {
          for (var i = 1; i < el.points.length - 1; i++) {
            var mx = (el.points[i].x + el.points[i + 1].x) / 2;
            var my = (el.points[i].y + el.points[i + 1].y) / 2;
            c.quadraticCurveTo(el.points[i].x, el.points[i].y, mx, my);
          }
          var last = el.points[el.points.length - 1];
          c.lineTo(last.x, last.y);
        }
        c.stroke();
      } else if (el.type === 'text' && el.id !== state.editingId) {
        var fs = el.fontSize || 16;
        var lines = String(el.text || '').split('\n');
        c.font = '600 ' + fs + 'px Inter, -apple-system, sans-serif';
        c.fillStyle = stroke;
        c.textAlign = 'left';
        c.textBaseline = 'top';
        for (var li = 0; li < lines.length; li++) {
          c.fillText(lines[li], el.x, el.y + li * fs * 1.38);
        }
      }
      c.restore();
    }

    function drawDotGrid(c, w, h) {
      var step = 24;
      var z = state.view.zoom;
      if (z < 0.45) step = 48;
      if (z > 2.2) step = 12;
      var screenStep = step * z;
      if (screenStep < 10) return;

      var ox = ((state.view.x % screenStep) + screenStep) % screenStep;
      var oy = ((state.view.y % screenStep) + screenStep) % screenStep;
      c.fillStyle = state.lightMode ? 'rgba(15, 23, 42, 0.14)' : 'rgba(255, 255, 255, 0.11)';
      for (var gx = ox; gx < w; gx += screenStep) {
        for (var gy = oy; gy < h; gy += screenStep) {
          c.fillRect(gx - 0.75, gy - 0.75, 1.5, 1.5);
        }
      }
    }

    function render() {
      var w = state.cssW;
      var h = state.cssH;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = state.lightMode ? '#f8fafc' : '#0c0e13';
      ctx.fillRect(0, 0, w, h);

      drawDotGrid(ctx, w, h);

      ctx.save();
      ctx.translate(state.view.x, state.view.y);
      ctx.scale(state.view.zoom, state.view.zoom);

      for (var i = 0; i < state.elements.length; i++) {
        var el = state.elements[i];
        drawElement(ctx, el, state.tool === 'eraser' && hoveredEraseId === el.id);
      }

      if (drag && drag.kind === 'create' && drag.draft) {
        drawElement(ctx, drag.draft, false);
      }

      var sel = getElById(state.selectedId);
      if (sel && state.tool === 'select') {
        var sb = getElementBounds(sel);
        var pad = 6 / state.view.zoom;
        ctx.save();
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 1.25 / state.view.zoom;
        ctx.setLineDash([4 / state.view.zoom, 4 / state.view.zoom]);
        ctx.strokeRect(sb.x - pad, sb.y - pad, sb.w + pad * 2, sb.h + pad * 2);
        ctx.setLineDash([]);
        var handles = getHandles(sel);
        var hr = 4.5 / state.view.zoom;
        for (var hi = 0; hi < handles.length; hi++) {
          ctx.fillStyle = state.lightMode ? '#ffffff' : '#0b0c0f';
          ctx.strokeStyle = '#10b981';
          ctx.lineWidth = 1.6 / state.view.zoom;
          ctx.beginPath();
          ctx.arc(handles[hi].x, handles[hi].y, hr, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.restore();
    }

    function updateHud() {
      if (hudToolEl) hudToolEl.textContent = TOOL_LABELS[state.tool] || state.tool;
      if (hudCountEl) hudCountEl.textContent = state.elements.length + ' объектов';
      if (zoomLabelBtn) zoomLabelBtn.textContent = Math.round(state.view.zoom * 100) + '%';
    }

    function resizeCanvas() {
      var r = stage.getBoundingClientRect();
      if (r.width < 10 || r.height < 10) return;
      state.cssW = Math.round(r.width);
      state.cssH = Math.round(r.height);
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(state.cssW * dpr);
      canvas.height = Math.round(state.cssH * dpr);
      if (!state.centeredOnce) {
        state.centeredOnce = true;
        centerView(false);
      }
      render();
    }

    function computeAllBounds() {
      if (!state.elements.length) return null;
      var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (var i = 0; i < state.elements.length; i++) {
        var b = getElementBounds(state.elements[i]);
        if (b.x < minX) minX = b.x;
        if (b.y < minY) minY = b.y;
        if (b.x + b.w > maxX) maxX = b.x + b.w;
        if (b.y + b.h > maxY) maxY = b.y + b.h;
      }
      return { x: minX, y: minY, w: Math.max(20, maxX - minX), h: Math.max(20, maxY - minY) };
    }

    function centerView(resetTo100) {
      var ab = computeAllBounds();
      if (!ab) {
        state.view.zoom = 1;
        state.view.x = state.cssW / 2;
        state.view.y = state.cssH / 2;
      } else {
        var z = 1;
        if (!resetTo100) {
          var fitX = (state.cssW - 120) / ab.w;
          var fitY = (state.cssH - 120) / ab.h;
          z = Math.min(1, Math.max(0.45, Math.min(fitX, fitY)));
        }
        state.view.zoom = z;
        state.view.x = state.cssW / 2 - (ab.x + ab.w / 2) * z;
        state.view.y = state.cssH / 2 - (ab.y + ab.h / 2) * z;
      }
      updateHud();
      render();
    }

    function setZoomAt(newZoom, sx, sy) {
      var clamped = Math.max(0.25, Math.min(4, newZoom));
      var wPt = screenToWorld(sx, sy);
      state.view.zoom = clamped;
      state.view.x = sx - wPt.x * clamped;
      state.view.y = sy - wPt.y * clamped;
      updateHud();
      render();
    }

    function setTool(tool) {
      commitTextEdit();
      state.tool = tool;
      if (tool !== 'select') state.selectedId = null;
      var btns = document.querySelectorAll('.wb-tool-btn[data-wb-tool]');
      for (var i = 0; i < btns.length; i++) {
        btns[i].classList.toggle('active', btns[i].getAttribute('data-wb-tool') === tool);
      }
      updateCursor();
      updateHud();
      render();
    }

    function updateCursor() {
      if (state.spaceDown || (drag && drag.kind === 'pan')) {
        canvas.style.cursor = drag && drag.kind === 'pan' ? 'grabbing' : 'grab';
      } else if (state.tool === 'select') {
        canvas.style.cursor = 'default';
      } else if (state.tool === 'text') {
        canvas.style.cursor = 'text';
      } else if (state.tool === 'eraser') {
        canvas.style.cursor = 'not-allowed';
      } else {
        canvas.style.cursor = 'crosshair';
      }
    }

    function openTextEditor(el, worldPos) {
      if (!textEditor) return;
      state.editingId = el ? el.id : null;
      state.editingNewPos = el ? null : worldPos;
      var initial = el ? (el.text || '') : '';
      textEditor.value = initial;
      var pt;
      if (el && (el.type === 'rect' || el.type === 'diamond' || el.type === 'ellipse')) {
        var b = getElementBounds(el);
        pt = worldToScreen(b.x + 12, b.y + b.h / 2 - 18);
        textEditor.style.width = Math.max(130, Math.round(b.w * state.view.zoom - 24)) + 'px';
        textEditor.style.textAlign = 'center';
      } else if (el && el.type === 'text') {
        pt = worldToScreen(el.x, el.y);
        textEditor.style.width = '220px';
        textEditor.style.textAlign = 'left';
      } else {
        pt = worldToScreen(worldPos.x, worldPos.y);
        textEditor.style.width = '220px';
        textEditor.style.textAlign = 'left';
      }
      textEditor.style.left = Math.max(8, Math.min(state.cssW - 150, Math.round(pt.x))) + 'px';
      textEditor.style.top = Math.max(8, Math.min(state.cssH - 60, Math.round(pt.y))) + 'px';
      textEditor.classList.remove('td-hidden');
      textEditor.focus();
      textEditor.select();
      render();
    }

    function commitTextEdit() {
      if (!textEditor || textEditor.classList.contains('td-hidden')) return;
      var val = textEditor.value.trim();
      textEditor.classList.add('td-hidden');
      var editId = state.editingId;
      var newPos = state.editingNewPos;
      state.editingId = null;
      state.editingNewPos = null;

      if (editId) {
        var el = getElById(editId);
        if (el) {
          if (el.type === 'text' && !val) {
            state.elements = state.elements.filter(function (x) { return x.id !== editId; });
            if (state.selectedId === editId) state.selectedId = null;
          } else {
            el.text = val;
          }
          pushHistory();
        }
      } else if (newPos && val) {
        var created = {
          id: genId(),
          type: 'text',
          x: newPos.x,
          y: newPos.y,
          text: val,
          color: state.color,
          fontSize: 16,
          strokeWidth: state.strokeWidth
        };
        state.elements.push(created);
        state.selectedId = created.id;
        pushHistory();
      }
      render();
    }

    if (textEditor) {
      textEditor.addEventListener('blur', commitTextEdit);
      textEditor.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
          textEditor.classList.add('td-hidden');
          state.editingId = null;
          state.editingNewPos = null;
          render();
        } else if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          commitTextEdit();
        }
      });
    }

    function eraseAt(wx, wy) {
      var hit = findTopElementAt(wx, wy);
      if (!hit) return false;
      state.elements = state.elements.filter(function (x) { return x.id !== hit.id; });
      if (state.selectedId === hit.id) state.selectedId = null;
      hoveredEraseId = null;
      return true;
    }

    function getCanvasPos(e) {
      var r = canvas.getBoundingClientRect();
      return { sx: e.clientX - r.left, sy: e.clientY - r.top };
    }

    function snapAngle(x1, y1, x2, y2) {
      var dx = x2 - x1;
      var dy = y2 - y1;
      var len = Math.hypot(dx, dy);
      var ang = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
      return { x: x1 + Math.cos(ang) * len, y: y1 + Math.sin(ang) * len };
    }

    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    canvas.addEventListener('pointerdown', function (e) {
      commitTextEdit();
      var pos = getCanvasPos(e);
      var w = screenToWorld(pos.sx, pos.sy);
      canvas.setPointerCapture(e.pointerId);

      if (e.button === 1 || e.button === 2 || state.spaceDown) {
        drag = { kind: 'pan', startSx: pos.sx, startSy: pos.sy, origVx: state.view.x, origVy: state.view.y };
        updateCursor();
        return;
      }

      if (state.tool === 'eraser') {
        var did = eraseAt(w.x, w.y);
        drag = { kind: 'erase', erasedAny: did };
        render();
        return;
      }

      if (state.tool === 'text') {
        var existingText = findTopElementAt(w.x, w.y);
        if (existingText && (existingText.type === 'text' || existingText.type === 'rect' || existingText.type === 'diamond' || existingText.type === 'ellipse')) {
          openTextEditor(existingText, null);
        } else {
          openTextEditor(null, w);
        }
        return;
      }

      if (state.tool === 'select') {
        var curSel = getElById(state.selectedId);
        if (curSel) {
          var hHit = findHandleAt(curSel, w.x, w.y);
          if (hHit) {
            drag = { kind: 'resize', el: curSel, handleId: hHit.id, orig: JSON.parse(JSON.stringify(curSel)), moved: false };
            return;
          }
        }
        var hit = findTopElementAt(w.x, w.y);
        if (hit) {
          state.selectedId = hit.id;
          drag = { kind: 'move', el: hit, startWx: w.x, startWy: w.y, orig: JSON.parse(JSON.stringify(hit)), moved: false };
          render();
          return;
        }
        state.selectedId = null;
        drag = { kind: 'pan', startSx: pos.sx, startSy: pos.sy, origVx: state.view.x, origVy: state.view.y };
        updateCursor();
        render();
        return;
      }

      if (state.tool === 'pencil') {
        var pDraft = { id: genId(), type: 'pencil', points: [{ x: w.x, y: w.y }], color: state.color, strokeWidth: state.strokeWidth };
        drag = { kind: 'create', draft: pDraft };
        render();
        return;
      }

      if (state.tool === 'line' || state.tool === 'arrow') {
        var lDraft = { id: genId(), type: state.tool, x1: w.x, y1: w.y, x2: w.x, y2: w.y, color: state.color, strokeWidth: state.strokeWidth };
        drag = { kind: 'create', draft: lDraft };
        render();
        return;
      }

      var sDraft = { id: genId(), type: state.tool, x: w.x, y: w.y, w: 0, h: 0, color: state.color, strokeWidth: state.strokeWidth, text: '' };
      drag = { kind: 'create', draft: sDraft };
      render();
    });

    canvas.addEventListener('pointermove', function (e) {
      var pos = getCanvasPos(e);
      var w = screenToWorld(pos.sx, pos.sy);

      if (!drag) {
        if (state.tool === 'eraser') {
          var over = findTopElementAt(w.x, w.y);
          var nid = over ? over.id : null;
          if (nid !== hoveredEraseId) { hoveredEraseId = nid; render(); }
        }
        return;
      }

      if (drag.kind === 'pan') {
        state.view.x = drag.origVx + (pos.sx - drag.startSx);
        state.view.y = drag.origVy + (pos.sy - drag.startSy);
        render();
        return;
      }

      if (drag.kind === 'erase') {
        if (eraseAt(w.x, w.y)) { drag.erasedAny = true; render(); }
        return;
      }

      if (drag.kind === 'move') {
        var dx = w.x - drag.startWx;
        var dy = w.y - drag.startWy;
        if (Math.abs(dx) > 1 || Math.abs(dy) > 1) drag.moved = true;
        var el = drag.el;
        var o = drag.orig;
        if (el.type === 'line' || el.type === 'arrow') {
          el.x1 = o.x1 + dx; el.y1 = o.y1 + dy; el.x2 = o.x2 + dx; el.y2 = o.y2 + dy;
        } else if (el.type === 'pencil') {
          el.points = o.points.map(function (pt) { return { x: pt.x + dx, y: pt.y + dy }; });
        } else {
          el.x = o.x + dx; el.y = o.y + dy;
        }
        render();
        return;
      }

      if (drag.kind === 'resize') {
        drag.moved = true;
        var rel = drag.el;
        var ro = drag.orig;
        if (rel.type === 'line' || rel.type === 'arrow') {
          if (drag.handleId === 'p1') { rel.x1 = w.x; rel.y1 = w.y; }
          else { rel.x2 = w.x; rel.y2 = w.y; }
        } else {
          var left = ro.x, top = ro.y, right = ro.x + ro.w, bottom = ro.y + ro.h;
          if (drag.handleId === 'nw') { left = w.x; top = w.y; }
          else if (drag.handleId === 'ne') { right = w.x; top = w.y; }
          else if (drag.handleId === 'se') { right = w.x; bottom = w.y; }
          else if (drag.handleId === 'sw') { left = w.x; bottom = w.y; }
          rel.x = Math.min(left, right);
          rel.y = Math.min(top, bottom);
          rel.w = Math.max(24, Math.abs(right - left));
          rel.h = Math.max(24, Math.abs(bottom - top));
        }
        render();
        return;
      }

      if (drag.kind === 'create') {
        var d = drag.draft;
        if (d.type === 'pencil') {
          var lastPt = d.points[d.points.length - 1];
          if (Math.hypot(w.x - lastPt.x, w.y - lastPt.y) > 2.2) {
            d.points.push({ x: w.x, y: w.y });
          }
        } else if (d.type === 'line' || d.type === 'arrow') {
          if (e.shiftKey) {
            var snapped = snapAngle(d.x1, d.y1, w.x, w.y);
            d.x2 = snapped.x; d.y2 = snapped.y;
          } else {
            d.x2 = w.x; d.y2 = w.y;
          }
        } else {
          d.w = w.x - d.x;
          d.h = w.y - d.y;
          if (e.shiftKey) {
            var side = Math.max(Math.abs(d.w), Math.abs(d.h));
            d.w = d.w < 0 ? -side : side;
            d.h = d.h < 0 ? -side : side;
          }
        }
        render();
      }
    });

    function finishDrag() {
      if (!drag) return;
      var cur = drag;
      drag = null;
      updateCursor();

      if (cur.kind === 'erase') {
        if (cur.erasedAny) pushHistory();
        render();
        return;
      }
      if (cur.kind === 'move' || cur.kind === 'resize') {
        if (cur.moved) pushHistory();
        render();
        return;
      }
      if (cur.kind === 'create' && cur.draft) {
        var d = cur.draft;
        var valid = true;
        if (d.type === 'rect' || d.type === 'diamond' || d.type === 'ellipse') {
          var nb = getElementBounds(d);
          d.x = nb.x; d.y = nb.y; d.w = nb.w; d.h = nb.h;
          if (d.w < 8 && d.h < 8) valid = false;
        } else if (d.type === 'line' || d.type === 'arrow') {
          if (Math.hypot(d.x2 - d.x1, d.y2 - d.y1) < 6) valid = false;
        } else if (d.type === 'pencil') {
          if (d.points.length < 2) valid = false;
        }
        if (valid) {
          state.elements.push(d);
          state.selectedId = d.id;
          pushHistory();
          if (d.type === 'rect' || d.type === 'diamond' || d.type === 'ellipse') {
            setTool('select');
            state.selectedId = d.id;
          }
        }
        render();
      }
    }

    canvas.addEventListener('pointerup', finishDrag);
    canvas.addEventListener('pointercancel', finishDrag);

    canvas.addEventListener('dblclick', function (e) {
      var pos = getCanvasPos(e);
      var w = screenToWorld(pos.sx, pos.sy);
      var hit = findTopElementAt(w.x, w.y);
      if (hit && (hit.type === 'rect' || hit.type === 'diamond' || hit.type === 'ellipse' || hit.type === 'text')) {
        state.selectedId = hit.id;
        openTextEditor(hit, null);
      } else {
        openTextEditor(null, w);
      }
    });

    canvas.addEventListener('wheel', function (e) {
      e.preventDefault();
      var pos = getCanvasPos(e);
      var factor = e.deltaY < 0 ? 1.12 : 0.89;
      setZoomAt(state.view.zoom * factor, pos.sx, pos.sy);
    }, { passive: false });

    function undoBoard() {
      if (state.undoStack.length <= 1) return;
      var cur = state.undoStack.pop();
      state.redoStack.push(cur);
      state.elements = cloneElements(state.undoStack[state.undoStack.length - 1]);
      state.selectedId = null;
      saveBoardLocal();
      updateHud();
      render();
    }

    function redoBoard() {
      if (!state.redoStack.length) return;
      var next = state.redoStack.pop();
      state.undoStack.push(cloneElements(next));
      state.elements = cloneElements(next);
      state.selectedId = null;
      saveBoardLocal();
      updateHud();
      render();
    }

    function deleteSelected() {
      if (!state.selectedId) return;
      state.elements = state.elements.filter(function (x) { return x.id !== state.selectedId; });
      state.selectedId = null;
      pushHistory();
      render();
    }

    function duplicateSelected() {
      var sel = getElById(state.selectedId);
      if (!sel) return;
      var copy = JSON.parse(JSON.stringify(sel));
      copy.id = genId();
      if (copy.type === 'line' || copy.type === 'arrow') {
        copy.x1 += 24; copy.y1 += 24; copy.x2 += 24; copy.y2 += 24;
      } else if (copy.type === 'pencil') {
        copy.points = copy.points.map(function (pt) { return { x: pt.x + 24, y: pt.y + 24 }; });
      } else {
        copy.x += 24; copy.y += 24;
      }
      state.elements.push(copy);
      state.selectedId = copy.id;
      pushHistory();
      render();
    }

    function exportBoardPng() {
      var ab = computeAllBounds();
      var pad = 48;
      var bx = ab ? ab.x - pad : -320;
      var by = ab ? ab.y - pad : -200;
      var bw = ab ? Math.max(320, ab.w + pad * 2) : 640;
      var bh = ab ? Math.max(200, ab.h + pad * 2) : 400;
      var scale = 2;
      var out = document.createElement('canvas');
      out.width = Math.round(bw * scale);
      out.height = Math.round(bh * scale);
      var octx = out.getContext('2d');
      octx.scale(scale, scale);
      octx.fillStyle = state.lightMode ? '#f8fafc' : '#0c0e13';
      octx.fillRect(0, 0, bw, bh);
      octx.translate(-bx, -by);
      for (var i = 0; i < state.elements.length; i++) {
        drawElement(octx, state.elements[i], false);
      }
      out.toBlob(function (blob) {
        if (!blob) { toast('Ошибка экспорта PNG.', 'err'); return; }
        downloadBlob(blob, 'whiteboard-' + dateStamp() + '.png');
        toast('Схема сохранена в PNG.', 'ok');
      }, 'image/png');
    }

    function exportBoardSvg() {
      var ab = computeAllBounds();
      var pad = 48;
      var bx = ab ? Math.floor(ab.x - pad) : -320;
      var by = ab ? Math.floor(ab.y - pad) : -200;
      var bw = ab ? Math.ceil(Math.max(320, ab.w + pad * 2)) : 640;
      var bh = ab ? Math.ceil(Math.max(200, ab.h + pad * 2)) : 400;
      var bg = state.lightMode ? '#f8fafc' : '#0c0e13';
      var parts = [
        '<svg xmlns="http://www.w3.org/2000/svg" width="' + bw + '" height="' + bh + '" viewBox="' + bx + ' ' + by + ' ' + bw + ' ' + bh + '">',
        '<rect x="' + bx + '" y="' + by + '" width="' + bw + '" height="' + bh + '" fill="' + bg + '"/>'
      ];

      function svgShapeText(text, cx, cy) {
        if (!text || !String(text).trim()) return '';
        var lines = String(text).split('\n');
        var lineH = 20;
        var startY = cy - ((lines.length - 1) * lineH) / 2;
        var out = '';
        for (var i = 0; i < lines.length; i++) {
          var isSub = i > 0;
          var fillCol = isSub ? (state.lightMode ? '#475569' : '#94a3b8') : (state.lightMode ? '#0f172a' : '#f8fafc');
          out += '<text x="' + cx.toFixed(1) + '" y="' + (startY + i * lineH).toFixed(1) + '" fill="' + fillCol + '" font-family="Inter, Arial, sans-serif" font-size="' + (isSub ? '12' : '14.5') + '" font-weight="' + (isSub ? '500' : '700') + '" text-anchor="middle" dominant-baseline="central">' + escapeHtml(lines[i]) + '</text>';
        }
        return out;
      }

      for (var i = 0; i < state.elements.length; i++) {
        var el = state.elements[i];
        var stroke = resolveStroke(el.color);
        var fill = resolveFill(el.color);
        var sw = el.strokeWidth || 2.5;

        if (el.type === 'rect') {
          var b = getElementBounds(el);
          parts.push('<rect x="' + b.x.toFixed(1) + '" y="' + b.y.toFixed(1) + '" width="' + b.w.toFixed(1) + '" height="' + b.h.toFixed(1) + '" rx="10" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + sw + '"/>');
          if (el.text) parts.push(svgShapeText(el.text, b.x + b.w / 2, b.y + b.h / 2));
        } else if (el.type === 'diamond') {
          var db = getElementBounds(el);
          var cx = db.x + db.w / 2;
          var cy = db.y + db.h / 2;
          var pts = cx.toFixed(1) + ',' + db.y.toFixed(1) + ' ' + (db.x + db.w).toFixed(1) + ',' + cy.toFixed(1) + ' ' + cx.toFixed(1) + ',' + (db.y + db.h).toFixed(1) + ' ' + db.x.toFixed(1) + ',' + cy.toFixed(1);
          parts.push('<polygon points="' + pts + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + sw + '" stroke-linejoin="round"/>');
          if (el.text) parts.push(svgShapeText(el.text, cx, cy));
        } else if (el.type === 'ellipse') {
          var eb = getElementBounds(el);
          parts.push('<ellipse cx="' + (eb.x + eb.w / 2).toFixed(1) + '" cy="' + (eb.y + eb.h / 2).toFixed(1) + '" rx="' + (eb.w / 2).toFixed(1) + '" ry="' + (eb.h / 2).toFixed(1) + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + sw + '"/>');
          if (el.text) parts.push(svgShapeText(el.text, eb.x + eb.w / 2, eb.y + eb.h / 2));
        } else if (el.type === 'line' || el.type === 'arrow') {
          parts.push('<line x1="' + el.x1.toFixed(1) + '" y1="' + el.y1.toFixed(1) + '" x2="' + el.x2.toFixed(1) + '" y2="' + el.y2.toFixed(1) + '" stroke="' + stroke + '" stroke-width="' + sw + '" stroke-linecap="round"/>');
          if (el.type === 'arrow') {
            var ang = Math.atan2(el.y2 - el.y1, el.x2 - el.x1);
            var hl = Math.max(11, sw * 4.5);
            var ax = el.x2 - hl * Math.cos(ang - 0.44);
            var ay = el.y2 - hl * Math.sin(ang - 0.44);
            var bx2 = el.x2 - hl * Math.cos(ang + 0.44);
            var by2 = el.y2 - hl * Math.sin(ang + 0.44);
            parts.push('<polygon points="' + el.x2.toFixed(1) + ',' + el.y2.toFixed(1) + ' ' + ax.toFixed(1) + ',' + ay.toFixed(1) + ' ' + bx2.toFixed(1) + ',' + by2.toFixed(1) + '" fill="' + stroke + '"/>');
          }
        } else if (el.type === 'pencil' && el.points && el.points.length) {
          var dStr = 'M ' + el.points[0].x.toFixed(1) + ' ' + el.points[0].y.toFixed(1);
          for (var pi = 1; pi < el.points.length; pi++) {
            dStr += ' L ' + el.points[pi].x.toFixed(1) + ' ' + el.points[pi].y.toFixed(1);
          }
          parts.push('<path d="' + dStr + '" fill="none" stroke="' + stroke + '" stroke-width="' + sw + '" stroke-linecap="round" stroke-linejoin="round"/>');
        } else if (el.type === 'text' && el.text) {
          var fs = el.fontSize || 16;
          var tlines = String(el.text).split('\n');
          for (var ti2 = 0; ti2 < tlines.length; ti2++) {
            parts.push('<text x="' + el.x.toFixed(1) + '" y="' + (el.y + fs + ti2 * fs * 1.38).toFixed(1) + '" fill="' + stroke + '" font-family="Inter, Arial, sans-serif" font-size="' + fs + '" font-weight="600">' + escapeHtml(tlines[ti2]) + '</text>');
          }
        }
      }

      parts.push('</svg>');
      downloadBlob(new Blob([parts.join('\n')], { type: 'image/svg+xml;charset=utf-8' }), 'whiteboard-' + dateStamp() + '.svg');
      toast('Векторная схема сохранена в SVG.', 'ok');
    }

    function applyBoardTheme() {
      stage.classList.toggle('light-board', state.lightMode);
      if (themeToggleBtn) {
        themeToggleBtn.innerHTML = (state.lightMode ? ico('moon', 13) : ico('sun', 13)) +
          '<span>' + (state.lightMode ? 'Тёмная' : 'Светлая') + '</span>';
      }
      render();
    }

    // Bind Whiteboard Toolbar Controls
    var toolBtns = document.querySelectorAll('.wb-tool-btn[data-wb-tool]');
    for (var tb = 0; tb < toolBtns.length; tb++) {
      toolBtns[tb].addEventListener('click', function () {
        setTool(this.getAttribute('data-wb-tool') || 'select');
      });
    }

    var swatches = document.querySelectorAll('.wb-swatch[data-wb-color]');
    for (var swi = 0; swi < swatches.length; swi++) {
      swatches[swi].addEventListener('click', function () {
        var c = this.getAttribute('data-wb-color') || 'sapphire';
        state.color = c;
        for (var k = 0; k < swatches.length; k++) {
          swatches[k].classList.toggle('active', swatches[k].getAttribute('data-wb-color') === c);
        }
        var sel = getElById(state.selectedId);
        if (sel) {
          sel.color = c;
          pushHistory();
          render();
        }
      });
    }

    var strokeBtns = document.querySelectorAll('.wb-stroke-btn[data-wb-stroke]');
    for (var sti = 0; sti < strokeBtns.length; sti++) {
      strokeBtns[sti].addEventListener('click', function () {
        var w = parseFloat(this.getAttribute('data-wb-stroke')) || 2.5;
        state.strokeWidth = w;
        for (var k = 0; k < strokeBtns.length; k++) {
          strokeBtns[k].classList.toggle('active', parseFloat(strokeBtns[k].getAttribute('data-wb-stroke')) === w);
        }
        var sel = getElById(state.selectedId);
        if (sel) {
          sel.strokeWidth = w;
          pushHistory();
          render();
        }
      });
    }

    var btnUndo = document.getElementById('wbUndo');
    var btnRedo = document.getElementById('wbRedo');
    var btnZoomOut = document.getElementById('wbZoomOut');
    var btnZoomIn = document.getElementById('wbZoomIn');
    var btnClear = document.getElementById('wbClear');
    var btnStarter = document.getElementById('wbStarter');
    var btnPng = document.getElementById('wbExportPng');
    var btnSvg = document.getElementById('wbExportSvg');

    if (btnUndo) btnUndo.addEventListener('click', undoBoard);
    if (btnRedo) btnRedo.addEventListener('click', redoBoard);
    if (btnZoomOut) btnZoomOut.addEventListener('click', function () { setZoomAt(state.view.zoom * 0.85, state.cssW / 2, state.cssH / 2); });
    if (btnZoomIn) btnZoomIn.addEventListener('click', function () { setZoomAt(state.view.zoom * 1.18, state.cssW / 2, state.cssH / 2); });
    if (zoomLabelBtn) zoomLabelBtn.addEventListener('click', function () { centerView(true); });
    if (themeToggleBtn) themeToggleBtn.addEventListener('click', function () { state.lightMode = !state.lightMode; saveBoardLocal(); applyBoardTheme(); });
    if (btnClear) btnClear.addEventListener('click', function () {
      state.elements = [];
      state.selectedId = null;
      pushHistory();
      render();
      toast('Доска очищена.', 'ok');
    });
    if (btnStarter) btnStarter.addEventListener('click', function () {
      state.elements = createStarterElements();
      state.selectedId = null;
      pushHistory();
      centerView(false);
      toast('Восстановлена стартовая схема.', 'ok');
    });
    if (btnPng) btnPng.addEventListener('click', exportBoardPng);
    if (btnSvg) btnSvg.addEventListener('click', exportBoardSvg);

    // Keyboard shortcuts when Board tab is active
    window.addEventListener('keydown', function (e) {
      if (activeMainTab !== 'board') return;
      var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || (e.target && e.target.isContentEditable)) return;

      var k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && k === 'z') {
        e.preventDefault();
        if (e.shiftKey) redoBoard(); else undoBoard();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && k === 'y') {
        e.preventDefault();
        redoBoard();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && k === 'd') {
        e.preventDefault();
        duplicateSelected();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && k === 's') {
        e.preventDefault();
        exportBoardPng();
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        if (!state.spaceDown) { state.spaceDown = true; updateCursor(); }
        return;
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (state.selectedId) { e.preventDefault(); deleteSelected(); }
        return;
      }
      if (e.key === 'Escape') {
        state.selectedId = null;
        setTool('select');
        return;
      }
      if (!e.ctrlKey && !e.metaKey && !e.altKey) {
        if (k === 'v') setTool('select');
        else if (k === 'r') setTool('rect');
        else if (k === 'd') setTool('diamond');
        else if (k === 'o') setTool('ellipse');
        else if (k === 'a') setTool('arrow');
        else if (k === 'l') setTool('line');
        else if (k === 'p') setTool('pencil');
        else if (k === 't') setTool('text');
        else if (k === 'e') setTool('eraser');
        else if (k === '0') centerView(true);
        else if (e.key === '+' || e.key === '=') setZoomAt(state.view.zoom * 1.15, state.cssW / 2, state.cssH / 2);
        else if (e.key === '-') setZoomAt(state.view.zoom * 0.87, state.cssW / 2, state.cssH / 2);
      }
    });

    window.addEventListener('keyup', function (e) {
      if (e.code === 'Space' && state.spaceDown) {
        state.spaceDown = false;
        updateCursor();
      }
    });

    window.addEventListener('resize', function () {
      if (activeMainTab === 'board') resizeCanvas();
    });

    if (typeof ResizeObserver === 'function') {
      var ro = new ResizeObserver(function () {
        if (activeMainTab === 'board') resizeCanvas();
      });
      ro.observe(stage);
    }

    // Restore persisted board or seed starter diagram
    var restored = null;
    try {
      var saved = localStorage.getItem(WB_STORAGE_KEY);
      if (saved) restored = JSON.parse(saved);
    } catch (_e) { /* ignore */ }
    if (restored && Array.isArray(restored.elements) && restored.elements.length > 0) {
      state.elements = restored.elements;
      state.lightMode = !!restored.lightMode;
    } else {
      state.elements = createStarterElements();
    }
    state.undoStack = [cloneElements(state.elements)];
    applyBoardTheme();
    updateHud();

    whiteboardApi = {
      onShow: function () {
        requestAnimationFrame(function () {
          resizeCanvas();
          render();
        });
      }
    };
  })();

  // Global Ctrl+S in Docs Editor
  window.addEventListener('keydown', function (e) {
    if (activeMainTab === 'editor' && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      updateEditorPreview(true);
      toast('Документ сохранён локально.', 'ok');
    }
  });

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
    toast('Текст загружен в Редактор.', 'ok');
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
        toast('Текст открыт в Редакторе.', 'ok');
      }
    }).catch(function () {});
  })();

  // ── Giga AI Live Studio Bridge ──────────────────────────────────────────────
  (function registerDocsAiBridge() {
    var RE_SCRIPT_TAG = new RegExp('<' + 'script\\b[^>]*>[\\s\\S]*?<' + '/script\\s*>', 'gi');
    var RE_STYLE_TAG = new RegExp('<' + 'style\\b[^>]*>[\\s\\S]*?<' + '/style\\s*>', 'gi');
    var RE_DANGEROUS_BLOCK = new RegExp('<(iframe|object|embed|form|meta|link)\\b[^>]*>[\\s\\S]*?<' + '/\\1\\s*>', 'gi');

    function decodeBasicEntities(str) {
      return String(str || '')
        .replace(/&nbsp;/gi, ' ')
        .replace(/&amp;/gi, '&')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/&quot;/gi, '"')
        .replace(/&#39;/gi, "'");
    }

    function sanitizeAndNormalizeToMarkdown(raw) {
      var s = String(raw == null ? '' : raw).replace(/\r\n/g, '\n');
      // Strip script/style/dangerous blocks & inline event handlers
      s = s.replace(RE_SCRIPT_TAG, '');
      s = s.replace(RE_STYLE_TAG, '');
      s = s.replace(RE_DANGEROUS_BLOCK, '');
      s = s.replace(/<(script|iframe|object|embed|meta|link)\b[^>]*\/?>/gi, '');
      s = s.replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
      s = s.replace(/javascript\s*:/gi, '');

      // If input contains common HTML block/inline tags, convert cleanly to Markdown
      if (/<(h[1-4]|p|div|br|ul|ol|li|strong|b|em|i|table|thead|tbody|tr|th|td|blockquote|hr)\b/i.test(s)) {
        // Tables -> Markdown tables
        s = s.replace(/<table\b[^>]*>([\s\S]*?)<\/table>/gi, function (_m, inner) {
          var rowMatches = inner.match(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi) || [];
          var mdRows = [];
          for (var r = 0; r < rowMatches.length; r++) {
            var cells = rowMatches[r].match(/<(th|td)\b[^>]*>[\s\S]*?<\/\1>/gi) || [];
            var cleanCells = [];
            for (var ci = 0; ci < cells.length; ci++) {
              cleanCells.push(cells[ci].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim());
            }
            if (cleanCells.length) {
              mdRows.push('| ' + cleanCells.join(' | ') + ' |');
              if (r === 0) {
                var seps = [];
                for (var si = 0; si < cleanCells.length; si++) seps.push('---');
                mdRows.push('| ' + seps.join(' | ') + ' |');
              }
            }
          }
          return '\n\n' + mdRows.join('\n') + '\n\n';
        });

        // Ordered lists
        s = s.replace(/<ol\b[^>]*>([\s\S]*?)<\/ol>/gi, function (_m, inner) {
          var idx = 0;
          return '\n\n' + inner.replace(/<li\b[^>]*>([\s\S]*?)<\/li>/gi, function (_lm, liBody) {
            idx += 1;
            return idx + '. ' + liBody.trim() + '\n';
          }) + '\n';
        });

        // Unordered lists
        s = s.replace(/<ul\b[^>]*>([\s\S]*?)<\/ul>/gi, function (_m, inner) {
          return '\n\n' + inner.replace(/<li\b[^>]*>([\s\S]*?)<\/li>/gi, function (_lm, liBody) {
            return '- ' + liBody.trim() + '\n';
          }) + '\n';
        });

        s = s
          .replace(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi, '\n\n# $1\n\n')
          .replace(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi, '\n\n## $1\n\n')
          .replace(/<h3\b[^>]*>([\s\S]*?)<\/h3>/gi, '\n\n### $1\n\n')
          .replace(/<h4\b[^>]*>([\s\S]*?)<\/h4>/gi, '\n\n#### $1\n\n')
          .replace(/<blockquote\b[^>]*>([\s\S]*?)<\/blockquote>/gi, function (_m, body) {
            return '\n\n> ' + body.replace(/<[^>]+>/g, '').trim().replace(/\n/g, '\n> ') + '\n\n';
          })
          .replace(/<(strong|b)\b[^>]*>([\s\S]*?)<\/\1>/gi, '**$2**')
          .replace(/<(em|i)\b[^>]*>([\s\S]*?)<\/\1>/gi, '*$2*')
          .replace(/<code\b[^>]*>([\s\S]*?)<\/code>/gi, function (_m, code) {
            return BT + code.replace(/<[^>]+>/g, '') + BT;
          })
          .replace(/<hr\b[^>]*\/?>/gi, '\n\n---\n\n')
          .replace(/<br\b[^>]*\/?>/gi, '\n')
          .replace(/<\/(p|div|section|article)>/gi, '\n\n')
          .replace(/<[^>]+>/g, '');

        s = decodeBasicEntities(s).replace(/\n{3,}/g, '\n\n').trim();
      }
      return s.trim();
    }

    window.GIGA_AI_STUDIO_BRIDGE = function (tool, cmd) {
      if (tool !== 'docs') return { ok: false, error: 'tool_mismatch' };
      var c = (cmd && typeof cmd === 'object') ? cmd : {};
      var applied = [];

      switchMainTab('editor');

      if (docTitleInput && typeof c.title === 'string' && c.title.trim()) {
        docTitleInput.value = c.title.trim();
        applied.push('title');
      }

      var rawBody =
        typeof c.htmlOrMarkdown === 'string' ? c.htmlOrMarkdown :
        typeof c.markdown === 'string' ? c.markdown :
        typeof c.content === 'string' ? c.content :
        typeof c.html === 'string' ? c.html :
        typeof c.text === 'string' ? c.text : '';

      if (docTextarea && rawBody.trim()) {
        var cleanMd = sanitizeAndNormalizeToMarkdown(rawBody);
        var isAppend = c.mode === 'append' || c.append === true;
        if (isAppend && docTextarea.value.trim()) {
          docTextarea.value = docTextarea.value.replace(/\s+$/, '') + '\n\n' + cleanMd;
          applied.push('append');
        } else {
          docTextarea.value = cleanMd;
          applied.push('replace');
        }
      }

      updateEditorPreview(true);
      toast('Giga AI оформил документ', 'ok');
      return { ok: true, applied: applied.length ? applied.join(', ') : 'updated' };
    };

    try {
      var rawPending = sessionStorage.getItem('giga_ai_pending_studio_cmd');
      if (rawPending) {
        var parsedPending = JSON.parse(rawPending);
        if (parsedPending && parsedPending.tool === 'docs' && typeof parsedPending.ts === 'number' && (Date.now() - parsedPending.ts) < 120000) {
          sessionStorage.removeItem('giga_ai_pending_studio_cmd');
          setTimeout(function () {
            try {
              window.GIGA_AI_STUDIO_BRIDGE(parsedPending.tool, parsedPending.command || {});
            } catch (_e) {}
          }, 250);
        }
      }
    } catch (_e) {}
  })();
})();`;

export const STUDIO_DROP_CLIENT_SCRIPT: string = String.raw`(function () {
  'use strict';

  var CHUNK_SIZE = 64 * 1024;
  var BUFFER_LOW_THRESHOLD = 256 * 1024;
  var MAX_BUFFERED_AMOUNT = 1024 * 1024;
  var COMPACT_THRESHOLD_BYTES = 32 * 1024 * 1024;
  var DEFAULT_ICE_SERVERS = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' }
  ];
  var ICE_SERVERS = DEFAULT_ICE_SERVERS.slice();
  var iceServersPromise = null;

  function normalizeIceServers(raw) {
    var list = Array.isArray(raw) ? raw : (raw && Array.isArray(raw.iceServers) ? raw.iceServers : null);
    if (!list || !list.length) return null;
    var valid = list.filter(function (s) {
      return s && (typeof s.urls === 'string' ? s.urls.length > 0 : (Array.isArray(s.urls) && s.urls.length > 0));
    });
    return valid.length ? valid : null;
  }

  function loadDropIceServers() {
    if (iceServersPromise) return iceServersPromise;
    var loader = (window.STUDIO_AI && typeof window.STUDIO_AI.getIceServers === 'function')
      ? Promise.resolve().then(function () { return window.STUDIO_AI.getIceServers(); })
      : fetch('/api/webrtc/ice', { headers: { Accept: 'application/json' } }).then(function (r) {
          return r.ok ? r.json() : null;
        });
    var timeout = new Promise(function (resolve) { setTimeout(function () { resolve(null); }, 1800); });
    iceServersPromise = Promise.race([loader.catch(function () { return null; }), timeout]).then(function (data) {
      var parsed = normalizeIceServers(data);
      if (parsed) ICE_SERVERS = parsed;
      return ICE_SERVERS;
    }).catch(function () {
      return ICE_SERVERS;
    });
    return iceServersPromise;
  }
  var NAME_KEY = 'gigastudio_drop_name_v1';
  var PEER_KEY = 'gigastudio_drop_peer_v1';

  var DROP_SVG = {
    desktop: '<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8"/><path d="M12 17v4"/>',
    mobile: '<rect x="6" y="2" width="12" height="20" rx="2.5"/><circle cx="12" cy="18" r="0.8" fill="currentColor"/>',
    tablet: '<rect x="4" y="2" width="16" height="20" rx="2.5"/><circle cx="12" cy="18" r="0.8" fill="currentColor"/>',
    download: '<path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M4 19h16"/>',
    upload: '<path d="M12 15V3"/><path d="M7 8l5-5 5 5"/><path d="M4 19h16"/>',
    send: '<path d="M22 2 11 13"/><polygon points="22,2 15,22 11,13 2,9"/>',
    close: '<path d="M18 6 6 18"/><path d="M6 6l12 12"/>',
    paperclip: '<path d="M21.4 11.1l-9.2 9.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5"/>',
    arrowDown: '<path d="M12 5v14"/><path d="M6 13l6 6 6-6"/>',
    arrowUp: '<path d="M12 19V5"/><path d="M6 11l6-6 6 6"/>',
    check: '<path d="M20 6 9 17l-5-5"/>'
  };

  function ico(name, size) {
    var sz = size || 14;
    return '<svg class="st-ico" width="' + sz + '" height="' + sz + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (DROP_SVG[name] || '') + '</svg>';
  }

  // ── Pure-JS ISO/IEC 18004 QR Code Encoder (Byte Mode, EC-L, Versions 1..9) ──
  var QR_VERSIONS = [
    null,
    { total: 26, data: 19, ec: 7, blocks: 1, align: [] },
    { total: 44, data: 34, ec: 10, blocks: 1, align: [6, 18] },
    { total: 70, data: 55, ec: 15, blocks: 1, align: [6, 22] },
    { total: 100, data: 80, ec: 20, blocks: 1, align: [6, 26] },
    { total: 134, data: 108, ec: 26, blocks: 1, align: [6, 30] },
    { total: 172, data: 136, ec: 18, blocks: 2, align: [6, 34] },
    { total: 196, data: 156, ec: 20, blocks: 2, align: [6, 22, 38] },
    { total: 242, data: 194, ec: 24, blocks: 2, align: [6, 24, 42] },
    { total: 292, data: 232, ec: 30, blocks: 2, align: [6, 26, 46] }
  ];

  function gfMul(x, y) {
    var z = 0;
    for (var i = 7; i >= 0; i--) {
      z = (z << 1) ^ ((z >> 7) * 0x11d);
      z ^= ((y >> i) & 1) * x;
    }
    return z;
  }

  function rsGenerator(degree) {
    var coeffs = [1];
    var root = 1;
    for (var i = 0; i < degree; i++) {
      var next = new Array(coeffs.length + 1);
      for (var j = 0; j < next.length; j++) next[j] = 0;
      for (var k = 0; k < coeffs.length; k++) {
        next[k] ^= coeffs[k];
        next[k + 1] ^= gfMul(coeffs[k], root);
      }
      coeffs = next;
      root = gfMul(root, 2);
    }
    return coeffs.slice(1);
  }

  function rsRemainder(data, gen) {
    var rem = new Array(gen.length);
    for (var i = 0; i < rem.length; i++) rem[i] = 0;
    for (var di = 0; di < data.length; di++) {
      var factor = data[di] ^ rem.shift();
      rem.push(0);
      for (var gi = 0; gi < gen.length; gi++) {
        rem[gi] ^= gfMul(gen[gi], factor);
      }
    }
    return rem;
  }

  function utf8Bytes(str) {
    if (typeof TextEncoder !== 'undefined') {
      return Array.prototype.slice.call(new TextEncoder().encode(str));
    }
    var out = [];
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c < 128) out.push(c);
      else if (c < 2048) { out.push(0xc0 | (c >> 6), 0x80 | (c & 63)); }
      else { out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63)); }
    }
    return out;
  }

  function encodeQrMatrix(text) {
    var bytes = utf8Bytes(String(text || ''));
    var ver = 1;
    while (ver <= 9 && bytes.length > QR_VERSIONS[ver].data - 2) ver++;
    if (ver > 9) {
      ver = 9;
      bytes = bytes.slice(0, QR_VERSIONS[9].data - 2);
    }
    var spec = QR_VERSIONS[ver];
    var size = ver * 4 + 17;

    // Bit buffer: mode 0100 (Byte) + 8-bit length + bytes + terminator + pad
    var bits = [];
    function pushBits(val, len) {
      for (var i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
    }
    pushBits(4, 4);
    pushBits(bytes.length, 8);
    for (var bi = 0; bi < bytes.length; bi++) pushBits(bytes[bi], 8);
    var capBits = spec.data * 8;
    var termLen = Math.min(4, capBits - bits.length);
    for (var ti = 0; ti < termLen; ti++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);

    var dataCodewords = [];
    for (var ci = 0; ci < bits.length; ci += 8) {
      var b = 0;
      for (var k = 0; k < 8; k++) b = (b << 1) | bits[ci + k];
      dataCodewords.push(b);
    }
    var padToggle = 0;
    while (dataCodewords.length < spec.data) {
      dataCodewords.push(padToggle ? 0x11 : 0xec);
      padToggle ^= 1;
    }

    // Split into RS blocks & interleave
    var blockDataLen = Math.floor(spec.data / spec.blocks);
    var gen = rsGenerator(spec.ec);
    var dataBlocks = [];
    var ecBlocks = [];
    for (var bl = 0; bl < spec.blocks; bl++) {
      var slice = dataCodewords.slice(bl * blockDataLen, (bl + 1) * blockDataLen);
      dataBlocks.push(slice);
      ecBlocks.push(rsRemainder(slice, gen));
    }

    var allCodewords = [];
    for (var di = 0; di < blockDataLen; di++) {
      for (var b1 = 0; b1 < spec.blocks; b1++) allCodewords.push(dataBlocks[b1][di]);
    }
    for (var ei = 0; ei < spec.ec; ei++) {
      for (var b2 = 0; b2 < spec.blocks; b2++) allCodewords.push(ecBlocks[b2][ei]);
    }

    var modules = [];
    var isFunc = [];
    for (var r = 0; r < size; r++) {
      modules.push(new Array(size));
      isFunc.push(new Array(size));
      for (var c = 0; c < size; c++) { modules[r][c] = 0; isFunc[r][c] = 0; }
    }

    function setFunc(row, col, dark) {
      if (row >= 0 && row < size && col >= 0 && col < size) {
        modules[row][col] = dark ? 1 : 0;
        isFunc[row][col] = 1;
      }
    }

    function drawFinder(cr, cc) {
      for (var dr = -4; dr <= 4; dr++) {
        for (var dc = -4; dc <= 4; dc++) {
          var dist = Math.max(Math.abs(dr), Math.abs(dc));
          setFunc(cr + dr, cc + dc, dist !== 2 && dist !== 4);
        }
      }
    }

    // Timing patterns
    for (var t = 0; t < size; t++) {
      setFunc(6, t, t % 2 === 0);
      setFunc(t, 6, t % 2 === 0);
    }

    // Finder patterns
    drawFinder(3, 3);
    drawFinder(3, size - 4);
    drawFinder(size - 4, 3);

    // Alignment patterns
    var ap = spec.align;
    for (var ai = 0; ai < ap.length; ai++) {
      for (var aj = 0; aj < ap.length; aj++) {
        if ((ai === 0 && aj === 0) || (ai === 0 && aj === ap.length - 1) || (ai === ap.length - 1 && aj === 0)) continue;
        for (var dr2 = -2; dr2 <= 2; dr2++) {
          for (var dc2 = -2; dc2 <= 2; dc2++) {
            setFunc(ap[ai] + dr2, ap[aj] + dc2, Math.max(Math.abs(dr2), Math.abs(dc2)) !== 1);
          }
        }
      }
    }

    // Reserve format areas + dark module
    for (var fi = 0; fi <= 5; fi++) setFunc(fi, 8, 0);
    setFunc(7, 8, 0); setFunc(8, 8, 0); setFunc(8, 7, 0);
    for (var fj = 0; fj <= 5; fj++) setFunc(8, fj, 0);
    for (var fk = 0; fk < 8; fk++) setFunc(8, size - 1 - fk, 0);
    for (var fl = 0; fl < 7; fl++) setFunc(size - 1 - fl, 8, 0);
    setFunc(size - 8, 8, 1);

    // Version info for Version >= 7
    if (ver >= 7) {
      var vd = ver << 12;
      for (var vi = 5; vi >= 0; vi--) {
        if (vd & (1 << (vi + 12))) vd ^= 0x1f25 << vi;
      }
      var vbits = (ver << 12) | vd;
      for (var vb = 0; vb < 18; vb++) {
        var bit = (vbits >> vb) & 1;
        var a = Math.floor(vb / 3);
        var bpos = size - 11 + (vb % 3);
        setFunc(a, bpos, bit);
        setFunc(bpos, a, bit);
      }
    }

    // Place data + EC bits in zigzag
    var bitIdx = 0;
    var totalBits = allCodewords.length * 8;
    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < size; vert++) {
        for (var j2 = 0; j2 < 2; j2++) {
          var col = right - j2;
          var upward = ((right + 1) & 2) === 0;
          var row = upward ? (size - 1 - vert) : vert;
          if (!isFunc[row][col] && bitIdx < totalBits) {
            modules[row][col] = (allCodewords[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1;
            bitIdx++;
          }
        }
      }
    }

    function applyFormat(mat, mask) {
      var data = (1 << 3) | mask;
      var rem = data << 10;
      for (var i = 4; i >= 0; i--) {
        if (rem & (1 << (i + 10))) rem ^= 0x537 << i;
      }
      var fbits = ((data << 10) | rem) ^ 0x5412;
      for (var m = 0; m <= 5; m++) mat[m][8] = (fbits >> m) & 1;
      mat[7][8] = (fbits >> 6) & 1;
      mat[8][8] = (fbits >> 7) & 1;
      mat[8][7] = (fbits >> 8) & 1;
      for (var n = 9; n < 15; n++) mat[8][14 - n] = (fbits >> n) & 1;
      for (var p = 0; p < 8; p++) mat[8][size - 1 - p] = (fbits >> p) & 1;
      for (var q = 8; q < 15; q++) mat[size - 15 + q][8] = (fbits >> q) & 1;
      mat[size - 8][8] = 1;
    }

    function maskBit(mask, r2, c2) {
      if (mask === 0) return (r2 + c2) % 2 === 0;
      if (mask === 1) return r2 % 2 === 0;
      if (mask === 2) return c2 % 3 === 0;
      if (mask === 3) return (r2 + c2) % 3 === 0;
      if (mask === 4) return (Math.floor(r2 / 2) + Math.floor(c2 / 3)) % 2 === 0;
      if (mask === 5) return ((r2 * c2) % 2) + ((r2 * c2) % 3) === 0;
      if (mask === 6) return (((r2 * c2) % 2) + ((r2 * c2) % 3)) % 2 === 0;
      return (((r2 + c2) % 2) + ((r2 * c2) % 3)) % 2 === 0;
    }

    function penaltyScore(mat) {
      var pen = 0;
      for (var y = 0; y < size; y++) {
        var runC = 1;
        var runR = 1;
        for (var x = 1; x < size; x++) {
          if (mat[y][x] === mat[y][x - 1]) { runR++; if (runR === 5) pen += 3; else if (runR > 5) pen += 1; } else { runR = 1; }
          if (mat[x][y] === mat[x - 1][y]) { runC++; if (runC === 5) pen += 3; else if (runC > 5) pen += 1; } else { runC = 1; }
        }
      }
      for (var y2 = 0; y2 < size - 1; y2++) {
        for (var x2 = 0; x2 < size - 1; x2++) {
          var v = mat[y2][x2];
          if (v === mat[y2][x2 + 1] && v === mat[y2 + 1][x2] && v === mat[y2 + 1][x2 + 1]) pen += 3;
        }
      }
      var darkCount = 0;
      for (var y3 = 0; y3 < size; y3++) {
        for (var x3 = 0; x3 < size; x3++) if (mat[y3][x3]) darkCount++;
      }
      var k = Math.floor(Math.abs(darkCount * 20 - size * size * 10) / (size * size));
      pen += k * 10;
      return pen;
    }

    var bestMat = null;
    var bestPen = 1e9;
    for (var mask = 0; mask < 8; mask++) {
      var cand = [];
      for (var mr = 0; mr < size; mr++) {
        var rowArr = modules[mr].slice();
        for (var mc = 0; mc < size; mc++) {
          if (!isFunc[mr][mc] && maskBit(mask, mr, mc)) rowArr[mc] ^= 1;
        }
        cand.push(rowArr);
      }
      applyFormat(cand, mask);
      var sc = penaltyScore(cand);
      if (sc < bestPen) { bestPen = sc; bestMat = cand; }
    }
    return bestMat;
  }

  function renderQrToCanvas(canvasEl, text) {
    if (!canvasEl) return;
    var mat = encodeQrMatrix(text);
    var n = mat.length;
    var quiet = 2;
    var total = n + quiet * 2;
    var scale = Math.max(3, Math.floor(220 / total));
    canvasEl.width = total * scale;
    canvasEl.height = total * scale;
    var c = canvasEl.getContext('2d');
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, canvasEl.width, canvasEl.height);
    c.fillStyle = '#090b10';
    for (var r = 0; r < n; r++) {
      for (var col = 0; col < n; col++) {
        if (mat[r][col]) {
          c.fillRect((col + quiet) * scale, (r + quiet) * scale, scale, scale);
        }
      }
    }
  }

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

  function deviceIconSvg(dev, size) {
    if (dev === 'Mobile') return ico('mobile', size || 18);
    if (dev === 'Tablet') return ico('tablet', size || 18);
    return ico('desktop', size || 18);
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
  var peerCountBadge = document.getElementById('peerCountBadge');
  var joinRoomInput = document.getElementById('joinRoomInput');
  var deviceNameInput = document.getElementById('deviceNameInput');
  var autoDownloadToggle = document.getElementById('autoDownloadToggle');
  var sendAllToggle = document.getElementById('sendAllToggle');
  var targetHintEl = document.getElementById('dropTargetHint');
  var transfersListEl = document.getElementById('transfersList');
  var btnClearFinished = document.getElementById('btnClearFinishedTx');
  var pendingTrayEl = document.getElementById('dropPendingTray');
  var qrCanvasEl = document.getElementById('dropQrCanvas');
  var qrUrlEl = document.getElementById('dropQrUrl');

  if (deviceNameInput) deviceNameInput.value = myName;
  if (selfLabelEl) selfLabelEl.textContent = myName + ' (Вы)';

  var eventSource = null;
  var roomConnectSeq = 0;
  var peersMap = {};
  var selectedPeerId = null;
  var transfers = [];
  var pendingHandoffFiles = [];

  function getRoomJoinUrl() {
    return location.origin + '/studio/drop?room=' + encodeURIComponent(currentRoom);
  }

  function updateRoomUrlAndQr() {
    if (roomCodeDisplay) roomCodeDisplay.textContent = currentRoom;
    var joinUrl = getRoomJoinUrl();
    if (qrUrlEl) {
      qrUrlEl.textContent = joinUrl;
      qrUrlEl.title = joinUrl;
    }
    try {
      renderQrToCanvas(qrCanvasEl, joinUrl);
    } catch (_e) { /* ignore */ }
    try {
      var u = new URL(location.href);
      u.searchParams.set('room', currentRoom);
      history.replaceState(null, '', u.pathname + u.search);
    } catch (_e) { /* ignore */ }
  }

  function copyDropRoomLink() {
    var link = getRoomJoinUrl();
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
      try { document.execCommand('copy'); toast('Ссылка скопирована: ' + currentRoom, 'ok'); } catch (_e) {}
      document.body.removeChild(ta);
    }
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

  function closeEventSource() {
    if (!eventSource) return;
    var es = eventSource;
    eventSource = null;
    try {
      es.onopen = null;
      es.onerror = null;
      es.onmessage = null;
      es.close();
    } catch (_e) { /* ignore */ }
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
    if (peerCountBadge) peerCountBadge.textContent = ids.length ? (ids.length + ' онлайн') : '0 онлайн';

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
        var stDot = p.state === 'ready' ? 'ready' : (p.state === 'failed' ? 'failed' : '');
        var stTxt = p.state === 'ready' ? 'P2P' : (p.state === 'failed' ? 'Ошибка' : 'Коннект');
        node.innerHTML =
          '<span class="peer-node-orb">' + deviceIconSvg(p.device, 18) + '</span>' +
          '<span class="peer-node-tag">' + escapeHtml(p.name) + '</span>' +
          '<span class="peer-node-state"><span class="status-dot ' + stDot + '"></span>' + stTxt + '</span>';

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
          '<div style="padding:12px;border-radius:var(--st-radius-sm);border:1px dashed var(--st-line);color:var(--st-muted);font-size:11.5px;text-align:center;line-height:1.5;">' +
          'Ожидаем устройства в комнате <strong style="color:var(--st-ink);">' + escapeHtml(currentRoom) + '</strong>.<br>' +
          'Отсканируйте QR-код с телефона или откройте ссылку на втором устройстве.</div>';
      } else {
        ids.forEach(function (id) {
          var p = peersMap[id];
          var row = document.createElement('div');
          row.className = 'peer-row' + (selectedPeerId === id ? ' selected' : '');
          var statusText = p.state === 'ready' ? 'P2P Готов' : (p.state === 'failed' ? 'Переподключить' : 'Сигналинг...');
          var statusCls = p.state === 'ready' ? 'ready' : (p.state === 'failed' ? 'failed' : '');
          row.innerHTML =
            '<div style="display:flex;align-items:center;gap:9px;">' +
            '<span style="color:var(--st-ink);display:inline-flex;">' + deviceIconSvg(p.device, 18) + '</span>' +
            '<div><div style="font-weight:700;font-size:12.5px;">' + escapeHtml(p.name) + '</div>' +
            '<div style="font-family:var(--st-mono);font-size:10px;color:var(--st-muted);">' + escapeHtml(p.device) + ' · ID ' + escapeHtml(id.slice(0, 8)) + '</div></div></div>' +
            '<span class="peer-status-pill ' + statusCls + '"><span class="status-dot ' + statusCls + '"></span>' + statusText + '</span>';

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
        targetHintEl.textContent = 'Нет подключённых устройств — отсканируйте QR-код или скопируйте ссылку (C).';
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
      '<span>Очередь к отправке (' + pendingHandoffFiles.length + ')</span>' +
      '<span style="font-family:var(--st-mono);font-size:10.5px;color:' + (canSend ? '#86efac' : '#fde68a') + ';">' +
        (canSend ? ('Канал открыт → ' + escapeHtml(targetLabel)) : 'Подключите устройство по QR или ссылке') +
      '</span>';
    pendingTrayEl.appendChild(head);

    pendingHandoffFiles.forEach(function (file, idx) {
      var row = document.createElement('div');
      row.className = 'drop-pending-item';

      var info = document.createElement('div');
      info.innerHTML =
        '<div class="drop-pending-name">' + ico('paperclip', 13) + '<span>' + escapeHtml(file.name) + '</span></div>' +
        '<div class="drop-pending-meta">' + formatBytes(file.size) + ' · ' + escapeHtml(file.type || 'application/octet-stream') + '</div>';

      var acts = document.createElement('div');
      acts.className = 'drop-pending-actions';

      var sendBtn = document.createElement('button');
      sendBtn.type = 'button';
      sendBtn.className = 'td-btn td-btn-sm td-btn-primary';
      sendBtn.innerHTML = ico('send', 12) + '<span>' + (canSend ? ('Отправить → ' + escapeHtml(targetLabel)) : 'Ждём P2P-канал') + '</span>';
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
      dlBtn.className = 'td-btn td-btn-sm td-btn-icon';
      dlBtn.innerHTML = ico('download', 13);
      dlBtn.title = 'Скачать копию';
      dlBtn.addEventListener('click', function () {
        triggerDownloadBlob(file, file.name);
      });

      var rmBtn = document.createElement('button');
      rmBtn.type = 'button';
      rmBtn.className = 'td-btn td-btn-sm td-btn-icon td-btn-danger';
      rmBtn.innerHTML = ico('close', 13);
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

  function renderEmptyTransfers() {
    if (!transfersListEl) return;
    transfersListEl.innerHTML =
      '<div class="tx-empty">' +
        '<div class="tx-empty-title">История передач пуста</div>' +
        '<div>Перетащите файлы, нажмите на зону выше или вставьте скриншот через Ctrl+V — здесь отобразится живая скорость МБ/с и ETA.</div>' +
      '</div>';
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
          '<span class="tx-dir ' + (tx.dir === 'in' ? 'in' : 'out') + '">' +
            (tx.dir === 'in' ? (ico('arrowDown', 11) + ' ВХОДЯЩИЙ') : (ico('arrowUp', 11) + ' ИСХОДЯЩИЙ')) +
          '</span>' +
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
      cancelBtn.innerHTML = ico('close', 12) + '<span>Отмена</span>';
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
        tx.speedEl.textContent = 'Завершено · ' + avg + ' МБ/с';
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
      if (!transfers.length) renderEmptyTransfers();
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
        saveBtn.innerHTML = ico('download', 12) + '<span>Скачать (' + formatBytes(finalBlob.size) + ')</span>';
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

  function enqueueFilesToTargets(files, explicitPeerIds, queueIfNoPeer) {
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
      if (queueIfNoPeer) {
        files.forEach(function (f) { pendingHandoffFiles.push(f); });
        renderPendingHandoffTray();
        toast('Файл добавлен в очередь P2P (' + files.length + ') — подключите получателя.', 'ok');
      } else {
        toast('Нет готового P2P-получателя. Подключите второе устройство по QR или ссылке.', 'err');
      }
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

  // ── SSE Connection Lifecycle (Clean Teardown, Zero Leaked Connections) ─────
  function connectRoom(roomId) {
    var seq = ++roomConnectSeq;
    closeEventSource();
    closeAllPeers();
    currentRoom = roomId;
    updateRoomUrlAndQr();
    renderPeersUi();
    setSseState('', 'Подключаемся к ' + currentRoom + '...');

    var url =
      '/api/studio/drop/' + encodeURIComponent(currentRoom) +
      '/events?peerId=' + encodeURIComponent(myPeerId) +
      '&name=' + encodeURIComponent(myName) +
      '&device=' + encodeURIComponent(myDevice);

    var es = new EventSource(url);
    eventSource = es;

    es.onopen = function () {
      if (seq !== roomConnectSeq || eventSource !== es) return;
      setSseState('live', 'Сигналинг активен · ' + currentRoom);
    };

    es.onerror = function () {
      if (seq !== roomConnectSeq || eventSource !== es) return;
      setSseState('err', 'Переподключение сигналинга...');
    };

    es.addEventListener('peers', function (ev) {
      if (seq !== roomConnectSeq || eventSource !== es) return;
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

    es.addEventListener('signal', function (ev) {
      if (seq !== roomConnectSeq || eventSource !== es) return;
      var data;
      try { data = JSON.parse(ev.data); } catch (_e) { return; }
      handleIncomingSignal(data);
    });
  }

  // ── UI Event Listeners + Ctrl+V Paste & C Copy Hotkey ──────────────────────
  var dropZone = document.getElementById('airDropZone');
  var dropInput = document.getElementById('airDropInput');
  if (dropZone && dropInput) {
    dropZone.addEventListener('click', function () { dropInput.click(); });
    dropInput.addEventListener('change', function () {
      if (dropInput.files && dropInput.files.length) {
        enqueueFilesToTargets(Array.prototype.slice.call(dropInput.files), null, true);
        dropInput.value = '';
      }
    });
    dropZone.addEventListener('dragover', function (e) { e.preventDefault(); dropZone.classList.add('dragover'); });
    dropZone.addEventListener('dragleave', function () { dropZone.classList.remove('dragover'); });
    dropZone.addEventListener('drop', function (e) {
      e.preventDefault();
      dropZone.classList.remove('dragover');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
        enqueueFilesToTargets(Array.prototype.slice.call(e.dataTransfer.files), null, true);
      }
    });
  }

  var btnCopyLink = document.getElementById('btnCopyDropLink');
  if (btnCopyLink) btnCopyLink.addEventListener('click', copyDropRoomLink);

  var btnQrCopy = document.getElementById('btnQrCopyLink');
  if (btnQrCopy) btnQrCopy.addEventListener('click', copyDropRoomLink);

  var btnQrDownload = document.getElementById('btnQrDownload');
  if (btnQrDownload && qrCanvasEl) {
    btnQrDownload.addEventListener('click', function () {
      qrCanvasEl.toBlob(function (blob) {
        if (!blob) return;
        triggerDownloadBlob(blob, 'qr-' + currentRoom.toLowerCase() + '.png');
        toast('QR-код сохранён в PNG.', 'ok');
      }, 'image/png');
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

  // Ctrl+V clipboard file & screenshot paste
  window.addEventListener('paste', function (e) {
    var cd = e.clipboardData;
    if (!cd) return;
    var pastedFiles = [];
    if (cd.files && cd.files.length) {
      for (var i = 0; i < cd.files.length; i++) {
        var f = cd.files[i];
        if (f && f.size >= 0) pastedFiles.push(f);
      }
    } else if (cd.items && cd.items.length) {
      for (var j = 0; j < cd.items.length; j++) {
        var item = cd.items[j];
        if (item.kind === 'file') {
          var bf = item.getAsFile();
          if (bf) pastedFiles.push(bf);
        }
      }
    }
    if (!pastedFiles.length) return;
    e.preventDefault();

    var normalized = pastedFiles.map(function (file, idx) {
      var fname = file.name;
      if (!fname || /^image\.png$/i.test(fname)) {
        var ext = (file.type && file.type.split('/')[1]) ? file.type.split('/')[1].replace(/[^a-z0-9]/gi, '') : 'bin';
        fname = 'clipboard-' + randomCode(4).toLowerCase() + (idx ? ('-' + idx) : '') + '.' + (ext || 'png');
        try {
          return new File([file], fname, { type: file.type || 'application/octet-stream' });
        } catch (_e) {
          return file;
        }
      }
      return file;
    });
    enqueueFilesToTargets(normalized, null, true);
  });

  // C shortcut to copy room invite link, Esc to clear focus/selection
  window.addEventListener('keydown', function (e) {
    var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    var inInput = tag === 'input' || tag === 'textarea' || tag === 'select' || (e.target && e.target.isContentEditable);
    if (e.key === 'Escape') {
      if (inInput && e.target && typeof e.target.blur === 'function') e.target.blur();
      return;
    }
    if (!inInput && !e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === 'c') {
      e.preventDefault();
      copyDropRoomLink();
    }
  });

  function teardownRoom() {
    closeEventSource();
    closeAllPeers();
  }
  window.addEventListener('beforeunload', teardownRoom);
  window.addEventListener('pagehide', teardownRoom);

  function queueHandoffBlob(blob, meta) {
    if (!blob || !(blob instanceof Blob)) return false;
    var m = meta && typeof meta === 'object' ? meta : {};
    var mime = (typeof m.mimeType === 'string' && m.mimeType) || (typeof m.type === 'string' && m.type) || blob.type || 'application/octet-stream';
    var defaultExt = mime.indexOf('png') !== -1 ? 'png' : (mime.indexOf('webm') !== -1 ? 'webm' : (mime.indexOf('mp4') !== -1 ? 'mp4' : 'bin'));
    var rawName = (typeof m.name === 'string' && m.name.trim()) ? m.name.trim() : ('gigastudio-file.' + defaultExt);
    var file = (blob instanceof File && blob.name) ? blob : new File([blob], rawName, { type: mime });
    pendingHandoffFiles.push(file);
    renderPendingHandoffTray();
    toast('Файл готов к P2P-передаче.', 'ok');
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

  loadDropIceServers().then(function () {
    if (roomConnectSeq === 0) connectRoom(currentRoom);
  });
  checkDropHandoff();
})();`;

function renderPdfWorkflowStrip(id: string): string {
  return `<div id="${id}" class="pdf-workflow-strip" aria-label="Порядок работы с PDF">
            <div class="pdf-wf-step">
              <span class="pdf-wf-ico">${studioIcon('upload', 15)}</span>
              <span class="pdf-wf-body">
                <span class="pdf-wf-title">1. Перетащите PDF</span>
                <span class="pdf-wf-sub">Выберите один или несколько файлов в область выше</span>
              </span>
            </div>
            <span class="pdf-wf-arrow" aria-hidden="true">${studioIcon('arrowRight', 14)}</span>
            <div class="pdf-wf-step">
              <span class="pdf-wf-ico">${studioIcon('layers', 15)}</span>
              <span class="pdf-wf-body">
                <span class="pdf-wf-title">2. Соберите страницы / подпись</span>
                <span class="pdf-wf-sub">Задайте порядок, поворот, водяной знак или подпись</span>
              </span>
            </div>
            <span class="pdf-wf-arrow" aria-hidden="true">${studioIcon('arrowRight', 14)}</span>
            <div class="pdf-wf-step">
              <span class="pdf-wf-ico">${studioIcon('download', 15)}</span>
              <span class="pdf-wf-body">
                <span class="pdf-wf-title">3. Сохраните локально</span>
                <span class="pdf-wf-sub">Экспорт на устройстве без отправки файлов в облако</span>
              </span>
            </div>
          </div>`;
}

function buildDocsBodyHtml(): string {
  return `<div class="docs-root">
  <div class="docs-tabbar">
    <div class="docs-tabs" id="docsTabBar" role="tablist">
      <button type="button" class="docs-tab active" data-tab="pdf" role="tab" aria-selected="true">
        ${studioIcon('fileText', 15)}
        <span>PDF-Мастерская</span>
        <small>Merge · Split · Подпись</small>
      </button>
      <button type="button" class="docs-tab" data-tab="editor" role="tab" aria-selected="false">
        ${localIcon('edit', 15)}
        <span>Редактор</span>
        <small>Markdown &amp; AI</small>
      </button>
      <button type="button" class="docs-tab" data-tab="board" role="tab" aria-selected="false">
        ${localIcon('diagram', 15)}
        <span>Доска схем</span>
        <small>Vector Canvas</small>
      </button>
    </div>
    <div id="pdfEngineWrap" class="docs-tabbar-right">
      <span id="pdfEngineBadge" class="pdf-engine-pill"><span class="pdf-engine-dot"></span><span id="pdfEngineText">Загрузка pdf-lib + pdf.js...</span></span>
      <button type="button" id="btnRetryPdfEngines" class="td-btn td-btn-sm td-hidden">${localIcon('refresh', 13)}<span>Повторить</span></button>
    </div>
  </div>

  <!-- ══ TAB 1: FLAT DARKROOM SPLIT PDF WORKBENCH ══ -->
  <section id="panel-pdf" class="pdf-workspace">
    <aside class="pdf-rail" aria-label="Инструменты PDF">
      <div>
        <div class="pdf-rail-head">Операции PDF</div>
        <div class="pdf-subtabs">
          <button type="button" class="pdf-subtab active" data-op="merge">
            ${studioIcon('link', 15)}
            <span class="pdf-subtab-meta"><span>Объединить PDF</span><span class="pdf-subtab-sub">Склейка и порядок</span></span>
          </button>
          <button type="button" class="pdf-subtab" data-op="pages">
            ${studioIcon('scissors', 15)}
            <span class="pdf-subtab-meta"><span>Страницы</span><span class="pdf-subtab-sub">Разбить · Повернуть · Удалить</span></span>
          </button>
          <button type="button" class="pdf-subtab" data-op="convert">
            ${studioIcon('image', 15)}
            <span class="pdf-subtab-meta"><span>Картинки / PDF</span><span class="pdf-subtab-sub">A4 PDF и HD PNG 2×</span></span>
          </button>
          <button type="button" class="pdf-subtab" data-op="stamp">
            ${studioIcon('penTool', 15)}
            <span class="pdf-subtab-meta"><span>Штамп и подпись</span><span class="pdf-subtab-sub">Водяной знак · Ручка</span></span>
          </button>
        </div>
      </div>
      <div class="pdf-rail-foot">
        <span>pdf-lib 1.17 · pdf.js 3.11</span>
        <span>Обработка на устройстве</span>
      </div>
    </aside>

    <div class="pdf-stage">
      <div class="pdf-stage-inner">
        <!-- Op 1: Merge -->
        <div id="pdfOp-merge">
          <div class="pdf-op-head">
            <span class="pdf-op-title">${studioIcon('link', 15)}<span>Объединить PDF</span></span>
            <span class="pdf-op-desc">Переставьте порядок файлов и склейте их в один документ</span>
          </div>
          <div id="mergeDropZone" class="td-dropzone">
            <input id="mergeFileInput" type="file" accept="application/pdf,.pdf" multiple>
            <div class="td-drop-ico">${studioIcon('upload', 18)}</div>
            <div class="td-drop-title">Перетащите несколько PDF сюда или нажмите для выбора</div>
            <div class="td-drop-hint">Поддерживается множественный выбор и перестановка порядка</div>
          </div>
          ${renderPdfWorkflowStrip('mergeWorkflowStrip')}
          <div id="mergeFileList" class="merge-list"></div>
          <div class="pdf-action-bar">
            <span id="mergeSummary" style="font-family:var(--st-mono);font-size:11px;color:var(--st-muted);">Добавьте 2 или более PDF-файлов для объединения.</span>
            <div style="display:flex;gap:7px;flex-wrap:wrap;">
              <button type="button" id="btnMergeClear" class="td-btn td-btn-danger" disabled>${studioIcon('trash', 13)}<span>Очистить</span></button>
              <button type="button" id="btnMergeRun" class="td-btn td-btn-primary" disabled>${studioIcon('download', 13)}<span>Объединить и скачать PDF</span></button>
            </div>
          </div>
        </div>

        <!-- Op 2: Pages -->
        <div id="pdfOp-pages" class="td-hidden">
          <div class="pdf-op-head">
            <span class="pdf-op-title">${studioIcon('scissors', 15)}<span>Страницы PDF</span></span>
            <span class="pdf-op-desc">Визуальные миниатюры, поворот на 90°, удаление и извлечение диапазона</span>
          </div>
          <div id="pagesDropZone" class="td-dropzone">
            <input id="pagesFileInput" type="file" accept="application/pdf,.pdf">
            <div class="td-drop-ico">${studioIcon('layers', 18)}</div>
            <div class="td-drop-title">Загрузите PDF — покажем визуальные миниатюры каждой страницы</div>
            <div class="td-drop-hint">Кликайте по миниатюрам для выбора, поворота или удаления лишних страниц</div>
          </div>
          ${renderPdfWorkflowStrip('pagesWorkflowStrip')}

          <div id="pagesWorkspace" class="td-hidden">
            <div class="pages-toolbar">
              <div class="pages-group">
                <button type="button" id="btnPagesSelectAll" class="td-btn td-btn-sm">${localIcon('checkSquare', 13)}<span>Все</span></button>
                <button type="button" id="btnPagesSelectNone" class="td-btn td-btn-sm">${localIcon('square', 13)}<span>Снять</span></button>
                <button type="button" id="btnPagesSelectOdd" class="td-btn td-btn-sm">Нечётные</button>
                <button type="button" id="btnPagesSelectEven" class="td-btn td-btn-sm">Чётные</button>
                <button type="button" id="btnPagesRotateAll" class="td-btn td-btn-sm">${studioIcon('rotateCw', 13)}<span>Все +90°</span></button>
                <button type="button" id="btnPagesReset" class="td-btn td-btn-sm">${studioIcon('undo', 13)}<span>Сброс</span></button>
              </div>
              <div class="pages-group">
                <input id="pageRangeInput" class="td-input" style="width:136px;" placeholder="Напр. 1-3, 5">
                <button type="button" id="btnPagesApplyRange" class="td-btn td-btn-sm">Применить</button>
              </div>
            </div>
            <div id="pagesStatus" style="font-family:var(--st-mono);font-size:11px;color:var(--st-muted);"></div>
            <div id="pagesGrid" class="pages-grid"></div>
            <div class="pdf-action-bar">
              <span style="font-size:11.5px;color:var(--st-muted);">Клик по миниатюре выделяет страницу для извлечения</span>
              <div style="display:flex;gap:7px;flex-wrap:wrap;">
                <button type="button" id="btnPagesExtract" class="td-btn" disabled>${studioIcon('scissors', 13)}<span>Извлечь выбранные</span></button>
                <button type="button" id="btnPagesSaveAll" class="td-btn td-btn-primary" disabled>${studioIcon('download', 13)}<span>Сохранить итоговый PDF</span></button>
              </div>
            </div>
          </div>
        </div>

        <!-- Op 3: Images <-> PDF -->
        <div id="pdfOp-convert" class="td-hidden">
          <div class="pdf-op-head">
            <span class="pdf-op-title">${studioIcon('image', 15)}<span>Картинки и PDF</span></span>
            <span class="pdf-op-desc">Сборка изображений в PDF или рендер страниц PDF в HD PNG</span>
          </div>
          <div class="conv-mode-bar">
            <button type="button" class="conv-mode-btn active" data-conv="img2pdf">${studioIcon('image', 13)}<span>Картинки → PDF</span></button>
            <button type="button" class="conv-mode-btn" data-conv="pdf2img">${studioIcon('camera', 13)}<span>PDF → HD PNG (2×)</span></button>
          </div>

          <div id="convImgToPdfPane">
            <div id="imgToPdfDrop" class="td-dropzone">
              <input id="imgToPdfInput" type="file" accept="image/png,image/jpeg,image/webp" multiple>
              <div class="td-drop-ico">${studioIcon('image', 18)}</div>
              <div class="td-drop-title">Перетащите PNG / JPG / WebP изображения</div>
              <div class="td-drop-hint">Сборка в A4 (портрет / альбом) или точный Auto-Fit под размер кадра</div>
            </div>
            <div id="convImgGrid" class="img-grid"></div>
            <div class="pdf-action-bar">
              <div style="display:flex;gap:7px;flex-wrap:wrap;align-items:center;">
                <select id="imgPdfLayout" class="td-select">
                  <option value="a4-portrait">A4 Портрет</option>
                  <option value="a4-landscape">A4 Альбомная</option>
                  <option value="auto">Auto-Fit (под кадр)</option>
                </select>
                <select id="imgPdfMargin" class="td-select">
                  <option value="0">Поля: 0 мм</option>
                  <option value="24" selected>Поля: 10 мм</option>
                  <option value="48">Поля: 20 мм</option>
                </select>
              </div>
              <div style="display:flex;gap:7px;flex-wrap:wrap;">
                <button type="button" id="btnImgToPdfClear" class="td-btn td-btn-danger" disabled>${studioIcon('trash', 13)}<span>Очистить</span></button>
                <button type="button" id="btnImgToPdfRun" class="td-btn td-btn-primary" disabled>${studioIcon('download', 13)}<span>Собрать и скачать PDF</span></button>
              </div>
            </div>
          </div>

          <div id="convPdfToImgPane" class="td-hidden">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:9px;flex-wrap:wrap;margin-bottom:10px;">
              <label style="font-size:12px;color:var(--st-muted);display:flex;align-items:center;gap:8px;">
                Качество рендера:
                <select id="pdfToImgScale" class="td-select">
                  <option value="1.5">1.5× Стандарт</option>
                  <option value="2" selected>2× HD (рекомендуется)</option>
                  <option value="3">3× Ультра 4K</option>
                </select>
              </label>
              <button type="button" id="btnDownloadAllPngs" class="td-btn td-btn-primary" disabled>${studioIcon('download', 13)}<span>Скачать все PNG</span></button>
            </div>
            <div id="pdfToImgDrop" class="td-dropzone">
              <input id="pdfToImgInput" type="file" accept="application/pdf,.pdf">
              <div class="td-drop-ico">${studioIcon('camera', 18)}</div>
              <div class="td-drop-title">Загрузите PDF для экспорта страниц в HD PNG</div>
              <div class="td-drop-hint">Каждая страница рендерится через pdf.js в высоком разрешении</div>
            </div>
            <div id="pdfToImgStatus" style="margin-top:9px;font-family:var(--st-mono);font-size:11px;color:var(--st-muted);"></div>
            <div id="pdfToImgGrid" class="img-grid"></div>
          </div>
        </div>

        <!-- Op 4: Watermark & Signature -->
        <div id="pdfOp-stamp" class="td-hidden">
          <div class="pdf-op-head">
            <span class="pdf-op-title">${studioIcon('penTool', 15)}<span>Водяной знак и подпись</span></span>
            <span class="pdf-op-desc">Диагональный штамп с поддержкой кириллицы и рукописная подпись на превью</span>
          </div>
          <div id="stampDropZone" class="td-dropzone">
            <input id="stampFileInput" type="file" accept="application/pdf,.pdf">
            <div class="td-drop-ico">${studioIcon('penTool', 18)}</div>
            <div class="td-drop-title">Загрузите PDF для водяного знака или рукописной подписи</div>
            <div class="td-drop-hint">Живое превью на странице · клик по листу задаёт точную позицию подписи</div>
          </div>
          ${renderPdfWorkflowStrip('stampWorkflowStrip')}

          <div id="stampWorkspace" class="stamp-layout td-hidden">
            <div class="stamp-panel">
              <div class="stamp-sec-title">
                <span class="stamp-sec-label">${localIcon('droplet', 14)}<span>Диагональный водяной знак</span></span>
                <label class="td-toggle"><input id="wmEnable" type="checkbox" checked> Вкл</label>
              </div>
              <input id="wmText" class="td-input" value="КОНФИДЕНЦИАЛЬНО" placeholder="Текст водяного знака">
              <div class="field-grid">
                <label class="field">Размер шрифта <input id="wmSize" type="range" min="22" max="110" value="54"></label>
                <label class="field">Прозрачность (%) <input id="wmOpacity" type="range" min="6" max="80" value="22"></label>
                <label class="field">Угол поворота <input id="wmAngle" type="range" min="-65" max="65" value="-35"></label>
                <label class="field">Цвет текста <input id="wmColor" type="color" value="#ef4444" style="width:100%;height:28px;border-radius:5px;border:1px solid var(--st-line);background:transparent;"></label>
              </div>

              <hr style="border:0;border-top:1px solid var(--st-line);margin:2px 0;">

              <div class="stamp-sec-title">
                <span class="stamp-sec-label">${studioIcon('penTool', 14)}<span>Рукописная подпись</span></span>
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
                  <input id="sigWidth" type="range" min="1.5" max="7" step="0.5" value="3" style="width:78px;accent-color:var(--st-accent);" title="Толщина пера">
                </div>
                <div style="display:flex;gap:5px;">
                  <button type="button" id="btnSigUndo" class="td-btn td-btn-sm">${studioIcon('undo', 12)}<span>Штрих</span></button>
                  <button type="button" id="btnSigClear" class="td-btn td-btn-sm td-btn-danger">${studioIcon('trash', 12)}<span>Очистить</span></button>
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

              <button type="button" id="btnStampApply" class="td-btn td-btn-primary">${studioIcon('check', 14)}<span>Применить и скачать PDF</span></button>
            </div>

            <div class="stamp-preview-box">
              <div style="display:flex;align-items:center;justify-content:space-between;width:100%;margin-bottom:9px;gap:8px;flex-wrap:wrap;">
                <span style="font-size:11.5px;color:var(--st-muted);">Кликните в любое место страницы, чтобы поставить подпись</span>
                <div style="display:flex;align-items:center;gap:5px;">
                  <button type="button" id="btnStampPrev" class="td-btn td-btn-sm td-btn-icon" title="Предыдущая">${studioIcon('chevronLeft', 13)}</button>
                  <span id="stampPageLabel" style="font-family:var(--st-mono);font-size:11px;">Стр. 1 / 1</span>
                  <button type="button" id="btnStampNext" class="td-btn td-btn-sm td-btn-icon" title="Следующая">${studioIcon('chevronRight', 13)}</button>
                </div>
              </div>
              <div class="stamp-canvas-stage">
                <canvas id="stampPreviewCanvas"></canvas>
                <canvas id="stampOverlayCanvas"></canvas>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- ══ TAB 2: FLAT FULL-HEIGHT SPLIT DOCUMENT EDITOR ══ -->
  <section id="panel-editor" class="editor-workspace td-hidden">
    <div class="editor-top">
      <input id="docTitleInput" class="editor-title-input" placeholder="Название документа..." value="План проекта — Запуск GigaStudio v1">
      <div class="editor-tpl-group">
        <span style="font-size:11px;color:var(--st-muted);font-weight:600;margin-right:2px;">Шаблоны:</span>
        <button type="button" class="td-btn td-btn-sm td-btn-ghost tpl-btn" data-tpl="resume">Резюме</button>
        <button type="button" class="td-btn td-btn-sm td-btn-ghost tpl-btn" data-tpl="report">Отчёт</button>
        <button type="button" class="td-btn td-btn-sm td-btn-ghost tpl-btn" data-tpl="notes">Конспект</button>
        <button type="button" class="td-btn td-btn-sm td-btn-ghost tpl-btn" data-tpl="spec">Спека</button>
      </div>
      <div class="editor-export-group">
        <button type="button" id="btnExpPdf" class="td-btn td-btn-primary td-btn-sm">${localIcon('printer', 13)}<span>PDF</span></button>
        <button type="button" id="btnExpDoc" class="td-btn td-btn-sm">${studioIcon('fileText', 13)}<span>.DOC</span></button>
        <button type="button" id="btnExpHtml" class="td-btn td-btn-sm">${localIcon('fileCode', 13)}<span>.HTML</span></button>
        <button type="button" id="btnExpMd" class="td-btn td-btn-sm">${studioIcon('download', 13)}<span>.MD</span></button>
      </div>
    </div>

    <div class="editor-bars-row">
      <div class="editor-toolbar">
        <div class="fmt-group">
          <button type="button" class="fmt-btn" data-fmt="h1" title="Заголовок 1">H1</button>
          <button type="button" class="fmt-btn" data-fmt="h2" title="Заголовок 2">H2</button>
          <button type="button" class="fmt-btn" data-fmt="bold" title="Жирный (Ctrl+B)">B</button>
          <button type="button" class="fmt-btn" data-fmt="italic" title="Курсив (Ctrl+I)"><i>I</i></button>
          <button type="button" class="fmt-btn" data-fmt="ul" title="Список">${studioIcon('listTree', 12)}<span>List</span></button>
          <button type="button" class="fmt-btn" data-fmt="task" title="Чеклист">${localIcon('checkSquare', 12)}<span>Task</span></button>
          <button type="button" class="fmt-btn" data-fmt="quote" title="Цитата">${localIcon('quote', 12)}<span>Quote</span></button>
          <button type="button" class="fmt-btn" data-fmt="code" title="Код">${studioIcon('terminal', 12)}<span>Code</span></button>
          <button type="button" class="fmt-btn" data-fmt="table" title="Таблица">${localIcon('table', 12)}<span>Table</span></button>
          <button type="button" class="fmt-btn" data-fmt="hr" title="Разделитель">${studioIcon('minus', 12)}<span>HR</span></button>
          <button type="button" class="fmt-btn" data-fmt="link" title="Ссылка">${studioIcon('link', 12)}<span>Link</span></button>
        </div>
        <div class="view-mode-group">
          <button type="button" class="view-mode-btn active" data-mode="split">${studioIcon('split', 12)}<span>Сплит</span></button>
          <button type="button" class="view-mode-btn" data-mode="edit">${localIcon('edit', 12)}<span>Текст</span></button>
          <button type="button" class="view-mode-btn" data-mode="preview">${localIcon('eye', 12)}<span>Лист</span></button>
        </div>
      </div>

      <div class="editor-ai-bar" id="docAiBar">
        <div class="ai-bar-left">
          <span class="ai-bar-label">${studioIcon('sparkles', 12)}<span>AI</span></span>
          <button type="button" class="ai-assist-btn" data-ai-mode="improve" title="Улучшить стиль и читаемость">${studioIcon('sparkles', 12)}<span>Улучшить</span></button>
          <button type="button" class="ai-assist-btn" data-ai-mode="shorten" title="Сократить без потери смысла">${studioIcon('scissors', 12)}<span>Сократить</span></button>
          <button type="button" class="ai-assist-btn" data-ai-mode="fix_grammar" title="Исправить орфографию и пунктуацию">${studioIcon('spellCheck', 12)}<span>Ошибки</span></button>
          <button type="button" class="ai-assist-btn" data-ai-mode="translate_en" title="Перевести на английский">${studioIcon('languages', 12)}<span>EN</span></button>
          <button type="button" class="ai-assist-btn" data-ai-mode="translate_ru" title="Перевести на русский">${studioIcon('languages', 12)}<span>RU</span></button>
          <button type="button" class="ai-assist-btn" data-ai-mode="outline" title="Составить структурированный план">${studioIcon('listTree', 12)}<span>План</span></button>
        </div>
        <div class="ai-bar-right">
          <span id="docAiStatus" class="ai-bar-status"></span>
          <button type="button" id="btnDocAiUndo" class="td-btn td-btn-sm td-hidden" title="Отменить последнее изменение AI">${studioIcon('undo', 12)}<span>Отменить</span></button>
        </div>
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
      <div style="display:flex;align-items:center;gap:10px;">
        <span id="docSavedAt">Автосохранение активно</span>
        <button type="button" id="btnClearDoc" class="td-btn td-btn-sm td-btn-danger">${studioIcon('trash', 12)}<span>Очистить</span></button>
      </div>
    </div>
  </section>

  <!-- ══ TAB 3: 100% NATIVE HTML5 VECTOR WHITEBOARD ══ -->
  <section id="panel-board" class="docs-board-panel td-hidden">
    <div class="wb-toolbar">
      <div class="wb-group" role="toolbar" aria-label="Инструменты доски">
        <button type="button" class="wb-tool-btn active" data-wb-tool="select" title="Выбор / Перемещение (V)">${localIcon('cursor', 15)}</button>
        <button type="button" class="wb-tool-btn" data-wb-tool="rect" title="Прямоугольник (R)">${localIcon('rect', 15)}</button>
        <button type="button" class="wb-tool-btn" data-wb-tool="diamond" title="Ромб (D)">${localIcon('diamond', 15)}</button>
        <button type="button" class="wb-tool-btn" data-wb-tool="ellipse" title="Овал (O)">${localIcon('circle', 15)}</button>
        <button type="button" class="wb-tool-btn" data-wb-tool="arrow" title="Стрелка (A)">${localIcon('arrowUpRight', 15)}</button>
        <button type="button" class="wb-tool-btn" data-wb-tool="line" title="Линия (L)">${localIcon('line', 15)}</button>
        <button type="button" class="wb-tool-btn" data-wb-tool="pencil" title="Кисть (P)">${studioIcon('brush', 15)}</button>
        <button type="button" class="wb-tool-btn" data-wb-tool="text" title="Текст (T)">${studioIcon('type', 15)}</button>
        <button type="button" class="wb-tool-btn" data-wb-tool="eraser" title="Ластик / Удалить (E)">${localIcon('eraser', 15)}</button>
      </div>

      <div class="wb-group">
        <button type="button" class="wb-swatch" data-wb-color="ivory" style="background:#f1f5f9;" title="Слоновая кость"></button>
        <button type="button" class="wb-swatch" data-wb-color="ruby" style="background:#f43f5e;" title="Рубин"></button>
        <button type="button" class="wb-swatch" data-wb-color="amber" style="background:#f59e0b;" title="Янтарь"></button>
        <button type="button" class="wb-swatch" data-wb-color="emerald" style="background:#10b981;" title="Изумруд"></button>
        <button type="button" class="wb-swatch active" data-wb-color="sapphire" style="background:#38bdf8;" title="Сапфир"></button>
        <button type="button" class="wb-swatch" data-wb-color="violet" style="background:#a855f7;" title="Фиолетовый"></button>
        <span class="wb-sep"></span>
        <button type="button" class="wb-stroke-btn" data-wb-stroke="1.5" title="Тонкая линия (1.5px)"><span style="width:12px;height:1.5px;background:currentColor;border-radius:2px;"></span></button>
        <button type="button" class="wb-stroke-btn active" data-wb-stroke="2.5" title="Средняя линия (2.5px)"><span style="width:12px;height:2.5px;background:currentColor;border-radius:2px;"></span></button>
        <button type="button" class="wb-stroke-btn" data-wb-stroke="4" title="Жирная линия (4px)"><span style="width:12px;height:4px;background:currentColor;border-radius:2px;"></span></button>
      </div>

      <div class="wb-group">
        <button type="button" id="wbUndo" class="wb-tool-btn" title="Отменить (Ctrl+Z)">${studioIcon('undo', 14)}</button>
        <button type="button" id="wbRedo" class="wb-tool-btn" title="Повторить (Ctrl+Shift+Z)">${studioIcon('redo', 14)}</button>
        <span class="wb-sep"></span>
        <button type="button" id="wbZoomOut" class="wb-tool-btn" title="Уменьшить (-)">${localIcon('zoomOut', 14)}</button>
        <button type="button" id="wbZoomReset" class="wb-zoom-btn" title="Сбросить масштаб 100% (0)">100%</button>
        <button type="button" id="wbZoomIn" class="wb-tool-btn" title="Увеличить (+)">${localIcon('zoomIn', 14)}</button>
        <span class="wb-sep"></span>
        <button type="button" id="wbThemeToggle" class="td-btn td-btn-sm td-btn-ghost" title="Переключить тему доски">${studioIcon('sun', 13)}<span>Светлая</span></button>
        <button type="button" id="wbStarter" class="td-btn td-btn-sm td-btn-ghost" title="Загрузить пример схемы">${localIcon('refresh', 13)}<span>Пример</span></button>
        <button type="button" id="wbClear" class="td-btn td-btn-sm td-btn-danger" title="Очистить доску">${studioIcon('trash', 13)}<span>Очистить</span></button>
        <button type="button" id="wbExportPng" class="td-btn td-btn-sm">${studioIcon('download', 13)}<span>PNG</span></button>
        <button type="button" id="wbExportSvg" class="td-btn td-btn-sm td-btn-primary">${studioIcon('download', 13)}<span>SVG</span></button>
      </div>
    </div>

    <div id="wbStage" class="wb-stage">
      <canvas id="wbCanvas" class="wb-canvas"></canvas>
      <textarea id="wbTextEditor" class="wb-text-editor td-hidden" rows="2" placeholder="Введите текст..."></textarea>
      <div class="wb-hud">
        <span id="wbHudTool">Выбор / Перемещение (V)</span>
        <span>·</span>
        <span id="wbHudCount">6 объектов</span>
        <span>·</span>
        <span>Space+Drag панорама · Колесо зум · 2× клик текст</span>
      </div>
    </div>
  </section>
</div>`;
}

function buildDropBodyHtml(): string {
  return `<div class="drop-root">
  <header class="drop-room-bar">
    <div class="drop-room-left">
      <span class="room-code-badge">
        <span id="dropSseDot" class="sse-dot"></span>
        <span id="dropRoomCode">DROP-....</span>
      </span>
      <button type="button" id="btnCopyDropLink" class="td-btn td-btn-primary td-btn-sm">
        ${studioIcon('copy', 13)}<span>Скопировать ссылку</span><span class="td-kbd" style="color:inherit;border-color:rgba(0,0,0,0.22);background:rgba(0,0,0,0.12);">C</span>
      </button>
      <button type="button" id="btnNewDropRoom" class="td-btn td-btn-sm">
        ${localIcon('refresh', 13)}<span>Новая комната</span>
      </button>
      <span id="dropSseLabel" style="font-family:var(--st-mono);font-size:11px;color:var(--st-muted);">Подключаемся...</span>
    </div>
    <div class="drop-room-right">
      <input id="deviceNameInput" class="td-input" style="width:136px;" maxlength="28" placeholder="Имя устройства">
      <button type="button" id="btnApplyDeviceName" class="td-btn td-btn-sm">${localIcon('edit', 13)}<span>Имя</span></button>
      <input id="joinRoomInput" class="td-input" style="width:136px;text-transform:uppercase;font-family:var(--st-mono);" maxlength="24" placeholder="Код: DROP-7X4K">
      <button type="button" id="btnJoinDropRoom" class="td-btn td-btn-sm">Войти</button>
    </div>
  </header>

  <div class="drop-workspace">
    <!-- Left Pane: Compact Radar + Built-in Pure-JS QR Pairing + Connected Peers -->
    <section class="drop-pane-left">
      <div class="drop-section">
        <div class="drop-sec-head">
          <span class="drop-sec-title">${localIcon('broadcast', 14)}<span>Радар P2P устройств</span></span>
          <span class="drop-sec-mono">WebRTC DTLS · STUN</span>
        </div>

        <div class="radar-stage" aria-label="Радар P2P устройств">
          <div class="radar-ring r1"></div>
          <div class="radar-ring r2"></div>
          <div class="radar-ring r3"></div>
          <div class="radar-pulse"></div>
          <div class="radar-pulse p2"></div>
          <div class="radar-sweep"></div>
          <div class="radar-self">
            <div class="radar-self-orb">${localIcon('broadcast', 20)}</div>
            <span id="radarSelfLabel" class="radar-self-label">Вы</span>
          </div>
          <div id="peerOrbitLayer" class="peer-orbit-layer"></div>
        </div>
      </div>

      <div class="qr-strip">
        <div class="qr-frame" title="QR-код комнаты P2P Drop">
          <canvas id="dropQrCanvas" width="110" height="110"></canvas>
        </div>
        <div class="qr-info">
          <span class="qr-title">${studioIcon('qrCode', 14)}<span>Подключение по QR-коду</span></span>
          <span class="qr-desc">Наведите камеру телефона, чтобы мгновенно войти в эту же комнату без ввода кода.</span>
          <div id="dropQrUrl" class="qr-url">...</div>
          <div class="qr-actions">
            <button type="button" id="btnQrCopyLink" class="td-btn td-btn-sm">${studioIcon('link', 12)}<span>Ссылка</span></button>
            <button type="button" id="btnQrDownload" class="td-btn td-btn-sm td-btn-ghost">${studioIcon('download', 12)}<span>PNG</span></button>
          </div>
        </div>
      </div>

      <div class="drop-section">
        <div class="drop-sec-head">
          <span class="drop-sec-title">${studioIcon('monitor', 14)}<span>Устройства в комнате</span></span>
          <span id="peerCountBadge" class="drop-sec-mono">0 онлайн</span>
        </div>
        <div id="peerList" class="peer-list"></div>
      </div>
    </section>

    <!-- Right Pane: Protocol Strip + Dropzone + Controls + Full-Height Transfer Log -->
    <section class="drop-pane-right">
      <div class="zero-server-strip">
        <span class="zero-server-lead">
          ${studioIcon('shieldCheck', 14)}
          <span><strong>0 байт на сервере:</strong> сквозное DTLS-шифрование и потоковые чанки 64 КБ напрямую браузер → браузер.</span>
        </span>
        <span class="drop-sec-mono">Без лимита размера</span>
      </div>

      <div class="drop-right-body">
        <div id="dropPendingTray" class="drop-pending-tray td-hidden"></div>

        <div id="airDropZone" class="td-dropzone">
          <input id="airDropInput" type="file" multiple>
          <div class="td-drop-ico">${studioIcon('upload', 18)}</div>
          <div class="td-drop-title">Перетащите любые файлы сюда или нажмите для выбора</div>
          <div id="dropTargetHint" class="td-drop-hint">Отсканируйте QR-код или поделитесь ссылкой комнаты</div>
          <div class="drop-hotkeys-row">
            <span class="drop-hotkey-chip"><span class="td-kbd">Ctrl+V</span><span>вставить файл или скриншот</span></span>
            <span class="drop-hotkey-chip"><span class="td-kbd">C</span><span>скопировать ссылку</span></span>
          </div>
        </div>

        <div class="transfer-opts">
          <div class="transfer-opts-left">
            <label class="td-toggle">
              <input id="sendAllToggle" type="checkbox">
              <span>Отправлять всем в комнате</span>
            </label>
            <label class="td-toggle">
              <input id="autoDownloadToggle" type="checkbox">
              <span>Автосохранение входящих</span>
            </label>
          </div>
          <button type="button" id="btnClearFinishedTx" class="td-btn td-btn-sm td-btn-ghost">${studioIcon('trash', 12)}<span>Очистить</span></button>
        </div>

        <div class="transfers-head">
          <span class="drop-sec-title">${studioIcon('send', 14)}<span>Передачи файлов</span></span>
          <span class="drop-sec-mono">64 КБ чанки · E2E DTLS</span>
        </div>

        <div id="transfersList" class="transfers-list">
          <div class="tx-empty">
            <div class="tx-empty-title">История передач пуста</div>
            <div>Перетащите файлы, нажмите на зону выше или вставьте скриншот через Ctrl+V — здесь отобразится живая скорость МБ/с и ETA.</div>
          </div>
        </div>
      </div>
    </section>
  </div>
</div>`;
}

export function renderStudioDocsPage(options?: RenderStudioToolOptions): string {
  return renderStudioPage({
    activeTool: 'docs',
    title: 'PDF-Мастерская, Редактор и Доска схем',
    subtitle:
      'Локальная обработка PDF (Merge, Split/Rotate, Картинки и PDF, Водяной знак и Подпись), Markdown-редактор с AI-помощником и нативная векторная доска схем.',
    bodyHtml: buildDocsBodyHtml(),
    extraCss: STUDIO_DOCS_CSS,
    clientScript: STUDIO_DOCS_CLIENT_SCRIPT,
    publicBaseUrl: options?.publicBaseUrl ?? null,
  });
}

export function renderStudioDropPage(options?: RenderStudioToolOptions): string {
  return renderStudioPage({
    activeTool: 'drop',
    title: 'Squad P2P AirDrop — Передача файлов без лимитов',
    subtitle:
      'Прямая шифрованная передача файлов любого размера браузер-в-браузер через WebRTC DataChannel с QR-подключением и вставкой из буфера. 0 байт на сервере.',
    bodyHtml: buildDropBodyHtml(),
    extraCss: STUDIO_DROP_CSS,
    clientScript: STUDIO_DROP_CLIENT_SCRIPT,
    publicBaseUrl: options?.publicBaseUrl ?? null,
  });
}
