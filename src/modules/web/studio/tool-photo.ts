import { renderStudioPage } from './studio-shell.js';
import { studioIcon } from './studio-icons.js';

function phSvg(paths: string, size = 14): string {
  return `<svg class="st-ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
}

const PH_ICO = {
  cursor: '<path d="M5 3l14 8-6.2 1.8L10.5 19 5 3z"/>',
  rotateCcw: '<path d="M3 12a9 9 0 1 0 2.6-6.4L3 8"/><path d="M3 3v5h5"/>',
  flipH: '<path d="M12 3v18"/><path d="M8 7l-5 5 5 5V7z"/><path d="M16 7l5 5-5 5V7z"/>',
  flipV: '<path d="M3 12h18"/><path d="M7 8l5-5 5 5H7z"/><path d="M7 16l5 5 5-5H7z"/>',
  resize: '<path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/>',
  censor: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/><path d="M15 3v18"/><path d="M3 9h18"/><path d="M3 15h18"/>',
  blurDrop: '<path d="M12 2.7l5.7 6.5a7.5 7.5 0 1 1-11.4 0L12 2.7z"/><path d="M9.5 14.5a3 3 0 0 0 3 2.5"/>',
  eyedropper: '<path d="M19.5 4.5a2.1 2.1 0 0 0-3 0L13 8l-1.5-1.5-1.5 1.5L11.5 9.5 4 17v3h3l7.5-7.5L16 14l1.5-1.5L16 11l3.5-3.5a2.1 2.1 0 0 0 0-3z"/>',
  shapeArrow: '<path d="M5 19 19 5"/><path d="M9 5h10v10"/>',
  shapeRect: '<rect x="4" y="5" width="16" height="14" rx="2"/>',
  shapeCircle: '<circle cx="12" cy="12" r="8"/>',
  shapeLine: '<path d="M5 19 19 5"/>',
  external: '<path d="M14 4h6v6"/><path d="M10 14 20 4"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  sticker: '<path d="M15.5 3H6a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3h12a3 3 0 0 0 3-3V8.5L15.5 3z"/><path d="M15 3v4a2 2 0 0 0 2 2h4"/>',
} as const;

export const STUDIO_PHOTO_CSS = `
.ph-app {
  display: flex;
  flex-direction: column;
  width: 100%;
  flex: 1 1 auto;
  min-height: 0;
  height: 100%;
  overflow: hidden;
  background: var(--st-bg, #0b0c0f);
  color: var(--st-ink, #f1f3f7);
  font-family: var(--st-font, 'Inter', system-ui, -apple-system, sans-serif);
  user-select: none;
}

.ph-app .st-ico {
  display: inline-block;
  flex-shrink: 0;
  vertical-align: middle;
}

/* ── Unified 42px Matte Darkroom Toolbar ── */
.ph-toolbar-wrap {
  position: relative;
  flex: 0 0 auto;
  z-index: 20;
  background: var(--st-panel, #13151a);
  border-bottom: 1px solid var(--st-line);
}

.ph-toolbar {
  min-height: 40px;
  height: auto;
  padding: 4px 8px;
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
  overflow: visible;
}
.ph-toolbar .st-btn-sm {
  height: 26px;
  padding: 0 7px;
  font-size: 11px;
  gap: 4px;
}

.ph-mode-tabs {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border-radius: 6px;
  background: #0b0d12;
  border: 1px solid var(--st-line);
  flex-shrink: 0;
}

.ph-mode-tab {
  height: 25px;
  padding: 0 7px;
  border-radius: 4px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--st-muted, #8b93a6);
  font-size: 11px;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.12s ease, color 0.12s ease, border-color 0.12s ease;
}
.ph-mode-tab:hover {
  color: var(--st-ink, #f1f3f7);
  background: rgba(255, 255, 255, 0.04);
}
.ph-mode-tab.active {
  background: var(--st-panel-2, #1a1d24);
  border-color: rgba(56, 189, 248, 0.42);
  color: #f8fafc;
  font-weight: 600;
}
.ph-mode-tab.active .st-ico {
  color: var(--st-accent, #38bdf8);
}

.ph-tb-actions {
  display: none;
  align-items: center;
  gap: 3px;
  flex: 1 1 auto;
  min-width: 0;
  flex-wrap: wrap;
}
.ph-tb-actions.is-active {
  display: flex;
}

.ph-sep {
  width: 1px;
  height: 18px;
  background: var(--st-line);
  margin: 0 1px;
  flex-shrink: 0;
}

.ph-spacer {
  flex: 1 1 0;
  min-width: 2px;
}

.ph-ic-btn {
  width: 26px;
  height: 26px;
  padding: 0;
  border-radius: 5px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--st-muted, #8b93a6);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
  transition: background 0.12s ease, border-color 0.12s ease, color 0.12s ease;
}
.ph-ic-btn:hover {
  background: var(--st-panel-2, #1a1d24);
  border-color: var(--st-line);
  color: var(--st-ink, #f1f3f7);
}
.ph-ic-btn:disabled {
  opacity: 0.36;
  pointer-events: none;
}

.ph-zoom-group {
  display: inline-flex;
  align-items: center;
  gap: 1px;
  padding: 1px;
  border-radius: 6px;
  background: #0b0d12;
  border: 1px solid var(--st-line);
  flex-shrink: 0;
}
.ph-zoom-btn {
  height: 24px;
  min-width: 22px;
  padding: 0 4px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--st-muted, #8b93a6);
  font-family: var(--st-mono, ui-monospace, monospace);
  font-size: 10.5px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 0.12s ease, color 0.12s ease;
}
.ph-zoom-btn:hover {
  background: var(--st-panel-2, #1a1d24);
  color: var(--st-ink, #f1f3f7);
}

.ph-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 24px;
  padding: 0 6px;
  border-radius: 5px;
  font-family: var(--st-mono, ui-monospace, 'JetBrains Mono', monospace);
  font-size: 10px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: var(--st-muted, #8b93a6);
  background: #0b0d12;
  border: 1px solid var(--st-line);
  white-space: nowrap;
  flex-shrink: 0;
}

@media (max-width: 1360px) {
  .ph-toolbar .ph-sep {
    display: none;
  }
}

.ph-swatch-pill {
  display: none;
  align-items: center;
  gap: 6px;
  height: 26px;
  padding: 0 8px;
  border-radius: 999px;
  border: 1px solid var(--st-line-hi);
  background: var(--st-panel-2, #1a1d24);
  font-family: var(--st-mono, ui-monospace, monospace);
  font-size: 10.5px;
  color: var(--st-ink, #f1f3f7);
  cursor: pointer;
  flex-shrink: 0;
}
.ph-swatch-pill.is-visible {
  display: inline-flex;
}

.ph-swatch-dot {
  width: 11px;
  height: 11px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.45);
  flex-shrink: 0;
}

.ph-btn-active {
  background: rgba(56, 189, 248, 0.16) !important;
  border-color: rgba(56, 189, 248, 0.56) !important;
  color: #e0f2fe !important;
}

.ph-panel {
  display: none;
  flex: 1 1 auto;
  min-height: 0;
  flex-direction: column;
  overflow: hidden;
}
.ph-panel.is-active {
  display: flex;
}

#phPanelBatch {
  overflow-y: auto;
}

/* ── Compact Contextual Tool Strip (only shown when active tool has options) ── */
.ph-ctxbar {
  display: none;
  align-items: center;
  gap: 8px;
  min-height: 36px;
  padding: 4px 12px;
  background: #0e1015;
  border-bottom: 1px solid var(--st-line);
  font-size: 11.5px;
  color: var(--st-muted, #8b93a6);
  overflow-x: auto;
  flex-shrink: 0;
}
.ph-ctxbar.is-visible {
  display: flex;
}

.ph-ctx-group {
  display: none;
  align-items: center;
  gap: 8px;
  flex-wrap: nowrap;
  width: 100%;
}
.ph-ctx-group.is-active {
  display: flex;
}

.ph-ctx-title {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--st-ink, #f1f3f7);
  white-space: nowrap;
}

.ph-ctx-label {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11.5px;
  color: #cbd5e1;
  white-space: nowrap;
}

.ph-input,
.ph-select {
  background: #0b0d12;
  border: 1px solid var(--st-line);
  border-radius: 6px;
  color: var(--st-ink, #f1f3f7);
  padding: 4px 8px;
  font-size: 11.5px;
  outline: none;
  transition: border-color 0.12s ease;
}
.ph-input:focus,
.ph-select:focus {
  border-color: var(--st-accent, #38bdf8);
}
.ph-select option {
  background: #13151a;
  color: var(--st-ink, #f1f3f7);
}

.ph-color-input {
  width: 24px;
  height: 24px;
  padding: 1px;
  border: 1px solid var(--st-line-hi);
  border-radius: 5px;
  background: #0b0d12;
  cursor: pointer;
}

/* ── Resize Popover ── */
.ph-popover {
  position: absolute;
  top: 100%;
  margin-top: 2px;
  left: 340px;
  z-index: 45;
  display: none;
  flex-direction: column;
  gap: 10px;
  width: 276px;
  padding: 12px;
  border-radius: 10px;
  background: var(--st-panel, #13151a);
  border: 1px solid var(--st-line-hi);
  box-shadow: 0 20px 44px rgba(0, 0, 0, 0.72);
}
.ph-popover.is-open {
  display: flex;
}

.ph-popover-row {
  display: flex;
  align-items: center;
  gap: 6px;
}
.ph-popover-row input[type="number"] {
  width: 88px;
}

/* ── Main 3-Column Darkroom Workspace ── */
.ph-main {
  display: flex;
  flex: 1 1 auto;
  min-height: 0;
  overflow: hidden;
  gap: 0;
  padding: 0;
}

/* Left Vertical Tool Rail (48px) */
.ph-rail {
  width: 48px;
  flex: 0 0 48px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 8px 4px;
  background: #0f1116;
  border-right: 1px solid var(--st-line);
  z-index: 6;
}

.ph-tool-btn {
  position: relative;
  width: 36px;
  height: 36px;
  border-radius: 7px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--st-muted, #8b93a6);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 0.12s ease, border-color 0.12s ease, color 0.12s ease;
}
.ph-tool-btn:hover {
  background: var(--st-panel-2, #1a1d24);
  color: var(--st-ink, #f1f3f7);
}
.ph-tool-btn.is-active {
  background: rgba(56, 189, 248, 0.14);
  border-color: rgba(56, 189, 248, 0.56);
  color: #38bdf8;
}

.ph-tool-key {
  position: absolute;
  right: 3px;
  bottom: 2px;
  font-family: var(--st-mono, ui-monospace, monospace);
  font-size: 8.5px;
  font-weight: 600;
  color: rgba(148, 163, 184, 0.72);
  pointer-events: none;
}
.ph-tool-btn.is-active .ph-tool-key {
  color: rgba(186, 230, 253, 0.9);
}

/* Center Matte Darkroom Stage */
.ph-stage {
  position: relative;
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  background: #08090d;
  padding: 0;
}

.ph-viewport {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  touch-action: none;
}

.ph-artboard {
  position: absolute;
  left: 0;
  top: 0;
  transform-origin: 0 0;
  box-shadow: 0 20px 56px rgba(0, 0, 0, 0.78), 0 0 0 1px rgba(255, 255, 255, 0.12);
  background-color: #161922;
  background-image:
    linear-gradient(45deg, #1f2430 25%, transparent 25%),
    linear-gradient(-45deg, #1f2430 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, #1f2430 75%),
    linear-gradient(-45deg, transparent 75%, #1f2430 75%);
  background-size: 16px 16px;
  background-position: 0 0, 0 8px, 8px -8px, -8px 0;
  display: none;
}
.ph-artboard.has-image {
  display: block;
}

#phMainCanvas {
  display: block;
  width: 100%;
  height: 100%;
  image-rendering: auto;
}

#phOverlayCanvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 4;
}

/* Empty Dropzone inside Stage */
.ph-empty-drop {
  position: absolute;
  inset: 24px;
  z-index: 5;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  text-align: center;
  border: 1.5px dashed var(--st-line-hi);
  border-radius: 14px;
  background: rgba(15, 17, 23, 0.86);
  padding: 28px;
  transition: border-color 0.15s ease, background 0.15s ease;
}
.ph-empty-drop.is-hidden {
  display: none;
}
.ph-empty-drop.is-over {
  border-color: var(--st-accent, #38bdf8);
  background: rgba(56, 189, 248, 0.08);
}

.ph-empty-icon {
  width: 52px;
  height: 52px;
  border-radius: 12px;
  border: 1px solid var(--st-line-hi);
  background: var(--st-panel-2, #1a1d24);
  color: var(--st-accent, #38bdf8);
  display: flex;
  align-items: center;
  justify-content: center;
}

.ph-empty-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--st-ink, #f1f3f7);
}

.ph-empty-sub {
  font-size: 12.5px;
  color: var(--st-muted, #8b93a6);
  max-width: 420px;
}

.ph-empty-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: center;
  margin-top: 4px;
}

.ph-drag-veil {
  position: absolute;
  inset: 14px;
  z-index: 15;
  display: none;
  align-items: center;
  justify-content: center;
  gap: 10px;
  border-radius: 12px;
  border: 1.5px dashed var(--st-accent, #38bdf8);
  background: rgba(10, 12, 16, 0.88);
  font-size: 15px;
  font-weight: 600;
  color: #e0f2fe;
  pointer-events: none;
}
.ph-drag-veil.is-visible {
  display: flex;
}

/* Eyedropper Loupe */
.ph-loupe {
  position: absolute;
  z-index: 12;
  display: none;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  pointer-events: none;
  transform: translate(18px, -50%);
}
.ph-loupe.is-visible {
  display: flex;
}

#phLoupeCanvas {
  width: 90px;
  height: 90px;
  border-radius: 50%;
  border: 2px solid #f8fafc;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.72);
  image-rendering: pixelated;
}

.ph-loupe-hex {
  padding: 2px 7px;
  border-radius: 5px;
  background: rgba(11, 13, 18, 0.94);
  border: 1px solid var(--st-line-hi);
  font-family: var(--st-mono, ui-monospace, monospace);
  font-size: 10.5px;
  color: #f8fafc;
}

/* Floating Toast */
.ph-toast {
  position: absolute;
  left: 50%;
  bottom: 16px;
  transform: translateX(-50%) translateY(14px);
  z-index: 25;
  padding: 7px 14px;
  border-radius: 8px;
  background: rgba(19, 21, 26, 0.96);
  border: 1px solid rgba(56, 189, 248, 0.42);
  color: var(--st-ink, #f1f3f7);
  font-size: 12px;
  font-weight: 500;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.18s ease, transform 0.18s ease;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.6);
}
.ph-toast.is-show {
  opacity: 1;
  transform: translateX(-50%) translateY(0);
}

/* Right Darkroom Inspector Panel (296px) */
.ph-inspector {
  width: 296px;
  flex: 0 0 296px;
  display: flex;
  flex-direction: column;
  background: var(--st-panel, #13151a);
  border-left: 1px solid var(--st-line);
  overflow: hidden;
  padding: 0;
}

.ph-hist-box {
  padding: 6px 10px 5px;
  border-bottom: 1px solid var(--st-line);
  background: #0f1116;
  flex-shrink: 0;
}

.ph-sec-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  margin-bottom: 4px;
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--st-muted, #8b93a6);
}
.ph-sec-title {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

#phHistCanvas {
  display: block;
  width: 100%;
  height: 42px;
  border-radius: 6px;
  background: #07080c;
  border: 1px solid var(--st-line);
}

.ph-inspector-scroll {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding: 7px 10px 28px;
  scroll-padding-bottom: 20px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.ph-section {
  display: flex;
  flex-direction: column;
  gap: 5px;
  flex-shrink: 0;
}

.ph-sub-divider {
  height: 1px;
  background: var(--st-line);
  margin: 1px 0;
}

/* Compact Sliders (Lightroom Density) */
.ph-slider-list {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.ph-slider-item {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.ph-slider-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
  line-height: 1.2;
  color: #cbd5e1;
}

.ph-slider-val {
  font-family: var(--st-mono, ui-monospace, monospace);
  font-size: 10.5px;
  font-variant-numeric: tabular-nums;
  color: var(--st-accent, #38bdf8);
}

.ph-inspector .st-range,
.ph-ctxbar .st-range,
.ph-batch-controls .st-range {
  width: 100%;
  height: 12px;
  accent-color: var(--st-accent, #38bdf8);
  cursor: pointer;
}

/* 10 Matte Presets Grid */
.ph-preset-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 4px;
}

.ph-preset-chip {
  display: flex;
  align-items: center;
  gap: 6px;
  height: 26px;
  padding: 0 7px;
  border-radius: 6px;
  border: 1px solid var(--st-line);
  background: #0e1015;
  color: #cbd5e1;
  font-size: 11px;
  font-weight: 500;
  cursor: pointer;
  text-align: left;
  transition: border-color 0.12s ease, background 0.12s ease, color 0.12s ease;
}
.ph-preset-chip:hover {
  border-color: var(--st-line-hi);
  background: var(--st-panel-2, #1a1d24);
  color: #f8fafc;
}
.ph-preset-chip.is-active {
  border-color: rgba(56, 189, 248, 0.62);
  background: rgba(56, 189, 248, 0.14);
  color: #f0f9ff;
  font-weight: 600;
}

.ph-preset-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
  border: 1px solid rgba(255, 255, 255, 0.28);
}

/* Layers Panel */
.ph-layer-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-height: 156px;
  overflow-y: auto;
}

.ph-layer-row {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 7px;
  border-radius: 6px;
  border: 1px solid var(--st-line);
  background: #0e1015;
  cursor: pointer;
  font-size: 11.5px;
  transition: background 0.12s ease, border-color 0.12s ease;
}
.ph-layer-row:hover {
  background: var(--st-panel-2, #1a1d24);
}
.ph-layer-row.is-selected {
  border-color: rgba(56, 189, 248, 0.62);
  background: rgba(56, 189, 248, 0.12);
}
.ph-layer-row.is-hidden-layer {
  opacity: 0.45;
}

.ph-layer-ico {
  display: inline-flex;
  align-items: center;
  color: var(--st-muted, #8b93a6);
  flex-shrink: 0;
}
.ph-layer-row.is-selected .ph-layer-ico {
  color: var(--st-accent, #38bdf8);
}

.ph-layer-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--st-ink, #f1f3f7);
}

.ph-layer-mini {
  background: transparent;
  border: 0;
  color: var(--st-muted, #8b93a6);
  cursor: pointer;
  padding: 2px 3px;
  border-radius: 4px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.ph-layer-mini:hover {
  background: rgba(255, 255, 255, 0.1);
  color: #f8fafc;
}

/* Pinned Export & Handoff Dock */
.ph-export {
  padding: 7px 10px 8px;
  border-top: 1px solid var(--st-line-hi);
  background: #0f1116;
  display: flex;
  flex-direction: column;
  gap: 5px;
  flex-shrink: 0;
  position: relative;
  z-index: 2;
  box-shadow: 0 -6px 16px rgba(0, 0, 0, 0.45);
}
.ph-export .st-btn-sm {
  height: 26px;
}

.ph-fmt-pills {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 4px;
}

.ph-fmt-pill {
  height: 24px;
  padding: 0;
  border-radius: 5px;
  border: 1px solid var(--st-line);
  background: #0b0d12;
  color: var(--st-muted, #8b93a6);
  font-family: var(--st-mono, ui-monospace, monospace);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 0.12s ease, background 0.12s ease, color 0.12s ease;
}
.ph-fmt-pill:hover {
  border-color: var(--st-line-hi);
  color: var(--st-ink, #f1f3f7);
}
.ph-fmt-pill.is-active {
  background: rgba(56, 189, 248, 0.16);
  border-color: rgba(56, 189, 248, 0.62);
  color: #e0f2fe;
}

.ph-export-btns,
.ph-handoff-btns {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 5px;
}

.ph-handoff-btn {
  height: 25px;
  padding: 0 7px;
  border-radius: 5px;
  border: 1px solid var(--st-line);
  background: #141720;
  color: #cbd5e1;
  font-size: 11px;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  cursor: pointer;
  white-space: nowrap;
  transition: border-color 0.12s ease, background 0.12s ease, color 0.12s ease;
}
.ph-handoff-btn:hover {
  border-color: rgba(56, 189, 248, 0.5);
  background: rgba(56, 189, 248, 0.1);
  color: #f0f9ff;
}
.ph-handoff-btn:disabled {
  opacity: 0.45;
  pointer-events: none;
}

.ph-sticker-export-btn {
  width: 100%;
  height: 26px;
  padding: 0 8px;
  border-radius: 5px;
  border: 1px solid rgba(56, 189, 248, 0.36);
  background: rgba(56, 189, 248, 0.1);
  color: #e0f2fe;
  font-size: 11.5px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  cursor: pointer;
  white-space: nowrap;
  transition: border-color 0.12s ease, background 0.12s ease, color 0.12s ease;
}
.ph-sticker-export-btn:hover {
  border-color: rgba(56, 189, 248, 0.68);
  background: rgba(56, 189, 248, 0.18);
  color: #ffffff;
}
.ph-sticker-export-btn:disabled {
  opacity: 0.45;
  pointer-events: none;
}

/* ── Tab 2: Batch Converter ── */
.ph-batch-wrap {
  max-width: 1140px;
  width: 100%;
  margin: 0 auto;
  padding: 16px 20px 32px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.ph-batch-drop {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 24px 18px;
  border-radius: 12px;
  border: 1.5px dashed var(--st-line-hi);
  background: #101218;
  text-align: center;
  cursor: pointer;
  transition: border-color 0.14s ease, background 0.14s ease;
}
.ph-batch-drop.is-over,
.ph-batch-drop:hover {
  border-color: var(--st-accent, #38bdf8);
  background: rgba(56, 189, 248, 0.06);
}

.ph-batch-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border-radius: 10px;
  background: var(--st-panel, #13151a);
  border: 1px solid var(--st-line);
}

.ph-batch-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 11px;
  color: var(--st-muted, #8b93a6);
}

.ph-exif-note {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-family: var(--st-mono, ui-monospace, monospace);
  font-size: 10.5px;
  color: var(--st-muted, #8b93a6);
  padding: 4px 8px;
  border-radius: 6px;
  border: 1px solid var(--st-line);
  background: #0b0d12;
  white-space: nowrap;
}

.ph-batch-table-wrap {
  border-radius: 10px;
  border: 1px solid var(--st-line);
  background: var(--st-panel, #13151a);
  overflow-x: auto;
}

.ph-batch-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12.5px;
}

.ph-batch-table th,
.ph-batch-table td {
  padding: 9px 12px;
  text-align: left;
  border-bottom: 1px solid var(--st-line);
}

.ph-batch-table th {
  font-size: 10.5px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--st-muted, #8b93a6);
  background: #0f1116;
}

.ph-batch-thumb {
  width: 38px;
  height: 38px;
  border-radius: 6px;
  object-fit: cover;
  background: #1a1d24;
  border: 1px solid var(--st-line-hi);
}

.ph-save-badge {
  display: inline-flex;
  align-items: center;
  padding: 2px 7px;
  border-radius: 999px;
  font-family: var(--st-mono, ui-monospace, monospace);
  font-size: 11px;
  font-weight: 600;
}
.ph-save-good {
  background: rgba(34, 197, 94, 0.14);
  color: #4ade80;
  border: 1px solid rgba(34, 197, 94, 0.35);
}
.ph-save-warn {
  background: rgba(245, 158, 11, 0.14);
  color: #fbbf24;
  border: 1px solid rgba(245, 158, 11, 0.35);
}

.ph-batch-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  padding: 9px 14px;
  font-size: 12px;
  color: #cbd5e1;
  background: #0f1116;
}

/* ── Tab 3: Pro Photopea with Loading & Fallback Resilience ── */
.ph-photopea-host {
  flex: 1 1 auto;
  min-height: 0;
  background: #0c0e13;
  position: relative;
}

.ph-photopea-host iframe {
  display: block;
  width: 100%;
  height: 100%;
  border: 0;
}

.ph-photopea-host.is-full {
  position: fixed;
  inset: 0;
  z-index: 999;
  height: 100vh;
}

.ph-photopea-state {
  position: absolute;
  inset: 0;
  z-index: 4;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(11, 12, 15, 0.94);
}
.ph-photopea-state.is-hidden {
  display: none;
}

.ph-photopea-card {
  width: min(460px, 100%);
  padding: 22px 24px;
  border-radius: 12px;
  border: 1px solid var(--st-line-hi);
  background: var(--st-panel, #13151a);
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 12px;
}

.ph-spinner {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 2px solid rgba(56, 189, 248, 0.2);
  border-top-color: var(--st-accent, #38bdf8);
  animation: phSpin 0.8s linear infinite;
}
.ph-photopea-state.is-blocked .ph-spinner {
  display: none;
}

@keyframes phSpin {
  to { transform: rotate(360deg); }
}

.ph-photopea-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--st-ink, #f1f3f7);
}

.ph-photopea-desc {
  font-size: 12px;
  line-height: 1.5;
  color: var(--st-muted, #8b93a6);
}

.ph-photopea-actions {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 2px;
}

@media (max-width: 980px) {
  .ph-main {
    flex-direction: column;
    height: auto;
    min-height: 0;
  }
  .ph-rail {
    width: 100%;
    flex: 0 0 auto;
    flex-direction: row;
    justify-content: center;
    overflow-x: auto;
    border-right: 0;
    border-bottom: 1px solid var(--st-line);
  }
  .ph-stage {
    min-height: 54vh;
  }
  .ph-inspector {
    width: 100%;
    flex: 0 0 auto;
    border-left: 0;
    border-top: 1px solid var(--st-line);
  }
  .ph-popover {
    left: 12px;
  }
}
`;

export const STUDIO_PHOTO_CLIENT_SCRIPT: string = String.raw`
(function () {
  'use strict';

  var PHOTOPEA_URL = 'https://www.photopea.com#%7B%22environment%22%3A%7B%22theme%22%3A1%2C%22lang%22%3A%22ru%22%7D%7D';
  var MAX_HISTORY = 30;
  var MAX_BATCH_FILES = 30;
  var PROXY_MAX_EDGE = 1280;
  var MIN_ZOOM = 0.25;
  var MAX_ZOOM = 4.0;

  var SVG_PATHS = {
    text: '<path d="M4 6V4h16v2"/><path d="M12 4v16"/><path d="M8.5 20h7"/>',
    brush: '<path d="M18.5 3.5a2.1 2.1 0 0 1 2 2L11 15l-4 1 1-4 10.5-8.5z"/><path d="M5 17c-1.5 0-2.5 1.2-2.5 3 2.5 0 4.5-.8 4.5-3 0-.8-.7-1.5-2-1.5"/>',
    censor: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/><path d="M15 3v18"/><path d="M3 9h18"/><path d="M3 15h18"/>',
    shape: '<path d="M5 19 19 5"/><path d="M9 5h10v10"/>',
    sticker: '<path d="M15.5 3H6a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3h12a3 3 0 0 0 3-3V8.5L15.5 3z"/><path d="M15 3v4a2 2 0 0 0 2 2h4"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.5"/><path d="M21 16l-5-5-4 4-2.5-2.5L3 19"/>',
    eye: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z"/><circle cx="12" cy="12" r="2.5"/>',
    eyeOff: '<path d="M3 3l18 18"/><path d="M10.6 10.6a2.5 2.5 0 0 0 3.4 3.4"/><path d="M6.5 6.5C4 8.2 2 12 2 12s3.5 6 10 6c2 0 3.7-.5 5.2-1.3"/><path d="M9.8 5.2A10.7 10.7 0 0 1 12 5c6.5 0 10 7 10 7a16.8 16.8 0 0 1-2.8 3.6"/>',
    arrowUp: '<path d="M12 19V5"/><path d="M6 11l6-6 6 6"/>',
    trash: '<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/><path d="M10 11v6"/><path d="M14 11v6"/>',
    download: '<path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M4 19h16"/>',
    close: '<path d="M18 6 6 18"/><path d="M6 6l12 12"/>',
    maximize: '<path d="M8 3H4v4"/><path d="M16 3h4v4"/><path d="M8 21H4v-4"/><path d="M16 21h4v-4"/>',
    minimize: '<path d="M4 14h6v6"/><path d="M20 10h-6V4"/><path d="M14 10l7-7"/><path d="M3 21l7-7"/>'
  };

  function iconSvg(name, size) {
    var s = size || 13;
    var p = SVG_PATHS[name] || SVG_PATHS.image;
    return '<svg class="st-ico" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  }

  var PRESETS = [
    { id: 'orig', name: 'Оригинал', dot: '#94a3b8', v: { exposure: 0, contrast: 0, saturation: 0, warmth: 0, hue: 0, vignette: 0, grain: 0, blur: 0 } },
    { id: 'portrait', name: 'Портрет', dot: '#f59e0b', v: { exposure: 8, contrast: 10, saturation: 6, warmth: 14, hue: 0, vignette: 18, grain: 6, blur: 0 } },
    { id: 'teal', name: 'Кино-Тил', dot: '#06b6d4', v: { exposure: -4, contrast: 24, saturation: 12, warmth: -18, hue: -8, vignette: 34, grain: 14, blur: 0 } },
    { id: 'noir', name: 'Нуар Ч/Б', dot: '#e2e8f0', v: { exposure: 4, contrast: 38, saturation: -100, warmth: 0, hue: 0, vignette: 45, grain: 26, blur: 0 } },
    { id: 'kodak', name: 'Кодак 90-е', dot: '#fb923c', v: { exposure: 6, contrast: 14, saturation: -8, warmth: 28, hue: 6, vignette: 26, grain: 32, blur: 0 } },
    { id: 'cyber', name: 'Кибер-Неон', dot: '#d946ef', v: { exposure: 4, contrast: 32, saturation: 48, warmth: -26, hue: 22, vignette: 28, grain: 8, blur: 0 } },
    { id: 'matte', name: 'Матовый', dot: '#a8a29e', v: { exposure: 10, contrast: -22, saturation: -14, warmth: 10, hue: 0, vignette: 16, grain: 12, blur: 0 } },
    { id: 'vivid', name: 'Сочный', dot: '#22c55e', v: { exposure: 6, contrast: 18, saturation: 36, warmth: 8, hue: 0, vignette: 10, grain: 0, blur: 0 } },
    { id: 'cold', name: 'Холодный', dot: '#38bdf8', v: { exposure: 2, contrast: 16, saturation: -6, warmth: -38, hue: -6, vignette: 22, grain: 6, blur: 0 } },
    { id: 'drama', name: 'Драма', dot: '#ef4444', v: { exposure: -12, contrast: 44, saturation: -18, warmth: -10, hue: 0, vignette: 55, grain: 20, blur: 0 } }
  ];

  var CROP_ASPECTS = {
    'free': null,
    '1:1': 1,
    '16:9': 16 / 9,
    '9:16': 9 / 16,
    '4:3': 4 / 3,
    '16:6': 16 / 6
  };

  function $(id) {
    return document.getElementById(id);
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function fmtBytes(bytes) {
    if (!bytes || bytes <= 0) return '0 KB';
    if (bytes >= 1048576) return (bytes / 1048576).toFixed(2) + ' MB';
    return Math.max(1, Math.round(bytes / 1024)) + ' KB';
  }

  function rgbToHex(r, g, b) {
    function h(n) {
      var s = clamp(Math.round(n), 0, 255).toString(16);
      return s.length < 2 ? '0' + s : s;
    }
    return '#' + h(r) + h(g) + h(b);
  }

  function makeCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  }

  function cloneCanvas(src) {
    var c = makeCanvas(src.width, src.height);
    c.getContext('2d').drawImage(src, 0, 0);
    return c;
  }

  var toastTimer = null;
  function showToast(msg) {
    if (window.STUDIO_API && typeof window.STUDIO_API.toast === 'function') {
      try {
        window.STUDIO_API.toast(msg);
        return;
      } catch (_e) {
        // fallback below
      }
    }
    var el = $('phToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('is-show');
    }, 2400);
  }

  function triggerDownload(blob, filename) {
    if (window.STUDIO_API && typeof window.STUDIO_API.downloadBlob === 'function') {
      try {
        window.STUDIO_API.downloadBlob(blob, filename);
        return;
      } catch (_e) {
        // fallback below
      }
    }
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 3000);
  }

  // ── Core Darkroom State ───────────────────────────────────────────────────────
  var state = {
    activeTab: 'editor',
    tool: 'move',
    hasImage: false,
    fileName: 'gigastudio-photo',
    imgW: 0,
    imgH: 0,
    baseVersion: 0,
    baseCanvas: null,
    rawOriginalCanvas: null,
    baseVisible: true,
    baseOpacity: 100,
    adj: { exposure: 0, contrast: 0, saturation: 0, warmth: 0, hue: 0, vignette: 0, grain: 0, blur: 0, preset: 'orig' },
    layers: [],
    nextLayerId: 1,
    selectedLayerId: 'base',
    zoom: 1,
    panX: 0,
    panY: 0,
    splitView: false,
    splitRatio: 0.5,
    history: [],
    histIdx: -1,
    // Tool settings
    brushColor: '#38bdf8',
    brushSize: 16,
    brushSoft: 20,
    brushAlpha: 100,
    censorMode: 'mosaic',
    censorSize: 38,
    censorStrength: 16,
    wandTol: 28,
    wandFeather: 2,
    wandContig: true,
    textVal: 'GigaStudio',
    textFont: 'Unbounded',
    textSize: 58,
    textColor: '#ffffff',
    textStroke: '#090c14',
    textStrokeW: 4,
    textBold: true,
    textShadow: true,
    shapeMode: 'arrow',
    shapeColor: '#38bdf8',
    shapeWidth: 6,
    shapeFill: false,
    // Crop interactive state
    cropRect: null,
    cropAspectKey: 'free',
    // Export state
    exportFmt: 'image/webp',
    exportQuality: 90,
    // Interaction state
    spaceDown: false,
    pointerMode: null, // 'pan' | 'split' | 'layer-drag' | 'layer-scale' | 'crop-move' | 'crop-handle' | 'brush' | 'censor' | 'shape'
    cropHandle: null,
    dragStart: null,
    activeStrokeLayer: null,
    hoverImgPt: null,
    hoverScreenPt: null,
    pickedHex: null,
    photopeaMounted: false
  };

  // Offscreen work canvases reused across frames (including 1280px interactive proxy)
  var gradedCanvas = makeCanvas(1, 1);
  var proxyBaseCanvas = makeCanvas(1, 1);
  var proxyGradedCanvas = makeCanvas(1, 1);
  var histSampleCanvas = makeCanvas(1, 1);
  var scratchCanvas = makeCanvas(1, 1);
  var maskCanvas = makeCanvas(1, 1);
  var proxyBaseVersion = -1;
  var gradedCacheKey = '';
  var gradedCacheCanvas = null;
  var photopeaLoadTimer = null;

  function invalidateBaseCache() {
    state.baseVersion += 1;
    gradedCacheKey = '';
    gradedCacheCanvas = null;
  }

  var mainCanvas = $('phMainCanvas');
  var mainCtx = mainCanvas ? mainCanvas.getContext('2d', { willReadFrequently: true }) : null;
  var overlayCanvas = $('phOverlayCanvas');
  var overlayCtx = overlayCanvas ? overlayCanvas.getContext('2d') : null;
  var histCanvas = $('phHistCanvas');
  var histCtx = histCanvas ? histCanvas.getContext('2d') : null;
  var loupeCanvas = $('phLoupeCanvas');
  var loupeCtx = loupeCanvas ? loupeCanvas.getContext('2d') : null;
  var viewportEl = $('phViewport');
  var artboardEl = $('phArtboard');

  if (!mainCanvas || !mainCtx || !overlayCanvas || !overlayCtx || !viewportEl || !artboardEl) {
    return;
  }

  // ── Tabs (Editor / Batch / Photopea) ──────────────────────────────────────────
  function switchTab(tabName) {
    state.activeTab = tabName;
    var btns = document.querySelectorAll('[data-ph-tab]');
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      var isAct = b.getAttribute('data-ph-tab') === tabName;
      b.classList.toggle('active', isAct);
      b.setAttribute('aria-selected', isAct ? 'true' : 'false');
    }
    var bars = document.querySelectorAll('[data-ph-bar]');
    for (var j = 0; j < bars.length; j++) {
      bars[j].classList.toggle('is-active', bars[j].getAttribute('data-ph-bar') === tabName);
    }
    var pop = $('phResizePopover');
    if (pop && tabName !== 'editor') pop.classList.remove('is-open');

    $('phPanelEditor').classList.toggle('is-active', tabName === 'editor');
    $('phPanelBatch').classList.toggle('is-active', tabName === 'batch');
    $('phPanelPhotopea').classList.toggle('is-active', tabName === 'photopea');

    if (tabName === 'editor') {
      requestAnimationFrame(function () {
        resizeOverlay();
        renderOverlay();
      });
    } else if (tabName === 'photopea' && !state.photopeaMounted) {
      mountPhotopea();
    }
  }

  function setPhotopeaState(mode) {
    var st = $('phPhotopeaState');
    var titleEl = $('phPhotopeaStateTitle');
    var descEl = $('phPhotopeaStateDesc');
    if (!st) return;
    if (mode === 'ready') {
      st.classList.add('is-hidden');
      st.classList.remove('is-blocked');
      return;
    }
    st.classList.remove('is-hidden');
    var blocked = mode === 'blocked';
    st.classList.toggle('is-blocked', blocked);
    if (titleEl) {
      titleEl.textContent = blocked
        ? 'Photopea не загрузился в окне'
        : 'Загрузка Photopea Pro (PSD / FIG / RAW)...';
    }
    if (descEl) {
      descEl.textContent = blocked
        ? 'Похоже, браузер или расширение блокирует сторонний iframe. Вы можете открыть редактор в отдельной вкладке.'
        : 'Если редактор не появляется из-за политики сторонних iframe, откройте Photopea в отдельной вкладке.';
    }
  }

  function mountPhotopea() {
    var host = $('phPhotopeaHost');
    if (!host) return;
    if (photopeaLoadTimer) {
      clearTimeout(photopeaLoadTimer);
      photopeaLoadTimer = null;
    }
    var prev = $('phPhotopeaFrame');
    if (prev && prev.parentNode) {
      prev.parentNode.removeChild(prev);
    }
    setPhotopeaState('loading');

    var iframe = document.createElement('iframe');
    iframe.id = 'phPhotopeaFrame';
    iframe.src = PHOTOPEA_URL;
    iframe.setAttribute('allow', 'clipboard-read; clipboard-write');
    iframe.setAttribute('title', 'Photopea Pro Photoshop Editor');
    iframe.addEventListener('load', function () {
      if (photopeaLoadTimer) {
        clearTimeout(photopeaLoadTimer);
        photopeaLoadTimer = null;
      }
      setPhotopeaState('ready');
    });
    iframe.addEventListener('error', function () {
      if (photopeaLoadTimer) {
        clearTimeout(photopeaLoadTimer);
        photopeaLoadTimer = null;
      }
      setPhotopeaState('blocked');
    });
    host.appendChild(iframe);
    state.photopeaMounted = true;

    photopeaLoadTimer = setTimeout(function () {
      photopeaLoadTimer = null;
      var st = $('phPhotopeaState');
      if (st && !st.classList.contains('is-hidden')) {
        setPhotopeaState('blocked');
      }
    }, 6500);
  }

  // ── Undo / Redo (30 steps) ────────────────────────────────────────────────────
  function cloneLayers(list) {
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var l = list[i];
      var copy = {};
      for (var k in l) {
        if (Object.prototype.hasOwnProperty.call(l, k)) {
          if (k === 'points' && Array.isArray(l.points)) {
            var pts = [];
            for (var p = 0; p < l.points.length; p++) {
              pts.push({ x: l.points[p].x, y: l.points[p].y });
            }
            copy.points = pts;
          } else {
            copy[k] = l[k];
          }
        }
      }
      out.push(copy);
    }
    return out;
  }

  function cloneAdj(a) {
    return {
      exposure: a.exposure,
      contrast: a.contrast,
      saturation: a.saturation,
      warmth: a.warmth,
      hue: a.hue,
      vignette: a.vignette,
      grain: a.grain,
      blur: a.blur,
      preset: a.preset
    };
  }

  function pushHistory() {
    if (!state.hasImage || !state.baseCanvas) return;
    if (state.histIdx < state.history.length - 1) {
      state.history = state.history.slice(0, state.histIdx + 1);
    }
    state.history.push({
      imgW: state.imgW,
      imgH: state.imgH,
      baseCanvas: state.baseCanvas,
      rawOriginalCanvas: state.rawOriginalCanvas,
      baseVisible: state.baseVisible,
      baseOpacity: state.baseOpacity,
      adj: cloneAdj(state.adj),
      layers: cloneLayers(state.layers),
      selectedLayerId: state.selectedLayerId
    });
    if (state.history.length > MAX_HISTORY) {
      state.history.shift();
    }
    state.histIdx = state.history.length - 1;
    updateHistoryButtons();
  }

  function applySnapshot(snap) {
    state.imgW = snap.imgW;
    state.imgH = snap.imgH;
    state.baseCanvas = snap.baseCanvas;
    state.rawOriginalCanvas = snap.rawOriginalCanvas;
    state.baseVisible = snap.baseVisible;
    state.baseOpacity = snap.baseOpacity;
    state.adj = cloneAdj(snap.adj);
    state.layers = cloneLayers(snap.layers);
    state.selectedLayerId = snap.selectedLayerId;
    invalidateBaseCache();
    mainCanvas.width = state.imgW;
    mainCanvas.height = state.imgH;
    artboardEl.style.width = state.imgW + 'px';
    artboardEl.style.height = state.imgH + 'px';
    syncGradingUI();
    renderLayerList();
    updateDimsBadge();
    scheduleRender(true, false);
    updateHistoryButtons();
  }

  function undo() {
    if (state.histIdx <= 0) return;
    state.histIdx -= 1;
    applySnapshot(state.history[state.histIdx]);
    showToast('Отменено (шаг ' + (state.histIdx + 1) + '/' + state.history.length + ')');
  }

  function redo() {
    if (state.histIdx >= state.history.length - 1) return;
    state.histIdx += 1;
    applySnapshot(state.history[state.histIdx]);
    showToast('Повторено (шаг ' + (state.histIdx + 1) + '/' + state.history.length + ')');
  }

  function updateHistoryButtons() {
    var btnU = $('phBtnUndo');
    var btnR = $('phBtnRedo');
    var badge = $('phHistBadge');
    if (btnU) btnU.disabled = state.histIdx <= 0;
    if (btnR) btnR.disabled = state.histIdx < 0 || state.histIdx >= state.history.length - 1;
    if (badge) {
      badge.textContent = (state.histIdx >= 0 ? state.histIdx + 1 : 0) + '/' + MAX_HISTORY;
    }
  }

  // ── Viewport Coordinate Transforms ────────────────────────────────────────────
  function resizeOverlay() {
    var rect = viewportEl.getBoundingClientRect();
    var dpr = window.devicePixelRatio || 1;
    var w = Math.max(1, Math.round(rect.width));
    var h = Math.max(1, Math.round(rect.height));
    overlayCanvas.width = Math.round(w * dpr);
    overlayCanvas.height = Math.round(h * dpr);
    overlayCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function applyArtboardTransform() {
    artboardEl.style.transform = 'translate(' + state.panX.toFixed(1) + 'px, ' + state.panY.toFixed(1) + 'px) scale(' + state.zoom.toFixed(4) + ')';
    var lbl = $('phZoomLabel');
    if (lbl) lbl.textContent = Math.round(state.zoom * 100) + '%';
    renderOverlay();
  }

  function fitToViewport() {
    if (!state.hasImage) return;
    var rect = viewportEl.getBoundingClientRect();
    var pad = 44;
    var availW = Math.max(120, rect.width - pad * 2);
    var availH = Math.max(120, rect.height - pad * 2);
    var z = Math.min(availW / state.imgW, availH / state.imgH, 1.0);
    state.zoom = clamp(z, MIN_ZOOM, MAX_ZOOM);
    state.panX = (rect.width - state.imgW * state.zoom) / 2;
    state.panY = (rect.height - state.imgH * state.zoom) / 2;
    applyArtboardTransform();
  }

  function setZoomAt(newZoom, screenX, screenY) {
    if (!state.hasImage) return;
    var rect = viewportEl.getBoundingClientRect();
    var sx = typeof screenX === 'number' ? screenX : rect.width / 2;
    var sy = typeof screenY === 'number' ? screenY : rect.height / 2;
    var clamped = clamp(newZoom, MIN_ZOOM, MAX_ZOOM);
    var imgX = (sx - state.panX) / state.zoom;
    var imgY = (sy - state.panY) / state.zoom;
    state.zoom = clamped;
    state.panX = sx - imgX * state.zoom;
    state.panY = sy - imgY * state.zoom;
    applyArtboardTransform();
  }

  function screenToImage(sx, sy) {
    return {
      x: (sx - state.panX) / state.zoom,
      y: (sy - state.panY) / state.zoom
    };
  }

  function imageToScreen(ix, iy) {
    return {
      x: state.panX + ix * state.zoom,
      y: state.panY + iy * state.zoom
    };
  }

  // ── Load Image & Procedural High-Res Studio Test Photo ────────────────────────
  function updateDimsBadge() {
    var el = $('phDimsBadge');
    if (!el) return;
    el.textContent = state.hasImage ? (state.imgW + ' × ' + state.imgH + ' px') : 'Нет фото';
  }

  function loadBaseFromCanvas(canvas, fileName) {
    state.hasImage = true;
    state.fileName = fileName || 'gigastudio-photo';
    state.imgW = canvas.width;
    state.imgH = canvas.height;
    state.baseCanvas = cloneCanvas(canvas);
    state.rawOriginalCanvas = cloneCanvas(canvas);
    state.baseVisible = true;
    state.baseOpacity = 100;
    state.adj = { exposure: 0, contrast: 0, saturation: 0, warmth: 0, hue: 0, vignette: 0, grain: 0, blur: 0, preset: 'orig' };
    state.layers = [];
    state.selectedLayerId = 'base';
    state.splitView = false;
    state.cropRect = null;
    state.history = [];
    state.histIdx = -1;
    invalidateBaseCache();

    mainCanvas.width = state.imgW;
    mainCanvas.height = state.imgH;
    artboardEl.style.width = state.imgW + 'px';
    artboardEl.style.height = state.imgH + 'px';
    artboardEl.classList.add('has-image');
    $('phDropzone').classList.add('is-hidden');
    $('phBtnSplit').classList.remove('ph-btn-active');

    syncGradingUI();
    renderLayerList();
    updateDimsBadge();
    pushHistory();
    resizeOverlay();
    fitToViewport();
    scheduleRender(true, false);
  }

  function loadImageFile(file) {
    if (!file || !file.type || file.type.indexOf('image/') !== 0) {
      showToast('Поддерживаются изображения PNG, JPG, WebP, AVIF, GIF');
      return;
    }
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () {
      var w = img.naturalWidth || img.width;
      var h = img.naturalHeight || img.height;
      // Cap ultra-huge images gracefully at 4096px max side to keep browser responsive
      var maxSide = 4096;
      if (w > maxSide || h > maxSide) {
        var sc = maxSide / Math.max(w, h);
        w = Math.round(w * sc);
        h = Math.round(h * sc);
      }
      var c = makeCanvas(w, h);
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      var cleanName = (file.name || 'photo').replace(/\.[^.]+$/, '');
      loadBaseFromCanvas(c, cleanName);
      showToast('Загружено: ' + cleanName + ' (' + w + '×' + h + ')');
    };
    img.onerror = function () {
      URL.revokeObjectURL(url);
      showToast('Не удалось декодировать изображение');
    };
    img.src = url;
  }

  function loadStickerFile(file) {
    if (!state.hasImage) {
      loadImageFile(file);
      return;
    }
    if (!file || !file.type || file.type.indexOf('image/') !== 0) return;
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () {
      var targetW = Math.min(img.naturalWidth, Math.round(state.imgW * 0.36));
      var sc = targetW / Math.max(1, img.naturalWidth);
      var targetH = Math.max(16, Math.round(img.naturalHeight * sc));
      var c = makeCanvas(img.naturalWidth, img.naturalHeight);
      c.getContext('2d').drawImage(img, 0, 0);
      URL.revokeObjectURL(url);
      var id = 'layer_' + (state.nextLayerId++);
      state.layers.push({
        id: id,
        type: 'sticker',
        name: 'Стикер: ' + (file.name || 'overlay').slice(0, 18),
        visible: true,
        opacity: 100,
        canvas: c,
        x: Math.round((state.imgW - targetW) / 2),
        y: Math.round((state.imgH - targetH) / 2),
        w: targetW,
        h: targetH
      });
      state.selectedLayerId = id;
      setTool('move');
      pushHistory();
      renderLayerList();
      scheduleRender(true);
      showToast('Слой-стикер добавлен (тяните мышью для перемещения)');
    };
    img.onerror = function () {
      URL.revokeObjectURL(url);
      showToast('Ошибка загрузки стикера');
    };
    img.src = url;
  }

  function generateStudioDemoPhoto() {
    var w = 1280;
    var h = 800;
    var c = makeCanvas(w, h);
    var ctx = c.getContext('2d');

    // Clean studio cyan-indigo backdrop (great contrast for Magic Wand & Auto-Cutout!)
    var bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#121b2e');
    bg.addColorStop(0.5, '#16243d');
    bg.addColorStop(1, '#101828');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle studio backlight halo behind center subject
    var halo = ctx.createRadialGradient(w * 0.5, h * 0.45, 40, w * 0.5, h * 0.45, 360);
    halo.addColorStop(0, 'rgba(63, 212, 232, 0.34)');
    halo.addColorStop(0.55, 'rgba(168, 85, 247, 0.16)');
    halo.addColorStop(1, 'rgba(16, 24, 40, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, w, h);

    // Center high-contrast Studio Subject: Neon Cyber-Camera Sculpture
    ctx.save();
    ctx.translate(w * 0.5, h * 0.46);

    // Pedestal shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 210, 230, 34, 0, 0, Math.PI * 2);
    ctx.fill();

    // Outer hexagonal armor frame
    ctx.beginPath();
    for (var i = 0; i < 6; i++) {
      var ang = (Math.PI / 3) * i - Math.PI / 6;
      var rx = Math.cos(ang) * 215;
      var ry = Math.sin(ang) * 215;
      if (i === 0) ctx.moveTo(rx, ry);
      else ctx.lineTo(rx, ry);
    }
    ctx.closePath();
    var bodyGrad = ctx.createLinearGradient(-200, -200, 200, 220);
    bodyGrad.addColorStop(0, '#2a1c4d');
    bodyGrad.addColorStop(0.45, '#19142c');
    bodyGrad.addColorStop(1, '#0b101e');
    ctx.fillStyle = bodyGrad;
    ctx.fill();
    ctx.lineWidth = 6;
    var rimGrad = ctx.createLinearGradient(-220, -180, 220, 180);
    rimGrad.addColorStop(0, '#38bdf8');
    rimGrad.addColorStop(0.5, '#c084fc');
    rimGrad.addColorStop(1, '#fb7185');
    ctx.strokeStyle = rimGrad;
    ctx.stroke();

    // Camera Lens concentric rings
    var rings = [
      { r: 148, fill: '#0b0e18', stroke: '#475569', lw: 4 },
      { r: 126, fill: '#141a2b', stroke: '#38bdf8', lw: 3 },
      { r: 98, fill: '#070b14', stroke: '#a855f7', lw: 3 }
    ];
    for (var rIdx = 0; rIdx < rings.length; rIdx++) {
      var rg = rings[rIdx];
      ctx.beginPath();
      ctx.arc(0, 0, rg.r, 0, Math.PI * 2);
      ctx.fillStyle = rg.fill;
      ctx.fill();
      ctx.lineWidth = rg.lw;
      ctx.strokeStyle = rg.stroke;
      ctx.stroke();
    }

    // Optical glass interior with prismatic sheen
    var glass = ctx.createRadialGradient(-28, -28, 8, 0, 0, 92);
    glass.addColorStop(0, '#e0f2fe');
    glass.addColorStop(0.22, '#38bdf8');
    glass.addColorStop(0.55, '#6d28d9');
    glass.addColorStop(0.85, '#1e1b4b');
    glass.addColorStop(1, '#020617');
    ctx.beginPath();
    ctx.arc(0, 0, 88, 0, Math.PI * 2);
    ctx.fillStyle = glass;
    ctx.fill();

    // Aperture blades hint
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 2;
    for (var b = 0; b < 8; b++) {
      var ba = (Math.PI / 4) * b;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ba) * 34, Math.sin(ba) * 34);
      ctx.lineTo(Math.cos(ba + 0.55) * 84, Math.sin(ba + 0.55) * 84);
      ctx.stroke();
    }

    // Specular lens glint
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.beginPath();
    ctx.ellipse(-30, -34, 20, 11, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.65)';
    ctx.beginPath();
    ctx.arc(32, 34, 10, 0, Math.PI * 2);
    ctx.fill();

    // Warm orange studio accent pill on top of sculpture
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.roundRect(-48, -184, 96, 16, 8);
    ctx.fill();

    // Title plaque inside sculpture base
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GIGA OPTICS 50mm f/1.2', 0, 178);
    ctx.restore();

    // Studio Color-Checker Calibration Bar (bottom-left — awesome for testing RGB histogram & grading!)
    var swatches = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#06b6d4', '#3b82f6', '#a855f7', '#f8fafc'];
    ctx.fillStyle = 'rgba(8, 12, 22, 0.86)';
    ctx.beginPath();
    ctx.roundRect(42, h - 98, swatches.length * 40 + 24, 58, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    for (var s = 0; s < swatches.length; s++) {
      ctx.fillStyle = swatches[s];
      ctx.beginPath();
      ctx.roundRect(54 + s * 40, h - 85, 32, 32, 6);
      ctx.fill();
    }

    // Sample Private ID Card (bottom-right — ideal to test Mosaic / Blur Privacy Censor Brush!)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.beginPath();
    ctx.roundRect(w - 344, h - 106, 302, 66, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#fb7185';
    ctx.font = '700 11px ui-monospace, monospace';
    ctx.fillText('СЕКРЕТНЫЙ КОД (проверь Цензуру M):', w - 328, h - 80);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 20px ui-monospace, monospace';
    ctx.fillText('KEY-4829-STUDIO-99', w - 328, h - 54);

    loadBaseFromCanvas(c, 'gigastudio-demo');
    showToast('Тестовое студийное фото 1280×800 создано! Пробуй пресеты, авто-вырезку и цензуру');
  }

  // ── Lightroom Pixel Grading Engine (1280px Proxy + Full-Res) & Composite ─────
  function hasPixelGrading(a) {
    return a.exposure !== 0 || a.contrast !== 0 || a.saturation !== 0 || a.warmth !== 0 || a.hue !== 0 || a.grain !== 0;
  }

  function ensureProxyBase() {
    var maxSide = Math.max(state.imgW, state.imgH, 1);
    var scale = Math.min(1, PROXY_MAX_EDGE / maxSide);
    var pw = Math.max(1, Math.round(state.imgW * scale));
    var ph = Math.max(1, Math.round(state.imgH * scale));
    if (proxyBaseVersion !== state.baseVersion || proxyBaseCanvas.width !== pw || proxyBaseCanvas.height !== ph) {
      proxyBaseCanvas.width = pw;
      proxyBaseCanvas.height = ph;
      var pctx = proxyBaseCanvas.getContext('2d');
      pctx.clearRect(0, 0, pw, ph);
      pctx.imageSmoothingEnabled = true;
      pctx.imageSmoothingQuality = 'medium';
      pctx.drawImage(state.baseCanvas, 0, 0, pw, ph);
      proxyBaseVersion = state.baseVersion;
    }
    return { canvas: proxyBaseCanvas, w: pw, h: ph, scale: scale };
  }

  function renderGradedBase(useProxy) {
    var a = state.adj;
    var isProxy = !!(useProxy && Math.max(state.imgW, state.imgH) > PROXY_MAX_EDGE);
    var cacheKey =
      state.baseVersion + '|' + (isProxy ? 'p' : 'f') + '|' +
      a.exposure + ',' + a.contrast + ',' + a.saturation + ',' + a.warmth + ',' +
      a.hue + ',' + a.vignette + ',' + a.grain + ',' + a.blur;
    if (gradedCacheKey === cacheKey && gradedCacheCanvas) {
      return gradedCacheCanvas;
    }

    var srcCanvas;
    var outCanvas;
    var w;
    var h;
    var blurScale;

    if (isProxy) {
      var pb = ensureProxyBase();
      srcCanvas = pb.canvas;
      outCanvas = proxyGradedCanvas;
      w = pb.w;
      h = pb.h;
      blurScale = pb.scale;
    } else {
      srcCanvas = state.baseCanvas;
      outCanvas = gradedCanvas;
      w = state.imgW;
      h = state.imgH;
      blurScale = 1;
    }

    if (outCanvas.width !== w || outCanvas.height !== h) {
      outCanvas.width = w;
      outCanvas.height = h;
    }
    var gctx = outCanvas.getContext('2d', { willReadFrequently: true });
    gctx.clearRect(0, 0, w, h);

    if (a.blur > 0) {
      gctx.filter = 'blur(' + (a.blur * blurScale).toFixed(2) + 'px)';
      gctx.drawImage(srcCanvas, 0, 0);
      gctx.filter = 'none';
    } else {
      gctx.drawImage(srcCanvas, 0, 0);
    }

    if (hasPixelGrading(a)) {
      var imgData = gctx.getImageData(0, 0, w, h);
      var d = imgData.data;

      var expMul = a.exposure >= 0 ? (1 + a.exposure * 0.014) : (1 + a.exposure * 0.0082);
      var expAdd = a.exposure * 0.32;
      var c255 = a.contrast * 2.15;
      var cFactor = (259 * (c255 + 255)) / (255 * (259 - c255));
      var sat = 1 + a.saturation / 100;
      var wR = a.warmth * 0.56;
      var wG = a.warmth * 0.08;
      var wB = -a.warmth * 0.56;
      var useHue = a.hue !== 0;
      var m00 = 1, m01 = 0, m02 = 0, m10 = 0, m11 = 1, m12 = 0, m20 = 0, m21 = 0, m22 = 1;
      if (useHue) {
        var rad = (a.hue * Math.PI) / 180;
        var cosA = Math.cos(rad);
        var sinA = Math.sin(rad);
        var sq = Math.sqrt(1 / 3);
        m00 = cosA + (1 - cosA) / 3;
        m01 = (1 - cosA) / 3 - sq * sinA;
        m02 = (1 - cosA) / 3 + sq * sinA;
        m10 = (1 - cosA) / 3 + sq * sinA;
        m11 = cosA + (1 - cosA) / 3;
        m12 = (1 - cosA) / 3 - sq * sinA;
        m20 = (1 - cosA) / 3 - sq * sinA;
        m21 = (1 - cosA) / 3 + sq * sinA;
        m22 = cosA + (1 - cosA) / 3;
      }
      var grainAmt = a.grain * 0.68;

      for (var y = 0; y < h; y++) {
        var rowOff = y * w;
        for (var x = 0; x < w; x++) {
          var idx = (rowOff + x) * 4;
          if (d[idx + 3] === 0) continue;

          var r = d[idx] * expMul + expAdd + wR;
          var g = d[idx + 1] * expMul + expAdd + wG;
          var b = d[idx + 2] * expMul + expAdd + wB;

          if (c255 !== 0) {
            r = cFactor * (r - 128) + 128;
            g = cFactor * (g - 128) + 128;
            b = cFactor * (b - 128) + 128;
          }

          if (useHue) {
            var nr = r * m00 + g * m01 + b * m02;
            var ng = r * m10 + g * m11 + b * m12;
            var nb = r * m20 + g * m21 + b * m22;
            r = nr;
            g = ng;
            b = nb;
          }

          if (sat !== 1) {
            var luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
            r = luma + (r - luma) * sat;
            g = luma + (g - luma) * sat;
            b = luma + (b - luma) * sat;
          }

          if (grainAmt > 0) {
            var hash = ((x * 374761393 + y * 668265263) ^ (x * 1274126177)) | 0;
            hash = ((hash ^ (hash >> 13)) * 1274126177) | 0;
            var n = (((hash ^ (hash >> 16)) & 255) / 127.5 - 1.0) * grainAmt;
            r += n;
            g += n;
            b += n;
          }

          d[idx] = r < 0 ? 0 : r > 255 ? 255 : r;
          d[idx + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
          d[idx + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
        }
      }
      gctx.putImageData(imgData, 0, 0);
    }

    if (a.vignette > 0) {
      gctx.save();
      gctx.globalCompositeOperation = 'source-atop';
      var cx = w * 0.5;
      var cy = h * 0.5;
      var outerR = Math.sqrt(cx * cx + cy * cy);
      var vg = gctx.createRadialGradient(cx, cy, outerR * 0.34, cx, cy, outerR * 1.02);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, 'rgba(0,0,0,' + ((a.vignette / 100) * 0.88).toFixed(3) + ')');
      gctx.fillStyle = vg;
      gctx.fillRect(0, 0, w, h);
      gctx.restore();
    }

    gradedCacheKey = cacheKey;
    gradedCacheCanvas = outCanvas;
    return outCanvas;
  }

  function drawBrushLayer(ctx, layer) {
    var pts = layer.points;
    if (!pts || pts.length === 0) return;
    ctx.save();
    ctx.globalAlpha = clamp(layer.opacity, 0, 100) / 100;
    ctx.strokeStyle = layer.color;
    ctx.fillStyle = layer.color;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = layer.size;
    if (layer.soft > 0) {
      ctx.shadowColor = layer.color;
      ctx.shadowBlur = Math.round((layer.soft / 100) * layer.size * 0.9);
    }
    if (pts.length === 1) {
      ctx.beginPath();
      ctx.arc(pts[0].x, pts[0].y, layer.size / 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (var i = 1; i < pts.length - 1; i++) {
        var mx = (pts[i].x + pts[i + 1].x) * 0.5;
        var my = (pts[i].y + pts[i + 1].y) * 0.5;
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
      }
      var last = pts[pts.length - 1];
      ctx.lineTo(last.x, last.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawCensorLayer(ctx, layer) {
    var pts = layer.points;
    if (!pts || pts.length === 0) return;
    var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (var i = 0; i < pts.length; i++) {
      if (pts[i].x < minX) minX = pts[i].x;
      if (pts[i].y < minY) minY = pts[i].y;
      if (pts[i].x > maxX) maxX = pts[i].x;
      if (pts[i].y > maxY) maxY = pts[i].y;
    }
    var pad = Math.ceil(layer.size + layer.strength * 1.5 + 8);
    var bx = clamp(Math.floor(minX - pad), 0, state.imgW - 1);
    var by = clamp(Math.floor(minY - pad), 0, state.imgH - 1);
    var ex = clamp(Math.ceil(maxX + pad), bx + 1, state.imgW);
    var ey = clamp(Math.ceil(maxY + pad), by + 1, state.imgH);
    var bw = ex - bx;
    var bh = ey - by;
    if (bw < 2 || bh < 2) return;

    if (scratchCanvas.width !== bw || scratchCanvas.height !== bh) {
      scratchCanvas.width = bw;
      scratchCanvas.height = bh;
    }
    if (maskCanvas.width !== bw || maskCanvas.height !== bh) {
      maskCanvas.width = bw;
      maskCanvas.height = bh;
    }

    var sctx = scratchCanvas.getContext('2d');
    sctx.clearRect(0, 0, bw, bh);

    if (layer.mode === 'mosaic') {
      var block = Math.max(4, Math.round(layer.strength));
      var tw = Math.max(1, Math.round(bw / block));
      var th = Math.max(1, Math.round(bh / block));
      var tiny = makeCanvas(tw, th);
      var tctx = tiny.getContext('2d');
      tctx.imageSmoothingEnabled = true;
      tctx.drawImage(ctx.canvas, bx, by, bw, bh, 0, 0, tw, th);
      sctx.imageSmoothingEnabled = false;
      sctx.drawImage(tiny, 0, 0, tw, th, 0, 0, bw, bh);
      sctx.imageSmoothingEnabled = true;
    } else {
      var blurPx = Math.max(2, Math.round(layer.strength * 0.72));
      sctx.save();
      sctx.filter = 'blur(' + blurPx + 'px)';
      sctx.drawImage(ctx.canvas, bx, by, bw, bh, 0, 0, bw, bh);
      sctx.filter = 'none';
      sctx.restore();
    }

    var mctx = maskCanvas.getContext('2d');
    mctx.clearRect(0, 0, bw, bh);
    mctx.strokeStyle = '#fff';
    mctx.fillStyle = '#fff';
    mctx.lineCap = 'round';
    mctx.lineJoin = 'round';
    mctx.lineWidth = layer.size;
    if (pts.length === 1) {
      mctx.beginPath();
      mctx.arc(pts[0].x - bx, pts[0].y - by, layer.size / 2, 0, Math.PI * 2);
      mctx.fill();
    } else {
      mctx.beginPath();
      mctx.moveTo(pts[0].x - bx, pts[0].y - by);
      for (var j = 1; j < pts.length; j++) {
        mctx.lineTo(pts[j].x - bx, pts[j].y - by);
      }
      mctx.stroke();
    }

    sctx.save();
    sctx.globalCompositeOperation = 'destination-in';
    sctx.drawImage(maskCanvas, 0, 0);
    sctx.restore();

    ctx.save();
    ctx.globalAlpha = clamp(layer.opacity, 0, 100) / 100;
    ctx.drawImage(scratchCanvas, bx, by);
    ctx.restore();
  }

  function measureTextLayer(ctx, layer) {
    ctx.save();
    ctx.font = (layer.bold ? '800 ' : '500 ') + layer.size + 'px "' + layer.font + '", system-ui, sans-serif';
    var lines = String(layer.text || 'Текст').split('\n');
    var maxW = 24;
    for (var i = 0; i < lines.length; i++) {
      var mw = ctx.measureText(lines[i]).width;
      if (mw > maxW) maxW = mw;
    }
    var lineH = Math.round(layer.size * 1.18);
    ctx.restore();
    return { w: Math.ceil(maxW + 16), h: Math.ceil(lines.length * lineH + 8), lineH: lineH, lines: lines };
  }

  function drawTextLayer(ctx, layer) {
    var m = measureTextLayer(ctx, layer);
    layer._w = m.w;
    layer._h = m.h;
    ctx.save();
    ctx.globalAlpha = clamp(layer.opacity, 0, 100) / 100;
    ctx.font = (layer.bold ? '800 ' : '500 ') + layer.size + 'px "' + layer.font + '", system-ui, sans-serif';
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    if (layer.shadow) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
      ctx.shadowBlur = Math.max(4, Math.round(layer.size * 0.16));
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = Math.max(2, Math.round(layer.size * 0.06));
    }
    for (var i = 0; i < m.lines.length; i++) {
      var ty = layer.y + i * m.lineH;
      if (layer.strokeW > 0) {
        ctx.lineWidth = layer.strokeW * 2;
        ctx.lineJoin = 'round';
        ctx.strokeStyle = layer.strokeColor;
        ctx.strokeText(m.lines[i], layer.x, ty);
      }
      ctx.fillStyle = layer.color;
      ctx.fillText(m.lines[i], layer.x, ty);
    }
    ctx.restore();
  }

  function drawShapeLayer(ctx, layer) {
    ctx.save();
    ctx.globalAlpha = clamp(layer.opacity, 0, 100) / 100;
    ctx.strokeStyle = layer.color;
    ctx.fillStyle = layer.color;
    ctx.lineWidth = layer.width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    var x1 = layer.x1;
    var y1 = layer.y1;
    var x2 = layer.x2;
    var y2 = layer.y2;

    if (layer.mode === 'rect') {
      var rx = Math.min(x1, x2);
      var ry = Math.min(y1, y2);
      var rw = Math.abs(x2 - x1);
      var rh = Math.abs(y2 - y1);
      if (layer.fill) {
        ctx.save();
        ctx.globalAlpha *= 0.25;
        ctx.fillRect(rx, ry, rw, rh);
        ctx.restore();
      }
      ctx.strokeRect(rx, ry, rw, rh);
    } else if (layer.mode === 'ellipse') {
      var cx = (x1 + x2) * 0.5;
      var cy = (y1 + y2) * 0.5;
      var radX = Math.max(2, Math.abs(x2 - x1) * 0.5);
      var radY = Math.max(2, Math.abs(y2 - y1) * 0.5);
      ctx.beginPath();
      ctx.ellipse(cx, cy, radX, radY, 0, 0, Math.PI * 2);
      if (layer.fill) {
        ctx.save();
        ctx.globalAlpha *= 0.25;
        ctx.fill();
        ctx.restore();
      }
      ctx.stroke();
    } else if (layer.mode === 'line') {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    } else {
      // Crisp Arrow
      var dx = x2 - x1;
      var dy = y2 - y1;
      var ang = Math.atan2(dy, dx);
      var head = Math.max(16, layer.width * 3.4);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2 - Math.cos(ang) * (head * 0.55), y2 - Math.sin(ang) * (head * 0.55));
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - head * Math.cos(ang - 0.48), y2 - head * Math.sin(ang - 0.48));
      ctx.lineTo(x2 - head * Math.cos(ang + 0.48), y2 - head * Math.sin(ang + 0.48));
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function renderCompositeTo(targetCtx, includeSplitView, useProxy) {
    var w = state.imgW;
    var h = state.imgH;
    targetCtx.clearRect(0, 0, w, h);

    if (state.baseVisible && state.baseCanvas) {
      var srcGraded = renderGradedBase(!!useProxy);
      targetCtx.save();
      targetCtx.globalAlpha = clamp(state.baseOpacity, 0, 100) / 100;
      targetCtx.imageSmoothingEnabled = true;
      targetCtx.drawImage(srcGraded, 0, 0, w, h);
      targetCtx.restore();
    }

    for (var i = 0; i < state.layers.length; i++) {
      var l = state.layers[i];
      if (!l.visible) continue;
      if (l.type === 'sticker' && l.canvas) {
        targetCtx.save();
        targetCtx.globalAlpha = clamp(l.opacity, 0, 100) / 100;
        targetCtx.drawImage(l.canvas, l.x, l.y, l.w, l.h);
        targetCtx.restore();
      } else if (l.type === 'brush') {
        drawBrushLayer(targetCtx, l);
      } else if (l.type === 'censor') {
        drawCensorLayer(targetCtx, l);
      } else if (l.type === 'shape') {
        drawShapeLayer(targetCtx, l);
      } else if (l.type === 'text') {
        drawTextLayer(targetCtx, l);
      }
    }

    if (includeSplitView && state.splitView && state.rawOriginalCanvas) {
      var splitX = clamp(Math.round(w * state.splitRatio), 0, w);
      if (splitX > 0) {
        targetCtx.clearRect(0, 0, splitX, h);
        targetCtx.drawImage(state.rawOriginalCanvas, 0, 0, splitX, h, 0, 0, splitX, h);
      }
    }
  }

  // ── Live RGB Histogram (256x64) ───────────────────────────────────────────────
  function renderHistogram() {
    if (!histCtx) return;
    var hw = histCanvas.width;
    var hh = histCanvas.height;
    histCtx.clearRect(0, 0, hw, hh);
    histCtx.fillStyle = '#060810';
    histCtx.fillRect(0, 0, hw, hh);

    // Subtle quarter gridlines
    histCtx.strokeStyle = 'rgba(148, 174, 214, 0.12)';
    histCtx.lineWidth = 1;
    for (var g = 1; g <= 3; g++) {
      var gx = Math.round((hw * g) / 4) + 0.5;
      histCtx.beginPath();
      histCtx.moveTo(gx, 0);
      histCtx.lineTo(gx, hh);
      histCtx.stroke();
    }

    if (!state.hasImage) return;

    var w = state.imgW;
    var h = state.imgH;
    var hs = Math.min(1, 256 / Math.max(w, h, 1));
    var sw = Math.max(1, Math.round(w * hs));
    var sh = Math.max(1, Math.round(h * hs));
    if (histSampleCanvas.width !== sw || histSampleCanvas.height !== sh) {
      histSampleCanvas.width = sw;
      histSampleCanvas.height = sh;
    }
    var hsCtx = histSampleCanvas.getContext('2d', { willReadFrequently: true });
    hsCtx.clearRect(0, 0, sw, sh);
    hsCtx.drawImage(mainCanvas, 0, 0, sw, sh);
    var data = hsCtx.getImageData(0, 0, sw, sh).data;
    var rBins = new Uint32Array(256);
    var gBins = new Uint32Array(256);
    var bBins = new Uint32Array(256);
    var lBins = new Uint32Array(256);

    var totalPx = sw * sh;
    var step = 1;
    var count = 0;
    var lumaSum = 0;

    for (var p = 0; p < totalPx; p += step) {
      var idx = p * 4;
      if (data[idx + 3] < 16) continue;
      var r = data[idx];
      var gr = data[idx + 1];
      var b = data[idx + 2];
      var l = (r * 77 + gr * 150 + b * 29) >> 8;
      rBins[r]++;
      gBins[gr]++;
      bBins[b]++;
      lBins[l]++;
      lumaSum += l;
      count++;
    }

    if (count === 0) return;

    var maxBin = 1;
    // Ignore extreme 0 and 255 spikes slightly so midtones stay readable
    for (var i = 2; i < 254; i++) {
      if (rBins[i] > maxBin) maxBin = rBins[i];
      if (gBins[i] > maxBin) maxBin = gBins[i];
      if (bBins[i] > maxBin) maxBin = bBins[i];
    }
    maxBin = Math.max(maxBin, Math.round(Math.max(rBins[0], rBins[255], gBins[0], gBins[255], bBins[0], bBins[255]) * 0.35), 1);

    function drawChannel(bins, fill, stroke) {
      histCtx.beginPath();
      histCtx.moveTo(0, hh);
      for (var x = 0; x < 256; x++) {
        var norm = Math.min(1, bins[x] / maxBin);
        var y = hh - Math.round(norm * (hh - 4));
        histCtx.lineTo(x, y);
      }
      histCtx.lineTo(255, hh);
      histCtx.closePath();
      histCtx.fillStyle = fill;
      histCtx.fill();
      histCtx.strokeStyle = stroke;
      histCtx.lineWidth = 1;
      histCtx.stroke();
    }

    histCtx.save();
    histCtx.globalCompositeOperation = 'screen';
    drawChannel(rBins, 'rgba(255, 77, 109, 0.42)', 'rgba(255, 77, 109, 0.85)');
    drawChannel(gBins, 'rgba(52, 211, 153, 0.42)', 'rgba(52, 211, 153, 0.85)');
    drawChannel(bBins, 'rgba(56, 189, 248, 0.42)', 'rgba(56, 189, 248, 0.85)');
    histCtx.restore();
    drawChannel(lBins, 'rgba(255, 255, 255, 0.14)', 'rgba(255, 255, 255, 0.4)');

    var statEl = $('phHistStat');
    if (statEl) {
      statEl.textContent = 'Luma ' + Math.round((lumaSum / count / 255) * 100) + '%';
    }
  }

  // ── Live Export Size Estimator ────────────────────────────────────────────────
  var exportEstTimer = null;
  function scheduleExportEstimate() {
    var sizeEl = $('phExportSize');
    if (!state.hasImage) {
      if (sizeEl) sizeEl.textContent = '—';
      return;
    }
    if (exportEstTimer) clearTimeout(exportEstTimer);
    exportEstTimer = setTimeout(function () {
      buildExportBlob(state.exportFmt, state.exportQuality, function (blob) {
        if (sizeEl && blob) {
          sizeEl.textContent = '~' + fmtBytes(blob.size);
        }
      });
    }, 240);
  }

  function buildExportBlob(mime, qualityPct, cb) {
    if (!state.hasImage) {
      cb(null);
      return;
    }
    var expCanvas = makeCanvas(state.imgW, state.imgH);
    var ectx = expCanvas.getContext('2d');
    if (mime === 'image/jpeg') {
      ectx.fillStyle = '#ffffff';
      ectx.fillRect(0, 0, state.imgW, state.imgH);
    }
    renderCompositeTo(ectx, false, false);
    var q = mime === 'image/png' ? undefined : clamp(qualityPct, 10, 100) / 100;
    expCanvas.toBlob(function (blob) {
      cb(blob);
    }, mime, q);
  }

  // ── 1-Click Telegram / Discord 512x512 WebP Sticker Export (< 512 KB) ────────
  var stickerExportBusy = false;
  function exportTelegramDiscordSticker512() {
    if (!state.hasImage) {
      showToast('Нет изображения для экспорта стикера');
      return;
    }
    if (stickerExportBusy) return;
    stickerExportBusy = true;
    var btn = $('phBtnSticker512');
    if (btn) btn.disabled = true;

    var finished = false;
    function finishSticker() {
      if (finished) return;
      finished = true;
      stickerExportBusy = false;
      if (btn) btn.disabled = false;
    }

    try {
      var comp = makeCanvas(state.imgW, state.imgH);
      var cctx = comp.getContext('2d', { willReadFrequently: true });
      renderCompositeTo(cctx, false, false);

      var cw = comp.width;
      var ch = comp.height;
      var pixels = cctx.getImageData(0, 0, cw, ch).data;
      var minX = cw;
      var minY = ch;
      var maxX = -1;
      var maxY = -1;
      var transparentPx = 0;
      var totalPx = cw * ch;

      for (var y = 0; y < ch; y++) {
        var rowOff = y * cw;
        for (var x = 0; x < cw; x++) {
          var a = pixels[(rowOff + x) * 4 + 3];
          if (a > 10) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          } else {
            transparentPx++;
          }
        }
      }

      if (maxX < minX || maxY < minY) {
        finishSticker();
        showToast('Холст полностью прозрачен — нечего экспортировать в стикер');
        return;
      }

      var cropX = minX;
      var cropY = minY;
      var cropW = maxX - minX + 1;
      var cropH = maxY - minY + 1;
      var hasAlphaSubject = transparentPx > totalPx * 0.015;

      var SIZE = 512;
      var MARGIN = 16;
      var avail = SIZE - MARGIN * 2;
      var scale = Math.min(avail / cropW, avail / cropH);
      var drawW = Math.max(1, Math.round(cropW * scale));
      var drawH = Math.max(1, Math.round(cropH * scale));
      var dx = Math.round((SIZE - drawW) / 2);
      var dy = Math.round((SIZE - drawH) / 2);

      var subjCanvas = makeCanvas(SIZE, SIZE);
      var subjCtx = subjCanvas.getContext('2d');
      subjCtx.imageSmoothingEnabled = true;
      subjCtx.imageSmoothingQuality = 'high';
      subjCtx.drawImage(comp, cropX, cropY, cropW, cropH, dx, dy, drawW, drawH);

      var outCanvas = makeCanvas(SIZE, SIZE);
      var octx = outCanvas.getContext('2d');
      octx.clearRect(0, 0, SIZE, SIZE);

      if (hasAlphaSubject) {
        var sil = makeCanvas(SIZE, SIZE);
        var sctx = sil.getContext('2d');
        sctx.drawImage(subjCanvas, 0, 0);
        sctx.globalCompositeOperation = 'source-in';
        sctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
        sctx.fillRect(0, 0, SIZE, SIZE);

        octx.save();
        octx.shadowColor = 'rgba(0, 0, 0, 0.34)';
        octx.shadowBlur = 5;
        octx.shadowOffsetY = 2;
        var edgeR = 4.5;
        var steps = 16;
        for (var s = 0; s < steps; s++) {
          var ang = (s / steps) * Math.PI * 2;
          octx.drawImage(sil, Math.cos(ang) * edgeR, Math.sin(ang) * edgeR);
        }
        octx.restore();
      }
      octx.drawImage(subjCanvas, 0, 0);

      var MAX_STICKER_BYTES = 512 * 1024;
      var qualities = [0.90, 0.86, 0.82, 0.78, 0.75, 0.72, 0.64, 0.56];

      function encodeAt(qIdx) {
        try {
          var q = qualities[qIdx];
          outCanvas.toBlob(function (blob) {
            try {
              if (!blob) {
                finishSticker();
                showToast('Не удалось закодировать стикер');
                return;
              }
              var isWebp = blob.type === 'image/webp';
              if (!isWebp || blob.size <= MAX_STICKER_BYTES || qIdx >= qualities.length - 1) {
                var fileName = isWebp ? 'sticker-512.webp' : 'sticker-512.png';
                finishSticker();
                triggerDownload(blob, fileName);
                var kb = Math.max(1, Math.round(blob.size / 1024));
                showToast('Стикер ' + fileName + ' скачан (' + kb + ' КБ, 512×512)');
                return;
              }
              encodeAt(qIdx + 1);
            } catch (cbErr) {
              finishSticker();
              showToast('Ошибка сохранения стикера: ' + (cbErr && cbErr.message ? cbErr.message : 'unknown'));
            }
          }, 'image/webp', q);
        } catch (encErr) {
          finishSticker();
          showToast('Ошибка кодирования стикера: ' + (encErr && encErr.message ? encErr.message : 'unknown'));
        }
      }

      encodeAt(0);
    } catch (err) {
      finishSticker();
      showToast('Ошибка экспорта стикера: ' + (err && err.message ? err.message : 'unknown'));
    }
  }

  // ── Coalesced Frame Render ────────────────────────────────────────────────────
  var rafRender = 0;
  var needEstimate = false;
  var pendingFastProxy = false;

  function scheduleRender(withEstimate, useProxy) {
    if (withEstimate) needEstimate = true;
    if (!useProxy) {
      pendingFastProxy = false;
    } else if (!rafRender) {
      pendingFastProxy = true;
    }
    if (rafRender) return;
    rafRender = requestAnimationFrame(function () {
      var runFast = pendingFastProxy;
      rafRender = 0;
      pendingFastProxy = false;
      if (state.hasImage) {
        renderCompositeTo(mainCtx, true, runFast);
        renderHistogram();
        if (needEstimate) {
          needEstimate = false;
          scheduleExportEstimate();
        }
      }
      renderOverlay();
    });
  }

  // ── Screen-Space Overlay (Crop / Selection Box / Split-View / Brush Cursor) ───
  function getLayerBounds(layer) {
    if (!layer) return null;
    if (layer.type === 'sticker') {
      return { x: layer.x, y: layer.y, w: layer.w, h: layer.h };
    }
    if (layer.type === 'text') {
      var m = measureTextLayer(mainCtx, layer);
      return { x: layer.x, y: layer.y, w: m.w, h: m.h };
    }
    if (layer.type === 'shape') {
      var sx = Math.min(layer.x1, layer.x2);
      var sy = Math.min(layer.y1, layer.y2);
      var sw = Math.max(12, Math.abs(layer.x2 - layer.x1));
      var sh = Math.max(12, Math.abs(layer.y2 - layer.y1));
      return { x: sx, y: sy, w: sw, h: sh };
    }
    if ((layer.type === 'brush' || layer.type === 'censor') && layer.points && layer.points.length) {
      var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (var i = 0; i < layer.points.length; i++) {
        if (layer.points[i].x < minX) minX = layer.points[i].x;
        if (layer.points[i].y < minY) minY = layer.points[i].y;
        if (layer.points[i].x > maxX) maxX = layer.points[i].x;
        if (layer.points[i].y > maxY) maxY = layer.points[i].y;
      }
      var r = (layer.size || 16) * 0.5;
      return { x: minX - r, y: minY - r, w: Math.max(10, maxX - minX + r * 2), h: Math.max(10, maxY - minY + r * 2) };
    }
    return null;
  }

  function findSelectedLayer() {
    if (!state.selectedLayerId || state.selectedLayerId === 'base') return null;
    for (var i = 0; i < state.layers.length; i++) {
      if (state.layers[i].id === state.selectedLayerId) return state.layers[i];
    }
    return null;
  }

  function getCropHandlePoints(r) {
    var tl = imageToScreen(r.x, r.y);
    var br = imageToScreen(r.x + r.w, r.y + r.h);
    var mx = (tl.x + br.x) * 0.5;
    var my = (tl.y + br.y) * 0.5;
    return [
      { id: 'nw', x: tl.x, y: tl.y },
      { id: 'n', x: mx, y: tl.y },
      { id: 'ne', x: br.x, y: tl.y },
      { id: 'e', x: br.x, y: my },
      { id: 'se', x: br.x, y: br.y },
      { id: 's', x: mx, y: br.y },
      { id: 'sw', x: tl.x, y: br.y },
      { id: 'w', x: tl.x, y: my }
    ];
  }

  function renderOverlay() {
    var rect = viewportEl.getBoundingClientRect();
    overlayCtx.clearRect(0, 0, rect.width, rect.height);
    if (!state.hasImage) return;

    var topL = imageToScreen(0, 0);
    var botR = imageToScreen(state.imgW, state.imgH);
    var artW = botR.x - topL.x;
    var artH = botR.y - topL.y;

    // 1. Before / After Split-View Divider
    if (state.splitView) {
      var spX = topL.x + artW * state.splitRatio;
      overlayCtx.save();
      overlayCtx.strokeStyle = '#ffffff';
      overlayCtx.lineWidth = 2;
      overlayCtx.shadowColor = 'rgba(0,0,0,0.85)';
      overlayCtx.shadowBlur = 8;
      overlayCtx.beginPath();
      overlayCtx.moveTo(spX, topL.y);
      overlayCtx.lineTo(spX, botR.y);
      overlayCtx.stroke();

      // Handle knob with crisp vector chevrons
      var midY = topL.y + artH * 0.5;
      overlayCtx.fillStyle = '#38bdf8';
      overlayCtx.beginPath();
      overlayCtx.arc(spX, midY, 13, 0, Math.PI * 2);
      overlayCtx.fill();
      overlayCtx.strokeStyle = '#ffffff';
      overlayCtx.lineWidth = 2;
      overlayCtx.stroke();
      overlayCtx.shadowBlur = 0;
      overlayCtx.strokeStyle = '#06131c';
      overlayCtx.lineWidth = 1.75;
      overlayCtx.lineCap = 'round';
      overlayCtx.lineJoin = 'round';
      overlayCtx.beginPath();
      overlayCtx.moveTo(spX - 3, midY - 3.5);
      overlayCtx.lineTo(spX - 6.5, midY);
      overlayCtx.lineTo(spX - 3, midY + 3.5);
      overlayCtx.moveTo(spX + 3, midY - 3.5);
      overlayCtx.lineTo(spX + 6.5, midY);
      overlayCtx.lineTo(spX + 3, midY + 3.5);
      overlayCtx.stroke();

      // DO / POSLE pills
      overlayCtx.shadowBlur = 0;
      overlayCtx.font = '700 11px ui-monospace, monospace';
      overlayCtx.fillStyle = 'rgba(11, 13, 18, 0.9)';
      overlayCtx.fillRect(spX - 54, topL.y + 12, 44, 22);
      overlayCtx.fillRect(spX + 10, topL.y + 12, 58, 22);
      overlayCtx.fillStyle = '#e2e8f0';
      overlayCtx.fillText('ДО', spX - 32, topL.y + 23);
      overlayCtx.fillStyle = '#38bdf8';
      overlayCtx.fillText('ПОСЛЕ', spX + 39, topL.y + 23);
      overlayCtx.restore();
    }

    // 2. Interactive Crop Overlay
    if (state.tool === 'crop' && state.cropRect) {
      var cr = state.cropRect;
      var c1 = imageToScreen(cr.x, cr.y);
      var c2 = imageToScreen(cr.x + cr.w, cr.y + cr.h);
      var cw = c2.x - c1.x;
      var ch = c2.y - c1.y;

      overlayCtx.save();
      // Dim exterior around crop box within artboard
      overlayCtx.fillStyle = 'rgba(4, 6, 12, 0.66)';
      overlayCtx.fillRect(topL.x, topL.y, artW, Math.max(0, c1.y - topL.y));
      overlayCtx.fillRect(topL.x, c2.y, artW, Math.max(0, botR.y - c2.y));
      overlayCtx.fillRect(topL.x, c1.y, Math.max(0, c1.x - topL.x), ch);
      overlayCtx.fillRect(c2.x, c1.y, Math.max(0, botR.x - c2.x), ch);

      // Rule-of-thirds grid
      overlayCtx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
      overlayCtx.lineWidth = 1;
      for (var t = 1; t <= 2; t++) {
        overlayCtx.beginPath();
        overlayCtx.moveTo(c1.x + (cw * t) / 3, c1.y);
        overlayCtx.lineTo(c1.x + (cw * t) / 3, c2.y);
        overlayCtx.moveTo(c1.x, c1.y + (ch * t) / 3);
        overlayCtx.lineTo(c2.x, c1.y + (ch * t) / 3);
        overlayCtx.stroke();
      }

      // Outer border
      overlayCtx.strokeStyle = '#38bdf8';
      overlayCtx.lineWidth = 2;
      overlayCtx.strokeRect(c1.x, c1.y, cw, ch);

      // 8 Handles
      var handles = getCropHandlePoints(cr);
      for (var h = 0; h < handles.length; h++) {
        overlayCtx.fillStyle = '#ffffff';
        overlayCtx.strokeStyle = '#0f172a';
        overlayCtx.lineWidth = 1.5;
        overlayCtx.fillRect(handles[h].x - 5, handles[h].y - 5, 10, 10);
        overlayCtx.strokeRect(handles[h].x - 5, handles[h].y - 5, 10, 10);
      }

      // Live crop dimension tag
      var dimText = Math.round(cr.w) + ' × ' + Math.round(cr.h) + ' px';
      var cropReadout = $('phCropDims');
      if (cropReadout) cropReadout.textContent = dimText;
      overlayCtx.fillStyle = 'rgba(9, 13, 24, 0.9)';
      overlayCtx.fillRect(c1.x + 6, Math.max(6, c1.y - 26), 108, 21);
      overlayCtx.fillStyle = '#38bdf8';
      overlayCtx.font = '700 11px ui-monospace, monospace';
      overlayCtx.textAlign = 'left';
      overlayCtx.textBaseline = 'middle';
      overlayCtx.fillText(dimText, c1.x + 12, Math.max(16, c1.y - 15));
      overlayCtx.restore();
    }

    // 3. Selected Layer Bounding Box (in Move or Text tool)
    if (state.tool === 'move' || state.tool === 'text') {
      var sel = findSelectedLayer();
      if (sel && sel.visible) {
        var b = getLayerBounds(sel);
        if (b) {
          var p1 = imageToScreen(b.x, b.y);
          var p2 = imageToScreen(b.x + b.w, b.y + b.h);
          overlayCtx.save();
          overlayCtx.strokeStyle = '#38bdf8';
          overlayCtx.lineWidth = 1.5;
          overlayCtx.setLineDash([5, 4]);
          overlayCtx.strokeRect(p1.x - 3, p1.y - 3, p2.x - p1.x + 6, p2.y - p1.y + 6);
          overlayCtx.setLineDash([]);
          if (sel.type === 'sticker' || sel.type === 'text') {
            overlayCtx.fillStyle = '#38bdf8';
            overlayCtx.strokeStyle = '#06131c';
            overlayCtx.lineWidth = 1.5;
            overlayCtx.fillRect(p2.x - 3, p2.y - 3, 10, 10);
            overlayCtx.strokeRect(p2.x - 3, p2.y - 3, 10, 10);
          }
          overlayCtx.restore();
        }
      }
    }

    // 4. Brush / Censor Ring Cursor
    if ((state.tool === 'brush' || state.tool === 'censor') && state.hoverScreenPt && !state.spaceDown) {
      var diam = (state.tool === 'brush' ? state.brushSize : state.censorSize) * state.zoom;
      overlayCtx.save();
      overlayCtx.beginPath();
      overlayCtx.arc(state.hoverScreenPt.x, state.hoverScreenPt.y, Math.max(3, diam * 0.5), 0, Math.PI * 2);
      overlayCtx.strokeStyle = state.tool === 'censor' ? '#f43f5e' : '#ffffff';
      overlayCtx.lineWidth = 1.5;
      overlayCtx.stroke();
      overlayCtx.beginPath();
      overlayCtx.arc(state.hoverScreenPt.x, state.hoverScreenPt.y, Math.max(3, diam * 0.5) + 1, 0, Math.PI * 2);
      overlayCtx.strokeStyle = 'rgba(0,0,0,0.65)';
      overlayCtx.lineWidth = 1;
      overlayCtx.stroke();
      overlayCtx.restore();
    }
  }

  // ── Smart Background Removal: Magic Wand (BFS + Edge Feather) & Auto-Cutout ──
  function boxBlurMask1D(src, dst, w, h, radius, horizontal) {
    if (radius <= 0) {
      dst.set(src);
      return;
    }
    var win = radius * 2 + 1;
    if (horizontal) {
      for (var y = 0; y < h; y++) {
        var row = y * w;
        var sum = 0;
        for (var k = -radius; k <= radius; k++) {
          sum += src[row + clamp(k, 0, w - 1)];
        }
        for (var x = 0; x < w; x++) {
          dst[row + x] = Math.round(sum / win);
          var addIdx = clamp(x + radius + 1, 0, w - 1);
          var subIdx = clamp(x - radius, 0, w - 1);
          sum += src[row + addIdx] - src[row + subIdx];
        }
      }
    } else {
      for (var cx = 0; cx < w; cx++) {
        var csum = 0;
        for (var ky = -radius; ky <= radius; ky++) {
          csum += src[clamp(ky, 0, h - 1) * w + cx];
        }
        for (var cy = 0; cy < h; cy++) {
          dst[cy * w + cx] = Math.round(csum / win);
          var aY = clamp(cy + radius + 1, 0, h - 1);
          var sY = clamp(cy - radius, 0, h - 1);
          csum += src[aY * w + cx] - src[sY * w + cx];
        }
      }
    }
  }

  function applyMaskCutout(selMask, featherRadius, toastMsg) {
    var w = state.imgW;
    var h = state.imgH;
    var finalMask = selMask;
    if (featherRadius > 0) {
      var tmp = new Uint8Array(w * h);
      var blurred = new Uint8Array(w * h);
      boxBlurMask1D(selMask, tmp, w, h, featherRadius, true);
      boxBlurMask1D(tmp, blurred, w, h, featherRadius, false);
      finalMask = blurred;
    }

    var nextBase = cloneCanvas(state.baseCanvas);
    var nctx = nextBase.getContext('2d', { willReadFrequently: true });
    var imgData = nctx.getImageData(0, 0, w, h);
    var d = imgData.data;
    var removed = 0;

    for (var i = 0; i < w * h; i++) {
      var m = finalMask[i];
      if (m > 0) {
        var ai = i * 4 + 3;
        var prevA = d[ai];
        var nextA = Math.round((prevA * (255 - m)) / 255);
        d[ai] = nextA;
        if (prevA > 20 && nextA < 20) removed++;
      }
    }

    nctx.putImageData(imgData, 0, 0);
    state.baseCanvas = nextBase;
    invalidateBaseCache();
    pushHistory();
    scheduleRender(true, false);
    var pct = Math.round((removed / Math.max(1, w * h)) * 100);
    showToast(toastMsg + ' (' + pct + '% площади)');
  }

  function runMagicWand(ix, iy) {
    if (!state.hasImage) return;
    var w = state.imgW;
    var h = state.imgH;
    var sx = clamp(Math.floor(ix), 0, w - 1);
    var sy = clamp(Math.floor(iy), 0, h - 1);

    var bctx = state.baseCanvas.getContext('2d', { willReadFrequently: true });
    var d = bctx.getImageData(0, 0, w, h).data;
    var startIdx = (sy * w + sx) * 4;
    if (d[startIdx + 3] < 8) {
      showToast('Область уже прозрачна');
      return;
    }

    var tr = d[startIdx];
    var tg = d[startIdx + 1];
    var tb = d[startIdx + 2];
    var thresh = state.wandTol * 3.5;
    var softStart = thresh * 0.74;
    var threshSq = thresh * thresh;

    var selMask = new Uint8Array(w * h);

    if (!state.wandContig) {
      for (var p = 0; p < w * h; p++) {
        var pi = p * 4;
        if (d[pi + 3] < 8) continue;
        var dr = d[pi] - tr;
        var dg = d[pi + 1] - tg;
        var db = d[pi + 2] - tb;
        var distSq = dr * dr + dg * dg + db * db;
        if (distSq <= threshSq) {
          var dist = Math.sqrt(distSq);
          selMask[p] = dist <= softStart ? 255 : Math.round(((thresh - dist) / Math.max(1, thresh - softStart)) * 255);
        }
      }
    } else {
      var visited = new Uint8Array(w * h);
      var queue = new Int32Array(w * h);
      var qHead = 0;
      var qTail = 0;
      var seed = sy * w + sx;
      visited[seed] = 1;
      queue[qTail++] = seed;

      while (qHead < qTail) {
        var cur = queue[qHead++];
        var ci = cur * 4;
        var cdr = d[ci] - tr;
        var cdg = d[ci + 1] - tg;
        var cdb = d[ci + 2] - tb;
        var cDist = Math.sqrt(cdr * cdr + cdg * cdg + cdb * cdb);
        if (cDist > thresh) continue;

        selMask[cur] = cDist <= softStart ? 255 : Math.round(((thresh - cDist) / Math.max(1, thresh - softStart)) * 255);

        var cx = cur % w;
        var cy = (cur - cx) / w;
        if (cx > 0 && !visited[cur - 1]) { visited[cur - 1] = 1; queue[qTail++] = cur - 1; }
        if (cx + 1 < w && !visited[cur + 1]) { visited[cur + 1] = 1; queue[qTail++] = cur + 1; }
        if (cy > 0 && !visited[cur - w]) { visited[cur - w] = 1; queue[qTail++] = cur - w; }
        if (cy + 1 < h && !visited[cur + w]) { visited[cur + w] = 1; queue[qTail++] = cur + w; }
      }
    }

    applyMaskCutout(selMask, state.wandFeather, 'Волшебная палочка: фон удалён');
  }

  function runAutoBackgroundCutout(customToastMsg, emptyEdgeMsg) {
    if (!state.hasImage) {
      showToast('Сначала откройте фото или нажмите «Тестовое фото»');
      return;
    }
    var w = state.imgW;
    var h = state.imgH;
    var bctx = state.baseCanvas.getContext('2d', { willReadFrequently: true });
    var d = bctx.getImageData(0, 0, w, h).data;

    // 1. Sample 2px rim along all 4 image edges into 4-bit RGB histogram clusters
    var bucketCount = new Uint32Array(4096);
    var bucketR = new Uint32Array(4096);
    var bucketG = new Uint32Array(4096);
    var bucketB = new Uint32Array(4096);

    function addBorderSample(x, y) {
      var idx = (y * w + x) * 4;
      if (d[idx + 3] < 24) return;
      var r = d[idx], g = d[idx + 1], b = d[idx + 2];
      var key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
      bucketCount[key]++;
      bucketR[key] += r;
      bucketG[key] += g;
      bucketB[key] += b;
    }

    for (var x = 0; x < w; x++) {
      addBorderSample(x, 0);
      if (h > 1) addBorderSample(x, 1);
      addBorderSample(x, h - 1);
      if (h > 2) addBorderSample(x, h - 2);
    }
    for (var y = 0; y < h; y++) {
      addBorderSample(0, y);
      if (w > 1) addBorderSample(1, y);
      addBorderSample(w - 1, y);
      if (w > 2) addBorderSample(w - 2, y);
    }

    // Extract top 4 dominant border color clusters
    var clusters = [];
    for (var c = 0; c < 4; c++) {
      var bestK = -1;
      var bestCnt = 0;
      for (var k = 0; k < 4096; k++) {
        if (bucketCount[k] > bestCnt) {
          bestCnt = bucketCount[k];
          bestK = k;
        }
      }
      if (bestK < 0 || bestCnt < 4) break;
      clusters.push({
        r: bucketR[bestK] / bestCnt,
        g: bucketG[bestK] / bestCnt,
        b: bucketB[bestK] / bestCnt
      });
      bucketCount[bestK] = 0;
    }

    if (clusters.length === 0) {
      showToast(typeof emptyEdgeMsg === 'string' && emptyEdgeMsg ? emptyEdgeMsg : 'Края уже прозрачны');
      return;
    }

    // 2. Fast Sobel edge gradient map on luma so flood-fill respects sharp subject contours
    var luma = new Uint8Array(w * h);
    for (var p = 0; p < w * h; p++) {
      var pi = p * 4;
      luma[p] = (d[pi] * 77 + d[pi + 1] * 150 + d[pi + 2] * 29) >> 8;
    }
    var edgeMag = new Uint8Array(w * h);
    for (var ey = 1; ey < h - 1; ey++) {
      var rOff = ey * w;
      for (var ex = 1; ex < w - 1; ex++) {
        var pos = rOff + ex;
        var gx =
          -luma[pos - w - 1] + luma[pos - w + 1] -
          2 * luma[pos - 1] + 2 * luma[pos + 1] -
          luma[pos + w - 1] + luma[pos + w + 1];
        var gy =
          -luma[pos - w - 1] - 2 * luma[pos - w] - luma[pos - w + 1] +
          luma[pos + w - 1] + 2 * luma[pos + w] + luma[pos + w + 1];
        var mag = (Math.abs(gx) + Math.abs(gy)) >> 2;
        edgeMag[pos] = mag > 255 ? 255 : mag;
      }
    }

    function distToClusters(r, g, b) {
      var best = 9999;
      for (var i = 0; i < clusters.length; i++) {
        var dr = r - clusters[i].r;
        var dg = g - clusters[i].g;
        var db = b - clusters[i].b;
        var dist = Math.sqrt(dr * dr + dg * dg + db * db);
        if (dist < best) best = dist;
      }
      return best;
    }

    // 3. Border-seeded edge-aware BFS silhouette flood fill
    var visited = new Uint8Array(w * h);
    var selMask = new Uint8Array(w * h);
    var queue = new Int32Array(w * h);
    var qHead = 0;
    var qTail = 0;

    function seedBorder(bx, by) {
      var idx = by * w + bx;
      if (visited[idx]) return;
      var di = idx * 4;
      if (d[di + 3] < 12) return;
      if (distToClusters(d[di], d[di + 1], d[di + 2]) <= 82) {
        visited[idx] = 1;
        selMask[idx] = 255;
        queue[qTail++] = idx;
      }
    }

    for (var sx = 0; sx < w; sx++) {
      seedBorder(sx, 0);
      seedBorder(sx, h - 1);
    }
    for (var sy = 0; sy < h; sy++) {
      seedBorder(0, sy);
      seedBorder(w - 1, sy);
    }

    var nOffsets = [-1, 1, -w, w];
    while (qHead < qTail) {
      var cur = queue[qHead++];
      var cx = cur % w;
      var cy = (cur - cx) / w;
      var cdi = cur * 4;
      var cr = d[cdi], cg = d[cdi + 1], cb = d[cdi + 2];

      for (var n = 0; n < 4; n++) {
        if (n === 0 && cx === 0) continue;
        if (n === 1 && cx === w - 1) continue;
        if (n === 2 && cy === 0) continue;
        if (n === 3 && cy === h - 1) continue;
        var nxt = cur + nOffsets[n];
        if (visited[nxt]) continue;
        visited[nxt] = 1;

        var ndi = nxt * 4;
        if (d[ndi + 3] < 12) continue;

        var nr = d[ndi], ng = d[ndi + 1], nb = d[ndi + 2];
        var eStrength = edgeMag[nxt];
        var dCluster = distToClusters(nr, ng, nb);
        var dLocal = Math.sqrt((nr - cr) * (nr - cr) + (ng - cg) * (ng - cg) + (nb - cb) * (nb - cb));

        if (eStrength < 44 && (dCluster < 68 || (dLocal < 18 && dCluster < 118))) {
          selMask[nxt] = dCluster < 52 ? 255 : Math.round(((118 - dCluster) / 66) * 255);
          queue[qTail++] = nxt;
        }
      }
    }

    var msg = typeof customToastMsg === 'string' && customToastMsg
      ? customToastMsg
      : 'Авто-вырезка фона (умный контур) выполнена';
    applyMaskCutout(selMask, 2, msg);
  }

  function parseAiRmbgProgress(info) {
    var pct = null;
    var sub = null;
    if (typeof info === 'number' && isFinite(info)) {
      pct = info > 0 && info <= 1 ? info * 100 : info;
    } else if (info && typeof info === 'object') {
      if (typeof info.pct === 'number' && isFinite(info.pct)) pct = info.pct;
      else if (typeof info.percent === 'number' && isFinite(info.percent)) pct = info.percent;
      else if (typeof info.progress === 'number' && isFinite(info.progress)) {
        pct = info.progress > 0 && info.progress <= 1 ? info.progress * 100 : info.progress;
      }
      if (typeof info.message === 'string' && info.message) {
        sub = info.message;
      } else if (typeof info.label === 'string' && info.label) {
        sub = info.label;
      } else if (typeof info.stage === 'string' && info.stage) {
        var st = info.stage.toLowerCase();
        if (st.indexOf('load') !== -1 || st.indexOf('download') !== -1 || st.indexOf('model') !== -1) {
          sub = 'Загрузка модели RMBG / MODNet (кэшируется в браузере)...';
        } else if (st.indexOf('infer') !== -1 || st.indexOf('run') !== -1 || st.indexOf('segment') !== -1 || st.indexOf('process') !== -1) {
          sub = 'Нейросеть выделяет объект и альфа-маску...';
        } else if (st.indexOf('matte') !== -1 || st.indexOf('alpha') !== -1 || st.indexOf('compose') !== -1) {
          sub = 'Сборка прозрачного слоя...';
        } else if (st.indexOf('done') !== -1) {
          sub = 'Готово';
        } else {
          sub = info.stage;
        }
      }
    }
    return { pct: pct, sub: sub };
  }

  function resolveAiRmbgCanvas(res, targetW, targetH) {
    return new Promise(function (resolve, reject) {
      if (res && res.canvas && res.canvas.width > 0 && res.canvas.height > 0) {
        if (res.canvas.width === targetW && res.canvas.height === targetH) {
          resolve(res.canvas);
          return;
        }
        var out = makeCanvas(targetW, targetH);
        var octx = out.getContext('2d');
        octx.imageSmoothingEnabled = true;
        octx.imageSmoothingQuality = 'high';
        octx.clearRect(0, 0, targetW, targetH);
        octx.drawImage(res.canvas, 0, 0, targetW, targetH);
        resolve(out);
        return;
      }
      if (res && res.blob) {
        var objUrl = URL.createObjectURL(res.blob);
        var img = new Image();
        img.onload = function () {
          URL.revokeObjectURL(objUrl);
          var out2 = makeCanvas(targetW, targetH);
          var octx2 = out2.getContext('2d');
          octx2.imageSmoothingEnabled = true;
          octx2.imageSmoothingQuality = 'high';
          octx2.clearRect(0, 0, targetW, targetH);
          octx2.drawImage(img, 0, 0, targetW, targetH);
          resolve(out2);
        };
        img.onerror = function () {
          URL.revokeObjectURL(objUrl);
          reject(new Error('Не удалось декодировать альфа-маску нейросети'));
        };
        img.src = objUrl;
        return;
      }
      reject(new Error('Нейросеть вернула пустой результат'));
    });
  }

  var neuralBgBusy = false;
  function setNeuralBgButtonsDisabled(disabled) {
    var b1 = $('phBtnNeuralBg');
    var b2 = $('phBtnWandNeural');
    if (b1) b1.disabled = disabled;
    if (b2) b2.disabled = disabled;
  }

  function runNeuralBackgroundCutout() {
    if (!state.hasImage || !state.baseCanvas) {
      showToast('Сначала откройте фото или нажмите «Тестовое фото»');
      return;
    }
    if (neuralBgBusy) return;

    if (!window.STUDIO_AI || typeof window.STUDIO_AI.removeBackground !== 'function') {
      runAutoBackgroundCutout(
        'Нейромодуль AI недоступен — применена быстрая вырезка по контуру',
        'Нейромодуль AI недоступен; края уже прозрачны'
      );
      return;
    }

    neuralBgBusy = true;
    setNeuralBgButtonsDisabled(true);

    var targetW = state.imgW;
    var targetH = state.imgH;
    var startBaseRef = state.baseCanvas;
    var sourceCanvas = cloneCanvas(state.baseCanvas);
    var prog = window.STUDIO_API && window.STUDIO_API.progress;
    if (prog && typeof prog.show === 'function') {
      prog.show('Нейро-вырезка фона (AI)', 'Инициализация модели RMBG / MODNet в браузере...', 4);
    }

    Promise.resolve()
      .then(function () {
        return window.STUDIO_AI.removeBackground(sourceCanvas, {
          skipBlob: true,
          onProgress: function (info) {
            var parsed = parseAiRmbgProgress(info);
            if (prog && typeof prog.update === 'function') {
              prog.update(parsed.pct, parsed.sub);
            }
          }
        });
      })
      .then(function (res) {
        return resolveAiRmbgCanvas(res, targetW, targetH);
      })
      .then(function (nextBase) {
        if (prog && typeof prog.hide === 'function') prog.hide();
        neuralBgBusy = false;
        setNeuralBgButtonsDisabled(false);

        if (!state.hasImage || state.baseCanvas !== startBaseRef) {
          return;
        }
        state.baseCanvas = nextBase;
        invalidateBaseCache();
        pushHistory();
        scheduleRender(true, false);
        showToast('Фон удалён нейросетью (AI)');
      })
      .catch(function () {
        if (prog && typeof prog.hide === 'function') prog.hide();
        neuralBgBusy = false;
        setNeuralBgButtonsDisabled(false);

        if (!state.hasImage || state.baseCanvas !== startBaseRef) {
          return;
        }
        runAutoBackgroundCutout(
          'Нейросеть недоступна — применена быстрая вырезка по контуру',
          'Нейросеть не смогла обработать фото; края уже прозрачны'
        );
      });
  }

  function restoreOriginalBackground() {
    if (!state.hasImage || !state.rawOriginalCanvas) return;
    state.baseCanvas = cloneCanvas(state.rawOriginalCanvas);
    invalidateBaseCache();
    pushHistory();
    scheduleRender(true, false);
    showToast('Исходный фон восстановлен');
  }

  // ── Geometry: Crop, Rotate 90° L/R, Flip H/V, Exact W×H Resize ───────────────
  function initCropRect(aspectKey) {
    if (!state.hasImage) return;
    state.cropAspectKey = aspectKey || 'free';
    var ratio = CROP_ASPECTS[state.cropAspectKey];
    if (!ratio) {
      state.cropRect = { x: 0, y: 0, w: state.imgW, h: state.imgH };
    } else {
      var cw = state.imgW;
      var ch = Math.round(cw / ratio);
      if (ch > state.imgH) {
        ch = state.imgH;
        cw = Math.round(ch * ratio);
      }
      state.cropRect = {
        x: Math.round((state.imgW - cw) / 2),
        y: Math.round((state.imgH - ch) / 2),
        w: Math.max(16, cw),
        h: Math.max(16, ch)
      };
    }
    var btns = document.querySelectorAll('[data-crop-aspect]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle('ph-btn-active', btns[i].getAttribute('data-crop-aspect') === state.cropAspectKey);
    }
    renderOverlay();
  }

  function applyCrop() {
    if (!state.hasImage || !state.cropRect) return;
    var cr = state.cropRect;
    var x = clamp(Math.round(cr.x), 0, state.imgW - 1);
    var y = clamp(Math.round(cr.y), 0, state.imgH - 1);
    var w = clamp(Math.round(cr.w), 8, state.imgW - x);
    var h = clamp(Math.round(cr.h), 8, state.imgH - y);

    var nextBase = makeCanvas(w, h);
    nextBase.getContext('2d').drawImage(state.baseCanvas, x, y, w, h, 0, 0, w, h);
    var nextRaw = makeCanvas(w, h);
    nextRaw.getContext('2d').drawImage(state.rawOriginalCanvas, x, y, w, h, 0, 0, w, h);

    // Shift all layers into cropped coordinate space
    for (var i = 0; i < state.layers.length; i++) {
      var l = state.layers[i];
      if (l.type === 'text' || l.type === 'sticker') {
        l.x -= x;
        l.y -= y;
      } else if (l.type === 'shape') {
        l.x1 -= x; l.y1 -= y;
        l.x2 -= x; l.y2 -= y;
      } else if ((l.type === 'brush' || l.type === 'censor') && l.points) {
        for (var p = 0; p < l.points.length; p++) {
          l.points[p].x -= x;
          l.points[p].y -= y;
        }
      }
    }

    state.baseCanvas = nextBase;
    state.rawOriginalCanvas = nextRaw;
    state.imgW = w;
    state.imgH = h;
    invalidateBaseCache();
    mainCanvas.width = w;
    mainCanvas.height = h;
    artboardEl.style.width = w + 'px';
    artboardEl.style.height = h + 'px';
    state.cropRect = null;

    setTool('move');
    pushHistory();
    updateDimsBadge();
    fitToViewport();
    scheduleRender(true, false);
    showToast('Кадрировано: ' + w + ' × ' + h + ' px');
  }

  function rotStickerCanvas(src, dir) {
    var sw = src.width;
    var sh = src.height;
    var c = makeCanvas(sh, sw);
    var ctx = c.getContext('2d');
    ctx.translate(sh / 2, sw / 2);
    ctx.rotate(dir > 0 ? Math.PI / 2 : -Math.PI / 2);
    ctx.drawImage(src, -sw / 2, -sh / 2);
    return c;
  }

  function flipStickerCanvas(src, axis) {
    var sw = src.width;
    var sh = src.height;
    var c = makeCanvas(sw, sh);
    var ctx = c.getContext('2d');
    ctx.translate(axis === 'h' ? sw : 0, axis === 'v' ? sh : 0);
    ctx.scale(axis === 'h' ? -1 : 1, axis === 'v' ? -1 : 1);
    ctx.drawImage(src, 0, 0);
    return c;
  }

  function rotateBase(dir) {
    if (!state.hasImage) return;
    var oldW = state.imgW;
    var oldH = state.imgH;
    var newW = oldH;
    var newH = oldW;

    function rotCanvas(src) {
      var c = makeCanvas(newW, newH);
      var ctx = c.getContext('2d');
      ctx.translate(newW / 2, newH / 2);
      ctx.rotate(dir > 0 ? Math.PI / 2 : -Math.PI / 2);
      ctx.drawImage(src, -oldW / 2, -oldH / 2);
      return c;
    }

    function rotPt(px, py) {
      return dir > 0 ? { x: oldH - py, y: px } : { x: py, y: oldW - px };
    }

    for (var i = 0; i < state.layers.length; i++) {
      var l = state.layers[i];
      if (l.type === 'sticker') {
        var nextX = dir > 0 ? (oldH - (l.y + l.h)) : l.y;
        var nextY = dir > 0 ? l.x : (oldW - (l.x + l.w));
        var prevW = l.w;
        l.w = l.h;
        l.h = prevW;
        l.x = Math.round(nextX);
        l.y = Math.round(nextY);
        if (l.canvas) {
          l.canvas = rotStickerCanvas(l.canvas, dir);
        }
      } else if (l.type === 'text') {
        var tm = measureTextLayer(mainCtx, l);
        var rc = rotPt(l.x + tm.w * 0.5, l.y + tm.h * 0.5);
        l.x = clamp(Math.round(rc.x - tm.w * 0.5), 0, Math.max(0, newW - tm.w));
        l.y = clamp(Math.round(rc.y - tm.h * 0.5), 0, Math.max(0, newH - tm.h));
      } else if (l.type === 'shape') {
        var p1 = rotPt(l.x1, l.y1);
        var p2 = rotPt(l.x2, l.y2);
        l.x1 = p1.x; l.y1 = p1.y;
        l.x2 = p2.x; l.y2 = p2.y;
      } else if ((l.type === 'brush' || l.type === 'censor') && l.points) {
        for (var p = 0; p < l.points.length; p++) {
          var np = rotPt(l.points[p].x, l.points[p].y);
          l.points[p].x = np.x;
          l.points[p].y = np.y;
        }
      }
    }

    state.baseCanvas = rotCanvas(state.baseCanvas);
    state.rawOriginalCanvas = rotCanvas(state.rawOriginalCanvas);
    state.imgW = newW;
    state.imgH = newH;
    invalidateBaseCache();
    mainCanvas.width = newW;
    mainCanvas.height = newH;
    artboardEl.style.width = newW + 'px';
    artboardEl.style.height = newH + 'px';
    if (state.tool === 'crop') initCropRect(state.cropAspectKey);
    pushHistory();
    updateDimsBadge();
    fitToViewport();
    scheduleRender(true, false);
    showToast(dir > 0 ? 'Повёрнуто на 90° вправо' : 'Повёрнуто на 90° влево');
  }

  function flipBase(axis) {
    if (!state.hasImage) return;
    var w = state.imgW;
    var h = state.imgH;

    function flipC(src) {
      var c = makeCanvas(w, h);
      var ctx = c.getContext('2d');
      ctx.translate(axis === 'h' ? w : 0, axis === 'v' ? h : 0);
      ctx.scale(axis === 'h' ? -1 : 1, axis === 'v' ? -1 : 1);
      ctx.drawImage(src, 0, 0);
      return c;
    }

    for (var i = 0; i < state.layers.length; i++) {
      var l = state.layers[i];
      if (l.type === 'sticker') {
        if (axis === 'h') l.x = Math.round(w - (l.x + l.w));
        else l.y = Math.round(h - (l.y + l.h));
        if (l.canvas) {
          l.canvas = flipStickerCanvas(l.canvas, axis);
        }
      } else if (l.type === 'text') {
        var tm = measureTextLayer(mainCtx, l);
        if (axis === 'h') l.x = Math.round(w - (l.x + tm.w));
        else l.y = Math.round(h - (l.y + tm.h));
      } else if (l.type === 'shape') {
        if (axis === 'h') { l.x1 = w - l.x1; l.x2 = w - l.x2; }
        else { l.y1 = h - l.y1; l.y2 = h - l.y2; }
      } else if ((l.type === 'brush' || l.type === 'censor') && l.points) {
        for (var p = 0; p < l.points.length; p++) {
          if (axis === 'h') l.points[p].x = w - l.points[p].x;
          else l.points[p].y = h - l.points[p].y;
        }
      }
    }

    state.baseCanvas = flipC(state.baseCanvas);
    state.rawOriginalCanvas = flipC(state.rawOriginalCanvas);
    invalidateBaseCache();
    pushHistory();
    scheduleRender(true, false);
    showToast(axis === 'h' ? 'Отражено по горизонтали' : 'Отражено по вертикали');
  }

  function resizeBaseExact(newW, newH) {
    if (!state.hasImage) return;
    var w = clamp(Math.round(newW), 8, 4096);
    var h = clamp(Math.round(newH), 8, 4096);
    var sx = w / state.imgW;
    var sy = h / state.imgH;

    function scaleC(src) {
      var c = makeCanvas(w, h);
      var ctx = c.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(src, 0, 0, w, h);
      return c;
    }

    for (var i = 0; i < state.layers.length; i++) {
      var l = state.layers[i];
      if (l.type === 'text') {
        l.x = Math.round(l.x * sx);
        l.y = Math.round(l.y * sy);
        l.size = Math.max(10, Math.round(l.size * ((sx + sy) * 0.5)));
      } else if (l.type === 'sticker') {
        l.x = Math.round(l.x * sx);
        l.y = Math.round(l.y * sy);
        l.w = Math.max(8, Math.round(l.w * sx));
        l.h = Math.max(8, Math.round(l.h * sy));
      } else if (l.type === 'shape') {
        l.x1 *= sx; l.y1 *= sy; l.x2 *= sx; l.y2 *= sy;
      } else if ((l.type === 'brush' || l.type === 'censor') && l.points) {
        l.size = Math.max(2, Math.round(l.size * ((sx + sy) * 0.5)));
        for (var p = 0; p < l.points.length; p++) {
          l.points[p].x *= sx;
          l.points[p].y *= sy;
        }
      }
    }

    state.baseCanvas = scaleC(state.baseCanvas);
    state.rawOriginalCanvas = scaleC(state.rawOriginalCanvas);
    state.imgW = w;
    state.imgH = h;
    invalidateBaseCache();
    mainCanvas.width = w;
    mainCanvas.height = h;
    artboardEl.style.width = w + 'px';
    artboardEl.style.height = h + 'px';
    pushHistory();
    updateDimsBadge();
    fitToViewport();
    scheduleRender(true, false);
    showToast('Новый размер: ' + w + ' × ' + h + ' px');
  }

  // ── Tool Switching & Context Bar Sync ─────────────────────────────────────────
  function setTool(tool) {
    state.tool = tool;
    var btns = document.querySelectorAll('[data-ph-tool]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle('is-active', btns[i].getAttribute('data-ph-tool') === tool);
    }
    var ctxBar = $('phCtxBar');
    var showCtx = tool !== 'move';
    if (ctxBar) {
      ctxBar.classList.toggle('is-visible', showCtx);
    }
    var ctxGroups = document.querySelectorAll('[data-ph-ctx]');
    for (var j = 0; j < ctxGroups.length; j++) {
      ctxGroups[j].classList.toggle('is-active', ctxGroups[j].getAttribute('data-ph-ctx') === tool);
    }

    if (tool === 'crop' && state.hasImage) {
      if (!state.cropRect) initCropRect(state.cropAspectKey);
    } else {
      state.cropRect = null;
    }

    var loupe = $('phLoupe');
    if (loupe && tool !== 'eyedropper') {
      loupe.classList.remove('is-visible');
    }

    updateStageCursor();
    requestAnimationFrame(function () {
      resizeOverlay();
      renderOverlay();
    });
  }

  function updateStageCursor() {
    if (state.spaceDown) {
      viewportEl.style.cursor = state.pointerMode === 'pan' ? 'grabbing' : 'grab';
      return;
    }
    var map = {
      move: 'default',
      crop: 'crosshair',
      brush: 'none',
      censor: 'none',
      wand: 'crosshair',
      text: 'text',
      shape: 'crosshair',
      eyedropper: 'crosshair'
    };
    viewportEl.style.cursor = map[state.tool] || 'default';
  }

  // ── Eyedropper Loupe & Color Sampling ─────────────────────────────────────────
  function samplePixelAt(ix, iy) {
    var x = clamp(Math.floor(ix), 0, state.imgW - 1);
    var y = clamp(Math.floor(iy), 0, state.imgH - 1);
    var px = mainCtx.getImageData(x, y, 1, 1).data;
    return { r: px[0], g: px[1], b: px[2], a: px[3], hex: rgbToHex(px[0], px[1], px[2]) };
  }

  function updateLoupe(sx, sy, ix, iy) {
    var loupe = $('phLoupe');
    if (!loupe || !loupeCtx || !state.hasImage) return;
    if (ix < 0 || iy < 0 || ix >= state.imgW || iy >= state.imgH) {
      loupe.classList.remove('is-visible');
      return;
    }
    loupe.classList.add('is-visible');
    loupe.style.left = sx + 'px';
    loupe.style.top = sy + 'px';

    var half = 4; // 9x9 grid
    var gx = Math.floor(ix) - half;
    var gy = Math.floor(iy) - half;
    loupeCtx.imageSmoothingEnabled = false;
    loupeCtx.clearRect(0, 0, 90, 90);
    loupeCtx.fillStyle = '#111827';
    loupeCtx.fillRect(0, 0, 90, 90);
    loupeCtx.drawImage(mainCanvas, gx, gy, 9, 9, 0, 0, 90, 90);

    // Center pixel reticle
    loupeCtx.strokeStyle = '#ffffff';
    loupeCtx.lineWidth = 2;
    loupeCtx.strokeRect(40, 40, 10, 10);
    loupeCtx.strokeStyle = '#000000';
    loupeCtx.lineWidth = 1;
    loupeCtx.strokeRect(39, 39, 12, 12);

    var col = samplePixelAt(ix, iy);
    $('phLoupeHex').textContent = col.hex.toUpperCase();
  }

  function pickColorAt(ix, iy) {
    if (ix < 0 || iy < 0 || ix >= state.imgW || iy >= state.imgH) return;
    var col = samplePixelAt(ix, iy);
    var hexUp = col.hex.toUpperCase();
    state.pickedHex = hexUp;
    state.brushColor = col.hex;
    state.textColor = col.hex;
    state.shapeColor = col.hex;
    $('phBrushColor').value = col.hex;
    $('phTextColor').value = col.hex;
    $('phShapeColor').value = col.hex;

    var pill = $('phPickedSwatch');
    if (pill) {
      pill.classList.add('is-visible');
      $('phPickedDot').style.background = col.hex;
      $('phPickedText').textContent = hexUp;
    }
    var ctxDot = $('phEyeDot');
    var ctxVal = $('phEyeVal');
    if (ctxDot) ctxDot.style.background = col.hex;
    if (ctxVal) ctxVal.textContent = hexUp + ' · rgb(' + col.r + ', ' + col.g + ', ' + col.b + ')';

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(hexUp).catch(function () {});
    }
    showToast('Цвет ' + hexUp + ' скопирован и выбран для кисти и текста');
  }

  // ── Hit-Testing Layers & Crop Handles ─────────────────────────────────────────
  function hitTestLayer(ix, iy) {
    for (var i = state.layers.length - 1; i >= 0; i--) {
      var l = state.layers[i];
      if (!l.visible) continue;
      var b = getLayerBounds(l);
      if (b && ix >= b.x - 8 && ix <= b.x + b.w + 8 && iy >= b.y - 8 && iy <= b.y + b.h + 8) {
        return l;
      }
    }
    return null;
  }

  function hitTestScaleHandle(sx, sy) {
    var sel = findSelectedLayer();
    if (!sel || !sel.visible || (sel.type !== 'sticker' && sel.type !== 'text')) return false;
    var b = getLayerBounds(sel);
    if (!b) return false;
    var p2 = imageToScreen(b.x + b.w, b.y + b.h);
    return Math.abs(sx - (p2.x + 2)) <= 12 && Math.abs(sy - (p2.y + 2)) <= 12;
  }

  function hitTestCropHandle(sx, sy) {
    if (!state.cropRect) return null;
    var pts = getCropHandlePoints(state.cropRect);
    for (var i = 0; i < pts.length; i++) {
      if (Math.abs(sx - pts[i].x) <= 11 && Math.abs(sy - pts[i].y) <= 11) {
        return pts[i].id;
      }
    }
    return null;
  }

  // ── Pointer Interactions on Darkroom Stage ────────────────────────────────────
  function getPointerLocal(e) {
    var rect = viewportEl.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  viewportEl.addEventListener('pointerdown', function (e) {
    if (!state.hasImage) return;
    viewportEl.setPointerCapture(e.pointerId);
    var sp = getPointerLocal(e);
    var ip = screenToImage(sp.x, sp.y);
    state.hoverScreenPt = sp;
    state.hoverImgPt = ip;

    // Split-view divider drag has top priority when close to vertical divider
    if (state.splitView) {
      var topL = imageToScreen(0, 0);
      var botR = imageToScreen(state.imgW, state.imgH);
      var spX = topL.x + (botR.x - topL.x) * state.splitRatio;
      if (Math.abs(sp.x - spX) <= 18 && sp.y >= topL.y - 12 && sp.y <= botR.y + 12) {
        state.pointerMode = 'split';
        return;
      }
    }

    // Pan via Space or middle mouse button
    if (state.spaceDown || e.button === 1) {
      state.pointerMode = 'pan';
      state.dragStart = { sx: sp.x, sy: sp.y, panX: state.panX, panY: state.panY };
      updateStageCursor();
      return;
    }

    if (e.button !== 0) return;

    if (state.tool === 'eyedropper') {
      pickColorAt(ip.x, ip.y);
      return;
    }

    if (state.tool === 'wand') {
      if (ip.x >= 0 && ip.y >= 0 && ip.x < state.imgW && ip.y < state.imgH) {
        runMagicWand(ip.x, ip.y);
      }
      return;
    }

    if (state.tool === 'crop' && state.cropRect) {
      var hId = hitTestCropHandle(sp.x, sp.y);
      if (hId) {
        state.pointerMode = 'crop-handle';
        state.cropHandle = hId;
        state.dragStart = { ix: ip.x, iy: ip.y, rect: { x: state.cropRect.x, y: state.cropRect.y, w: state.cropRect.w, h: state.cropRect.h } };
        return;
      }
      var cr = state.cropRect;
      if (ip.x >= cr.x && ip.x <= cr.x + cr.w && ip.y >= cr.y && ip.y <= cr.y + cr.h) {
        state.pointerMode = 'crop-move';
        state.dragStart = { ix: ip.x, iy: ip.y, rect: { x: cr.x, y: cr.y, w: cr.w, h: cr.h } };
        return;
      }
      return;
    }

    if (state.tool === 'text') {
      // If clicking existing text layer, select & drag it; otherwise create new text layer
      var hitT = hitTestLayer(ip.x, ip.y);
      if (hitT && hitT.type === 'text') {
        state.selectedLayerId = hitT.id;
        syncTextControlsFromLayer(hitT);
        renderLayerList();
        state.pointerMode = 'layer-drag';
        state.dragStart = { ix: ip.x, iy: ip.y, ox: hitT.x, oy: hitT.y };
        renderOverlay();
        return;
      }
      if (ip.x >= -40 && ip.y >= -40 && ip.x <= state.imgW + 40 && ip.y <= state.imgH + 40) {
        addTextLayerAt(clamp(Math.round(ip.x), 8, state.imgW - 40), clamp(Math.round(ip.y - state.textSize * 0.5), 8, state.imgH - 24));
      }
      return;
    }

    if (state.tool === 'brush') {
      var bId = 'layer_' + (state.nextLayerId++);
      var brushLayer = {
        id: bId,
        type: 'brush',
        name: 'Кисть #' + state.nextLayerId,
        visible: true,
        opacity: state.brushAlpha,
        color: state.brushColor,
        size: state.brushSize,
        soft: state.brushSoft,
        points: [{ x: ip.x, y: ip.y }]
      };
      state.layers.push(brushLayer);
      state.selectedLayerId = bId;
      state.activeStrokeLayer = brushLayer;
      state.pointerMode = 'brush';
      renderLayerList();
      scheduleRender(false);
      return;
    }

    if (state.tool === 'censor') {
      var cId = 'layer_' + (state.nextLayerId++);
      var cLayer = {
        id: cId,
        type: 'censor',
        name: (state.censorMode === 'mosaic' ? 'Пикселизация #' : 'Размытие #') + state.nextLayerId,
        visible: true,
        opacity: 100,
        mode: state.censorMode,
        size: state.censorSize,
        strength: state.censorStrength,
        points: [{ x: ip.x, y: ip.y }]
      };
      state.layers.push(cLayer);
      state.selectedLayerId = cId;
      state.activeStrokeLayer = cLayer;
      state.pointerMode = 'censor';
      renderLayerList();
      scheduleRender(false);
      return;
    }

    if (state.tool === 'shape') {
      var sId = 'layer_' + (state.nextLayerId++);
      var names = { arrow: 'Стрелка', rect: 'Рамка', ellipse: 'Круг', line: 'Линия' };
      var shapeLayer = {
        id: sId,
        type: 'shape',
        name: (names[state.shapeMode] || 'Фигура') + ' #' + state.nextLayerId,
        visible: true,
        opacity: 100,
        mode: state.shapeMode,
        color: state.shapeColor,
        width: state.shapeWidth,
        fill: state.shapeFill,
        x1: ip.x,
        y1: ip.y,
        x2: ip.x + 2,
        y2: ip.y + 2
      };
      state.layers.push(shapeLayer);
      state.selectedLayerId = sId;
      state.activeStrokeLayer = shapeLayer;
      state.pointerMode = 'shape';
      renderLayerList();
      scheduleRender(false);
      return;
    }

    // Move tool: scale handle -> drag layer -> pan canvas
    if (state.tool === 'move') {
      if (hitTestScaleHandle(sp.x, sp.y)) {
        var sl = findSelectedLayer();
        state.pointerMode = 'layer-scale';
        state.dragStart = {
          ix: ip.x,
          iy: ip.y,
          w: sl.w || 100,
          h: sl.h || 100,
          size: sl.size || 48
        };
        return;
      }
      var hit = hitTestLayer(ip.x, ip.y);
      if (hit) {
        state.selectedLayerId = hit.id;
        if (hit.type === 'text') syncTextControlsFromLayer(hit);
        renderLayerList();
        state.pointerMode = 'layer-drag';
        state.dragStart = {
          ix: ip.x,
          iy: ip.y,
          ox: hit.x || 0,
          oy: hit.y || 0,
          x1: hit.x1 || 0,
          y1: hit.y1 || 0,
          x2: hit.x2 || 0,
          y2: hit.y2 || 0,
          points: hit.points ? hit.points.map(function (pt) { return { x: pt.x, y: pt.y }; }) : null
        };
        renderOverlay();
        return;
      }
      // Clicked empty/base -> pan canvas smoothly
      state.selectedLayerId = 'base';
      renderLayerList();
      state.pointerMode = 'pan';
      state.dragStart = { sx: sp.x, sy: sp.y, panX: state.panX, panY: state.panY };
      viewportEl.style.cursor = 'grabbing';
      renderOverlay();
    }
  });

  viewportEl.addEventListener('pointermove', function (e) {
    if (!state.hasImage) return;
    var sp = getPointerLocal(e);
    var ip = screenToImage(sp.x, sp.y);
    state.hoverScreenPt = sp;
    state.hoverImgPt = ip;

    if (state.tool === 'eyedropper' && !state.pointerMode) {
      updateLoupe(sp.x, sp.y, ip.x, ip.y);
      return;
    }

    if (!state.pointerMode) {
      if (state.tool === 'brush' || state.tool === 'censor') {
        renderOverlay();
      }
      return;
    }

    if (state.pointerMode === 'pan' && state.dragStart) {
      state.panX = state.dragStart.panX + (sp.x - state.dragStart.sx);
      state.panY = state.dragStart.panY + (sp.y - state.dragStart.sy);
      applyArtboardTransform();
      return;
    }

    if (state.pointerMode === 'split') {
      var topL = imageToScreen(0, 0);
      var botR = imageToScreen(state.imgW, state.imgH);
      state.splitRatio = clamp((sp.x - topL.x) / Math.max(1, botR.x - topL.x), 0.02, 0.98);
      scheduleRender(false);
      return;
    }

    if (state.pointerMode === 'brush' || state.pointerMode === 'censor') {
      var stL = state.activeStrokeLayer;
      if (stL) {
        var pts = stL.points;
        var prev = pts[pts.length - 1];
        if (!prev || Math.hypot(ip.x - prev.x, ip.y - prev.y) >= 2.5) {
          pts.push({ x: ip.x, y: ip.y });
          scheduleRender(false);
        }
      }
      return;
    }

    if (state.pointerMode === 'shape' && state.activeStrokeLayer) {
      state.activeStrokeLayer.x2 = ip.x;
      state.activeStrokeLayer.y2 = ip.y;
      scheduleRender(false);
      return;
    }

    if (state.pointerMode === 'layer-drag' && state.dragStart) {
      var selL = findSelectedLayer();
      if (!selL) return;
      var dx = ip.x - state.dragStart.ix;
      var dy = ip.y - state.dragStart.iy;
      if (selL.type === 'text' || selL.type === 'sticker') {
        selL.x = Math.round(state.dragStart.ox + dx);
        selL.y = Math.round(state.dragStart.oy + dy);
      } else if (selL.type === 'shape') {
        selL.x1 = state.dragStart.x1 + dx;
        selL.y1 = state.dragStart.y1 + dy;
        selL.x2 = state.dragStart.x2 + dx;
        selL.y2 = state.dragStart.y2 + dy;
      } else if (state.dragStart.points && selL.points) {
        for (var i = 0; i < selL.points.length; i++) {
          selL.points[i].x = state.dragStart.points[i].x + dx;
          selL.points[i].y = state.dragStart.points[i].y + dy;
        }
      }
      scheduleRender(false);
      return;
    }

    if (state.pointerMode === 'layer-scale' && state.dragStart) {
      var scL = findSelectedLayer();
      if (!scL) return;
      var sdx = ip.x - state.dragStart.ix;
      var sdy = ip.y - state.dragStart.iy;
      if (scL.type === 'sticker') {
        var aspect = state.dragStart.w / Math.max(1, state.dragStart.h);
        var nw = Math.max(24, Math.round(state.dragStart.w + sdx));
        scL.w = nw;
        scL.h = Math.max(24, Math.round(nw / aspect));
      } else if (scL.type === 'text') {
        scL.size = clamp(Math.round(state.dragStart.size + (sdx + sdy) * 0.35), 14, 240);
        $('phTextSize').value = String(scL.size);
        $('phTextSizeVal').textContent = scL.size + 'px';
      }
      scheduleRender(false);
      return;
    }

    if (state.pointerMode === 'crop-move' && state.dragStart && state.cropRect) {
      var cr = state.dragStart.rect;
      var nx = clamp(cr.x + (ip.x - state.dragStart.ix), 0, state.imgW - cr.w);
      var ny = clamp(cr.y + (ip.y - state.dragStart.iy), 0, state.imgH - cr.h);
      state.cropRect.x = nx;
      state.cropRect.y = ny;
      renderOverlay();
      return;
    }

    if (state.pointerMode === 'crop-handle' && state.dragStart && state.cropRect) {
      var orig = state.dragStart.rect;
      var handle = state.cropHandle;
      var left = orig.x;
      var top = orig.y;
      var right = orig.x + orig.w;
      var bottom = orig.y + orig.h;
      var ddx = ip.x - state.dragStart.ix;
      var ddy = ip.y - state.dragStart.iy;
      var minSz = 24;

      if (handle.indexOf('w') >= 0) left = clamp(orig.x + ddx, 0, right - minSz);
      if (handle.indexOf('e') >= 0) right = clamp(orig.x + orig.w + ddx, left + minSz, state.imgW);
      if (handle.indexOf('n') >= 0) top = clamp(orig.y + ddy, 0, bottom - minSz);
      if (handle.indexOf('s') >= 0) bottom = clamp(orig.y + orig.h + ddy, top + minSz, state.imgH);

      var w2 = right - left;
      var h2 = bottom - top;
      var lockedRatio = CROP_ASPECTS[state.cropAspectKey];
      if (lockedRatio) {
        if (handle === 'n' || handle === 's') {
          w2 = h2 * lockedRatio;
          if (left + w2 > state.imgW) { w2 = state.imgW - left; h2 = w2 / lockedRatio; }
        } else {
          h2 = w2 / lockedRatio;
          if (top + h2 > state.imgH) { h2 = state.imgH - top; w2 = h2 * lockedRatio; }
        }
        if (handle.indexOf('w') >= 0) left = right - w2;
        if (handle.indexOf('n') >= 0) top = bottom - h2;
      }

      state.cropRect = {
        x: clamp(left, 0, state.imgW - minSz),
        y: clamp(top, 0, state.imgH - minSz),
        w: clamp(w2, minSz, state.imgW),
        h: clamp(h2, minSz, state.imgH)
      };
      renderOverlay();
    }
  });

  function finishPointer() {
    if (!state.pointerMode) return;
    var mode = state.pointerMode;
    state.pointerMode = null;
    state.activeStrokeLayer = null;
    state.dragStart = null;
    state.cropHandle = null;
    updateStageCursor();

    if (mode === 'brush' || mode === 'censor' || mode === 'shape' || mode === 'layer-drag' || mode === 'layer-scale') {
      pushHistory();
      scheduleRender(true);
    }
  }

  viewportEl.addEventListener('pointerup', finishPointer);
  viewportEl.addEventListener('pointercancel', finishPointer);
  viewportEl.addEventListener('pointerleave', function () {
    var loupe = $('phLoupe');
    if (loupe) loupe.classList.remove('is-visible');
    state.hoverScreenPt = null;
    renderOverlay();
  });

  viewportEl.addEventListener('wheel', function (e) {
    if (!state.hasImage) return;
    e.preventDefault();
    var sp = getPointerLocal(e);
    var factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
    setZoomAt(state.zoom * factor, sp.x, sp.y);
  }, { passive: false });

  // ── Text Layer Helpers ────────────────────────────────────────────────────────
  function addTextLayerAt(x, y) {
    var txt = ($('phTextVal').value || 'GigaStudio').trim() || 'GigaStudio';
    var id = 'layer_' + (state.nextLayerId++);
    var l = {
      id: id,
      type: 'text',
      name: 'Текст: ' + txt.slice(0, 16),
      visible: true,
      opacity: 100,
      text: txt,
      font: state.textFont,
      size: state.textSize,
      color: state.textColor,
      strokeColor: state.textStroke,
      strokeW: state.textStrokeW,
      bold: state.textBold,
      shadow: state.textShadow,
      x: x,
      y: y
    };
    state.layers.push(l);
    state.selectedLayerId = id;
    pushHistory();
    renderLayerList();
    scheduleRender(true);
  }

  function syncTextControlsFromLayer(l) {
    if (!l || l.type !== 'text') return;
    $('phTextVal').value = l.text;
    $('phTextFont').value = l.font;
    $('phTextSize').value = String(l.size);
    $('phTextSizeVal').textContent = l.size + 'px';
    $('phTextColor').value = l.color;
    $('phTextStroke').value = l.strokeColor;
    $('phTextStrokeW').value = String(l.strokeW);
    $('phTextBold').classList.toggle('ph-btn-active', !!l.bold);
    $('phTextShadow').classList.toggle('ph-btn-active', !!l.shadow);
  }

  function updateSelectedTextLayer(commitHistory) {
    var l = findSelectedLayer();
    if (!l || l.type !== 'text') return;
    l.text = $('phTextVal').value || 'Текст';
    l.name = 'Текст: ' + l.text.slice(0, 16);
    l.font = state.textFont;
    l.size = state.textSize;
    l.color = state.textColor;
    l.strokeColor = state.textStroke;
    l.strokeW = state.textStrokeW;
    l.bold = state.textBold;
    l.shadow = state.textShadow;
    renderLayerList();
    scheduleRender(!!commitHistory);
    if (commitHistory) pushHistory();
  }

  // ── Right Inspector: Presets, Sliders, Layers Panel ───────────────────────────
  function buildPresetChips() {
    var grid = $('phPresetGrid');
    if (!grid) return;
    grid.innerHTML = '';
    for (var i = 0; i < PRESETS.length; i++) {
      (function (p) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ph-preset-chip' + (p.id === state.adj.preset ? ' is-active' : '');
        btn.setAttribute('data-preset-id', p.id);
        btn.innerHTML = '<span class="ph-preset-dot" style="background:' + p.dot + '"></span><span>' + p.name + '</span>';
        btn.addEventListener('click', function () {
          if (!state.hasImage) {
            showToast('Откройте фото или нажмите «Тестовое фото»');
            return;
          }
          state.adj = {
            exposure: p.v.exposure,
            contrast: p.v.contrast,
            saturation: p.v.saturation,
            warmth: p.v.warmth,
            hue: p.v.hue,
            vignette: p.v.vignette,
            grain: p.v.grain,
            blur: p.v.blur,
            preset: p.id
          };
          syncGradingUI();
          pushHistory();
          scheduleRender(true);
        });
        grid.appendChild(btn);
      })(PRESETS[i]);
    }
  }

  var SLIDER_DEFS = [
    { key: 'exposure', id: 'phSlExposure', valId: 'phValExposure', unit: '' },
    { key: 'contrast', id: 'phSlContrast', valId: 'phValContrast', unit: '' },
    { key: 'saturation', id: 'phSlSaturation', valId: 'phValSaturation', unit: '' },
    { key: 'warmth', id: 'phSlWarmth', valId: 'phValWarmth', unit: '' },
    { key: 'hue', id: 'phSlHue', valId: 'phValHue', unit: '°' },
    { key: 'vignette', id: 'phSlVignette', valId: 'phValVignette', unit: '%' },
    { key: 'grain', id: 'phSlGrain', valId: 'phValGrain', unit: '%' },
    { key: 'blur', id: 'phSlBlur', valId: 'phValBlur', unit: 'px' }
  ];

  function syncGradingUI() {
    for (var i = 0; i < SLIDER_DEFS.length; i++) {
      var def = SLIDER_DEFS[i];
      var sl = $(def.id);
      var vl = $(def.valId);
      var num = state.adj[def.key];
      if (sl) sl.value = String(num);
      if (vl) vl.textContent = (num > 0 && def.key !== 'vignette' && def.key !== 'grain' && def.key !== 'blur' ? '+' : '') + num + def.unit;
    }
    var chips = document.querySelectorAll('[data-preset-id]');
    for (var j = 0; j < chips.length; j++) {
      chips[j].classList.toggle('is-active', chips[j].getAttribute('data-preset-id') === state.adj.preset);
    }
  }

  function wireSliders() {
    for (var i = 0; i < SLIDER_DEFS.length; i++) {
      (function (def) {
        var sl = $(def.id);
        if (!sl) return;
        sl.addEventListener('input', function () {
          state.adj[def.key] = Number(sl.value);
          state.adj.preset = 'custom';
          syncGradingUI();
          scheduleRender(false, true);
        });
        sl.addEventListener('change', function () {
          if (!state.hasImage) return;
          pushHistory();
          scheduleRender(true, false);
        });
        sl.addEventListener('dblclick', function () {
          state.adj[def.key] = 0;
          state.adj.preset = 'custom';
          syncGradingUI();
          pushHistory();
          scheduleRender(true, false);
        });
      })(SLIDER_DEFS[i]);
    }
  }

  function layerIconHtml(type) {
    if (type === 'text') return iconSvg('text', 13);
    if (type === 'brush') return iconSvg('brush', 13);
    if (type === 'censor') return iconSvg('censor', 13);
    if (type === 'shape') return iconSvg('shape', 13);
    if (type === 'sticker') return iconSvg('sticker', 13);
    return iconSvg('image', 13);
  }

  function renderLayerList() {
    var list = $('phLayerList');
    if (!list) return;
    list.innerHTML = '';

    var countBadge = $('phLayerCount');
    if (countBadge) countBadge.textContent = String(state.layers.length + (state.hasImage ? 1 : 0));

    // Top-to-bottom overlay layers
    for (var i = state.layers.length - 1; i >= 0; i--) {
      (function (idx, layer) {
        var row = document.createElement('div');
        row.className = 'ph-layer-row' +
          (state.selectedLayerId === layer.id ? ' is-selected' : '') +
          (!layer.visible ? ' is-hidden-layer' : '');

        var ico = document.createElement('span');
        ico.className = 'ph-layer-ico';
        ico.innerHTML = layerIconHtml(layer.type);
        row.appendChild(ico);

        var nameSpan = document.createElement('span');
        nameSpan.className = 'ph-layer-name';
        nameSpan.textContent = layer.name;
        row.appendChild(nameSpan);

        var btnUp = document.createElement('button');
        btnUp.type = 'button';
        btnUp.className = 'ph-layer-mini';
        btnUp.title = 'Выше';
        btnUp.setAttribute('aria-label', 'Выше');
        btnUp.innerHTML = iconSvg('arrowUp', 12);
        btnUp.addEventListener('click', function (ev) {
          ev.stopPropagation();
          if (idx < state.layers.length - 1) {
            var tmp = state.layers[idx + 1];
            state.layers[idx + 1] = layer;
            state.layers[idx] = tmp;
            pushHistory();
            renderLayerList();
            scheduleRender(true, false);
          }
        });
        row.appendChild(btnUp);

        var btnVis = document.createElement('button');
        btnVis.type = 'button';
        btnVis.className = 'ph-layer-mini';
        btnVis.title = layer.visible ? 'Скрыть слой' : 'Показать слой';
        btnVis.setAttribute('aria-label', 'Видимость');
        btnVis.innerHTML = iconSvg(layer.visible ? 'eye' : 'eyeOff', 12);
        btnVis.addEventListener('click', function (ev) {
          ev.stopPropagation();
          layer.visible = !layer.visible;
          pushHistory();
          renderLayerList();
          scheduleRender(true, false);
        });
        row.appendChild(btnVis);

        var btnDel = document.createElement('button');
        btnDel.type = 'button';
        btnDel.className = 'ph-layer-mini';
        btnDel.title = 'Удалить слой';
        btnDel.setAttribute('aria-label', 'Удалить слой');
        btnDel.innerHTML = iconSvg('trash', 12);
        btnDel.addEventListener('click', function (ev) {
          ev.stopPropagation();
          state.layers.splice(idx, 1);
          if (state.selectedLayerId === layer.id) state.selectedLayerId = 'base';
          pushHistory();
          renderLayerList();
          scheduleRender(true, false);
        });
        row.appendChild(btnDel);

        row.addEventListener('click', function () {
          state.selectedLayerId = layer.id;
          if (layer.type === 'text') syncTextControlsFromLayer(layer);
          renderLayerList();
          renderOverlay();
        });

        list.appendChild(row);
      })(i, state.layers[i]);
    }

    // Base Photo Layer at bottom
    if (state.hasImage) {
      var baseRow = document.createElement('div');
      baseRow.className = 'ph-layer-row' +
        (state.selectedLayerId === 'base' ? ' is-selected' : '') +
        (!state.baseVisible ? ' is-hidden-layer' : '');
      baseRow.innerHTML = '<span class="ph-layer-ico">' + iconSvg('image', 13) + '</span><span class="ph-layer-name">Основа (' + state.imgW + '×' + state.imgH + ')</span>';
      var bVis = document.createElement('button');
      bVis.type = 'button';
      bVis.className = 'ph-layer-mini';
      bVis.title = state.baseVisible ? 'Скрыть основу' : 'Показать основу';
      bVis.setAttribute('aria-label', 'Видимость основы');
      bVis.innerHTML = iconSvg(state.baseVisible ? 'eye' : 'eyeOff', 12);
      bVis.addEventListener('click', function (ev) {
        ev.stopPropagation();
        state.baseVisible = !state.baseVisible;
        pushHistory();
        renderLayerList();
        scheduleRender(true, false);
      });
      baseRow.appendChild(bVis);
      baseRow.addEventListener('click', function () {
        state.selectedLayerId = 'base';
        renderLayerList();
        renderOverlay();
      });
      list.appendChild(baseRow);
    }

    // Sync selected layer opacity slider
    var opSl = $('phLayerOpacity');
    var opVal = $('phLayerOpacityVal');
    var sel = findSelectedLayer();
    var op = sel ? sel.opacity : state.baseOpacity;
    if (opSl) opSl.value = String(op);
    if (opVal) opVal.textContent = op + '%';
  }

  // ── Tab 2: Batch Converter & Compression (WebP / JPEG / PNG / ICO 64/128/256) ─
  var batchItems = [];
  var batchNextId = 1;

  function pngBytesToIcoBlob(pngBuf, size) {
    var pngBytes = new Uint8Array(pngBuf);
    var totalLen = 22 + pngBytes.length;
    var out = new ArrayBuffer(totalLen);
    var view = new DataView(out);
    // ICONDIR (6 bytes)
    view.setUint16(0, 0, true);
    view.setUint16(2, 1, true); // type 1 = ICO
    view.setUint16(4, 1, true); // 1 image
    // ICONDIRENTRY (16 bytes)
    var dimByte = size >= 256 ? 0 : size;
    view.setUint8(6, dimByte);
    view.setUint8(7, dimByte);
    view.setUint8(8, 0);
    view.setUint8(9, 0);
    view.setUint16(10, 1, true);
    view.setUint16(12, 32, true);
    view.setUint32(14, pngBytes.length, true);
    view.setUint32(18, 22, true);
    new Uint8Array(out, 22).set(pngBytes);
    return new Blob([out], { type: 'image/x-icon' });
  }

  function convertSingleBatchItem(item, formatKey, qualityPct, maxWidth) {
    return new Promise(function (resolve) {
      var img = item.img;
      var ow = img.naturalWidth || img.width;
      var oh = img.naturalHeight || img.height;
      var nw = ow;
      var nh = oh;
      var isIco = formatKey.indexOf('ico-') === 0;
      var icoSize = isIco ? parseInt(formatKey.split('-')[1], 10) : 0;

      var c;
      var ctx;
      if (isIco) {
        nw = icoSize;
        nh = icoSize;
        c = makeCanvas(icoSize, icoSize);
        ctx = c.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        var scale = Math.min(icoSize / ow, icoSize / oh);
        var dw = Math.round(ow * scale);
        var dh = Math.round(oh * scale);
        ctx.drawImage(img, Math.round((icoSize - dw) / 2), Math.round((icoSize - dh) / 2), dw, dh);
      } else {
        if (maxWidth > 0 && ow > maxWidth) {
          nw = maxWidth;
          nh = Math.max(1, Math.round((oh * maxWidth) / ow));
        }
        c = makeCanvas(nw, nh);
        ctx = c.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        if (formatKey === 'image/jpeg') {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, nw, nh);
        }
        ctx.drawImage(img, 0, 0, nw, nh);
      }

      var mime = isIco ? 'image/png' : formatKey;
      var ext = isIco ? 'ico' : formatKey === 'image/jpeg' ? 'jpg' : formatKey === 'image/png' ? 'png' : 'webp';
      var q = mime === 'image/png' ? undefined : clamp(qualityPct, 10, 100) / 100;

      c.toBlob(function (blob) {
        if (!blob) {
          item.status = 'Ошибка';
          resolve();
          return;
        }
        if (isIco) {
          blob.arrayBuffer().then(function (buf) {
            item.outBlob = pngBytesToIcoBlob(buf, icoSize);
            item.outW = nw;
            item.outH = nh;
            item.outName = item.baseName + '-' + icoSize + '.ico';
            item.status = 'Готово';
            resolve();
          });
        } else {
          item.outBlob = blob;
          item.outW = nw;
          item.outH = nh;
          item.outName = item.baseName + '.' + ext;
          item.status = 'Готово';
          resolve();
        }
      }, mime, q);
    });
  }

  function renderBatchTable() {
    var tbody = $('phBatchBody');
    var sumEl = $('phBatchSummary');
    if (!tbody || !sumEl) return;
    tbody.innerHTML = '';

    if (batchItems.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#94a3b8;padding:24px;">Перетащите от 1 до 30 изображений выше для пакетного сжатия и конвертации</td></tr>';
      sumEl.textContent = 'Файлов: 0';
      return;
    }

    var totalOrig = 0;
    var totalOut = 0;
    var doneCount = 0;

    for (var i = 0; i < batchItems.length; i++) {
      (function (item) {
        totalOrig += item.origSize;
        var outSz = item.outBlob ? item.outBlob.size : 0;
        if (outSz > 0) {
          totalOut += outSz;
          doneCount++;
        }

        var tr = document.createElement('tr');
        var tdThumb = document.createElement('td');
        var im = document.createElement('img');
        im.className = 'ph-batch-thumb';
        im.src = item.thumbUrl;
        im.alt = '';
        tdThumb.appendChild(im);
        tr.appendChild(tdThumb);

        var tdName = document.createElement('td');
        tdName.innerHTML = '<div style="font-weight:600;color:#f1f5f9;">' + escapeHtml(item.outName || item.file.name) + '</div>' +
          '<div style="font-size:11px;color:#94a3b8;">' + item.origW + '×' + item.origH + (item.outW ? ' → ' + item.outW + '×' + item.outH : '') + '</div>';
        tr.appendChild(tdName);

        var tdOrig = document.createElement('td');
        tdOrig.textContent = fmtBytes(item.origSize);
        tr.appendChild(tdOrig);

        var tdOut = document.createElement('td');
        tdOut.textContent = item.outBlob ? fmtBytes(item.outBlob.size) : '...';
        tr.appendChild(tdOut);

        var tdDiff = document.createElement('td');
        if (item.outBlob) {
          var pct = Math.round((1 - item.outBlob.size / Math.max(1, item.origSize)) * 100);
          var span = document.createElement('span');
          span.className = 'ph-save-badge ' + (pct >= 0 ? 'ph-save-good' : 'ph-save-warn');
          span.textContent = pct >= 0 ? ('-' + pct + '%') : ('+' + Math.abs(pct) + '%');
          tdDiff.appendChild(span);
        } else {
          tdDiff.textContent = item.status || 'В очереди';
        }
        tr.appendChild(tdDiff);

        var tdAct = document.createElement('td');
        tdAct.style.whiteSpace = 'nowrap';
        var btnDl = document.createElement('button');
        btnDl.type = 'button';
        btnDl.className = 'st-btn st-btn-sm st-btn-accent';
        btnDl.innerHTML = iconSvg('download', 13);
        btnDl.title = 'Скачать файл';
        btnDl.setAttribute('aria-label', 'Скачать файл');
        btnDl.disabled = !item.outBlob;
        btnDl.addEventListener('click', function () {
          if (item.outBlob) triggerDownload(item.outBlob, item.outName);
        });
        tdAct.appendChild(btnDl);

        var btnRm = document.createElement('button');
        btnRm.type = 'button';
        btnRm.className = 'st-btn st-btn-sm st-btn-ghost';
        btnRm.style.marginLeft = '5px';
        btnRm.innerHTML = iconSvg('close', 13);
        btnRm.title = 'Удалить из очереди';
        btnRm.setAttribute('aria-label', 'Удалить из очереди');
        btnRm.addEventListener('click', function () {
          if (item.thumbUrl) URL.revokeObjectURL(item.thumbUrl);
          batchItems = batchItems.filter(function (x) { return x.id !== item.id; });
          renderBatchTable();
        });
        tdAct.appendChild(btnRm);
        tr.appendChild(tdAct);

        tbody.appendChild(tr);
      })(batchItems[i]);
    }

    var totalPct = totalOrig > 0 && doneCount > 0 ? Math.round((1 - totalOut / totalOrig) * 100) : 0;
    sumEl.innerHTML =
      '<span>Файлов: <b>' + batchItems.length + '</b> / ' + MAX_BATCH_FILES + ' · EXIF метаданные очищены</span>' +
      '<span>Итого: <b>' + fmtBytes(totalOrig) + '</b> → <b>' + fmtBytes(totalOut) + '</b> ' +
      (doneCount > 0 ? '<span class="ph-save-badge ' + (totalPct >= 0 ? 'ph-save-good' : 'ph-save-warn') + '">' + (totalPct >= 0 ? '-' + totalPct + '%' : '+' + Math.abs(totalPct) + '%') + '</span>' : '') +
      '</span>';
  }

  function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function processAllBatch() {
    if (batchItems.length === 0) return;
    var fmt = $('phBatchFmt').value;
    var q = Number($('phBatchQuality').value);
    var maxW = Number($('phBatchMaxW').value);

    var chain = Promise.resolve();
    for (var i = 0; i < batchItems.length; i++) {
      (function (item) {
        chain = chain.then(function () {
          item.status = 'Сжатие...';
          return convertSingleBatchItem(item, fmt, q, maxW).then(function () {
            renderBatchTable();
          });
        });
      })(batchItems[i]);
    }
    chain.then(function () {
      showToast('Конвертация завершена (' + batchItems.length + ' шт.)');
    });
  }

  function addBatchFiles(fileList) {
    var added = 0;
    var loaders = [];
    for (var i = 0; i < fileList.length; i++) {
      if (batchItems.length + loaders.length >= MAX_BATCH_FILES) {
        showToast('Максимум ' + MAX_BATCH_FILES + ' файлов в пакете');
        break;
      }
      var f = fileList[i];
      if (!f.type || f.type.indexOf('image/') !== 0) continue;
      added++;
      loaders.push(new Promise(function (resolve) {
        var url = URL.createObjectURL(f);
        var im = new Image();
        im.onload = function () {
          batchItems.push({
            id: batchNextId++,
            file: f,
            baseName: (f.name || 'image').replace(/\.[^.]+$/, ''),
            origSize: f.size,
            origW: im.naturalWidth,
            origH: im.naturalHeight,
            thumbUrl: url,
            img: im,
            outBlob: null,
            outW: 0,
            outH: 0,
            outName: '',
            status: 'В очереди'
          });
          resolve();
        };
        im.onerror = function () {
          URL.revokeObjectURL(url);
          resolve();
        };
        im.src = url;
      }));
    }
    if (added === 0) return;
    Promise.all(loaders).then(function () {
      renderBatchTable();
      processAllBatch();
    });
  }

  // ── Pure-JS Store-Mode PKZIP Builder (CRC32 + UTF-8 0x0800, Zero CDN) ───────
  var ZIP_CRC_TABLE = (function () {
    var tbl = new Uint32Array(256);
    for (var i = 0; i < 256; i++) {
      var c = i;
      for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      tbl[i] = c >>> 0;
    }
    return tbl;
  })();

  function zipCrc32(bytes) {
    var c = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) {
      c = ZIP_CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    }
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  function encodeZipUtf8(str) {
    if (typeof TextEncoder === 'function') {
      return new TextEncoder().encode(str);
    }
    var arr = [];
    for (var i = 0; i < str.length; i++) {
      var code = str.charCodeAt(i);
      if (code < 0x80) arr.push(code);
      else if (code < 0x800) arr.push(0xC0 | (code >> 6), 0x80 | (code & 0x3F));
      else arr.push(0xE0 | (code >> 12), 0x80 | ((code >> 6) & 0x3F), 0x80 | (code & 0x3F));
    }
    return new Uint8Array(arr);
  }

  function buildZipStoreBlob(entries) {
    var localParts = [];
    var centralParts = [];
    var offset = 0;
    var cdSize = 0;
    var used = Object.create(null);
    var now = new Date();
    var dosTime = ((now.getHours() & 31) << 11) | ((now.getMinutes() & 63) << 5) | ((now.getSeconds() >> 1) & 31);
    var dosDate = ((Math.max(1980, now.getFullYear()) - 1980) << 9) | (((now.getMonth() + 1) & 15) << 5) | (now.getDate() & 31);

    for (var i = 0; i < entries.length; i++) {
      var rawName = String(entries[i].name || ('file-' + (i + 1))).replace(/[\\/:*?"<>|\x00-\x1f]/g, '_');
      var name = rawName;
      if (used[name.toLowerCase()]) {
        var dot = rawName.lastIndexOf('.');
        var stem = dot > 0 ? rawName.slice(0, dot) : rawName;
        var ext = dot > 0 ? rawName.slice(dot) : '';
        var seq = 2;
        while (used[(stem + '-' + seq + ext).toLowerCase()]) seq++;
        name = stem + '-' + seq + ext;
      }
      used[name.toLowerCase()] = true;

      var nameBytes = encodeZipUtf8(name);
      var data = entries[i].data instanceof Uint8Array ? entries[i].data : new Uint8Array(entries[i].data);
      var size = data.length;
      var crc = zipCrc32(data);

      var lfh = new Uint8Array(30 + nameBytes.length);
      var lv = new DataView(lfh.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true);
      lv.setUint16(8, 0, true);
      lv.setUint16(10, dosTime, true);
      lv.setUint16(12, dosDate, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, size, true);
      lv.setUint32(22, size, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      lfh.set(nameBytes, 30);

      var cdh = new Uint8Array(46 + nameBytes.length);
      var cv = new DataView(cdh.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, dosTime, true);
      cv.setUint16(14, dosDate, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, size, true);
      cv.setUint32(24, size, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      cdh.set(nameBytes, 46);

      localParts.push(lfh, data);
      centralParts.push(cdh);
      offset += lfh.length + size;
      cdSize += cdh.length;
    }

    var eocd = new Uint8Array(22);
    var ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, cdSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    return new Blob(localParts.concat(centralParts, [eocd]), { type: 'application/zip' });
  }

  // ── Wire All UI Controls & Hotkeys ────────────────────────────────────────────
  function bindEvents() {
    // Top 3 tabs
    var tabBtns = document.querySelectorAll('[data-ph-tab]');
    for (var t = 0; t < tabBtns.length; t++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          switchTab(btn.getAttribute('data-ph-tab'));
        });
      })(tabBtns[t]);
    }

    // Left vertical tool rail
    var toolBtns = document.querySelectorAll('[data-ph-tool]');
    for (var i = 0; i < toolBtns.length; i++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          setTool(btn.getAttribute('data-ph-tool'));
        });
      })(toolBtns[i]);
    }

    // Open / Demo / Sticker buttons
    $('phBtnOpen').addEventListener('click', function () { $('phFileInput').click(); });
    $('phBtnDropOpen').addEventListener('click', function () { $('phFileInput').click(); });
    $('phBtnDemo').addEventListener('click', generateStudioDemoPhoto);
    $('phBtnDropDemo').addEventListener('click', generateStudioDemoPhoto);
    $('phBtnAddSticker').addEventListener('click', function () { $('phStickerInput').click(); });
    $('phBtnLayerSticker').addEventListener('click', function () { $('phStickerInput').click(); });

    $('phFileInput').addEventListener('change', function (e) {
      if (e.target.files && e.target.files[0]) loadImageFile(e.target.files[0]);
      e.target.value = '';
    });

    $('phStickerInput').addEventListener('change', function (e) {
      if (e.target.files && e.target.files[0]) loadStickerFile(e.target.files[0]);
      e.target.value = '';
    });

    // Undo / Redo / Transforms / Auto BG / Split / Zoom
    $('phBtnUndo').addEventListener('click', undo);
    $('phBtnRedo').addEventListener('click', redo);
    $('phBtnRotL').addEventListener('click', function () { rotateBase(-1); });
    $('phBtnRotR').addEventListener('click', function () { rotateBase(1); });
    $('phBtnFlipH').addEventListener('click', function () { flipBase('h'); });
    $('phBtnFlipV').addEventListener('click', function () { flipBase('v'); });
    $('phBtnAutoBg').addEventListener('click', function () { runAutoBackgroundCutout(); });
    $('phBtnNeuralBg').addEventListener('click', runNeuralBackgroundCutout);
    $('phBtnWandAuto').addEventListener('click', function () { runAutoBackgroundCutout(); });
    $('phBtnWandNeural').addEventListener('click', runNeuralBackgroundCutout);
    $('phBtnWandRestore').addEventListener('click', restoreOriginalBackground);

    $('phBtnSplit').addEventListener('click', function () {
      if (!state.hasImage) return;
      state.splitView = !state.splitView;
      $('phBtnSplit').classList.toggle('ph-btn-active', state.splitView);
      scheduleRender(false);
      showToast(state.splitView ? 'Режим До / После включён (тяните разделитель)' : 'Режим До / После выключен');
    });

    $('phBtnZoomIn').addEventListener('click', function () { setZoomAt(state.zoom * 1.25); });
    $('phBtnZoomOut').addEventListener('click', function () { setZoomAt(state.zoom / 1.25); });
    $('phBtnZoomFit').addEventListener('click', fitToViewport);
    $('phZoomLabel').addEventListener('click', function () {
      if (Math.abs(state.zoom - 1) < 0.02) fitToViewport();
      else setZoomAt(1);
    });

    // Picked swatch pill click-to-copy
    $('phPickedSwatch').addEventListener('click', function () {
      if (state.pickedHex && navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(state.pickedHex).catch(function () {});
        showToast('HEX ' + state.pickedHex + ' скопирован');
      }
    });
    $('phEyeCopy').addEventListener('click', function () {
      if (state.pickedHex && navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(state.pickedHex).catch(function () {});
        showToast('HEX ' + state.pickedHex + ' скопирован');
      }
    });

    // Resize popover
    var pop = $('phResizePopover');
    var rwIn = $('phResizeW');
    var rhIn = $('phResizeH');
    var rLock = $('phResizeLock');

    $('phBtnResize').addEventListener('click', function () {
      if (!state.hasImage) return;
      var open = !pop.classList.contains('is-open');
      pop.classList.toggle('is-open', open);
      if (open) {
        rwIn.value = String(state.imgW);
        rhIn.value = String(state.imgH);
      }
    });

    rwIn.addEventListener('input', function () {
      if (rLock.checked && state.imgW > 0) {
        var v = parseInt(rwIn.value, 10) || 1;
        rhIn.value = String(Math.max(1, Math.round((v * state.imgH) / state.imgW)));
      }
    });
    rhIn.addEventListener('input', function () {
      if (rLock.checked && state.imgH > 0) {
        var v = parseInt(rhIn.value, 10) || 1;
        rwIn.value = String(Math.max(1, Math.round((v * state.imgW) / state.imgH)));
      }
    });

    var rpBtns = document.querySelectorAll('[data-resize-w]');
    for (var rp = 0; rp < rpBtns.length; rp++) {
      (function (b) {
        b.addEventListener('click', function () {
          var targetW = parseInt(b.getAttribute('data-resize-w'), 10);
          rwIn.value = String(targetW);
          if (state.imgW > 0) {
            rhIn.value = String(Math.max(1, Math.round((targetW * state.imgH) / state.imgW)));
          }
        });
      })(rpBtns[rp]);
    }

    $('phResizeApply').addEventListener('click', function () {
      var w = parseInt(rwIn.value, 10);
      var h = parseInt(rhIn.value, 10);
      pop.classList.remove('is-open');
      if (w >= 8 && h >= 8) resizeBaseExact(w, h);
    });
    $('phResizeCancel').addEventListener('click', function () {
      pop.classList.remove('is-open');
    });

    // Context bar controls: Crop
    var cBtns = document.querySelectorAll('[data-crop-aspect]');
    for (var c = 0; c < cBtns.length; c++) {
      (function (b) {
        b.addEventListener('click', function () {
          initCropRect(b.getAttribute('data-crop-aspect'));
        });
      })(cBtns[c]);
    }
    $('phCropApply').addEventListener('click', applyCrop);
    $('phCropCancel').addEventListener('click', function () {
      state.cropRect = null;
      setTool('move');
    });

    // Context bar: Brush
    $('phBrushColor').addEventListener('input', function (e) { state.brushColor = e.target.value; });
    $('phBrushSize').addEventListener('input', function (e) {
      state.brushSize = Number(e.target.value);
      $('phBrushSizeVal').textContent = state.brushSize + 'px';
    });
    $('phBrushSoft').addEventListener('input', function (e) {
      state.brushSoft = Number(e.target.value);
      $('phBrushSoftVal').textContent = state.brushSoft + '%';
    });
    $('phBrushAlpha').addEventListener('input', function (e) {
      state.brushAlpha = Number(e.target.value);
      $('phBrushAlphaVal').textContent = state.brushAlpha + '%';
    });

    // Context bar: Censor
    $('phCensorMosaic').addEventListener('click', function () {
      state.censorMode = 'mosaic';
      $('phCensorMosaic').classList.add('ph-btn-active');
      $('phCensorBlur').classList.remove('ph-btn-active');
    });
    $('phCensorBlur').addEventListener('click', function () {
      state.censorMode = 'blur';
      $('phCensorBlur').classList.add('ph-btn-active');
      $('phCensorMosaic').classList.remove('ph-btn-active');
    });
    $('phCensorSize').addEventListener('input', function (e) {
      state.censorSize = Number(e.target.value);
      $('phCensorSizeVal').textContent = state.censorSize + 'px';
    });
    $('phCensorStrength').addEventListener('input', function (e) {
      state.censorStrength = Number(e.target.value);
      $('phCensorStrengthVal').textContent = String(state.censorStrength);
    });

    // Context bar: Magic Wand
    $('phWandTol').addEventListener('input', function (e) {
      state.wandTol = Number(e.target.value);
      $('phWandTolVal').textContent = String(state.wandTol);
    });
    $('phWandFeather').addEventListener('input', function (e) {
      state.wandFeather = Number(e.target.value);
      $('phWandFeatherVal').textContent = state.wandFeather + 'px';
    });
    $('phWandContig').addEventListener('change', function (e) {
      state.wandContig = !!e.target.checked;
    });

    // Context bar: Text
    $('phTextVal').addEventListener('input', function () { updateSelectedTextLayer(false); });
    $('phTextVal').addEventListener('change', function () { updateSelectedTextLayer(true); });
    $('phTextFont').addEventListener('change', function (e) {
      state.textFont = e.target.value;
      updateSelectedTextLayer(true);
    });
    $('phTextSize').addEventListener('input', function (e) {
      state.textSize = Number(e.target.value);
      $('phTextSizeVal').textContent = state.textSize + 'px';
      updateSelectedTextLayer(false);
    });
    $('phTextSize').addEventListener('change', function () { updateSelectedTextLayer(true); });
    $('phTextColor').addEventListener('input', function (e) {
      state.textColor = e.target.value;
      updateSelectedTextLayer(false);
    });
    $('phTextStroke').addEventListener('input', function (e) {
      state.textStroke = e.target.value;
      updateSelectedTextLayer(false);
    });
    $('phTextStrokeW').addEventListener('input', function (e) {
      state.textStrokeW = Number(e.target.value);
      updateSelectedTextLayer(false);
    });
    $('phTextBold').addEventListener('click', function () {
      state.textBold = !state.textBold;
      $('phTextBold').classList.toggle('ph-btn-active', state.textBold);
      updateSelectedTextLayer(true);
    });
    $('phTextShadow').addEventListener('click', function () {
      state.textShadow = !state.textShadow;
      $('phTextShadow').classList.toggle('ph-btn-active', state.textShadow);
      updateSelectedTextLayer(true);
    });
    $('phBtnPlaceText').addEventListener('click', function () {
      if (!state.hasImage) return;
      addTextLayerAt(Math.round(state.imgW * 0.25), Math.round(state.imgH * 0.45));
    });

    // Context bar: Shape
    var shBtns = document.querySelectorAll('[data-shape-mode]');
    for (var s = 0; s < shBtns.length; s++) {
      (function (b) {
        b.addEventListener('click', function () {
          state.shapeMode = b.getAttribute('data-shape-mode');
          for (var k = 0; k < shBtns.length; k++) {
            shBtns[k].classList.toggle('ph-btn-active', shBtns[k] === b);
          }
        });
      })(shBtns[s]);
    }
    $('phShapeColor').addEventListener('input', function (e) { state.shapeColor = e.target.value; });
    $('phShapeWidth').addEventListener('input', function (e) {
      state.shapeWidth = Number(e.target.value);
      $('phShapeWidthVal').textContent = state.shapeWidth + 'px';
    });
    $('phShapeFill').addEventListener('change', function (e) { state.shapeFill = !!e.target.checked; });

    // Move context bar quick delete (if present)
    var delLayerBtn = $('phBtnDelLayer');
    if (delLayerBtn) {
      delLayerBtn.addEventListener('click', function () {
        var sel = findSelectedLayer();
        if (!sel) return;
        state.layers = state.layers.filter(function (x) { return x.id !== sel.id; });
        state.selectedLayerId = 'base';
        pushHistory();
        renderLayerList();
        scheduleRender(true, false);
      });
    }

    // Reset Grading button
    $('phBtnResetGrade').addEventListener('click', function () {
      if (!state.hasImage) return;
      state.adj = { exposure: 0, contrast: 0, saturation: 0, warmth: 0, hue: 0, vignette: 0, grain: 0, blur: 0, preset: 'orig' };
      syncGradingUI();
      pushHistory();
      scheduleRender(true);
      showToast('Цветокоррекция сброшена');
    });

    // Layer opacity slider
    $('phLayerOpacity').addEventListener('input', function (e) {
      var v = Number(e.target.value);
      $('phLayerOpacityVal').textContent = v + '%';
      var sel = findSelectedLayer();
      if (sel) sel.opacity = v;
      else state.baseOpacity = v;
      scheduleRender(false);
    });
    $('phLayerOpacity').addEventListener('change', function () {
      if (!state.hasImage) return;
      pushHistory();
      scheduleRender(true);
    });

    // Export Bar
    var fmtBtns = document.querySelectorAll('[data-export-fmt]');
    for (var f = 0; f < fmtBtns.length; f++) {
      (function (b) {
        b.addEventListener('click', function () {
          state.exportFmt = b.getAttribute('data-export-fmt');
          for (var k = 0; k < fmtBtns.length; k++) {
            fmtBtns[k].classList.toggle('is-active', fmtBtns[k] === b);
          }
          var isPng = state.exportFmt === 'image/png';
          $('phExportQuality').disabled = isPng;
          $('phExportQualityVal').textContent = isPng ? 'Без потерь' : state.exportQuality + '%';
          scheduleExportEstimate();
        });
      })(fmtBtns[f]);
    }

    $('phExportQuality').addEventListener('input', function (e) {
      state.exportQuality = Number(e.target.value);
      $('phExportQualityVal').textContent = state.exportQuality + '%';
      scheduleExportEstimate();
    });

    $('phBtnDownload').addEventListener('click', function () {
      if (!state.hasImage) {
        showToast('Нет изображения для экспорта');
        return;
      }
      var ext = state.exportFmt === 'image/png' ? 'png' : state.exportFmt === 'image/jpeg' ? 'jpg' : 'webp';
      buildExportBlob(state.exportFmt, state.exportQuality, function (blob) {
        if (!blob) return;
        triggerDownload(blob, state.fileName + '-studio.' + ext);
        showToast('Скачано (' + fmtBytes(blob.size) + ', EXIF очищен)');
      });
    });

    $('phBtnCopy').addEventListener('click', function () {
      if (!state.hasImage) {
        showToast('Нет изображения для копирования');
        return;
      }
      buildExportBlob('image/png', 100, function (blob) {
        if (!blob) return;
        if (navigator.clipboard && window.ClipboardItem) {
          navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })]).then(function () {
            showToast('Изображение скопировано в буфер обмена');
          }).catch(function () {
            showToast('Браузер заблокировал буфер — используйте «Скачать»');
          });
        } else {
          showToast('Clipboard API недоступен в этом контексте');
        }
      });
    });

    var btnSticker512 = $('phBtnSticker512');
    if (btnSticker512) {
      btnSticker512.addEventListener('click', exportTelegramDiscordSticker512);
    }

    function runPhotoHandoff(kind, targetUrl, mime, qualityPct, btnEl) {
      if (!state.hasImage) {
        showToast('Нет изображения для передачи');
        return;
      }
      if (!window.STUDIO_HANDOFF || typeof window.STUDIO_HANDOFF.save !== 'function') {
        showToast('Модуль передачи недоступен — скачайте файл вручную');
        return;
      }
      var prevHtml = btnEl ? btnEl.innerHTML : '';
      if (btnEl) {
        btnEl.disabled = true;
        btnEl.textContent = 'Передача...';
      }
      var ext = mime === 'image/png' ? 'png' : mime === 'image/jpeg' ? 'jpg' : 'webp';
      buildExportBlob(mime, qualityPct, function (blob) {
        if (!blob) {
          if (btnEl) { btnEl.disabled = false; btnEl.innerHTML = prevHtml; }
          showToast('Не удалось подготовить файл');
          return;
        }
        var meta = {
          name: state.fileName + '-studio.' + ext,
          mimeType: blob.type || mime,
          size: blob.size,
          width: state.imgW,
          height: state.imgH,
          source: 'studio-photo'
        };
        Promise.resolve(window.STUDIO_HANDOFF.save(kind, blob, meta))
          .then(function () {
            window.location.href = targetUrl;
          })
          .catch(function (err) {
            if (btnEl) {
              btnEl.disabled = false;
              btnEl.innerHTML = prevHtml;
            }
            showToast('Ошибка передачи: ' + (err && err.message ? err.message : 'хранилище недоступно'));
          });
      });
    }

    var btnToThumb = $('phBtnToThumb');
    if (btnToThumb) {
      btnToThumb.addEventListener('click', function () {
        runPhotoHandoff('thumb', '/studio/thumb?handoff=1', 'image/png', 100, btnToThumb);
      });
    }
    var btnToDrop = $('phBtnToDrop');
    if (btnToDrop) {
      btnToDrop.addEventListener('click', function () {
        runPhotoHandoff('drop', '/studio/drop?handoff=1', state.exportFmt, state.exportQuality, btnToDrop);
      });
    }

    // Drag & Drop onto Darkroom Stage
    var stage = $('phStage');
    var dragVeil = $('phDragVeil');
    var dropzone = $('phDropzone');

    stage.addEventListener('dragover', function (e) {
      e.preventDefault();
      if (state.hasImage) dragVeil.classList.add('is-visible');
      else dropzone.classList.add('is-over');
    });
    stage.addEventListener('dragleave', function (e) {
      if (e.target === stage || e.target === dragVeil || e.target === dropzone) {
        dragVeil.classList.remove('is-visible');
        dropzone.classList.remove('is-over');
      }
    });
    stage.addEventListener('drop', function (e) {
      e.preventDefault();
      dragVeil.classList.remove('is-visible');
      dropzone.classList.remove('is-over');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
        loadImageFile(e.dataTransfer.files[0]);
      }
    });

    // Global Clipboard Paste (Ctrl+V straight from clipboard!)
    window.addEventListener('paste', function (e) {
      if (state.activeTab !== 'editor') return;
      var activeTag = document.activeElement ? document.activeElement.tagName : '';
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;
      var items = e.clipboardData && e.clipboardData.items;
      if (!items) return;
      for (var p = 0; p < items.length; p++) {
        if (items[p].type && items[p].type.indexOf('image/') === 0) {
          var file = items[p].getAsFile();
          if (file) {
            e.preventDefault();
            loadImageFile(file);
            return;
          }
        }
      }
    });

    // Keyboard Shortcuts (layout-independent via e.code so Russian keyboard works seamlessly!)
    window.addEventListener('keydown', function (e) {
      if (state.activeTab !== 'editor') return;
      var tag = document.activeElement ? document.activeElement.tagName : '';
      var inField = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') {
        if (inField) return;
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.code === 'KeyY') {
        if (inField) return;
        e.preventDefault();
        redo();
        return;
      }
      if (inField) return;

      if (e.code === 'Space') {
        e.preventDefault();
        if (!state.spaceDown) {
          state.spaceDown = true;
          updateStageCursor();
        }
        return;
      }
      if (e.code === 'Backslash') {
        e.preventDefault();
        if (state.hasImage) {
          state.splitView = !state.splitView;
          $('phBtnSplit').classList.toggle('ph-btn-active', state.splitView);
          scheduleRender(false);
        }
        return;
      }
      if (e.code === 'Enter' && state.tool === 'crop' && state.cropRect) {
        e.preventDefault();
        applyCrop();
        return;
      }
      if (e.code === 'Escape') {
        if (state.tool === 'crop') {
          state.cropRect = null;
          setTool('move');
        } else {
          state.selectedLayerId = 'base';
          renderLayerList();
          renderOverlay();
        }
        return;
      }
      if (e.code === 'Delete' || e.code === 'Backspace') {
        var sel = findSelectedLayer();
        if (sel) {
          e.preventDefault();
          state.layers = state.layers.filter(function (x) { return x.id !== sel.id; });
          state.selectedLayerId = 'base';
          pushHistory();
          renderLayerList();
          scheduleRender(true);
        }
        return;
      }

      var toolCodes = {
        KeyV: 'move',
        KeyC: 'crop',
        KeyB: 'brush',
        KeyM: 'censor',
        KeyW: 'wand',
        KeyT: 'text',
        KeyA: 'shape',
        KeyI: 'eyedropper'
      };
      if (!e.ctrlKey && !e.metaKey && !e.altKey && toolCodes[e.code]) {
        e.preventDefault();
        setTool(toolCodes[e.code]);
        return;
      }
      if (e.code === 'Equal' || e.code === 'NumpadAdd') {
        e.preventDefault();
        setZoomAt(state.zoom * 1.2);
      } else if (e.code === 'Minus' || e.code === 'NumpadSubtract') {
        e.preventDefault();
        setZoomAt(state.zoom / 1.2);
      } else if (e.code === 'Digit0') {
        e.preventDefault();
        fitToViewport();
      }
    });

    window.addEventListener('keyup', function (e) {
      if (e.code === 'Space') {
        state.spaceDown = false;
        updateStageCursor();
      }
    });

    window.addEventListener('resize', function () {
      if (state.activeTab === 'editor') {
        resizeOverlay();
        renderOverlay();
      }
    });

    // ── Tab 2: Batch Converter bindings ──
    var batchDrop = $('phBatchDrop');
    var batchInput = $('phBatchInput');
    batchDrop.addEventListener('click', function () { batchInput.click(); });
    batchInput.addEventListener('change', function (e) {
      if (e.target.files && e.target.files.length) addBatchFiles(e.target.files);
      e.target.value = '';
    });
    batchDrop.addEventListener('dragover', function (e) {
      e.preventDefault();
      batchDrop.classList.add('is-over');
    });
    batchDrop.addEventListener('dragleave', function () {
      batchDrop.classList.remove('is-over');
    });
    batchDrop.addEventListener('drop', function (e) {
      e.preventDefault();
      batchDrop.classList.remove('is-over');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
        addBatchFiles(e.dataTransfer.files);
      }
    });

    $('phBatchQuality').addEventListener('input', function (e) {
      $('phBatchQualityVal').textContent = e.target.value + '%';
    });
    $('phBatchQuality').addEventListener('change', processAllBatch);
    $('phBatchFmt').addEventListener('change', processAllBatch);
    $('phBatchMaxW').addEventListener('change', processAllBatch);
    $('phBtnBatchRun').addEventListener('click', processAllBatch);

    var batchZipBusy = false;
    $('phBtnBatchDlAll').addEventListener('click', function () {
      if (batchZipBusy) return;
      var ready = batchItems.filter(function (x) { return !!x.outBlob; });
      if (ready.length === 0) {
        showToast('Нет готовых файлов для скачивания');
        return;
      }
      batchZipBusy = true;
      var dlAllBtn = $('phBtnBatchDlAll');
      if (dlAllBtn) dlAllBtn.disabled = true;

      Promise.all(ready.map(function (item) {
        return item.outBlob.arrayBuffer().then(function (buf) {
          return {
            name: item.outName || (item.baseName + '.webp'),
            data: new Uint8Array(buf)
          };
        });
      })).then(function (entries) {
        var zipBlob = buildZipStoreBlob(entries);
        triggerDownload(zipBlob, 'gigastudio-batch.zip');
        showToast('Архив gigastudio-batch.zip скачан (' + entries.length + ' шт., ' + fmtBytes(zipBlob.size) + ')');
      }).catch(function () {
        showToast('Не удалось собрать ZIP-архив');
      }).then(function () {
        batchZipBusy = false;
        if (dlAllBtn) dlAllBtn.disabled = false;
      });
    });

    $('phBtnBatchClear').addEventListener('click', function () {
      for (var i = 0; i < batchItems.length; i++) {
        if (batchItems[i].thumbUrl) URL.revokeObjectURL(batchItems[i].thumbUrl);
      }
      batchItems = [];
      renderBatchTable();
    });

    // ── Tab 3: Photopea controls ──
    $('phBtnPhotopeaReload').addEventListener('click', function () {
      mountPhotopea();
      showToast('Photopea перезагружен');
    });

    var retryBtn = $('phBtnPhotopeaRetry');
    if (retryBtn) {
      retryBtn.addEventListener('click', function () {
        mountPhotopea();
      });
    }

    $('phBtnPhotopeaSend').addEventListener('click', function () {
      if (!state.hasImage) {
        showToast('Сначала откройте фото во вкладке «Студия»');
        return;
      }
      var frame = $('phPhotopeaFrame');
      if (!frame || !frame.contentWindow) {
        mountPhotopea();
        showToast('Photopea запускается — нажмите ещё раз через пару секунд');
        return;
      }
      buildExportBlob('image/png', 100, function (blob) {
        if (!blob) return;
        blob.arrayBuffer().then(function (buf) {
          frame.contentWindow.postMessage(buf, '*');
          showToast('Текущее фото отправлено в Photopea');
        });
      });
    });

    $('phBtnPhotopeaFull').addEventListener('click', function () {
      var host = $('phPhotopeaHost');
      if (!host) return;
      var full = host.classList.toggle('is-full');
      $('phBtnPhotopeaFull').innerHTML = full
        ? iconSvg('minimize', 13) + '<span>Свернуть</span>'
        : iconSvg('maximize', 13) + '<span>На весь экран</span>';
    });
  }

  // ── Bootstrap ─────────────────────────────────────────────────────────────────
  buildPresetChips();
  wireSliders();
  bindEvents();
  setTool('move');
  syncGradingUI();
  updateHistoryButtons();
  renderBatchTable();
  resizeOverlay();
  renderHistogram();

  // ── Giga AI Live Studio Bridge ────────────────────────────────────────────────
  (function registerPhotoAiBridge() {
    var AI_PRESET_MAP = {
      reset: { id: 'orig', v: { exposure: 0, contrast: 0, saturation: 0, warmth: 0, hue: 0, vignette: 0, grain: 0, blur: 0 } },
      cinematic: { id: 'teal', v: { exposure: -4, contrast: 24, saturation: 12, warmth: -18, hue: -8, vignette: 34, grain: 14, blur: 0 } },
      vintage: { id: 'kodak', v: { exposure: 6, contrast: 14, saturation: -8, warmth: 28, hue: 6, vignette: 26, grain: 32, blur: 0 } },
      bw: { id: 'noir', v: { exposure: 4, contrast: 38, saturation: -100, warmth: 0, hue: 0, vignette: 45, grain: 26, blur: 0 } },
      cyber: { id: 'cyber', v: { exposure: 4, contrast: 32, saturation: 48, warmth: -26, hue: 22, vignette: 28, grain: 8, blur: 0 } },
      warm: { id: 'portrait', v: { exposure: 6, contrast: 10, saturation: 10, warmth: 34, hue: 0, vignette: 18, grain: 6, blur: 0 } },
      vivid: { id: 'vivid', v: { exposure: 6, contrast: 18, saturation: 36, warmth: 8, hue: 0, vignette: 10, grain: 0, blur: 0 } }
    };

    function numVal(v) {
      if (typeof v === 'number' && isFinite(v)) return v;
      if (typeof v === 'string' && v.trim() !== '') {
        var n = Number(v);
        if (isFinite(n)) return n;
      }
      return null;
    }

    function applyPhotoCommandEdits(c, applied) {
      var changedPreset = false;
      var changedAdj = false;

      if (typeof c.preset === 'string' && c.preset.trim()) {
        var pk = c.preset.trim().toLowerCase();
        var mapped = AI_PRESET_MAP[pk] || null;
        if (!mapped) {
          for (var pi = 0; pi < PRESETS.length; pi++) {
            if (PRESETS[pi].id === pk) {
              mapped = { id: PRESETS[pi].id, v: PRESETS[pi].v };
              break;
            }
          }
        }
        if (mapped) {
          state.adj = {
            exposure: mapped.v.exposure,
            contrast: mapped.v.contrast,
            saturation: mapped.v.saturation,
            warmth: mapped.v.warmth,
            hue: mapped.v.hue,
            vignette: mapped.v.vignette,
            grain: mapped.v.grain,
            blur: mapped.v.blur,
            preset: mapped.id
          };
          changedPreset = true;
          applied.push('preset:' + pk);
        }
      }

      var bright = numVal(c.brightness);
      if (bright !== null) {
        state.adj.exposure = clamp(Math.round(bright), -100, 100);
        changedAdj = true;
        applied.push('brightness:' + state.adj.exposure);
      }
      var expo = numVal(c.exposure);
      if (expo !== null) {
        state.adj.exposure = clamp(Math.round(expo), -100, 100);
        changedAdj = true;
        applied.push('exposure:' + state.adj.exposure);
      }
      var cont = numVal(c.contrast);
      if (cont !== null) {
        state.adj.contrast = clamp(Math.round(cont), -100, 100);
        changedAdj = true;
        applied.push('contrast:' + state.adj.contrast);
      }
      var sat = numVal(c.saturation);
      if (sat !== null) {
        state.adj.saturation = clamp(Math.round(sat), -100, 100);
        changedAdj = true;
        applied.push('saturation:' + state.adj.saturation);
      }
      var temp = numVal(c.temperature !== undefined ? c.temperature : c.warmth);
      if (temp !== null) {
        state.adj.warmth = clamp(Math.round(temp), -100, 100);
        changedAdj = true;
        applied.push('temperature:' + state.adj.warmth);
      }
      var hue = numVal(c.hue);
      if (hue !== null) {
        state.adj.hue = clamp(Math.round(hue), -180, 180);
        changedAdj = true;
        applied.push('hue:' + state.adj.hue);
      }
      var vig = numVal(c.vignette);
      if (vig !== null) {
        state.adj.vignette = clamp(Math.round(vig), 0, 100);
        changedAdj = true;
        applied.push('vignette:' + state.adj.vignette);
      }
      var grain = numVal(c.grain);
      if (grain !== null) {
        state.adj.grain = clamp(Math.round(grain), 0, 100);
        changedAdj = true;
        applied.push('grain:' + state.adj.grain);
      }
      var blur = numVal(c.blur);
      if (blur !== null) {
        state.adj.blur = clamp(Math.round(blur), 0, 20);
        changedAdj = true;
        applied.push('blur:' + state.adj.blur);
      }
      var sharp = numVal(c.sharpen);
      if (sharp !== null) {
        var sharpClamped = clamp(Math.round(sharp), 0, 100);
        if (sharpClamped > 0) {
          state.adj.blur = 0;
          if (cont === null) {
            state.adj.contrast = clamp(state.adj.contrast + Math.round(sharpClamped * 0.22), -100, 100);
          }
        }
        changedAdj = true;
        applied.push('sharpen:' + sharpClamped);
      }

      if (changedAdj && !changedPreset) {
        state.adj.preset = 'custom';
      } else if (changedAdj && changedPreset) {
        state.adj.preset = 'custom';
      }

      if (c.textOverlay && typeof c.textOverlay === 'object' && String(c.textOverlay.text || '').trim()) {
        var txt = String(c.textOverlay.text).trim();
        var rawColor = typeof c.textOverlay.color === 'string' ? c.textOverlay.color.trim() : '';
        var color = /^#[0-9a-f]{3,8}$/i.test(rawColor) ? rawColor : '#ffffff';
        var rawSize = numVal(c.textOverlay.size);
        var defaultSize = clamp(Math.round(Math.min(state.imgW || 1280, state.imgH || 720) * 0.085), 24, 140);
        var size = rawSize !== null ? clamp(Math.round(rawSize), 14, 220) : defaultSize;
        var rawY = numVal(c.textOverlay.yPct);
        var yPct = rawY !== null ? clamp(rawY, 5, 92) : 14;

        state.textVal = txt;
        state.textColor = color;
        state.textSize = size;
        var tvEl = $('phTextVal');
        var tcEl = $('phTextColor');
        var tsEl = $('phTextSize');
        var tsValEl = $('phTextSizeVal');
        if (tvEl) tvEl.value = txt;
        if (tcEl) tcEl.value = color;
        if (tsEl) tsEl.value = String(size);
        if (tsValEl) tsValEl.textContent = size + 'px';

        var layerId = 'layer_' + (state.nextLayerId++);
        var layer = {
          id: layerId,
          type: 'text',
          name: 'Текст: ' + txt.slice(0, 16),
          visible: true,
          opacity: 100,
          text: txt,
          font: state.textFont,
          size: size,
          color: color,
          strokeColor: state.textStroke,
          strokeW: state.textStrokeW,
          bold: state.textBold,
          shadow: state.textShadow,
          x: 24,
          y: 24
        };
        var metrics = measureTextLayer(mainCtx, layer);
        var cw = state.imgW || 1280;
        var ch = state.imgH || 720;
        layer.x = Math.max(12, Math.round((cw - metrics.w) / 2));
        layer.y = clamp(Math.round(ch * (yPct / 100) - metrics.h / 2), 8, Math.max(8, ch - metrics.h - 8));
        state.layers.push(layer);
        state.selectedLayerId = layerId;
        syncTextControlsFromLayer(layer);
        applied.push('textOverlay');
      }

      syncGradingUI();
      renderLayerList();
      if (state.hasImage) {
        pushHistory();
        scheduleRender(true, false);
      }
    }

    window.GIGA_AI_STUDIO_BRIDGE = function (tool, cmd) {
      if (tool !== 'photo') return { ok: false, error: 'tool_mismatch' };
      var c = (cmd && typeof cmd === 'object') ? cmd : {};
      var applied = [];

      if (state.activeTab !== 'editor') {
        switchTab('editor');
      }

      var bgPrompt = typeof c.generateBgPrompt === 'string' ? c.generateBgPrompt.trim() : '';
      if (bgPrompt) {
        applied.push('generateBgPrompt');
        showToast('Giga AI генерирует фон...');
        var img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = function () {
          var iw = img.naturalWidth || img.width || 1280;
          var ih = img.naturalHeight || img.height || 720;
          var bgCanvas = makeCanvas(iw, ih);
          bgCanvas.getContext('2d').drawImage(img, 0, 0, iw, ih);

          if (!state.hasImage) {
            loadBaseFromCanvas(bgCanvas, 'giga-ai-bg');
            applyPhotoCommandEdits(c, []);
          } else {
            var tw = state.imgW;
            var th = state.imgH;
            var coverC = makeCanvas(tw, th);
            var cctx = coverC.getContext('2d');
            var sc = Math.max(tw / Math.max(1, iw), th / Math.max(1, ih));
            var dw = Math.round(iw * sc);
            var dh = Math.round(ih * sc);
            cctx.drawImage(bgCanvas, Math.round((tw - dw) / 2), Math.round((th - dh) / 2), dw, dh);
            var bgId = 'layer_' + (state.nextLayerId++);
            var bgLayer = {
              id: bgId,
              type: 'sticker',
              name: 'AI фон: ' + bgPrompt.slice(0, 16),
              visible: true,
              opacity: 100,
              canvas: coverC,
              x: 0,
              y: 0,
              w: tw,
              h: th
            };
            var insertAt = state.layers.length;
            for (var li = 0; li < state.layers.length; li++) {
              if (state.layers[li].type === 'text') {
                insertAt = li;
                break;
              }
            }
            state.layers.splice(insertAt, 0, bgLayer);
            state.selectedLayerId = bgId;
            applyPhotoCommandEdits(c, []);
          }
          showToast('Giga AI применил правки к фото');
        };
        img.onerror = function () {
          if (!state.hasImage) {
            generateStudioDemoPhoto();
          }
          applyPhotoCommandEdits(c, []);
          showToast('Giga AI применил правки к фото');
        };
        img.src = '/api/studio/ai/image?prompt=' + encodeURIComponent(bgPrompt) + '&w=1280&h=720';
        return { ok: true, applied: applied.join(', ') };
      }

      if (!state.hasImage) {
        generateStudioDemoPhoto();
      }
      applyPhotoCommandEdits(c, applied);
      showToast('Giga AI применил правки к фото');
      return { ok: true, applied: applied.length ? applied.join(', ') : 'updated' };
    };

    try {
      var rawPending = sessionStorage.getItem('giga_ai_pending_studio_cmd');
      if (rawPending) {
        var parsedPending = JSON.parse(rawPending);
        if (parsedPending && parsedPending.tool === 'photo' && typeof parsedPending.ts === 'number' && (Date.now() - parsedPending.ts) < 120000) {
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
})();
`;

function renderPhotoBodyHtml(): string {
  return `
<div class="ph-app" id="phApp">
  <input type="file" id="phFileInput" accept="image/*" hidden>
  <input type="file" id="phStickerInput" accept="image/*" hidden>

  <!-- Unified Compact 42px Darkroom Toolbar -->
  <div class="ph-toolbar-wrap">
    <div class="ph-toolbar">
      <div class="ph-mode-tabs" role="tablist" aria-label="Режимы GigaStudio Photo">
        <button type="button" class="ph-mode-tab active" role="tab" aria-selected="true" data-ph-tab="editor">${studioIcon('sliders', 13)}<span>Студия</span></button>
        <button type="button" class="ph-mode-tab" role="tab" aria-selected="false" data-ph-tab="batch">${studioIcon('layers', 13)}<span>Пакет</span></button>
        <button type="button" class="ph-mode-tab" role="tab" aria-selected="false" data-ph-tab="photopea">${studioIcon('box3d', 13)}<span>Photopea PSD</span></button>
      </div>

      <!-- Editor Actions (inline in the same 42px bar) -->
      <div class="ph-tb-actions is-active" data-ph-bar="editor">
        <span class="ph-sep"></span>

        <button type="button" class="st-btn st-btn-accent st-btn-sm" id="phBtnOpen">${studioIcon('folder', 13)}<span>Открыть</span></button>
        <button type="button" class="st-btn st-btn-sm" id="phBtnDemo">${studioIcon('sparkles', 13)}<span>Демо</span></button>
        <button type="button" class="st-btn st-btn-ghost st-btn-sm" id="phBtnAddSticker" title="Добавить PNG/WebP стикер слоем">${phSvg(PH_ICO.sticker, 13)}<span>Стикер</span></button>

        <span class="ph-sep"></span>

        <button type="button" class="ph-ic-btn" id="phBtnUndo" title="Отменить (Ctrl+Z)" aria-label="Отменить" disabled>${studioIcon('undo', 14)}</button>
        <button type="button" class="ph-ic-btn" id="phBtnRedo" title="Повторить (Ctrl+Shift+Z)" aria-label="Повторить" disabled>${studioIcon('redo', 14)}</button>
        <span class="ph-badge" id="phHistBadge" title="Стек истории (до 30 шагов)">0/30</span>

        <span class="ph-sep"></span>

        <button type="button" class="ph-ic-btn" id="phBtnRotL" title="Повернуть на 90° влево" aria-label="Повернуть на 90° влево">${phSvg(PH_ICO.rotateCcw, 14)}</button>
        <button type="button" class="ph-ic-btn" id="phBtnRotR" title="Повернуть на 90° вправо" aria-label="Повернуть на 90° вправо">${studioIcon('rotateCw', 14)}</button>
        <button type="button" class="ph-ic-btn" id="phBtnFlipH" title="Отразить по горизонтали" aria-label="Отразить по горизонтали">${phSvg(PH_ICO.flipH, 14)}</button>
        <button type="button" class="ph-ic-btn" id="phBtnFlipV" title="Отразить по вертикали" aria-label="Отразить по вертикали">${phSvg(PH_ICO.flipV, 14)}</button>
        <button type="button" class="ph-ic-btn" id="phBtnResize" title="Точный размер W × H" aria-label="Изменить размер">${phSvg(PH_ICO.resize, 14)}</button>

        <span class="ph-sep"></span>

        <button type="button" class="st-btn st-btn-sm" id="phBtnAutoBg" title="Быстрая 1-клик вырезка фона по контуру">${studioIcon('wand', 13)}<span>Авто-фон</span></button>
        <button type="button" class="st-btn st-btn-accent st-btn-sm" id="phBtnNeuralBg" title="Нейросетевое удаление фона в браузере (RMBG / MODNet ONNX)">${studioIcon('sparkles', 13)}<span>Нейро-вырезка (AI)</span></button>

        <span class="ph-spacer"></span>

        <button type="button" class="ph-swatch-pill" id="phPickedSwatch" title="Клик чтобы скопировать HEX">
          <span class="ph-swatch-dot" id="phPickedDot"></span>
          <span id="phPickedText">#FFFFFF</span>
        </button>

        <button type="button" class="st-btn st-btn-ghost st-btn-sm" id="phBtnSplit" title="Сравнение До / После (клавиша \\)">${studioIcon('split', 13)}<span>До / После</span></button>

        <div class="ph-zoom-group" aria-label="Масштаб холста">
          <button type="button" class="ph-zoom-btn" id="phBtnZoomOut" title="Уменьшить (-)" aria-label="Уменьшить">${studioIcon('minus', 12)}</button>
          <button type="button" class="ph-zoom-btn" id="phZoomLabel" title="Сбросить масштаб 100% / Вписать">100%</button>
          <button type="button" class="ph-zoom-btn" id="phBtnZoomIn" title="Увеличить (+)" aria-label="Увеличить">${studioIcon('plus', 12)}</button>
          <button type="button" class="ph-zoom-btn" id="phBtnZoomFit" title="Вписать в экран (0)" aria-label="Вписать в экран">${studioIcon('maximize', 12)}</button>
        </div>

        <span class="ph-badge" id="phDimsBadge">Нет фото</span>
      </div>

      <!-- Photopea Actions (inline in the same 42px bar when Tab 3 is active) -->
      <div class="ph-tb-actions" data-ph-bar="photopea">
        <span class="ph-sep"></span>
        <span class="ph-badge">PSD · FIG · AI · XCF · RAW</span>
        <span class="ph-spacer"></span>
        <button type="button" class="st-btn st-btn-accent st-btn-sm" id="phBtnPhotopeaSend">${studioIcon('upload', 13)}<span>Отправить фото из Студии</span></button>
        <button type="button" class="st-btn st-btn-ghost st-btn-sm" id="phBtnPhotopeaReload">${studioIcon('rotateCw', 13)}<span>Перезагрузить</span></button>
        <button type="button" class="st-btn st-btn-ghost st-btn-sm" id="phBtnPhotopeaFull">${studioIcon('maximize', 13)}<span>На весь экран</span></button>
        <a class="st-btn st-btn-ghost st-btn-sm" href="https://www.photopea.com" target="_blank" rel="noopener noreferrer">${phSvg(PH_ICO.external, 13)}<span>В отдельной вкладке</span></a>
      </div>
    </div>

    <!-- Exact W x H Resize Popover -->
    <div class="ph-popover" id="phResizePopover">
      <div class="ph-sec-head" style="margin:0;"><span class="ph-sec-title">${phSvg(PH_ICO.resize, 12)}<span>Изменить размер (px)</span></span></div>
      <div class="ph-popover-row">
        <input type="number" class="ph-input" id="phResizeW" min="8" max="4096" aria-label="Ширина">
        <label class="ph-ctx-label" title="Сохранять пропорции"><input type="checkbox" id="phResizeLock" checked>${studioIcon('link', 13)}</label>
        <input type="number" class="ph-input" id="phResizeH" min="8" max="4096" aria-label="Высота">
      </div>
      <div class="ph-popover-row" style="flex-wrap:wrap;">
        <button type="button" class="st-btn st-btn-ghost st-btn-sm" data-resize-w="512">512</button>
        <button type="button" class="st-btn st-btn-ghost st-btn-sm" data-resize-w="1024">1024</button>
        <button type="button" class="st-btn st-btn-ghost st-btn-sm" data-resize-w="1280">1280</button>
        <button type="button" class="st-btn st-btn-ghost st-btn-sm" data-resize-w="1920">1920</button>
      </div>
      <div class="ph-popover-row" style="justify-content:flex-end;">
        <button type="button" class="st-btn st-btn-ghost st-btn-sm" id="phResizeCancel">Отмена</button>
        <button type="button" class="st-btn st-btn-accent st-btn-sm" id="phResizeApply">Применить</button>
      </div>
    </div>
  </div>

  <!-- ═══ TAB 1: LIGHTROOM + LAYERS PRO EDITOR ═══ -->
  <section class="ph-panel is-active" id="phPanelEditor" role="tabpanel">
    <!-- Compact Inline Context Strip (visible only when an active edit tool is selected) -->
    <div class="ph-ctxbar" id="phCtxBar">
      <div class="ph-ctx-group" data-ph-ctx="move">
        <span class="ph-ctx-title">${phSvg(PH_ICO.cursor, 13)}<span>Выбор (V)</span></span>
        <span>Перетаскивайте слои · Space + мышь — панорама</span>
        <span class="ph-spacer"></span>
        <button type="button" class="st-btn st-btn-ghost st-btn-sm" id="phBtnDelLayer">${studioIcon('trash', 13)}<span>Удалить слой</span></button>
      </div>

      <div class="ph-ctx-group" data-ph-ctx="crop">
        <span class="ph-ctx-title">${studioIcon('crop', 13)}<span>Кроп</span></span>
        <button type="button" class="st-btn st-btn-ghost st-btn-sm ph-btn-active" data-crop-aspect="free">Свободно</button>
        <button type="button" class="st-btn st-btn-ghost st-btn-sm" data-crop-aspect="1:1">1:1</button>
        <button type="button" class="st-btn st-btn-ghost st-btn-sm" data-crop-aspect="16:9">16:9</button>
        <button type="button" class="st-btn st-btn-ghost st-btn-sm" data-crop-aspect="9:16">9:16</button>
        <button type="button" class="st-btn st-btn-ghost st-btn-sm" data-crop-aspect="4:3">4:3</button>
        <button type="button" class="st-btn st-btn-ghost st-btn-sm" data-crop-aspect="16:6">Баннер 16:6</button>
        <span class="ph-badge" id="phCropDims">—</span>
        <span class="ph-spacer"></span>
        <button type="button" class="st-btn st-btn-ghost st-btn-sm" id="phCropCancel">${studioIcon('close', 13)}<span>Отмена</span></button>
        <button type="button" class="st-btn st-btn-accent st-btn-sm" id="phCropApply">${studioIcon('check', 13)}<span>Применить</span></button>
      </div>

      <div class="ph-ctx-group" data-ph-ctx="brush">
        <span class="ph-ctx-title">${studioIcon('brush', 13)}<span>Кисть</span></span>
        <label class="ph-ctx-label">Цвет <input type="color" class="ph-color-input" id="phBrushColor" value="#38bdf8"></label>
        <label class="ph-ctx-label">Размер <input type="range" class="st-range" style="width:88px;" id="phBrushSize" min="2" max="120" value="16"><span class="ph-slider-val" id="phBrushSizeVal">16px</span></label>
        <label class="ph-ctx-label">Мягкость <input type="range" class="st-range" style="width:72px;" id="phBrushSoft" min="0" max="100" value="20"><span class="ph-slider-val" id="phBrushSoftVal">20%</span></label>
        <label class="ph-ctx-label">Непрозр. <input type="range" class="st-range" style="width:72px;" id="phBrushAlpha" min="10" max="100" value="100"><span class="ph-slider-val" id="phBrushAlphaVal">100%</span></label>
      </div>

      <div class="ph-ctx-group" data-ph-ctx="censor">
        <span class="ph-ctx-title">${phSvg(PH_ICO.censor, 13)}<span>Цензура</span></span>
        <button type="button" class="st-btn st-btn-ghost st-btn-sm ph-btn-active" id="phCensorMosaic">${phSvg(PH_ICO.censor, 13)}<span>Мозаика</span></button>
        <button type="button" class="st-btn st-btn-ghost st-btn-sm" id="phCensorBlur">${phSvg(PH_ICO.blurDrop, 13)}<span>Размытие</span></button>
        <label class="ph-ctx-label">Кисть <input type="range" class="st-range" style="width:88px;" id="phCensorSize" min="12" max="120" value="38"><span class="ph-slider-val" id="phCensorSizeVal">38px</span></label>
        <label class="ph-ctx-label">Сила <input type="range" class="st-range" style="width:78px;" id="phCensorStrength" min="4" max="32" value="16"><span class="ph-slider-val" id="phCensorStrengthVal">16</span></label>
      </div>

      <div class="ph-ctx-group" data-ph-ctx="wand">
        <span class="ph-ctx-title">${studioIcon('wand', 13)}<span>Палочка (клик по фону)</span></span>
        <label class="ph-ctx-label">Допуск <input type="range" class="st-range" style="width:90px;" id="phWandTol" min="5" max="90" value="28"><span class="ph-slider-val" id="phWandTolVal">28</span></label>
        <label class="ph-ctx-label">Край <input type="range" class="st-range" style="width:70px;" id="phWandFeather" min="0" max="12" value="2"><span class="ph-slider-val" id="phWandFeatherVal">2px</span></label>
        <label class="ph-ctx-label"><input type="checkbox" id="phWandContig" checked> Смежные</label>
        <span class="ph-spacer"></span>
        <button type="button" class="st-btn st-btn-accent st-btn-sm" id="phBtnWandNeural" title="Нейросетевое удаление фона в браузере (RMBG / MODNet ONNX)">${studioIcon('sparkles', 13)}<span>Нейро-вырезка (AI)</span></button>
        <button type="button" class="st-btn st-btn-sm" id="phBtnWandAuto" title="Быстрая эвристическая вырезка по контуру">${studioIcon('wand', 13)}<span>Авто-вырезка</span></button>
        <button type="button" class="st-btn st-btn-ghost st-btn-sm" id="phBtnWandRestore">${studioIcon('undo', 13)}<span>Восстановить</span></button>
      </div>

      <div class="ph-ctx-group" data-ph-ctx="text">
        <span class="ph-ctx-title">${studioIcon('type', 13)}<span>Текст</span></span>
        <input type="text" class="ph-input" id="phTextVal" value="GigaStudio" style="width:136px;" aria-label="Текст надписи">
        <select class="ph-select" id="phTextFont" aria-label="Шрифт">
          <option value="Unbounded">Unbounded</option>
          <option value="Inter">Inter</option>
          <option value="Impact">Impact</option>
          <option value="Georgia">Georgia Serif</option>
          <option value="JetBrains Mono">JetBrains Mono</option>
        </select>
        <label class="ph-ctx-label">Размер <input type="range" class="st-range" style="width:70px;" id="phTextSize" min="14" max="220" value="58"><span class="ph-slider-val" id="phTextSizeVal">58px</span></label>
        <label class="ph-ctx-label">Цвет <input type="color" class="ph-color-input" id="phTextColor" value="#ffffff"></label>
        <label class="ph-ctx-label">Контур <input type="color" class="ph-color-input" id="phTextStroke" value="#090c14"><input type="range" class="st-range" style="width:48px;" id="phTextStrokeW" min="0" max="12" value="4"></label>
        <button type="button" class="st-btn st-btn-ghost st-btn-sm ph-btn-active" id="phTextBold"><b>B</b></button>
        <button type="button" class="st-btn st-btn-ghost st-btn-sm ph-btn-active" id="phTextShadow">Тень</button>
        <button type="button" class="st-btn st-btn-accent st-btn-sm" id="phBtnPlaceText">${studioIcon('plus', 13)}<span>В центр</span></button>
      </div>

      <div class="ph-ctx-group" data-ph-ctx="shape">
        <span class="ph-ctx-title">${phSvg(PH_ICO.shapeArrow, 13)}<span>Аннотация</span></span>
        <button type="button" class="st-btn st-btn-ghost st-btn-sm ph-btn-active" data-shape-mode="arrow">${phSvg(PH_ICO.shapeArrow, 13)}<span>Стрелка</span></button>
        <button type="button" class="st-btn st-btn-ghost st-btn-sm" data-shape-mode="rect">${phSvg(PH_ICO.shapeRect, 13)}<span>Рамка</span></button>
        <button type="button" class="st-btn st-btn-ghost st-btn-sm" data-shape-mode="ellipse">${phSvg(PH_ICO.shapeCircle, 13)}<span>Круг</span></button>
        <button type="button" class="st-btn st-btn-ghost st-btn-sm" data-shape-mode="line">${phSvg(PH_ICO.shapeLine, 13)}<span>Линия</span></button>
        <label class="ph-ctx-label">Цвет <input type="color" class="ph-color-input" id="phShapeColor" value="#38bdf8"></label>
        <label class="ph-ctx-label">Толщина <input type="range" class="st-range" style="width:70px;" id="phShapeWidth" min="2" max="24" value="6"><span class="ph-slider-val" id="phShapeWidthVal">6px</span></label>
        <label class="ph-ctx-label"><input type="checkbox" id="phShapeFill"> Заливка</label>
      </div>

      <div class="ph-ctx-group" data-ph-ctx="eyedropper">
        <span class="ph-ctx-title">${phSvg(PH_ICO.eyedropper, 13)}<span>Пипетка</span></span>
        <span>Наведите с лупой и кликните — HEX скопируется автоматически</span>
        <span class="ph-swatch-dot" id="phEyeDot" style="width:14px;height:14px;background:#38bdf8;"></span>
        <span class="ph-badge" id="phEyeVal">Кликните по фото</span>
        <button type="button" class="st-btn st-btn-ghost st-btn-sm" id="phEyeCopy">${studioIcon('copy', 13)}<span>Копировать HEX</span></button>
      </div>
    </div>

    <!-- 3-Column Matte Darkroom Workspace -->
    <div class="st-workspace ph-main">
      <!-- Left 48px Vertical Tool Rail -->
      <aside class="ph-rail" aria-label="Инструменты фотостудии">
        <button type="button" class="ph-tool-btn is-active" data-ph-tool="move" title="Выбор / Сдвиг слоёв (V)" aria-label="Выбор и сдвиг">${phSvg(PH_ICO.cursor, 16)}<span class="ph-tool-key">V</span></button>
        <button type="button" class="ph-tool-btn" data-ph-tool="crop" title="Кроп и пропорции (C)" aria-label="Кроп">${studioIcon('crop', 16)}<span class="ph-tool-key">C</span></button>
        <button type="button" class="ph-tool-btn" data-ph-tool="brush" title="Кисть (B)" aria-label="Кисть">${studioIcon('brush', 16)}<span class="ph-tool-key">B</span></button>
        <button type="button" class="ph-tool-btn" data-ph-tool="censor" title="Размытие / Пикселизация цензуры (M)" aria-label="Цензура">${phSvg(PH_ICO.censor, 16)}<span class="ph-tool-key">M</span></button>
        <button type="button" class="ph-tool-btn" data-ph-tool="wand" title="Волшебная палочка — удалить фон (W)" aria-label="Волшебная палочка">${studioIcon('wand', 16)}<span class="ph-tool-key">W</span></button>
        <button type="button" class="ph-tool-btn" data-ph-tool="text" title="Текст (T)" aria-label="Текст">${studioIcon('type', 16)}<span class="ph-tool-key">T</span></button>
        <button type="button" class="ph-tool-btn" data-ph-tool="shape" title="Стрелка / Рамка (A)" aria-label="Фигуры">${phSvg(PH_ICO.shapeArrow, 16)}<span class="ph-tool-key">A</span></button>
        <button type="button" class="ph-tool-btn" data-ph-tool="eyedropper" title="Пипетка с лупой (I)" aria-label="Пипетка">${phSvg(PH_ICO.eyedropper, 16)}<span class="ph-tool-key">I</span></button>
      </aside>

      <!-- Center Darkroom Canvas Stage -->
      <div class="st-stage ph-stage" id="phStage">
        <div class="ph-viewport" id="phViewport">
          <div class="ph-artboard" id="phArtboard">
            <canvas id="phMainCanvas"></canvas>
          </div>
          <canvas id="phOverlayCanvas"></canvas>

          <div class="ph-loupe" id="phLoupe">
            <canvas id="phLoupeCanvas" width="90" height="90"></canvas>
            <span class="ph-loupe-hex" id="phLoupeHex">#000000</span>
          </div>
        </div>

        <div class="st-dropzone ph-empty-drop" id="phDropzone">
          <div class="ph-empty-icon">${studioIcon('image', 24)}</div>
          <div class="ph-empty-title">Перетащите фото сюда или нажмите Ctrl+V из буфера</div>
          <div class="ph-empty-sub">PNG, JPG, WebP, AVIF, GIF · Обработка на Canvas/GPU локально в браузере, EXIF очищается при экспорте</div>
          <div class="ph-empty-actions">
            <button type="button" class="st-btn st-btn-accent" id="phBtnDropOpen">${studioIcon('folder', 14)}<span>Выбрать файл</span></button>
            <button type="button" class="st-btn" id="phBtnDropDemo">${studioIcon('sparkles', 14)}<span>Тестовое фото</span></button>
          </div>
        </div>

        <div class="ph-drag-veil" id="phDragVeil">${studioIcon('upload', 18)}<span>Отпустите изображение, чтобы открыть в студии</span></div>
        <div class="ph-toast" id="phToast" role="status" aria-live="polite"></div>
      </div>

      <!-- Right 296px Matte Darkroom Inspector -->
      <aside class="st-sidebar ph-inspector" aria-label="Инспектор цветокоррекции, слоёв и экспорта">
        <!-- Live RGB Histogram -->
        <div class="ph-hist-box">
          <div class="ph-sec-head">
            <span class="ph-sec-title">${studioIcon('sliders', 12)}<span>RGB Гистограмма</span></span>
            <span id="phHistStat" style="font-family:var(--st-mono,monospace);color:var(--st-accent,#38bdf8);">—</span>
          </div>
          <canvas id="phHistCanvas" width="256" height="52"></canvas>
        </div>

        <!-- Scrollable Middle: Grading (above 900px fold) -> Presets -> Layers -->
        <div class="ph-inspector-scroll">
          <div class="ph-section">
            <div class="ph-sec-head" style="margin-bottom:2px;">
              <span class="ph-sec-title">${studioIcon('sun', 12)}<span>Цветокоррекция</span></span>
              <button type="button" class="st-btn st-btn-ghost st-btn-sm" id="phBtnResetGrade" style="height:22px;padding:0 6px;font-size:10.5px;">${studioIcon('undo', 11)}<span>Сброс</span></button>
            </div>
            <div class="ph-slider-list">
              <div class="st-slider-row ph-slider-item">
                <div class="ph-slider-top"><span>Экспозиция</span><span class="ph-slider-val" id="phValExposure">0</span></div>
                <input type="range" class="st-range" id="phSlExposure" min="-100" max="100" value="0">
              </div>
              <div class="st-slider-row ph-slider-item">
                <div class="ph-slider-top"><span>Контраст</span><span class="ph-slider-val" id="phValContrast">0</span></div>
                <input type="range" class="st-range" id="phSlContrast" min="-100" max="100" value="0">
              </div>
              <div class="st-slider-row ph-slider-item">
                <div class="ph-slider-top"><span>Насыщенность</span><span class="ph-slider-val" id="phValSaturation">0</span></div>
                <input type="range" class="st-range" id="phSlSaturation" min="-100" max="100" value="0">
              </div>
              <div class="st-slider-row ph-slider-item">
                <div class="ph-slider-top"><span>Температура</span><span class="ph-slider-val" id="phValWarmth">0</span></div>
                <input type="range" class="st-range" id="phSlWarmth" min="-100" max="100" value="0">
              </div>
              <div class="st-slider-row ph-slider-item">
                <div class="ph-slider-top"><span>Оттенок (Hue)</span><span class="ph-slider-val" id="phValHue">0°</span></div>
                <input type="range" class="st-range" id="phSlHue" min="-180" max="180" value="0">
              </div>
              <div class="ph-sub-divider"></div>
              <div class="st-slider-row ph-slider-item">
                <div class="ph-slider-top"><span>Виньетка</span><span class="ph-slider-val" id="phValVignette">0%</span></div>
                <input type="range" class="st-range" id="phSlVignette" min="0" max="100" value="0">
              </div>
              <div class="st-slider-row ph-slider-item">
                <div class="ph-slider-top"><span>Зерно плёнки</span><span class="ph-slider-val" id="phValGrain">0%</span></div>
                <input type="range" class="st-range" id="phSlGrain" min="0" max="100" value="0">
              </div>
              <div class="st-slider-row ph-slider-item">
                <div class="ph-slider-top"><span>Размытие</span><span class="ph-slider-val" id="phValBlur">0px</span></div>
                <input type="range" class="st-range" id="phSlBlur" min="0" max="20" value="0">
              </div>
            </div>
          </div>

          <div class="ph-sub-divider"></div>

          <div class="ph-section">
            <div class="ph-sec-head" style="margin-bottom:2px;">
              <span class="ph-sec-title">${studioIcon('palette', 12)}<span>Пресеты</span></span>
            </div>
            <div class="ph-preset-grid" id="phPresetGrid"></div>
          </div>

          <div class="ph-sub-divider"></div>

          <div class="ph-section">
            <div class="ph-sec-head" style="margin-bottom:2px;">
              <span class="ph-sec-title">${studioIcon('layers', 12)}<span>Слои (<span id="phLayerCount">0</span>)</span></span>
              <button type="button" class="st-btn st-btn-ghost st-btn-sm" id="phBtnLayerSticker" style="height:22px;padding:0 6px;font-size:10.5px;">${studioIcon('plus', 11)}<span>Стикер</span></button>
            </div>
            <div class="ph-layer-list" id="phLayerList"></div>
            <div class="st-slider-row ph-slider-item" style="margin-top:2px;">
              <div class="ph-slider-top"><span>Непрозрачность слоя</span><span class="ph-slider-val" id="phLayerOpacityVal">100%</span></div>
              <input type="range" class="st-range" id="phLayerOpacity" min="0" max="100" value="100">
            </div>
          </div>
        </div>

        <!-- Pinned Pro Export & 1-Click Handoff Dock -->
        <div class="ph-export">
          <div class="ph-sec-head" style="margin:0;">
            <span class="ph-sec-title">${studioIcon('download', 12)}<span>Экспорт</span></span>
            <span id="phExportSize" style="font-family:var(--st-mono,monospace);color:#4ade80;">—</span>
          </div>
          <div class="ph-fmt-pills">
            <button type="button" class="ph-fmt-pill" data-export-fmt="image/png">PNG</button>
            <button type="button" class="ph-fmt-pill" data-export-fmt="image/jpeg">JPEG</button>
            <button type="button" class="ph-fmt-pill is-active" data-export-fmt="image/webp">WebP</button>
          </div>
          <div class="st-slider-row ph-slider-item">
            <div class="ph-slider-top"><span>Качество</span><span class="ph-slider-val" id="phExportQualityVal">90%</span></div>
            <input type="range" class="st-range" id="phExportQuality" min="10" max="100" value="90">
          </div>
          <div class="ph-export-btns">
            <button type="button" class="st-btn st-btn-sm" id="phBtnCopy">${studioIcon('copy', 13)}<span>Копировать</span></button>
            <button type="button" class="st-btn st-btn-accent st-btn-sm" id="phBtnDownload" title="Скачать без EXIF метаданных">${studioIcon('download', 13)}<span>Скачать</span></button>
          </div>
          <button type="button" class="ph-sticker-export-btn" id="phBtnSticker512" title="Обрезать прозрачные края, вписать в 512×512 WebP (< 512 КБ) для Telegram и Discord">${phSvg(PH_ICO.sticker, 13)}<span>Стикер 512×512</span></button>
          <div class="ph-handoff-btns">
            <button type="button" class="ph-handoff-btn" id="phBtnToThumb" title="Передать фото в Конструктор Превью">${studioIcon('image', 13)}<span>В Превью</span></button>
            <button type="button" class="ph-handoff-btn" id="phBtnToDrop" title="Передать фото через P2P Drop">${studioIcon('send', 13)}<span>В P2P Drop</span></button>
          </div>
        </div>
      </aside>
    </div>
  </section>

  <!-- ═══ TAB 2: BATCH CONVERTER & COMPRESSOR ═══ -->
  <section class="ph-panel" id="phPanelBatch" role="tabpanel">
    <div class="ph-batch-wrap">
      <input type="file" id="phBatchInput" accept="image/*" multiple hidden>
      <div class="st-dropzone ph-batch-drop" id="phBatchDrop">
        <div class="ph-empty-icon" style="width:44px;height:44px;">${studioIcon('fileArchive', 20)}</div>
        <div style="font-size:15px;font-weight:600;color:var(--st-ink);">Перетащите от 1 до 30 изображений для пакетного сжатия</div>
        <div style="font-size:12px;color:var(--st-muted);">Автоматическая очистка EXIF/GPS · Конвертация в WebP / JPEG / PNG / ICO 64–256 · Локально в браузере</div>
      </div>

      <div class="ph-batch-controls">
        <label class="ph-batch-field">
          Целевой формат
          <select class="ph-select" id="phBatchFmt">
            <option value="image/webp" selected>WebP (макс. сжатие)</option>
            <option value="image/jpeg">JPEG (универсальный)</option>
            <option value="image/png">PNG (без потерь)</option>
            <option value="ico-64">ICO 64×64 (Фавикон)</option>
            <option value="ico-128">ICO 128×128 (Иконка)</option>
            <option value="ico-256">ICO 256×256 (HD Иконка)</option>
          </select>
        </label>

        <label class="ph-batch-field" style="min-width:146px;">
          <span>Качество: <b id="phBatchQualityVal" style="color:var(--st-accent,#38bdf8);">82%</b></span>
          <input type="range" class="st-range" id="phBatchQuality" min="10" max="100" value="82">
        </label>

        <label class="ph-batch-field">
          Макс. ширина
          <select class="ph-select" id="phBatchMaxW">
            <option value="0" selected>Оригинал</option>
            <option value="1920">1920 px (Full HD)</option>
            <option value="1280">1280 px (HD / Web)</option>
            <option value="512">512 px (Аватар / Стикер)</option>
          </select>
        </label>

        <span class="ph-exif-note">${studioIcon('shieldCheck', 13)}<span>EXIF / GPS очищаются</span></span>

        <span class="ph-spacer"></span>

        <button type="button" class="st-btn st-btn-sm" id="phBtnBatchRun">${studioIcon('zap', 13)}<span>Пересчитать</span></button>
        <button type="button" class="st-btn st-btn-accent st-btn-sm" id="phBtnBatchDlAll" title="Упаковать все готовые файлы в один ZIP-архив">${studioIcon('fileArchive', 13)}<span>Скачать всё (ZIP)</span></button>
        <button type="button" class="st-btn st-btn-ghost st-btn-sm" id="phBtnBatchClear">${studioIcon('trash', 13)}<span>Очистить</span></button>
      </div>

      <div class="ph-batch-table-wrap">
        <table class="ph-batch-table">
          <thead>
            <tr>
              <th style="width:56px;">Превью</th>
              <th>Файл и размер</th>
              <th>Исходный</th>
              <th>Сжатый</th>
              <th>Экономия</th>
              <th style="width:110px;">Действия</th>
            </tr>
          </thead>
          <tbody id="phBatchBody"></tbody>
        </table>
        <div class="ph-batch-summary" id="phBatchSummary">Файлов: 0</div>
      </div>
    </div>
  </section>

  <!-- ═══ TAB 3: PRO PHOTOSHOP (PHOTOPEA PSD/FIG/RAW) ═══ -->
  <section class="ph-panel" id="phPanelPhotopea" role="tabpanel">
    <div class="ph-photopea-host" id="phPhotopeaHost">
      <div class="ph-photopea-state" id="phPhotopeaState" role="status" aria-live="polite">
        <div class="ph-photopea-card">
          <div class="ph-spinner" aria-hidden="true"></div>
          <div class="ph-photopea-title" id="phPhotopeaStateTitle">Загрузка Photopea Pro (PSD / FIG / RAW)...</div>
          <div class="ph-photopea-desc" id="phPhotopeaStateDesc">Если редактор не появляется из-за политики сторонних iframe, откройте Photopea в отдельной вкладке.</div>
          <div class="ph-photopea-actions">
            <a class="st-btn st-btn-accent st-btn-sm" href="https://www.photopea.com" target="_blank" rel="noopener noreferrer">${phSvg(PH_ICO.external, 13)}<span>Открыть Photopea в отдельной вкладке</span></a>
            <button type="button" class="st-btn st-btn-sm" id="phBtnPhotopeaRetry">${studioIcon('rotateCw', 13)}<span>Повторить</span></button>
          </div>
        </div>
      </div>
    </div>
  </section>
</div>
`;
}

export function renderStudioPhotoPage(options?: { publicBaseUrl?: string | null }): string {
  return renderStudioPage({
    activeTool: 'photo',
    title: 'GigaStudio Photo — Lightroom, Слои, Вырезка фона & Pro Photoshop',
    subtitle:
      'Профессиональный браузерный фоторедактор: Lightroom цветокоррекция, RGB гистограмма, слои, умная вырезка фона, кисть цензуры, пакетный конвертер WebP/ICO и Pro Photopea PSD.',
    extraCss: STUDIO_PHOTO_CSS,
    bodyHtml: renderPhotoBodyHtml(),
    clientScript: STUDIO_PHOTO_CLIENT_SCRIPT,
    publicBaseUrl: options?.publicBaseUrl ?? null,
  });
}
