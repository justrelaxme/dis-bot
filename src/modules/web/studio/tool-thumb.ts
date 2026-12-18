/**
 * GigaStudio Thumbnail/Banner Designer + 3D Model Viewer (`/studio/thumb`).
 * Tab 1: Interactive layered thumbnail & banner studio with server-proxied AI generator,
 *        8 instant 1280x720 procedural studio backdrops, rim outlines, 3D-extruded impact text,
 *        graphic stamps, templates, palette extractor, JPEG/WebP/PNG + YouTube <2MB live size check.
 * Tab 2: Lazy-loaded Three.js 0.170.0 `.glb / .gltf / .obj` 3D viewer with lighting presets,
 *        auto-turntable, real poly/mesh readout, and transparent PNG snapshot handoff onto Tab 1.
 */

import { studioIcon } from './studio-icons.js';
import { renderStudioPage } from './studio-shell.js';

const STUDIO_THUMB_EXTRA_HEAD =
  '<link rel="stylesheet" href="/assets/fonts/fonts.css">' +
  '<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/"}}</script>';

const STUDIO_THUMB_CSS = `
.th-app {
  --th-surface-0: #090a0d;
  --th-surface-1: #101217;
  --th-surface-2: #161921;
  --th-surface-3: #1e222d;
  --th-hairline: rgba(255, 255, 255, 0.08);
  --th-hairline-hi: rgba(255, 255, 255, 0.16);
  --th-amber: #f59e0b;
  --th-amber-soft: rgba(245, 158, 11, 0.14);
  --th-amber-border: rgba(245, 158, 11, 0.44);
  --th-ruby: #e11d48;
  --th-ruby-soft: rgba(225, 29, 72, 0.14);
  --st-accent: #f59e0b;
  --st-accent-ink: #140c02;
  --st-accent-soft: rgba(245, 158, 11, 0.15);
  --st-accent-border: rgba(245, 158, 11, 0.46);
  flex: 1 1 auto;
  min-height: 0;
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--th-surface-0);
  color: var(--st-ink);
  user-select: none;
}

.th-app .st-ico {
  flex-shrink: 0;
  display: inline-block;
  vertical-align: middle;
}

/* Move toast to bottom-center above stage HUD so it NEVER covers right inspector */
.st-toast {
  left: 50%;
  right: auto;
  bottom: 62px;
  transform: translate(-50%, 10px);
  max-width: min(420px, calc(100vw - 32px));
  background: #14171f;
  border-color: rgba(255, 255, 255, 0.16);
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.72);
}
.st-toast.show {
  transform: translate(-50%, 0);
}

.th-subbar {
  flex: 0 0 auto;
  min-height: 44px;
  padding: 5px 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  background: var(--th-surface-1);
  border-bottom: 1px solid var(--th-hairline);
}

.th-subbar-l, .th-subbar-r {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.th-main-tabs {
  background: var(--th-surface-0);
  border-color: var(--th-hairline);
}

.th-main-tabs .st-tab {
  height: 29px;
  padding: 0 12px;
  font-size: 12px;
  gap: 6px;
}

.th-main-tabs .st-tab.active {
  background: var(--th-amber-soft);
  border-color: var(--th-amber-border);
  color: #fef3c7;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06);
}

.th-export-group {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 2px 6px;
  border-radius: 6px;
  background: var(--th-surface-0);
  border: 1px solid var(--th-hairline);
}

.th-q-wrap {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 0 2px;
}
.th-q-wrap.is-hidden {
  display: none;
}
.th-q-range {
  width: 62px;
  height: 14px;
}
.th-q-val {
  font-family: var(--st-mono);
  font-size: 10.5px;
  color: var(--st-muted);
  min-width: 28px;
  text-align: right;
}

.th-size-badge {
  font-family: var(--st-mono);
  font-size: 10.5px;
  font-weight: 600;
  padding: 2px 7px;
  border-radius: 4px;
  border: 1px solid var(--th-hairline);
  background: var(--th-surface-2);
  color: var(--st-muted);
  white-space: nowrap;
}
.th-size-badge.is-ok {
  border-color: rgba(34, 197, 94, 0.34);
  background: rgba(34, 197, 94, 0.11);
  color: #86efac;
}
.th-size-badge.is-over {
  border-color: rgba(225, 29, 72, 0.45);
  background: rgba(225, 29, 72, 0.14);
  color: #fda4af;
}

.th-drop-btn {
  background: var(--th-ruby-soft);
  border-color: rgba(225, 29, 72, 0.44);
  color: #fda4af;
  font-weight: 600;
}
.th-drop-btn:hover {
  background: var(--th-ruby);
  border-color: #fb7185;
  color: #ffffff;
}

.th-panel {
  display: none;
  flex: 1 1 auto;
  min-height: 0;
  overflow: hidden;
}
.th-panel.is-active {
  display: flex;
}

/* ── Designer 3-Column Darkroom Grid ── */
.th-designer-grid {
  flex: 1 1 auto;
  min-height: 0;
  width: 100%;
  display: grid;
  grid-template-columns: 292px minmax(0, 1fr) 304px;
  overflow: hidden;
}

.th-pane-left, .th-pane-right {
  min-height: 0;
  display: flex;
  flex-direction: column;
  background: var(--th-surface-1);
  overflow: hidden;
}
.th-pane-left { border-right: 1px solid var(--th-hairline); }
.th-pane-right { border-left: 1px solid var(--th-hairline); }

.th-left-tabs {
  flex: 0 0 auto;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 3px;
  padding: 6px 8px;
  background: var(--th-surface-0);
  border-bottom: 1px solid var(--th-hairline);
}

.th-left-tab {
  height: 28px;
  border-radius: 5px;
  border: 1px solid transparent;
  background: transparent;
  color: #a1abc0;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  white-space: nowrap;
  transition: background 0.12s, color 0.12s, border-color 0.12s;
}
.th-left-tab:hover { color: var(--st-ink); background: rgba(255, 255, 255, 0.04); }
.th-left-tab.active {
  background: var(--th-surface-2);
  border-color: var(--th-amber-border);
  color: #ffffff;
}

.th-scroll {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 10px 10px 36px;
  scroll-padding-bottom: 28px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.th-left-pane {
  display: none;
  flex-direction: column;
  gap: 10px;
}
.th-left-pane.is-active {
  display: flex;
}

.th-block {
  background: var(--th-surface-0);
  border: 1px solid var(--th-hairline);
  border-radius: 6px;
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.th-block-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.07em;
  text-transform: uppercase;
  color: #b4bdd0;
}
.th-app .st-sidebar-head {
  color: #bcc5d6;
}
.th-app .st-label,
.th-app .st-slider-label {
  color: #aeb8cc;
}
.th-block-head-l {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
}

/* ── Presets, Backdrops & Templates ── */
.th-preset-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 5px;
}
.th-preset-btn {
  padding: 6px 8px;
  border-radius: 5px;
  border: 1px solid var(--th-hairline);
  background: var(--th-surface-2);
  color: var(--st-ink);
  text-align: left;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 2px;
  transition: border-color 0.12s, background 0.12s;
}
.th-preset-btn:hover {
  border-color: var(--th-hairline-hi);
  background: var(--th-surface-3);
}
.th-preset-btn.active {
  border-color: var(--th-amber);
  background: var(--th-amber-soft);
}
.th-preset-btn:last-child:nth-child(odd) {
  grid-column: span 2;
}
.th-preset-name {
  font-size: 11.5px;
  font-weight: 600;
  line-height: 1.25;
}
.th-preset-dim {
  font-family: var(--st-mono);
  font-size: 10px;
  color: #9ea8bc;
}

.th-backdrop-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 5px;
}
.th-backdrop-card {
  padding: 5px 6px;
  border-radius: 5px;
  border: 1px solid var(--th-hairline);
  background: var(--th-surface-2);
  color: var(--st-ink);
  text-align: left;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 4px;
  transition: border-color 0.12s, background 0.12s;
}
.th-backdrop-card:hover {
  border-color: var(--th-amber-border);
  background: var(--th-surface-3);
}
.th-backdrop-card.active {
  border-color: var(--th-amber);
  background: var(--th-amber-soft);
}
.th-backdrop-prev {
  height: 22px;
  border-radius: 3px;
  border: 1px solid rgba(255, 255, 255, 0.1);
}
.th-backdrop-name {
  font-size: 10.5px;
  font-weight: 600;
  line-height: 1.2;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.th-tpl-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
  padding-bottom: 4px;
}
.th-tpl-card {
  position: relative;
  padding: 7px;
  border-radius: 5px;
  border: 1px solid var(--th-hairline);
  background: var(--th-surface-2);
  color: var(--st-ink);
  text-align: left;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 5px;
  overflow: hidden;
  transition: border-color 0.14s, background 0.14s;
}
.th-tpl-card:hover {
  border-color: var(--th-amber-border);
  background: var(--th-surface-3);
}
.th-tpl-swatch {
  height: 26px;
  border-radius: 3px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: 'Russo One', sans-serif;
  font-size: 10px;
  letter-spacing: 0.04em;
  color: #ffffff;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.9);
}
.th-tpl-name {
  font-size: 11px;
  font-weight: 600;
  line-height: 1.25;
}

/* ── AI Generator Chips ── */
.th-chip-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.th-chip {
  height: 24px;
  padding: 0 8px;
  border-radius: 4px;
  border: 1px solid var(--th-hairline);
  background: var(--th-surface-2);
  color: #b4bdd0;
  font-size: 11px;
  font-weight: 500;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  transition: border-color 0.12s, background 0.12s, color 0.12s;
}
.th-chip:hover {
  border-color: var(--th-hairline-hi);
  color: var(--st-ink);
}
.th-chip.active {
  background: var(--th-amber-soft);
  border-color: var(--th-amber);
  color: #fef3c7;
}

.th-ai-status {
  font-size: 11px;
  color: var(--st-muted);
  min-height: 16px;
  display: flex;
  align-items: center;
  gap: 6px;
}
.th-spinner {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  border: 2px solid rgba(245, 158, 11, 0.25);
  border-top-color: var(--th-amber);
  animation: thSpin 0.7s linear infinite;
  flex-shrink: 0;
}
@keyframes thSpin { to { transform: rotate(360deg); } }

/* ── Stickers & Cutouts ── */
.th-stamp-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 5px;
}
.th-stamp-btn {
  height: 32px;
  padding: 0 8px;
  border-radius: 5px;
  border: 1px solid var(--th-hairline);
  background: var(--th-surface-2);
  color: var(--st-ink);
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  transition: border-color 0.12s, background 0.12s;
}
.th-stamp-btn:hover {
  border-color: var(--th-amber-border);
  background: var(--th-surface-3);
}

/* ── Color Palette Extractor ── */
.th-palette-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 5px;
}
.th-swatch {
  border-radius: 5px;
  border: 1px solid var(--th-hairline-hi);
  background: var(--th-surface-2);
  padding: 4px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 4px;
  transition: border-color 0.12s;
}
.th-swatch:hover {
  border-color: var(--th-amber);
}
.th-swatch-box {
  height: 24px;
  border-radius: 3px;
  border: 1px solid rgba(0, 0, 0, 0.35);
}
.th-swatch-hex {
  font-family: var(--st-mono);
  font-size: 9.5px;
  color: var(--st-ink);
  text-align: center;
}

/* ── Layer List ── */
.th-layer-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.th-layer-item {
  padding: 5px 7px;
  border-radius: 5px;
  border: 1px solid var(--th-hairline);
  background: var(--th-surface-2);
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  transition: border-color 0.12s, background 0.12s;
}
.th-layer-item:hover { border-color: var(--th-hairline-hi); }
.th-layer-item.active {
  border-color: var(--th-amber);
  background: var(--th-amber-soft);
}
.th-layer-ic {
  width: 22px;
  height: 22px;
  border-radius: 4px;
  background: rgba(0, 0, 0, 0.38);
  color: var(--st-muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.th-layer-item.active .th-layer-ic {
  color: #fde68a;
}
.th-layer-name {
  flex: 1 1 auto;
  min-width: 0;
  font-size: 11.5px;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.th-layer-acts {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  flex-shrink: 0;
}
.th-mini-btn {
  width: 22px;
  height: 22px;
  border: 1px solid transparent;
  border-radius: 4px;
  background: transparent;
  color: var(--st-muted);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.th-mini-btn:hover {
  background: rgba(255, 255, 255, 0.08);
  color: var(--st-ink);
}
.th-mini-btn.off { opacity: 0.36; }

/* ── Center Canvas Stage ── */
.th-stage-wrap {
  position: relative;
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: #08090c;
}

.th-stage {
  flex: 1 1 auto;
  min-height: 0;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  padding: 24px 24px 56px;
}

.th-canvas-shell {
  position: relative;
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.78), 0 0 0 1px rgba(255, 255, 255, 0.14);
  border-radius: 3px;
  overflow: hidden;
  background: #000000;
}

#thMainCanvas {
  display: block;
  touch-action: none;
  cursor: default;
}

.th-stage-drop-overlay {
  position: absolute;
  inset: 12px;
  z-index: 30;
  border-radius: 8px;
  border: 1.5px dashed var(--th-amber);
  background: rgba(9, 10, 14, 0.9);
  backdrop-filter: blur(6px);
  display: none;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  pointer-events: none;
  color: #ffffff;
  font-size: 14px;
  font-weight: 600;
}
.th-stage-wrap.is-drag .th-stage-drop-overlay {
  display: flex;
}

/* ── Inspector Controls ── */
.th-insp-head-l {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.th-color-row {
  display: flex;
  align-items: center;
  gap: 6px;
}
.th-color-input {
  width: 34px;
  height: 28px;
  padding: 2px;
  border-radius: 4px;
  border: 1px solid var(--th-hairline-hi);
  background: var(--th-surface-0);
  cursor: pointer;
  flex-shrink: 0;
}
.th-rim-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  align-items: center;
}
.th-rim-dot {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  border: 2px solid rgba(255, 255, 255, 0.25);
  cursor: pointer;
  transition: transform 0.1s, border-color 0.12s;
}
.th-rim-dot:hover { transform: scale(1.1); border-color: #ffffff; }
.th-rim-dot.active { border-color: #ffffff; box-shadow: 0 0 0 2px var(--th-amber); }

.th-toggle-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
  cursor: pointer;
}
.th-toggle-row input[type="checkbox"] {
  width: 15px;
  height: 15px;
  accent-color: var(--th-amber);
  cursor: pointer;
}

.th-grad-chips {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 4px;
}
.th-grad-chip {
  height: 22px;
  border-radius: 4px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  cursor: pointer;
  font-size: 9.5px;
  font-weight: 700;
  color: #ffffff;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.85);
}
.th-grad-chip.is-dark-ink {
  color: #0c0d11;
  text-shadow: 0 1px 0 rgba(255, 255, 255, 0.35);
}
.th-grad-chip:hover { border-color: #ffffff; }

/* ── Tab 2: 3D Model Viewer ── */
.th-3d-grid {
  flex: 1 1 auto;
  min-height: 0;
  width: 100%;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 312px;
  overflow: hidden;
}

.th-3d-stage {
  position: relative;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  background: radial-gradient(circle at 50% 42%, #181c24 0%, #090b0f 72%);
}
.th-3d-stage.is-transparent-bg {
  background-color: #0e1015;
  background-image:
    linear-gradient(45deg, #171b24 25%, transparent 25%),
    linear-gradient(-45deg, #171b24 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, #171b24 75%),
    linear-gradient(-45deg, transparent 75%, #171b24 75%);
  background-size: 22px 22px;
  background-position: 0 0, 0 11px, 11px -11px, -11px 0;
}

#th3dCanvas {
  width: 100%;
  height: 100%;
  display: block;
  outline: none;
}

.th-3d-loader {
  position: absolute;
  inset: 0;
  z-index: 20;
  background: rgba(9, 10, 14, 0.86);
  backdrop-filter: blur(6px);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  color: var(--st-ink);
  font-size: 13px;
}
.th-3d-loader.hidden { display: none; }

.th-3d-hud-top {
  position: absolute;
  top: 12px;
  left: 12px;
  right: 12px;
  z-index: 12;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  pointer-events: none;
  flex-wrap: wrap;
}
.th-3d-hud-top > * { pointer-events: auto; }

.th-3d-telemetry {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 5px 10px;
  border-radius: 6px;
  background: rgba(14, 16, 22, 0.88);
  border: 1px solid var(--th-hairline-hi);
  backdrop-filter: blur(8px);
  font-family: var(--st-mono);
  font-size: 11px;
  color: #cbd5e1;
}
.th-3d-telemetry b { color: #fbbf24; }

.th-3d-drop-overlay {
  position: absolute;
  inset: 14px;
  z-index: 25;
  border-radius: 8px;
  border: 1.5px dashed var(--th-amber);
  background: rgba(9, 10, 14, 0.9);
  display: none;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  pointer-events: none;
  color: #ffffff;
  font-size: 14px;
  font-weight: 600;
}
.th-3d-stage.is-drag .th-3d-drop-overlay { display: flex; }

.th-3d-stat-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}
.th-3d-stat {
  padding: 7px 8px;
  border-radius: 5px;
  background: var(--th-surface-2);
  border: 1px solid var(--th-hairline);
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.th-3d-stat-k {
  font-size: 10px;
  color: var(--st-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}
.th-3d-stat-v {
  font-family: var(--st-mono);
  font-size: 12.5px;
  font-weight: 700;
  color: var(--st-ink);
}

.th-light-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}

.th-capture-cta {
  width: 100%;
  height: 36px;
  padding: 0 12px;
  font-size: 12.5px;
  font-weight: 700;
  white-space: nowrap;
  background: var(--th-amber);
  border-color: #fbbf24;
  color: #140c02;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.25);
}
.th-capture-cta:hover {
  background: #fbbf24;
  border-color: #fde68a;
  color: #0b0702;
}

/* ── Drop Handoff Modal Preview ── */
.th-handoff-prev {
  width: 100%;
  max-height: 220px;
  object-fit: contain;
  border-radius: 5px;
  border: 1px solid var(--th-hairline-hi);
  background: #08090c;
}

@media (max-width: 1120px) {
  .th-designer-grid {
    grid-template-columns: 260px minmax(0, 1fr) 276px;
  }
}

@media (max-width: 960px) {
  .th-designer-grid, .th-3d-grid {
    display: flex;
    flex-direction: column;
    overflow: visible;
  }
  .th-pane-left, .th-pane-right {
    border-left: 0;
    border-right: 0;
    border-top: 1px solid var(--th-hairline);
    overflow: visible;
  }
  .th-stage-wrap {
    order: -1;
    min-height: 360px;
  }
  .th-3d-stage {
    min-height: 380px;
  }
}
`;

function renderThumbBodyHtml(): string {
  return `<div class="th-app" id="thApp">
  <div class="th-subbar">
    <div class="th-subbar-l">
      <div class="st-tabs th-main-tabs" role="tablist" aria-label="Режимы конструктора">
        <button type="button" class="st-tab active" role="tab" aria-selected="true" data-th-tab="designer" id="thTabBtnDesigner">${studioIcon('image', 14)}<span>Конструктор превью</span></button>
        <button type="button" class="st-tab" role="tab" aria-selected="false" data-th-tab="viewer3d" id="thTabBtn3d">${studioIcon('box3d', 14)}<span>3D-сцена (.glb / .obj)</span></button>
      </div>
      <span class="st-badge st-badge-accent" id="thDimBadge">1280×720 · YouTube</span>
    </div>
    <div class="th-subbar-r">
      <button type="button" class="st-btn st-btn-sm" id="thBtnUndo" title="Отменить (Ctrl+Z)" aria-label="Отменить" disabled>${studioIcon('undo', 14)}</button>
      <button type="button" class="st-btn st-btn-sm" id="thBtnRedo" title="Повторить (Ctrl+Y)" aria-label="Повторить" disabled>${studioIcon('redo', 14)}</button>
      <span class="st-vdiv" aria-hidden="true"></span>
      <div class="th-export-group">
        <select class="st-select" id="thExportFmt" style="width:auto;min-height:24px;padding:1px 7px;font-size:11.5px;border:0;background:transparent" title="Формат экспорта">
          <option value="image/jpeg" selected>JPEG</option>
          <option value="image/png">PNG</option>
          <option value="image/webp">WebP</option>
        </select>
        <div class="th-q-wrap" id="thExportQWrap" title="Качество сжатия JPEG / WebP">
          <input type="range" class="st-range th-q-range" id="thExportQuality" min="0.60" max="0.95" step="0.05" value="0.90" data-default="0.90">
          <span class="th-q-val" id="thExportQVal">90%</span>
        </div>
        <span class="th-size-badge" id="thSizeBadge" title="Размер итогового файла (лимит YouTube — 2 МБ)">—</span>
      </div>
      <button type="button" class="st-btn st-btn-sm" id="thBtnCopy" title="Копировать изображение в буфер">${studioIcon('copy', 13)}<span>Копировать</span></button>
      <button type="button" class="st-btn st-btn-accent st-btn-sm" id="thBtnDownload" title="Скачать готовое изображение">${studioIcon('download', 13)}<span>Скачать</span></button>
      <button type="button" class="st-btn st-btn-sm th-drop-btn" id="thBtnP2pDrop" title="Передать в GigaStudio P2P Drop">${studioIcon('send', 13)}<span>P2P Drop</span></button>
    </div>
  </div>

  <!-- ═══ TAB 1: THUMBNAIL & BANNER DESIGNER ═══ -->
  <section class="th-panel is-active" id="thPanelDesigner" role="tabpanel">
    <div class="th-designer-grid">
      <!-- Left Creation Sidebar -->
      <aside class="th-pane-left" aria-label="Инструменты создания">
        <div class="th-left-tabs" role="tablist">
          <button type="button" class="th-left-tab active" data-left-tab="studio">${studioIcon('sliders', 13)}<span>Холст и фон</span></button>
          <button type="button" class="th-left-tab" data-left-tab="elements">${studioIcon('type', 13)}<span>Элементы</span></button>
          <button type="button" class="th-left-tab" data-left-tab="layers">${studioIcon('layers', 13)}<span>Слои</span></button>
        </div>

        <div class="th-scroll">
          <!-- Left Sub-Tab 1: Canvas Presets, Studio Backdrops, AI Generator, Templates -->
          <div class="th-left-pane is-active" data-left-pane="studio">
            <div class="th-block">
              <div class="th-block-head"><span class="th-block-head-l">${studioIcon('maximize', 13)}<span>Формат холста</span></span><span class="st-mono" id="thAspectLbl">16:9</span></div>
              <div class="th-preset-grid" id="thPresetGrid">
                <button type="button" class="th-preset-btn active" data-preset="yt"><span class="th-preset-name">YouTube Превью</span><span class="th-preset-dim">1280×720</span></button>
                <button type="button" class="th-preset-btn" data-preset="stream"><span class="th-preset-name">Стрим HD</span><span class="th-preset-dim">1920×1080</span></button>
                <button type="button" class="th-preset-btn" data-preset="discord"><span class="th-preset-name">Discord Баннер</span><span class="th-preset-dim">1100×440</span></button>
                <button type="button" class="th-preset-btn" data-preset="shorts"><span class="th-preset-name">Shorts / Reels</span><span class="th-preset-dim">1080×1920</span></button>
                <button type="button" class="th-preset-btn" data-preset="avatar"><span class="th-preset-name">Аватар / Иконка</span><span class="th-preset-dim">512×512</span></button>
              </div>
            </div>

            <div class="th-block">
              <div class="th-block-head"><span class="th-block-head-l">${studioIcon('sun', 13)}<span>Студийные фоны</span></span><span class="st-mono">1280×720</span></div>
              <div class="th-backdrop-grid" id="thBackdropGrid">
                <button type="button" class="th-backdrop-card" data-backdrop="cinema"><div class="th-backdrop-prev" style="background:radial-gradient(circle at 26% 14%,rgba(245,158,11,0.58),#14171f 55%,#07080b)"></div><span class="th-backdrop-name">Кино-прожектор</span></button>
                <button type="button" class="th-backdrop-card" data-backdrop="tokyo"><div class="th-backdrop-prev" style="background:linear-gradient(135deg,#080c17,#e11d48 52%,#f59e0b)"></div><span class="th-backdrop-name">Неон Токио</span></button>
                <button type="button" class="th-backdrop-card" data-backdrop="volcanic"><div class="th-backdrop-prev" style="background:linear-gradient(180deg,#120d0e,#7f1d1d 58%,#ea580c)"></div><span class="th-backdrop-name">Вулканический дым</span></button>
                <button type="button" class="th-backdrop-card" data-backdrop="aurora"><div class="th-backdrop-prev" style="background:linear-gradient(135deg,#060b14,#0f766e 50%,#10b981)"></div><span class="th-backdrop-name">Северное сияние</span></button>
                <button type="button" class="th-backdrop-card" data-backdrop="cybergrid"><div class="th-backdrop-prev" style="background:linear-gradient(180deg,#090c14 45%,#78350f 62%,#0b0d13)"></div><span class="th-backdrop-name">Кибер-сетка</span></button>
                <button type="button" class="th-backdrop-card" data-backdrop="editorial"><div class="th-backdrop-prev" style="background:linear-gradient(135deg,#3b2b20,#78553a 52%,#1c1613)"></div><span class="th-backdrop-name">Тёплый editorial</span></button>
                <button type="button" class="th-backdrop-card" data-backdrop="emerald"><div class="th-backdrop-prev" style="background:linear-gradient(135deg,#041310,#065f46 52%,#34d399)"></div><span class="th-backdrop-name">Изумрудное стекло</span></button>
                <button type="button" class="th-backdrop-card" data-backdrop="comic"><div class="th-backdrop-prev" style="background:linear-gradient(135deg,#7f1d1d,#dc2626 52%,#f59e0b)"></div><span class="th-backdrop-name">Комикс-экшн</span></button>
              </div>
            </div>

            <div class="th-block">
              <div class="th-block-head"><span class="th-block-head-l">${studioIcon('sparkles', 13)}<span>AI Генератор фона</span></span><span class="st-badge st-badge-ok">PROXY</span></div>
              <textarea class="st-textarea" id="thAiPrompt" rows="2" style="min-height:52px;font-size:12px" placeholder="Опишите сцену (например: тёмная кибер-арена, контровой свет, дым)..."></textarea>
              <div class="th-chip-wrap" id="thAiStyles">
                <button type="button" class="th-chip active" data-style="cinematic">Кино</button>
                <button type="button" class="th-chip" data-style="cyberpunk">Киберпанк</button>
                <button type="button" class="th-chip" data-style="arena">Арена</button>
                <button type="button" class="th-chip" data-style="anime">Аниме</button>
                <button type="button" class="th-chip" data-style="editorial">Editorial</button>
                <button type="button" class="th-chip" data-style="comic">Комикс</button>
              </div>
              <div class="st-row">
                <select class="st-select" id="thAiTarget" style="min-height:28px;font-size:11.5px">
                  <option value="bg" selected>Поставить как фон</option>
                  <option value="layer">Добавить как слой</option>
                </select>
                <button type="button" class="st-btn st-btn-sm" id="thAiRandSeed" title="Новый случайный seed" aria-label="Случайный seed">${studioIcon('rotateCw', 13)}</button>
              </div>
              <button type="button" class="st-btn st-btn-accent st-btn-sm st-btn-block" id="thAiGenBtn">${studioIcon('wand', 13)}<span>Сгенерировать фон</span></button>
              <div class="th-ai-status" id="thAiStatus">Серверный AI-прокси с мгновенным локальным fallback</div>
            </div>

            <div class="th-block">
              <div class="th-block-head"><span class="th-block-head-l">${studioIcon('grid', 13)}<span>6 Pro-шаблонов</span></span><span class="st-mono">1-CLICK</span></div>
              <div class="th-tpl-grid" id="thTplGrid">
                <button type="button" class="th-tpl-card" data-tpl="gaming"><div class="th-tpl-swatch" style="background:linear-gradient(135deg,#0f172a,#1d4ed8 55%,#e11d48)">РЕКОРД!</div><span class="th-tpl-name">Гейминг YouTube</span></button>
                <button type="button" class="th-tpl-card" data-tpl="tierlist"><div class="th-tpl-swatch" style="background:linear-gradient(135deg,#1c1917,#dc2626 52%,#f59e0b)">S / A / B</div><span class="th-tpl-name">Тир-лист / Разбор</span></button>
                <button type="button" class="th-tpl-card" data-tpl="stream"><div class="th-tpl-swatch" style="background:linear-gradient(135deg,#141724,#b91c1c 54%,#f59e0b)">LIVE 20:00</div><span class="th-tpl-name">Стрим-анонс</span></button>
                <button type="button" class="th-tpl-card" data-tpl="discord"><div class="th-tpl-swatch" style="background:linear-gradient(135deg,#0b0f19,#1e3a5f 55%,#f59e0b)">GIGA SQUAD</div><span class="th-tpl-name">Discord-баннер</span></button>
                <button type="button" class="th-tpl-card" data-tpl="shorts"><div class="th-tpl-swatch" style="background:linear-gradient(135deg,#18181b,#be123c 55%,#f59e0b)">9:16 СЕКРЕТ</div><span class="th-tpl-name">Shorts-обложка</span></button>
                <button type="button" class="th-tpl-card" data-tpl="meme"><div class="th-tpl-swatch" style="background:linear-gradient(135deg,#27201a,#d97706 60%,#dc2626)">КОГДА...</div><span class="th-tpl-name">Мем-постер</span></button>
              </div>
            </div>
          </div>

          <!-- Left Sub-Tab 2: Cutouts, 3D Text, Graphic Stamps -->
          <div class="th-left-pane" data-left-pane="elements">
            <div class="th-block">
              <div class="th-block-head"><span class="th-block-head-l">${studioIcon('scissors', 13)}<span>Персонаж / PNG-вырезка</span></span><span class="st-mono">Ctrl+V</span></div>
              <input type="file" id="thCutoutFile" accept="image/*" hidden>
              <button type="button" class="st-btn st-btn-accent st-btn-sm st-btn-block" id="thBtnAddCutout">${studioIcon('upload', 13)}<span>Загрузить PNG / фото</span></button>
              <button type="button" class="st-btn st-btn-sm st-btn-block" id="thBtnFrom3d">${studioIcon('box3d', 13)}<span>Снять 3D-модель без фона</span></button>
              <div style="font-size:11px;color:var(--st-muted)">Вставьте картинку из буфера (<b>Ctrl+V</b>) или перетащите файл на холст, затем включите <b>Rim Outline</b> справа.</div>
              <div class="th-chip-wrap" id="thDemoCutouts">
                <button type="button" class="th-chip" data-demo-cutout="trophy">Кубок</button>
                <button type="button" class="th-chip" data-demo-cutout="gamepad">Геймпад</button>
                <button type="button" class="th-chip" data-demo-cutout="crystal">Кристалл</button>
              </div>
            </div>

            <div class="th-block">
              <div class="th-block-head"><span class="th-block-head-l">${studioIcon('type', 13)}<span>3D Impact Заголовки</span></span></div>
              <button type="button" class="st-btn st-btn-sm st-btn-block" id="thBtnAddTitle">${studioIcon('plus', 13)}<span>3D Заголовок</span></button>
              <button type="button" class="st-btn st-btn-sm st-btn-block" id="thBtnAddSubtitle">${studioIcon('subtitles', 13)}<span>Плашка-подзаголовок</span></button>
              <button type="button" class="st-btn st-btn-sm st-btn-block" id="thBtnAddComicText">${studioIcon('zap', 13)}<span>Комикс-надпись</span></button>
            </div>

            <div class="th-block">
              <div class="th-block-head"><span class="th-block-head-l">${studioIcon('sparkles', 13)}<span>Стикеры и штампы</span></span></div>
              <div class="th-stamp-grid" id="thStampButtons">
                <button type="button" class="th-stamp-btn" data-stamp="hit">ХИТ</button>
                <button type="button" class="th-stamp-btn" data-stamp="new">NEW!</button>
                <button type="button" class="th-stamp-btn" data-stamp="top1">TOP 1</button>
                <button type="button" class="th-stamp-btn" data-stamp="100">100%</button>
                <button type="button" class="th-stamp-btn" data-stamp="guide">ГАЙД</button>
                <button type="button" class="th-stamp-btn" data-stamp="arrow">${studioIcon('arrowRight', 13)}<span>Стрелка</span></button>
                <button type="button" class="th-stamp-btn" data-stamp="circle" style="grid-column:span 2">${studioIcon('circleDot', 13)}<span>Акцентный круг-выделение</span></button>
              </div>
            </div>
          </div>

          <!-- Left Sub-Tab 3: Palette Extractor & Layers -->
          <div class="th-left-pane" data-left-pane="layers">
            <div class="th-block">
              <div class="th-block-head"><span class="th-block-head-l">${studioIcon('palette', 13)}<span>Палитра холста</span></span><button type="button" class="st-btn st-btn-sm" id="thBtnExtractPalette" style="height:22px;padding:0 7px;font-size:10.5px">Обновить</button></div>
              <div class="th-palette-grid" id="thPaletteGrid"></div>
              <div style="font-size:10.5px;color:var(--st-muted)">Клик по цвету копирует <b>#HEX</b> и применяет к активному тексту / контуру.</div>
            </div>

            <div class="th-block">
              <div class="th-block-head"><span class="th-block-head-l">${studioIcon('layers', 13)}<span>Слои (<span id="thLayerCount">0</span>)</span></span><button type="button" class="st-btn st-btn-ghost st-btn-sm" id="thBtnClearLayers" style="height:22px;padding:0 6px;font-size:10.5px">Очистить</button></div>
              <div class="th-layer-list" id="thLayerList"></div>
            </div>
          </div>
        </div>
      </aside>

      <!-- Center Interactive Canvas Stage -->
      <main class="th-stage-wrap" id="thStageWrap">
        <div class="th-stage st-stage-checker" id="thStage">
          <div class="th-canvas-shell" id="thCanvasShell">
            <canvas id="thMainCanvas" width="1280" height="720"></canvas>
          </div>
          <div class="th-stage-drop-overlay">
            ${studioIcon('upload', 30)}
            <div>Отпустите PNG / JPG / WebP — добавим вырезку слоем</div>
          </div>
        </div>

        <div class="st-stage-hud">
          <button type="button" class="st-btn st-btn-sm" id="thZoomOut" title="Уменьшить" aria-label="Уменьшить">${studioIcon('minus', 13)}</button>
          <span class="st-mono" id="thZoomVal" style="min-width:44px;text-align:center;font-size:11px">Fit</span>
          <button type="button" class="st-btn st-btn-sm" id="thZoomIn" title="Увеличить" aria-label="Увеличить">${studioIcon('plus', 13)}</button>
          <button type="button" class="st-btn st-btn-sm" id="thZoomFit" title="Вписать в экран">Вписать</button>
          <span class="st-vdiv" aria-hidden="true"></span>
          <button type="button" class="st-btn st-btn-sm" id="thToggleSafeZone" title="Показать безопасные зоны YouTube (таймкод 12:34)">${studioIcon('crop', 13)}<span>Safe Zone</span></button>
          <button type="button" class="st-btn st-btn-sm" id="thSelectBgBtn" title="Настройки фона">${studioIcon('sliders', 13)}<span>Фон</span></button>
        </div>
      </main>

      <!-- Right Contextual Inspector -->
      <aside class="th-pane-right" aria-label="Инспектор свойств">
        <div class="st-sidebar-head">
          <span class="th-insp-head-l" id="thInspTitle">${studioIcon('sliders', 13)}<span>НАСТРОЙКИ ФОНА</span></span>
          <span class="st-badge" id="thInspType">BG</span>
        </div>
        <div class="th-scroll" id="thInspBody"></div>
      </aside>
    </div>
  </section>

  <!-- ═══ TAB 2: 3D MODEL VIEWER (.glb / .gltf / .obj) ═══ -->
  <section class="th-panel" id="thPanel3d" role="tabpanel">
    <div class="th-3d-grid">
      <div class="th-3d-stage" id="th3dStage">
        <canvas id="th3dCanvas"></canvas>

        <div class="th-3d-hud-top">
          <div class="th-3d-telemetry" id="th3dHudBadge">
            <span><b id="th3dHudTris">0</b> tris</span>
            <span>·</span>
            <span><b id="th3dHudMeshes">0</b> meshes</span>
            <span>·</span>
            <span id="th3dHudName">Кибер-Кристалл (Demo)</span>
          </div>
          <div class="st-row">
            <button type="button" class="st-btn st-btn-sm" id="th3dBtnResetCam" title="Сбросить камеру">${studioIcon('maximize', 13)}<span>Камера</span></button>
            <button type="button" class="st-btn st-btn-sm active" id="th3dBtnTurntable" title="Авто-вращение подиума">${studioIcon('rotateCw', 13)}<span>Подиум</span></button>
          </div>
        </div>

        <div class="th-3d-loader" id="th3dLoader">
          <div class="th-spinner" style="width:24px;height:24px;border-width:2.5px"></div>
          <div id="th3dLoaderMsg">Загрузка Three.js WebGL движка...</div>
        </div>

        <div class="th-3d-drop-overlay">
          ${studioIcon('box3d', 32)}
          <div>Отпустите .GLB / .GLTF / .OBJ для просмотра в 3D</div>
        </div>

        <div class="st-stage-hud">
          <span class="st-mono" style="font-size:10.5px;color:var(--st-muted)">ЛКМ — вращать · Колесо — зум · ПКМ — панорама</span>
        </div>
      </div>

      <aside class="th-pane-right" aria-label="Управление 3D-сценой">
        <div class="st-sidebar-head">
          <span class="th-insp-head-l">${studioIcon('box3d', 13)}<span>3D СТУДИЯ</span></span>
          <span class="st-badge st-badge-accent">THREE.JS</span>
        </div>
        <div class="th-scroll">
          <div class="th-block">
            <div class="th-block-head"><span class="th-block-head-l">${studioIcon('camera', 13)}<span>Рендер без фона</span></span><span class="st-badge st-badge-ok">ALPHA PNG</span></div>
            <button type="button" class="st-btn th-capture-cta" id="th3dBtnSnapToThumb" title="Снять прозрачный 3D-рендер (PNG без фона) и добавить на превью">${studioIcon('camera', 14)}<span>На превью</span></button>
            <button type="button" class="st-btn st-btn-sm st-btn-block" id="th3dBtnDownloadPng">${studioIcon('download', 13)}<span>Скачать PNG без фона</span></button>
          </div>

          <div class="th-block">
            <div class="th-block-head"><span class="th-block-head-l">${studioIcon('folder', 13)}<span>Модель (.glb / .gltf / .obj)</span></span></div>
            <input type="file" id="th3dFileInput" accept=".glb,.gltf,.obj" hidden>
            <button type="button" class="st-btn st-btn-accent st-btn-sm st-btn-block" id="th3dBtnUpload">${studioIcon('upload', 13)}<span>Открыть .glb / .gltf / .obj</span></button>
            <div class="st-grid-2">
              <button type="button" class="st-btn st-btn-sm active" data-demo-3d="crystal">Кристалл</button>
              <button type="button" class="st-btn st-btn-sm" data-demo-3d="mecha">Меха-ядро</button>
            </div>
            <div id="th3dAnimWrap" style="display:none">
              <button type="button" class="st-btn st-btn-sm st-btn-block active" id="th3dBtnAnimToggle">${studioIcon('play', 12)}<span>Анимация модели</span></button>
            </div>
          </div>

          <div class="th-block">
            <div class="th-block-head"><span class="th-block-head-l">${studioIcon('sun', 13)}<span>Освещение сцены</span></span></div>
            <div class="th-light-grid" id="th3dLightPresets">
              <button type="button" class="st-btn st-btn-sm active" data-light="studio">Студия</button>
              <button type="button" class="st-btn st-btn-sm" data-light="cyberpunk">Неон</button>
              <button type="button" class="st-btn st-btn-sm" data-light="golden">Золотой час</button>
              <button type="button" class="st-btn st-btn-sm" data-light="wireframe">Wireframe</button>
            </div>
            <div class="st-slider-row">
              <div class="st-slider-head"><span class="st-slider-label">Экспозиция света</span><span class="st-slider-val" id="th3dExpVal">1.15</span></div>
              <input type="range" class="st-range" id="th3dExposure" min="0.4" max="2.4" step="0.05" value="1.15" data-default="1.15">
            </div>
            <div class="st-slider-row">
              <div class="st-slider-head"><span class="st-slider-label">Скорость подиума</span><span class="st-slider-val" id="th3dSpinVal">2.0</span></div>
              <input type="range" class="st-range" id="th3dSpinSpeed" min="0" max="8" step="0.2" value="2.0" data-default="2.0">
            </div>
            <label class="th-toggle-row"><span>Показать сетку пола</span><input type="checkbox" id="th3dShowGrid" checked></label>
            <label class="th-toggle-row"><span>Шахматка прозрачности</span><input type="checkbox" id="th3dTransBg"></label>
          </div>

          <div class="th-block">
            <div class="th-block-head"><span class="th-block-head-l">${studioIcon('cpu', 13)}<span>Геометрия модели</span></span></div>
            <div class="th-3d-stat-grid">
              <div class="th-3d-stat"><span class="th-3d-stat-k">Треугольники</span><span class="th-3d-stat-v" id="th3dStatTris">0</span></div>
              <div class="th-3d-stat"><span class="th-3d-stat-k">Вершины</span><span class="th-3d-stat-v" id="th3dStatVerts">0</span></div>
              <div class="th-3d-stat"><span class="th-3d-stat-k">Меши</span><span class="th-3d-stat-v" id="th3dStatMeshes">0</span></div>
              <div class="th-3d-stat"><span class="th-3d-stat-k">Материалы</span><span class="th-3d-stat-v" id="th3dStatMats">0</span></div>
            </div>
            <div class="st-mono" id="th3dStatBbox" style="font-size:10.5px;color:var(--st-muted)">Габариты: —</div>
          </div>
        </div>
      </aside>
    </div>
  </section>

  <!-- ═══ P2P DROP HANDOFF MODAL ═══ -->
  <div class="st-modal-backdrop" id="thDropModal" role="dialog" aria-modal="true" aria-labelledby="thDropModalTitle">
    <div class="st-modal st-modal-sm">
      <div class="st-modal-head">
        <h2 class="st-modal-title" id="thDropModalTitle" style="display:inline-flex;align-items:center;gap:6px">${studioIcon('send', 15)}<span>Передача в P2P Drop</span></h2>
        <button type="button" class="st-icon-btn" id="thDropModalClose" aria-label="Закрыть">${studioIcon('close', 15)}</button>
      </div>
      <div class="st-modal-body">
        <img id="thDropPreview" class="th-handoff-prev" alt="Превью экспорта">
        <div class="st-between">
          <span class="st-mono" id="thDropFileName" style="font-size:11.5px">gigastudio-thumb.jpg</span>
          <span class="st-badge st-badge-ok" id="thDropFileSize">0 KB</span>
        </div>
        <div style="font-size:12px;color:var(--st-muted)">
          Файл сохранён в STUDIO_HANDOFF и готов к прямой отправке по WebRTC P2P без серверов хранения.
        </div>
        <div class="st-row">
          <input type="text" class="st-input st-mono" id="thDropRoomInput" placeholder="Код комнаты (необяз., напр. DROP-7X4K)" maxlength="24">
        </div>
      </div>
      <div class="st-modal-foot">
        <button type="button" class="st-btn st-btn-sm" id="thDropModalDl">${studioIcon('download', 13)}<span>Скачать</span></button>
        <a class="st-btn st-btn-accent st-btn-sm" id="thDropModalOpen" href="/studio/drop" target="_blank" rel="noopener"><span>Открыть P2P Drop</span>${studioIcon('arrowRight', 13)}</a>
      </div>
    </div>
  </div>
</div>`;
}

export const STUDIO_THUMB_CLIENT_SCRIPT: string = String.raw`(function () {
  'use strict';

  var API = window.STUDIO_API || {
    toast: function () {},
    downloadBlob: function () {},
    fmtBytes: function (b) { return String(b || 0) + ' B'; },
    esc: function (s) {
      return String(s == null ? '' : s)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }
  };

  function toast(msg, kind) {
    if (API && typeof API.toast === 'function') API.toast(msg, kind);
  }
  function esc(s) {
    return API && typeof API.esc === 'function' ? API.esc(s) : String(s || '');
  }
  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }
  function uid(prefix) {
    return (prefix || 'l') + '_' + Math.random().toString(36).slice(2, 9);
  }
  function degToRad(d) { return (d * Math.PI) / 180; }
  function radToDeg(r) { return (r * 180) / Math.PI; }

  // Crisp 1.75px inline SVG icons for dynamically rendered inspector/layer UI
  var SVG_ICONS = {
    type: '<path d="M4 6V4h16v2"/><path d="M12 4v16"/><path d="M8.5 20h7"/>',
    scissors: '<circle cx="6" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><path d="M8.1 7.8 20 19"/><path d="M8.1 16.2 20 5"/>',
    sparkles: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/><path d="M19 3l.7 1.8L21.5 5.5l-1.8.7L19 8l-.7-1.8-1.8-.7 1.8-.7L19 3z"/>',
    wand: '<path d="M15 4V2"/><path d="M15 10V8"/><path d="M12 7h-2"/><path d="M20 7h-2"/><path d="M3 21 14 10"/><path d="M11 7l6 6"/>',
    sliders: '<path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/><circle cx="9" cy="6" r="2" fill="#0d0e12"/><circle cx="15" cy="12" r="2" fill="#0d0e12"/><circle cx="11" cy="18" r="2" fill="#0d0e12"/>',
    upload: '<path d="M12 15V3"/><path d="M7 8l5-5 5 5"/><path d="M4 19h16"/>',
    close: '<path d="M18 6 6 18"/><path d="M6 6l12 12"/>',
    chevUp: '<path d="M6 15l6-6 6 6"/>',
    chevDown: '<path d="M6 9l6 6 6-6"/>',
    eye: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z"/><circle cx="12" cy="12" r="2.8"/>',
    eyeOff: '<path d="M10.6 6.2A10.7 10.7 0 0 1 12 6c6.5 0 10 6 10 6a17.6 17.6 0 0 1-3.1 3.9"/><path d="M6.6 6.6A17.7 17.7 0 0 0 2 12s3.5 6 10 6a10.4 10.4 0 0 0 5.4-1.5"/><path d="M3 3l18 18"/>',
    target: '<circle cx="12" cy="12" r="8"/><path d="M12 2v4"/><path d="M12 18v4"/><path d="M2 12h4"/><path d="M18 12h4"/>',
    flip: '<path d="M12 3v18"/><path d="M8 7 3 12l5 5"/><path d="M16 7l5 5-5 5"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    trash: '<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/>'
  };

  function svgIco(name, size) {
    var s = size || 13;
    return '<svg class="st-ico" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (SVG_ICONS[name] || '') + '</svg>';
  }

  // Deterministic PRNG for procedural studio backdrops
  function mulberry32(seed) {
    var a = (seed >>> 0) || 1;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hashString(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  // ── Canvas Presets ─────────────────────────────────────────────────────────
  var PRESETS = {
    yt: { id: 'yt', name: 'YouTube', aspect: '16:9', w: 1280, h: 720 },
    stream: { id: 'stream', name: 'Стрим HD', aspect: '16:9', w: 1920, h: 1080 },
    discord: { id: 'discord', name: 'Discord', aspect: '5:2', w: 1100, h: 440 },
    shorts: { id: 'shorts', name: 'Shorts', aspect: '9:16', w: 1080, h: 1920 },
    avatar: { id: 'avatar', name: 'Аватар', aspect: '1:1', w: 512, h: 512 }
  };

  var BACKDROP_META = {
    cinema: { name: 'Кино-прожектор' },
    tokyo: { name: 'Неон Токио' },
    volcanic: { name: 'Вулканический дым' },
    aurora: { name: 'Северное сияние' },
    cybergrid: { name: 'Кибер-сетка' },
    editorial: { name: 'Тёплый editorial' },
    emerald: { name: 'Изумрудное стекло' },
    comic: { name: 'Комикс-экшн' }
  };

  var AI_STYLES = {
    cinematic: 'dramatic darkroom cinema studio spotlight, volumetric tungsten haze, high contrast editorial photography, 8k',
    cyberpunk: 'tokyo night rain reflections, subtle amber and crimson rim lights, dark architectural bokeh, ultra sharp',
    arena: 'esports gaming battle stage, volumetric amber and ruby stadium beams, atmospheric smoke, dramatic lighting',
    anime: 'high-budget anime key visual background, crisp cel lighting, atmospheric energy particles, wide shot',
    editorial: 'minimalist warm architectural studio plaster wall, soft golden hour window shadow blinds, film grain',
    comic: 'bold graphic comic book action backdrop, dynamic halftone bands, dramatic red gold sunburst lighting'
  };

  var TEXT_GRADIENTS = [
    { name: 'Золото', c1: '#fef3c7', c2: '#f59e0b', darkText: true },
    { name: 'Сталь', c1: '#f8fafc', c2: '#94a3b8', darkText: true },
    { name: 'Огонь', c1: '#fde047', c2: '#e11d48', darkText: false },
    { name: 'Изумруд', c1: '#a7f3d0', c2: '#10b981', darkText: true },
    { name: 'Рубин', c1: '#fda4af', c2: '#be123c', darkText: false },
    { name: 'Лёд', c1: '#e0f2fe', c2: '#0284c7', darkText: true }
  ];

  var RIM_PRESETS = ['#ffffff', '#f59e0b', '#e11d48', '#38bdf8', '#22c55e', '#e2e8f0'];
  var YT_LIMIT_BYTES = 2 * 1024 * 1024;

  // ── Runtime State ──────────────────────────────────────────────────────────
  var imageStore = {};
  var cutoutCache = {};

  var state = {
    presetId: 'yt',
    width: 1280,
    height: 720,
    bg: {
      mode: 'gradient',
      colorA: '#0b0e14',
      colorB: '#1a1f2c',
      colorC: '#b91c1c',
      angle: 135,
      imageId: null,
      backdropId: null,
      blur: 0,
      brightness: 100,
      contrast: 106,
      vignette: 40,
      fx: 'none'
    },
    layers: [],
    selectedId: null,
    palette: ['#0b0e14', '#1e293b', '#e11d48', '#f59e0b', '#cbd5e1', '#ffffff']
  };

  var undoStack = [];
  var redoStack = [];
  var MAX_HISTORY = 35;

  var viewState = {
    zoomMode: 'fit',
    zoom: 1,
    showSafeZone: false,
    snapX: false,
    snapY: false
  };

  var activeMainTab = 'designer';
  var selectedAiStyle = 'cinematic';
  var aiSeed = Math.floor(Math.random() * 999999) + 1;
  var aiGenerating = false;
  var sizeMeasureTimer = null;
  var sizeMeasureSeq = 0;

  // ── DOM Elements ───────────────────────────────────────────────────────────
  var canvas = document.getElementById('thMainCanvas');
  var ctx = canvas ? canvas.getContext('2d') : null;
  var stageEl = document.getElementById('thStage');
  var stageWrapEl = document.getElementById('thStageWrap');
  var dimBadgeEl = document.getElementById('thDimBadge');
  var aspectLblEl = document.getElementById('thAspectLbl');
  var zoomValEl = document.getElementById('thZoomVal');
  var btnUndo = document.getElementById('thBtnUndo');
  var btnRedo = document.getElementById('thBtnRedo');
  var inspTitleEl = document.getElementById('thInspTitle');
  var inspTypeEl = document.getElementById('thInspType');
  var inspBodyEl = document.getElementById('thInspBody');
  var layerListEl = document.getElementById('thLayerList');
  var layerCountEl = document.getElementById('thLayerCount');
  var paletteGridEl = document.getElementById('thPaletteGrid');
  var exportFmtEl = document.getElementById('thExportFmt');
  var exportQWrapEl = document.getElementById('thExportQWrap');
  var exportQualityEl = document.getElementById('thExportQuality');
  var exportQValEl = document.getElementById('thExportQVal');
  var sizeBadgeEl = document.getElementById('thSizeBadge');

  // ── History Helpers ────────────────────────────────────────────────────────
  function snapshotState() {
    return JSON.stringify({
      presetId: state.presetId,
      width: state.width,
      height: state.height,
      bg: state.bg,
      layers: state.layers,
      selectedId: state.selectedId
    });
  }

  function pushHistory() {
    var snap = snapshotState();
    if (undoStack.length && undoStack[undoStack.length - 1] === snap) return;
    undoStack.push(snap);
    if (undoStack.length > MAX_HISTORY) undoStack.shift();
    redoStack = [];
    updateHistoryButtons();
  }

  function restoreSnapshot(snap) {
    try {
      var parsed = JSON.parse(snap);
      state.presetId = parsed.presetId || 'yt';
      state.width = parsed.width || 1280;
      state.height = parsed.height || 720;
      state.bg = parsed.bg;
      state.layers = parsed.layers || [];
      state.selectedId = parsed.selectedId || null;
      syncCanvasSize(false);
      syncPresetButtons();
      syncBackdropButtons();
      renderLayerList();
      renderInspector();
      renderCanvas();
      scheduleSizeCheck();
    } catch (_e) {
      // ignore corrupted history entry
    }
  }

  function undo() {
    if (undoStack.length <= 1) return;
    var current = undoStack.pop();
    redoStack.push(current);
    restoreSnapshot(undoStack[undoStack.length - 1]);
    updateHistoryButtons();
  }

  function redo() {
    if (!redoStack.length) return;
    var next = redoStack.pop();
    undoStack.push(next);
    restoreSnapshot(next);
    updateHistoryButtons();
  }

  function updateHistoryButtons() {
    if (btnUndo) btnUndo.disabled = undoStack.length <= 1;
    if (btnRedo) btnRedo.disabled = redoStack.length === 0;
  }

  // ── Image Registration & 8 Procedural 1280x720 Studio Backdrops ────────────
  function registerImage(img, name) {
    var id = uid('img');
    imageStore[id] = {
      id: id,
      img: img,
      width: img.naturalWidth || img.width || 512,
      height: img.naturalHeight || img.height || 512,
      name: name || 'Изображение'
    };
    return id;
  }

  function drawRoundRect(g, x, y, w, h, r) {
    var rad = Math.min(r || 0, Math.abs(w) * 0.5, Math.abs(h) * 0.5);
    g.beginPath();
    if (typeof g.roundRect === 'function') {
      g.roundRect(x, y, w, h, rad);
      return;
    }
    g.moveTo(x + rad, y);
    g.arcTo(x + w, y, x + w, y + h, rad);
    g.arcTo(x + w, y + h, x, y + h, rad);
    g.arcTo(x, y + h, x, y, rad);
    g.arcTo(x, y, x + w, y, rad);
    g.closePath();
  }

  function drawStarPath(g, cx, cy, spikes, outerR, innerR) {
    var rot = -Math.PI / 2;
    var step = Math.PI / spikes;
    g.beginPath();
    for (var i = 0; i < spikes * 2; i++) {
      var r = i % 2 === 0 ? outerR : innerR;
      var px = cx + Math.cos(rot + i * step) * r;
      var py = cy + Math.sin(rot + i * step) * r;
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.closePath();
  }

  function renderProceduralBackdropCanvas(kind, seedVal) {
    var W = 1280;
    var H = 720;
    var c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    var g = c.getContext('2d');
    if (!g) return c;
    var rand = mulberry32(seedVal || 4219);

    if (kind === 'cinema') {
      // 1. Кино-прожектор: volumetric darkroom spotlight & studio floor
      var bgC = g.createRadialGradient(W * 0.34, H * 0.2, 30, W * 0.5, H * 0.52, W * 0.85);
      bgC.addColorStop(0, '#222630');
      bgC.addColorStop(0.45, '#11141c');
      bgC.addColorStop(1, '#06070a');
      g.fillStyle = bgC;
      g.fillRect(0, 0, W, H);

      // Studio floor cyclorama seam
      var floorG = g.createLinearGradient(0, H * 0.68, 0, H);
      floorG.addColorStop(0, 'rgba(245, 158, 11, 0.04)');
      floorG.addColorStop(0.25, 'rgba(255, 255, 255, 0.03)');
      floorG.addColorStop(1, 'rgba(0, 0, 0, 0.72)');
      g.fillStyle = floorG;
      g.fillRect(0, H * 0.68, W, H * 0.32);

      // Volumetric spotlight cone
      var lampX = W * (0.2 + rand() * 0.14);
      g.save();
      g.globalCompositeOperation = 'screen';
      for (var b = 0; b < 3; b++) {
        var coneG = g.createLinearGradient(lampX, -40, lampX + 260 + b * 90, H * 0.95);
        coneG.addColorStop(0, b === 0 ? 'rgba(254, 243, 199, 0.36)' : 'rgba(245, 158, 11, 0.16)');
        coneG.addColorStop(0.55, 'rgba(245, 158, 11, 0.09)');
        coneG.addColorStop(1, 'rgba(245, 158, 11, 0)');
        g.fillStyle = coneG;
        g.beginPath();
        g.moveTo(lampX - 24 - b * 14, -20);
        g.lineTo(lampX + 46 + b * 18, -20);
        g.lineTo(lampX + 560 + b * 150, H + 30);
        g.lineTo(lampX - 180 - b * 90, H + 30);
        g.closePath();
        g.fill();
      }
      // Subtle floor pool reflection
      var poolG = g.createRadialGradient(lampX + 210, H * 0.84, 15, lampX + 210, H * 0.84, 340);
      poolG.addColorStop(0, 'rgba(251, 191, 36, 0.24)');
      poolG.addColorStop(0.5, 'rgba(245, 158, 11, 0.08)');
      poolG.addColorStop(1, 'rgba(0, 0, 0, 0)');
      g.fillStyle = poolG;
      g.fillRect(0, H * 0.62, W, H * 0.38);

      // Subtle ruby rim backlight on far right
      var rimG = g.createRadialGradient(W * 0.92, H * 0.38, 10, W * 0.92, H * 0.38, 380);
      rimG.addColorStop(0, 'rgba(225, 29, 72, 0.22)');
      rimG.addColorStop(1, 'rgba(225, 29, 72, 0)');
      g.fillStyle = rimG;
      g.fillRect(0, 0, W, H);
      g.restore();

      // Atmospheric light dust motes inside beam
      for (var d = 0; d < 95; d++) {
        var dx = lampX - 80 + rand() * 760;
        var dy = rand() * H * 0.88;
        var dr = 0.8 + rand() * 2.2;
        g.fillStyle = 'rgba(254, 243, 199,' + (0.06 + rand() * 0.24).toFixed(3) + ')';
        g.beginPath();
        g.arc(dx, dy, dr, 0, Math.PI * 2);
        g.fill();
      }
    } else if (kind === 'tokyo') {
      // 2. Неон Токио: midnight rainy reflections & bokeh
      var skyT = g.createLinearGradient(0, 0, 0, H);
      skyT.addColorStop(0, '#06080f');
      skyT.addColorStop(0.55, '#111626');
      skyT.addColorStop(0.66, '#1a1120');
      skyT.addColorStop(1, '#07080d');
      g.fillStyle = skyT;
      g.fillRect(0, 0, W, H);

      // Distant city silhouette blocks
      g.fillStyle = '#090b12';
      var bx = 0;
      while (bx < W) {
        var bw = 38 + Math.floor(rand() * 74);
        var bh = 110 + Math.floor(rand() * 240);
        g.fillRect(bx, H * 0.64 - bh, bw - 3, bh + 12);
        // Tiny warm/amber window specks
        for (var wy = H * 0.62 - bh + 14; wy < H * 0.62; wy += 16) {
          for (var wx = bx + 8; wx < bx + bw - 12; wx += 12) {
            if (rand() > 0.62) {
              g.fillStyle = rand() > 0.35 ? 'rgba(251, 191, 36, 0.32)' : 'rgba(244, 63, 94, 0.34)';
              g.fillRect(wx, wy, 5, 7);
            }
          }
        }
        g.fillStyle = '#090b12';
        bx += bw;
      }

      // Glowing horizon mist
      g.save();
      g.globalCompositeOperation = 'screen';
      var hGlow1 = g.createRadialGradient(W * 0.28, H * 0.62, 20, W * 0.28, H * 0.62, 420);
      hGlow1.addColorStop(0, 'rgba(225, 29, 72, 0.55)');
      hGlow1.addColorStop(1, 'rgba(225, 29, 72, 0)');
      g.fillStyle = hGlow1;
      g.fillRect(0, 0, W, H);

      var hGlow2 = g.createRadialGradient(W * 0.76, H * 0.58, 20, W * 0.76, H * 0.58, 440);
      hGlow2.addColorStop(0, 'rgba(14, 165, 233, 0.42)');
      hGlow2.addColorStop(1, 'rgba(14, 165, 233, 0)');
      g.fillStyle = hGlow2;
      g.fillRect(0, 0, W, H);

      var hGlow3 = g.createRadialGradient(W * 0.52, H * 0.64, 10, W * 0.52, H * 0.64, 300);
      hGlow3.addColorStop(0, 'rgba(245, 158, 11, 0.36)');
      hGlow3.addColorStop(1, 'rgba(245, 158, 11, 0)');
      g.fillStyle = hGlow3;
      g.fillRect(0, 0, W, H);

      // Wet street vertical reflection streaks
      var streakCols = ['rgba(244,63,94,', 'rgba(245,158,11,', 'rgba(56,189,248,', 'rgba(255,255,255,'];
      for (var st = 0; st < 70; st++) {
        var sx = rand() * W;
        var sy = H * 0.64 + rand() * 36;
        var sh = 50 + rand() * 210;
        var sw = 2 + rand() * 14;
        var colBase = streakCols[Math.floor(rand() * streakCols.length)];
        var sg = g.createLinearGradient(0, sy, 0, sy + sh);
        sg.addColorStop(0, colBase + (0.14 + rand() * 0.25).toFixed(2) + ')');
        sg.addColorStop(1, colBase + '0)');
        g.fillStyle = sg;
        g.fillRect(sx, sy, sw, sh);
      }

      // Soft cinematic bokeh circles
      for (var bk = 0; bk < 38; bk++) {
        var bkx = rand() * W;
        var bky = H * 0.14 + rand() * H * 0.58;
        var bkr = 10 + rand() * 44;
        var bCol = streakCols[Math.floor(rand() * streakCols.length)];
        var bgk = g.createRadialGradient(bkx, bky, bkr * 0.2, bkx, bky, bkr);
        bgk.addColorStop(0, bCol + '0.16)');
        bgk.addColorStop(0.8, bCol + '0.09)');
        bgk.addColorStop(1, bCol + '0)');
        g.fillStyle = bgk;
        g.beginPath();
        g.arc(bkx, bky, bkr, 0, Math.PI * 2);
        g.fill();
      }
      g.restore();
    } else if (kind === 'volcanic') {
      // 3. Вулканический дым: obsidian basalt, crimson ember clouds & drifting sparks
      var vBg = g.createLinearGradient(0, 0, 0, H);
      vBg.addColorStop(0, '#080708');
      vBg.addColorStop(0.52, '#170d0e');
      vBg.addColorStop(1, '#2b0d09');
      g.fillStyle = vBg;
      g.fillRect(0, 0, W, H);

      // Molten floor glow
      g.save();
      g.globalCompositeOperation = 'screen';
      var magma = g.createRadialGradient(W * 0.5, H * 1.05, 40, W * 0.5, H * 0.95, W * 0.72);
      magma.addColorStop(0, 'rgba(251, 146, 60, 0.78)');
      magma.addColorStop(0.32, 'rgba(220, 38, 38, 0.45)');
      magma.addColorStop(0.7, 'rgba(127, 29, 29, 0.16)');
      magma.addColorStop(1, 'rgba(0, 0, 0, 0)');
      g.fillStyle = magma;
      g.fillRect(0, 0, W, H);
      g.restore();

      // Layered smoke plumes
      for (var sm = 0; sm < 28; sm++) {
        var smx = rand() * W;
        var smy = H * 0.12 + rand() * H * 0.82;
        var smr = 120 + rand() * 240;
        var warm = smy > H * 0.52;
        var smG = g.createRadialGradient(smx, smy, smr * 0.1, smx, smy, smr);
        smG.addColorStop(0, warm ? 'rgba(180, 48, 22, 0.18)' : 'rgba(28, 24, 28, 0.48)');
        smG.addColorStop(0.6, warm ? 'rgba(80, 20, 16, 0.1)' : 'rgba(15, 13, 16, 0.24)');
        smG.addColorStop(1, 'rgba(0, 0, 0, 0)');
        g.fillStyle = smG;
        g.beginPath();
        g.arc(smx, smy, smr, 0, Math.PI * 2);
        g.fill();
      }

      // Glowing drifting embers
      g.save();
      g.globalCompositeOperation = 'lighter';
      for (var em = 0; em < 110; em++) {
        var ex = rand() * W;
        var ey = rand() * H;
        var er = 0.9 + rand() * 3.1;
        var bright = rand() > 0.4;
        g.fillStyle = bright ? 'rgba(254, 215, 170, 0.85)' : 'rgba(249, 115, 22, 0.75)';
        g.beginPath();
        g.ellipse(ex, ey, er * 1.9, er * 0.75, -0.45 + rand() * 0.3, 0, Math.PI * 2);
        g.fill();
      }
      g.restore();
    } else if (kind === 'aurora') {
      // 4. Северное сияние: deep polar slate sky, crisp stars & layered emerald/teal ribbons
      var aSky = g.createLinearGradient(0, 0, 0, H);
      aSky.addColorStop(0, '#04070e');
      aSky.addColorStop(0.58, '#091522');
      aSky.addColorStop(1, '#07131a');
      g.fillStyle = aSky;
      g.fillRect(0, 0, W, H);

      // Starfield
      for (var sr = 0; sr < 150; sr++) {
        var srx = rand() * W;
        var sry = rand() * H * 0.76;
        var srr = 0.5 + rand() * 1.5;
        g.fillStyle = 'rgba(226, 232, 240,' + (0.18 + rand() * 0.62).toFixed(2) + ')';
        g.beginPath();
        g.arc(srx, sry, srr, 0, Math.PI * 2);
        g.fill();
      }

      // Flowing aurora vertical curtains
      g.save();
      g.globalCompositeOperation = 'screen';
      var bands = [
        { y0: H * 0.36, amp: 85, freq: 2.1, col1: 'rgba(16, 185, 129, 0.44)', col2: 'rgba(20, 184, 166, 0.14)', h: 250 },
        { y0: H * 0.28, amp: 65, freq: 2.8, col1: 'rgba(52, 211, 153, 0.32)', col2: 'rgba(56, 189, 248, 0.12)', h: 220 },
        { y0: H * 0.44, amp: 55, freq: 1.7, col1: 'rgba(245, 158, 11, 0.16)', col2: 'rgba(16, 185, 129, 0.08)', h: 190 }
      ];
      var phase = rand() * Math.PI * 2;
      for (var bi = 0; bi < bands.length; bi++) {
        var bd = bands[bi];
        for (var x = 0; x < W; x += 6) {
          var t = x / W;
          var waveY = bd.y0 + Math.sin(t * Math.PI * bd.freq + phase + bi) * bd.amp + Math.cos(t * 9 + bi) * 18;
          var rayH = bd.h * (0.65 + 0.35 * Math.sin(t * 14 + bi * 2));
          var ag = g.createLinearGradient(0, waveY - rayH, 0, waveY + 40);
          ag.addColorStop(0, 'rgba(0,0,0,0)');
          ag.addColorStop(0.45, bd.col2);
          ag.addColorStop(0.82, bd.col1);
          ag.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = ag;
          g.fillRect(x, waveY - rayH, 8, rayH + 40);
        }
      }
      g.restore();

      // Low horizon ridge silhouette
      g.fillStyle = '#05080f';
      g.beginPath();
      g.moveTo(0, H);
      for (var mx = 0; mx <= W; mx += 64) {
        var mh = H * 0.84 - Math.sin(mx * 0.006 + phase) * 34 - Math.cos(mx * 0.017) * 16;
        g.lineTo(mx, mh);
      }
      g.lineTo(W, H);
      g.closePath();
      g.fill();
    } else if (kind === 'cybergrid') {
      // 5. Кибер-сетка: precision darkroom perspective grid & amber horizon
      var horizonY = Math.round(H * 0.56);
      var cgSky = g.createLinearGradient(0, 0, 0, horizonY);
      cgSky.addColorStop(0, '#07090e');
      cgSky.addColorStop(0.75, '#111521');
      cgSky.addColorStop(1, '#261712');
      g.fillStyle = cgSky;
      g.fillRect(0, 0, W, horizonY);

      var cgFloor = g.createLinearGradient(0, horizonY, 0, H);
      cgFloor.addColorStop(0, '#181113');
      cgFloor.addColorStop(0.35, '#0c0e14');
      cgFloor.addColorStop(1, '#050609');
      g.fillStyle = cgFloor;
      g.fillRect(0, horizonY, W, H - horizonY);

      // Architectural sunset disc / glow
      g.save();
      g.globalCompositeOperation = 'screen';
      var disc = g.createRadialGradient(W * 0.5, horizonY, 10, W * 0.5, horizonY, 360);
      disc.addColorStop(0, 'rgba(245, 158, 11, 0.55)');
      disc.addColorStop(0.45, 'rgba(225, 29, 72, 0.24)');
      disc.addColorStop(1, 'rgba(0, 0, 0, 0)');
      g.fillStyle = disc;
      g.fillRect(0, 0, W, H);
      g.restore();

      // Horizon hairline
      g.strokeStyle = 'rgba(251, 191, 36, 0.65)';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(0, horizonY);
      g.lineTo(W, horizonY);
      g.stroke();

      // Perspective radiating grid lines
      g.save();
      g.beginPath();
      g.rect(0, horizonY, W, H - horizonY);
      g.clip();
      var vpX = W * 0.5;
      for (var gx = -16; gx <= 16; gx++) {
        var bottomX = vpX + gx * 128;
        g.strokeStyle = gx === 0 ? 'rgba(251, 191, 36, 0.42)' : 'rgba(245, 158, 11, 0.22)';
        g.lineWidth = gx % 4 === 0 ? 1.6 : 1;
        g.beginPath();
        g.moveTo(vpX + gx * 14, horizonY);
        g.lineTo(bottomX, H + 40);
        g.stroke();
      }
      // Horizontal depth lines (quadratic spacing)
      for (var row = 1; row <= 18; row++) {
        var t2 = row / 18;
        var py = horizonY + Math.pow(t2, 2.05) * (H - horizonY);
        g.strokeStyle = 'rgba(245, 158, 11,' + (0.12 + t2 * 0.28).toFixed(2) + ')';
        g.lineWidth = 1 + t2 * 0.8;
        g.beginPath();
        g.moveTo(0, py);
        g.lineTo(W, py);
        g.stroke();
      }
      g.restore();

      // Subtle architectural vertical light pillars in sky
      for (var pil = 0; pil < 7; pil++) {
        var px = W * (0.1 + pil * 0.13 + (rand() - 0.5) * 0.04);
        var pw = 24 + rand() * 54;
        var pg = g.createLinearGradient(0, 0, 0, horizonY);
        pg.addColorStop(0, 'rgba(255,255,255,0)');
        pg.addColorStop(1, 'rgba(245, 158, 11, 0.07)');
        g.fillStyle = pg;
        g.fillRect(px, 0, pw, horizonY);
      }
    } else if (kind === 'editorial') {
      // 6. Тёплый editorial: architectural plaster & sunlit window blind shadows
      var edBg = g.createLinearGradient(0, 0, W, H);
      edBg.addColorStop(0, '#36271d');
      edBg.addColorStop(0.52, '#211914');
      edBg.addColorStop(1, '#110d0b');
      g.fillStyle = edBg;
      g.fillRect(0, 0, W, H);

      // Warm golden-hour key light from upper right
      var keyL = g.createRadialGradient(W * 0.78, H * 0.22, 30, W * 0.72, H * 0.34, W * 0.76);
      keyL.addColorStop(0, 'rgba(253, 224, 171, 0.42)');
      keyL.addColorStop(0.45, 'rgba(217, 119, 6, 0.16)');
      keyL.addColorStop(1, 'rgba(0, 0, 0, 0)');
      g.fillStyle = keyL;
      g.fillRect(0, 0, W, H);

      // Angled window blind shadow bands
      g.save();
      g.translate(W * 0.5, H * 0.5);
      g.rotate(-0.34);
      for (var bl = -8; bl <= 8; bl++) {
        var by = bl * 92;
        var shG = g.createLinearGradient(0, by, 0, by + 48);
        shG.addColorStop(0, 'rgba(8, 6, 5, 0)');
        shG.addColorStop(0.2, 'rgba(8, 6, 5, 0.36)');
        shG.addColorStop(0.8, 'rgba(8, 6, 5, 0.36)');
        shG.addColorStop(1, 'rgba(8, 6, 5, 0)');
        g.fillStyle = shG;
        g.fillRect(-W, by, W * 2, 48);
      }
      g.restore();

      // Subtle architectural frame hairlines + warm grain
      g.strokeStyle = 'rgba(253, 230, 138, 0.12)';
      g.lineWidth = 1.5;
      g.strokeRect(36, 36, W - 72, H - 72);
      for (var gr = 0; gr < 420; gr++) {
        g.fillStyle = rand() > 0.5 ? 'rgba(255,244,224,0.04)' : 'rgba(0,0,0,0.08)';
        g.fillRect(rand() * W, rand() * H, 2, 2);
      }
    } else if (kind === 'emerald') {
      // 7. Изумрудное стекло: refractive jade prism facets & specular edges
      var emBg = g.createLinearGradient(0, 0, W, H);
      emBg.addColorStop(0, '#04110f');
      emBg.addColorStop(0.48, '#082821');
      emBg.addColorStop(1, '#040a09');
      g.fillStyle = emBg;
      g.fillRect(0, 0, W, H);

      // Deep emerald caustic glow
      g.save();
      g.globalCompositeOperation = 'screen';
      var eGlow = g.createRadialGradient(W * 0.62, H * 0.42, 30, W * 0.62, H * 0.42, 540);
      eGlow.addColorStop(0, 'rgba(16, 185, 129, 0.44)');
      eGlow.addColorStop(0.55, 'rgba(6, 95, 70, 0.22)');
      eGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      g.fillStyle = eGlow;
      g.fillRect(0, 0, W, H);
      g.restore();

      // Overlapping glass prism planes
      for (var pr = 0; pr < 12; pr++) {
        var px1 = -120 + pr * 135 + (rand() - 0.5) * 40;
        var tilt = 160 + rand() * 140;
        var pw1 = 110 + rand() * 150;
        var pGrad = g.createLinearGradient(px1, 0, px1 + pw1 + tilt, H);
        pGrad.addColorStop(0, 'rgba(167, 243, 208,' + (0.04 + rand() * 0.09).toFixed(3) + ')');
        pGrad.addColorStop(0.5, 'rgba(16, 185, 129,' + (0.08 + rand() * 0.1).toFixed(3) + ')');
        pGrad.addColorStop(1, 'rgba(4, 24, 20, 0.04)');
        g.fillStyle = pGrad;
        g.beginPath();
        g.moveTo(px1, -20);
        g.lineTo(px1 + pw1, -20);
        g.lineTo(px1 + pw1 - tilt, H + 20);
        g.lineTo(px1 - tilt, H + 20);
        g.closePath();
        g.fill();

        g.strokeStyle = 'rgba(167, 243, 208,' + (0.08 + rand() * 0.16).toFixed(3) + ')';
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(px1, -20);
        g.lineTo(px1 - tilt, H + 20);
        g.stroke();
      }
    } else {
      // 8. Комикс-экшн: high-impact crimson/gold radial wedges & halftone corners
      var cmBg = g.createRadialGradient(W * 0.5, H * 0.5, 40, W * 0.5, H * 0.5, W * 0.72);
      cmBg.addColorStop(0, '#f59e0b');
      cmBg.addColorStop(0.36, '#dc2626');
      cmBg.addColorStop(0.78, '#7f1d1d');
      cmBg.addColorStop(1, '#1a090c');
      g.fillStyle = cmBg;
      g.fillRect(0, 0, W, H);

      // Bold graphic sunburst rays
      g.save();
      g.translate(W * 0.5, H * 0.5);
      var wedgeCount = 24;
      var maxRad = Math.hypot(W, H) * 0.7;
      for (var wIdx = 0; wIdx < wedgeCount; wIdx++) {
        var wa0 = (wIdx / wedgeCount) * Math.PI * 2;
        var wa1 = wa0 + (Math.PI / wedgeCount) * (wIdx % 2 === 0 ? 0.85 : 0.45);
        g.fillStyle = wIdx % 2 === 0 ? 'rgba(254, 240, 138, 0.16)' : 'rgba(12, 6, 8, 0.24)';
        g.beginPath();
        g.moveTo(0, 0);
        g.arc(0, 0, maxRad, wa0, wa1);
        g.closePath();
        g.fill();
      }
      g.restore();

      // Halftone dot gradient along outer perimeter
      g.fillStyle = 'rgba(14, 7, 10, 0.42)';
      var stepH = 22;
      for (var hy = stepH / 2; hy < H; hy += stepH) {
        for (var hx = stepH / 2; hx < W; hx += stepH) {
          var distN = Math.hypot((hx - W * 0.5) / (W * 0.5), (hy - H * 0.5) / (H * 0.5));
          if (distN > 0.56) {
            var rDot = clamp((distN - 0.56) * 11, 1.5, 8.5);
            g.beginPath();
            g.arc(hx, hy, rDot, 0, Math.PI * 2);
            g.fill();
          }
        }
      }
    }

    // Subtle universal darkroom frame polish
    var edgeV = g.createRadialGradient(W * 0.5, H * 0.5, W * 0.26, W * 0.5, H * 0.5, W * 0.66);
    edgeV.addColorStop(0, 'rgba(0, 0, 0, 0)');
    edgeV.addColorStop(1, 'rgba(0, 0, 0, 0.34)');
    g.fillStyle = edgeV;
    g.fillRect(0, 0, W, H);

    return c;
  }

  function applyProceduralBackdrop(kind, customSeed, silentToast) {
    var meta = BACKDROP_META[kind] || BACKDROP_META.cinema;
    var usedSeed = customSeed != null ? customSeed : (aiSeed + hashString(kind));
    var c = renderProceduralBackdropCanvas(kind, usedSeed);
    var imgId = registerImage(c, 'Фон: ' + meta.name);
    state.bg.imageId = imgId;
    state.bg.backdropId = kind;
    state.bg.fx = 'none';
    pushHistory();
    syncBackdropButtons();
    renderAll();
    extractPaletteFromCanvas(true);
    if (!silentToast) {
      toast('Студийный фон установлен: ' + meta.name, 'ok');
    }
  }

  function syncBackdropButtons() {
    document.querySelectorAll('#thBackdropGrid [data-backdrop]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-backdrop') === state.bg.backdropId);
    });
  }

  function pickBackdropForPrompt(prompt, styleId) {
    var p = String(prompt || '').toLowerCase();
    if (/токио|tokyo|город|улиц|дожд|неон|neon|cyber/.test(p)) return 'tokyo';
    if (/огон|вулкан|дым|лав|взрыв|fire|lava|smoke|flame/.test(p)) return 'volcanic';
    if (/север|сиян|космос|ноч|aurora|star|space/.test(p)) return 'aurora';
    if (/сетк|кибер|матриц|grid|synth|retro/.test(p)) return 'cybergrid';
    if (/тёпл|тепл|интерьер|минимал|warm|paper|editorial|wood/.test(p)) return 'editorial';
    if (/изумруд|стекл|зелен|кристалл|emerald|glass|jade/.test(p)) return 'emerald';
    if (/комикс|экшн|поп|comic|burst|action/.test(p)) return 'comic';
    var styleMap = {
      cinematic: 'cinema',
      cyberpunk: 'tokyo',
      arena: 'volcanic',
      anime: 'aurora',
      editorial: 'editorial',
      comic: 'comic'
    };
    return styleMap[styleId] || 'cinema';
  }

  function createDemoCutoutCanvas(kind) {
    var c = document.createElement('canvas');
    c.width = 480;
    c.height = 480;
    var g = c.getContext('2d');
    if (!g) return c;
    g.clearRect(0, 0, 480, 480);

    if (kind === 'trophy') {
      var grad = g.createLinearGradient(120, 60, 360, 400);
      grad.addColorStop(0, '#fef08a');
      grad.addColorStop(0.5, '#f59e0b');
      grad.addColorStop(1, '#b45309');
      g.beginPath();
      g.arc(135, 175, 58, Math.PI * 0.5, Math.PI * 1.5);
      g.strokeStyle = '#f59e0b';
      g.lineWidth = 22;
      g.stroke();
      g.beginPath();
      g.arc(345, 175, 58, -Math.PI * 0.5, Math.PI * 0.5);
      g.stroke();
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(130, 86);
      g.lineTo(350, 86);
      g.quadraticCurveTo(344, 250, 240, 276);
      g.quadraticCurveTo(136, 250, 130, 86);
      g.closePath();
      g.fill();
      g.strokeStyle = '#fef9c3';
      g.lineWidth = 6;
      g.stroke();
      g.fillStyle = '#d97706';
      g.fillRect(218, 272, 44, 72);
      g.fillStyle = '#1e293b';
      drawRoundRect(g, 142, 342, 196, 66, 14);
      g.fill();
      g.strokeStyle = '#fbbf24';
      g.lineWidth = 5;
      g.stroke();
      g.fillStyle = '#ffffff';
      drawStarPath(g, 240, 170, 5, 36, 16);
      g.fill();
    } else if (kind === 'gamepad') {
      var gpGrad = g.createLinearGradient(60, 110, 420, 360);
      gpGrad.addColorStop(0, '#334155');
      gpGrad.addColorStop(0.5, '#0f172a');
      gpGrad.addColorStop(1, '#1e293b');
      g.fillStyle = gpGrad;
      g.beginPath();
      g.moveTo(132, 140);
      g.lineTo(348, 140);
      g.quadraticCurveTo(428, 152, 434, 272);
      g.quadraticCurveTo(436, 364, 364, 358);
      g.quadraticCurveTo(318, 352, 294, 292);
      g.lineTo(186, 292);
      g.quadraticCurveTo(162, 352, 116, 358);
      g.quadraticCurveTo(44, 364, 46, 272);
      g.quadraticCurveTo(52, 152, 132, 140);
      g.closePath();
      g.fill();
      g.strokeStyle = '#f59e0b';
      g.lineWidth = 8;
      g.stroke();
      g.fillStyle = '#e2e8f0';
      g.fillRect(126, 196, 24, 70);
      g.fillRect(103, 219, 70, 24);
      var btns = [
        { x: 344, y: 194, c: '#22c55e' },
        { x: 376, y: 226, c: '#e11d48' },
        { x: 344, y: 258, c: '#38bdf8' },
        { x: 312, y: 226, c: '#f59e0b' }
      ];
      btns.forEach(function (b) {
        g.beginPath();
        g.arc(b.x, b.y, 15, 0, Math.PI * 2);
        g.fillStyle = b.c;
        g.fill();
      });
      g.fillStyle = '#f59e0b';
      g.fillRect(204, 178, 72, 12);
    } else {
      var cGrad = g.createLinearGradient(110, 40, 370, 440);
      cGrad.addColorStop(0, '#fef3c7');
      cGrad.addColorStop(0.45, '#f59e0b');
      cGrad.addColorStop(0.85, '#b91c1c');
      cGrad.addColorStop(1, '#450a0a');
      g.fillStyle = cGrad;
      g.beginPath();
      g.moveTo(240, 34);
      g.lineTo(392, 166);
      g.lineTo(324, 434);
      g.lineTo(156, 434);
      g.lineTo(88, 166);
      g.closePath();
      g.fill();
      g.fillStyle = 'rgba(255,255,255,0.28)';
      g.beginPath();
      g.moveTo(240, 34);
      g.lineTo(312, 178);
      g.lineTo(240, 434);
      g.lineTo(168, 178);
      g.closePath();
      g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.75)';
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(240, 34);
      g.lineTo(392, 166);
      g.lineTo(324, 434);
      g.lineTo(156, 434);
      g.lineTo(88, 166);
      g.closePath();
      g.stroke();
    }
    return c;
  }

  function addDemoCutout(kind, opts) {
    var c = createDemoCutoutCanvas(kind);
    var names = { trophy: 'Кубок', gamepad: 'Геймпад', crystal: 'Кристалл' };
    var id = registerImage(c, names[kind] || 'Стикер');
    var merged = Object.assign({ rimEnabled: true, rimColor: '#f59e0b', rimWidth: 12 }, opts || {});
    return addCutoutLayer(id, names[kind] || 'Вырезка', merged);
  }

  // ── Layer Factories ────────────────────────────────────────────────────────
  function getSelectedLayer() {
    if (!state.selectedId) return null;
    for (var i = 0; i < state.layers.length; i++) {
      if (state.layers[i].id === state.selectedId) return state.layers[i];
    }
    return null;
  }

  function addTextLayer(opts) {
    var o = opts || {};
    var layer = {
      id: uid('txt'),
      type: 'text',
      name: o.name || '3D Заголовок',
      visible: true,
      locked: false,
      x: o.x != null ? o.x : Math.round(state.width * 0.5),
      y: o.y != null ? o.y : Math.round(state.height * 0.5),
      scale: o.scale != null ? o.scale : 1,
      rotation: o.rotation != null ? o.rotation : -4,
      opacity: o.opacity != null ? o.opacity : 1,
      flipX: false,
      text: o.text || 'НОВЫЙ\nРЕКОРД!',
      fontFamily: o.fontFamily || 'Russo One',
      fontSize: o.fontSize || Math.round(Math.min(state.width, state.height) * 0.145),
      lineHeight: o.lineHeight || 1.04,
      letterSpacing: o.letterSpacing || 1,
      align: o.align || 'center',
      uppercase: o.uppercase !== false,
      useGradient: o.useGradient !== false,
      fillColor: o.fillColor || '#fef3c7',
      fillColor2: o.fillColor2 || '#f59e0b',
      strokeWidth: o.strokeWidth != null ? o.strokeWidth : 14,
      strokeColor: o.strokeColor || '#090b10',
      extrudeDepth: o.extrudeDepth != null ? o.extrudeDepth : 12,
      extrudeColor: o.extrudeColor || '#000000',
      shadowBlur: o.shadowBlur != null ? o.shadowBlur : 24,
      skewX: o.skewX != null ? o.skewX : -10,
      skewY: o.skewY != null ? o.skewY : 0,
      plateEnabled: !!o.plateEnabled,
      plateColor: o.plateColor || '#e11d48',
      platePadX: o.platePadX != null ? o.platePadX : 28,
      platePadY: o.platePadY != null ? o.platePadY : 14
    };
    state.layers.push(layer);
    state.selectedId = layer.id;
    if (!o.silent) {
      pushHistory();
      renderAll();
    }
    return layer;
  }

  function addCutoutLayer(imageId, name, opts) {
    var rec = imageStore[imageId];
    if (!rec) return null;
    var o = opts || {};
    var maxDim = Math.min(state.width * 0.65, state.height * 0.78);
    var fitScale = Math.min(maxDim / Math.max(1, rec.width), maxDim / Math.max(1, rec.height), 1.4);
    var layer = {
      id: uid('cut'),
      type: 'cutout',
      name: name || rec.name || 'Вырезка PNG',
      visible: true,
      locked: false,
      x: o.x != null ? o.x : Math.round(state.width * 0.72),
      y: o.y != null ? o.y : Math.round(state.height * 0.54),
      scale: o.scale != null ? o.scale : Number(fitScale.toFixed(3)),
      rotation: o.rotation != null ? o.rotation : 0,
      opacity: o.opacity != null ? o.opacity : 1,
      flipX: !!o.flipX,
      imageId: imageId,
      rimEnabled: o.rimEnabled !== undefined ? !!o.rimEnabled : true,
      rimColor: o.rimColor || '#ffffff',
      rimWidth: o.rimWidth != null ? o.rimWidth : 12,
      rimGlow: o.rimGlow != null ? o.rimGlow : 22,
      shadowEnabled: o.shadowEnabled !== undefined ? !!o.shadowEnabled : true,
      shadowBlur: o.shadowBlur != null ? o.shadowBlur : 28,
      shadowX: o.shadowX != null ? o.shadowX : 0,
      shadowY: o.shadowY != null ? o.shadowY : 14,
      brightness: o.brightness != null ? o.brightness : 104,
      contrast: o.contrast != null ? o.contrast : 106,
      saturate: o.saturate != null ? o.saturate : 108
    };
    state.layers.push(layer);
    state.selectedId = layer.id;
    if (!o.silent) {
      pushHistory();
      renderAll();
    }
    return layer;
  }

  function addStampLayer(kind, opts) {
    var o = opts || {};
    var defs = {
      hit: { name: 'Штамп: ХИТ', label: 'ХИТ', color1: '#e11d48', color2: '#f97316', stroke: '#ffffff', w: 220, h: 88, rot: -10 },
      new: { name: 'Штамп: NEW!', label: 'NEW!', color1: '#10b981', color2: '#0284c7', stroke: '#05140c', w: 210, h: 90, rot: 8 },
      top1: { name: 'Штамп: TOP 1', label: 'TOP 1', color1: '#f59e0b', color2: '#ea580c', stroke: '#1c0f02', w: 244, h: 92, rot: -6 },
      '100': { name: 'Штамп: 100%', label: '100%', color1: '#e11d48', color2: '#f59e0b', stroke: '#0b0c0f', w: 210, h: 100, rot: -8 },
      guide: { name: 'Штамп: ГАЙД', label: 'ГАЙД', color1: '#0284c7', color2: '#1d4ed8', stroke: '#ffffff', w: 236, h: 88, rot: -4 },
      arrow: { name: 'Стрелка', label: '', color1: '#e11d48', color2: '#f97316', stroke: '#ffffff', w: 260, h: 170, rot: -8 },
      circle: { name: 'Круг-выделение', label: '', color1: '#e11d48', color2: '#f59e0b', stroke: '#ffffff', w: 220, h: 220, rot: 0 }
    };
    var d = defs[kind] || defs.hit;
    var baseScale = clamp(Math.min(state.width, state.height) / 720, 0.55, 1.5);
    var layer = {
      id: uid('stp'),
      type: 'stamp',
      stampKind: kind || 'hit',
      name: o.name || d.name,
      visible: true,
      locked: false,
      x: o.x != null ? o.x : Math.round(state.width * 0.5),
      y: o.y != null ? o.y : Math.round(state.height * 0.25),
      scale: o.scale != null ? o.scale : Number(baseScale.toFixed(2)),
      rotation: o.rotation != null ? o.rotation : d.rot,
      opacity: o.opacity != null ? o.opacity : 1,
      flipX: !!o.flipX,
      flipY: !!o.flipY,
      label: o.label != null ? o.label : d.label,
      color1: o.color1 || d.color1,
      color2: o.color2 || d.color2,
      strokeColor: o.strokeColor || d.stroke,
      strokeWidth: o.strokeWidth != null ? o.strokeWidth : 7,
      glow: o.glow != null ? o.glow : 16,
      baseW: d.w,
      baseH: d.h
    };
    state.layers.push(layer);
    state.selectedId = layer.id;
    if (!o.silent) {
      pushHistory();
      renderAll();
    }
    return layer;
  }

  // ── Cutout Rim Outline Offscreen Cache ─────────────────────────────────────
  function getRenderedCutout(layer) {
    var rec = imageStore[layer.imageId];
    if (!rec || !rec.img) return null;
    var rimW = layer.rimEnabled ? clamp(Number(layer.rimWidth) || 0, 0, 44) : 0;
    var rimGlow = layer.rimEnabled ? clamp(Number(layer.rimGlow) || 0, 0, 60) : 0;
    var shBlur = layer.shadowEnabled ? clamp(Number(layer.shadowBlur) || 0, 0, 64) : 0;
    var shX = layer.shadowEnabled ? Number(layer.shadowX) || 0 : 0;
    var shY = layer.shadowEnabled ? Number(layer.shadowY) || 0 : 0;

    var key = [
      layer.imageId,
      layer.rimEnabled ? 1 : 0,
      layer.rimColor,
      rimW,
      rimGlow,
      layer.shadowEnabled ? 1 : 0,
      shBlur,
      shX,
      shY,
      layer.brightness,
      layer.contrast,
      layer.saturate
    ].join('|');

    if (cutoutCache[layer.id] && cutoutCache[layer.id].key === key) {
      return cutoutCache[layer.id];
    }

    var maxEdge = 1100;
    var srcW = rec.width;
    var srcH = rec.height;
    var down = Math.min(1, maxEdge / Math.max(srcW, srcH));
    var w = Math.max(1, Math.round(srcW * down));
    var h = Math.max(1, Math.round(srcH * down));
    var pad = Math.ceil(rimW + Math.max(rimGlow, shBlur) + Math.max(Math.abs(shX), Math.abs(shY)) + 16);

    var out = document.createElement('canvas');
    out.width = w + pad * 2;
    out.height = h + pad * 2;
    var g = out.getContext('2d');
    if (!g) return null;

    var sil = null;
    if (layer.rimEnabled || layer.shadowEnabled) {
      sil = document.createElement('canvas');
      sil.width = w;
      sil.height = h;
      var sg = sil.getContext('2d');
      if (sg) {
        sg.drawImage(rec.img, 0, 0, w, h);
        sg.globalCompositeOperation = 'source-in';
        sg.fillStyle = layer.rimEnabled ? (layer.rimColor || '#ffffff') : '#000000';
        sg.fillRect(0, 0, w, h);
      }
    }

    if (layer.shadowEnabled && sil) {
      g.save();
      g.shadowColor = 'rgba(0, 0, 0, 0.82)';
      g.shadowBlur = shBlur;
      g.shadowOffsetX = shX;
      g.shadowOffsetY = shY;
      g.drawImage(sil, pad, pad);
      g.restore();
    }

    if (layer.rimEnabled && sil && rimW > 0) {
      g.save();
      if (rimGlow > 0) {
        g.shadowColor = layer.rimColor || '#ffffff';
        g.shadowBlur = rimGlow;
      }
      var rings = rimW > 12 ? [rimW * 0.55, rimW] : [rimW];
      for (var rIdx = 0; rIdx < rings.length; rIdx++) {
        var rad = rings[rIdx];
        var steps = rad > 16 ? 28 : 20;
        for (var s = 0; s < steps; s++) {
          var a = (s / steps) * Math.PI * 2;
          g.drawImage(sil, pad + Math.cos(a) * rad, pad + Math.sin(a) * rad);
        }
      }
      g.restore();
    }

    g.save();
    g.filter = 'brightness(' + (layer.brightness || 100) + '%) contrast(' + (layer.contrast || 100) + '%) saturate(' + (layer.saturate || 100) + '%)';
    g.drawImage(rec.img, pad, pad, w, h);
    g.restore();

    var entry = { key: key, canvas: out, w: srcW, h: srcH, padX: pad / down, padY: pad / down };
    cutoutCache[layer.id] = entry;
    return entry;
  }

  // ── Layer Bounding Box Measurement ─────────────────────────────────────────
  function measureTextLayer(g, layer) {
    var raw = String(layer.text || '');
    var lines = (layer.uppercase ? raw.toUpperCase() : raw).split(/\r?\n/);
    if (!lines.length) lines = [' '];
    var fs = Math.max(16, Number(layer.fontSize) || 80);
    var lh = fs * (Number(layer.lineHeight) || 1.05);
    g.save();
    g.font = '900 ' + fs + 'px "' + (layer.fontFamily || 'Russo One') + '", Impact, sans-serif';
    var maxW = 60;
    var ls = Number(layer.letterSpacing) || 0;
    for (var i = 0; i < lines.length; i++) {
      var lineW = g.measureText(lines[i]).width + Math.max(0, lines[i].length - 1) * ls;
      if (lineW > maxW) maxW = lineW;
    }
    g.restore();
    var padX = layer.plateEnabled ? (Number(layer.platePadX) || 24) : 14;
    var padY = layer.plateEnabled ? (Number(layer.platePadY) || 14) : 10;
    var totalH = Math.max(lh, lines.length * lh);
    return {
      lines: lines,
      fs: fs,
      lh: lh,
      w: maxW + padX * 2 + (Number(layer.strokeWidth) || 0),
      h: totalH + padY * 2 + (Number(layer.strokeWidth) || 0)
    };
  }

  function getLayerLocalBox(layer) {
    if (layer.type === 'text') {
      var m = measureTextLayer(ctx, layer);
      return { w: m.w, h: m.h };
    }
    if (layer.type === 'cutout') {
      var rec = imageStore[layer.imageId];
      if (!rec) return { w: 200, h: 200 };
      return { w: rec.width, h: rec.height };
    }
    if (layer.type === 'stamp') {
      return { w: layer.baseW || 220, h: layer.baseH || 96 };
    }
    return { w: 160, h: 160 };
  }

  // ── Canvas Rendering Pipeline ──────────────────────────────────────────────
  function drawBackground(g, W, H) {
    var bg = state.bg;
    g.save();

    if (bg.mode === 'solid') {
      g.fillStyle = bg.colorA || '#0f172a';
      g.fillRect(0, 0, W, H);
    } else if (bg.mode === 'radial') {
      var rg = g.createRadialGradient(W * 0.5, H * 0.45, Math.min(W, H) * 0.05, W * 0.5, H * 0.5, Math.max(W, H) * 0.78);
      rg.addColorStop(0, bg.colorC || '#e11d48');
      rg.addColorStop(0.48, bg.colorB || '#1e2433');
      rg.addColorStop(1, bg.colorA || '#090b10');
      g.fillStyle = rg;
      g.fillRect(0, 0, W, H);
    } else {
      var rad = degToRad(Number(bg.angle) || 135);
      var diag = Math.hypot(W, H) * 0.52;
      var cx = W * 0.5;
      var cy = H * 0.5;
      var lg = g.createLinearGradient(
        cx - Math.cos(rad) * diag,
        cy - Math.sin(rad) * diag,
        cx + Math.cos(rad) * diag,
        cy + Math.sin(rad) * diag
      );
      lg.addColorStop(0, bg.colorA || '#0b0e14');
      lg.addColorStop(0.54, bg.colorB || '#1a1f2c');
      lg.addColorStop(1, bg.colorC || '#b91c1c');
      g.fillStyle = lg;
      g.fillRect(0, 0, W, H);
    }

    if (bg.imageId && imageStore[bg.imageId]) {
      var rec = imageStore[bg.imageId];
      var sc = Math.max(W / rec.width, H / rec.height);
      var dw = rec.width * sc;
      var dh = rec.height * sc;
      var dx = (W - dw) * 0.5;
      var dy = (H - dh) * 0.5;
      g.save();
      var filters = [];
      if (bg.blur > 0) filters.push('blur(' + bg.blur + 'px)');
      if (bg.brightness !== 100) filters.push('brightness(' + bg.brightness + '%)');
      if (bg.contrast !== 100) filters.push('contrast(' + bg.contrast + '%)');
      if (filters.length) g.filter = filters.join(' ');
      g.drawImage(rec.img, dx, dy, dw, dh);
      g.restore();
    }

    if (bg.fx === 'burst') {
      g.save();
      g.translate(W * 0.5, H * 0.5);
      var rays = 20;
      var maxR = Math.hypot(W, H) * 0.65;
      g.fillStyle = 'rgba(255, 255, 255, 0.05)';
      for (var r = 0; r < rays; r++) {
        var a0 = (r / rays) * Math.PI * 2;
        var a1 = a0 + (Math.PI / rays) * 0.72;
        g.beginPath();
        g.moveTo(0, 0);
        g.arc(0, 0, maxR, a0, a1);
        g.closePath();
        g.fill();
      }
      g.restore();
    } else if (bg.fx === 'grid') {
      g.save();
      g.strokeStyle = 'rgba(245, 158, 11, 0.14)';
      g.lineWidth = 1.5;
      var step = Math.max(32, Math.round(Math.min(W, H) / 14));
      for (var gx = 0; gx < W; gx += step) {
        g.beginPath(); g.moveTo(gx, 0); g.lineTo(gx, H); g.stroke();
      }
      for (var gy = 0; gy < H; gy += step) {
        g.beginPath(); g.moveTo(0, gy); g.lineTo(W, gy); g.stroke();
      }
      g.restore();
    } else if (bg.fx === 'speed') {
      g.save();
      g.translate(W * 0.5, H * 0.5);
      g.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      for (var sp = 0; sp < 48; sp++) {
        var sa = (sp / 48) * Math.PI * 2;
        var rInner = Math.min(W, H) * (0.34 + (sp % 3) * 0.06);
        var rOuter = Math.hypot(W, H) * 0.65;
        g.lineWidth = (sp % 4 === 0) ? 4 : 2;
        g.beginPath();
        g.moveTo(Math.cos(sa) * rInner, Math.sin(sa) * rInner);
        g.lineTo(Math.cos(sa) * rOuter, Math.sin(sa) * rOuter);
        g.stroke();
      }
      g.restore();
    } else if (bg.fx === 'halftone') {
      g.save();
      g.fillStyle = 'rgba(255, 255, 255, 0.08)';
      var hs = Math.max(18, Math.round(Math.min(W, H) / 30));
      for (var hy = hs / 2; hy < H; hy += hs) {
        for (var hx = hs / 2; hx < W; hx += hs) {
          var dist = Math.hypot(hx - W * 0.5, hy - H * 0.5) / (Math.hypot(W, H) * 0.5);
          var dotR = clamp(dist * (hs * 0.32), 1.5, hs * 0.34);
          g.beginPath();
          g.arc(hx, hy, dotR, 0, Math.PI * 2);
          g.fill();
        }
      }
      g.restore();
    }

    var vig = clamp(Number(bg.vignette) || 0, 0, 100) / 100;
    if (vig > 0.01) {
      var vg = g.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.22, W * 0.5, H * 0.5, Math.hypot(W, H) * 0.56);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, 'rgba(0,0,0,' + (vig * 0.85).toFixed(3) + ')');
      g.fillStyle = vg;
      g.fillRect(0, 0, W, H);
    }

    g.restore();
  }

  function drawSpacedText(g, text, x, y, letterSpacing, mode) {
    if (!letterSpacing) {
      if (mode === 'stroke') g.strokeText(text, x, y);
      else g.fillText(text, x, y);
      return;
    }
    var chars = Array.from(text);
    var totalW = g.measureText(text).width + Math.max(0, chars.length - 1) * letterSpacing;
    var startX = x;
    if (g.textAlign === 'center') startX = x - totalW * 0.5;
    else if (g.textAlign === 'right') startX = x - totalW;

    var savedAlign = g.textAlign;
    g.textAlign = 'left';
    var cursor = startX;
    for (var i = 0; i < chars.length; i++) {
      var ch = chars[i];
      if (mode === 'stroke') g.strokeText(ch, cursor, y);
      else g.fillText(ch, cursor, y);
      cursor += g.measureText(ch).width + letterSpacing;
    }
    g.textAlign = savedAlign;
  }

  function drawTextLayer(g, layer) {
    var m = measureTextLayer(g, layer);
    var fs = m.fs;
    var lh = m.lh;
    var lines = m.lines;
    var ls = Number(layer.letterSpacing) || 0;

    g.save();
    var skewXRad = Math.tan(degToRad(Number(layer.skewX) || 0));
    var skewYRad = Math.tan(degToRad(Number(layer.skewY) || 0));
    g.transform(1, skewYRad, skewXRad, 1, 0, 0);

    if (layer.plateEnabled) {
      g.save();
      g.shadowColor = 'rgba(0,0,0,0.55)';
      g.shadowBlur = 18;
      g.shadowOffsetY = 8;
      g.fillStyle = layer.plateColor || '#e11d48';
      drawRoundRect(g, -m.w * 0.5, -m.h * 0.5, m.w, m.h, 14);
      g.fill();
      g.lineWidth = 4;
      g.strokeStyle = 'rgba(255,255,255,0.28)';
      g.stroke();
      g.restore();
    }

    g.font = '900 ' + fs + 'px "' + (layer.fontFamily || 'Russo One') + '", Impact, sans-serif';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.miterLimit = 2;

    var align = layer.align || 'center';
    g.textAlign = align;
    var textX = align === 'left' ? -m.w * 0.5 + 20 : (align === 'right' ? m.w * 0.5 - 20 : 0);
    var startY = -((lines.length - 1) * lh) * 0.5;
    var depth = clamp(Math.round(Number(layer.extrudeDepth) || 0), 0, 28);
    var sw = clamp(Number(layer.strokeWidth) || 0, 0, 32);

    if (layer.shadowBlur > 0) {
      g.save();
      g.shadowColor = 'rgba(0, 0, 0, 0.85)';
      g.shadowBlur = layer.shadowBlur;
      g.shadowOffsetX = depth * 0.65;
      g.shadowOffsetY = depth + 8;
      g.fillStyle = layer.extrudeColor || '#000000';
      for (var si = 0; si < lines.length; si++) {
        drawSpacedText(g, lines[si], textX, startY + si * lh, ls, 'fill');
      }
      g.restore();
    }

    if (depth > 0) {
      g.fillStyle = layer.extrudeColor || '#000000';
      g.strokeStyle = layer.extrudeColor || '#000000';
      g.lineWidth = sw;
      for (var d = depth; d >= 1; d--) {
        var ox = d * 0.48;
        var oy = d;
        for (var di = 0; di < lines.length; di++) {
          if (sw > 0) drawSpacedText(g, lines[di], textX + ox, startY + di * lh + oy, ls, 'stroke');
          drawSpacedText(g, lines[di], textX + ox, startY + di * lh + oy, ls, 'fill');
        }
      }
    }

    if (sw > 0) {
      g.strokeStyle = layer.strokeColor || '#090b10';
      g.lineWidth = sw;
      for (var ki = 0; ki < lines.length; ki++) {
        drawSpacedText(g, lines[ki], textX, startY + ki * lh, ls, 'stroke');
      }
    }

    for (var fi = 0; fi < lines.length; fi++) {
      var ly = startY + fi * lh;
      if (layer.useGradient) {
        var tg = g.createLinearGradient(0, ly - fs * 0.52, 0, ly + fs * 0.52);
        tg.addColorStop(0, layer.fillColor || '#fef3c7');
        tg.addColorStop(1, layer.fillColor2 || '#f59e0b');
        g.fillStyle = tg;
      } else {
        g.fillStyle = layer.fillColor || '#ffffff';
      }
      drawSpacedText(g, lines[fi], textX, ly, ls, 'fill');
    }

    g.restore();
  }

  function drawCutoutLayer(g, layer) {
    var cached = getRenderedCutout(layer);
    if (!cached) return;
    g.drawImage(
      cached.canvas,
      -cached.w * 0.5 - cached.padX,
      -cached.h * 0.5 - cached.padY,
      cached.w + cached.padX * 2,
      cached.h + cached.padY * 2
    );
  }

  function drawStampLayer(g, layer) {
    var w = layer.baseW || 220;
    var h = layer.baseH || 96;
    var kind = layer.stampKind || 'hit';
    var glow = clamp(Number(layer.glow) || 0, 0, 48);
    var sw = clamp(Number(layer.strokeWidth) || 6, 0, 20);

    g.save();
    if (layer.flipY) g.scale(1, -1);

    if (kind === 'arrow') {
      g.save();
      if (glow > 0) {
        g.shadowColor = layer.color1 || '#e11d48';
        g.shadowBlur = glow;
      }
      g.beginPath();
      g.moveTo(-w * 0.44, h * 0.32);
      g.quadraticCurveTo(-w * 0.1, -h * 0.48, w * 0.24, -h * 0.08);
      g.lineTo(w * 0.14, -h * 0.34);
      g.lineTo(w * 0.45, h * 0.1);
      g.lineTo(w * 0.04, h * 0.28);
      g.lineTo(w * 0.18, h * 0.06);
      g.quadraticCurveTo(-w * 0.12, -h * 0.18, -w * 0.38, h * 0.42);
      g.closePath();

      if (sw > 0) {
        g.lineJoin = 'round';
        g.lineWidth = sw * 1.8;
        g.strokeStyle = layer.strokeColor || '#ffffff';
        g.stroke();
      }
      var ag = g.createLinearGradient(-w * 0.4, -h * 0.3, w * 0.4, h * 0.3);
      ag.addColorStop(0, layer.color2 || '#f97316');
      ag.addColorStop(1, layer.color1 || '#e11d48');
      g.fillStyle = ag;
      g.fill();
      g.restore();
      g.restore();
      return;
    }

    if (kind === 'circle') {
      var rad = Math.min(w, h) * 0.44;
      g.save();
      if (glow > 0) {
        g.shadowColor = layer.color1 || '#e11d48';
        g.shadowBlur = glow * 1.4;
      }
      g.beginPath();
      g.arc(0, 0, rad, 0, Math.PI * 2);
      g.lineWidth = Math.max(8, sw * 2.1);
      g.strokeStyle = layer.color1 || '#e11d48';
      g.stroke();

      g.shadowBlur = 0;
      g.beginPath();
      g.arc(0, 0, rad, 0, Math.PI * 2);
      g.lineWidth = Math.max(3, sw * 0.65);
      g.strokeStyle = layer.strokeColor || '#ffffff';
      g.stroke();
      g.restore();
      g.restore();
      return;
    }

    g.save();
    if (glow > 0) {
      g.shadowColor = layer.color1 || '#e11d48';
      g.shadowBlur = glow;
    }
    var bgGrad = g.createLinearGradient(-w * 0.5, -h * 0.5, w * 0.5, h * 0.5);
    bgGrad.addColorStop(0, layer.color1 || '#e11d48');
    bgGrad.addColorStop(1, layer.color2 || '#f97316');

    if (kind === 'new') {
      var spikes = 16;
      g.beginPath();
      for (var i = 0; i < spikes * 2; i++) {
        var rX = i % 2 === 0 ? w * 0.54 : w * 0.42;
        var rY = i % 2 === 0 ? h * 0.62 : h * 0.46;
        var ang = (i / (spikes * 2)) * Math.PI * 2;
        var px = Math.cos(ang) * rX;
        var py = Math.sin(ang) * rY;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.closePath();
      g.fillStyle = bgGrad;
      g.fill();
      if (sw > 0) {
        g.lineWidth = sw;
        g.strokeStyle = layer.strokeColor || '#ffffff';
        g.stroke();
      }
    } else if (kind === '100') {
      g.font = '900 72px "Russo One", Impact, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineJoin = 'round';
      if (sw > 0) {
        g.lineWidth = sw * 2;
        g.strokeStyle = layer.strokeColor || '#0b0c0f';
        g.strokeText(layer.label || '100%', 0, -10);
      }
      g.fillStyle = bgGrad;
      g.fillText(layer.label || '100%', 0, -10);
      g.fillStyle = layer.color1 || '#e11d48';
      g.fillRect(-w * 0.36, 26, w * 0.72, 9);
      g.fillStyle = layer.color2 || '#f59e0b';
      g.fillRect(-w * 0.28, 39, w * 0.56, 7);
      g.restore();
      g.restore();
      return;
    } else {
      g.transform(1, 0, -0.14, 1, 0, 0);
      drawRoundRect(g, -w * 0.5, -h * 0.5, w, h, 16);
      g.fillStyle = bgGrad;
      g.fill();
      g.fillStyle = 'rgba(255,255,255,0.18)';
      drawRoundRect(g, -w * 0.46, -h * 0.44, w * 0.92, h * 0.34, 10);
      g.fill();
      if (sw > 0) {
        drawRoundRect(g, -w * 0.5, -h * 0.5, w, h, 16);
        g.lineWidth = sw;
        g.strokeStyle = layer.strokeColor || '#ffffff';
        g.stroke();
      }
    }

    g.shadowBlur = 0;
    g.font = '900 42px "Russo One", Impact, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineWidth = 8;
    g.strokeStyle = 'rgba(0,0,0,0.85)';
    g.strokeText(layer.label || 'ХИТ', 0, 2);
    g.fillStyle = '#ffffff';
    g.fillText(layer.label || 'ХИТ', 0, 2);
    g.restore();
    g.restore();
  }

  function renderSceneToContext(g, W, H, includeOverlays) {
    g.save();
    g.clearRect(0, 0, W, H);
    drawBackground(g, W, H);

    for (var i = 0; i < state.layers.length; i++) {
      var layer = state.layers[i];
      if (!layer.visible) continue;
      g.save();
      g.globalAlpha = clamp(Number(layer.opacity != null ? layer.opacity : 1), 0, 1);
      g.translate(layer.x, layer.y);
      g.rotate(degToRad(Number(layer.rotation) || 0));
      var sc = Number(layer.scale) || 1;
      g.scale(layer.flipX ? -sc : sc, sc);

      if (layer.type === 'cutout') drawCutoutLayer(g, layer);
      else if (layer.type === 'text') drawTextLayer(g, layer);
      else if (layer.type === 'stamp') drawStampLayer(g, layer);
      g.restore();
    }

    if (includeOverlays) {
      if (viewState.showSafeZone) {
        g.save();
        g.strokeStyle = 'rgba(245, 158, 11, 0.5)';
        g.setLineDash([10, 8]);
        g.lineWidth = Math.max(2, W / 500);
        var mX = W * 0.05;
        var mY = H * 0.06;
        g.strokeRect(mX, mY, W - mX * 2, H - mY * 2);
        var bw = Math.round(W * 0.13);
        var bh = Math.round(H * 0.085);
        g.fillStyle = 'rgba(0, 0, 0, 0.78)';
        g.fillRect(W - bw - 18, H - bh - 16, bw, bh);
        g.strokeStyle = '#f59e0b';
        g.setLineDash([]);
        g.strokeRect(W - bw - 18, H - bh - 16, bw, bh);
        g.fillStyle = '#fcd34d';
        g.font = '700 ' + Math.round(bh * 0.46) + 'px "JetBrains Mono", monospace';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('12:34', W - bw * 0.5 - 18, H - bh * 0.5 - 16);
        g.restore();
      }

      if (viewState.snapX || viewState.snapY) {
        g.save();
        g.strokeStyle = '#f59e0b';
        g.lineWidth = Math.max(2, W / 640);
        g.setLineDash([8, 6]);
        if (viewState.snapX) {
          g.beginPath(); g.moveTo(W * 0.5, 0); g.lineTo(W * 0.5, H); g.stroke();
        }
        if (viewState.snapY) {
          g.beginPath(); g.moveTo(0, H * 0.5); g.lineTo(W, H * 0.5); g.stroke();
        }
        g.restore();
      }

      var sel = getSelectedLayer();
      if (sel && sel.visible) {
        var box = getLayerLocalBox(sel);
        var sc2 = Number(sel.scale) || 1;
        var hw = (box.w * sc2) * 0.5;
        var hh = (box.h * sc2) * 0.5;
        var invScale = 1 / Math.max(0.2, viewState.zoom);
        var handleR = clamp(7 * invScale, 6, 18);
        var rotStem = clamp(32 * invScale, 26, 70);

        g.save();
        g.translate(sel.x, sel.y);
        g.rotate(degToRad(Number(sel.rotation) || 0));

        g.strokeStyle = '#f59e0b';
        g.lineWidth = clamp(2 * invScale, 2, 5);
        g.setLineDash([8 * invScale, 5 * invScale]);
        g.strokeRect(-hw, -hh, hw * 2, hh * 2);
        g.setLineDash([]);

        g.beginPath();
        g.moveTo(0, -hh);
        g.lineTo(0, -hh - rotStem);
        g.stroke();

        var pts = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]];
        for (var p = 0; p < pts.length; p++) {
          g.fillStyle = '#090a0d';
          g.strokeStyle = '#f59e0b';
          g.lineWidth = clamp(2.2 * invScale, 2, 5);
          g.beginPath();
          g.rect(pts[p][0] - handleR, pts[p][1] - handleR, handleR * 2, handleR * 2);
          g.fill();
          g.stroke();
        }

        g.fillStyle = '#f59e0b';
        g.strokeStyle = '#090a0d';
        g.beginPath();
        g.arc(0, -hh - rotStem, handleR * 1.15, 0, Math.PI * 2);
        g.fill();
        g.stroke();

        g.restore();
      }
    }

    g.restore();
  }

  function renderCanvas() {
    if (!ctx || !canvas) return;
    renderSceneToContext(ctx, state.width, state.height, true);
    scheduleSizeCheck();
  }

  function syncCanvasSize(doFit) {
    if (!canvas) return;
    canvas.width = state.width;
    canvas.height = state.height;
    var preset = PRESETS[state.presetId];
    if (dimBadgeEl) {
      dimBadgeEl.textContent = state.width + '×' + state.height + (preset ? ' · ' + preset.name : '');
    }
    if (aspectLblEl && preset) aspectLblEl.textContent = preset.aspect;
    if (doFit !== false) applyStageZoom();
  }

  function applyStageZoom() {
    if (!canvas || !stageEl) return;
    var padW = Math.max(240, stageEl.clientWidth - 48);
    var padH = Math.max(180, stageEl.clientHeight - 84);
    var fitScale = Math.min(padW / state.width, padH / state.height, 1.15);
    if (viewState.zoomMode === 'fit') {
      viewState.zoom = Math.max(0.15, fitScale);
    }
    if (zoomValEl) zoomValEl.textContent = Math.round(viewState.zoom * 100) + '%';
    canvas.style.width = Math.round(state.width * viewState.zoom) + 'px';
    canvas.style.height = Math.round(state.height * viewState.zoom) + 'px';
    renderCanvas();
  }

  // ── Pointer Hit Testing & Direct Canvas Manipulation ───────────────────────
  var dragOp = null;

  function clientToCanvas(ev) {
    var rect = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / Math.max(1, rect.width)) * state.width,
      y: ((ev.clientY - rect.top) / Math.max(1, rect.height)) * state.height
    };
  }

  function worldToLayerLocal(layer, wx, wy) {
    var dx = wx - layer.x;
    var dy = wy - layer.y;
    var rad = -degToRad(Number(layer.rotation) || 0);
    var cos = Math.cos(rad);
    var sin = Math.sin(rad);
    return {
      x: dx * cos - dy * sin,
      y: dx * sin + dy * cos
    };
  }

  function hitTestSelectionHandle(layer, wx, wy) {
    var loc = worldToLayerLocal(layer, wx, wy);
    var box = getLayerLocalBox(layer);
    var sc = Number(layer.scale) || 1;
    var hw = (box.w * sc) * 0.5;
    var hh = (box.h * sc) * 0.5;
    var invScale = 1 / Math.max(0.2, viewState.zoom);
    var hitR = clamp(15 * invScale, 14, 34);
    var rotStem = clamp(32 * invScale, 26, 70);

    if (Math.hypot(loc.x, loc.y - (-hh - rotStem)) <= hitR * 1.25) {
      return 'rotate';
    }
    var corners = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]];
    for (var i = 0; i < corners.length; i++) {
      if (Math.hypot(loc.x - corners[i][0], loc.y - corners[i][1]) <= hitR) {
        return 'scale';
      }
    }
    return null;
  }

  function hitTestLayers(wx, wy) {
    for (var i = state.layers.length - 1; i >= 0; i--) {
      var layer = state.layers[i];
      if (!layer.visible || layer.locked) continue;
      var loc = worldToLayerLocal(layer, wx, wy);
      var box = getLayerLocalBox(layer);
      var sc = Number(layer.scale) || 1;
      var hw = (box.w * sc) * 0.5 + 8;
      var hh = (box.h * sc) * 0.5 + 8;
      if (Math.abs(loc.x) <= hw && Math.abs(loc.y) <= hh) {
        return layer;
      }
    }
    return null;
  }

  if (canvas) {
    canvas.addEventListener('pointerdown', function (ev) {
      if (ev.button !== 0) return;
      var pt = clientToCanvas(ev);
      var sel = getSelectedLayer();

      if (sel && sel.visible && !sel.locked) {
        var handle = hitTestSelectionHandle(sel, pt.x, pt.y);
        if (handle === 'rotate') {
          canvas.setPointerCapture(ev.pointerId);
          var startAng = Math.atan2(pt.y - sel.y, pt.x - sel.x);
          dragOp = { mode: 'rotate', layer: sel, startAng: startAng, origRot: sel.rotation || 0 };
          return;
        }
        if (handle === 'scale') {
          canvas.setPointerCapture(ev.pointerId);
          var startDist = Math.max(10, Math.hypot(pt.x - sel.x, pt.y - sel.y));
          dragOp = { mode: 'scale', layer: sel, startDist: startDist, origScale: sel.scale || 1 };
          return;
        }
      }

      var hit = hitTestLayers(pt.x, pt.y);
      if (hit) {
        state.selectedId = hit.id;
        canvas.setPointerCapture(ev.pointerId);
        dragOp = { mode: 'move', layer: hit, offsetX: pt.x - hit.x, offsetY: pt.y - hit.y };
        renderLayerList();
        renderInspector();
        renderCanvas();
      } else {
        state.selectedId = null;
        renderLayerList();
        renderInspector();
        renderCanvas();
      }
    });

    canvas.addEventListener('pointermove', function (ev) {
      var pt = clientToCanvas(ev);
      if (!dragOp) {
        var sel = getSelectedLayer();
        if (sel && sel.visible && !sel.locked) {
          var h = hitTestSelectionHandle(sel, pt.x, pt.y);
          if (h === 'rotate') { canvas.style.cursor = 'grab'; return; }
          if (h === 'scale') { canvas.style.cursor = 'nwse-resize'; return; }
        }
        canvas.style.cursor = hitTestLayers(pt.x, pt.y) ? 'move' : 'default';
        return;
      }

      var layer = dragOp.layer;
      if (dragOp.mode === 'move') {
        var nx = pt.x - dragOp.offsetX;
        var ny = pt.y - dragOp.offsetY;
        var snapTol = Math.max(10, state.width * 0.012);
        viewState.snapX = false;
        viewState.snapY = false;
        if (!ev.shiftKey) {
          if (Math.abs(nx - state.width * 0.5) < snapTol) { nx = state.width * 0.5; viewState.snapX = true; }
          if (Math.abs(ny - state.height * 0.5) < snapTol) { ny = state.height * 0.5; viewState.snapY = true; }
        }
        layer.x = Math.round(nx);
        layer.y = Math.round(ny);
        renderCanvas();
      } else if (dragOp.mode === 'scale') {
        var dist = Math.max(12, Math.hypot(pt.x - layer.x, pt.y - layer.y));
        layer.scale = Number(clamp(dragOp.origScale * (dist / dragOp.startDist), 0.12, 5).toFixed(3));
        renderCanvas();
      } else if (dragOp.mode === 'rotate') {
        var curAng = Math.atan2(pt.y - layer.y, pt.x - layer.x);
        var deg = dragOp.origRot + radToDeg(curAng - dragOp.startAng);
        if (ev.shiftKey) deg = Math.round(deg / 15) * 15;
        layer.rotation = Math.round(deg);
        renderCanvas();
      }
    });

    var endDrag = function () {
      if (!dragOp) return;
      dragOp = null;
      viewState.snapX = false;
      viewState.snapY = false;
      pushHistory();
      renderInspector();
      renderCanvas();
    };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    canvas.addEventListener('dblclick', function (ev) {
      var pt = clientToCanvas(ev);
      var hit = hitTestLayers(pt.x, pt.y);
      if (hit && hit.type === 'text') {
        state.selectedId = hit.id;
        renderInspector();
        var ta = document.getElementById('thInspText');
        if (ta) { ta.focus(); ta.select(); }
      }
    });
  }

  // ── 1-Click Color Palette Extractor ────────────────────────────────────────
  function rgbToHex(r, g, b) {
    var h = function (n) {
      var s = clamp(Math.round(n), 0, 255).toString(16);
      return s.length < 2 ? '0' + s : s;
    };
    return '#' + h(r) + h(g) + h(b);
  }

  function extractPaletteFromCanvas(silent) {
    var fallback = [state.bg.colorA || '#0b0e14', state.bg.colorB || '#1e293b', state.bg.colorC || '#e11d48', '#f59e0b', '#cbd5e1', '#ffffff'];
    try {
      var sw = 72;
      var sh = Math.max(24, Math.round((state.height / Math.max(1, state.width)) * sw));
      var tmp = document.createElement('canvas');
      tmp.width = sw;
      tmp.height = sh;
      var tg = tmp.getContext('2d', { willReadFrequently: true });
      if (!tg) throw new Error('no ctx');
      renderSceneToContext(tg, sw, sh, false);
      var data = tg.getImageData(0, 0, sw, sh).data;
      var buckets = {};
      for (var i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 180) continue;
        var r = data[i];
        var gr = data[i + 1];
        var b = data[i + 2];
        var qr = (r >> 4) << 4;
        var qg = (gr >> 4) << 4;
        var qb = (b >> 4) << 4;
        var key = qr + ',' + qg + ',' + qb;
        if (!buckets[key]) buckets[key] = { r: 0, g: 0, b: 0, c: 0 };
        buckets[key].r += r;
        buckets[key].g += gr;
        buckets[key].b += b;
        buckets[key].c += 1;
      }
      var list = Object.keys(buckets).map(function (k) {
        var it = buckets[k];
        var mr = it.r / it.c;
        var mg = it.g / it.c;
        var mb = it.b / it.c;
        var maxC = Math.max(mr, mg, mb);
        var minC = Math.min(mr, mg, mb);
        var satBoost = 1 + ((maxC - minC) / 255) * 1.4;
        return { r: mr, g: mg, b: mb, score: it.c * satBoost };
      });
      list.sort(function (a, b) { return b.score - a.score; });

      var picked = [];
      for (var j = 0; j < list.length && picked.length < 6; j++) {
        var cand = list[j];
        var tooClose = false;
        for (var k = 0; k < picked.length; k++) {
          var dist = Math.hypot(cand.r - picked[k].r, cand.g - picked[k].g, cand.b - picked[k].b);
          if (dist < 46) { tooClose = true; break; }
        }
        if (!tooClose) picked.push(cand);
      }
      while (picked.length < 6 && list.length > picked.length) {
        picked.push(list[picked.length]);
      }
      if (picked.length >= 3) {
        state.palette = picked.slice(0, 6).map(function (c) { return rgbToHex(c.r, c.g, c.b); });
      } else {
        state.palette = fallback;
      }
    } catch (_e) {
      state.palette = fallback;
    }
    renderPaletteUi();
    if (!silent) toast('Палитра из 6 цветов извлечена с холста', 'ok');
  }

  function renderPaletteUi() {
    if (!paletteGridEl) return;
    paletteGridEl.innerHTML = state.palette.map(function (hex) {
      var safeHex = esc(hex);
      return '<button type="button" class="th-swatch" data-hex="' + safeHex + '" title="Копировать ' + safeHex + ' и применить к активному слою">' +
        '<span class="th-swatch-box" style="background:' + safeHex + '"></span>' +
        '<span class="th-swatch-hex">' + safeHex.toUpperCase() + '</span>' +
      '</button>';
    }).join('');
  }

  if (paletteGridEl) {
    paletteGridEl.addEventListener('click', function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest('[data-hex]') : null;
      if (!btn) return;
      var hex = btn.getAttribute('data-hex');
      if (!hex) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(hex).catch(function () {});
      }
      var sel = getSelectedLayer();
      if (sel && sel.type === 'text') {
        sel.fillColor = hex;
        pushHistory();
        renderInspector();
        renderCanvas();
        toast(hex.toUpperCase() + ' скопирован и применён к тексту', 'ok');
      } else if (sel && sel.type === 'cutout') {
        sel.rimEnabled = true;
        sel.rimColor = hex;
        pushHistory();
        renderInspector();
        renderCanvas();
        toast(hex.toUpperCase() + ' скопирован и применён к контуру', 'ok');
      } else if (sel && sel.type === 'stamp') {
        sel.color1 = hex;
        pushHistory();
        renderInspector();
        renderCanvas();
        toast(hex.toUpperCase() + ' скопирован и применён к стикеру', 'ok');
      } else {
        toast('Цвет ' + hex.toUpperCase() + ' скопирован в буфер', 'ok');
      }
    });
  }

  // ── 6 Instant Pro Templates ────────────────────────────────────────────────
  function applyTemplate(tplId, isBoot) {
    cutoutCache = {};
    state.layers = [];
    state.selectedId = null;

    var setPreset = function (pid) {
      var p = PRESETS[pid] || PRESETS.yt;
      state.presetId = p.id;
      state.width = p.w;
      state.height = p.h;
      syncCanvasSize(true);
      syncPresetButtons();
    };

    if (tplId === 'gaming') {
      setPreset('yt');
      var gmBg = renderProceduralBackdropCanvas('cinema', 701);
      var gmId = registerImage(gmBg, 'Фон: Кино-прожектор');
      state.bg = { mode: 'radial', colorA: '#08090d', colorB: '#181c26', colorC: '#e11d48', angle: 135, imageId: gmId, backdropId: 'cinema', blur: 0, brightness: 100, contrast: 110, vignette: 42, fx: 'none' };
      addDemoCutout('gamepad', { silent: true, x: 965, y: 405, scale: 0.98, rotation: -8, rimColor: '#f59e0b', rimWidth: 14, rimGlow: 26 });
      addTextLayer({ silent: true, name: 'Заголовок 1', text: 'НОВЫЙ\nРЕКОРД', x: 370, y: 270, fontSize: 126, rotation: -6, skewX: -12, fillColor: '#ffffff', fillColor2: '#cbd5e1', strokeWidth: 16, extrudeDepth: 14 });
      addTextLayer({ silent: true, name: 'Акцент', text: '100% ИМБА!', x: 405, y: 520, fontSize: 96, rotation: -5, skewX: -12, fillColor: '#fef3c7', fillColor2: '#f59e0b', strokeWidth: 14, extrudeDepth: 12 });
      addStampLayer('hit', { silent: true, x: 1055, y: 122, rotation: 10, scale: 1.02 });
      addStampLayer('arrow', { silent: true, x: 745, y: 495, rotation: -20, scale: 0.96 });
      state.selectedId = state.layers[1].id;
    } else if (tplId === 'tierlist') {
      setPreset('yt');
      var tlBg = renderProceduralBackdropCanvas('volcanic', 804);
      var tlId = registerImage(tlBg, 'Фон: Вулканический дым');
      state.bg = { mode: 'gradient', colorA: '#09090b', colorB: '#292524', colorC: '#7f1d1d', angle: 125, imageId: tlId, backdropId: 'volcanic', blur: 0, brightness: 100, contrast: 108, vignette: 46, fx: 'none' };
      addStampLayer('circle', { silent: true, x: 1005, y: 435, scale: 1.55, color1: '#f59e0b' });
      addDemoCutout('trophy', { silent: true, x: 1005, y: 435, scale: 0.84, rotation: 6, rimColor: '#f59e0b', rimWidth: 12, rimGlow: 22 });
      addTextLayer({ silent: true, name: 'Тир-лист', text: 'ТИР-ЛИСТ\nМЕТА 2026', x: 430, y: 280, fontSize: 110, rotation: -3, skewX: -8, fontFamily: 'Unbounded', fillColor: '#fef3c7', fillColor2: '#e11d48', strokeWidth: 15, extrudeDepth: 13 });
      addTextLayer({ silent: true, name: 'Подпись', text: 'ЧТО БРАТЬ В РЕЙТИНГ?', x: 420, y: 525, fontSize: 44, rotation: -2, skewX: -6, fillColor: '#ffffff', fillColor2: '#e2e8f0', strokeWidth: 6, extrudeDepth: 0, plateEnabled: true, plateColor: '#dc2626' });
      addStampLayer('top1', { silent: true, x: 1030, y: 132, rotation: 7, scale: 1.08 });
      state.selectedId = state.layers[2].id;
    } else if (tplId === 'stream') {
      setPreset('stream');
      var stBg = renderProceduralBackdropCanvas('tokyo', 912);
      var stId = registerImage(stBg, 'Фон: Неон Токио');
      state.bg = { mode: 'gradient', colorA: '#090b10', colorB: '#181c28', colorC: '#e11d48', angle: 145, imageId: stId, backdropId: 'tokyo', blur: 0, brightness: 100, contrast: 110, vignette: 44, fx: 'none' };
      addDemoCutout('crystal', { silent: true, x: 1510, y: 580, scale: 1.5, rotation: 8, rimColor: '#ffffff', rimWidth: 14, rimGlow: 28 });
      addTextLayer({ silent: true, name: 'LIVE плашка', text: 'LIVE · СТАРТ В 20:00', x: 560, y: 230, fontSize: 56, rotation: 0, skewX: -8, fillColor: '#ffffff', fillColor2: '#ffffff', strokeWidth: 4, extrudeDepth: 0, plateEnabled: true, plateColor: '#e11d48', platePadX: 38, platePadY: 18 });
      addTextLayer({ silent: true, name: 'Стрим', text: 'БОЛЬШОЙ\nСТРИМ', x: 630, y: 545, fontSize: 184, rotation: -4, skewX: -12, fontFamily: 'Russo One', fillColor: '#fef3c7', fillColor2: '#f59e0b', strokeWidth: 20, extrudeDepth: 18 });
      addTextLayer({ silent: true, name: 'Призыв', text: 'ЗАЛЕТАЙ В ЧАТ И РОЗЫГРЫШ!', x: 645, y: 835, fontSize: 64, rotation: -2, skewX: -6, fillColor: '#ffffff', fillColor2: '#cbd5e1', strokeWidth: 11, extrudeDepth: 8 });
      addStampLayer('new', { silent: true, x: 1640, y: 205, rotation: 11, scale: 1.4 });
      state.selectedId = state.layers[2].id;
    } else if (tplId === 'discord') {
      setPreset('discord');
      var dsBg = renderProceduralBackdropCanvas('cybergrid', 405);
      var dsId = registerImage(dsBg, 'Фон: Кибер-сетка');
      state.bg = { mode: 'gradient', colorA: '#080b12', colorB: '#182234', colorC: '#d97706', angle: 115, imageId: dsId, backdropId: 'cybergrid', blur: 0, brightness: 100, contrast: 108, vignette: 36, fx: 'none' };
      addStampLayer('circle', { silent: true, x: 925, y: 255, scale: 0.82, color1: '#f59e0b' });
      addDemoCutout('crystal', { silent: true, x: 925, y: 255, scale: 0.48, rotation: -6, rimColor: '#f59e0b', rimWidth: 10, rimGlow: 18 });
      addTextLayer({ silent: true, name: 'Сервер', text: 'GIGA SQUAD', x: 435, y: 185, fontSize: 96, rotation: 0, skewX: -10, fontFamily: 'Unbounded', fillColor: '#ffffff', fillColor2: '#fde68a', strokeWidth: 12, extrudeDepth: 10 });
      addTextLayer({ silent: true, name: 'Теги', text: 'ИГРЫ · ВОЙС · ТУРНИРЫ 24/7', x: 435, y: 320, fontSize: 32, rotation: 0, skewX: -4, fillColor: '#fef3c7', fillColor2: '#f59e0b', strokeWidth: 5, extrudeDepth: 0, plateEnabled: true, plateColor: '#181c24', platePadX: 28, platePadY: 12 });
      addStampLayer('guide', { silent: true, label: 'JOIN', x: 935, y: 92, rotation: 8, scale: 0.68 });
      state.selectedId = state.layers[2].id;
    } else if (tplId === 'shorts') {
      setPreset('shorts');
      state.bg = { mode: 'radial', colorA: '#09090b', colorB: '#4c0519', colorC: '#e11d48', angle: 135, imageId: null, backdropId: null, blur: 0, brightness: 100, contrast: 112, vignette: 52, fx: 'speed' };
      addStampLayer('guide', { silent: true, x: 540, y: 235, rotation: -5, scale: 1.5 });
      addTextLayer({ silent: true, name: 'Заголовок', text: 'СЕКРЕТ\nПРО-ИГРОКОВ', x: 540, y: 610, fontSize: 132, rotation: -4, skewX: -10, fillColor: '#ffffff', fillColor2: '#fde68a', strokeWidth: 18, extrudeDepth: 16 });
      addDemoCutout('trophy', { silent: true, x: 540, y: 1160, scale: 1.12, rotation: 5, rimColor: '#ffffff', rimWidth: 14, rimGlow: 26 });
      addStampLayer('arrow', { silent: true, x: 265, y: 955, rotation: 48, scale: 1.35 });
      addTextLayer({ silent: true, name: 'Финал', text: 'СМОТРИ ДО КОНЦА!', x: 540, y: 1620, fontSize: 74, rotation: 0, skewX: -6, fillColor: '#ffffff', fillColor2: '#ffffff', strokeWidth: 8, extrudeDepth: 6, plateEnabled: true, plateColor: '#e11d48', platePadX: 40, platePadY: 22 });
      state.selectedId = state.layers[1].id;
    } else {
      setPreset('yt');
      var cmBg = renderProceduralBackdropCanvas('comic', 518);
      var cmId = registerImage(cmBg, 'Фон: Комикс-экшн');
      state.bg = { mode: 'radial', colorA: '#1c0a0a', colorB: '#7f1d1d', colorC: '#f59e0b', angle: 135, imageId: cmId, backdropId: 'comic', blur: 0, brightness: 100, contrast: 110, vignette: 32, fx: 'none' };
      addDemoCutout('gamepad', { silent: true, x: 640, y: 365, scale: 0.85, rotation: 10, rimColor: '#ffffff', rimWidth: 14, rimGlow: 16 });
      addTextLayer({ silent: true, name: 'Верх мема', text: 'КОГДА ЗАШЁЛ', x: 640, y: 130, fontSize: 102, rotation: -2, skewX: -6, fontFamily: 'Rubik', fillColor: '#ffffff', fillColor2: '#fef08a', strokeWidth: 16, extrudeDepth: 10 });
      addTextLayer({ silent: true, name: 'Низ мема', text: 'НА 5 МИНУТ...', x: 640, y: 595, fontSize: 108, rotation: 2, skewX: -6, fontFamily: 'Rubik', fillColor: '#fde047', fillColor2: '#ef4444', strokeWidth: 16, extrudeDepth: 12 });
      addStampLayer('100', { silent: true, x: 1055, y: 360, rotation: 14, scale: 1.15 });
      state.selectedId = state.layers[1].id;
    }

    syncBackdropButtons();
    pushHistory();
    renderAll();
    extractPaletteFromCanvas(true);
    if (!isBoot) toast('Шаблон загружен — редактируйте любой слой на холсте', 'ok');
  }

  // ── Server-Proxied AI Image Generator + Guaranteed Procedural Studio Fallback ─
  function fetchProxyImageBlob(url, timeoutMs) {
    var controller = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = setTimeout(function () {
      if (controller) controller.abort();
    }, timeoutMs || 18000);

    return fetch(url, {
      method: 'GET',
      credentials: 'same-origin',
      signal: controller ? controller.signal : undefined
    }).then(function (resp) {
      clearTimeout(timer);
      if (!resp.ok) {
        throw new Error('HTTP ' + resp.status);
      }
      var ct = (resp.headers && resp.headers.get('content-type')) || '';
      if (ct && ct.toLowerCase().indexOf('image/') !== 0) {
        throw new Error('Некорректный формат ответа');
      }
      return resp.blob();
    }).then(function (blob) {
      if (!blob || blob.size < 512) {
        throw new Error('Пустой ответ изображения');
      }
      return new Promise(function (resolve, reject) {
        var objUrl = URL.createObjectURL(blob);
        var img = new Image();
        img.onload = function () {
          if (!img.naturalWidth || !img.naturalHeight) {
            URL.revokeObjectURL(objUrl);
            reject(new Error('Повреждённое изображение'));
            return;
          }
          resolve({ img: img, objUrl: objUrl });
        };
        img.onerror = function () {
          URL.revokeObjectURL(objUrl);
          reject(new Error('Не удалось декодировать изображение'));
        };
        img.src = objUrl;
      });
    }).catch(function (err) {
      clearTimeout(timer);
      throw err;
    });
  }

  function generateAiImage() {
    if (aiGenerating) return;
    var promptEl = document.getElementById('thAiPrompt');
    var targetEl = document.getElementById('thAiTarget');
    var statusEl = document.getElementById('thAiStatus');
    var btn = document.getElementById('thAiGenBtn');

    var rawPrompt = promptEl ? promptEl.value.trim() : '';
    if (!rawPrompt) {
      rawPrompt = 'dramatic darkroom studio scene, volumetric spotlight, crisp contrast';
      if (promptEl) promptEl.value = rawPrompt;
    }

    var target = targetEl ? targetEl.value : 'bg';
    var styleBoost = AI_STYLES[selectedAiStyle] || AI_STYLES.cinematic;
    var extra = target === 'layer'
      ? ', centered hero object, clean silhouette, high contrast'
      : ', wide cinematic backdrop, no text, no watermark';
    var fullPrompt = rawPrompt + ', ' + styleBoost + extra;

    var ratio = state.width / Math.max(1, state.height);
    var gw = 1280;
    var gh = 720;
    if (target === 'layer') {
      gw = 768;
      gh = 768;
    } else if (Math.abs(ratio - 16 / 9) > 0.05) {
      var maxSide = 1280;
      gw = ratio >= 1 ? maxSide : Math.max(384, Math.round((maxSide * ratio) / 32) * 32);
      gh = ratio >= 1 ? Math.max(384, Math.round((maxSide / ratio) / 32) * 32) : maxSide;
    }

    aiSeed = Math.floor(Math.random() * 999999) + 1;
    var proxyUrl = '/api/studio/ai/image?prompt=' + encodeURIComponent(fullPrompt) + '&w=' + gw + '&h=' + gh;

    aiGenerating = true;
    if (btn) btn.disabled = true;
    if (statusEl) {
      statusEl.innerHTML = '<span class="th-spinner"></span><span>Запрос к AI-прокси (' + gw + '×' + gh + ')...</span>';
    }

    fetchProxyImageBlob(proxyUrl, 16000)
      .then(function (res) {
        aiGenerating = false;
        if (btn) btn.disabled = false;
        if (statusEl) statusEl.textContent = 'AI-изображение готово · ' + res.img.naturalWidth + '×' + res.img.naturalHeight;
        var imgId = registerImage(res.img, 'AI: ' + rawPrompt.slice(0, 18));
        if (target === 'bg') {
          state.bg.imageId = imgId;
          state.bg.backdropId = null;
          syncBackdropButtons();
          pushHistory();
          renderAll();
          extractPaletteFromCanvas(true);
          toast('AI-фон сгенерирован и установлен', 'ok');
        } else {
          addCutoutLayer(imgId, 'AI: ' + rawPrompt.slice(0, 18), {
            x: Math.round(state.width * 0.5),
            y: Math.round(state.height * 0.52),
            rimEnabled: true,
            rimColor: '#f59e0b',
            rimWidth: 10
          });
          toast('AI-слой добавлен на холст', 'ok');
        }
      })
      .catch(function () {
        aiGenerating = false;
        if (btn) btn.disabled = false;
        // Graceful fallback to instant local 1280x720 procedural studio backdrop (NEVER false-positive AI toast!)
        var fbKind = pickBackdropForPrompt(rawPrompt, selectedAiStyle);
        var fbMeta = BACKDROP_META[fbKind] || BACKDROP_META.cinema;
        var fbCanvas = renderProceduralBackdropCanvas(fbKind, aiSeed ^ hashString(rawPrompt));
        var fbId = registerImage(fbCanvas, 'Студия: ' + fbMeta.name);
        if (statusEl) {
          statusEl.textContent = 'AI-прокси недоступен — применён локальный фон: ' + fbMeta.name;
        }
        if (target === 'bg') {
          state.bg.imageId = fbId;
          state.bg.backdropId = fbKind;
          syncBackdropButtons();
          pushHistory();
          renderAll();
          extractPaletteFromCanvas(true);
        } else {
          addCutoutLayer(fbId, 'Студия: ' + fbMeta.name, {
            x: Math.round(state.width * 0.5),
            y: Math.round(state.height * 0.52),
            rimEnabled: true,
            rimColor: '#f59e0b',
            rimWidth: 8
          });
        }
        toast('Сгенерирован локальный студийный фон', 'warn');
      });
  }

  // ── File Upload & Clipboard Paste (Ctrl+V) ─────────────────────────────────
  function handleImageFile(file, asBg) {
    if (!file || !file.type || file.type.indexOf('image/') !== 0) {
      toast('Выберите изображение (PNG, WebP, JPG).', 'warn');
      return;
    }
    var objUrl = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () {
      var id = registerImage(img, file.name || 'Вставка');
      if (asBg) {
        state.bg.imageId = id;
        state.bg.backdropId = null;
        syncBackdropButtons();
        pushHistory();
        renderAll();
        extractPaletteFromCanvas(true);
        toast('Фоновое изображение загружено', 'ok');
      } else {
        addCutoutLayer(id, (file.name || 'Вырезка').replace(/\.[^.]+$/, ''), {
          x: Math.round(state.width * 0.65),
          y: Math.round(state.height * 0.54),
          rimEnabled: true,
          rimColor: '#ffffff',
          rimWidth: 12,
          rimGlow: 20
        });
        toast('Вырезка добавлена — настройте Rim Outline справа', 'ok');
      }
    };
    img.onerror = function () {
      URL.revokeObjectURL(objUrl);
      toast('Не удалось прочитать изображение.', 'err');
    };
    img.src = objUrl;
  }

  document.addEventListener('paste', function (ev) {
    if (activeMainTab !== 'designer') return;
    var active = document.activeElement;
    if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA')) return;
    var items = ev.clipboardData && ev.clipboardData.items ? ev.clipboardData.items : [];
    for (var i = 0; i < items.length; i++) {
      if (items[i].type && items[i].type.indexOf('image/') === 0) {
        var f = items[i].getAsFile();
        if (f) {
          ev.preventDefault();
          handleImageFile(f, false);
          return;
        }
      }
    }
  });

  if (stageWrapEl) {
    stageWrapEl.addEventListener('dragover', function (ev) {
      ev.preventDefault();
      stageWrapEl.classList.add('is-drag');
    });
    stageWrapEl.addEventListener('dragleave', function (ev) {
      if (ev.target === stageWrapEl) stageWrapEl.classList.remove('is-drag');
    });
    stageWrapEl.addEventListener('drop', function (ev) {
      ev.preventDefault();
      stageWrapEl.classList.remove('is-drag');
      var files = ev.dataTransfer && ev.dataTransfer.files ? ev.dataTransfer.files : [];
      if (files.length) handleImageFile(files[0], false);
    });
  }

  // ── Layers UI ──────────────────────────────────────────────────────────────
  function renderLayerList() {
    if (!layerListEl) return;
    if (layerCountEl) layerCountEl.textContent = String(state.layers.length);
    if (!state.layers.length) {
      layerListEl.innerHTML = '<div style="font-size:11.5px;color:var(--st-muted);text-align:center;padding:12px 6px">Нет слоёв. Добавьте текст, PNG-вырезку или выберите шаблон.</div>';
      return;
    }

    var html = [];
    for (var i = state.layers.length - 1; i >= 0; i--) {
      var l = state.layers[i];
      var ic = l.type === 'text' ? svgIco('type', 12) : (l.type === 'cutout' ? svgIco('scissors', 12) : svgIco('sparkles', 12));
      var activeCls = l.id === state.selectedId ? ' active' : '';
      html.push(
        '<div class="th-layer-item' + activeCls + '" data-layer-id="' + esc(l.id) + '">' +
          '<span class="th-layer-ic">' + ic + '</span>' +
          '<span class="th-layer-name">' + esc(l.name || l.text || 'Слой') + '</span>' +
          '<span class="th-layer-acts">' +
            '<button type="button" class="th-mini-btn" data-lact="up" title="Выше">' + svgIco('chevUp', 12) + '</button>' +
            '<button type="button" class="th-mini-btn" data-lact="down" title="Ниже">' + svgIco('chevDown', 12) + '</button>' +
            '<button type="button" class="th-mini-btn' + (l.visible ? '' : ' off') + '" data-lact="vis" title="Видимость">' + svgIco(l.visible ? 'eye' : 'eyeOff', 12) + '</button>' +
            '<button type="button" class="th-mini-btn" data-lact="del" title="Удалить">' + svgIco('close', 12) + '</button>' +
          '</span>' +
        '</div>'
      );
    }
    layerListEl.innerHTML = html.join('');
  }

  if (layerListEl) {
    layerListEl.addEventListener('click', function (ev) {
      var row = ev.target && ev.target.closest ? ev.target.closest('[data-layer-id]') : null;
      if (!row) return;
      var id = row.getAttribute('data-layer-id');
      var idx = state.layers.findIndex(function (x) { return x.id === id; });
      if (idx < 0) return;

      var actBtn = ev.target.closest ? ev.target.closest('[data-lact]') : null;
      if (actBtn) {
        var act = actBtn.getAttribute('data-lact');
        if (act === 'vis') {
          state.layers[idx].visible = !state.layers[idx].visible;
          pushHistory();
          renderAll();
        } else if (act === 'del') {
          delete cutoutCache[id];
          state.layers.splice(idx, 1);
          if (state.selectedId === id) state.selectedId = null;
          pushHistory();
          renderAll();
        } else if (act === 'up' && idx < state.layers.length - 1) {
          var t1 = state.layers[idx];
          state.layers[idx] = state.layers[idx + 1];
          state.layers[idx + 1] = t1;
          pushHistory();
          renderAll();
        } else if (act === 'down' && idx > 0) {
          var t2 = state.layers[idx];
          state.layers[idx] = state.layers[idx - 1];
          state.layers[idx - 1] = t2;
          pushHistory();
          renderAll();
        }
        return;
      }

      state.selectedId = id;
      renderLayerList();
      renderInspector();
      renderCanvas();
    });
  }

  // ── Right Contextual Inspector ─────────────────────────────────────────────
  function sliderHtml(id, label, min, max, step, val, unit) {
    return '<div class="st-slider-row">' +
      '<div class="st-slider-head"><span class="st-slider-label">' + esc(label) + '</span>' +
      '<span class="st-slider-val" id="' + id + 'Val">' + esc(String(val)) + (unit || '') + '</span></div>' +
      '<input type="range" class="st-range" id="' + id + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '" data-default="' + val + '">' +
    '</div>';
  }

  function setInspHead(iconName, titleText, badgeText) {
    if (inspTitleEl) inspTitleEl.innerHTML = svgIco(iconName, 13) + '<span>' + esc(titleText) + '</span>';
    if (inspTypeEl) inspTypeEl.textContent = badgeText;
  }

  function renderInspector() {
    if (!inspBodyEl) return;
    var sel = getSelectedLayer();

    if (!sel) {
      setInspHead('sliders', 'НАСТРОЙКИ ФОНА', 'BG');
      var bg = state.bg;
      var hasBgImg = !!(bg.imageId && imageStore[bg.imageId]);
      inspBodyEl.innerHTML =
        '<div class="th-block">' +
          '<div class="th-block-head"><span>Градиент и цвета</span></div>' +
          '<select class="st-select" id="thBgMode">' +
            '<option value="gradient"' + (bg.mode === 'gradient' ? ' selected' : '') + '>Линейный градиент</option>' +
            '<option value="radial"' + (bg.mode === 'radial' ? ' selected' : '') + '>Радиальное свечение</option>' +
            '<option value="solid"' + (bg.mode === 'solid' ? ' selected' : '') + '>Сплошной цвет</option>' +
          '</select>' +
          '<div class="st-grid-3">' +
            '<label class="st-col" style="gap:3px"><span class="st-label" style="margin:0">Цвет 1</span><input type="color" class="th-color-input" style="width:100%" id="thBgC1" value="' + esc(bg.colorA) + '"></label>' +
            '<label class="st-col" style="gap:3px"><span class="st-label" style="margin:0">Цвет 2</span><input type="color" class="th-color-input" style="width:100%" id="thBgC2" value="' + esc(bg.colorB) + '"></label>' +
            '<label class="st-col" style="gap:3px"><span class="st-label" style="margin:0">Акцент</span><input type="color" class="th-color-input" style="width:100%" id="thBgC3" value="' + esc(bg.colorC) + '"></label>' +
          '</div>' +
          sliderHtml('thBgAngle', 'Угол градиента', 0, 360, 5, bg.angle, '°') +
        '</div>' +
        '<div class="th-block">' +
          '<div class="th-block-head"><span>Фоновое фото / FX</span></div>' +
          '<input type="file" id="thBgFile" accept="image/*" hidden>' +
          '<div class="st-grid-2">' +
            '<button type="button" class="st-btn st-btn-sm" id="thBtnUploadBg">' + svgIco('upload', 12) + '<span>Фото фона</span></button>' +
            '<button type="button" class="st-btn st-btn-sm" id="thBtnClearBgImg"' + (hasBgImg ? '' : ' disabled') + '>' + svgIco('close', 12) + '<span>Убрать фото</span></button>' +
          '</div>' +
          '<select class="st-select" id="thBgFx">' +
            '<option value="none"' + (bg.fx === 'none' ? ' selected' : '') + '>Без эффекта</option>' +
            '<option value="burst"' + (bg.fx === 'burst' ? ' selected' : '') + '>Комикс-лучи</option>' +
            '<option value="speed"' + (bg.fx === 'speed' ? ' selected' : '') + '>Линии скорости</option>' +
            '<option value="grid"' + (bg.fx === 'grid' ? ' selected' : '') + '>Сетка darkroom</option>' +
            '<option value="halftone"' + (bg.fx === 'halftone' ? ' selected' : '') + '>Полутон (Halftone)</option>' +
          '</select>' +
          sliderHtml('thBgBlur', 'Размытие фона', 0, 24, 1, bg.blur, 'px') +
          sliderHtml('thBgBright', 'Яркость фона', 40, 160, 2, bg.brightness, '%') +
          sliderHtml('thBgContrast', 'Контраст фона', 60, 180, 2, bg.contrast, '%') +
          sliderHtml('thBgVig', 'Виньетка', 0, 100, 2, bg.vignette, '%') +
        '</div>';
      bindBgInspector();
      return;
    }

    var commonTransformHtml =
      '<div class="th-block">' +
        '<div class="th-block-head"><span>Трансформация</span>' +
          '<div class="st-row">' +
            '<button type="button" class="st-btn st-btn-sm" id="thActCenter" style="height:22px;padding:0 6px" title="По центру">' + svgIco('target', 12) + '</button>' +
            '<button type="button" class="st-btn st-btn-sm" id="thActFlipX" style="height:22px;padding:0 6px" title="Отразить горизонтально">' + svgIco('flip', 12) + '</button>' +
            '<button type="button" class="st-btn st-btn-sm" id="thActDup" style="height:22px;padding:0 6px" title="Дублировать (Ctrl+D)">' + svgIco('copy', 12) + '</button>' +
            '<button type="button" class="st-btn st-btn-danger st-btn-sm" id="thActDel" style="height:22px;padding:0 6px" title="Удалить (Del)">' + svgIco('trash', 12) + '</button>' +
          '</div>' +
        '</div>' +
        sliderHtml('thTrScale', 'Масштаб', 0.15, 3.2, 0.02, Number(sel.scale).toFixed(2), '×') +
        sliderHtml('thTrRot', 'Поворот', -180, 180, 1, Math.round(sel.rotation || 0), '°') +
        sliderHtml('thTrOp', 'Непрозрачность', 10, 100, 1, Math.round((sel.opacity != null ? sel.opacity : 1) * 100), '%') +
      '</div>';

    if (sel.type === 'text') {
      setInspHead('type', '3D IMPACT ТЕКСТ', 'TEXT');
      var gradChips = TEXT_GRADIENTS.map(function (gr, gi) {
        var chipCls = gr.darkText ? 'th-grad-chip is-dark-ink' : 'th-grad-chip';
        return '<button type="button" class="' + chipCls + '" data-tgrad="' + gi + '" style="background:linear-gradient(135deg,' + gr.c1 + ',' + gr.c2 + ')">' + esc(gr.name) + '</button>';
      }).join('');
      inspBodyEl.innerHTML =
        '<div class="th-block">' +
          '<div class="th-block-head"><span>Текст (Enter — перенос)</span></div>' +
          '<textarea class="st-textarea" id="thInspText" rows="2" style="min-height:60px;font-weight:700">' + esc(sel.text) + '</textarea>' +
          '<select class="st-select" id="thTxtFont">' +
            '<option value="Russo One"' + (sel.fontFamily === 'Russo One' ? ' selected' : '') + '>Russo One (YouTube Hit)</option>' +
            '<option value="Unbounded"' + (sel.fontFamily === 'Unbounded' ? ' selected' : '') + '>Unbounded (Geometric)</option>' +
            '<option value="Montserrat"' + (sel.fontFamily === 'Montserrat' ? ' selected' : '') + '>Montserrat Black</option>' +
            '<option value="Oswald"' + (sel.fontFamily === 'Oswald' ? ' selected' : '') + '>Oswald Condensed</option>' +
            '<option value="Rubik"' + (sel.fontFamily === 'Rubik' ? ' selected' : '') + '>Rubik Heavy (Мем)</option>' +
            '<option value="Impact"' + (sel.fontFamily === 'Impact' ? ' selected' : '') + '>Impact Classic</option>' +
          '</select>' +
          sliderHtml('thTxtSize', 'Размер шрифта', 24, 240, 2, sel.fontSize, 'px') +
          sliderHtml('thTxtSkew', 'Наклон (Skew)', -28, 28, 1, sel.skewX || 0, '°') +
          sliderHtml('thTxtLh', 'Межстрочный', 0.8, 1.5, 0.02, Number(sel.lineHeight || 1.04).toFixed(2), '') +
          '<label class="th-toggle-row"><span>ЗАГЛАВНЫЕ БУКВЫ</span><input type="checkbox" id="thTxtUpper"' + (sel.uppercase ? ' checked' : '') + '></label>' +
        '</div>' +
        '<div class="th-block">' +
          '<div class="th-block-head"><span>Заливка, Обводка и 3D-объём</span></div>' +
          '<div class="th-grad-chips">' + gradChips + '</div>' +
          '<div class="st-grid-3">' +
            '<label class="st-col" style="gap:3px"><span class="st-label" style="margin:0">Верх</span><input type="color" class="th-color-input" style="width:100%" id="thTxtC1" value="' + esc(sel.fillColor) + '"></label>' +
            '<label class="st-col" style="gap:3px"><span class="st-label" style="margin:0">Низ</span><input type="color" class="th-color-input" style="width:100%" id="thTxtC2" value="' + esc(sel.fillColor2) + '"></label>' +
            '<label class="st-col" style="gap:3px"><span class="st-label" style="margin:0">Обводка</span><input type="color" class="th-color-input" style="width:100%" id="thTxtStrokeC" value="' + esc(sel.strokeColor) + '"></label>' +
          '</div>' +
          '<label class="th-toggle-row"><span>Градиентная заливка</span><input type="checkbox" id="thTxtGrad"' + (sel.useGradient ? ' checked' : '') + '></label>' +
          sliderHtml('thTxtStrokeW', 'Толщина обводки', 0, 28, 1, sel.strokeWidth, 'px') +
          sliderHtml('thTxtExtrude', '3D-выдавливание', 0, 24, 1, sel.extrudeDepth, 'px') +
          sliderHtml('thTxtShadow', 'Мягкая тень', 0, 50, 1, sel.shadowBlur, 'px') +
          '<label class="th-toggle-row"><span>Цветная плашка сзади</span><input type="checkbox" id="thTxtPlate"' + (sel.plateEnabled ? ' checked' : '') + '></label>' +
          (sel.plateEnabled ? '<div class="th-color-row"><span class="st-label" style="margin:0;flex:1">Цвет плашки</span><input type="color" class="th-color-input" id="thTxtPlateC" value="' + esc(sel.plateColor) + '"></div>' : '') +
        '</div>' +
        commonTransformHtml;
      bindTextInspector(sel);
      bindCommonInspector(sel);
      return;
    }

    if (sel.type === 'cutout') {
      setInspHead('scissors', 'ВЫРЕЗКА + RIM', 'PNG');
      var rimDots = RIM_PRESETS.map(function (c) {
        var ac = String(sel.rimColor || '').toLowerCase() === c ? ' active' : '';
        return '<button type="button" class="th-rim-dot' + ac + '" data-rim-preset="' + c + '" style="background:' + c + '" title="Контур ' + c + '"></button>';
      }).join('');
      inspBodyEl.innerHTML =
        '<div class="th-block">' +
          '<div class="th-block-head"><span class="th-block-head-l">' + svgIco('sparkles', 12) + '<span>AI Вырезка фона</span></span><span class="st-badge st-badge-ok">ONNX</span></div>' +
          '<button type="button" class="st-btn st-btn-accent st-btn-sm st-btn-block" id="thBtnCutoutAiRmbg"' + (thumbRmbgBusy ? ' disabled' : '') + ' title="Удалить фон с выбранного слоя нейросетью в браузере (RMBG / MODNet)">' + svgIco('wand', 13) + '<span>Вырезать фон (AI)</span></button>' +
          '<div style="font-size:10.5px;color:var(--st-muted)">Удаляет фон с любого фото в 1 клик, после чего Rim Outline обводит контур объекта.</div>' +
        '</div>' +
        '<div class="th-block">' +
          '<div class="th-block-head"><span>YouTube Rim Outline</span><span class="st-badge st-badge-accent">1-CLICK</span></div>' +
          '<label class="th-toggle-row"><span><b>Внешний контур-обводка</b></span><input type="checkbox" id="thCutRimOn"' + (sel.rimEnabled ? ' checked' : '') + '></label>' +
          '<div class="th-rim-pills">' + rimDots + '<input type="color" class="th-color-input" id="thCutRimColor" value="' + esc(sel.rimColor) + '" style="width:28px;height:24px;border-radius:999px"></div>' +
          sliderHtml('thCutRimW', 'Толщина контура', 2, 36, 1, sel.rimWidth, 'px') +
          sliderHtml('thCutRimGlow', 'Свечение контура', 0, 50, 1, sel.rimGlow, 'px') +
          '<div class="st-divider"></div>' +
          '<label class="th-toggle-row"><span>Глубокая тень (Drop Shadow)</span><input type="checkbox" id="thCutShOn"' + (sel.shadowEnabled ? ' checked' : '') + '></label>' +
          sliderHtml('thCutShBlur', 'Размытие тени', 0, 56, 2, sel.shadowBlur, 'px') +
          sliderHtml('thCutShY', 'Смещение тени Y', -20, 40, 2, sel.shadowY, 'px') +
        '</div>' +
        '<div class="th-block">' +
          '<div class="th-block-head"><span>Цветокоррекция вырезки</span></div>' +
          sliderHtml('thCutBright', 'Яркость', 60, 150, 2, sel.brightness || 100, '%') +
          sliderHtml('thCutCont', 'Контраст', 60, 160, 2, sel.contrast || 100, '%') +
          sliderHtml('thCutSat', 'Насыщенность', 0, 180, 2, sel.saturate || 100, '%') +
        '</div>' +
        commonTransformHtml;
      bindCutoutInspector(sel);
      bindCommonInspector(sel);
      return;
    }

    if (sel.type === 'stamp') {
      setInspHead('sparkles', 'СТИКЕР / ШТАМП', 'STAMP');
      var hasLabel = sel.stampKind !== 'arrow' && sel.stampKind !== 'circle';
      inspBodyEl.innerHTML =
        '<div class="th-block">' +
          '<div class="th-block-head"><span>Настройки штампа</span></div>' +
          (hasLabel ? '<label class="st-col" style="gap:4px"><span class="st-label" style="margin:0">Надпись</span><input type="text" class="st-input" id="thStpLabel" value="' + esc(sel.label) + '" maxlength="20"></label>' : '') +
          '<div class="st-grid-3">' +
            '<label class="st-col" style="gap:3px"><span class="st-label" style="margin:0">Цвет 1</span><input type="color" class="th-color-input" style="width:100%" id="thStpC1" value="' + esc(sel.color1) + '"></label>' +
            '<label class="st-col" style="gap:3px"><span class="st-label" style="margin:0">Цвет 2</span><input type="color" class="th-color-input" style="width:100%" id="thStpC2" value="' + esc(sel.color2) + '"></label>' +
            '<label class="st-col" style="gap:3px"><span class="st-label" style="margin:0">Контур</span><input type="color" class="th-color-input" style="width:100%" id="thStpSC" value="' + esc(sel.strokeColor) + '"></label>' +
          '</div>' +
          sliderHtml('thStpSW', 'Толщина контура', 0, 18, 1, sel.strokeWidth, 'px') +
          sliderHtml('thStpGlow', 'Свечение', 0, 42, 1, sel.glow, 'px') +
        '</div>' +
        commonTransformHtml;
      bindStampInspector(sel);
      bindCommonInspector(sel);
    }
  }

  function bindRange(id, unit, onInput, onDone) {
    var el = document.getElementById(id);
    var valEl = document.getElementById(id + 'Val');
    if (!el) return;
    el.addEventListener('input', function () {
      var v = Number(el.value);
      if (valEl) valEl.textContent = el.value + (unit || '');
      onInput(v);
      renderCanvas();
    });
    el.addEventListener('change', function () {
      if (onDone) onDone();
      else pushHistory();
    });
  }

  function bindBgInspector() {
    var bg = state.bg;
    var modeEl = document.getElementById('thBgMode');
    if (modeEl) modeEl.addEventListener('change', function () { bg.mode = modeEl.value; pushHistory(); renderCanvas(); });
    var fxEl = document.getElementById('thBgFx');
    if (fxEl) fxEl.addEventListener('change', function () { bg.fx = fxEl.value; pushHistory(); renderCanvas(); });
    ['thBgC1', 'thBgC2', 'thBgC3'].forEach(function (cid, idx) {
      var el = document.getElementById(cid);
      if (!el) return;
      var k = idx === 0 ? 'colorA' : (idx === 1 ? 'colorB' : 'colorC');
      el.addEventListener('input', function () { bg[k] = el.value; renderCanvas(); });
      el.addEventListener('change', function () { pushHistory(); extractPaletteFromCanvas(true); });
    });
    bindRange('thBgAngle', '°', function (v) { bg.angle = v; });
    bindRange('thBgBlur', 'px', function (v) { bg.blur = v; });
    bindRange('thBgBright', '%', function (v) { bg.brightness = v; });
    bindRange('thBgContrast', '%', function (v) { bg.contrast = v; });
    bindRange('thBgVig', '%', function (v) { bg.vignette = v; });

    var bgFile = document.getElementById('thBgFile');
    var btnUp = document.getElementById('thBtnUploadBg');
    if (btnUp && bgFile) {
      btnUp.addEventListener('click', function () { bgFile.click(); });
      bgFile.addEventListener('change', function () {
        if (bgFile.files && bgFile.files[0]) handleImageFile(bgFile.files[0], true);
        bgFile.value = '';
      });
    }
    var btnClr = document.getElementById('thBtnClearBgImg');
    if (btnClr) {
      btnClr.addEventListener('click', function () {
        bg.imageId = null;
        bg.backdropId = null;
        syncBackdropButtons();
        pushHistory();
        renderAll();
      });
    }
  }

  function bindCommonInspector(layer) {
    bindRange('thTrScale', '×', function (v) { layer.scale = v; });
    bindRange('thTrRot', '°', function (v) { layer.rotation = v; });
    bindRange('thTrOp', '%', function (v) { layer.opacity = v / 100; });
    var btnCenter = document.getElementById('thActCenter');
    if (btnCenter) btnCenter.addEventListener('click', function () {
      layer.x = Math.round(state.width * 0.5);
      layer.y = Math.round(state.height * 0.5);
      pushHistory(); renderCanvas();
    });
    var btnFlip = document.getElementById('thActFlipX');
    if (btnFlip) btnFlip.addEventListener('click', function () {
      layer.flipX = !layer.flipX;
      pushHistory(); renderCanvas();
    });
    var btnDup = document.getElementById('thActDup');
    if (btnDup) btnDup.addEventListener('click', function () { duplicateSelected(); });
    var btnDel = document.getElementById('thActDel');
    if (btnDel) btnDel.addEventListener('click', function () { deleteSelected(); });
  }

  function bindTextInspector(layer) {
    var ta = document.getElementById('thInspText');
    if (ta) {
      ta.addEventListener('input', function () {
        layer.text = ta.value;
        layer.name = ta.value.replace(/\s+/g, ' ').trim().slice(0, 18) || 'Текст';
        renderLayerList();
        renderCanvas();
      });
      ta.addEventListener('change', function () { pushHistory(); });
    }
    var fnt = document.getElementById('thTxtFont');
    if (fnt) fnt.addEventListener('change', function () { layer.fontFamily = fnt.value; pushHistory(); renderCanvas(); });
    var up = document.getElementById('thTxtUpper');
    if (up) up.addEventListener('change', function () { layer.uppercase = up.checked; pushHistory(); renderCanvas(); });
    var gr = document.getElementById('thTxtGrad');
    if (gr) gr.addEventListener('change', function () { layer.useGradient = gr.checked; pushHistory(); renderCanvas(); });
    var pl = document.getElementById('thTxtPlate');
    if (pl) pl.addEventListener('change', function () { layer.plateEnabled = pl.checked; pushHistory(); renderInspector(); renderCanvas(); });

    var c1 = document.getElementById('thTxtC1');
    if (c1) { c1.addEventListener('input', function () { layer.fillColor = c1.value; renderCanvas(); }); c1.addEventListener('change', pushHistory); }
    var c2 = document.getElementById('thTxtC2');
    if (c2) { c2.addEventListener('input', function () { layer.fillColor2 = c2.value; renderCanvas(); }); c2.addEventListener('change', pushHistory); }
    var sc = document.getElementById('thTxtStrokeC');
    if (sc) { sc.addEventListener('input', function () { layer.strokeColor = sc.value; renderCanvas(); }); sc.addEventListener('change', pushHistory); }
    var pc = document.getElementById('thTxtPlateC');
    if (pc) { pc.addEventListener('input', function () { layer.plateColor = pc.value; renderCanvas(); }); pc.addEventListener('change', pushHistory); }

    bindRange('thTxtSize', 'px', function (v) { layer.fontSize = v; });
    bindRange('thTxtSkew', '°', function (v) { layer.skewX = v; });
    bindRange('thTxtLh', '', function (v) { layer.lineHeight = v; });
    bindRange('thTxtStrokeW', 'px', function (v) { layer.strokeWidth = v; });
    bindRange('thTxtExtrude', 'px', function (v) { layer.extrudeDepth = v; });
    bindRange('thTxtShadow', 'px', function (v) { layer.shadowBlur = v; });

    var gBtns = inspBodyEl.querySelectorAll('[data-tgrad]');
    gBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        var preset = TEXT_GRADIENTS[Number(b.getAttribute('data-tgrad'))];
        if (!preset) return;
        layer.useGradient = true;
        layer.fillColor = preset.c1;
        layer.fillColor2 = preset.c2;
        pushHistory();
        renderInspector();
        renderCanvas();
      });
    });
  }

  var thumbRmbgBusy = false;

  function parseThumbAiProgress(info) {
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

  function resolveThumbAiCanvas(res, targetW, targetH) {
    return new Promise(function (resolve, reject) {
      if (res && res.canvas && res.canvas.width > 0 && res.canvas.height > 0) {
        var out = document.createElement('canvas');
        out.width = targetW;
        out.height = targetH;
        var og = out.getContext('2d');
        if (!og) { reject(new Error('Canvas 2D недоступен')); return; }
        og.imageSmoothingEnabled = true;
        og.imageSmoothingQuality = 'high';
        og.clearRect(0, 0, targetW, targetH);
        og.drawImage(res.canvas, 0, 0, targetW, targetH);
        resolve(out);
        return;
      }
      if (res && res.blob) {
        var objUrl = URL.createObjectURL(res.blob);
        var img = new Image();
        img.onload = function () {
          URL.revokeObjectURL(objUrl);
          var out2 = document.createElement('canvas');
          out2.width = targetW;
          out2.height = targetH;
          var og2 = out2.getContext('2d');
          if (!og2) { reject(new Error('Canvas 2D недоступен')); return; }
          og2.imageSmoothingEnabled = true;
          og2.imageSmoothingQuality = 'high';
          og2.clearRect(0, 0, targetW, targetH);
          og2.drawImage(img, 0, 0, targetW, targetH);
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

  function runCutoutLayerNeuralRmbg(layer) {
    if (!layer || layer.type !== 'cutout') return;
    if (thumbRmbgBusy) return;
    var rec = imageStore[layer.imageId];
    if (!rec || !rec.img) {
      toast('Исходное изображение слоя не найдено', 'err');
      return;
    }
    if (!window.STUDIO_AI || typeof window.STUDIO_AI.removeBackground !== 'function') {
      toast('Модуль нейро-вырезки фона (STUDIO_AI) недоступен', 'warn');
      return;
    }

    var srcW = Math.max(1, Math.round(rec.width || rec.img.naturalWidth || rec.img.width || 512));
    var srcH = Math.max(1, Math.round(rec.height || rec.img.naturalHeight || rec.img.height || 512));
    var offCanvas = document.createElement('canvas');
    offCanvas.width = srcW;
    offCanvas.height = srcH;
    var offCtx = offCanvas.getContext('2d');
    if (!offCtx) {
      toast('Canvas 2D недоступен', 'err');
      return;
    }
    offCtx.clearRect(0, 0, srcW, srcH);
    offCtx.drawImage(rec.img, 0, 0, srcW, srcH);

    thumbRmbgBusy = true;
    var btnEl = document.getElementById('thBtnCutoutAiRmbg');
    if (btnEl) btnEl.disabled = true;

    var prog = (window.STUDIO_API && window.STUDIO_API.progress) || (API && API.progress) || null;
    if (prog && typeof prog.show === 'function') {
      prog.show('Вырезка фона слоя (AI)', 'Инициализация модели RMBG / MODNet в браузере...', 4);
    }

    var targetLayerId = layer.id;
    var startImageId = layer.imageId;

    Promise.resolve()
      .then(function () {
        return window.STUDIO_AI.removeBackground(offCanvas, {
          onProgress: function (info) {
            var parsed = parseThumbAiProgress(info);
            if (prog && typeof prog.update === 'function') {
              prog.update(parsed.pct, parsed.sub);
            }
          }
        });
      })
      .then(function (res) {
        return resolveThumbAiCanvas(res, srcW, srcH);
      })
      .then(function (cutCanvas) {
        var liveLayer = null;
        for (var i = 0; i < state.layers.length; i++) {
          if (state.layers[i].id === targetLayerId) {
            liveLayer = state.layers[i];
            break;
          }
        }
        if (!liveLayer || liveLayer.imageId !== startImageId) return;

        var baseLabel = String(liveLayer.name || rec.name || 'Вырезка').replace(/\s*\(AI\)$/, '');
        var newImgId = registerImage(cutCanvas, baseLabel + ' (AI)');
        liveLayer.imageId = newImgId;
        delete cutoutCache[liveLayer.id];
        pushHistory();
        renderAll();
        toast('Фон слоя удалён нейросетью (AI) — настройте Rim Outline', 'ok');
      })
      .catch(function (err) {
        toast('Не удалось вырезать фон (AI): ' + (err && err.message ? err.message : 'ошибка модели'), 'err');
      })
      .then(function () {
        thumbRmbgBusy = false;
        if (prog && typeof prog.hide === 'function') prog.hide();
        var liveBtn = document.getElementById('thBtnCutoutAiRmbg');
        if (liveBtn) liveBtn.disabled = false;
      });
  }

  function bindCutoutInspector(layer) {
    var aiRmbgBtn = document.getElementById('thBtnCutoutAiRmbg');
    if (aiRmbgBtn) aiRmbgBtn.addEventListener('click', function () { runCutoutLayerNeuralRmbg(layer); });
    var rimOn = document.getElementById('thCutRimOn');
    if (rimOn) rimOn.addEventListener('change', function () { layer.rimEnabled = rimOn.checked; pushHistory(); renderCanvas(); });
    var shOn = document.getElementById('thCutShOn');
    if (shOn) shOn.addEventListener('change', function () { layer.shadowEnabled = shOn.checked; pushHistory(); renderCanvas(); });
    var rc = document.getElementById('thCutRimColor');
    if (rc) {
      rc.addEventListener('input', function () { layer.rimEnabled = true; layer.rimColor = rc.value; renderCanvas(); });
      rc.addEventListener('change', function () { pushHistory(); renderInspector(); });
    }
    inspBodyEl.querySelectorAll('[data-rim-preset]').forEach(function (dot) {
      dot.addEventListener('click', function () {
        layer.rimEnabled = true;
        layer.rimColor = dot.getAttribute('data-rim-preset');
        pushHistory();
        renderInspector();
        renderCanvas();
      });
    });
    bindRange('thCutRimW', 'px', function (v) { layer.rimWidth = v; });
    bindRange('thCutRimGlow', 'px', function (v) { layer.rimGlow = v; });
    bindRange('thCutShBlur', 'px', function (v) { layer.shadowBlur = v; });
    bindRange('thCutShY', 'px', function (v) { layer.shadowY = v; });
    bindRange('thCutBright', '%', function (v) { layer.brightness = v; });
    bindRange('thCutCont', '%', function (v) { layer.contrast = v; });
    bindRange('thCutSat', '%', function (v) { layer.saturate = v; });
  }

  function bindStampInspector(layer) {
    var lbl = document.getElementById('thStpLabel');
    if (lbl) {
      lbl.addEventListener('input', function () { layer.label = lbl.value; layer.name = lbl.value || layer.name; renderLayerList(); renderCanvas(); });
      lbl.addEventListener('change', pushHistory);
    }
    var c1 = document.getElementById('thStpC1');
    if (c1) { c1.addEventListener('input', function () { layer.color1 = c1.value; renderCanvas(); }); c1.addEventListener('change', pushHistory); }
    var c2 = document.getElementById('thStpC2');
    if (c2) { c2.addEventListener('input', function () { layer.color2 = c2.value; renderCanvas(); }); c2.addEventListener('change', pushHistory); }
    var sc = document.getElementById('thStpSC');
    if (sc) { sc.addEventListener('input', function () { layer.strokeColor = sc.value; renderCanvas(); }); sc.addEventListener('change', pushHistory); }
    bindRange('thStpSW', 'px', function (v) { layer.strokeWidth = v; });
    bindRange('thStpGlow', 'px', function (v) { layer.glow = v; });
  }

  function duplicateSelected() {
    var sel = getSelectedLayer();
    if (!sel) return;
    var clone = JSON.parse(JSON.stringify(sel));
    clone.id = uid(sel.type.slice(0, 3));
    clone.x += 28;
    clone.y += 28;
    clone.name = (clone.name || 'Слой') + ' (копия)';
    state.layers.push(clone);
    state.selectedId = clone.id;
    pushHistory();
    renderAll();
  }

  function deleteSelected() {
    var sel = getSelectedLayer();
    if (!sel) return;
    var idx = state.layers.findIndex(function (x) { return x.id === sel.id; });
    if (idx < 0) return;
    delete cutoutCache[sel.id];
    state.layers.splice(idx, 1);
    state.selectedId = null;
    pushHistory();
    renderAll();
  }

  function renderAll() {
    renderLayerList();
    renderInspector();
    renderPaletteUi();
    renderCanvas();
  }

  function syncPresetButtons() {
    document.querySelectorAll('#thPresetGrid [data-preset]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-preset') === state.presetId);
    });
  }

  // ── HD Export (PNG / JPEG / WebP), Live YouTube < 2 МБ Check & STUDIO_HANDOFF ─
  function getExportSettings() {
    var mime = exportFmtEl ? exportFmtEl.value : 'image/jpeg';
    if (mime !== 'image/png' && mime !== 'image/jpeg' && mime !== 'image/webp') {
      mime = 'image/jpeg';
    }
    var q = exportQualityEl ? clamp(Number(exportQualityEl.value) || 0.9, 0.6, 0.95) : 0.9;
    var ext = mime === 'image/jpeg' ? 'jpg' : (mime === 'image/webp' ? 'webp' : 'png');
    return { mime: mime, quality: mime === 'image/png' ? undefined : q, ext: ext };
  }

  function syncExportControlsUi() {
    var s = getExportSettings();
    if (exportQWrapEl) {
      exportQWrapEl.classList.toggle('is-hidden', s.mime === 'image/png');
    }
    if (exportQValEl && exportQualityEl) {
      exportQValEl.textContent = Math.round(Number(exportQualityEl.value) * 100) + '%';
    }
  }

  function formatMbRu(bytes) {
    if (!bytes || bytes <= 0) return '0 КБ';
    if (bytes < 1024 * 1024) {
      return Math.round(bytes / 1024) + ' КБ';
    }
    return (bytes / (1024 * 1024)).toFixed(2) + ' МБ';
  }

  function updateSizeBadgeFromBytes(bytes) {
    if (!sizeBadgeEl) return;
    if (!bytes || bytes <= 0) {
      sizeBadgeEl.className = 'th-size-badge';
      sizeBadgeEl.textContent = '—';
      return;
    }
    var ok = bytes <= YT_LIMIT_BYTES;
    sizeBadgeEl.className = 'th-size-badge ' + (ok ? 'is-ok' : 'is-over');
    sizeBadgeEl.textContent = formatMbRu(bytes) + (ok ? ' · YouTube OK' : ' · > 2 МБ');
  }

  function renderExportBlob(cb, silentError) {
    var out = document.createElement('canvas');
    out.width = state.width;
    out.height = state.height;
    var og = out.getContext('2d');
    if (!og) { cb(null, null); return; }
    var settings = getExportSettings();
    if (settings.mime === 'image/jpeg') {
      og.fillStyle = '#090a0d';
      og.fillRect(0, 0, state.width, state.height);
    }
    renderSceneToContext(og, state.width, state.height, false);
    var filename = 'gigastudio-thumb-' + state.width + 'x' + state.height + '.' + settings.ext;
    try {
      out.toBlob(function (blob) {
        cb(blob, filename);
      }, settings.mime, settings.quality);
    } catch (_e) {
      if (!silentError) toast('Ошибка экспорта изображения.', 'err');
      cb(null, filename);
    }
  }

  function scheduleSizeCheck() {
    if (sizeMeasureTimer) clearTimeout(sizeMeasureTimer);
    sizeMeasureTimer = setTimeout(function () {
      if (activeMainTab !== 'designer') return;
      var seq = ++sizeMeasureSeq;
      renderExportBlob(function (blob) {
        if (seq !== sizeMeasureSeq) return;
        updateSizeBadgeFromBytes(blob ? blob.size : 0);
      }, true);
    }, 240);
  }

  if (exportFmtEl) {
    exportFmtEl.addEventListener('change', function () {
      syncExportControlsUi();
      scheduleSizeCheck();
    });
  }
  if (exportQualityEl) {
    exportQualityEl.addEventListener('input', function () {
      syncExportControlsUi();
      scheduleSizeCheck();
    });
  }

  var lastDropBlob = null;
  var lastDropName = 'gigastudio-thumb.jpg';
  var lastDropPrevUrl = null;
  var dropModal = document.getElementById('thDropModal');
  var dropPreviewImg = document.getElementById('thDropPreview');
  var dropFileNameEl = document.getElementById('thDropFileName');
  var dropFileSizeEl = document.getElementById('thDropFileSize');
  var dropRoomInput = document.getElementById('thDropRoomInput');
  var dropOpenLink = document.getElementById('thDropModalOpen');

  function updateDropHref() {
    if (!dropOpenLink) return;
    var raw = dropRoomInput ? dropRoomInput.value.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 24) : '';
    dropOpenLink.href = raw.length >= 3
      ? '/studio/drop?room=' + encodeURIComponent(raw) + '&from=thumb&handoff=1'
      : '/studio/drop?from=thumb&handoff=1';
  }
  if (dropRoomInput) dropRoomInput.addEventListener('input', updateDropHref);

  function openP2pDropHandoff() {
    renderExportBlob(function (blob, filename) {
      if (!blob) return;
      lastDropBlob = blob;
      lastDropName = filename;

      var fileObj = typeof File === 'function'
        ? new File([blob], filename, { type: blob.type || 'image/jpeg' })
        : blob;

      var savePromise = (window.STUDIO_HANDOFF && typeof window.STUDIO_HANDOFF.save === 'function')
        ? Promise.resolve(window.STUDIO_HANDOFF.save('drop', fileObj, {
            name: filename,
            type: blob.type || 'image/jpeg',
            mimeType: blob.type || 'image/jpeg',
            size: blob.size,
            source: 'studio-thumb'
          })).catch(function () { return false; })
        : Promise.resolve(false);

      savePromise.then(function () {
        if (lastDropPrevUrl) URL.revokeObjectURL(lastDropPrevUrl);
        lastDropPrevUrl = URL.createObjectURL(blob);
        if (dropPreviewImg) dropPreviewImg.src = lastDropPrevUrl;
        if (dropFileNameEl) dropFileNameEl.textContent = filename;
        if (dropFileSizeEl) dropFileSizeEl.textContent = API.fmtBytes(blob.size);
        updateDropHref();
        if (dropModal) dropModal.classList.add('open');
        toast('Файл сохранён для P2P Drop (' + API.fmtBytes(blob.size) + ')', 'ok');
      });
    });
  }

  // ── Top Bar & Left Panel Event Wiring ──────────────────────────────────────
  var btnDl = document.getElementById('thBtnDownload');
  if (btnDl) btnDl.addEventListener('click', function () {
    renderExportBlob(function (blob, filename) {
      if (!blob) return;
      API.downloadBlob(blob, filename);
      updateSizeBadgeFromBytes(blob.size);
      toast('Скачано: ' + filename + ' (' + API.fmtBytes(blob.size) + ')', 'ok');
    });
  });

  var btnCopy = document.getElementById('thBtnCopy');
  if (btnCopy) btnCopy.addEventListener('click', function () {
    try {
      var out = document.createElement('canvas');
      out.width = state.width;
      out.height = state.height;
      var og = out.getContext('2d');
      if (!og) {
        toast('Контекст Canvas недоступен для копирования.', 'err');
        return;
      }
      renderSceneToContext(og, state.width, state.height, false);
      out.toBlob(function (blob) {
        if (!blob) {
          toast('Не удалось сформировать PNG для буфера обмена.', 'err');
          return;
        }
        try {
          if (navigator.clipboard && typeof navigator.clipboard.write === 'function' && typeof window.ClipboardItem === 'function') {
            navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })]).then(function () {
              toast('Превью скопировано в буфер обмена', 'ok');
            }).catch(function () {
              toast('Доступ к буферу обмена запрещён браузером (используйте HTTPS или кнопку Скачать).', 'err');
            });
          } else {
            toast('Clipboard API недоступен в этом контексте — нажмите «Скачать».', 'warn');
          }
        } catch (_clipErr) {
          toast('Не удалось записать изображение в буфер обмена.', 'err');
        }
      }, 'image/png');
    } catch (_err) {
      toast('Ошибка копирования изображения в буфер обмена.', 'err');
    }
  });

  var btnDrop = document.getElementById('thBtnP2pDrop');
  if (btnDrop) btnDrop.addEventListener('click', openP2pDropHandoff);

  var btnDropClose = document.getElementById('thDropModalClose');
  if (btnDropClose && dropModal) btnDropClose.addEventListener('click', function () { dropModal.classList.remove('open'); });
  if (dropModal) dropModal.addEventListener('click', function (ev) { if (ev.target === dropModal) dropModal.classList.remove('open'); });
  var btnDropDl = document.getElementById('thDropModalDl');
  if (btnDropDl) btnDropDl.addEventListener('click', function () {
    if (lastDropBlob) API.downloadBlob(lastDropBlob, lastDropName);
  });

  if (btnUndo) btnUndo.addEventListener('click', undo);
  if (btnRedo) btnRedo.addEventListener('click', redo);

  // Left panel sub-tabs
  document.querySelectorAll('.th-left-tab[data-left-tab]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var target = btn.getAttribute('data-left-tab');
      document.querySelectorAll('.th-left-tab[data-left-tab]').forEach(function (b) {
        b.classList.toggle('active', b === btn);
      });
      document.querySelectorAll('.th-left-pane[data-left-pane]').forEach(function (p) {
        p.classList.toggle('is-active', p.getAttribute('data-left-pane') === target);
      });
    });
  });

  // Canvas presets
  document.querySelectorAll('#thPresetGrid [data-preset]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var pid = btn.getAttribute('data-preset');
      var p = PRESETS[pid];
      if (!p) return;
      var oldW = state.width;
      var oldH = state.height;
      state.presetId = p.id;
      state.width = p.w;
      state.height = p.h;
      var rx = p.w / Math.max(1, oldW);
      var ry = p.h / Math.max(1, oldH);
      var rAvg = Math.min(rx, ry);
      state.layers.forEach(function (l) {
        l.x = Math.round(l.x * rx);
        l.y = Math.round(l.y * ry);
        l.scale = Number(clamp((l.scale || 1) * rAvg, 0.15, 4).toFixed(3));
      });
      syncCanvasSize(true);
      syncPresetButtons();
      pushHistory();
      renderAll();
      toast('Формат холста: ' + p.w + '×' + p.h + ' (' + p.name + ')', 'ok');
    });
  });

  // 8 Procedural Studio Backdrops (1-click)
  document.querySelectorAll('#thBackdropGrid [data-backdrop]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var kind = btn.getAttribute('data-backdrop') || 'cinema';
      aiSeed = Math.floor(Math.random() * 999999) + 1;
      applyProceduralBackdrop(kind, aiSeed, false);
    });
  });

  // Templates
  document.querySelectorAll('#thTplGrid [data-tpl]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      applyTemplate(btn.getAttribute('data-tpl'), false);
    });
  });

  // AI style chips & generate
  document.querySelectorAll('#thAiStyles [data-style]').forEach(function (chip) {
    chip.addEventListener('click', function () {
      selectedAiStyle = chip.getAttribute('data-style') || 'cinematic';
      document.querySelectorAll('#thAiStyles [data-style]').forEach(function (c) {
        c.classList.toggle('active', c === chip);
      });
    });
  });
  var aiGenBtn = document.getElementById('thAiGenBtn');
  if (aiGenBtn) aiGenBtn.addEventListener('click', generateAiImage);
  var aiSeedBtn = document.getElementById('thAiRandSeed');
  if (aiSeedBtn) aiSeedBtn.addEventListener('click', function () {
    aiSeed = Math.floor(Math.random() * 999999) + 1;
    if (state.bg.backdropId) {
      applyProceduralBackdrop(state.bg.backdropId, aiSeed, true);
      toast('Вариация фона обновлена (seed #' + aiSeed + ')', 'ok');
    } else {
      toast('Новый seed генерации: #' + aiSeed);
    }
  });

  // Element creation buttons
  var cutoutInput = document.getElementById('thCutoutFile');
  var btnAddCutout = document.getElementById('thBtnAddCutout');
  if (btnAddCutout && cutoutInput) {
    btnAddCutout.addEventListener('click', function () { cutoutInput.click(); });
    cutoutInput.addEventListener('change', function () {
      if (cutoutInput.files && cutoutInput.files[0]) handleImageFile(cutoutInput.files[0], false);
      cutoutInput.value = '';
    });
  }
  document.querySelectorAll('#thDemoCutouts [data-demo-cutout]').forEach(function (b) {
    b.addEventListener('click', function () { addDemoCutout(b.getAttribute('data-demo-cutout')); });
  });
  var btnFrom3d = document.getElementById('thBtnFrom3d');
  if (btnFrom3d) btnFrom3d.addEventListener('click', function () { switchMainTab('viewer3d'); });

  var btnAddTitle = document.getElementById('thBtnAddTitle');
  if (btnAddTitle) btnAddTitle.addEventListener('click', function () { addTextLayer(); });
  var btnAddSub = document.getElementById('thBtnAddSubtitle');
  if (btnAddSub) btnAddSub.addEventListener('click', function () {
    addTextLayer({
      name: 'Плашка',
      text: 'БЕЗ ПРАВИЛ · ЧАСТЬ 2',
      fontSize: Math.round(Math.min(state.width, state.height) * 0.068),
      rotation: -2,
      skewX: -6,
      fillColor: '#ffffff',
      fillColor2: '#e2e8f0',
      strokeWidth: 4,
      extrudeDepth: 0,
      plateEnabled: true,
      plateColor: '#e11d48',
      y: Math.round(state.height * 0.78)
    });
  });
  var btnAddComic = document.getElementById('thBtnAddComicText');
  if (btnAddComic) btnAddComic.addEventListener('click', function () {
    addTextLayer({
      name: 'Комикс-текст',
      text: 'ШОК!\nЭТО РАБОТАЕТ!',
      fontFamily: 'Rubik',
      fontSize: Math.round(Math.min(state.width, state.height) * 0.125),
      rotation: -7,
      skewX: -14,
      fillColor: '#fde047',
      fillColor2: '#e11d48',
      strokeWidth: 16,
      extrudeDepth: 14
    });
  });

  document.querySelectorAll('#thStampButtons [data-stamp]').forEach(function (b) {
    b.addEventListener('click', function () { addStampLayer(b.getAttribute('data-stamp')); });
  });

  var btnExtract = document.getElementById('thBtnExtractPalette');
  if (btnExtract) btnExtract.addEventListener('click', function () { extractPaletteFromCanvas(false); });

  var btnClearLayers = document.getElementById('thBtnClearLayers');
  if (btnClearLayers) btnClearLayers.addEventListener('click', function () {
    state.layers = [];
    state.selectedId = null;
    cutoutCache = {};
    pushHistory();
    renderAll();
    toast('Все слои очищены');
  });

  // Zoom & Safe Zone HUD
  var btnZoomOut = document.getElementById('thZoomOut');
  var btnZoomIn = document.getElementById('thZoomIn');
  var btnZoomFit = document.getElementById('thZoomFit');
  var btnSafe = document.getElementById('thToggleSafeZone');
  var btnSelBg = document.getElementById('thSelectBgBtn');
  if (btnZoomOut) btnZoomOut.addEventListener('click', function () { viewState.zoomMode = 'manual'; viewState.zoom = clamp(viewState.zoom * 0.85, 0.15, 2.5); applyStageZoom(); });
  if (btnZoomIn) btnZoomIn.addEventListener('click', function () { viewState.zoomMode = 'manual'; viewState.zoom = clamp(viewState.zoom * 1.18, 0.15, 2.5); applyStageZoom(); });
  if (btnZoomFit) btnZoomFit.addEventListener('click', function () { viewState.zoomMode = 'fit'; applyStageZoom(); });
  if (btnSafe) btnSafe.addEventListener('click', function () {
    viewState.showSafeZone = !viewState.showSafeZone;
    btnSafe.classList.toggle('active', viewState.showSafeZone);
    renderCanvas();
  });
  if (btnSelBg) btnSelBg.addEventListener('click', function () {
    state.selectedId = null;
    renderLayerList();
    renderInspector();
    renderCanvas();
  });

  // Keyboard shortcuts for Designer
  document.addEventListener('keydown', function (ev) {
    if (activeMainTab !== 'designer') return;
    var active = document.activeElement;
    var typing = active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.tagName === 'SELECT');
    if ((ev.ctrlKey || ev.metaKey) && !typing) {
      var k = ev.key.toLowerCase();
      if (k === 'z' && !ev.shiftKey) { ev.preventDefault(); undo(); return; }
      if (k === 'y' || (k === 'z' && ev.shiftKey)) { ev.preventDefault(); redo(); return; }
      if (k === 'd') { ev.preventDefault(); duplicateSelected(); return; }
    }
    if (typing) return;
    var sel = getSelectedLayer();
    if (!sel) return;
    if (ev.key === 'Delete' || ev.key === 'Backspace') {
      ev.preventDefault();
      deleteSelected();
    } else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight' || ev.key === 'ArrowUp' || ev.key === 'ArrowDown') {
      ev.preventDefault();
      var step = ev.shiftKey ? 14 : 2;
      if (ev.key === 'ArrowLeft') sel.x -= step;
      if (ev.key === 'ArrowRight') sel.x += step;
      if (ev.key === 'ArrowUp') sel.y -= step;
      if (ev.key === 'ArrowDown') sel.y += step;
      renderCanvas();
    }
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TAB 2: LAZY THREE.JS 3D MODEL VIEWER (.glb / .gltf / .obj)
  // ═══════════════════════════════════════════════════════════════════════════
  var v3d = {
    initialized: false,
    loading: false,
    running: false,
    THREE: null,
    OrbitControls: null,
    GLTFLoader: null,
    OBJLoader: null,
    renderer: null,
    scene: null,
    camera: null,
    controls: null,
    lightsGroup: null,
    gridHelper: null,
    modelGroup: null,
    mixer: null,
    animPlaying: true,
    clock: null,
    rafId: 0,
    turntable: true,
    spinSpeed: 2.0,
    lightPreset: 'studio',
    origMaterials: [],
    wireMat: null,
    currentDemo: 'crystal',
    currentName: 'Кристалл (Demo)',
    resizeObserver: null
  };

  var stage3dEl = document.getElementById('th3dStage');
  var canvas3dEl = document.getElementById('th3dCanvas');
  var loader3dEl = document.getElementById('th3dLoader');
  var loader3dMsgEl = document.getElementById('th3dLoaderMsg');

  function set3dLoader(show, msg) {
    if (loader3dMsgEl && msg) loader3dMsgEl.textContent = msg;
    if (loader3dEl) loader3dEl.classList.toggle('hidden', !show);
  }

  function formatInt(n) {
    return String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  }

  function disposeObject3D(obj) {
    if (!obj) return;
    obj.traverse(function (node) {
      if (node.geometry && typeof node.geometry.dispose === 'function') node.geometry.dispose();
      if (node.material) {
        var mats = Array.isArray(node.material) ? node.material : [node.material];
        mats.forEach(function (m) {
          if (m && m !== v3d.wireMat && typeof m.dispose === 'function') m.dispose();
        });
      }
    });
  }

  function update3dTelemetry() {
    if (!v3d.modelGroup || !v3d.THREE) return;
    var tris = 0;
    var verts = 0;
    var meshes = 0;
    var matSet = new Set();

    v3d.modelGroup.traverse(function (node) {
      if (!node.isMesh || !node.geometry) return;
      meshes += 1;
      var pos = node.geometry.attributes && node.geometry.attributes.position;
      if (pos) verts += pos.count;
      if (node.geometry.index) tris += Math.floor(node.geometry.index.count / 3);
      else if (pos) tris += Math.floor(pos.count / 3);
      var mats = Array.isArray(node.material) ? node.material : [node.material];
      mats.forEach(function (m) { if (m) matSet.add(m); });
    });

    var box = new v3d.THREE.Box3().setFromObject(v3d.modelGroup);
    var size = new v3d.THREE.Vector3();
    box.getSize(size);

    var setTxt = function (id, val) {
      var el = document.getElementById(id);
      if (el) el.textContent = val;
    };
    setTxt('th3dHudTris', formatInt(tris));
    setTxt('th3dHudMeshes', String(meshes));
    setTxt('th3dHudName', v3d.currentName);
    setTxt('th3dStatTris', formatInt(tris));
    setTxt('th3dStatVerts', formatInt(verts));
    setTxt('th3dStatMeshes', String(meshes));
    setTxt('th3dStatMats', String(matSet.size));
    setTxt('th3dStatBbox', 'Габариты: ' + size.x.toFixed(2) + ' × ' + size.y.toFixed(2) + ' × ' + size.z.toFixed(2));
  }

  function setActive3dModel(rootObj, name, animations) {
    var THREE = v3d.THREE;
    if (!THREE || !v3d.scene) return;
    if (v3d.mixer) { v3d.mixer.stopAllAction(); v3d.mixer = null; }
    if (v3d.modelGroup) {
      v3d.origMaterials.forEach(function (entry) {
        entry.mesh.material = entry.mat;
      });
      v3d.scene.remove(v3d.modelGroup);
      disposeObject3D(v3d.modelGroup);
    }

    var wrapper = new THREE.Group();
    wrapper.add(rootObj);
    wrapper.updateMatrixWorld(true);
    var box = new THREE.Box3().setFromObject(rootObj);
    var size = new THREE.Vector3();
    var center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    var maxDim = Math.max(size.x, size.y, size.z, 0.001);
    var scaleFactor = 2.9 / maxDim;
    rootObj.scale.multiplyScalar(scaleFactor);
    rootObj.position.set(-center.x * scaleFactor, -center.y * scaleFactor, -center.z * scaleFactor);

    v3d.origMaterials = [];
    rootObj.traverse(function (node) {
      if (node.isMesh) {
        node.castShadow = true;
        node.receiveShadow = true;
        v3d.origMaterials.push({ mesh: node, mat: node.material });
      }
    });

    v3d.modelGroup = wrapper;
    v3d.currentName = name || '3D Модель';
    v3d.scene.add(wrapper);

    var animWrap = document.getElementById('th3dAnimWrap');
    if (animations && animations.length) {
      v3d.mixer = new THREE.AnimationMixer(rootObj);
      animations.forEach(function (clip) {
        v3d.mixer.clipAction(clip).play();
      });
      v3d.animPlaying = true;
      if (animWrap) animWrap.style.display = 'block';
    } else if (animWrap) {
      animWrap.style.display = 'none';
    }

    apply3dLightingPreset(v3d.lightPreset);
    reset3dCamera();
    update3dTelemetry();
  }

  function buildProceduralDemo(kind) {
    var THREE = v3d.THREE;
    var root = new THREE.Group();

    if (kind === 'mecha') {
      var armorMat = new THREE.MeshStandardMaterial({ color: 0x1e2430, metalness: 0.8, roughness: 0.26 });
      var trimMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.88, roughness: 0.2 });
      var visorMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 2.0, metalness: 0.2, roughness: 0.12 });
      var accentMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, emissive: 0xbe123c, emissiveIntensity: 1.5, metalness: 0.3, roughness: 0.25 });

      var head = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 1), armorMat);
      head.scale.set(1.05, 1.15, 0.95);
      root.add(head);

      var visor = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.34, 0.48), visorMat);
      visor.position.set(0, 0.12, 0.72);
      root.add(visor);

      var jaw = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.36, 0.56, 6), trimMat);
      jaw.position.set(0, -0.78, 0.15);
      root.add(jaw);

      for (var side = -1; side <= 1; side += 2) {
        var fin = new THREE.Mesh(new THREE.ConeGeometry(0.26, 1.15, 4), trimMat);
        fin.position.set(side * 0.92, 0.68, -0.1);
        fin.rotation.z = -side * 0.45;
        root.add(fin);

        var pod = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.36, 12), accentMat);
        pod.rotation.z = Math.PI * 0.5;
        pod.position.set(side * 1.06, 0.08, 0.04);
        root.add(pod);
      }

      var halo = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.075, 16, 48), trimMat);
      halo.rotation.x = Math.PI * 0.38;
      root.add(halo);

      setActive3dModel(root, 'Меха-ядро (Demo)', []);
      return;
    }

    // Default: Darkroom Amber & Titanium Crystal Core
    var coreMat = new THREE.MeshPhysicalMaterial({
      color: 0xf59e0b,
      emissive: 0xb45309,
      emissiveIntensity: 0.72,
      metalness: 0.3,
      roughness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      flatShading: true
    });
    var shardMat = new THREE.MeshStandardMaterial({
      color: 0xe11d48,
      emissive: 0x881337,
      emissiveIntensity: 0.58,
      metalness: 0.45,
      roughness: 0.18,
      flatShading: true
    });
    var ringMat = new THREE.MeshStandardMaterial({
      color: 0xdbe2ec,
      metalness: 0.92,
      roughness: 0.18
    });

    var core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.88, 1), coreMat);
    core.scale.set(0.88, 1.38, 0.88);
    root.add(core);

    var ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.065, 18, 64), ringMat);
    ring1.rotation.set(0.55, 0.3, 0.2);
    root.add(ring1);

    var ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.045, 14, 64), ringMat);
    ring2.rotation.set(-0.7, 0.6, 0.8);
    root.add(ring2);

    for (var i = 0; i < 6; i++) {
      var ang = (i / 6) * Math.PI * 2;
      var shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), shardMat);
      shard.scale.set(0.65, 1.9, 0.65);
      shard.position.set(Math.cos(ang) * 1.48, Math.sin(ang * 2) * 0.42, Math.sin(ang) * 1.48);
      shard.rotation.set(ang * 0.5, ang, 0.4);
      root.add(shard);
    }

    setActive3dModel(root, 'Кристалл-ядро (Demo)', []);
  }

  function apply3dLightingPreset(preset) {
    var THREE = v3d.THREE;
    if (!THREE || !v3d.scene || !v3d.lightsGroup) return;
    v3d.lightPreset = preset;

    while (v3d.lightsGroup.children.length) {
      v3d.lightsGroup.remove(v3d.lightsGroup.children[0]);
    }

    v3d.origMaterials.forEach(function (entry) {
      entry.mesh.material = entry.mat;
    });

    if (preset === 'cyberpunk') {
      var ambC = new THREE.HemisphereLight(0x94a3b8, 0x1c1018, 0.75);
      var keyC = new THREE.DirectionalLight(0x38bdf8, 2.5);
      keyC.position.set(4, 5, 4);
      var rimC = new THREE.DirectionalLight(0xe11d48, 2.9);
      rimC.position.set(-4.5, 2.5, -3.5);
      var ptC = new THREE.PointLight(0xf59e0b, 2.8, 14);
      ptC.position.set(0, -2.5, 3);
      v3d.lightsGroup.add(ambC, keyC, rimC, ptC);
      if (stage3dEl && !stage3dEl.classList.contains('is-transparent-bg')) {
        stage3dEl.style.background = 'radial-gradient(circle at 50% 45%, #1d121a 0%, #090b10 72%)';
      }
    } else if (preset === 'golden') {
      var ambG = new THREE.HemisphereLight(0xfde68a, 0x1f1916, 0.85);
      var keyG = new THREE.DirectionalLight(0xff9f43, 3.2);
      keyG.position.set(5, 3.5, 4);
      var rimG = new THREE.DirectionalLight(0xf59e0b, 2.2);
      rimG.position.set(-4, 4, -4);
      var fillG = new THREE.DirectionalLight(0x94a3b8, 0.85);
      fillG.position.set(-3, -2, 3);
      v3d.lightsGroup.add(ambG, keyG, rimG, fillG);
      if (stage3dEl && !stage3dEl.classList.contains('is-transparent-bg')) {
        stage3dEl.style.background = 'radial-gradient(circle at 50% 45%, #271b12 0%, #0b0a0e 72%)';
      }
    } else if (preset === 'wireframe') {
      var ambW = new THREE.AmbientLight(0xffffff, 1.4);
      v3d.lightsGroup.add(ambW);
      if (!v3d.wireMat) {
        v3d.wireMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, wireframe: true });
      }
      v3d.origMaterials.forEach(function (entry) {
        entry.mesh.material = v3d.wireMat;
      });
      if (stage3dEl && !stage3dEl.classList.contains('is-transparent-bg')) {
        stage3dEl.style.background = 'radial-gradient(circle at 50% 45%, #181410 0%, #07080b 75%)';
      }
    } else {
      var ambS = new THREE.HemisphereLight(0xf8fafc, 0x1e2430, 0.95);
      var keyS = new THREE.DirectionalLight(0xffffff, 2.6);
      keyS.position.set(4.5, 6, 5);
      var fillS = new THREE.DirectionalLight(0xfef3c7, 1.25);
      fillS.position.set(-5, 2.5, 3);
      var rimS = new THREE.DirectionalLight(0xcbd5e1, 1.75);
      rimS.position.set(0, 4, -5);
      v3d.lightsGroup.add(ambS, keyS, fillS, rimS);
      if (stage3dEl && !stage3dEl.classList.contains('is-transparent-bg')) {
        stage3dEl.style.background = 'radial-gradient(circle at 50% 42%, #181c24 0%, #090b0f 72%)';
      }
    }

    document.querySelectorAll('#th3dLightPresets [data-light]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-light') === preset);
    });
  }

  function reset3dCamera() {
    if (!v3d.camera || !v3d.controls) return;
    v3d.camera.position.set(0, 1.15, 4.7);
    v3d.controls.target.set(0, 0, 0);
    v3d.controls.update();
  }

  function resize3dViewport() {
    if (!v3d.renderer || !v3d.camera || !stage3dEl) return;
    var w = Math.max(200, stage3dEl.clientWidth);
    var h = Math.max(200, stage3dEl.clientHeight);
    v3d.camera.aspect = w / h;
    v3d.camera.updateProjectionMatrix();
    v3d.renderer.setSize(w, h, false);
  }

  function loop3d() {
    if (!v3d.running) return;
    v3d.rafId = requestAnimationFrame(loop3d);
    var dt = v3d.clock ? v3d.clock.getDelta() : 0.016;
    if (v3d.mixer && v3d.animPlaying) v3d.mixer.update(dt);
    if (v3d.controls) {
      v3d.controls.autoRotate = v3d.turntable;
      v3d.controls.autoRotateSpeed = v3d.spinSpeed;
      v3d.controls.update();
    }
    if (v3d.renderer && v3d.scene && v3d.camera) {
      v3d.renderer.render(v3d.scene, v3d.camera);
    }
  }

  function start3dLoop() {
    if (!v3d.initialized || v3d.running) return;
    v3d.running = true;
    resize3dViewport();
    loop3d();
  }

  function stop3dLoop() {
    v3d.running = false;
    if (v3d.rafId) {
      cancelAnimationFrame(v3d.rafId);
      v3d.rafId = 0;
    }
  }

  function init3dViewerLazy() {
    if (v3d.initialized) {
      start3dLoop();
      return;
    }
    if (v3d.loading) return;
    v3d.loading = true;
    set3dLoader(true, 'Загрузка Three.js + GLTFLoader + OBJLoader...');

    Promise.all([
      import('three'),
      import('three/addons/controls/OrbitControls.js'),
      import('three/addons/loaders/GLTFLoader.js'),
      import('three/addons/loaders/OBJLoader.js')
    ]).then(function (mods) {
      var THREE = mods[0];
      v3d.THREE = THREE;
      v3d.OrbitControls = mods[1].OrbitControls;
      v3d.GLTFLoader = mods[2].GLTFLoader;
      v3d.OBJLoader = mods[3].OBJLoader;

      var renderer = new THREE.WebGLRenderer({
        canvas: canvas3dEl,
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: true
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;
      renderer.setClearColor(0x000000, 0);

      var scene = new THREE.Scene();
      var camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.05, 100);
      camera.position.set(0, 1.15, 4.7);

      var controls = new v3d.OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.07;
      controls.autoRotate = v3d.turntable;
      controls.autoRotateSpeed = v3d.spinSpeed;

      var lightsGroup = new THREE.Group();
      scene.add(lightsGroup);

      var gridHelper = new THREE.GridHelper(10, 20, 0x946a24, 0x20242e);
      gridHelper.position.y = -1.55;
      scene.add(gridHelper);

      v3d.renderer = renderer;
      v3d.scene = scene;
      v3d.camera = camera;
      v3d.controls = controls;
      v3d.lightsGroup = lightsGroup;
      v3d.gridHelper = gridHelper;
      v3d.clock = new THREE.Clock();
      v3d.initialized = true;
      v3d.loading = false;

      buildProceduralDemo(v3d.currentDemo);
      resize3dViewport();
      set3dLoader(false);

      if (typeof ResizeObserver === 'function' && stage3dEl) {
        v3d.resizeObserver = new ResizeObserver(function () {
          if (activeMainTab === 'viewer3d') resize3dViewport();
        });
        v3d.resizeObserver.observe(stage3dEl);
      }

      if (activeMainTab === 'viewer3d') start3dLoop();
      toast('3D-движок Three.js готов — перетащите .glb, .gltf или .obj', 'ok');
    }).catch(function (err) {
      v3d.loading = false;
      set3dLoader(true, 'Не удалось загрузить Three.js CDN (' + String(err && err.message ? err.message : err) + ')');
      toast('Ошибка загрузки Three.js CDN.', 'err');
    });
  }

  function load3dFile(file) {
    if (!file) return;
    if (!v3d.initialized) {
      toast('Подождите загрузки 3D-движка...', 'warn');
      return;
    }
    var name = file.name || 'model';
    var lower = name.toLowerCase();
    set3dLoader(true, 'Парсинг 3D-модели ' + name + '...');

    if (lower.endsWith('.glb') || lower.endsWith('.gltf')) {
      var loader = new v3d.GLTFLoader();
      var reader = new FileReader();
      reader.onload = function () {
        try {
          loader.parse(
            reader.result,
            '',
            function (gltf) {
              set3dLoader(false);
              setActive3dModel(gltf.scene, name, gltf.animations || []);
              toast('Модель загружена: ' + name, 'ok');
            },
            function (e) {
              set3dLoader(false);
              toast('Ошибка парсинга GLTF/GLB: ' + String(e && e.message ? e.message : 'проверьте файл'), 'err');
            }
          );
        } catch (_e) {
          set3dLoader(false);
          toast('Не удалось открыть GLB/GLTF.', 'err');
        }
      };
      reader.onerror = function () { set3dLoader(false); toast('Ошибка чтения файла.', 'err'); };
      if (lower.endsWith('.glb')) reader.readAsArrayBuffer(file);
      else reader.readAsText(file);
    } else if (lower.endsWith('.obj')) {
      var objLoader = new v3d.OBJLoader();
      var r2 = new FileReader();
      r2.onload = function () {
        try {
          var obj = objLoader.parse(String(r2.result || ''));
          var defaultMat = new v3d.THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.35, roughness: 0.42 });
          obj.traverse(function (n) {
            if (n.isMesh && !n.material) n.material = defaultMat;
          });
          set3dLoader(false);
          setActive3dModel(obj, name, []);
          toast('OBJ-модель загружена: ' + name, 'ok');
        } catch (_e) {
          set3dLoader(false);
          toast('Ошибка парсинга .obj файла.', 'err');
        }
      };
      r2.onerror = function () { set3dLoader(false); toast('Ошибка чтения файла.', 'err'); };
      r2.readAsText(file);
    } else {
      set3dLoader(false);
      toast('Поддерживаются форматы .glb, .gltf и .obj.', 'warn');
    }
  }

  function trimTransparentCanvas(srcCanvas) {
    var w = srcCanvas.width;
    var h = srcCanvas.height;
    var g = srcCanvas.getContext('2d', { willReadFrequently: true });
    if (!g) return srcCanvas;
    var data = g.getImageData(0, 0, w, h).data;
    var minX = w, minY = h, maxX = 0, maxY = 0, found = false;
    for (var y = 0; y < h; y += 2) {
      for (var x = 0; x < w; x += 2) {
        if (data[(y * w + x) * 4 + 3] > 12) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
          found = true;
        }
      }
    }
    if (!found) return srcCanvas;
    var pad = 16;
    minX = Math.max(0, minX - pad);
    minY = Math.max(0, minY - pad);
    maxX = Math.min(w - 1, maxX + pad);
    maxY = Math.min(h - 1, maxY + pad);
    var cw = Math.max(16, maxX - minX + 1);
    var ch = Math.max(16, maxY - minY + 1);
    var out = document.createElement('canvas');
    out.width = cw;
    out.height = ch;
    var og = out.getContext('2d');
    if (og) og.drawImage(srcCanvas, minX, minY, cw, ch, 0, 0, cw, ch);
    return out;
  }

  function capture3dTransparentSnapshot(sendToThumb) {
    if (!v3d.initialized || !v3d.renderer || !v3d.scene || !v3d.camera) {
      toast('3D-движок ещё загружается...', 'warn');
      return;
    }
    var prevGrid = v3d.gridHelper ? v3d.gridHelper.visible : false;
    if (v3d.gridHelper) v3d.gridHelper.visible = false;
    v3d.scene.background = null;
    v3d.renderer.setClearColor(0x000000, 0);
    v3d.renderer.render(v3d.scene, v3d.camera);

    var snap = document.createElement('canvas');
    snap.width = v3d.renderer.domElement.width;
    snap.height = v3d.renderer.domElement.height;
    var sg = snap.getContext('2d');
    if (sg) sg.drawImage(v3d.renderer.domElement, 0, 0);

    if (v3d.gridHelper) v3d.gridHelper.visible = prevGrid;
    v3d.renderer.render(v3d.scene, v3d.camera);

    var cropped = trimTransparentCanvas(snap);
    if (!sendToThumb) {
      cropped.toBlob(function (blob) {
        if (!blob) return;
        API.downloadBlob(blob, 'gigastudio-3d-render.png');
        toast('Прозрачный 3D-рендер скачан', 'ok');
      }, 'image/png');
      return;
    }

    var dataUrl = cropped.toDataURL('image/png');
    var img = new Image();
    img.onload = function () {
      var imgId = registerImage(img, '3D: ' + v3d.currentName.slice(0, 18));
      switchMainTab('designer');
      addCutoutLayer(imgId, '3D: ' + v3d.currentName.slice(0, 18), {
        x: Math.round(state.width * 0.72),
        y: Math.round(state.height * 0.52),
        rimEnabled: true,
        rimColor: '#f59e0b',
        rimWidth: 10,
        rimGlow: 22
      });
      toast('3D-рендер без фона добавлен слоем на превью', 'ok');
    };
    img.src = dataUrl;
  }

  // ── 3D Controls Event Wiring ───────────────────────────────────────────────
  var btnSnapToThumb = document.getElementById('th3dBtnSnapToThumb');
  if (btnSnapToThumb) btnSnapToThumb.addEventListener('click', function () { capture3dTransparentSnapshot(true); });
  var btnDl3dPng = document.getElementById('th3dBtnDownloadPng');
  if (btnDl3dPng) btnDl3dPng.addEventListener('click', function () { capture3dTransparentSnapshot(false); });

  var file3dInput = document.getElementById('th3dFileInput');
  var btn3dUpload = document.getElementById('th3dBtnUpload');
  if (btn3dUpload && file3dInput) {
    btn3dUpload.addEventListener('click', function () { file3dInput.click(); });
    file3dInput.addEventListener('change', function () {
      if (file3dInput.files && file3dInput.files[0]) load3dFile(file3dInput.files[0]);
      file3dInput.value = '';
    });
  }

  if (stage3dEl) {
    stage3dEl.addEventListener('dragover', function (ev) { ev.preventDefault(); stage3dEl.classList.add('is-drag'); });
    stage3dEl.addEventListener('dragleave', function (ev) { if (ev.target === stage3dEl) stage3dEl.classList.remove('is-drag'); });
    stage3dEl.addEventListener('drop', function (ev) {
      ev.preventDefault();
      stage3dEl.classList.remove('is-drag');
      var files = ev.dataTransfer && ev.dataTransfer.files ? ev.dataTransfer.files : [];
      if (files.length) load3dFile(files[0]);
    });
  }

  document.querySelectorAll('[data-demo-3d]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var kind = btn.getAttribute('data-demo-3d') || 'crystal';
      v3d.currentDemo = kind;
      document.querySelectorAll('[data-demo-3d]').forEach(function (b) { b.classList.toggle('active', b === btn); });
      if (v3d.initialized) buildProceduralDemo(kind);
    });
  });

  document.querySelectorAll('#th3dLightPresets [data-light]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      apply3dLightingPreset(btn.getAttribute('data-light') || 'studio');
    });
  });

  var btnResetCam = document.getElementById('th3dBtnResetCam');
  if (btnResetCam) btnResetCam.addEventListener('click', reset3dCamera);

  var btnTurntable = document.getElementById('th3dBtnTurntable');
  if (btnTurntable) btnTurntable.addEventListener('click', function () {
    v3d.turntable = !v3d.turntable;
    btnTurntable.classList.toggle('active', v3d.turntable);
  });

  var btnAnimToggle = document.getElementById('th3dBtnAnimToggle');
  if (btnAnimToggle) btnAnimToggle.addEventListener('click', function () {
    v3d.animPlaying = !v3d.animPlaying;
    btnAnimToggle.classList.toggle('active', v3d.animPlaying);
  });

  var exp3dEl = document.getElementById('th3dExposure');
  var exp3dVal = document.getElementById('th3dExpVal');
  if (exp3dEl) exp3dEl.addEventListener('input', function () {
    var v = Number(exp3dEl.value);
    if (exp3dVal) exp3dVal.textContent = v.toFixed(2);
    if (v3d.renderer) v3d.renderer.toneMappingExposure = v;
  });

  var spin3dEl = document.getElementById('th3dSpinSpeed');
  var spin3dVal = document.getElementById('th3dSpinVal');
  if (spin3dEl) spin3dEl.addEventListener('input', function () {
    v3d.spinSpeed = Number(spin3dEl.value);
    if (spin3dVal) spin3dVal.textContent = v3d.spinSpeed.toFixed(1);
  });

  var grid3dEl = document.getElementById('th3dShowGrid');
  if (grid3dEl) grid3dEl.addEventListener('change', function () {
    if (v3d.gridHelper) v3d.gridHelper.visible = grid3dEl.checked;
  });

  var trans3dEl = document.getElementById('th3dTransBg');
  if (trans3dEl && stage3dEl) trans3dEl.addEventListener('change', function () {
    stage3dEl.classList.toggle('is-transparent-bg', trans3dEl.checked);
    if (trans3dEl.checked) stage3dEl.style.background = '';
    else apply3dLightingPreset(v3d.lightPreset);
  });

  // ── Main Tab Switcher (Lazy Init Tab 2 ONLY on open) ───────────────────────
  function switchMainTab(tabId) {
    activeMainTab = tabId === 'viewer3d' ? 'viewer3d' : 'designer';
    var is3d = activeMainTab === 'viewer3d';

    var btnDes = document.getElementById('thTabBtnDesigner');
    var btn3d = document.getElementById('thTabBtn3d');
    var panDes = document.getElementById('thPanelDesigner');
    var pan3d = document.getElementById('thPanel3d');

    if (btnDes) { btnDes.classList.toggle('active', !is3d); btnDes.setAttribute('aria-selected', String(!is3d)); }
    if (btn3d) { btn3d.classList.toggle('active', is3d); btn3d.setAttribute('aria-selected', String(is3d)); }
    if (panDes) panDes.classList.toggle('is-active', !is3d);
    if (pan3d) pan3d.classList.toggle('is-active', is3d);

    if (is3d) {
      init3dViewerLazy();
    } else {
      stop3dLoop();
      setTimeout(applyStageZoom, 20);
    }
  }

  document.querySelectorAll('[data-th-tab]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      switchMainTab(btn.getAttribute('data-th-tab'));
    });
  });

  window.addEventListener('resize', function () {
    if (activeMainTab === 'designer') applyStageZoom();
    else if (v3d.initialized) resize3dViewport();
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      renderCanvas();
    }).catch(function () {});
  }

  // ── Boot with Signature Darkroom YouTube Template ──────────────────────────
  syncExportControlsUi();
  syncCanvasSize(true);
  applyTemplate('gaming', true);

  // ── Giga AI Live Studio Bridge ─────────────────────────────────────────────
  (function registerThumbAiBridge() {
    var THUMB_STYLE_PRESETS = {
      youtube_bold: {
        aiStyle: 'arena',
        bgKind: 'comic',
        bgColors: ['#0b0e14', '#1e1b4b', '#e11d48'],
        headline: {
          fontFamily: 'Russo One',
          fillColor: '#fef08a',
          fillColor2: '#f59e0b',
          strokeColor: '#090b10',
          strokeWidth: 16,
          extrudeDepth: 14,
          skewX: -10,
          rotation: -4,
          uppercase: true,
          useGradient: true,
          plateEnabled: false
        },
        subheadline: {
          fontFamily: 'Russo One',
          fillColor: '#ffffff',
          fillColor2: '#e2e8f0',
          strokeColor: '#090b10',
          strokeWidth: 8,
          extrudeDepth: 4,
          skewX: -6,
          rotation: -2,
          uppercase: true,
          useGradient: true,
          plateEnabled: true,
          plateColor: '#e11d48'
        },
        badge: { color1: '#e11d48', color2: '#f97316', strokeColor: '#ffffff' }
      },
      cinema: {
        aiStyle: 'cinematic',
        bgKind: 'cinema',
        bgColors: ['#08090d', '#181c26', '#f59e0b'],
        headline: {
          fontFamily: 'Unbounded',
          fillColor: '#f8fafc',
          fillColor2: '#cbd5e1',
          strokeColor: '#090b10',
          strokeWidth: 10,
          extrudeDepth: 8,
          skewX: -3,
          rotation: 0,
          uppercase: true,
          useGradient: true,
          plateEnabled: false
        },
        subheadline: {
          fontFamily: 'Inter',
          fillColor: '#fde68a',
          fillColor2: '#f59e0b',
          strokeColor: '#090b10',
          strokeWidth: 6,
          extrudeDepth: 2,
          skewX: 0,
          rotation: 0,
          uppercase: true,
          useGradient: true,
          plateEnabled: false,
          plateColor: '#1e293b'
        },
        badge: { color1: '#f59e0b', color2: '#d97706', strokeColor: '#140c02' }
      },
      minimal: {
        aiStyle: 'editorial',
        bgKind: 'editorial',
        bgColors: ['#0f172a', '#1e293b', '#334155'],
        headline: {
          fontFamily: 'Inter',
          fillColor: '#ffffff',
          fillColor2: '#e2e8f0',
          strokeColor: '#0f172a',
          strokeWidth: 4,
          extrudeDepth: 0,
          skewX: 0,
          rotation: 0,
          uppercase: false,
          useGradient: false,
          plateEnabled: false
        },
        subheadline: {
          fontFamily: 'Inter',
          fillColor: '#e2e8f0',
          fillColor2: '#cbd5e1',
          strokeColor: '#0f172a',
          strokeWidth: 3,
          extrudeDepth: 0,
          skewX: 0,
          rotation: 0,
          uppercase: false,
          useGradient: false,
          plateEnabled: true,
          plateColor: '#0f172a'
        },
        badge: { color1: '#10b981', color2: '#059669', strokeColor: '#ffffff' }
      },
      neon: {
        aiStyle: 'cyberpunk',
        bgKind: 'tokyo',
        bgColors: ['#050816', '#1e1b4b', '#d946ef'],
        headline: {
          fontFamily: 'Unbounded',
          fillColor: '#e0f2fe',
          fillColor2: '#38bdf8',
          strokeColor: '#050816',
          strokeWidth: 14,
          extrudeDepth: 12,
          skewX: -8,
          rotation: -3,
          uppercase: true,
          useGradient: true,
          plateEnabled: false
        },
        subheadline: {
          fontFamily: 'Russo One',
          fillColor: '#f5d0fe',
          fillColor2: '#d946ef',
          strokeColor: '#050816',
          strokeWidth: 8,
          extrudeDepth: 4,
          skewX: -6,
          rotation: -2,
          uppercase: true,
          useGradient: true,
          plateEnabled: true,
          plateColor: '#7c3aed'
        },
        badge: { color1: '#ec4899', color2: '#8b5cf6', strokeColor: '#ffffff' }
      }
    };

    function applyTextStyleObj(layer, styleObj) {
      if (!layer || !styleObj) return;
      layer.fontFamily = styleObj.fontFamily;
      layer.fillColor = styleObj.fillColor;
      layer.fillColor2 = styleObj.fillColor2;
      layer.strokeColor = styleObj.strokeColor;
      layer.strokeWidth = styleObj.strokeWidth;
      layer.extrudeDepth = styleObj.extrudeDepth;
      layer.skewX = styleObj.skewX;
      layer.rotation = styleObj.rotation;
      layer.uppercase = styleObj.uppercase;
      layer.useGradient = styleObj.useGradient;
      layer.plateEnabled = !!styleObj.plateEnabled;
      if (styleObj.plateColor) layer.plateColor = styleObj.plateColor;
    }

    function fitHeadlineFontSize(text, baseSize) {
      var lines = String(text || '').split('\n');
      var maxLen = 0;
      for (var i = 0; i < lines.length; i++) {
        if (lines[i].length > maxLen) maxLen = lines[i].length;
      }
      if (maxLen > 24) return Math.round(baseSize * 0.56);
      if (maxLen > 16) return Math.round(baseSize * 0.72);
      if (maxLen > 11) return Math.round(baseSize * 0.86);
      return baseSize;
    }

    window.GIGA_AI_STUDIO_BRIDGE = function (tool, cmd) {
      if (tool !== 'thumb') return { ok: false, error: 'tool_mismatch' };
      var c = (cmd && typeof cmd === 'object') ? cmd : {};
      var applied = [];

      if (activeMainTab !== 'designer') {
        switchMainTab('designer');
      }

      var textLayers = [];
      var badgeLayer = null;
      for (var i = 0; i < state.layers.length; i++) {
        var l = state.layers[i];
        if (l.type === 'text') {
          textLayers.push(l);
        } else if (l.type === 'stamp' && !badgeLayer && l.stampKind !== 'arrow' && l.stampKind !== 'circle') {
          badgeLayer = l;
        }
      }

      var presetKey = typeof c.stylePreset === 'string' ? c.stylePreset.trim().toLowerCase() : '';
      var sp = THUMB_STYLE_PRESETS[presetKey] || null;

      var headlineLayer = textLayers[0] || null;
      var subLayer = textLayers[1] || null;

      if (typeof c.headline === 'string' && c.headline.trim()) {
        var hText = c.headline.trim();
        var baseHeadSize = Math.round(Math.min(state.width, state.height) * 0.165);
        var fittedHead = fitHeadlineFontSize(hText, baseHeadSize);
        if (headlineLayer) {
          headlineLayer.text = hText;
          headlineLayer.visible = true;
          headlineLayer.fontSize = clamp(fittedHead, 44, 150);
        } else {
          headlineLayer = addTextLayer({
            silent: true,
            name: 'Заголовок',
            text: hText,
            x: Math.round(state.width * 0.36),
            y: Math.round(state.height * 0.38),
            fontSize: clamp(fittedHead, 44, 150)
          });
        }
        state.selectedId = headlineLayer.id;
        applied.push('headline');
      }

      if (typeof c.subheadline === 'string') {
        var sText = c.subheadline.trim();
        if (sText) {
          var baseSubSize = Math.round(Math.min(state.width, state.height) * 0.088);
          var fittedSub = fitHeadlineFontSize(sText, baseSubSize);
          if (subLayer) {
            subLayer.text = sText;
            subLayer.visible = true;
            subLayer.fontSize = clamp(fittedSub, 30, 96);
          } else {
            subLayer = addTextLayer({
              silent: true,
              name: 'Подзаголовок',
              text: sText,
              x: Math.round(state.width * 0.38),
              y: Math.round(state.height * 0.72),
              fontSize: clamp(fittedSub, 30, 96),
              plateEnabled: true,
              plateColor: '#e11d48',
              extrudeDepth: 4,
              strokeWidth: 8
            });
          }
          if (!state.selectedId) state.selectedId = subLayer.id;
          applied.push('subheadline');
        } else if (subLayer) {
          subLayer.visible = false;
          applied.push('subheadline:hidden');
        }
      }

      if (typeof c.badge === 'string') {
        var bText = c.badge.trim();
        if (bText) {
          if (badgeLayer) {
            badgeLayer.label = bText;
            badgeLayer.name = 'Штамп: ' + bText.slice(0, 14);
            badgeLayer.visible = true;
          } else {
            badgeLayer = addStampLayer('hit', {
              silent: true,
              label: bText,
              name: 'Штамп: ' + bText.slice(0, 14),
              x: Math.round(state.width * 0.82),
              y: Math.round(state.height * 0.17),
              rotation: 8
            });
          }
          applied.push('badge');
        } else if (badgeLayer) {
          badgeLayer.visible = false;
          applied.push('badge:hidden');
        }
      }

      var bgPrompt = typeof c.bgPrompt === 'string' ? c.bgPrompt.trim() : '';

      if (sp) {
        selectedAiStyle = sp.aiStyle;
        document.querySelectorAll('#thAiStyles [data-style]').forEach(function (chip) {
          chip.classList.toggle('active', chip.getAttribute('data-style') === selectedAiStyle);
        });
        state.bg.colorA = sp.bgColors[0];
        state.bg.colorB = sp.bgColors[1];
        state.bg.colorC = sp.bgColors[2];
        if (!bgPrompt) {
          applyProceduralBackdrop(sp.bgKind, aiSeed, true);
        }
        applyTextStyleObj(headlineLayer, sp.headline);
        applyTextStyleObj(subLayer, sp.subheadline);
        if (badgeLayer && sp.badge) {
          badgeLayer.color1 = sp.badge.color1;
          badgeLayer.color2 = sp.badge.color2;
          badgeLayer.strokeColor = sp.badge.strokeColor;
        }
        applied.push('stylePreset:' + presetKey);
      }

      pushHistory();
      renderAll();
      extractPaletteFromCanvas(true);

      if (bgPrompt) {
        var promptEl = document.getElementById('thAiPrompt');
        var targetEl = document.getElementById('thAiTarget');
        if (promptEl) promptEl.value = bgPrompt;
        if (targetEl) targetEl.value = 'bg';
        applied.push('bgPrompt');
        if (!aiGenerating) {
          generateAiImage();
        }
      }

      toast('Giga AI собрал обложку', 'ok');
      return { ok: true, applied: applied.length ? applied.join(', ') : 'updated' };
    };

    try {
      var rawPending = sessionStorage.getItem('giga_ai_pending_studio_cmd');
      if (rawPending) {
        var parsedPending = JSON.parse(rawPending);
        if (parsedPending && parsedPending.tool === 'thumb' && typeof parsedPending.ts === 'number' && (Date.now() - parsedPending.ts) < 120000) {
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

export function renderStudioThumbPage(options?: { publicBaseUrl?: string | null }): string {
  return renderStudioPage({
    activeTool: 'thumb',
    title: 'GigaStudio Превью & 3D — Конструктор Баннеров и 3D-Просмотрщик',
    subtitle:
      'Конструктор YouTube превью, баннеров Discord и Shorts со студийными фонами, серверным AI-прокси, YouTube-обводкой вырезок, 3D-текстом, проверкой 2 МБ и встроенным 3D-просмотрщиком .glb/.gltf/.obj.',
    extraHead: STUDIO_THUMB_EXTRA_HEAD,
    extraCss: STUDIO_THUMB_CSS,
    bodyHtml: renderThumbBodyHtml(),
    clientScript: STUDIO_THUMB_CLIENT_SCRIPT,
    publicBaseUrl: options?.publicBaseUrl ?? null,
  });
}
