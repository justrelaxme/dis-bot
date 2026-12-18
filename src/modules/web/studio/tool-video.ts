/**
 * GigaStudio Video (`/studio/video`) — браузерный нелинейный видеоредактор
 * уровня CapCut / DaVinci Cut Page (100% на клиенте, 0 загрузок на сервер, 0 водяных знаков).
 */

import { renderStudioPage } from './studio-shell.js';
import { studioIcon } from './studio-icons.js';

const SKIP_START_SVG =
  '<svg class="st-ico" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 5v14"/><polygon points="19,5 9,12 19,19" fill="currentColor" stroke="none"/></svg>';

export interface StudioVideoPageOptions {
  publicBaseUrl?: string | null;
}

const STUDIO_VIDEO_CSS = `
.st-ico {
  flex-shrink: 0;
  display: inline-block;
  vertical-align: middle;
}

.gv-app {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  background: var(--st-bg, #0b0c0f);
  color: var(--st-ink, #f1f3f7);
  user-select: none;
}

.gv-top-grid {
  flex: 1 1 auto;
  min-height: 0;
  display: grid;
  grid-template-columns: 248px minmax(0, 1fr) 284px;
  gap: 1px;
  background: var(--st-line, rgba(255, 255, 255, 0.09));
  overflow: hidden;
}

.st-sidebar.gv-left,
.st-sidebar.gv-right {
  width: auto;
  flex: none;
  min-height: 0;
  border-left: 0;
  border-right: 0;
  display: flex;
  flex-direction: column;
  background: var(--st-panel, #12141a);
  overflow: hidden;
}

.gv-panel-tabs {
  flex: 0 0 auto;
  display: flex;
  gap: 2px;
  padding: 6px 8px;
  border-radius: 0;
  border: 0;
  border-bottom: 1px solid var(--st-line, rgba(255, 255, 255, 0.09));
  background: #0e1015;
}

.gv-panel-tabs .st-tab {
  flex: 1 1 0;
  height: 28px;
  text-align: center;
  padding: 0 6px;
  font-size: 11.5px;
  font-weight: 600;
  border-radius: 5px;
  cursor: pointer;
  border: 1px solid transparent;
  background: transparent;
  color: var(--st-muted, #8b93a6);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  transition: background 0.14s ease, color 0.14s ease, border-color 0.14s ease;
}
.gv-panel-tabs .st-tab:hover {
  color: var(--st-ink, #f1f3f7);
  background: rgba(255, 255, 255, 0.04);
}
.gv-panel-tabs .st-tab.is-active {
  background: color-mix(in srgb, var(--st-accent, #f43f5e) 16%, #181b22);
  border-color: color-mix(in srgb, var(--st-accent, #f43f5e) 46%, transparent);
  color: #ffffff;
}

.gv-panel-scroll {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0;
}

.gv-panel-scroll::-webkit-scrollbar,
.gv-tl-scroll::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}
.gv-panel-scroll::-webkit-scrollbar-thumb,
.gv-tl-scroll::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.16);
  border-radius: 999px;
}

.gv-pane {
  display: none;
  flex-direction: column;
  gap: 0;
}
.gv-pane.is-active {
  display: flex;
}

.gv-bin-pad {
  padding: 10px 11px;
  display: flex;
  flex-direction: column;
  gap: 9px;
}

/* ── Left Media Bin & Dropzone ── */
.gv-drop {
  border: 1px dashed var(--st-line-hi, rgba(255, 255, 255, 0.18));
  border-radius: 7px;
  padding: 12px 10px;
  text-align: center;
  background: #0d0f14;
  transition: border-color 0.14s ease, background 0.14s ease;
  cursor: pointer;
}
.gv-drop:hover {
  border-color: color-mix(in srgb, var(--st-accent, #f43f5e) 55%, rgba(255, 255, 255, 0.2));
  background: #12151c;
}
.gv-drop.is-over {
  border-style: solid;
  border-color: var(--st-accent, #f43f5e);
  background: color-mix(in srgb, var(--st-accent, #f43f5e) 10%, #0d0f14);
}
.gv-drop-title {
  font-size: 12px;
  font-weight: 600;
  color: var(--st-ink, #f1f3f7);
}
.gv-drop-sub {
  font-size: 10.5px;
  font-family: var(--st-mono);
  color: var(--st-muted, #8b93a6);
  margin-top: 3px;
}

.gv-bin-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}

.gv-demo-btn {
  width: 100%;
  justify-content: center;
  background: var(--st-panel-2, #1a1d24);
  border: 1px solid var(--st-line-hi, rgba(255, 255, 255, 0.16));
  color: var(--st-ink, #f1f3f7);
  font-weight: 600;
}
.gv-demo-btn:hover {
  background: var(--st-panel-3, #222630);
  border-color: color-mix(in srgb, var(--st-accent, #f43f5e) 52%, transparent);
  color: #ffffff;
}

.gv-media-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.gv-media-card {
  display: grid;
  grid-template-columns: 64px minmax(0, 1fr);
  gap: 8px;
  padding: 6px;
  border-radius: 6px;
  border: 1px solid var(--st-line, rgba(255, 255, 255, 0.09));
  background: #161820;
  align-items: center;
}
.gv-media-thumb {
  width: 64px;
  height: 42px;
  border-radius: 4px;
  overflow: hidden;
  background: #090b0f;
  border: 1px solid rgba(255, 255, 255, 0.06);
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #10b981;
}
.gv-media-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.gv-media-badge {
  position: absolute;
  right: 3px;
  bottom: 3px;
  font-family: var(--st-mono);
  font-size: 9px;
  font-weight: 600;
  padding: 1px 4px;
  border-radius: 3px;
  background: rgba(11, 12, 15, 0.86);
  color: #e2e8f0;
}
.gv-media-meta {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.gv-media-name {
  font-size: 11.5px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.gv-media-info {
  font-size: 10px;
  font-family: var(--st-mono);
  color: var(--st-muted, #8b93a6);
}
.gv-media-btns {
  display: flex;
  gap: 4px;
  margin-top: 2px;
}

/* ── LUT Grid & Text Presets ── */
.gv-lut-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}
.gv-lut-card {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 5px;
  border-radius: 6px;
  border: 1px solid var(--st-line, rgba(255, 255, 255, 0.09));
  background: #161820;
  cursor: pointer;
  text-align: left;
  transition: border-color 0.14s ease, background 0.14s ease;
}
.gv-lut-card:hover {
  border-color: var(--st-line-hi, rgba(255, 255, 255, 0.24));
  background: #1c1f29;
}
.gv-lut-card.is-active {
  border-color: var(--st-accent, #f43f5e);
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--st-accent, #f43f5e) 50%, transparent);
}
.gv-lut-swatch {
  height: 34px;
  border-radius: 4px;
  position: relative;
  overflow: hidden;
}
.gv-lut-tag {
  position: absolute;
  right: 4px;
  bottom: 4px;
  font-family: var(--st-mono);
  font-size: 9px;
  font-weight: 700;
  padding: 1px 4px;
  border-radius: 3px;
  background: rgba(11, 12, 15, 0.78);
  color: #f1f3f7;
}
.gv-lut-name {
  font-size: 11px;
  font-weight: 600;
  color: var(--st-ink, #f1f3f7);
}

.gv-preset-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.gv-text-preset {
  padding: 8px 9px;
  border-radius: 6px;
  border: 1px solid var(--st-line, rgba(255, 255, 255, 0.09));
  background: #161820;
  cursor: pointer;
  text-align: left;
  display: flex;
  flex-direction: column;
  gap: 4px;
  transition: border-color 0.14s ease, background 0.14s ease;
}
.gv-text-preset:hover {
  border-color: var(--st-accent, #f43f5e);
  background: #1c1f29;
}
.gv-text-preset-sample {
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.02em;
}
.gv-text-preset-meta {
  font-size: 10px;
  font-family: var(--st-mono);
  color: var(--st-muted, #8b93a6);
}

/* ── Center Preview Monitor + Transport ── */
.st-stage.gv-center {
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  justify-content: flex-start;
  background: #07080b;
  position: relative;
}

.gv-monitor-wrap {
  flex: 1 1 auto;
  min-height: 0;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 14px;
  overflow: hidden;
  background: #07080b;
}

#vidPreviewCanvas {
  max-width: 100%;
  max-height: 100%;
  width: auto;
  height: auto;
  display: block;
  background: #000000;
  border-radius: 4px;
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.8), 0 0 0 1px rgba(255, 255, 255, 0.1);
}

.gv-monitor-hud {
  position: absolute;
  top: 10px;
  left: 12px;
  right: 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  pointer-events: none;
  gap: 8px;
  z-index: 3;
}
.gv-hud-group {
  display: flex;
  align-items: center;
  gap: 5px;
}
.gv-badge {
  font-family: var(--st-mono);
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.02em;
  padding: 3px 8px;
  border-radius: 5px;
  background: rgba(15, 17, 22, 0.88);
  border: 1px solid rgba(255, 255, 255, 0.16);
  color: #d4d8e2;
  backdrop-filter: blur(6px);
  white-space: nowrap;
}
.gv-badge-ac {
  background: rgba(15, 17, 22, 0.88);
  border-color: rgba(244, 63, 94, 0.55);
  color: #fda4af;
}

.gv-empty-stage {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 24px;
  gap: 12px;
  background: rgba(11, 12, 15, 0.9);
  backdrop-filter: blur(4px);
  z-index: 5;
}
.gv-empty-stage.is-hidden {
  display: none;
}
.gv-empty-icon {
  width: 48px;
  height: 48px;
  border-radius: 10px;
  background: #161820;
  border: 1px solid color-mix(in srgb, var(--st-accent, #f43f5e) 42%, rgba(255, 255, 255, 0.12));
  color: var(--st-accent, #f43f5e);
  display: flex;
  align-items: center;
  justify-content: center;
}
.gv-empty-title {
  font-size: 16px;
  font-weight: 700;
  letter-spacing: -0.01em;
  color: var(--st-ink, #f1f3f7);
}
.gv-empty-desc {
  max-width: 430px;
  font-size: 12px;
  color: var(--st-muted, #8b93a6);
  line-height: 1.5;
}
.gv-empty-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  margin-top: 4px;
}

.gv-export-overlay {
  position: absolute;
  inset: 0;
  display: none;
  align-items: center;
  justify-content: center;
  background: rgba(7, 8, 11, 0.88);
  backdrop-filter: blur(6px);
  z-index: 12;
  padding: 20px;
}
.gv-export-overlay.is-active {
  display: flex;
}
.gv-export-modal {
  width: min(380px, 100%);
  padding: 16px;
  border-radius: 10px;
  background: var(--st-panel, #12141a);
  border: 1px solid var(--st-line-hi, rgba(255, 255, 255, 0.18));
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.78);
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.gv-progress-track {
  height: 6px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.1);
  overflow: hidden;
}
.gv-progress-fill {
  height: 100%;
  width: 0%;
  border-radius: 999px;
  background: var(--st-accent, #f43f5e);
  transition: width 0.12s linear;
}

/* ── Transport Bar ── */
.gv-transport {
  flex: 0 0 auto;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px 10px;
  padding: 7px 12px;
  background: #101218;
  border-top: 1px solid var(--st-line, rgba(255, 255, 255, 0.09));
}
.gv-tr-group {
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  flex-wrap: wrap;
}
.gv-timecode {
  font-family: var(--st-mono);
  font-variant-numeric: tabular-nums;
  font-size: 12px;
  font-weight: 600;
  padding: 4px 8px;
  border-radius: 5px;
  background: #090b0f;
  border: 1px solid var(--st-line, rgba(255, 255, 255, 0.1));
  color: var(--st-ink, #f1f3f7);
  white-space: nowrap;
}
.gv-timecode .gv-tc-dim {
  color: var(--st-muted, #8b93a6);
}

.gv-seg {
  display: inline-flex;
  padding: 2px;
  border-radius: 6px;
  background: #090b0f;
  border: 1px solid var(--st-line, rgba(255, 255, 255, 0.1));
  gap: 2px;
}
.gv-seg-btn {
  border: 0;
  background: transparent;
  color: var(--st-muted, #8b93a6);
  font-size: 11px;
  font-weight: 600;
  padding: 4px 7px;
  border-radius: 4px;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.12s ease, color 0.12s ease;
}
.gv-seg-btn:hover {
  color: var(--st-ink, #f1f3f7);
}
.gv-seg-btn.is-active {
  background: var(--st-panel-2, #1a1d24);
  color: #ffffff;
  box-shadow: inset 0 0 0 1px var(--st-line-hi, rgba(255, 255, 255, 0.16));
}

/* ── Right Inspector Flat Darkroom Sections (No Nested SaaS Cards) ── */
.st-sec.gv-sec-card,
.gv-sec-card {
  padding: 11px 12px;
  border-radius: 0;
  background: transparent;
  border: 0;
  border-bottom: 1px solid var(--st-line, rgba(255, 255, 255, 0.09));
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.gv-sec-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.07em;
  text-transform: uppercase;
  color: var(--st-muted, #8b93a6);
}
.gv-sec-head-title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.gv-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.gv-row-label {
  font-size: 11.5px;
  color: #c7ccd8;
}
.gv-row-val {
  font-family: var(--st-mono);
  font-variant-numeric: tabular-nums;
  font-size: 11px;
  color: var(--st-ink, #f1f3f7);
  font-weight: 600;
}

.gv-pill-grid {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 4px;
}
.gv-pill-grid-3 {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 4px;
}
.gv-pill-grid-2 {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 5px;
}
.gv-pill {
  padding: 5px 4px;
  border-radius: 5px;
  border: 1px solid var(--st-line, rgba(255, 255, 255, 0.1));
  background: #0d0f14;
  color: var(--st-muted, #8b93a6);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  text-align: center;
  transition: background 0.12s ease, border-color 0.12s ease, color 0.12s ease;
}
.gv-pill:hover {
  border-color: var(--st-line-hi, rgba(255, 255, 255, 0.2));
  color: var(--st-ink, #f1f3f7);
}
.gv-pill.is-active {
  background: color-mix(in srgb, var(--st-accent, #f43f5e) 20%, #161820);
  border-color: var(--st-accent, #f43f5e);
  color: #ffffff;
}

.gv-input,
.gv-textarea,
.gv-select {
  width: 100%;
  padding: 6px 8px;
  border-radius: 5px;
  border: 1px solid var(--st-line, rgba(255, 255, 255, 0.12));
  background: #0b0d12;
  color: var(--st-ink, #f1f3f7);
  font-size: 12px;
  outline: none;
  user-select: text;
}
.gv-input:focus,
.gv-textarea:focus,
.gv-select:focus {
  border-color: var(--st-accent, #f43f5e);
}
.gv-select option {
  background: #12141a;
  color: var(--st-ink, #f1f3f7);
}
.gv-textarea {
  min-height: 60px;
  resize: vertical;
  font-family: inherit;
}

.gv-color-row {
  display: flex;
  align-items: center;
  gap: 6px;
}
.gv-color-input {
  width: 32px;
  height: 26px;
  padding: 2px;
  border-radius: 5px;
  border: 1px solid var(--st-line-hi, rgba(255, 255, 255, 0.18));
  background: #0b0d12;
  cursor: pointer;
}

.gv-text-item-btn {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  width: 100%;
  padding: 6px 8px;
  border-radius: 5px;
  border: 1px solid var(--st-line, rgba(255, 255, 255, 0.09));
  background: #0e1016;
  color: var(--st-ink, #f1f3f7);
  font-size: 11.5px;
  cursor: pointer;
  text-align: left;
}
.gv-text-item-btn:hover {
  border-color: var(--st-line-hi, rgba(255, 255, 255, 0.2));
}
.gv-text-item-btn.is-active {
  border-color: var(--st-accent, #f43f5e);
  background: color-mix(in srgb, var(--st-accent, #f43f5e) 14%, #0e1016);
}

/* ── Export & Post-Export Handoff Sections ── */
.gv-last-export {
  display: none;
  padding: 11px 12px;
  border-bottom: 1px solid var(--st-line, rgba(255, 255, 255, 0.09));
  border-left: 2px solid #10b981;
  background: rgba(16, 185, 129, 0.07);
  flex-direction: column;
  gap: 7px;
}
.gv-last-export.is-visible {
  display: flex;
}
.gv-last-export-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 11px;
  font-weight: 700;
  color: #a7f3d0;
}
.gv-last-export-name {
  font-family: var(--st-mono);
  font-size: 10.5px;
  color: var(--st-muted, #8b93a6);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.gv-btn-drop {
  background: rgba(245, 158, 11, 0.14);
  border: 1px solid rgba(245, 158, 11, 0.48);
  color: #fde68a;
  font-weight: 600;
}
.gv-btn-drop:hover {
  background: rgba(245, 158, 11, 0.26);
  border-color: #f59e0b;
  color: #ffffff;
}

.gv-discord-card {
  padding: 11px 12px;
  border-radius: 0;
  background: rgba(88, 101, 242, 0.07);
  border: 0;
  border-bottom: 1px solid var(--st-line, rgba(255, 255, 255, 0.09));
  border-left: 2px solid #5865f2;
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.gv-discord-title {
  font-size: 11.5px;
  font-weight: 700;
  color: #e0e7ff;
  display: flex;
  align-items: center;
  gap: 6px;
}
.gv-discord-stats {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 5px;
  font-family: var(--st-mono);
  font-size: 10px;
}
.gv-stat-pill {
  padding: 5px 7px;
  border-radius: 5px;
  background: #0d0f14;
  border: 1px solid var(--st-line, rgba(255, 255, 255, 0.08));
  color: var(--st-muted, #8b93a6);
}
.gv-stat-pill strong {
  color: var(--st-ink, #f1f3f7);
  display: block;
  font-size: 11px;
  margin-top: 1px;
}

.gv-btn-discord {
  width: 100%;
  justify-content: center;
  background: #5865f2;
  border: 1px solid #6d78f6;
  color: #ffffff;
  font-weight: 600;
}
.gv-btn-discord:hover {
  background: #4752c4;
}

.gv-btn-gif {
  width: 100%;
  justify-content: center;
  background: var(--st-panel-2, #1a1d24);
  border: 1px solid var(--st-line-hi, rgba(255, 255, 255, 0.16));
  color: var(--st-ink, #f1f3f7);
  font-weight: 600;
}
.gv-btn-gif:hover {
  background: var(--st-panel-3, #222630);
  border-color: rgba(245, 158, 11, 0.55);
}

/* ── Bottom Multi-Track Timeline Dock ── */
.st-dock.gv-timeline-dock {
  flex: 0 0 214px;
  min-height: 214px;
  height: 214px;
  display: flex;
  flex-direction: column;
  background: #0b0c0f;
  border-top: 1px solid var(--st-line-hi, rgba(255, 255, 255, 0.14));
  overflow: hidden;
}

.gv-tl-toolbar {
  flex: 0 0 34px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 0 10px;
  background: var(--st-panel, #12141a);
  border-bottom: 1px solid var(--st-line, rgba(255, 255, 255, 0.09));
}
.gv-tl-title {
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.07em;
  color: var(--st-muted, #8b93a6);
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  overflow-x: auto;
  scrollbar-width: none;
}
.gv-tl-title::-webkit-scrollbar { display: none; }
.gv-tl-zoom {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: var(--st-muted, #8b93a6);
  flex-shrink: 0;
}

.gv-tl-main {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  overflow: hidden;
}

.gv-tl-headers {
  flex: 0 0 88px;
  display: flex;
  flex-direction: column;
  background: #101218;
  border-right: 1px solid var(--st-line, rgba(255, 255, 255, 0.1));
  z-index: 3;
}
.gv-th-ruler {
  height: 26px;
  border-bottom: 1px solid var(--st-line, rgba(255, 255, 255, 0.09));
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--st-mono);
  font-size: 9.5px;
  letter-spacing: 0.06em;
  color: var(--st-muted, #8b93a6);
}
.gv-th-track {
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 0 8px;
  border-bottom: 1px solid var(--st-line, rgba(255, 255, 255, 0.08));
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.05em;
}
.gv-th-v1 { height: 64px; border-left: 2px solid #38bdf8; color: #bae6fd; }
.gv-th-t1 { height: 42px; border-left: 2px solid #f59e0b; color: #fde68a; }
.gv-th-a1 { height: 50px; border-left: 2px solid #10b981; color: #a7f3d0; }
.gv-th-sub {
  font-size: 9px;
  font-weight: 500;
  color: var(--st-muted, #8b93a6);
  letter-spacing: 0;
}

.gv-tl-scroll {
  flex: 1 1 auto;
  overflow-x: auto;
  overflow-y: hidden;
  position: relative;
  background: #090a0d;
}

.gv-tl-canvas-wrap {
  position: relative;
  min-width: 100%;
  height: 182px;
}

.gv-ruler {
  height: 26px;
  position: relative;
  background: #0f1117;
  border-bottom: 1px solid var(--st-line, rgba(255, 255, 255, 0.1));
  cursor: ew-resize;
}
.gv-tick {
  position: absolute;
  bottom: 0;
  border-left: 1px solid rgba(255, 255, 255, 0.16);
  height: 6px;
  pointer-events: none;
}
.gv-tick.is-major {
  height: 13px;
  border-left-color: rgba(255, 255, 255, 0.34);
}
.gv-tick-label {
  position: absolute;
  top: 3px;
  left: 5px;
  font-family: var(--st-mono);
  font-size: 9.5px;
  color: #9ba3b5;
  white-space: nowrap;
}
.gv-tick.is-zero .gv-tick-label {
  left: 10px;
}

.gv-track-lane {
  position: relative;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}
.gv-lane-v1 { height: 64px; background: rgba(255, 255, 255, 0.012); }
.gv-lane-t1 { height: 42px; background: rgba(255, 255, 255, 0.008); }
.gv-lane-a1 { height: 50px; background: rgba(16, 185, 129, 0.02); }

/* ── Track Blocks ── */
.gv-clip-block {
  position: absolute;
  top: 5px;
  bottom: 5px;
  border-radius: 5px;
  border: 1.5px solid rgba(56, 189, 248, 0.55);
  background: linear-gradient(180deg, #1b2a3b, #121a24);
  overflow: hidden;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 4px 10px;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.12);
}
.gv-clip-block.is-selected {
  border-color: #ffffff;
  box-shadow: 0 0 0 1.5px var(--st-accent, #f43f5e), inset 0 1px 0 rgba(255, 255, 255, 0.28);
  z-index: 2;
}
.gv-clip-strip {
  position: absolute;
  inset: 0;
  background-size: auto 100%;
  background-repeat: repeat-x;
  opacity: 0.28;
  pointer-events: none;
}
.gv-clip-top {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
  min-width: 0;
}
.gv-clip-name {
  font-size: 11px;
  font-weight: 600;
  color: #f1f3f7;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.85);
}
.gv-clip-tags {
  position: relative;
  display: flex;
  align-items: center;
  gap: 4px;
  font-family: var(--st-mono);
  font-size: 9.5px;
  color: #d4d8e2;
}
.gv-mini-pill {
  padding: 1px 4px;
  border-radius: 3px;
  background: rgba(11, 12, 15, 0.68);
  display: inline-flex;
  align-items: center;
  gap: 3px;
}

.gv-text-block {
  position: absolute;
  top: 5px;
  bottom: 5px;
  border-radius: 5px;
  border: 1.5px solid rgba(245, 158, 11, 0.58);
  background: linear-gradient(180deg, rgba(146, 64, 14, 0.62), rgba(69, 26, 3, 0.78));
  cursor: grab;
  padding: 0 10px;
  display: flex;
  align-items: center;
  gap: 5px;
  overflow: hidden;
  font-size: 11px;
  font-weight: 600;
  color: #fef3c7;
}
.gv-text-block.is-selected {
  border-color: #ffffff;
  box-shadow: 0 0 0 1.5px rgba(245, 158, 11, 0.75);
  z-index: 2;
}

.gv-audio-block {
  position: absolute;
  top: 5px;
  bottom: 5px;
  border-radius: 5px;
  border: 1.5px solid rgba(16, 185, 129, 0.58);
  background: linear-gradient(180deg, rgba(6, 78, 59, 0.76), rgba(4, 42, 34, 0.9));
  cursor: grab;
  padding: 3px 10px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.gv-audio-block.is-selected {
  border-color: #ffffff;
  box-shadow: 0 0 0 1.5px rgba(16, 185, 129, 0.75);
  z-index: 2;
}
.gv-wave-bars {
  position: absolute;
  inset: 14px 6px 3px 6px;
  display: flex;
  align-items: flex-end;
  gap: 2px;
  opacity: 0.45;
  pointer-events: none;
}
.gv-wave-bar {
  flex: 1 1 0;
  background: #34d399;
  border-radius: 1px 1px 0 0;
  min-height: 2px;
}

.gv-handle {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 7px;
  cursor: ew-resize;
  z-index: 4;
  background: rgba(255, 255, 255, 0.1);
  transition: background 0.12s ease;
}
.gv-handle:hover {
  background: rgba(255, 255, 255, 0.48);
}
.gv-handle-l { left: 0; border-radius: 4px 0 0 4px; }
.gv-handle-r { right: 0; border-radius: 0 4px 4px 0; }

/* ── Ruby Playhead ── */
.gv-playhead {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 2px;
  background: var(--st-accent, #f43f5e);
  pointer-events: none;
  z-index: 15;
  transform: translateX(12px);
}
.gv-playhead-cap {
  position: absolute;
  top: 0;
  left: -5px;
  width: 12px;
  height: 12px;
  background: var(--st-accent, #f43f5e);
  clip-path: polygon(0 0, 100% 0, 100% 58%, 50% 100%, 0 58%);
  pointer-events: auto;
  cursor: ew-resize;
}

.gv-hint-box {
  font-size: 11px;
  line-height: 1.5;
  color: var(--st-muted, #8b93a6);
  padding: 10px 12px;
  border-bottom: 1px solid var(--st-line, rgba(255, 255, 255, 0.09));
  background: rgba(255, 255, 255, 0.015);
}

.gv-kbd {
  display: inline-block;
  font-family: var(--st-mono);
  font-size: 10px;
  padding: 1px 5px;
  border-radius: 4px;
  background: #0d0f14;
  border: 1px solid var(--st-line-hi, rgba(255, 255, 255, 0.16));
  color: var(--st-ink, #f1f3f7);
}

/* ── Keyless Browser AI Section & Highlight Markers ── */
.gv-ai-card {
  background: #14161e;
  border-left: 2px solid var(--st-accent, #f43f5e);
}
.gv-ai-whisper-row {
  display: flex;
  align-items: stretch;
  gap: 5px;
}
.gv-ai-btn-whisper {
  flex: 1 1 auto;
  min-width: 0;
  justify-content: center;
  background: color-mix(in srgb, var(--st-accent, #f43f5e) 18%, #181a22);
  border: 1px solid color-mix(in srgb, var(--st-accent, #f43f5e) 50%, transparent);
  color: #ffe4e6;
  font-weight: 600;
}
.gv-ai-btn-whisper:hover:not(:disabled) {
  background: var(--st-accent, #f43f5e);
  border-color: #fb7185;
  color: #ffffff;
}
.gv-lang-select {
  flex: 0 0 86px;
  width: 86px;
  height: 28px;
  padding: 0 6px;
  font-size: 11px;
  font-weight: 600;
  border-radius: 5px;
}
.gv-ai-btn-peaks {
  width: 100%;
  justify-content: center;
  background: var(--st-panel-2, #1a1d24);
  border: 1px solid var(--st-line-hi, rgba(255, 255, 255, 0.16));
  color: var(--st-ink, #f1f3f7);
  font-weight: 600;
}
.gv-ai-btn-peaks:hover:not(:disabled) {
  background: var(--st-panel-3, #222630);
  border-color: rgba(245, 158, 11, 0.52);
}
.gv-peaks-list {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.gv-peak-chip {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  width: 100%;
  padding: 6px 8px;
  border-radius: 5px;
  border: 1px solid rgba(245, 158, 11, 0.34);
  background: #0d0f14;
  color: #fde68a;
  font-family: var(--st-mono);
  font-size: 10.5px;
  font-weight: 600;
  cursor: pointer;
  text-align: left;
  transition: border-color 0.14s ease, background 0.14s ease;
}
.gv-peak-chip:hover {
  border-color: #f59e0b;
  background: rgba(245, 158, 11, 0.14);
}
.gv-peak-label {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.gv-peak-score {
  font-size: 9.5px;
  padding: 1px 5px;
  border-radius: 4px;
  background: rgba(245, 158, 11, 0.16);
  color: #fcd34d;
}

.gv-btn-hidden {
  display: none !important;
}

/* ── Responsive Narrow-Pane Collapse (Preview + Transport Never Clip) ── */
@media (max-width: 1080px) {
  .gv-app {
    height: 100%;
    overflow-y: auto;
    overflow-x: hidden;
  }
  .gv-top-grid {
    flex: 0 0 auto;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    overflow: visible;
  }
  .st-stage.gv-center {
    grid-column: 1 / -1;
    order: -1;
    min-height: 0;
    overflow: visible;
  }
  .gv-monitor-wrap {
    min-height: 250px;
    height: 40vh;
    max-height: 420px;
    padding: 10px;
  }
  .gv-transport {
    padding: 7px 10px;
    gap: 6px;
  }
  .st-sidebar.gv-left,
  .st-sidebar.gv-right {
    max-height: 360px;
  }
  .st-dock.gv-timeline-dock {
    flex: 0 0 214px;
    min-height: 214px;
  }
}

@media (max-width: 960px) {
  .gv-app {
    height: auto;
    min-height: 0;
    overflow: visible;
  }
}

@media (max-width: 720px) {
  .gv-top-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .gv-monitor-wrap {
    min-height: 220px;
    height: 34vh;
  }
  .st-sidebar.gv-left,
  .st-sidebar.gv-right {
    max-height: 340px;
  }
}
`;

function buildVideoEditorBodyHtml(): string {
  return `
<div class="st-workspace gv-app" id="gvApp">
  <svg width="0" height="0" style="position:absolute;width:0;height:0;pointer-events:none" aria-hidden="true">
    <defs>
      <filter id="gvSharpenSvg">
        <feConvolveMatrix id="gvSharpenKernel" order="3" preserveAlpha="true" kernelMatrix="0 0 0 0 1 0 0 0 0" />
      </filter>
    </defs>
  </svg>
  <input id="gvVideoInput" type="file" accept="video/*,.mp4,.webm,.mov,.mkv" multiple hidden />
  <input id="gvAudioInput" type="file" accept="audio/*,.mp3,.wav,.ogg,.m4a" multiple hidden />

  <div class="gv-top-grid">
    <!-- 1. LEFT PANEL: Media Bin + LUTs + Text Presets -->
    <aside class="st-sidebar gv-left">
      <div class="st-tabs gv-panel-tabs" role="tablist">
        <button type="button" class="st-tab is-active" data-left-tab="media">${studioIcon('folder', 13)}<span>Медиа</span></button>
        <button type="button" class="st-tab" data-left-tab="luts">${studioIcon('palette', 13)}<span>LUT (8)</span></button>
        <button type="button" class="st-tab" data-left-tab="presets">${studioIcon('type', 13)}<span>Титры</span></button>
      </div>
      <div class="gv-panel-scroll">
        <!-- Tab: Media Bin -->
        <div class="gv-pane is-active" id="gvLeftMedia">
          <div class="gv-bin-pad">
            <div class="st-dropzone gv-drop" id="gvDropzone">
              <div class="gv-drop-title">Перетащите видео или аудио</div>
              <div class="gv-drop-sub">MP4, WebM, MOV, MKV · MP3, WAV, OGG</div>
            </div>
            <div class="gv-bin-actions">
              <button type="button" class="st-btn st-btn-accent st-btn-sm" id="gvAddVideoBtn">${studioIcon('plus', 13)}<span>Видео</span></button>
              <button type="button" class="st-btn st-btn-sm" id="gvAddAudioBtn">${studioIcon('music', 13)}<span>Музыка</span></button>
            </div>
            <button type="button" class="st-btn st-btn-sm gv-demo-btn" id="gvDemoBtnLeft">${studioIcon('film', 13)}<span>Тестовый клип (6с)</span></button>
            <div class="gv-media-list" id="gvMediaList"></div>
          </div>
        </div>

        <!-- Tab: 8 Cinema LUT Presets -->
        <div class="gv-pane" id="gvLeftLuts">
          <div class="gv-bin-pad">
            <div class="gv-row">
              <span class="gv-row-label">Кино-фильтры в 1 клик</span>
              <button type="button" class="st-btn st-btn-ghost st-btn-sm" id="gvApplyLutAllBtn">Ко всем</button>
            </div>
            <div class="gv-lut-grid" id="gvLutGrid"></div>
          </div>
        </div>

        <!-- Tab: Text Presets -->
        <div class="gv-pane" id="gvLeftPresets">
          <div class="gv-bin-pad">
            <div class="gv-row-label">Клик вставит титр в точку плейхеда</div>
            <div class="gv-preset-list" id="gvTextPresetList"></div>
          </div>
        </div>
      </div>
    </aside>

    <!-- 2. CENTER TOP: Live 60 FPS Preview Monitor + Transport Bar -->
    <main class="st-stage gv-center">
      <div class="gv-monitor-wrap" id="gvMonitorWrap">
        <canvas id="vidPreviewCanvas" width="960" height="540"></canvas>

        <div class="gv-monitor-hud">
          <div class="gv-hud-group">
            <span class="gv-badge" id="gvHudAspect">16:9</span>
            <span class="gv-badge" id="gvHudRes">1920×1080</span>
            <span class="gv-badge" id="gvHudLut">RAW</span>
          </div>
          <div class="gv-hud-group">
            <span class="gv-badge gv-badge-ac" id="gvHudStatus">ГОТОВ</span>
          </div>
        </div>

        <div class="gv-empty-stage" id="gvEmptyStage">
          <div class="gv-empty-icon">${studioIcon('film', 24)}</div>
          <div class="gv-empty-title">GigaStudio Video — Монтаж в браузере</div>
          <div class="gv-empty-desc">
            Перетащите клип сюда или откройте файл. Покадровая нарезка, 9:16 с размытым фоном, кино-LUT, субтитры Whisper и экспорт под Discord &lt;10 МБ — 100% локально.
          </div>
          <div class="gv-empty-actions">
            <button type="button" class="st-btn st-btn-accent" id="gvEmptyUploadBtn">${studioIcon('plus', 14)}<span>Открыть видео</span></button>
            <button type="button" class="st-btn gv-demo-btn" style="width:auto" id="gvEmptyDemoBtn">${studioIcon('film', 14)}<span>Тестовый клип (6с)</span></button>
          </div>
        </div>

        <div class="gv-export-overlay" id="gvExportOverlay">
          <div class="gv-export-modal">
            <div class="gv-row">
              <strong id="gvExpTitle">Экспорт видео...</strong>
              <span class="gv-row-val" id="gvExpPct">0%</span>
            </div>
            <div class="gv-progress-track">
              <div class="gv-progress-fill" id="gvExpFill"></div>
            </div>
            <div class="gv-row" style="font-size:11px;color:var(--st-muted)">
              <span id="gvExpDetail">Подготовка рендера...</span>
              <span id="gvExpElapsed">00:00</span>
            </div>
            <button type="button" class="st-btn st-btn-ghost st-btn-sm" id="gvExpCancelBtn">${studioIcon('close', 13)}<span>Отменить экспорт</span></button>
          </div>
        </div>
      </div>

      <!-- Transport & Framing Bar -->
      <div class="gv-transport">
        <div class="gv-tr-group">
          <button type="button" class="st-btn st-btn-ghost st-btn-sm" id="gvBtnStart" title="В начало (Home)" aria-label="В начало">${SKIP_START_SVG}</button>
          <button type="button" class="st-btn st-btn-ghost st-btn-sm" id="gvBtnStepBack" title="-0.5с (←)" aria-label="Назад на 0.5с">${studioIcon('chevronLeft', 14)}</button>
          <button type="button" class="st-btn st-btn-accent st-btn-sm" id="gvBtnPlay" title="Пуск / Пауза (Space)">${studioIcon('play', 12)}<span>Пуск</span></button>
          <button type="button" class="st-btn st-btn-ghost st-btn-sm" id="gvBtnStepFwd" title="+0.5с (→)" aria-label="Вперёд на 0.5с">${studioIcon('chevronRight', 14)}</button>
          <div class="gv-timecode">
            <span id="gvTimeCur">00:00.00</span>
            <span class="gv-tc-dim"> / </span>
            <span class="gv-tc-dim" id="gvTimeTotal">00:00.00</span>
          </div>
        </div>

        <div class="gv-tr-group">
          <button type="button" class="st-btn st-btn-ghost st-btn-sm" id="gvBtnSplit" title="Разрезать в точке плейхеда (S)">${studioIcon('scissors', 13)}<span>Разрезать</span></button>
          <button type="button" class="st-btn st-btn-ghost st-btn-sm" id="gvBtnUndo" title="Отменить (Ctrl+Z)">${studioIcon('undo', 13)}<span id="gvUndoCnt">0</span></button>
          <button type="button" class="st-btn st-btn-ghost st-btn-sm" id="gvBtnDelete" title="Удалить выделенное (Del)" aria-label="Удалить выделенное">${studioIcon('trash', 13)}</button>
          <button type="button" class="st-btn st-btn-sm gv-btn-drop gv-btn-hidden" id="gvTransportDropBtn" title="Отправить последний экспорт в P2P Drop">${studioIcon('send', 12)}<span>В P2P Drop</span></button>
        </div>

        <div class="gv-tr-group">
          <div class="gv-seg" id="gvAspectSeg" title="Соотношение сторон">
            <button type="button" class="gv-seg-btn is-active" data-aspect="16:9">16:9</button>
            <button type="button" class="gv-seg-btn" data-aspect="9:16">9:16</button>
            <button type="button" class="gv-seg-btn" data-aspect="1:1">1:1</button>
            <button type="button" class="gv-seg-btn" data-aspect="4:5">4:5</button>
          </div>
          <div class="gv-seg" id="gvFitSeg" title="Режим кадрирования">
            <button type="button" class="gv-seg-btn is-active" data-fit="blur">Вписать + Блюр</button>
            <button type="button" class="gv-seg-btn" data-fit="fill">Заполнить</button>
          </div>
        </div>
      </div>
    </main>

    <!-- 3. RIGHT INSPECTOR PANEL: Clip & Color | Text | Export -->
    <aside class="st-sidebar gv-right">
      <div class="st-tabs gv-panel-tabs" role="tablist">
        <button type="button" class="st-tab is-active" data-right-tab="clip">${studioIcon('sliders', 13)}<span>Клип</span></button>
        <button type="button" class="st-tab" data-right-tab="text">${studioIcon('subtitles', 13)}<span>Текст</span></button>
        <button type="button" class="st-tab" data-right-tab="export">${studioIcon('download', 13)}<span>Экспорт</span></button>
      </div>
      <div class="gv-panel-scroll">
        <!-- Tab 1: Clip & Color -->
        <div class="gv-pane is-active" id="gvRightClip">
          <div id="gvInspectorEmpty" class="gv-hint-box">
            Выделите клип на дорожке <strong>V1</strong> или аудио на <strong>A1</strong>, чтобы настроить обрезку, скорость, звук и цветокоррекцию.<br /><br />
            Клавиши: <span class="gv-kbd">Space</span> пуск, <span class="gv-kbd">S</span> разрез, <span class="gv-kbd">←/→</span> ±0.5с, <span class="gv-kbd">Del</span> удалить, <span class="gv-kbd">Ctrl+Z</span> отмена.
          </div>

          <!-- Video Clip Controls -->
          <div id="gvClipInspector" style="display:none;flex-direction:column">
            <div class="st-sec gv-sec-card">
              <div class="gv-sec-head">
                <span id="gvSelClipName" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">Клип</span>
                <span class="gv-row-val" id="gvSelClipDur">0.00s</span>
              </div>
              <div class="gv-pill-grid-3">
                <button type="button" class="gv-pill" id="gvMoveLeftBtn">${studioIcon('chevronLeft', 12)}<span>Влево</span></button>
                <button type="button" class="gv-pill" id="gvMoveRightBtn"><span>Вправо</span>${studioIcon('chevronRight', 12)}</button>
                <button type="button" class="gv-pill" id="gvDupClipBtn">${studioIcon('copy', 12)}<span>Дубль</span></button>
              </div>
              <div class="st-slider-row">
                <div class="gv-row"><span class="gv-row-label">Обрезка Начало (In)</span><span class="gv-row-val" id="gvValTrimIn">0.00s</span></div>
                <input type="range" class="st-range" id="gvInTrimIn" min="0" max="10" step="0.05" value="0" />
              </div>
              <div class="st-slider-row">
                <div class="gv-row"><span class="gv-row-label">Обрезка Конец (Out)</span><span class="gv-row-val" id="gvValTrimOut">10.00s</span></div>
                <input type="range" class="st-range" id="gvInTrimOut" min="0" max="10" step="0.05" value="10" />
              </div>
              <div class="gv-row"><span class="gv-row-label">Скорость</span><span class="gv-row-val" id="gvValSpeed">1x</span></div>
              <div class="gv-pill-grid" id="gvSpeedPills">
                <button type="button" class="gv-pill" data-speed="0.25">0.25x</button>
                <button type="button" class="gv-pill" data-speed="0.5">0.5x</button>
                <button type="button" class="gv-pill is-active" data-speed="1">1x</button>
                <button type="button" class="gv-pill" data-speed="1.5">1.5x</button>
                <button type="button" class="gv-pill" data-speed="2">2x</button>
                <button type="button" class="gv-pill" data-speed="4">4x</button>
              </div>
              <div class="st-slider-row">
                <div class="gv-row">
                  <span class="gv-row-label">Громкость</span>
                  <div style="display:flex;align-items:center;gap:6px">
                    <span class="gv-row-val" id="gvValVol">100%</span>
                    <button type="button" class="st-btn st-btn-ghost st-btn-sm" id="gvMuteClipBtn" style="padding:0 6px" aria-label="Отключить звук клипа">${studioIcon('volume', 13)}</button>
                  </div>
                </div>
                <input type="range" class="st-range" id="gvInVol" min="0" max="200" step="1" value="100" data-default="100" />
              </div>
            </div>

            <div class="st-sec gv-sec-card">
              <div class="gv-sec-head">
                <span class="gv-sec-head-title">${studioIcon('palette', 12)}<span>Цветокоррекция</span></span>
                <button type="button" class="st-btn st-btn-ghost st-btn-sm" id="gvResetColorBtn" style="padding:0 7px">${studioIcon('rotateCw', 12)}<span>Сброс</span></button>
              </div>
              <div class="st-slider-row">
                <div class="gv-row"><span class="gv-row-label">Яркость</span><span class="gv-row-val" id="gvValBright">100%</span></div>
                <input type="range" class="st-range" id="gvInBright" min="40" max="170" step="1" value="100" data-default="100" />
              </div>
              <div class="st-slider-row">
                <div class="gv-row"><span class="gv-row-label">Контраст</span><span class="gv-row-val" id="gvValContrast">100%</span></div>
                <input type="range" class="st-range" id="gvInContrast" min="40" max="190" step="1" value="100" data-default="100" />
              </div>
              <div class="st-slider-row">
                <div class="gv-row"><span class="gv-row-label">Насыщенность</span><span class="gv-row-val" id="gvValSat">100%</span></div>
                <input type="range" class="st-range" id="gvInSat" min="0" max="220" step="1" value="100" data-default="100" />
              </div>
              <div class="st-slider-row">
                <div class="gv-row"><span class="gv-row-label">Теплота / Sepia</span><span class="gv-row-val" id="gvValSepia">0%</span></div>
                <input type="range" class="st-range" id="gvInSepia" min="0" max="100" step="1" value="0" data-default="0" />
              </div>
              <div class="st-slider-row">
                <div class="gv-row"><span class="gv-row-label">Оттенок (Hue)</span><span class="gv-row-val" id="gvValHue">0°</span></div>
                <input type="range" class="st-range" id="gvInHue" min="-180" max="180" step="1" value="0" data-default="0" />
              </div>
              <div class="st-slider-row">
                <div class="gv-row"><span class="gv-row-label">Виньетка</span><span class="gv-row-val" id="gvValVig">0%</span></div>
                <input type="range" class="st-range" id="gvInVig" min="0" max="100" step="1" value="0" data-default="0" />
              </div>
              <div class="st-slider-row">
                <div class="gv-row"><span class="gv-row-label">Чёткость (Unsharp)</span><span class="gv-row-val" id="gvValCrisp">0%</span></div>
                <input type="range" class="st-range" id="gvInCrisp" min="0" max="100" step="1" value="0" data-default="0" />
              </div>
              <div class="st-slider-row">
                <div class="gv-row"><span class="gv-row-label">Размытие (Blur)</span><span class="gv-row-val" id="gvValBlur">0 px</span></div>
                <input type="range" class="st-range" id="gvInBlur" min="0" max="16" step="0.5" value="0" data-default="0" />
              </div>
            </div>
          </div>

          <!-- Audio Clip Controls -->
          <div id="gvAudioInspector" style="display:none;flex-direction:column">
            <div class="st-sec gv-sec-card">
              <div class="gv-sec-head">
                <span class="gv-sec-head-title" style="overflow:hidden">${studioIcon('music', 12)}<span id="gvSelAudioName" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">Аудио</span></span>
                <button type="button" class="st-btn st-btn-ghost st-btn-sm" id="gvDelAudioBtn" style="padding:0 6px" aria-label="Удалить аудиоклип">${studioIcon('trash', 13)}</button>
              </div>
              <div class="st-slider-row">
                <div class="gv-row"><span class="gv-row-label">Старт на таймлайне</span><span class="gv-row-val" id="gvValAudOffset">0.00s</span></div>
                <input type="range" class="st-range" id="gvInAudOffset" min="0" max="60" step="0.1" value="0" />
              </div>
              <div class="st-slider-row">
                <div class="gv-row"><span class="gv-row-label">Обрезка Начало</span><span class="gv-row-val" id="gvValAudIn">0.00s</span></div>
                <input type="range" class="st-range" id="gvInAudIn" min="0" max="60" step="0.1" value="0" />
              </div>
              <div class="st-slider-row">
                <div class="gv-row"><span class="gv-row-label">Обрезка Конец</span><span class="gv-row-val" id="gvValAudOut">10.00s</span></div>
                <input type="range" class="st-range" id="gvInAudOut" min="0" max="60" step="0.1" value="10" />
              </div>
              <div class="st-slider-row">
                <div class="gv-row">
                  <span class="gv-row-label">Громкость</span>
                  <div style="display:flex;align-items:center;gap:6px">
                    <span class="gv-row-val" id="gvValAudVol">75%</span>
                    <button type="button" class="st-btn st-btn-ghost st-btn-sm" id="gvMuteAudioBtn" style="padding:0 6px" aria-label="Отключить звук дорожки">${studioIcon('volume', 13)}</button>
                  </div>
                </div>
                <input type="range" class="st-range" id="gvInAudVol" min="0" max="200" step="1" value="75" data-default="75" />
              </div>
              <div class="st-slider-row">
                <div class="gv-row"><span class="gv-row-label">Плавный вход (Fade In)</span><span class="gv-row-val" id="gvValAudFi">0.3s</span></div>
                <input type="range" class="st-range" id="gvInAudFi" min="0" max="4" step="0.1" value="0.3" data-default="0.3" />
              </div>
              <div class="st-slider-row">
                <div class="gv-row"><span class="gv-row-label">Плавный выход (Fade Out)</span><span class="gv-row-val" id="gvValAudFo">0.5s</span></div>
                <input type="range" class="st-range" id="gvInAudFo" min="0" max="4" step="0.1" value="0.5" data-default="0.5" />
              </div>
            </div>
          </div>
        </div>

        <!-- Tab 2: Text & Subtitles -->
        <div class="gv-pane" id="gvRightText">
          <div class="st-sec gv-sec-card">
            <button type="button" class="st-btn st-btn-accent st-btn-sm" id="gvAddTextNowBtn" style="width:100%;justify-content:center">
              ${studioIcon('plus', 13)}<span>Добавить титр в текущей секунде</span>
            </button>
          </div>

          <div id="gvTextEditor" class="st-sec gv-sec-card" style="display:none">
            <div class="gv-sec-head">
              <span class="gv-sec-head-title">${studioIcon('type', 12)}<span>Редактор титра</span></span>
              <button type="button" class="st-btn st-btn-ghost st-btn-sm" id="gvDelTextBtn" style="padding:0 7px">${studioIcon('trash', 12)}<span>Удалить</span></button>
            </div>
            <textarea class="gv-textarea" id="gvTxtContent" placeholder="Введите текст субтитра..."></textarea>
            <div class="gv-pill-grid-2">
              <div>
                <div class="gv-row"><span class="gv-row-label">Начало (с)</span><button type="button" class="st-btn st-btn-ghost st-btn-sm" id="gvTxtStartNow" style="padding:1px 5px;font-size:10px">=Сейчас</button></div>
                <input type="number" class="gv-input" id="gvTxtStart" min="0" step="0.1" value="0" />
              </div>
              <div>
                <div class="gv-row"><span class="gv-row-label">Конец (с)</span><button type="button" class="st-btn st-btn-ghost st-btn-sm" id="gvTxtEndNow" style="padding:1px 5px;font-size:10px">=Сейчас</button></div>
                <input type="number" class="gv-input" id="gvTxtEnd" min="0.2" step="0.1" value="3" />
              </div>
            </div>
            <div class="gv-row-label">Позиция</div>
            <div class="gv-pill-grid-3" id="gvTxtPosPills">
              <button type="button" class="gv-pill" data-pos="top">Верх</button>
              <button type="button" class="gv-pill" data-pos="center">Центр</button>
              <button type="button" class="gv-pill is-active" data-pos="bottom">Низ</button>
            </div>
            <div class="st-slider-row">
              <div class="gv-row"><span class="gv-row-label">Размер шрифта</span><span class="gv-row-val" id="gvValTxtSize">46px</span></div>
              <input type="range" class="st-range" id="gvTxtSize" min="20" max="110" step="1" value="46" data-default="46" />
            </div>
            <div class="gv-row-label">Стиль оформления</div>
            <div class="gv-pill-grid-2" id="gvTxtStylePills">
              <button type="button" class="gv-pill is-active" data-tstyle="tiktok">TikTok-плашка</button>
              <button type="button" class="gv-pill" data-tstyle="neon">Неон</button>
              <button type="button" class="gv-pill" data-tstyle="cinema">Кино-обводка</button>
              <button type="button" class="gv-pill" data-tstyle="clean">Чистый</button>
            </div>
            <div class="gv-row">
              <span class="gv-row-label">Цвет текста / фона</span>
              <div class="gv-color-row">
                <input type="color" class="gv-color-input" id="gvTxtColor" value="#ffffff" title="Цвет текста" />
                <input type="color" class="gv-color-input" id="gvTxtBgColor" value="#f43f5e" title="Цвет плашки / свечения" />
              </div>
            </div>
          </div>

          <div class="st-sec gv-sec-card gv-ai-card">
            <div class="gv-sec-head">
              <span class="gv-sec-head-title">${studioIcon('sparkles', 12)}<span>AI-Автомонтаж</span></span>
              <span class="gv-row-val" style="font-size:9.5px;color:var(--st-muted)">Локально</span>
            </div>
            <div class="gv-ai-whisper-row">
              <button type="button" class="st-btn st-btn-sm gv-ai-btn-whisper" id="gvAiWhisperBtn">
                ${studioIcon('subtitles', 13)}<span>AI-Субтитры</span>
              </button>
              <select id="gvWhisperLang" class="gv-select gv-lang-select" title="Язык распознавания Whisper" aria-label="Язык распознавания Whisper">
                <option value="russian" selected>Русский</option>
                <option value="english">English</option>
                <option value="auto">Авто</option>
              </select>
            </div>
            <button type="button" class="st-btn st-btn-sm gv-ai-btn-peaks" id="gvAiPeaksBtn">
              ${studioIcon('zap', 13)}<span>Найти хайлайты по громкости</span>
            </button>
            <div id="gvPeaksWrap" style="display:none;flex-direction:column;gap:6px">
              <div class="gv-row" style="font-size:10.5px;color:var(--st-muted)">
                <span id="gvPeaksHint">Клик обрежет клип к моменту</span>
                <label style="display:inline-flex;align-items:center;gap:4px;cursor:pointer;color:var(--st-ink);font-weight:600">
                  <input type="checkbox" id="gvPeakShortsToggle" checked style="accent-color:var(--st-accent);margin:0" />
                  <span>9:16 Shorts</span>
                </label>
              </div>
              <div id="gvPeaksList" class="gv-peaks-list"></div>
            </div>
          </div>

          <div class="gv-sec-card">
            <div class="gv-sec-head">
              <span>Все титры (<span id="gvTextCount">0</span>)</span>
            </div>
            <div id="gvTextList" style="display:flex;flex-direction:column;gap:5px"></div>
          </div>
        </div>

        <!-- Tab 3: Export -->
        <div class="gv-pane" id="gvRightExport">
          <div class="gv-last-export" id="gvLastExportCard">
            <div class="gv-last-export-head">
              <span class="gv-sec-head-title">${studioIcon('check', 13)}<span>Готово к отправке</span></span>
              <span class="gv-row-val" id="gvLastExportSize">0 МБ</span>
            </div>
            <div class="gv-last-export-name" id="gvLastExportName">gigastudio-video.webm</div>
            <div class="gv-pill-grid-2">
              <button type="button" class="st-btn st-btn-sm gv-btn-drop" id="gvSendDropBtn" style="justify-content:center">${studioIcon('send', 12)}<span>В P2P Drop</span></button>
              <button type="button" class="st-btn st-btn-sm" id="gvRedownloadBtn" style="justify-content:center">${studioIcon('download', 12)}<span>Скачать</span></button>
            </div>
          </div>

          <div class="gv-discord-card">
            <div class="gv-discord-title">${studioIcon('zap', 13)}<span>Пресет под Discord (&lt;9.5 МБ)</span></div>
            <div style="font-size:11px;color:var(--st-muted)">
              Авто-расчёт битрейта и разрешения под длину таймлайна для бесплатного лимита 10 МБ.
            </div>
            <div class="gv-discord-stats">
              <div class="gv-stat-pill">Длительность<strong id="gvDiscDur">0.0с</strong></div>
              <div class="gv-stat-pill">Видео битрейт<strong id="gvDiscKbps">— kbps</strong></div>
              <div class="gv-stat-pill">Авто-качество<strong id="gvDiscRes">720p · 30fps</strong></div>
              <div class="gv-stat-pill">Прогноз веса<strong id="gvDiscSize">~0.0 МБ</strong></div>
            </div>
            <button type="button" class="st-btn st-btn-sm gv-btn-discord" id="gvExportDiscordBtn">
              ${studioIcon('download', 13)}<span>Экспорт для Discord (&lt;9.5 МБ)</span>
            </button>
          </div>

          <div class="st-sec gv-sec-card">
            <div class="gv-sec-head">
              <span>Настройки видео</span>
              <span class="gv-row-val" id="gvCodecTag">AUTO</span>
            </div>
            <div class="gv-row-label">Разрешение</div>
            <div class="gv-pill-grid-3" id="gvResPills">
              <button type="button" class="gv-pill is-active" data-res="1080">1080p HD</button>
              <button type="button" class="gv-pill" data-res="720">720p</button>
              <button type="button" class="gv-pill" data-res="480">480p Fast</button>
            </div>
            <div class="gv-row-label">Кадры в секунду (FPS)</div>
            <div class="gv-pill-grid-2" id="gvFpsPills">
              <button type="button" class="gv-pill is-active" data-fps="30">30 FPS</button>
              <button type="button" class="gv-pill" data-fps="60">60 FPS</button>
            </div>
            <button type="button" class="st-btn st-btn-accent" id="gvExportVideoBtn" style="width:100%;justify-content:center;margin-top:4px">
              ${studioIcon('film', 14)}<span>Экспорт видео (WebM/MP4)</span>
            </button>
          </div>

          <div class="st-sec gv-sec-card">
            <div class="gv-sec-head"><span>GIF, Кадр и Аудио</span></div>
            <button type="button" class="st-btn st-btn-sm gv-btn-gif" id="gvExportGifBtn">
              ${studioIcon('layers', 13)}<span>Экспорт в GIF (10 FPS, до 10с)</span>
            </button>
            <div class="gv-pill-grid-2">
              <button type="button" class="st-btn st-btn-sm" id="gvExportPngBtn" style="justify-content:center">${studioIcon('camera', 13)}<span>Кадр (PNG)</span></button>
              <button type="button" class="st-btn st-btn-sm" id="gvExportWavBtn" style="justify-content:center">${studioIcon('music', 13)}<span>Звук (WAV)</span></button>
            </div>
          </div>
        </div>
      </div>
    </aside>
  </div>

  <!-- 4. BOTTOM MULTI-TRACK INTERACTIVE TIMELINE DOCK -->
  <section class="st-dock gv-timeline-dock" aria-label="Таймлайн монтажа">
    <div class="gv-tl-toolbar">
      <div class="gv-tl-title">
        <span>ТАЙМЛАЙН</span>
        <span class="gv-badge" id="gvTlSummary">0 клипов · 00:00.00</span>
        <button type="button" class="st-btn st-btn-ghost st-btn-sm" id="gvTlQuickClip" style="padding:0 7px">${studioIcon('plus', 11)}<span>Клип</span></button>
        <button type="button" class="st-btn st-btn-ghost st-btn-sm" id="gvTlQuickText" style="padding:0 7px">${studioIcon('plus', 11)}<span>Титр</span></button>
        <button type="button" class="st-btn st-btn-ghost st-btn-sm" id="gvTlQuickAudio" style="padding:0 7px">${studioIcon('plus', 11)}<span>Аудио</span></button>
      </div>
      <div class="gv-tl-zoom">
        ${studioIcon('search', 12)}<span>Зум</span>
        <input type="range" class="st-range" id="gvZoomRange" min="50" max="400" step="10" value="100" style="width:104px" />
        <span class="gv-row-val" id="gvZoomVal" style="min-width:34px">100%</span>
        <button type="button" class="st-btn st-btn-ghost st-btn-sm" id="gvZoomFitBtn" style="padding:0 7px">Вместить</button>
      </div>
    </div>

    <div class="gv-tl-main">
      <div class="gv-tl-headers">
        <div class="gv-th-ruler">TIME</div>
        <div class="gv-th-track gv-th-v1">V1 ВИДЕО<span class="gv-th-sub">Основная</span></div>
        <div class="gv-th-track gv-th-t1">T1 ТЕКСТ<span class="gv-th-sub">Субтитры</span></div>
        <div class="gv-th-track gv-th-a1">A1 АУДИО<span class="gv-th-sub">Музыка/Голос</span></div>
      </div>

      <div class="gv-tl-scroll" id="gvTlScroll">
        <div class="gv-tl-canvas-wrap" id="gvTlWrap">
          <div class="gv-ruler" id="gvRuler"></div>
          <div class="gv-track-lane gv-lane-v1" id="gvLaneV1"></div>
          <div class="gv-track-lane gv-lane-t1" id="gvLaneT1"></div>
          <div class="gv-track-lane gv-lane-a1" id="gvLaneA1"></div>
          <div class="gv-playhead" id="gvPlayhead">
            <div class="gv-playhead-cap" id="gvPlayheadCap" title="Перетащите плейхед"></div>
          </div>
        </div>
      </div>
    </div>
  </section>
</div>
`;
}

export const STUDIO_VIDEO_CLIENT_SCRIPT = `(function () {
  'use strict';

  var API = window.STUDIO_API || {};
  function toast(msg, kind) {
    if (typeof API.toast === 'function') {
      API.toast(msg, kind || 'info');
    }
  }
  function esc(str) {
    if (typeof API.esc === 'function') return API.esc(String(str == null ? '' : str));
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
  function fmtBytes(bytes) {
    if (typeof API.fmtBytes === 'function') return API.fmtBytes(bytes);
    if (!Number.isFinite(bytes) || bytes <= 0) return '0 Б';
    var units = ['Б', 'КБ', 'МБ', 'ГБ'];
    var i = 0;
    var v = bytes;
    while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
    return (i === 0 ? Math.round(v) : v.toFixed(i >= 2 ? 2 : 1)) + ' ' + units[i];
  }
  function downloadBlob(blob, filename) {
    if (typeof API.downloadBlob === 'function') {
      API.downloadBlob(blob, filename);
      return;
    }
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 1500);
  }
  function fmtTimecode(sec) {
    if (typeof API.fmtTime === 'function') return API.fmtTime(sec, true);
    var s = Math.max(0, Number.isFinite(sec) ? sec : 0);
    var m = Math.floor(s / 60);
    var rem = s - m * 60;
    var whole = Math.floor(rem);
    var cs = Math.floor((rem - whole) * 100);
    return String(m).padStart(2, '0') + ':' + String(whole).padStart(2, '0') + '.' + String(cs).padStart(2, '0');
  }
  function fmtShort(sec) {
    var s = Math.max(0, Number.isFinite(sec) ? sec : 0);
    var m = Math.floor(s / 60);
    var whole = Math.floor(s % 60);
    return m + ':' + String(whole).padStart(2, '0');
  }
  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }
  var idCounter = 1;
  function uid(prefix) {
    idCounter += 1;
    return prefix + '_' + idCounter + '_' + Math.random().toString(36).slice(2, 6);
  }

  var TL_PAD_L = 12;

  function svgIco(path, sz) {
    var s = sz || 13;
    return '<svg class="st-ico" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + '</svg>';
  }
  var ICO = {
    play: svgIco('<polygon points="6,4 20,12 6,20" fill="currentColor" stroke="none"/>', 12),
    pause: svgIco('<rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/>', 12),
    vol: svgIco('<polygon points="11,5 6,9 2,9 2,15 6,15 11,19"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/>', 13),
    mute: svgIco('<polygon points="11,5 6,9 2,9 2,15 6,15 11,19"/><path d="M22 9l-6 6"/><path d="M16 9l6 6"/>', 13),
    muteSm: svgIco('<polygon points="11,5 6,9 2,9 2,15 6,15 11,19"/><path d="M22 9l-6 6"/><path d="M16 9l6 6"/>', 10),
    music: svgIco('<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>', 14),
    musicSm: svgIco('<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>', 10),
    typeSm: svgIco('<path d="M4 6V4h16v2"/><path d="M12 4v16"/><path d="M8.5 20h7"/>', 10),
    close: svgIco('<path d="M18 6 6 18"/><path d="M6 6l12 12"/>', 11),
    subtitles: svgIco('<rect x="2" y="5" width="20" height="14" rx="2.5"/><path d="M6 12h4"/><path d="M13 12h5"/><path d="M6 15.5h7"/><path d="M16 15.5h2"/>', 13),
    zap: svgIco('<polygon points="13,2 4,14 11.5,14 10.5,22 20,10 12.5,10"/>', 13),
    zapSm: svgIco('<polygon points="13,2 4,14 11.5,14 10.5,22 20,10 12.5,10"/>', 11),
    clock: svgIco('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>', 13),
    send: svgIco('<path d="M22 2 11 13"/><polygon points="22,2 15,22 11,13 2,9"/>', 12)
  };

  /* ── Presets: 8 Cinema LUTs & 6 Text Styles ── */
  var LUT_PRESETS = [
    {
      id: 'none', name: 'Оригинал', badge: 'RAW',
      swatch: 'linear-gradient(135deg,#253047,#54637d)',
      brightness: 100, contrast: 100, saturate: 100, sepia: 0, hue: 0, vignette: 0, crispness: 0, blur: 0,
      overlay: null, scanlines: false
    },
    {
      id: 'teal-orange', name: 'Teal & Orange', badge: 'T&O',
      swatch: 'linear-gradient(135deg,#0284c7,#0f766e 48%,#f97316)',
      brightness: 103, contrast: 118, saturate: 124, sepia: 14, hue: -6, vignette: 24, crispness: 18, blur: 0,
      overlay: { mode: 'soft-light', alpha: 0.24, c1: '#ff7b29', c2: '#00b4d8' }, scanlines: false
    },
    {
      id: 'noir', name: 'Кино-Нуар', badge: 'NOIR',
      swatch: 'linear-gradient(135deg,#090a0f,#525866 56%,#e2e8f0)',
      brightness: 98, contrast: 144, saturate: 0, sepia: 8, hue: 0, vignette: 48, crispness: 24, blur: 0,
      overlay: { mode: 'multiply', alpha: 0.14, c1: '#1e293b', c2: '#020617' }, scanlines: false
    },
    {
      id: 'vhs90', name: 'VHS 90-е', badge: 'VHS',
      swatch: 'linear-gradient(135deg,#c026d3,#f59e0b 54%,#38bdf8)',
      brightness: 105, contrast: 92, saturate: 118, sepia: 24, hue: -12, vignette: 34, crispness: 0, blur: 0.8,
      overlay: { mode: 'screen', alpha: 0.15, c1: '#ec4899', c2: '#3b82f6' }, scanlines: true
    },
    {
      id: 'cyberpunk', name: 'Киберпанк', badge: 'CYBER',
      swatch: 'linear-gradient(135deg,#ff007a,#7c3aed 50%,#00f5ff)',
      brightness: 104, contrast: 126, saturate: 155, sepia: 0, hue: -18, vignette: 28, crispness: 22, blur: 0,
      overlay: { mode: 'overlay', alpha: 0.2, c1: '#ff0080', c2: '#00f0ff' }, scanlines: false
    },
    {
      id: 'warm-film', name: 'Тёплая плёнка', badge: 'FILM',
      swatch: 'linear-gradient(135deg,#f59e0b,#d97706 52%,#78350f)',
      brightness: 106, contrast: 108, saturate: 112, sepia: 32, hue: -4, vignette: 22, crispness: 0, blur: 0,
      overlay: { mode: 'soft-light', alpha: 0.22, c1: '#fbbf24', c2: '#92400e' }, scanlines: false
    },
    {
      id: 'nordic', name: 'Холодный Сканди', badge: 'ICE',
      swatch: 'linear-gradient(135deg,#93c5fd,#475569 55%,#0f172a)',
      brightness: 102, contrast: 112, saturate: 76, sepia: 0, hue: 14, vignette: 18, crispness: 14, blur: 0,
      overlay: { mode: 'soft-light', alpha: 0.24, c1: '#7dd3fc', c2: '#1e3a5f' }, scanlines: false
    },
    {
      id: 'punchy', name: 'Сочный Контраст', badge: 'POP',
      swatch: 'linear-gradient(135deg,#22c55e,#eab308 50%,#ef4444)',
      brightness: 105, contrast: 130, saturate: 148, sepia: 0, hue: 0, vignette: 14, crispness: 28, blur: 0,
      overlay: null, scanlines: false
    }
  ];
  var LUT_MAP = {};
  for (var li = 0; li < LUT_PRESETS.length; li++) LUT_MAP[LUT_PRESETS[li].id] = LUT_PRESETS[li];

  var TEXT_PRESETS = [
    { name: 'TikTok Плашка', sample: 'СМОТРИ ДО КОНЦА', style: 'tiktok', pos: 'bottom', size: 46, color: '#0b0e14', bgColor: '#facc15' },
    { name: 'Кино-титр', sample: 'ГЛАВА I — НАЧАЛО', style: 'cinema', pos: 'center', size: 54, color: '#ffffff', bgColor: '#000000' },
    { name: 'Неон Кибер', sample: 'CLUTCH MOMENT', style: 'neon', pos: 'top', size: 50, color: '#e0faff', bgColor: '#00e5ff' },
    { name: 'Ударный Хайлайт', sample: 'EPIC HIGHLIGHT', style: 'tiktok', pos: 'bottom', size: 52, color: '#ffffff', bgColor: '#f43f5e' },
    { name: 'Нижняя строка', sample: '@gigastudio · LIVE', style: 'tiktok', pos: 'bottom', size: 34, color: '#f8fafc', bgColor: '#0f172a' },
    { name: 'Чистые субтитры', sample: 'Субтитры без лишнего', style: 'clean', pos: 'bottom', size: 40, color: '#ffffff', bgColor: '#000000' }
  ];

  var CLIP_COLORS = ['#38bdf8', '#22d3ee', '#60a5fa', '#818cf8', '#f472b6', '#fb923c'];

  /* ── DOM Refs ── */
  function $(id) { return document.getElementById(id); }
  var canvas = $('vidPreviewCanvas');
  var ctx = canvas.getContext('2d', { alpha: false });
  var videoInput = $('gvVideoInput');
  var audioInput = $('gvAudioInput');
  var dropzone = $('gvDropzone');
  var mediaListEl = $('gvMediaList');
  var lutGridEl = $('gvLutGrid');
  var textPresetListEl = $('gvTextPresetList');
  var emptyStage = $('gvEmptyStage');
  var exportOverlay = $('gvExportOverlay');

  var timeCurEl = $('gvTimeCur');
  var timeTotalEl = $('gvTimeTotal');
  var hudAspectEl = $('gvHudAspect');
  var hudResEl = $('gvHudRes');
  var hudLutEl = $('gvHudLut');
  var hudStatusEl = $('gvHudStatus');
  var btnPlay = $('gvBtnPlay');
  var undoCntEl = $('gvUndoCnt');

  var tlScroll = $('gvTlScroll');
  var tlWrap = $('gvTlWrap');
  var rulerEl = $('gvRuler');
  var laneV1 = $('gvLaneV1');
  var laneT1 = $('gvLaneT1');
  var laneA1 = $('gvLaneA1');
  var playheadEl = $('gvPlayhead');
  var playheadCap = $('gvPlayheadCap');
  var tlSummaryEl = $('gvTlSummary');
  var zoomRange = $('gvZoomRange');
  var zoomVal = $('gvZoomVal');

  /* ── Application State ── */
  var mediaBin = [];
  var mediaById = {};
  var clipPlayers = {}; // clipId -> { video, srcNode, gainNode }

  var state = {
    clips: [],   // V1 sequential clips
    texts: [],   // T1 timed overlays
    audios: [],  // A1 music/voiceover tracks
    selected: null, // { type: 'clip' | 'text' | 'audio', id: string }
    aspect: '16:9',
    fitMode: 'blur', // 'blur' | 'fill'
    exportRes: 1080,
    exportFps: 30,
    zoom: 100
  };

  var undoStack = [];
  var MAX_UNDO = 20;

  var playhead = 0;
  var totalDuration = 0;
  var isPlaying = false;
  var isExporting = false;
  var exportAbort = false;
  var isGeneratingDemo = false;
  var lastFrameTs = 0;
  var rafId = 0;
  var lastExport = null;
  var sharpenKernelEl = $('gvSharpenKernel');

  /* ── Web Audio Engine ── */
  var audioCtx = null;
  var masterGain = null;
  var activeAudioNodes = [];
  var exportAudioDest = null;

  function ensureAudioCtx() {
    if (!audioCtx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = 1;
      masterGain.connect(audioCtx.destination);
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(function () {});
    }
    return audioCtx;
  }

  function stopScheduledA1() {
    for (var i = 0; i < activeAudioNodes.length; i++) {
      try { activeAudioNodes[i].stop(); } catch (_e) {}
      try { activeAudioNodes[i].disconnect(); } catch (_e2) {}
    }
    activeAudioNodes = [];
  }

  function startScheduledA1(fromTime) {
    stopScheduledA1();
    var ac = ensureAudioCtx();
    if (!ac || !masterGain) return;
    var now = ac.currentTime;

    for (var i = 0; i < state.audios.length; i++) {
      var item = state.audios[i];
      if (item.muted || item.volume <= 0) continue;
      var asset = mediaById[item.mediaId];
      if (!asset || !asset.audioBuffer) continue;
      var dur = Math.max(0.05, item.trimOut - item.trimIn);
      var aStart = item.offset;
      var aEnd = aStart + dur;
      if (aEnd <= fromTime) continue;

      var src = ac.createBufferSource();
      src.buffer = asset.audioBuffer;
      var g = ac.createGain();
      src.connect(g);
      g.connect(masterGain);

      var delay = Math.max(0, aStart - fromTime);
      var skipInside = Math.max(0, fromTime - aStart);
      var offsetInBuf = item.trimIn + skipInside;
      var playDur = Math.max(0.01, dur - skipInside);

      var peakVol = clamp(item.volume, 0, 2);
      var t0 = now + delay;
      var t1 = t0 + playDur;

      g.gain.setValueAtTime(peakVol, t0);
      if (item.fadeIn > 0 && skipInside < item.fadeIn) {
        var fiRem = Math.min(playDur * 0.5, item.fadeIn - skipInside);
        var startRatio = skipInside / item.fadeIn;
        g.gain.setValueAtTime(peakVol * startRatio, t0);
        g.gain.linearRampToValueAtTime(peakVol, t0 + fiRem);
      }
      if (item.fadeOut > 0 && playDur > 0.05) {
        var fo = Math.min(playDur * 0.5, item.fadeOut);
        g.gain.setValueAtTime(peakVol, Math.max(t0, t1 - fo));
        g.gain.linearRampToValueAtTime(0.0001, t1);
      }

      try {
        src.start(t0, offsetInBuf, playDur);
        activeAudioNodes.push(src);
      } catch (_err) {}
    }
  }

  /* ── Aspect & Resolution Math ── */
  function getOutputDimensions(resHeight, aspect) {
    var h = resHeight || 1080;
    var w = 1920;
    if (aspect === '16:9') {
      w = Math.round(h * 16 / 9);
    } else if (aspect === '9:16') {
      w = h;
      h = Math.round(w * 16 / 9);
    } else if (aspect === '1:1') {
      w = h;
    } else if (aspect === '4:5') {
      w = h;
      h = Math.round(w * 5 / 4);
    }
    w = w & ~1;
    h = h & ~1;
    return { w: Math.max(2, w), h: Math.max(2, h) };
  }

  function updatePreviewCanvasSize() {
    var dims = getOutputDimensions(540, state.aspect);
    if (dims.h > 720) {
      var scale = 720 / dims.h;
      dims.w = Math.round(dims.w * scale) & ~1;
      dims.h = 720;
    }
    if (canvas.width !== dims.w || canvas.height !== dims.h) {
      canvas.width = dims.w;
      canvas.height = dims.h;
    }
    var expDims = getOutputDimensions(state.exportRes, state.aspect);
    hudAspectEl.textContent = state.aspect;
    hudResEl.textContent = expDims.w + '×' + expDims.h;
  }

  /* ── Undo Snapshot System ── */
  function pushUndo() {
    var snap = JSON.stringify({
      clips: state.clips,
      texts: state.texts,
      audios: state.audios,
      selected: state.selected,
      aspect: state.aspect,
      fitMode: state.fitMode
    });
    if (undoStack.length && undoStack[undoStack.length - 1] === snap) return;
    undoStack.push(snap);
    if (undoStack.length > MAX_UNDO) undoStack.shift();
    undoCntEl.textContent = String(undoStack.length);
  }

  function performUndo() {
    if (!undoStack.length) {
      toast('Нечего отменять', 'info');
      return;
    }
    pausePlayback();
    var snap = JSON.parse(undoStack.pop());
    state.clips = snap.clips || [];
    state.texts = snap.texts || [];
    state.audios = snap.audios || [];
    state.selected = snap.selected || null;
    state.aspect = snap.aspect || '16:9';
    state.fitMode = snap.fitMode || 'blur';
    undoCntEl.textContent = String(undoStack.length);
    syncAspectAndFitUI();
    recalcLayout();
    playhead = clamp(playhead, 0, totalDuration);
    renderTimeline();
    renderInspector();
    seekTo(playhead);
    toast('Действие отменено', 'info');
  }

  /* ── Timeline Layout Computation ── */
  function getPxPerSec() {
    return 56 * (state.zoom / 100);
  }

  function recalcLayout() {
    var cursor = 0;
    for (var i = 0; i < state.clips.length; i++) {
      var c = state.clips[i];
      var eff = Math.max(0.05, (c.trimOut - c.trimIn) / c.speed);
      c.tlStart = cursor;
      c.tlDur = eff;
      c.tlEnd = cursor + eff;
      cursor += eff;
    }
    var maxT = cursor;
    for (var ti = 0; ti < state.texts.length; ti++) {
      if (state.texts[ti].end > maxT) maxT = state.texts[ti].end;
    }
    for (var ai = 0; ai < state.audios.length; ai++) {
      var a = state.audios[ai];
      var aEnd = a.offset + Math.max(0.05, a.trimOut - a.trimIn);
      if (aEnd > maxT) maxT = aEnd;
    }
    totalDuration = maxT;
    timeTotalEl.textContent = fmtTimecode(totalDuration);
    tlSummaryEl.textContent = state.clips.length + ' клип(ов) • ' + fmtTimecode(totalDuration);
    emptyStage.classList.toggle('is-hidden', state.clips.length > 0 || state.texts.length > 0);
    updateDiscordCalculator();
  }

  function getClipAtTime(t) {
    if (!state.clips.length) return null;
    for (var i = 0; i < state.clips.length; i++) {
      var c = state.clips[i];
      if (t >= c.tlStart - 0.0001 && (t < c.tlEnd || (i === state.clips.length - 1 && t <= c.tlEnd + 0.05))) {
        return { clip: c, index: i };
      }
    }
    return null;
  }

  /* ── Per-Clip Video Player Pool ── */
  function getClipPlayer(clip) {
    var existing = clipPlayers[clip.id];
    if (existing) return existing;
    var asset = mediaById[clip.mediaId];
    if (!asset) return null;

    var v = document.createElement('video');
    v.src = asset.url;
    v.playsInline = true;
    v.preload = 'auto';
    v.crossOrigin = 'anonymous';
    v.muted = true; // unmuted once attached to Web Audio GainNode
    var rec = { video: v, srcNode: null, gainNode: null, audioAttached: false };
    clipPlayers[clip.id] = rec;
    return rec;
  }

  function attachClipAudio(rec) {
    if (!rec || rec.audioAttached) return;
    var ac = ensureAudioCtx();
    if (!ac || !masterGain) return;
    try {
      var srcNode = ac.createMediaElementSource(rec.video);
      var gainNode = ac.createGain();
      gainNode.gain.value = 1;
      srcNode.connect(gainNode);
      gainNode.connect(masterGain);
      rec.srcNode = srcNode;
      rec.gainNode = gainNode;
      rec.video.muted = false;
      rec.audioAttached = true;
    } catch (_err) {
      rec.video.muted = false;
    }
  }

  function pauseAllClipVideos(exceptClipId) {
    var keys = Object.keys(clipPlayers);
    for (var i = 0; i < keys.length; i++) {
      var id = keys[i];
      if (id === exceptClipId) continue;
      var rec = clipPlayers[id];
      if (rec && rec.video && !rec.video.paused) {
        try { rec.video.pause(); } catch (_e) {}
      }
      if (rec && rec.gainNode) {
        rec.gainNode.gain.value = 0;
      }
    }
  }

  function seekVideoAsync(video, targetTime, timeoutMs) {
    return new Promise(function (resolve) {
      var maxT = Number.isFinite(video.duration) && video.duration > 0 ? Math.max(0, video.duration - 0.015) : targetTime;
      var clamped = clamp(targetTime, 0, Math.max(0, maxT));
      if (video.readyState >= 2 && Math.abs(video.currentTime - clamped) < 0.014) {
        resolve();
        return;
      }
      var done = false;
      function finish() {
        if (done) return;
        done = true;
        video.removeEventListener('seeked', finish);
        video.removeEventListener('loadeddata', onLoad);
        clearTimeout(timer);
        resolve();
      }
      function onLoad() {
        try { video.currentTime = clamped; } catch (_e) { finish(); }
      }
      var timer = setTimeout(finish, timeoutMs || 450);
      video.addEventListener('seeked', finish, { once: true });
      if (video.readyState < 1) {
        video.addEventListener('loadeddata', onLoad, { once: true });
        try { video.load(); } catch (_e2) {}
      } else {
        try { video.currentTime = clamped; } catch (_e3) { finish(); }
      }
    });
  }

  /* ── Media Import & Metadata Probe ── */
  function probeVideoAsset(file, knownDurHint) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var v = document.createElement('video');
      v.muted = true;
      v.playsInline = true;
      v.preload = 'auto';
      v.src = url;

      var settled = false;
      function fail(msg) {
        if (settled) return;
        settled = true;
        URL.revokeObjectURL(url);
        reject(new Error(msg));
      }

      v.onerror = function () { fail('Формат видео не поддерживается браузером: ' + file.name); };

      v.onloadedmetadata = function () {
        var finishMeta = function (dur) {
          var finalDur = Number.isFinite(dur) && dur > 0.05 ? dur : (knownDurHint || 5);
          var thumbT = Math.min(0.4, finalDur * 0.25);
          seekVideoAsync(v, thumbT, 600).then(function () {
            if (settled) return;
            settled = true;
            var tc = document.createElement('canvas');
            tc.width = 160;
            tc.height = 96;
            var tctx = tc.getContext('2d');
            tctx.fillStyle = '#070a12';
            tctx.fillRect(0, 0, 160, 96);
            if (v.videoWidth > 0 && v.videoHeight > 0) {
              var s = Math.max(160 / v.videoWidth, 96 / v.videoHeight);
              var dw = v.videoWidth * s;
              var dh = v.videoHeight * s;
              tctx.drawImage(v, (160 - dw) / 2, (96 - dh) / 2, dw, dh);
            }
            var thumbUrl = tc.toDataURL('image/jpeg', 0.72);
            var asset = {
              id: uid('m'),
              kind: 'video',
              name: file.name,
              file: file,
              url: url,
              sizeBytes: file.size,
              duration: Math.max(0.2, finalDur),
              width: v.videoWidth || 1280,
              height: v.videoHeight || 720,
              thumbUrl: thumbUrl,
              audioBuffer: null
            };
            // Decode audio track asynchronously for offline WAV export
            decodeAssetAudio(asset);
            resolve(asset);
          });
        };

        if (!Number.isFinite(v.duration) || v.duration <= 0) {
          // Workaround for MediaRecorder WebM files without Cues duration
          var onFix = function () {
            v.removeEventListener('timeupdate', onFix);
            var resolvedDur = Number.isFinite(v.duration) && v.duration > 0 ? v.duration : (knownDurHint || 6);
            finishMeta(resolvedDur);
          };
          v.addEventListener('timeupdate', onFix, { once: true });
          try { v.currentTime = 1e6; } catch (_e) { finishMeta(knownDurHint || 6); }
          setTimeout(function () {
            if (!settled) finishMeta(Number.isFinite(v.duration) && v.duration > 0 ? v.duration : (knownDurHint || 6));
          }, 900);
        } else {
          finishMeta(v.duration);
        }
      };
    });
  }

  function decodeAssetAudio(asset) {
    if (!asset || !asset.file) return Promise.resolve(null);
    if (asset.audioBuffer) return Promise.resolve(asset.audioBuffer);
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return Promise.resolve(null);
    return asset.file.arrayBuffer().then(function (buf) {
      var tempCtx = new AC();
      return tempCtx.decodeAudioData(buf.slice(0)).then(function (decoded) {
        asset.audioBuffer = decoded;
        asset.peaks = extractPeaks(decoded, 44);
        try { tempCtx.close(); } catch (_e) {}
        return decoded;
      }).catch(function () {
        try { tempCtx.close(); } catch (_e2) {}
        return null;
      });
    }).catch(function () { return null; });
  }

  function extractPeaks(audioBuffer, count) {
    var ch = audioBuffer.getChannelData(0);
    var step = Math.max(1, Math.floor(ch.length / count));
    var peaks = [];
    for (var i = 0; i < count; i++) {
      var max = 0;
      var start = i * step;
      var end = Math.min(ch.length, start + step);
      for (var j = start; j < end; j += Math.max(1, Math.floor(step / 64))) {
        var v = Math.abs(ch[j]);
        if (v > max) max = v;
      }
      peaks.push(clamp(max, 0.08, 1));
    }
    return peaks;
  }

  function probeAudioAsset(file) {
    var url = URL.createObjectURL(file);
    var asset = {
      id: uid('m'),
      kind: 'audio',
      name: file.name,
      file: file,
      url: url,
      sizeBytes: file.size,
      duration: 5,
      width: 0,
      height: 0,
      thumbUrl: '',
      audioBuffer: null,
      peaks: []
    };
    return decodeAssetAudio(asset).then(function (decoded) {
      if (!decoded) {
        URL.revokeObjectURL(url);
        throw new Error('Не удалось декодировать аудиофайл: ' + file.name);
      }
      asset.duration = Math.max(0.2, decoded.duration);
      return asset;
    });
  }

  function handleFiles(files, forcedKind) {
    var list = Array.prototype.slice.call(files || []);
    if (!list.length) return;

    list.forEach(function (file) {
      var isAudio = forcedKind === 'audio' ||
        (file.type && file.type.indexOf('audio/') === 0) ||
        /\.(mp3|wav|ogg|m4a|flac|aac)$/i.test(file.name);

      if (isAudio) {
        probeAudioAsset(file).then(function (asset) {
          mediaBin.push(asset);
          mediaById[asset.id] = asset;
          renderMediaBin();
          addAudioToTimeline(asset.id);
          toast('Аудио добавлено: ' + asset.name, 'success');
        }).catch(function (err) {
          toast(err.message || 'Ошибка чтения аудио', 'error');
        });
      } else {
        probeVideoAsset(file, 0).then(function (asset) {
          mediaBin.push(asset);
          mediaById[asset.id] = asset;
          renderMediaBin();
          addClipToTimeline(asset.id);
          toast('Видео добавлено: ' + asset.name, 'success');
        }).catch(function (err) {
          toast(err.message || 'Ошибка чтения видео', 'error');
        });
      }
    });
  }

  /* ── Timeline Mutators ── */
  function addClipToTimeline(mediaId) {
    var asset = mediaById[mediaId];
    if (!asset || asset.kind !== 'video') return;
    pushUndo();
    var clip = {
      id: uid('c'),
      mediaId: asset.id,
      name: asset.name,
      sourceDur: asset.duration,
      trimIn: 0,
      trimOut: asset.duration,
      speed: 1,
      volume: 1,
      muted: false,
      lut: 'none',
      brightness: 100,
      contrast: 100,
      saturate: 100,
      sepia: 0,
      hue: 0,
      vignette: 0,
      crispness: 0,
      blur: 0,
      colorTag: CLIP_COLORS[state.clips.length % CLIP_COLORS.length],
      tlStart: 0,
      tlDur: asset.duration,
      tlEnd: asset.duration
    };
    state.clips.push(clip);
    state.selected = { type: 'clip', id: clip.id };
    recalcLayout();
    getClipPlayer(clip);
    renderTimeline();
    renderInspector();
    seekTo(clip.tlStart);
  }

  function addAudioToTimeline(mediaId) {
    var asset = mediaById[mediaId];
    if (!asset || asset.kind !== 'audio') return;
    pushUndo();
    var audioItem = {
      id: uid('a'),
      mediaId: asset.id,
      name: asset.name,
      sourceDur: asset.duration,
      offset: playhead,
      trimIn: 0,
      trimOut: asset.duration,
      volume: 0.75,
      muted: false,
      fadeIn: 0.3,
      fadeOut: 0.5
    };
    state.audios.push(audioItem);
    state.selected = { type: 'audio', id: audioItem.id };
    recalcLayout();
    renderTimeline();
    renderInspector();
  }

  function addTextAtPlayhead(preset) {
    pushUndo();
    var start = Number(playhead.toFixed(2));
    var dur = Math.min(3, Math.max(1.5, totalDuration > start + 0.5 ? totalDuration - start : 3));
    var item = {
      id: uid('t'),
      text: preset ? preset.sample : 'НОВЫЙ ТИТР',
      start: start,
      end: Number((start + dur).toFixed(2)),
      pos: preset ? preset.pos : 'bottom',
      size: preset ? preset.size : 46,
      color: preset ? preset.color : '#ffffff',
      bgColor: preset ? preset.bgColor : '#ff4d6d',
      style: preset ? preset.style : 'tiktok'
    };
    state.texts.push(item);
    state.selected = { type: 'text', id: item.id };
    recalcLayout();
    switchRightTab('text');
    renderTimeline();
    renderInspector();
    renderFrame(playhead);
    toast('Титр добавлен в ' + fmtTimecode(start), 'success');
  }

  function splitAtPlayhead() {
    var hit = getClipAtTime(playhead);
    if (!hit) {
      toast('Поставьте плейхед на клип для разреза', 'info');
      return;
    }
    var c = hit.clip;
    var localTl = playhead - c.tlStart;
    if (localTl < 0.08 || (c.tlEnd - playhead) < 0.08) {
      toast('Слишком близко к краю клипа', 'info');
      return;
    }
    pushUndo();
    var splitSrc = c.trimIn + localTl * c.speed;
    var rightClip = JSON.parse(JSON.stringify(c));
    rightClip.id = uid('c');
    rightClip.trimIn = splitSrc;
    c.trimOut = splitSrc;
    state.clips.splice(hit.index + 1, 0, rightClip);
    state.selected = { type: 'clip', id: rightClip.id };
    recalcLayout();
    getClipPlayer(rightClip);
    renderTimeline();
    renderInspector();
    seekTo(playhead);
    toast('Клип разрезан в ' + fmtTimecode(playhead), 'success');
  }

  function deleteSelected() {
    if (!state.selected) {
      toast('Сначала выделите клип, титр или аудио', 'info');
      return;
    }
    pushUndo();
    var sel = state.selected;
    if (sel.type === 'clip') {
      state.clips = state.clips.filter(function (c) { return c.id !== sel.id; });
      if (clipPlayers[sel.id]) {
        try { clipPlayers[sel.id].video.pause(); } catch (_e) {}
        delete clipPlayers[sel.id];
      }
      state.selected = state.clips.length ? { type: 'clip', id: state.clips[0].id } : null;
    } else if (sel.type === 'text') {
      state.texts = state.texts.filter(function (t) { return t.id !== sel.id; });
      state.selected = state.texts.length ? { type: 'text', id: state.texts[0].id } : null;
    } else if (sel.type === 'audio') {
      state.audios = state.audios.filter(function (a) { return a.id !== sel.id; });
      state.selected = state.audios.length ? { type: 'audio', id: state.audios[0].id } : null;
    }
    recalcLayout();
    playhead = clamp(playhead, 0, totalDuration);
    renderTimeline();
    renderInspector();
    seekTo(playhead);
    toast('Удалено с таймлайна', 'info');
  }

  function getSelectedClip() {
    if (!state.selected || state.selected.type !== 'clip') return null;
    for (var i = 0; i < state.clips.length; i++) {
      if (state.clips[i].id === state.selected.id) return state.clips[i];
    }
    return null;
  }
  function getSelectedText() {
    if (!state.selected || state.selected.type !== 'text') return null;
    for (var i = 0; i < state.texts.length; i++) {
      if (state.texts[i].id === state.selected.id) return state.texts[i];
    }
    return null;
  }
  function getSelectedAudio() {
    if (!state.selected || state.selected.type !== 'audio') return null;
    for (var i = 0; i < state.audios.length; i++) {
      if (state.audios[i].id === state.selected.id) return state.audios[i];
    }
    return null;
  }

  function applyLutToClip(clip, lutId) {
    var lut = LUT_MAP[lutId] || LUT_PRESETS[0];
    clip.lut = lut.id;
    clip.brightness = lut.brightness;
    clip.contrast = lut.contrast;
    clip.saturate = lut.saturate;
    clip.sepia = lut.sepia;
    clip.hue = lut.hue;
    clip.vignette = lut.vignette;
    clip.crispness = lut.crispness || 0;
    clip.blur = lut.blur || 0;
  }

  /* ── Compositor: Live 60 FPS Preview & High-Res Export Renderer ── */
  function buildClipFilterString(clip) {
    var blurPx = Number(clip.blur) || 0;
    var crisp = clamp(Number(clip.crispness) || 0, 0, 100);
    var parts = [
      'brightness(' + clip.brightness + '%)',
      'contrast(' + clip.contrast + '%)',
      'saturate(' + clip.saturate + '%)'
    ];
    if (clip.sepia > 0) parts.push('sepia(' + clip.sepia + '%)');
    if (clip.hue !== 0) parts.push('hue-rotate(' + clip.hue + 'deg)');
    if (blurPx > 0) parts.push('blur(' + blurPx.toFixed(1) + 'px)');
    if (crisp > 0 && sharpenKernelEl) {
      var k = (crisp / 100) * 0.75;
      var center = (1 + 4 * k).toFixed(3);
      var edge = (-k).toFixed(3);
      sharpenKernelEl.setAttribute(
        'kernelMatrix',
        '0 ' + edge + ' 0 ' + edge + ' ' + center + ' ' + edge + ' 0 ' + edge + ' 0'
      );
      parts.push('url(#gvSharpenSvg)');
    }
    return parts.join(' ');
  }

  function drawRoundedRect(c2d, x, y, w, h, r) {
    var rad = Math.min(r, w / 2, h / 2);
    c2d.beginPath();
    c2d.moveTo(x + rad, y);
    c2d.lineTo(x + w - rad, y);
    c2d.quadraticCurveTo(x + w, y, x + w, y + rad);
    c2d.lineTo(x + w, y + h - rad);
    c2d.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    c2d.lineTo(x + rad, y + h);
    c2d.quadraticCurveTo(x, y + h, x, y + h - rad);
    c2d.lineTo(x, y + rad);
    c2d.quadraticCurveTo(x, y, x + rad, y);
    c2d.closePath();
  }

  function renderCompositeFrame(targetCtx, outW, outH, t) {
    targetCtx.save();
    targetCtx.setTransform(1, 0, 0, 1, 0, 0);
    targetCtx.filter = 'none';
    targetCtx.globalAlpha = 1;
    targetCtx.globalCompositeOperation = 'source-over';
    targetCtx.fillStyle = '#05070b';
    targetCtx.fillRect(0, 0, outW, outH);

    var hit = getClipAtTime(t);
    if (hit) {
      var clip = hit.clip;
      var rec = getClipPlayer(clip);
      var video = rec ? rec.video : null;
      var lut = LUT_MAP[clip.lut] || LUT_PRESETS[0];

      if (video && video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
        var vw = video.videoWidth;
        var vh = video.videoHeight;
        var filterStr = buildClipFilterString(clip);

        var coverScale = Math.max(outW / vw, outH / vh);
        var containScale = Math.min(outW / vw, outH / vh);

        if (state.fitMode === 'blur') {
          var needsBackdrop = Math.abs((vw / vh) - (outW / outH)) > 0.03;
          if (needsBackdrop) {
            var bgScale = coverScale * 1.12;
            var bgW = vw * bgScale;
            var bgH = vh * bgScale;
            targetCtx.save();
            targetCtx.filter = 'blur(' + Math.max(12, Math.round(outW * 0.024)) + 'px) brightness(56%) saturate(120%)';
            targetCtx.drawImage(video, (outW - bgW) / 2, (outH - bgH) / 2, bgW, bgH);
            targetCtx.restore();
          }
          var fgW = vw * containScale;
          var fgH = vh * containScale;
          var fgX = (outW - fgW) / 2;
          var fgY = (outH - fgH) / 2;
          targetCtx.save();
          if (needsBackdrop) {
            targetCtx.shadowColor = 'rgba(0,0,0,0.65)';
            targetCtx.shadowBlur = Math.round(outW * 0.028);
          }
          targetCtx.filter = filterStr;
          targetCtx.drawImage(video, fgX, fgY, fgW, fgH);
          targetCtx.restore();
        } else {
          var fillW = vw * coverScale;
          var fillH = vh * coverScale;
          targetCtx.save();
          targetCtx.filter = filterStr;
          targetCtx.drawImage(video, (outW - fillW) / 2, (outH - fillH) / 2, fillW, fillH);
          targetCtx.restore();
        }

        // Cinema LUT atmospheric color split pass
        if (lut && lut.overlay) {
          targetCtx.save();
          targetCtx.globalCompositeOperation = lut.overlay.mode;
          targetCtx.globalAlpha = lut.overlay.alpha;
          var grad = targetCtx.createLinearGradient(0, 0, outW, outH);
          grad.addColorStop(0, lut.overlay.c1);
          grad.addColorStop(1, lut.overlay.c2);
          targetCtx.fillStyle = grad;
          targetCtx.fillRect(0, 0, outW, outH);
          targetCtx.restore();
        }

        // VHS Scanlines effect
        if (lut && lut.scanlines) {
          targetCtx.save();
          targetCtx.fillStyle = 'rgba(0,0,0,0.16)';
          var step = Math.max(3, Math.round(outH / 160));
          for (var sy = 0; sy < outH; sy += step * 2) {
            targetCtx.fillRect(0, sy, outW, step * 0.6);
          }
          targetCtx.restore();
        }

        // Vignette pass
        if (clip.vignette > 0) {
          targetCtx.save();
          var cx = outW / 2;
          var cy = outH / 2;
          var maxR = Math.hypot(cx, cy);
          var vGrad = targetCtx.createRadialGradient(cx, cy, maxR * 0.36, cx, cy, maxR * 1.02);
          vGrad.addColorStop(0, 'rgba(0,0,0,0)');
          vGrad.addColorStop(1, 'rgba(0,0,0,' + (clip.vignette / 100 * 0.88).toFixed(3) + ')');
          targetCtx.fillStyle = vGrad;
          targetCtx.fillRect(0, 0, outW, outH);
          targetCtx.restore();
        }
      }
    }

    // Render Timed Subtitles / Text Overlays (T1)
    for (var ti = 0; ti < state.texts.length; ti++) {
      var item = state.texts[ti];
      if (t < item.start || t > item.end) continue;
      var lines = String(item.text || '').split(/\\r?\\n/).filter(function (s) { return s.length > 0; });
      if (!lines.length) continue;

      var age = t - item.start;
      var pop = age < 0.14 ? (0.9 + 0.1 * (age / 0.14)) : 1;
      var alpha = age < 0.1 ? (age / 0.1) : 1;

      var fontPx = Math.max(14, Math.round(item.size * (outH / 720)));
      var lineH = fontPx * 1.26;
      var totalH = lines.length * lineH;
      var baseY = outH * 0.84;
      if (item.pos === 'top') baseY = outH * 0.14;
      else if (item.pos === 'center') baseY = outH * 0.5;
      var startY = baseY - totalH / 2 + lineH / 2;

      targetCtx.save();
      targetCtx.globalAlpha = clamp(alpha, 0, 1);
      targetCtx.translate(outW / 2, baseY);
      targetCtx.scale(pop, pop);
      targetCtx.translate(-outW / 2, -baseY);
      targetCtx.font = '800 ' + fontPx + 'px "Unbounded", "Inter", system-ui, sans-serif';
      targetCtx.textAlign = 'center';
      targetCtx.textBaseline = 'middle';

      for (var ln = 0; ln < lines.length; ln++) {
        var textLine = lines[ln];
        var ly = startY + ln * lineH;
        var metrics = targetCtx.measureText(textLine);
        var tw = metrics.width;

        if (item.style === 'tiktok') {
          var padX = Math.round(fontPx * 0.42);
          var padY = Math.round(fontPx * 0.22);
          targetCtx.save();
          targetCtx.shadowColor = 'rgba(0,0,0,0.45)';
          targetCtx.shadowBlur = Math.round(fontPx * 0.35);
          targetCtx.shadowOffsetY = Math.round(fontPx * 0.08);
          targetCtx.fillStyle = item.bgColor || '#facc15';
          drawRoundedRect(targetCtx, outW / 2 - tw / 2 - padX, ly - fontPx / 2 - padY, tw + padX * 2, fontPx + padY * 2, Math.round(fontPx * 0.28));
          targetCtx.fill();
          targetCtx.restore();
          targetCtx.fillStyle = item.color || '#0b0e14';
          targetCtx.fillText(textLine, outW / 2, ly);
        } else if (item.style === 'neon') {
          targetCtx.save();
          targetCtx.shadowColor = item.bgColor || '#00e5ff';
          targetCtx.shadowBlur = Math.round(fontPx * 0.55);
          targetCtx.fillStyle = item.bgColor || '#00e5ff';
          targetCtx.fillText(textLine, outW / 2, ly);
          targetCtx.shadowBlur = Math.round(fontPx * 0.22);
          targetCtx.fillStyle = item.color || '#ffffff';
          targetCtx.fillText(textLine, outW / 2, ly);
          targetCtx.restore();
        } else if (item.style === 'cinema') {
          targetCtx.save();
          targetCtx.lineJoin = 'round';
          targetCtx.lineWidth = Math.max(3, Math.round(fontPx * 0.16));
          targetCtx.strokeStyle = item.bgColor || '#000000';
          targetCtx.shadowColor = 'rgba(0,0,0,0.72)';
          targetCtx.shadowBlur = Math.round(fontPx * 0.26);
          targetCtx.strokeText(textLine, outW / 2, ly);
          targetCtx.fillStyle = item.color || '#ffffff';
          targetCtx.fillText(textLine, outW / 2, ly);
          targetCtx.restore();
        } else {
          targetCtx.save();
          targetCtx.shadowColor = 'rgba(0,0,0,0.8)';
          targetCtx.shadowBlur = Math.round(fontPx * 0.24);
          targetCtx.shadowOffsetY = Math.round(fontPx * 0.06);
          targetCtx.fillStyle = item.color || '#ffffff';
          targetCtx.fillText(textLine, outW / 2, ly);
          targetCtx.restore();
        }
      }
      targetCtx.restore();
    }

    targetCtx.restore();
  }

  function renderFrame(t) {
    renderCompositeFrame(ctx, canvas.width, canvas.height, t);
    timeCurEl.textContent = fmtTimecode(t);
    var px = TL_PAD_L + t * getPxPerSec();
    playheadEl.style.transform = 'translateX(' + px.toFixed(1) + 'px)';
    var hit = getClipAtTime(t);
    var activeLut = hit ? (LUT_MAP[hit.clip.lut] || LUT_PRESETS[0]) : LUT_PRESETS[0];
    hudLutEl.textContent = activeLut.badge;
  }

  /* ── Transport & Real-Time Playback Loop ── */
  function seekTo(t) {
    playhead = clamp(t, 0, Math.max(0, totalDuration));
    var hit = getClipAtTime(playhead);
    if (hit) {
      var rec = getClipPlayer(hit.clip);
      if (rec && rec.video) {
        var srcT = hit.clip.trimIn + (playhead - hit.clip.tlStart) * hit.clip.speed;
        seekVideoAsync(rec.video, srcT, 320).then(function () {
          if (!isPlaying && !isExporting) renderFrame(playhead);
        });
      }
    }
    renderFrame(playhead);
  }

  function startPlayback() {
    if (isExporting) return;
    if (totalDuration <= 0.01) {
      toast('Добавьте видеоклип или загрузите тестовый клип', 'info');
      return;
    }
    if (playhead >= totalDuration - 0.03) {
      playhead = 0;
    }
    ensureAudioCtx();
    isPlaying = true;
    btnPlay.innerHTML = ICO.pause + '<span>Пауза</span>';
    hudStatusEl.textContent = 'ВОСПРОИЗВЕДЕНИЕ';
    lastFrameTs = performance.now();
    startScheduledA1(playhead);
    scheduleNextLoop();
  }

  function pausePlayback() {
    isPlaying = false;
    btnPlay.innerHTML = ICO.play + '<span>Пуск</span>';
    if (!isExporting) hudStatusEl.textContent = 'ГОТОВ';
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    stopScheduledA1();
    pauseAllClipVideos(null);
  }

  function togglePlayback() {
    if (isPlaying) pausePlayback();
    else startPlayback();
  }

  function syncActiveClipForPlay(t) {
    var hit = getClipAtTime(t);
    if (!hit) {
      pauseAllClipVideos(null);
      return;
    }
    var clip = hit.clip;
    var rec = getClipPlayer(clip);
    if (!rec) return;
    attachClipAudio(rec);
    pauseAllClipVideos(clip.id);

    var v = rec.video;
    var srcT = clip.trimIn + (t - clip.tlStart) * clip.speed;
    if (Math.abs(v.playbackRate - clip.speed) > 0.01) {
      try { v.playbackRate = clip.speed; } catch (_e) {}
    }
    if (rec.gainNode) {
      rec.gainNode.gain.value = clip.muted ? 0 : clamp(clip.volume, 0, 2);
    } else {
      v.muted = clip.muted;
      v.volume = clamp(clip.volume, 0, 1);
    }

    var maxDrift = Math.max(0.22, 0.16 * clip.speed);
    if (v.paused) {
      if (Math.abs(v.currentTime - srcT) > 0.05) {
        try { v.currentTime = clamp(srcT, 0, Math.max(0, clip.sourceDur - 0.02)); } catch (_e2) {}
      }
      v.play().catch(function () {});
    } else if (!v.seeking && Math.abs(v.currentTime - srcT) > maxDrift) {
      try { v.currentTime = clamp(srcT, 0, Math.max(0, clip.sourceDur - 0.02)); } catch (_e3) {}
    }

    // Pre-seek upcoming clip so cut boundary has zero black flash
    var nextClip = state.clips[hit.index + 1];
    if (nextClip && (clip.tlEnd - t) < 0.8) {
      var nextRec = getClipPlayer(nextClip);
      if (nextRec && nextRec.video && nextRec.video.paused && Math.abs(nextRec.video.currentTime - nextClip.trimIn) > 0.08) {
        try { nextRec.video.currentTime = nextClip.trimIn; } catch (_e4) {}
      }
    }
  }

  function scheduleNextLoop() {
    if (!isPlaying) return;
    rafId = requestAnimationFrame(function (now) {
      if (!isPlaying) return;
      var dt = Math.min(0.1, Math.max(0, (now - lastFrameTs) / 1000));
      lastFrameTs = now;
      playhead += dt;
      if (playhead >= totalDuration) {
        playhead = totalDuration;
        renderFrame(playhead);
        pausePlayback();
        return;
      }
      syncActiveClipForPlay(playhead);
      renderFrame(playhead);
      // Keep playhead scrolled into view during playback
      var px = TL_PAD_L + playhead * getPxPerSec();
      if (px > tlScroll.scrollLeft + tlScroll.clientWidth - 40) {
        tlScroll.scrollLeft = px - tlScroll.clientWidth * 0.25;
      }
      scheduleNextLoop();
    });
  }

  /* ── Render Left Panels: Media Bin, LUTs, Text Presets ── */
  function renderMediaBin() {
    if (!mediaBin.length) {
      mediaListEl.innerHTML = '<div class="gv-hint-box" style="border:1px dashed var(--st-line-hi);border-radius:6px">Медиатека пуста. Загрузите файлы или нажмите <strong>Тестовый клип (6с)</strong>.</div>';
      return;
    }
    var html = '';
    for (var i = 0; i < mediaBin.length; i++) {
      var m = mediaBin[i];
      var thumbHtml = m.kind === 'video'
        ? '<img src="' + m.thumbUrl + '" alt="" /><span class="gv-media-badge">' + fmtShort(m.duration) + '</span>'
        : ICO.music + '<span class="gv-media-badge">' + fmtShort(m.duration) + '</span>';
      var infoText = m.kind === 'video'
        ? (m.width + '×' + m.height + ' · ' + fmtBytes(m.sizeBytes))
        : ('AUDIO · ' + fmtBytes(m.sizeBytes));
      html += '<div class="gv-media-card">' +
        '<div class="gv-media-thumb">' + thumbHtml + '</div>' +
        '<div class="gv-media-meta">' +
          '<div class="gv-media-name" title="' + esc(m.name) + '">' + esc(m.name) + '</div>' +
          '<div class="gv-media-info">' + esc(infoText) + '</div>' +
          '<div class="gv-media-btns">' +
            '<button type="button" class="st-btn st-btn-accent st-btn-sm" data-add-tl="' + esc(m.id) + '" style="padding:0 7px;height:24px;font-size:10.5px">+ На таймлайн</button>' +
            '<button type="button" class="st-btn st-btn-ghost st-btn-sm" data-rm-bin="' + esc(m.id) + '" style="padding:0 5px;height:24px" aria-label="Удалить из медиатеки">' + ICO.close + '</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    }
    mediaListEl.innerHTML = html;
  }

  function renderLutGrid() {
    var selClip = getSelectedClip();
    var activeId = selClip ? selClip.lut : 'none';
    var html = '';
    for (var i = 0; i < LUT_PRESETS.length; i++) {
      var lut = LUT_PRESETS[i];
      html += '<button type="button" class="gv-lut-card' + (lut.id === activeId ? ' is-active' : '') + '" data-lut-id="' + esc(lut.id) + '">' +
        '<div class="gv-lut-swatch" style="background:' + lut.swatch + '"><span class="gv-lut-tag">' + esc(lut.badge) + '</span></div>' +
        '<div class="gv-lut-name">' + esc(lut.name) + '</div>' +
      '</button>';
    }
    lutGridEl.innerHTML = html;
  }

  function renderTextPresets() {
    var html = '';
    for (var i = 0; i < TEXT_PRESETS.length; i++) {
      var p = TEXT_PRESETS[i];
      var sampleStyle = p.style === 'tiktok'
        ? ('background:' + p.bgColor + ';color:' + p.color + ';padding:2px 7px;border-radius:5px;display:inline-block')
        : p.style === 'neon'
          ? ('color:' + p.color + ';text-shadow:0 0 10px ' + p.bgColor)
          : ('color:' + p.color);
      html += '<button type="button" class="gv-text-preset" data-text-preset="' + i + '">' +
        '<div><span class="gv-text-preset-sample" style="' + sampleStyle + '">' + esc(p.sample) + '</span></div>' +
        '<div class="gv-text-preset-meta">' + esc(p.name) + ' • ' + p.pos + '</div>' +
      '</button>';
    }
    textPresetListEl.innerHTML = html;
  }

  /* ── Render Interactive Multi-Track Timeline ── */
  function renderTimeline() {
    var pps = getPxPerSec();
    var viewSecs = Math.max(totalDuration + 6, Math.ceil((tlScroll.clientWidth || 700) / pps) + 2);
    var widthPx = Math.max(tlScroll.clientWidth || 700, Math.ceil(TL_PAD_L + viewSecs * pps));
    tlWrap.style.width = widthPx + 'px';

    // Ruler Ticks (offset by TL_PAD_L; 0:00 label shifted clear of playhead)
    var majorStep = pps >= 120 ? 1 : (pps >= 55 ? 2 : 5);
    var minorDiv = majorStep === 1 ? 4 : (majorStep === 2 ? 4 : 5);
    var minorStep = majorStep / minorDiv;
    var rulerHtml = '';
    for (var s = 0; s <= viewSecs; s += minorStep) {
      var rounded = Math.round(s * 100) / 100;
      var x = TL_PAD_L + rounded * pps;
      var isMajor = Math.abs((rounded % majorStep)) < 0.01 || Math.abs((rounded % majorStep) - majorStep) < 0.01;
      var isZero = rounded < 0.005;
      rulerHtml += '<div class="gv-tick' + (isMajor ? ' is-major' : '') + (isZero ? ' is-zero' : '') + '" style="left:' + x.toFixed(1) + 'px">' +
        (isMajor ? '<span class="gv-tick-label">' + fmtShort(rounded) + '</span>' : '') +
      '</div>';
    }
    rulerEl.innerHTML = rulerHtml;

    // V1 Clips
    var vHtml = '';
    for (var i = 0; i < state.clips.length; i++) {
      var c = state.clips[i];
      var asset = mediaById[c.mediaId];
      var left = TL_PAD_L + c.tlStart * pps;
      var w = Math.max(24, c.tlDur * pps);
      var isSel = state.selected && state.selected.type === 'clip' && state.selected.id === c.id;
      var lutObj = LUT_MAP[c.lut] || LUT_PRESETS[0];
      var stripStyle = asset && asset.thumbUrl ? ('background-image:url(' + asset.thumbUrl + ')') : '';
      vHtml += '<div class="gv-clip-block' + (isSel ? ' is-selected' : '') + '" data-clip-id="' + esc(c.id) + '" style="left:' + left.toFixed(1) + 'px;width:' + w.toFixed(1) + 'px;border-color:' + (isSel ? '#ffffff' : c.colorTag) + '">' +
        '<div class="gv-clip-strip" style="' + stripStyle + '"></div>' +
        '<div class="gv-handle gv-handle-l" data-drag="clip-l" data-id="' + esc(c.id) + '" title="Тяните для обрезки начала"></div>' +
        '<div class="gv-clip-top"><span class="gv-clip-name">' + esc(c.name) + '</span></div>' +
        '<div class="gv-clip-tags">' +
          '<span class="gv-mini-pill">' + c.tlDur.toFixed(2) + 's</span>' +
          (c.speed !== 1 ? '<span class="gv-mini-pill">' + c.speed + 'x</span>' : '') +
          (c.lut !== 'none' ? '<span class="gv-mini-pill">' + esc(lutObj.badge) + '</span>' : '') +
          (c.muted ? '<span class="gv-mini-pill">' + ICO.muteSm + '</span>' : '') +
        '</div>' +
        '<div class="gv-handle gv-handle-r" data-drag="clip-r" data-id="' + esc(c.id) + '" title="Тяните для обрезки конца"></div>' +
      '</div>';
    }
    laneV1.innerHTML = vHtml;

    // T1 Texts
    var tHtml = '';
    for (var ti = 0; ti < state.texts.length; ti++) {
      var tx = state.texts[ti];
      var tLeft = TL_PAD_L + tx.start * pps;
      var tW = Math.max(24, (tx.end - tx.start) * pps);
      var tSel = state.selected && state.selected.type === 'text' && state.selected.id === tx.id;
      tHtml += '<div class="gv-text-block' + (tSel ? ' is-selected' : '') + '" data-drag="text-move" data-id="' + esc(tx.id) + '" style="left:' + tLeft.toFixed(1) + 'px;width:' + tW.toFixed(1) + 'px">' +
        '<div class="gv-handle gv-handle-l" data-drag="text-l" data-id="' + esc(tx.id) + '"></div>' +
        '<span style="display:inline-flex;align-items:center;gap:4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;pointer-events:none">' + ICO.typeSm + '<span>' + esc(tx.text.replace(/\\n/g, ' ')) + '</span></span>' +
        '<div class="gv-handle gv-handle-r" data-drag="text-r" data-id="' + esc(tx.id) + '"></div>' +
      '</div>';
    }
    laneT1.innerHTML = tHtml;

    // A1 Audio
    var aHtml = '';
    for (var ai = 0; ai < state.audios.length; ai++) {
      var au = state.audios[ai];
      var aAsset = mediaById[au.mediaId];
      var aDur = Math.max(0.05, au.trimOut - au.trimIn);
      var aLeft = TL_PAD_L + au.offset * pps;
      var aW = Math.max(28, aDur * pps);
      var aSel = state.selected && state.selected.type === 'audio' && state.selected.id === au.id;
      var barsHtml = '';
      var peaks = (aAsset && aAsset.peaks && aAsset.peaks.length) ? aAsset.peaks : [0.3, 0.7, 0.5, 0.9, 0.4, 0.8, 0.6, 0.5];
      var barCount = Math.min(48, Math.max(8, Math.floor(aW / 7)));
      for (var bi = 0; bi < barCount; bi++) {
        var pk = peaks[Math.floor((bi / barCount) * peaks.length)] || 0.35;
        barsHtml += '<div class="gv-wave-bar" style="height:' + Math.round(pk * 100) + '%"></div>';
      }
      aHtml += '<div class="gv-audio-block' + (aSel ? ' is-selected' : '') + '" data-drag="audio-move" data-id="' + esc(au.id) + '" style="left:' + aLeft.toFixed(1) + 'px;width:' + aW.toFixed(1) + 'px">' +
        '<div class="gv-handle gv-handle-l" data-drag="audio-l" data-id="' + esc(au.id) + '"></div>' +
        '<div class="gv-clip-top"><span class="gv-clip-name" style="font-size:10px">' + ICO.musicSm + '<span>' + esc(au.name) + '</span></span><span class="gv-mini-pill" style="font-size:9px">' + (au.muted ? ICO.muteSm : Math.round(au.volume * 100) + '%') + '</span></div>' +
        '<div class="gv-wave-bars">' + barsHtml + '</div>' +
        '<div class="gv-handle gv-handle-r" data-drag="audio-r" data-id="' + esc(au.id) + '"></div>' +
      '</div>';
    }
    laneA1.innerHTML = aHtml;

    playheadEl.style.transform = 'translateX(' + (TL_PAD_L + playhead * pps).toFixed(1) + 'px)';
  }

  /* ── Render Right Inspector ── */
  function renderInspector() {
    var selClip = getSelectedClip();
    var selAudio = getSelectedAudio();
    var selText = getSelectedText();

    $('gvInspectorEmpty').style.display = (!selClip && !selAudio) ? 'block' : 'none';
    $('gvClipInspector').style.display = selClip ? 'flex' : 'none';
    $('gvAudioInspector').style.display = selAudio ? 'flex' : 'none';

    if (selClip) {
      $('gvSelClipName').textContent = selClip.name;
      $('gvSelClipDur').textContent = selClip.tlDur.toFixed(2) + 's';
      var inTrimIn = $('gvInTrimIn');
      var inTrimOut = $('gvInTrimOut');
      inTrimIn.max = String(selClip.sourceDur.toFixed(2));
      inTrimOut.max = String(selClip.sourceDur.toFixed(2));
      inTrimIn.value = String(selClip.trimIn.toFixed(2));
      inTrimOut.value = String(selClip.trimOut.toFixed(2));
      $('gvValTrimIn').textContent = selClip.trimIn.toFixed(2) + 's';
      $('gvValTrimOut').textContent = selClip.trimOut.toFixed(2) + 's';
      $('gvValSpeed').textContent = selClip.speed + 'x';
      var spBtns = $('gvSpeedPills').querySelectorAll('[data-speed]');
      for (var si = 0; si < spBtns.length; si++) {
        spBtns[si].classList.toggle('is-active', Number(spBtns[si].getAttribute('data-speed')) === selClip.speed);
      }
      var volPct = Math.round(selClip.volume * 100);
      $('gvInVol').value = String(volPct);
      $('gvValVol').textContent = volPct + '%';
      $('gvMuteClipBtn').innerHTML = selClip.muted ? ICO.mute : ICO.vol;

      $('gvInBright').value = String(selClip.brightness);
      $('gvValBright').textContent = selClip.brightness + '%';
      $('gvInContrast').value = String(selClip.contrast);
      $('gvValContrast').textContent = selClip.contrast + '%';
      $('gvInSat').value = String(selClip.saturate);
      $('gvValSat').textContent = selClip.saturate + '%';
      $('gvInSepia').value = String(selClip.sepia);
      $('gvValSepia').textContent = selClip.sepia + '%';
      $('gvInHue').value = String(selClip.hue);
      $('gvValHue').textContent = selClip.hue + '°';
      $('gvInVig').value = String(selClip.vignette);
      $('gvValVig').textContent = selClip.vignette + '%';
      var crispVal = Math.round(Number(selClip.crispness) || 0);
      var blurVal = Number(selClip.blur) || 0;
      $('gvInCrisp').value = String(crispVal);
      $('gvValCrisp').textContent = crispVal + '%';
      $('gvInBlur').value = String(blurVal);
      $('gvValBlur').textContent = (blurVal > 0 ? blurVal.toFixed(1) : '0') + ' px';
    }

    if (selAudio) {
      $('gvSelAudioName').textContent = selAudio.name;
      var maxOff = Math.max(60, Math.ceil(totalDuration + 15));
      $('gvInAudOffset').max = String(maxOff);
      $('gvInAudOffset').value = String(selAudio.offset.toFixed(1));
      $('gvValAudOffset').textContent = selAudio.offset.toFixed(2) + 's';
      $('gvInAudIn').max = String(selAudio.sourceDur.toFixed(2));
      $('gvInAudOut').max = String(selAudio.sourceDur.toFixed(2));
      $('gvInAudIn').value = String(selAudio.trimIn.toFixed(2));
      $('gvInAudOut').value = String(selAudio.trimOut.toFixed(2));
      $('gvValAudIn').textContent = selAudio.trimIn.toFixed(2) + 's';
      $('gvValAudOut').textContent = selAudio.trimOut.toFixed(2) + 's';
      var aVol = Math.round(selAudio.volume * 100);
      $('gvInAudVol').value = String(aVol);
      $('gvValAudVol').textContent = aVol + '%';
      $('gvMuteAudioBtn').innerHTML = selAudio.muted ? ICO.mute : ICO.vol;
      $('gvInAudFi').value = String(selAudio.fadeIn);
      $('gvValAudFi').textContent = selAudio.fadeIn.toFixed(1) + 's';
      $('gvInAudFo').value = String(selAudio.fadeOut);
      $('gvValAudFo').textContent = selAudio.fadeOut.toFixed(1) + 's';
    }

    // Text tab list & editor
    $('gvTextCount').textContent = String(state.texts.length);
    var tListHtml = '';
    if (!state.texts.length) {
      tListHtml = '<div style="font-size:11px;color:#94a3b8">Титров пока нет. Нажмите кнопку выше или выберите пресет слева.</div>';
    } else {
      for (var ti = 0; ti < state.texts.length; ti++) {
        var tx = state.texts[ti];
        var active = selText && selText.id === tx.id;
        tListHtml += '<button type="button" class="gv-text-item-btn' + (active ? ' is-active' : '') + '" data-sel-text="' + esc(tx.id) + '">' +
          '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(tx.text.replace(/\\n/g, ' ')) + '</span>' +
          '<span style="font-family:var(--mono,monospace);font-size:10px;color:#94a3b8;flex:0 0 auto">' + tx.start.toFixed(1) + '–' + tx.end.toFixed(1) + 's</span>' +
        '</button>';
      }
    }
    $('gvTextList').innerHTML = tListHtml;

    var textEd = $('gvTextEditor');
    textEd.style.display = selText ? 'flex' : 'none';
    if (selText) {
      if (document.activeElement !== $('gvTxtContent')) {
        $('gvTxtContent').value = selText.text;
      }
      $('gvTxtStart').value = String(selText.start.toFixed(2));
      $('gvTxtEnd').value = String(selText.end.toFixed(2));
      $('gvTxtSize').value = String(selText.size);
      $('gvValTxtSize').textContent = selText.size + 'px';
      $('gvTxtColor').value = selText.color;
      $('gvTxtBgColor').value = selText.bgColor;
      var posBtns = $('gvTxtPosPills').querySelectorAll('[data-pos]');
      for (var pi = 0; pi < posBtns.length; pi++) {
        posBtns[pi].classList.toggle('is-active', posBtns[pi].getAttribute('data-pos') === selText.pos);
      }
      var stBtns = $('gvTxtStylePills').querySelectorAll('[data-tstyle]');
      for (var sti = 0; sti < stBtns.length; sti++) {
        stBtns[sti].classList.toggle('is-active', stBtns[sti].getAttribute('data-tstyle') === selText.style);
      }
    }

    renderLutGrid();
  }

  /* ── Export Helpers: Codec Selection & Discord <9.5 MB Math ── */
  function pickBestRecorderMime() {
    if (typeof MediaRecorder === 'undefined') return { mime: '', ext: 'webm', label: 'N/A' };
    var candidates = [
      { mime: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4', label: 'MP4 (H.264)' },
      { mime: 'video/mp4;codecs=avc1,mp4a', ext: 'mp4', label: 'MP4 (H.264)' },
      { mime: 'video/mp4', ext: 'mp4', label: 'MP4' },
      { mime: 'video/webm;codecs=vp9,opus', ext: 'webm', label: 'WebM (VP9)' },
      { mime: 'video/webm;codecs=vp8,opus', ext: 'webm', label: 'WebM (VP8)' },
      { mime: 'video/webm', ext: 'webm', label: 'WebM' }
    ];
    for (var i = 0; i < candidates.length; i++) {
      try {
        if (MediaRecorder.isTypeSupported(candidates[i].mime)) return candidates[i];
      } catch (_e) {}
    }
    return { mime: '', ext: 'webm', label: 'WebM' };
  }

  function computeDiscordProfile() {
    var dur = Math.max(1, totalDuration);
    var targetMB = 9.0; // safe margin under 9.5 MB / 10 MB Discord limit
    var audioKbps = dur > 180 ? 64 : 96;
    var totalKbps = Math.floor((targetMB * 8 * 1024) / dur);
    var videoKbps = clamp(totalKbps - audioKbps, 220, 7500);
    var res = videoKbps >= 900 ? 720 : 480;
    var fps = 30;
    var estBytes = ((videoKbps + audioKbps) * 1000 / 8) * dur;
    return {
      dur: totalDuration,
      videoKbps: videoKbps,
      audioKbps: audioKbps,
      res: res,
      fps: fps,
      estMB: estBytes / (1024 * 1024)
    };
  }

  function updateDiscordCalculator() {
    var p = computeDiscordProfile();
    $('gvDiscDur').textContent = p.dur.toFixed(1) + 'с';
    $('gvDiscKbps').textContent = p.dur > 0 ? (p.videoKbps + ' kbps') : '— kbps';
    $('gvDiscRes').textContent = p.res + 'p • ' + p.fps + 'fps';
    $('gvDiscSize').textContent = p.dur > 0 ? ('~' + Math.min(9.4, p.estMB).toFixed(1) + ' МБ') : '~0.0 МБ';
  }

  function showExportProgress(title, detail, pct, startMs) {
    exportOverlay.classList.add('is-active');
    $('gvExpTitle').textContent = title;
    $('gvExpDetail').textContent = detail;
    var p = clamp(Math.round(pct), 0, 100);
    $('gvExpPct').textContent = p + '%';
    $('gvExpFill').style.width = p + '%';
    var elapsedSec = Math.floor((Date.now() - startMs) / 1000);
    $('gvExpElapsed').textContent = fmtShort(elapsedSec);
  }

  function hideExportProgress() {
    exportOverlay.classList.remove('is-active');
  }

  function recordLastExport(blob, filename) {
    if (!blob) return;
    lastExport = { blob: blob, filename: filename, size: blob.size };
    var card = $('gvLastExportCard');
    var nameEl = $('gvLastExportName');
    var sizeEl = $('gvLastExportSize');
    var trBtn = $('gvTransportDropBtn');
    if (nameEl) nameEl.textContent = filename;
    if (sizeEl) sizeEl.textContent = fmtBytes(blob.size);
    if (card) card.classList.add('is-visible');
    if (trBtn) trBtn.classList.remove('gv-btn-hidden');
  }

  function sendLastExportToDrop(btnEl) {
    if (!lastExport || !lastExport.blob) {
      toast('Сначала экспортируйте видео, GIF или аудио', 'info');
      return;
    }
    if (!window.STUDIO_HANDOFF || typeof window.STUDIO_HANDOFF.save !== 'function') {
      toast('Модуль STUDIO_HANDOFF недоступен — передайте скачанный файл вручную', 'error');
      return;
    }
    var prevHtml = btnEl ? btnEl.innerHTML : '';
    if (btnEl) {
      btnEl.disabled = true;
      btnEl.innerHTML = ICO.clock + '<span>Передача...</span>';
    }
    var meta = {
      name: lastExport.filename,
      mimeType: lastExport.blob.type || 'video/webm',
      size: lastExport.blob.size,
      source: 'studio-video'
    };
    Promise.resolve(window.STUDIO_HANDOFF.save('drop', lastExport.blob, meta))
      .then(function () {
        window.location.href = '/studio/drop?handoff=1';
      })
      .catch(function (err) {
        if (btnEl) {
          btnEl.disabled = false;
          btnEl.innerHTML = prevHtml;
        }
        toast('Не удалось передать в P2P Drop: ' + (err && err.message ? err.message : 'ошибка хранилища'), 'error');
      });
  }

  /* ── 1 & 2. Real-Time Compositing Video Export (Normal & Discord <9.5 MB) ── */
  function runVideoExport(discordMode) {
    if (isExporting) return;
    if (totalDuration <= 0.05) {
      toast('Таймлайн пуст — добавьте хотя бы один клип', 'error');
      return;
    }
    if (typeof MediaRecorder === 'undefined') {
      toast('Ваш браузер не поддерживает MediaRecorder', 'error');
      return;
    }
    pausePlayback();

    var ac = ensureAudioCtx();
    var codec = pickBestRecorderMime();
    var disc = computeDiscordProfile();
    var res = discordMode ? disc.res : state.exportRes;
    var fps = discordMode ? disc.fps : state.exportFps;
    var dims = getOutputDimensions(res, state.aspect);
    var videoBps = discordMode
      ? disc.videoKbps * 1000
      : (res >= 1080 ? 8000000 : (res >= 720 ? 4500000 : 2200000));
    var audioBps = discordMode ? disc.audioKbps * 1000 : 128000;

    var expCanvas = document.createElement('canvas');
    expCanvas.width = dims.w;
    expCanvas.height = dims.h;
    var expCtx = expCanvas.getContext('2d', { alpha: false });

    isExporting = true;
    exportAbort = false;
    hudStatusEl.textContent = discordMode ? 'ЭКСПОРТ DISCORD' : 'ЭКСПОРТ ВИДЕО';
    var startWall = Date.now();
    var titleText = discordMode
      ? ('Экспорт для Discord (' + dims.w + '×' + dims.h + ', ' + disc.videoKbps + ' kbps)')
      : ('Экспорт видео (' + dims.w + '×' + dims.h + ', ' + fps + ' FPS)');
    showExportProgress(titleText, 'Подготовка дорожек...', 0, startWall);

    // Pre-seek first clip cleanly before starting capture
    var firstHit = getClipAtTime(0);
    var preSeek = Promise.resolve();
    if (firstHit) {
      var firstRec = getClipPlayer(firstHit.clip);
      if (firstRec) {
        attachClipAudio(firstRec);
        preSeek = seekVideoAsync(firstRec.video, firstHit.clip.trimIn, 600);
      }
    }

    preSeek.then(function () {
      if (exportAbort) {
        isExporting = false;
        hideExportProgress();
        hudStatusEl.textContent = 'ГОТОВ';
        return;
      }

      var videoStream = expCanvas.captureStream(fps);
      var tracks = videoStream.getVideoTracks().slice();

      if (ac && masterGain) {
        exportAudioDest = ac.createMediaStreamDestination();
        masterGain.connect(exportAudioDest);
        var aTracks = exportAudioDest.stream.getAudioTracks();
        for (var ai = 0; ai < aTracks.length; ai++) tracks.push(aTracks[ai]);
      }

      var combined = new MediaStream(tracks);
      var recOpts = { videoBitsPerSecond: videoBps, audioBitsPerSecond: audioBps };
      if (codec.mime) recOpts.mimeType = codec.mime;

      var recorder;
      try {
        recorder = new MediaRecorder(combined, recOpts);
      } catch (_err) {
        recorder = new MediaRecorder(combined);
      }

      var chunks = [];
      recorder.ondataavailable = function (ev) {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      recorder.onstop = function () {
        stopScheduledA1();
        pauseAllClipVideos(null);
        if (exportAudioDest && masterGain) {
          try { masterGain.disconnect(exportAudioDest); } catch (_e) {}
          exportAudioDest = null;
        }
        isExporting = false;
        hideExportProgress();
        hudStatusEl.textContent = 'ГОТОВ';

        if (exportAbort) {
          toast('Экспорт отменён', 'info');
          seekTo(playhead);
          return;
        }

        var blob = new Blob(chunks, { type: codec.mime || 'video/webm' });
        var fname = (discordMode ? 'gigastudio-discord-' : 'gigastudio-video-') +
          dims.w + 'x' + dims.h + '.' + codec.ext;
        recordLastExport(blob, fname);
        downloadBlob(blob, fname);
        if (discordMode) {
          var mb = (blob.size / (1024 * 1024)).toFixed(2);
          toast('Готово для Discord: ' + mb + ' МБ (' + fname + ')', blob.size < 10 * 1024 * 1024 ? 'success' : 'info');
        } else {
          toast('Видео экспортировано: ' + fmtBytes(blob.size) + ' — доступно «В P2P Drop»', 'success');
        }
        seekTo(0);
      };

      playhead = 0;
      renderCompositeFrame(expCtx, dims.w, dims.h, 0);
      recorder.start(250);
      startScheduledA1(0);
      var expStartPerf = performance.now();

      function stepExport(now) {
        if (!isExporting || exportAbort) {
          if (recorder.state !== 'inactive') recorder.stop();
          return;
        }
        var t = (now - expStartPerf) / 1000;
        if (t >= totalDuration) {
          renderCompositeFrame(expCtx, dims.w, dims.h, totalDuration);
          renderFrame(totalDuration);
          showExportProgress(titleText, 'Финализация контейнера ' + codec.label + '...', 100, startWall);
          setTimeout(function () {
            if (recorder.state !== 'inactive') recorder.stop();
          }, 120);
          return;
        }
        playhead = t;
        syncActiveClipForPlay(t);
        renderCompositeFrame(expCtx, dims.w, dims.h, t);
        renderFrame(t);
        var pct = (t / totalDuration) * 100;
        showExportProgress(
          titleText,
          'Рендер ' + fmtTimecode(t) + ' / ' + fmtTimecode(totalDuration) + ' • ' + codec.label,
          pct,
          startWall
        );
        requestAnimationFrame(stepExport);
      }

      requestAnimationFrame(stepExport);
    });
  }

  /* ── 3. Pure-JS Animated GIF89a Encoder (6x7x6 Palette + 4x4 Bayer + 12-bit LZW) ── */
  var BAYER4 = [
    -7,  1, -5,  3,
     5, -3,  7, -1,
    -4,  4, -6,  2,
     8,  0,  6, -2
  ];

  function buildGifPalette676() {
    var pal = new Uint8Array(256 * 3);
    var idx = 0;
    for (var r = 0; r < 6; r++) {
      for (var g = 0; g < 7; g++) {
        for (var b = 0; b < 6; b++) {
          pal[idx++] = Math.round(r * 255 / 5);
          pal[idx++] = Math.round(g * 255 / 6);
          pal[idx++] = Math.round(b * 255 / 5);
        }
      }
    }
    var grays = [42, 102, 162, 222];
    for (var gi = 0; gi < 4; gi++) {
      pal[idx++] = grays[gi];
      pal[idx++] = grays[gi];
      pal[idx++] = grays[gi];
    }
    return pal;
  }

  function quantizeRgbaTo676(rgba, w, h) {
    var out = new Uint8Array(w * h);
    var p = 0;
    for (var y = 0; y < h; y++) {
      var by = (y & 3) << 2;
      for (var x = 0; x < w; x++) {
        var d = BAYER4[by | (x & 3)] * 2.2;
        var o = p << 2;
        var r = clamp(rgba[o] + d, 0, 255);
        var g = clamp(rgba[o + 1] + d, 0, 255);
        var b = clamp(rgba[o + 2] + d, 0, 255);
        var ri = Math.round(r * 5 / 255);
        var gi = Math.round(g * 6 / 255);
        var bi = Math.round(b * 5 / 255);
        out[p++] = ri * 42 + gi * 6 + bi;
      }
    }
    return out;
  }

  function encodeGifLzw(indices) {
    var clearCode = 256;
    var eoiCode = 257;
    var nextCode = 258;
    var codeSize = 9;

    var HASH_SIZE = 8192;
    var hashKeys = new Int32Array(HASH_SIZE);
    var hashVals = new Int32Array(HASH_SIZE);
    hashKeys.fill(-1);

    var chunks = [];
    var sub = new Uint8Array(256);
    var subLen = 0;
    var bitBuf = 0;
    var bitCnt = 0;

    function pushByte(byteVal) {
      sub[subLen++] = byteVal;
      if (subLen === 255) {
        var block = new Uint8Array(256);
        block[0] = 255;
        block.set(sub.subarray(0, 255), 1);
        chunks.push(block);
        subLen = 0;
      }
    }

    function emitCode(code) {
      bitBuf |= (code << bitCnt);
      bitCnt += codeSize;
      while (bitCnt >= 8) {
        pushByte(bitBuf & 0xff);
        bitBuf >>= 8;
        bitCnt -= 8;
      }
    }

    emitCode(clearCode);
    var prefix = indices[0];
    for (var i = 1; i < indices.length; i++) {
      var k = indices[i];
      var key = (prefix << 8) | k;
      var slot = ((key * 2654435761) >>> 19) & (HASH_SIZE - 1);
      var found = -1;
      while (hashKeys[slot] !== -1) {
        if (hashKeys[slot] === key) {
          found = hashVals[slot];
          break;
        }
        slot = (slot + 1) & (HASH_SIZE - 1);
      }
      if (found !== -1) {
        prefix = found;
      } else {
        emitCode(prefix);
        if (nextCode < 4096) {
          hashKeys[slot] = key;
          hashVals[slot] = nextCode;
          nextCode += 1;
          if (nextCode > (1 << codeSize) && codeSize < 12) {
            codeSize += 1;
          }
        } else {
          emitCode(clearCode);
          hashKeys.fill(-1);
          nextCode = 258;
          codeSize = 9;
        }
        prefix = k;
      }
    }
    emitCode(prefix);
    emitCode(eoiCode);
    if (bitCnt > 0) pushByte(bitBuf & 0xff);
    if (subLen > 0) {
      var last = new Uint8Array(subLen + 1);
      last[0] = subLen;
      last.set(sub.subarray(0, subLen), 1);
      chunks.push(last);
    }
    chunks.push(new Uint8Array([0])); // block terminator

    var totalLen = 1; // minCodeSize byte
    for (var ci = 0; ci < chunks.length; ci++) totalLen += chunks[ci].length;
    var out = new Uint8Array(totalLen);
    out[0] = 8;
    var pos = 1;
    for (var cj = 0; cj < chunks.length; cj++) {
      out.set(chunks[cj], pos);
      pos += chunks[cj].length;
    }
    return out;
  }

  function runGifExport() {
    if (isExporting) return;
    if (totalDuration <= 0.05) {
      toast('Таймлайн пуст — нечего кодировать в GIF', 'error');
      return;
    }
    pausePlayback();
    isExporting = true;
    exportAbort = false;
    hudStatusEl.textContent = 'ЭКСПОРТ GIF';
    var startWall = Date.now();

    var gifFps = 10;
    var delayCs = Math.round(100 / gifFps); // 10 = 100ms
    var maxDur = 10;
    var startT = totalDuration > maxDur ? Math.min(playhead, Math.max(0, totalDuration - 1)) : 0;
    var spanDur = Math.min(maxDur, Math.max(0.2, totalDuration - startT));
    var totalFrames = Math.max(2, Math.floor(spanDur * gifFps));

    var baseDims = getOutputDimensions(480, state.aspect);
    var scale = Math.min(1, 460 / Math.max(baseDims.w, baseDims.h));
    var gifW = Math.max(64, Math.round(baseDims.w * scale) & ~1);
    var gifH = Math.max(64, Math.round(baseDims.h * scale) & ~1);

    var gCanvas = document.createElement('canvas');
    gCanvas.width = gifW;
    gCanvas.height = gifH;
    var gCtx = gCanvas.getContext('2d', { willReadFrequently: true });

    var parts = [];
    // Header + Logical Screen Descriptor
    parts.push(new Uint8Array([
      0x47, 0x49, 0x46, 0x38, 0x39, 0x61,
      gifW & 0xff, (gifW >> 8) & 0xff,
      gifH & 0xff, (gifH >> 8) & 0xff,
      0xf7, 0x00, 0x00
    ]));
    parts.push(buildGifPalette676());
    // Netscape 2.0 Loop Extension
    parts.push(new Uint8Array([
      0x21, 0xff, 0x0b,
      0x4e, 0x45, 0x54, 0x53, 0x43, 0x41, 0x50, 0x45, 0x32, 0x2e, 0x30,
      0x03, 0x01, 0x00, 0x00, 0x00
    ]));

    var frameIndex = 0;
    var titleText = 'Кодирование GIF (' + gifW + '×' + gifH + ', ' + totalFrames + ' кадров)';
    showExportProgress(titleText, 'Захват и квантование кадров...', 0, startWall);

    function nextGifFrame() {
      if (exportAbort) {
        isExporting = false;
        hideExportProgress();
        hudStatusEl.textContent = 'ГОТОВ';
        toast('Экспорт GIF отменён', 'info');
        return;
      }
      if (frameIndex >= totalFrames) {
        parts.push(new Uint8Array([0x3b])); // GIF trailer
        var blob = new Blob(parts, { type: 'image/gif' });
        isExporting = false;
        hideExportProgress();
        hudStatusEl.textContent = 'ГОТОВ';
        var fname = 'gigastudio-' + gifW + 'x' + gifH + '.gif';
        recordLastExport(blob, fname);
        downloadBlob(blob, fname);
        toast('GIF готов: ' + fmtBytes(blob.size), 'success');
        seekTo(playhead);
        return;
      }

      var t = startT + (frameIndex / gifFps);
      var hit = getClipAtTime(t);
      var waitSeek = Promise.resolve();
      if (hit) {
        var rec = getClipPlayer(hit.clip);
        if (rec && rec.video) {
          var srcT = hit.clip.trimIn + (t - hit.clip.tlStart) * hit.clip.speed;
          waitSeek = seekVideoAsync(rec.video, srcT, 400);
        }
      }

      waitSeek.then(function () {
        if (exportAbort) { nextGifFrame(); return; }
        renderCompositeFrame(gCtx, gifW, gifH, t);
        var img = gCtx.getImageData(0, 0, gifW, gifH);
        var idxPixels = quantizeRgbaTo676(img.data, gifW, gifH);
        var lzwData = encodeGifLzw(idxPixels);

        // GCE + Image Descriptor + LZW
        parts.push(new Uint8Array([
          0x21, 0xf9, 0x04, 0x04, delayCs & 0xff, (delayCs >> 8) & 0xff, 0x00, 0x00,
          0x2c, 0x00, 0x00, 0x00, 0x00,
          gifW & 0xff, (gifW >> 8) & 0xff,
          gifH & 0xff, (gifH >> 8) & 0xff,
          0x00
        ]));
        parts.push(lzwData);

        frameIndex += 1;
        var pct = (frameIndex / totalFrames) * 100;
        showExportProgress(titleText, 'Кадр ' + frameIndex + ' / ' + totalFrames, pct, startWall);
        setTimeout(nextGifFrame, 0);
      });
    }

    nextGifFrame();
  }

  /* ── 4A. Snapshot PNG Export ── */
  function runPngSnapshot() {
    if (totalDuration <= 0.01 && !state.texts.length) {
      toast('Нет активного кадра для сохранения', 'info');
      return;
    }
    var dims = getOutputDimensions(state.exportRes, state.aspect);
    var pCanvas = document.createElement('canvas');
    pCanvas.width = dims.w;
    pCanvas.height = dims.h;
    var pCtx = pCanvas.getContext('2d', { alpha: false });
    renderCompositeFrame(pCtx, dims.w, dims.h, playhead);
    pCanvas.toBlob(function (blob) {
      if (!blob) {
        toast('Не удалось сохранить кадр PNG', 'error');
        return;
      }
      var fname = 'gigastudio-frame-' + fmtShort(playhead).replace(':', '-') + '.png';
      recordLastExport(blob, fname);
      downloadBlob(blob, fname);
      toast('Кадр сохранён: ' + dims.w + '×' + dims.h + ' (' + fmtBytes(blob.size) + ')', 'success');
    }, 'image/png');
  }

  /* ── 4B. Offline Audio Mixdown -> 16-bit PCM Stereo WAV ── */
  function encodeWav16Stereo(audioBuffer) {
    var numCh = Math.min(2, audioBuffer.numberOfChannels);
    var sr = audioBuffer.sampleRate;
    var len = audioBuffer.length;
    var dataBytes = len * 2 * 2; // always stereo 16-bit
    var buf = new ArrayBuffer(44 + dataBytes);
    var view = new DataView(buf);

    function writeStr(off, s) {
      for (var i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
    }
    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + dataBytes, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, 2, true); // Stereo
    view.setUint32(24, sr, true);
    view.setUint32(28, sr * 4, true);
    view.setUint16(32, 4, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, dataBytes, true);

    var chL = audioBuffer.getChannelData(0);
    var chR = numCh > 1 ? audioBuffer.getChannelData(1) : chL;
    var off = 44;
    for (var i = 0; i < len; i++) {
      var l = clamp(chL[i], -1, 1);
      var r = clamp(chR[i], -1, 1);
      view.setInt16(off, l < 0 ? l * 0x8000 : l * 0x7fff, true);
      view.setInt16(off + 2, r < 0 ? r * 0x8000 : r * 0x7fff, true);
      off += 4;
    }
    return new Blob([buf], { type: 'audio/wav' });
  }

  function runWavExport() {
    if (isExporting) return;
    if (totalDuration <= 0.05) {
      toast('Таймлайн пуст — нет звука для выгрузки', 'error');
      return;
    }
    var OfflineAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OfflineAC) {
      toast('Браузер не поддерживает OfflineAudioContext', 'error');
      return;
    }
    pausePlayback();
    isExporting = true;
    exportAbort = false;
    var startWall = Date.now();
    showExportProgress('Выгрузка аудио (WAV 16-bit)', 'Декодирование аудиодорожек...', 25, startWall);

    // Ensure all referenced media assets have decoded AudioBuffers
    var decodeJobs = [];
    for (var i = 0; i < state.clips.length; i++) {
      var m = mediaById[state.clips[i].mediaId];
      if (m && !m.audioBuffer) decodeJobs.push(decodeAssetAudio(m));
    }
    for (var j = 0; j < state.audios.length; j++) {
      var am = mediaById[state.audios[j].mediaId];
      if (am && !am.audioBuffer) decodeJobs.push(decodeAssetAudio(am));
    }

    Promise.all(decodeJobs).then(function () {
      if (exportAbort) {
        isExporting = false;
        hideExportProgress();
        return;
      }
      showExportProgress('Выгрузка аудио (WAV 16-bit)', 'Сведение V1 + A1 в OfflineAudioContext...', 65, startWall);
      var sr = 44100;
      var totalSamples = Math.max(1, Math.ceil(totalDuration * sr));
      var offCtx = new OfflineAC(2, totalSamples, sr);
      var scheduledCount = 0;

      // Schedule V1 clip audio (duration is in context/output time: c.tlDur!)
      for (var ci = 0; ci < state.clips.length; ci++) {
        var c = state.clips[ci];
        if (c.muted || c.volume <= 0) continue;
        var asset = mediaById[c.mediaId];
        if (!asset || !asset.audioBuffer) continue;
        var src = offCtx.createBufferSource();
        src.buffer = asset.audioBuffer;
        src.playbackRate.value = c.speed;
        var g = offCtx.createGain();
        g.gain.value = clamp(c.volume, 0, 2);
        src.connect(g);
        g.connect(offCtx.destination);
        src.start(c.tlStart, c.trimIn, Math.max(0.02, c.tlDur));
        scheduledCount += 1;
      }

      // Schedule A1 music / voiceover tracks
      for (var ai = 0; ai < state.audios.length; ai++) {
        var a = state.audios[ai];
        if (a.muted || a.volume <= 0) continue;
        var aAsset = mediaById[a.mediaId];
        if (!aAsset || !aAsset.audioBuffer) continue;
        var aSrc = offCtx.createBufferSource();
        aSrc.buffer = aAsset.audioBuffer;
        var aGain = offCtx.createGain();
        var aDur = Math.max(0.05, a.trimOut - a.trimIn);
        var vol = clamp(a.volume, 0, 2);
        var t0 = a.offset;
        var t1 = t0 + aDur;
        aGain.gain.setValueAtTime(vol, t0);
        if (a.fadeIn > 0) {
          aGain.gain.setValueAtTime(0.0001, t0);
          aGain.gain.linearRampToValueAtTime(vol, t0 + Math.min(aDur * 0.5, a.fadeIn));
        }
        if (a.fadeOut > 0) {
          var fo = Math.min(aDur * 0.5, a.fadeOut);
          aGain.gain.setValueAtTime(vol, Math.max(t0, t1 - fo));
          aGain.gain.linearRampToValueAtTime(0.0001, t1);
        }
        aSrc.connect(aGain);
        aGain.connect(offCtx.destination);
        aSrc.start(t0, a.trimIn, aDur);
        scheduledCount += 1;
      }

      if (scheduledCount === 0) {
        isExporting = false;
        hideExportProgress();
        toast('На дорожках нет активного звука (проверьте Mute)', 'info');
        return;
      }

      offCtx.startRendering().then(function (rendered) {
        var wavBlob = encodeWav16Stereo(rendered);
        isExporting = false;
        hideExportProgress();
        recordLastExport(wavBlob, 'gigastudio-audio.wav');
        downloadBlob(wavBlob, 'gigastudio-audio.wav');
        toast('Звук выгружен в WAV: ' + fmtBytes(wavBlob.size), 'success');
      }).catch(function () {
        isExporting = false;
        hideExportProgress();
        toast('Ошибка микширования WAV', 'error');
      });
    });
  }

  /* ── Instant 1-Click 6-Second Animated WebM Demo Clip Synthesizer ── */
  function generateDemoClip() {
    if (isGeneratingDemo || isExporting) return;
    if (typeof MediaRecorder === 'undefined') {
      toast('Браузер не поддерживает синтез WebM MediaRecorder', 'error');
      return;
    }
    isGeneratingDemo = true;
    var startWall = Date.now();
    var demoDur = 6.0;
    var w = 1280;
    var h = 720;
    var dCanvas = document.createElement('canvas');
    dCanvas.width = w;
    dCanvas.height = h;
    var dCtx = dCanvas.getContext('2d', { alpha: false });

    showExportProgress('Синтез тестового клипа (6 сек)', 'Генерация HD-анимации и синт-бита...', 0, startWall);

    var ac = ensureAudioCtx();
    var streamTracks = dCanvas.captureStream(30).getVideoTracks().slice();
    var demoDest = null;
    var oscNodes = [];

    if (ac) {
      demoDest = ac.createMediaStreamDestination();
      var notes = [220, 261.63, 329.63, 392, 329.63, 293.66, 392, 440, 523.25, 440, 392, 329.63];
      var tBase = ac.currentTime + 0.05;
      for (var ni = 0; ni < notes.length; ni++) {
        var osc = ac.createOscillator();
        var gain = ac.createGain();
        osc.type = ni % 2 === 0 ? 'triangle' : 'sawtooth';
        osc.frequency.value = notes[ni];
        var nt = tBase + ni * 0.5;
        gain.gain.setValueAtTime(0.001, nt);
        gain.gain.linearRampToValueAtTime(0.14, nt + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, nt + 0.46);
        osc.connect(gain);
        gain.connect(demoDest);
        osc.start(nt);
        osc.stop(nt + 0.48);
        oscNodes.push(osc);
      }
      var at = demoDest.stream.getAudioTracks();
      for (var ai = 0; ai < at.length; ai++) streamTracks.push(at[ai]);
    }

    var codec = pickBestRecorderMime();
    var recOpts = { videoBitsPerSecond: 3800000 };
    if (codec.mime) recOpts.mimeType = codec.mime;
    var rec;
    try { rec = new MediaRecorder(new MediaStream(streamTracks), recOpts); }
    catch (_e) { rec = new MediaRecorder(new MediaStream(streamTracks)); }

    var chunks = [];
    rec.ondataavailable = function (e) { if (e.data && e.data.size > 0) chunks.push(e.data); };

    rec.onstop = function () {
      for (var oi = 0; oi < oscNodes.length; oi++) {
        try { oscNodes[oi].stop(); } catch (_e2) {}
      }
      isGeneratingDemo = false;
      hideExportProgress();
      if (exportAbort) {
        exportAbort = false;
        toast('Генерация демо отменена', 'info');
        return;
      }
      var blob = new Blob(chunks, { type: codec.mime || 'video/webm' });
      var file = new File([blob], 'GigaStudio_Demo_6s.' + codec.ext, { type: blob.type });
      probeVideoAsset(file, demoDur).then(function (asset) {
        mediaBin.push(asset);
        mediaById[asset.id] = asset;
        renderMediaBin();
        addClipToTimeline(asset.id);
        if (!state.texts.length) {
          state.texts.push({
            id: uid('t'),
            text: 'GIGASTUDIO PRO',
            start: 0.4,
            end: 2.6,
            pos: 'bottom',
            size: 52,
            color: '#0b0e14',
            bgColor: '#facc15',
            style: 'tiktok'
          });
          state.texts.push({
            id: uid('t'),
            text: 'НАЖМИ S ДЛЯ РАЗРЕЗА',
            start: 3.1,
            end: 5.5,
            pos: 'top',
            size: 46,
            color: '#e0faff',
            bgColor: '#00e5ff',
            style: 'neon'
          });
          recalcLayout();
          renderTimeline();
          renderInspector();
          seekTo(0.6);
        }
        toast('Тестовый 6с HD-клип готов! Пробуйте LUT, нарезку (S) и экспорт.', 'success');
      }).catch(function () {
        toast('Не удалось загрузить синтезированный клип', 'error');
      });
    };

    exportAbort = false;
    rec.start(200);
    var t0 = performance.now();

    function drawDemo(now) {
      if (exportAbort) {
        if (rec.state !== 'inactive') rec.stop();
        return;
      }
      var t = (now - t0) / 1000;
      if (t >= demoDur) {
        if (rec.state !== 'inactive') rec.stop();
        return;
      }
      var scene = t < 2 ? 0 : (t < 4 ? 1 : 2);
      var palettes = [
        ['#090d1f', '#1e1b4b', '#38bdf8', '#f43f5e', 'SCENE 01 // NEON DRIVE'],
        ['#180912', '#4c0519', '#fb923c', '#facc15', 'SCENE 02 // SOLAR FLARE'],
        ['#041a18', '#064e3b', '#34d399', '#a855f7', 'SCENE 03 // HYPER CUT']
      ];
      var pal = palettes[scene];
      var bg = dCtx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, pal[0]);
      bg.addColorStop(1, pal[1]);
      dCtx.fillStyle = bg;
      dCtx.fillRect(0, 0, w, h);

      // Perspective synth grid
      dCtx.strokeStyle = 'rgba(255,255,255,0.12)';
      dCtx.lineWidth = 2;
      var horizon = h * 0.56;
      for (var gx = -6; gx <= 6; gx++) {
        dCtx.beginPath();
        dCtx.moveTo(w / 2 + gx * 65, horizon);
        dCtx.lineTo(w / 2 + gx * 260, h);
        dCtx.stroke();
      }
      for (var gy = 0; gy < 9; gy++) {
        var prog = ((gy / 9) + (t * 0.45)) % 1;
        var yPos = horizon + Math.pow(prog, 1.8) * (h - horizon);
        dCtx.beginPath();
        dCtx.moveTo(0, yPos);
        dCtx.lineTo(w, yPos);
        dCtx.stroke();
      }

      // Glowing central sun/orb
      var pulse = 1 + Math.sin(t * Math.PI * 4) * 0.08;
      var orbX = w / 2 + Math.sin(t * 1.4) * 140;
      var orbY = h * 0.38 + Math.cos(t * 2.1) * 28;
      var orbG = dCtx.createRadialGradient(orbX, orbY, 12, orbX, orbY, 150 * pulse);
      orbG.addColorStop(0, '#ffffff');
      orbG.addColorStop(0.32, pal[2]);
      orbG.addColorStop(0.7, pal[3]);
      orbG.addColorStop(1, 'rgba(0,0,0,0)');
      dCtx.fillStyle = orbG;
      dCtx.beginPath();
      dCtx.arc(orbX, orbY, 150 * pulse, 0, Math.PI * 2);
      dCtx.fill();

      // Orbiting geometric shapes
      for (var k = 0; k < 12; k++) {
        var ang = t * 1.6 + k * (Math.PI * 2 / 12);
        var rx = w / 2 + Math.cos(ang) * (240 + (k % 3) * 85);
        var ry = h * 0.44 + Math.sin(ang * 1.3) * 130;
        dCtx.fillStyle = k % 2 === 0 ? pal[2] : pal[3];
        dCtx.globalAlpha = 0.78;
        dCtx.fillRect(rx - 10, ry - 10, 20, 20);
      }
      dCtx.globalAlpha = 1;

      // Scene HUD label & crisp live timecode burn-in
      dCtx.fillStyle = 'rgba(7, 10, 18, 0.72)';
      drawRoundedRect(dCtx, 42, 36, 440, 56, 12);
      dCtx.fill();
      dCtx.font = '800 22px system-ui, sans-serif';
      dCtx.fillStyle = '#ffffff';
      dCtx.fillText(pal[4], 64, 72);

      dCtx.fillStyle = 'rgba(7, 10, 18, 0.72)';
      drawRoundedRect(dCtx, w - 250, 36, 208, 56, 12);
      dCtx.fill();
      dCtx.font = '700 26px monospace';
      dCtx.fillStyle = pal[2];
      dCtx.fillText(fmtTimecode(t), w - 224, 73);

      showExportProgress('Синтез тестового клипа (6 сек)', 'Запись кадра ' + fmtTimecode(t) + ' / 00:06.00', (t / demoDur) * 100, startWall);
      requestAnimationFrame(drawDemo);
    }

    requestAnimationFrame(drawDemo);
  }

  /* ── UI Tab Switching & Framing Sync ── */
  function switchLeftTab(tabName) {
    var btns = document.querySelectorAll('[data-left-tab]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle('is-active', btns[i].getAttribute('data-left-tab') === tabName);
    }
    $('gvLeftMedia').classList.toggle('is-active', tabName === 'media');
    $('gvLeftLuts').classList.toggle('is-active', tabName === 'luts');
    $('gvLeftPresets').classList.toggle('is-active', tabName === 'presets');
  }

  function switchRightTab(tabName) {
    var btns = document.querySelectorAll('[data-right-tab]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle('is-active', btns[i].getAttribute('data-right-tab') === tabName);
    }
    $('gvRightClip').classList.toggle('is-active', tabName === 'clip');
    $('gvRightText').classList.toggle('is-active', tabName === 'text');
    $('gvRightExport').classList.toggle('is-active', tabName === 'export');
  }

  function syncAspectAndFitUI() {
    var aBtns = $('gvAspectSeg').querySelectorAll('[data-aspect]');
    for (var i = 0; i < aBtns.length; i++) {
      aBtns[i].classList.toggle('is-active', aBtns[i].getAttribute('data-aspect') === state.aspect);
    }
    var fBtns = $('gvFitSeg').querySelectorAll('[data-fit]');
    for (var j = 0; j < fBtns.length; j++) {
      fBtns[j].classList.toggle('is-active', fBtns[j].getAttribute('data-fit') === state.fitMode);
    }
    updatePreviewCanvasSize();
  }

  /* ── Timeline Pointer Interactions (Scrubbing, Trimming, Dragging) ── */
  var dragOp = null;

  function clientXToTime(clientX) {
    var rect = tlWrap.getBoundingClientRect();
    var relX = clientX - rect.left - TL_PAD_L;
    return Math.max(0, relX / getPxPerSec());
  }

  function beginScrub(ev) {
    pausePlayback();
    dragOp = { mode: 'scrub' };
    seekTo(clientXToTime(ev.clientX));
  }

  rulerEl.addEventListener('pointerdown', function (ev) {
    ev.preventDefault();
    beginScrub(ev);
  });
  playheadCap.addEventListener('pointerdown', function (ev) {
    ev.preventDefault();
    ev.stopPropagation();
    beginScrub(ev);
  });

  tlWrap.addEventListener('pointerdown', function (ev) {
    var handle = ev.target.closest('[data-drag]');
    var clipEl = ev.target.closest('[data-clip-id]');

    if (handle) {
      ev.preventDefault();
      ev.stopPropagation();
      pausePlayback();
      var dragType = handle.getAttribute('data-drag');
      var itemId = handle.getAttribute('data-id');
      pushUndo();

      if (dragType === 'clip-l' || dragType === 'clip-r') {
        var clip = null;
        for (var ci = 0; ci < state.clips.length; ci++) {
          if (state.clips[ci].id === itemId) clip = state.clips[ci];
        }
        if (!clip) return;
        state.selected = { type: 'clip', id: clip.id };
        switchRightTab('clip');
        renderTimeline();
        renderInspector();
        dragOp = {
          mode: dragType,
          item: clip,
          startX: ev.clientX,
          origIn: clip.trimIn,
          origOut: clip.trimOut
        };
      } else if (dragType === 'text-move' || dragType === 'text-l' || dragType === 'text-r') {
        var tx = null;
        for (var ti = 0; ti < state.texts.length; ti++) {
          if (state.texts[ti].id === itemId) tx = state.texts[ti];
        }
        if (!tx) return;
        state.selected = { type: 'text', id: tx.id };
        switchRightTab('text');
        renderTimeline();
        renderInspector();
        dragOp = {
          mode: dragType,
          item: tx,
          startX: ev.clientX,
          origStart: tx.start,
          origEnd: tx.end
        };
      } else if (dragType === 'audio-move' || dragType === 'audio-l' || dragType === 'audio-r') {
        var au = null;
        for (var ai = 0; ai < state.audios.length; ai++) {
          if (state.audios[ai].id === itemId) au = state.audios[ai];
        }
        if (!au) return;
        state.selected = { type: 'audio', id: au.id };
        switchRightTab('clip');
        renderTimeline();
        renderInspector();
        dragOp = {
          mode: dragType,
          item: au,
          startX: ev.clientX,
          origOffset: au.offset,
          origIn: au.trimIn,
          origOut: au.trimOut
        };
      }
      return;
    }

    if (clipEl) {
      var cid = clipEl.getAttribute('data-clip-id');
      state.selected = { type: 'clip', id: cid };
      switchRightTab('clip');
      renderTimeline();
      renderInspector();
      var clickedTime = clientXToTime(ev.clientX);
      seekTo(clickedTime);
    }
  });

  window.addEventListener('pointermove', function (ev) {
    if (!dragOp) return;
    var pps = getPxPerSec();
    if (dragOp.mode === 'scrub') {
      seekTo(clamp(clientXToTime(ev.clientX), 0, Math.max(totalDuration, 0.1)));
      return;
    }
    var deltaSec = (ev.clientX - dragOp.startX) / pps;
    if (dragOp.mode === 'clip-l') {
      var c1 = dragOp.item;
      c1.trimIn = clamp(dragOp.origIn + deltaSec * c1.speed, 0, c1.trimOut - 0.1);
      recalcLayout();
      renderTimeline();
      renderInspector();
      seekTo(c1.tlStart);
    } else if (dragOp.mode === 'clip-r') {
      var c2 = dragOp.item;
      c2.trimOut = clamp(dragOp.origOut + deltaSec * c2.speed, c2.trimIn + 0.1, c2.sourceDur);
      recalcLayout();
      renderTimeline();
      renderInspector();
      seekTo(Math.max(c2.tlStart, c2.tlEnd - 0.02));
    } else if (dragOp.mode === 'text-move') {
      var tx1 = dragOp.item;
      var tDur = dragOp.origEnd - dragOp.origStart;
      var newStart = Math.max(0, dragOp.origStart + deltaSec);
      tx1.start = Number(newStart.toFixed(2));
      tx1.end = Number((newStart + tDur).toFixed(2));
      recalcLayout();
      renderTimeline();
      renderInspector();
      renderFrame(playhead);
    } else if (dragOp.mode === 'text-l') {
      var tx2 = dragOp.item;
      tx2.start = Number(clamp(dragOp.origStart + deltaSec, 0, tx2.end - 0.2).toFixed(2));
      recalcLayout();
      renderTimeline();
      renderInspector();
      renderFrame(playhead);
    } else if (dragOp.mode === 'text-r') {
      var tx3 = dragOp.item;
      tx3.end = Number(Math.max(tx3.start + 0.2, dragOp.origEnd + deltaSec).toFixed(2));
      recalcLayout();
      renderTimeline();
      renderInspector();
      renderFrame(playhead);
    } else if (dragOp.mode === 'audio-move') {
      var au1 = dragOp.item;
      au1.offset = Number(Math.max(0, dragOp.origOffset + deltaSec).toFixed(2));
      recalcLayout();
      renderTimeline();
      renderInspector();
    } else if (dragOp.mode === 'audio-l') {
      var au2 = dragOp.item;
      var shift = clamp(deltaSec, -dragOp.origIn, dragOp.origOut - dragOp.origIn - 0.2);
      if (dragOp.origOffset + shift < 0) shift = -dragOp.origOffset;
      au2.offset = Number((dragOp.origOffset + shift).toFixed(2));
      au2.trimIn = Number((dragOp.origIn + shift).toFixed(2));
      recalcLayout();
      renderTimeline();
      renderInspector();
    } else if (dragOp.mode === 'audio-r') {
      var au3 = dragOp.item;
      au3.trimOut = Number(clamp(dragOp.origOut + deltaSec, au3.trimIn + 0.2, au3.sourceDur).toFixed(2));
      recalcLayout();
      renderTimeline();
      renderInspector();
    }
  });

  window.addEventListener('pointerup', function () {
    dragOp = null;
  });

  /* ── Wire Up All Events ── */
  document.querySelectorAll('[data-left-tab]').forEach(function (btn) {
    btn.addEventListener('click', function () { switchLeftTab(btn.getAttribute('data-left-tab')); });
  });
  document.querySelectorAll('[data-right-tab]').forEach(function (btn) {
    btn.addEventListener('click', function () { switchRightTab(btn.getAttribute('data-right-tab')); });
  });

  // Upload & Dropzone
  $('gvAddVideoBtn').addEventListener('click', function () { videoInput.click(); });
  $('gvEmptyUploadBtn').addEventListener('click', function () { videoInput.click(); });
  $('gvTlQuickClip').addEventListener('click', function () { videoInput.click(); });
  $('gvAddAudioBtn').addEventListener('click', function () { audioInput.click(); });
  $('gvTlQuickAudio').addEventListener('click', function () { audioInput.click(); });
  $('gvTlQuickText').addEventListener('click', function () { addTextAtPlayhead(null); });
  $('gvDemoBtnLeft').addEventListener('click', generateDemoClip);
  $('gvEmptyDemoBtn').addEventListener('click', generateDemoClip);

  videoInput.addEventListener('change', function () {
    handleFiles(videoInput.files, 'video');
    videoInput.value = '';
  });
  audioInput.addEventListener('change', function () {
    handleFiles(audioInput.files, 'audio');
    audioInput.value = '';
  });

  dropzone.addEventListener('click', function () { videoInput.click(); });
  [dropzone, $('gvMonitorWrap')].forEach(function (zone) {
    zone.addEventListener('dragover', function (e) {
      e.preventDefault();
      dropzone.classList.add('is-over');
    });
    zone.addEventListener('dragleave', function () {
      dropzone.classList.remove('is-over');
    });
    zone.addEventListener('drop', function (e) {
      e.preventDefault();
      dropzone.classList.remove('is-over');
      if (e.dataTransfer && e.dataTransfer.files) handleFiles(e.dataTransfer.files, null);
    });
  });

  // Media Bin delegate
  mediaListEl.addEventListener('click', function (ev) {
    var addBtn = ev.target.closest('[data-add-tl]');
    if (addBtn) {
      var id = addBtn.getAttribute('data-add-tl');
      var m = mediaById[id];
      if (!m) return;
      if (m.kind === 'video') addClipToTimeline(id);
      else addAudioToTimeline(id);
      return;
    }
    var rmBtn = ev.target.closest('[data-rm-bin]');
    if (rmBtn) {
      var rid = rmBtn.getAttribute('data-rm-bin');
      var inUse = state.clips.some(function (c) { return c.mediaId === rid; }) ||
        state.audios.some(function (a) { return a.mediaId === rid; });
      if (inUse) {
        toast('Файл используется на таймлайне — сначала удалите его с дорожки', 'info');
        return;
      }
      var asset = mediaById[rid];
      if (asset && asset.url) URL.revokeObjectURL(asset.url);
      delete mediaById[rid];
      mediaBin = mediaBin.filter(function (x) { return x.id !== rid; });
      renderMediaBin();
    }
  });

  // LUT Grid delegate
  lutGridEl.addEventListener('click', function (ev) {
    var card = ev.target.closest('[data-lut-id]');
    if (!card) return;
    var lutId = card.getAttribute('data-lut-id');
    var clip = getSelectedClip() || (state.clips.length ? state.clips[0] : null);
    if (!clip) {
      toast('Добавьте видеоклип, чтобы применить LUT', 'info');
      return;
    }
    pushUndo();
    state.selected = { type: 'clip', id: clip.id };
    applyLutToClip(clip, lutId);
    renderTimeline();
    renderInspector();
    renderFrame(playhead);
    toast('LUT «' + (LUT_MAP[lutId] ? LUT_MAP[lutId].name : lutId) + '» применён', 'success');
  });

  $('gvApplyLutAllBtn').addEventListener('click', function () {
    var sel = getSelectedClip();
    if (!sel || !state.clips.length) {
      toast('Сначала выберите клип с нужным LUT', 'info');
      return;
    }
    pushUndo();
    for (var i = 0; i < state.clips.length; i++) {
      var target = state.clips[i];
      target.lut = sel.lut;
      target.brightness = sel.brightness;
      target.contrast = sel.contrast;
      target.saturate = sel.saturate;
      target.sepia = sel.sepia;
      target.hue = sel.hue;
      target.vignette = sel.vignette;
      target.crispness = sel.crispness || 0;
      target.blur = sel.blur || 0;
    }
    renderTimeline();
    renderFrame(playhead);
    toast('Цветокоррекция применена ко всем клипам (' + state.clips.length + ')', 'success');
  });

  // Text Presets delegate
  textPresetListEl.addEventListener('click', function (ev) {
    var btn = ev.target.closest('[data-text-preset]');
    if (!btn) return;
    var idx = Number(btn.getAttribute('data-text-preset'));
    if (TEXT_PRESETS[idx]) addTextAtPlayhead(TEXT_PRESETS[idx]);
  });

  // Transport buttons
  $('gvBtnStart').addEventListener('click', function () { pausePlayback(); seekTo(0); });
  $('gvBtnStepBack').addEventListener('click', function () { pausePlayback(); seekTo(playhead - 0.5); });
  $('gvBtnStepFwd').addEventListener('click', function () { pausePlayback(); seekTo(playhead + 0.5); });
  btnPlay.addEventListener('click', togglePlayback);
  $('gvBtnSplit').addEventListener('click', splitAtPlayhead);
  $('gvBtnUndo').addEventListener('click', performUndo);
  $('gvBtnDelete').addEventListener('click', deleteSelected);

  // Aspect & Fit controls
  $('gvAspectSeg').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-aspect]');
    if (!b) return;
    pushUndo();
    state.aspect = b.getAttribute('data-aspect');
    syncAspectAndFitUI();
    renderFrame(playhead);
  });
  $('gvFitSeg').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-fit]');
    if (!b) return;
    pushUndo();
    state.fitMode = b.getAttribute('data-fit');
    syncAspectAndFitUI();
    renderFrame(playhead);
  });

  // Clip Inspector controls
  $('gvMoveLeftBtn').addEventListener('click', function () {
    var c = getSelectedClip();
    if (!c) return;
    var idx = state.clips.indexOf(c);
    if (idx <= 0) return;
    pushUndo();
    state.clips.splice(idx, 1);
    state.clips.splice(idx - 1, 0, c);
    recalcLayout();
    renderTimeline();
    renderInspector();
    seekTo(c.tlStart);
  });
  $('gvMoveRightBtn').addEventListener('click', function () {
    var c = getSelectedClip();
    if (!c) return;
    var idx = state.clips.indexOf(c);
    if (idx < 0 || idx >= state.clips.length - 1) return;
    pushUndo();
    state.clips.splice(idx, 1);
    state.clips.splice(idx + 1, 0, c);
    recalcLayout();
    renderTimeline();
    renderInspector();
    seekTo(c.tlStart);
  });
  $('gvDupClipBtn').addEventListener('click', function () {
    var c = getSelectedClip();
    if (!c) return;
    pushUndo();
    var copy = JSON.parse(JSON.stringify(c));
    copy.id = uid('c');
    var idx = state.clips.indexOf(c);
    state.clips.splice(idx + 1, 0, copy);
    state.selected = { type: 'clip', id: copy.id };
    recalcLayout();
    getClipPlayer(copy);
    renderTimeline();
    renderInspector();
    seekTo(copy.tlStart);
    toast('Клип продублирован', 'success');
  });

  function bindClipSlider(id, prop, isTrim) {
    var el = $(id);
    el.addEventListener('pointerdown', function () { if (getSelectedClip()) pushUndo(); });
    el.addEventListener('input', function () {
      var c = getSelectedClip();
      if (!c) return;
      var val = Number(el.value);
      if (isTrim === 'in') {
        c.trimIn = clamp(val, 0, c.trimOut - 0.1);
        recalcLayout();
        renderTimeline();
        seekTo(c.tlStart);
      } else if (isTrim === 'out') {
        c.trimOut = clamp(val, c.trimIn + 0.1, c.sourceDur);
        recalcLayout();
        renderTimeline();
        seekTo(Math.max(c.tlStart, c.tlEnd - 0.02));
      } else if (prop === 'volume') {
        c.volume = val / 100;
        if (clipPlayers[c.id] && clipPlayers[c.id].gainNode) {
          clipPlayers[c.id].gainNode.gain.value = c.muted ? 0 : c.volume;
        }
      } else {
        c[prop] = val;
        renderFrame(playhead);
      }
      renderInspector();
    });
  }

  bindClipSlider('gvInTrimIn', 'trimIn', 'in');
  bindClipSlider('gvInTrimOut', 'trimOut', 'out');
  bindClipSlider('gvInVol', 'volume', null);
  bindClipSlider('gvInBright', 'brightness', null);
  bindClipSlider('gvInContrast', 'contrast', null);
  bindClipSlider('gvInSat', 'saturate', null);
  bindClipSlider('gvInSepia', 'sepia', null);
  bindClipSlider('gvInHue', 'hue', null);
  bindClipSlider('gvInVig', 'vignette', null);
  bindClipSlider('gvInCrisp', 'crispness', null);
  bindClipSlider('gvInBlur', 'blur', null);

  $('gvSpeedPills').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-speed]');
    var c = getSelectedClip();
    if (!b || !c) return;
    pushUndo();
    c.speed = Number(b.getAttribute('data-speed'));
    recalcLayout();
    renderTimeline();
    renderInspector();
    seekTo(clamp(playhead, 0, totalDuration));
  });

  $('gvMuteClipBtn').addEventListener('click', function () {
    var c = getSelectedClip();
    if (!c) return;
    pushUndo();
    c.muted = !c.muted;
    if (clipPlayers[c.id] && clipPlayers[c.id].gainNode) {
      clipPlayers[c.id].gainNode.gain.value = c.muted ? 0 : c.volume;
    }
    renderTimeline();
    renderInspector();
  });

  $('gvResetColorBtn').addEventListener('click', function () {
    var c = getSelectedClip();
    if (!c) return;
    pushUndo();
    applyLutToClip(c, 'none');
    renderTimeline();
    renderInspector();
    renderFrame(playhead);
    toast('Цвет сброшен к оригиналу', 'info');
  });

  // Audio Inspector controls
  function bindAudioSlider(id, prop, scale) {
    var el = $(id);
    el.addEventListener('pointerdown', function () { if (getSelectedAudio()) pushUndo(); });
    el.addEventListener('input', function () {
      var a = getSelectedAudio();
      if (!a) return;
      var val = Number(el.value) * (scale || 1);
      if (prop === 'trimIn') a.trimIn = clamp(val, 0, a.trimOut - 0.2);
      else if (prop === 'trimOut') a.trimOut = clamp(val, a.trimIn + 0.2, a.sourceDur);
      else a[prop] = val;
      recalcLayout();
      renderTimeline();
      renderInspector();
    });
  }
  bindAudioSlider('gvInAudOffset', 'offset', 1);
  bindAudioSlider('gvInAudIn', 'trimIn', 1);
  bindAudioSlider('gvInAudOut', 'trimOut', 1);
  bindAudioSlider('gvInAudVol', 'volume', 0.01);
  bindAudioSlider('gvInAudFi', 'fadeIn', 1);
  bindAudioSlider('gvInAudFo', 'fadeOut', 1);

  $('gvMuteAudioBtn').addEventListener('click', function () {
    var a = getSelectedAudio();
    if (!a) return;
    pushUndo();
    a.muted = !a.muted;
    renderTimeline();
    renderInspector();
  });
  $('gvDelAudioBtn').addEventListener('click', deleteSelected);

  // Text Inspector controls
  $('gvAddTextNowBtn').addEventListener('click', function () { addTextAtPlayhead(null); });
  $('gvDelTextBtn').addEventListener('click', deleteSelected);

  $('gvTextList').addEventListener('click', function (ev) {
    var btn = ev.target.closest('[data-sel-text]');
    if (!btn) return;
    var tid = btn.getAttribute('data-sel-text');
    state.selected = { type: 'text', id: tid };
    var tx = getSelectedText();
    renderTimeline();
    renderInspector();
    if (tx) seekTo(tx.start + 0.05);
  });

  $('gvTxtContent').addEventListener('input', function () {
    var tx = getSelectedText();
    if (!tx) return;
    tx.text = $('gvTxtContent').value;
    renderTimeline();
    renderFrame(playhead);
  });
  $('gvTxtStart').addEventListener('change', function () {
    var tx = getSelectedText();
    if (!tx) return;
    pushUndo();
    tx.start = Number(clamp(Number($('gvTxtStart').value) || 0, 0, tx.end - 0.1).toFixed(2));
    recalcLayout();
    renderTimeline();
    renderInspector();
    renderFrame(playhead);
  });
  $('gvTxtEnd').addEventListener('change', function () {
    var tx = getSelectedText();
    if (!tx) return;
    pushUndo();
    tx.end = Number(Math.max(tx.start + 0.1, Number($('gvTxtEnd').value) || tx.start + 1).toFixed(2));
    recalcLayout();
    renderTimeline();
    renderInspector();
    renderFrame(playhead);
  });
  $('gvTxtStartNow').addEventListener('click', function () {
    var tx = getSelectedText();
    if (!tx) return;
    pushUndo();
    tx.start = Number(clamp(playhead, 0, Math.max(0, tx.end - 0.1)).toFixed(2));
    recalcLayout();
    renderTimeline();
    renderInspector();
    renderFrame(playhead);
  });
  $('gvTxtEndNow').addEventListener('click', function () {
    var tx = getSelectedText();
    if (!tx) return;
    pushUndo();
    tx.end = Number(Math.max(tx.start + 0.1, playhead).toFixed(2));
    recalcLayout();
    renderTimeline();
    renderInspector();
    renderFrame(playhead);
  });
  $('gvTxtPosPills').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-pos]');
    var tx = getSelectedText();
    if (!b || !tx) return;
    pushUndo();
    tx.pos = b.getAttribute('data-pos');
    renderInspector();
    renderFrame(playhead);
  });
  $('gvTxtStylePills').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-tstyle]');
    var tx = getSelectedText();
    if (!b || !tx) return;
    pushUndo();
    tx.style = b.getAttribute('data-tstyle');
    renderInspector();
    renderFrame(playhead);
  });
  $('gvTxtSize').addEventListener('input', function () {
    var tx = getSelectedText();
    if (!tx) return;
    tx.size = Number($('gvTxtSize').value);
    $('gvValTxtSize').textContent = tx.size + 'px';
    renderFrame(playhead);
  });
  $('gvTxtColor').addEventListener('input', function () {
    var tx = getSelectedText();
    if (!tx) return;
    tx.color = $('gvTxtColor').value;
    renderFrame(playhead);
  });
  $('gvTxtBgColor').addEventListener('input', function () {
    var tx = getSelectedText();
    if (!tx) return;
    tx.bgColor = $('gvTxtBgColor').value;
    renderFrame(playhead);
  });

  // Keyless Browser AI: Local Whisper Subtitles & Audio Highlight Peaks
  var isRunningAi = false;
  var foundPeaksState = { clipId: null, peaks: [] };

  function fmtMmSs(sec) {
    var s = Math.max(0, Math.round(Number.isFinite(sec) ? sec : 0));
    var m = Math.floor(s / 60);
    var rem = s % 60;
    return String(m).padStart(2, '0') + ':' + String(rem).padStart(2, '0');
  }

  function wrapSubtitleText(text, maxChars) {
    var clean = String(text || '').replace(/\\s+/g, ' ').trim();
    var limit = maxChars || 32;
    if (clean.length <= limit) return clean;
    var words = clean.split(' ');
    var lines = [];
    var cur = '';
    for (var i = 0; i < words.length; i++) {
      var cand = cur ? (cur + ' ' + words[i]) : words[i];
      if (cand.length > limit && cur) {
        lines.push(cur);
        cur = words[i];
      } else {
        cur = cand;
      }
    }
    if (cur) lines.push(cur);
    return lines.slice(0, 3).join('\\n');
  }

  function sliceAudioBuffer(buf, startSec, endSec) {
    if (!buf) return null;
    var sr = buf.sampleRate;
    var s0 = clamp(Math.floor(Math.max(0, startSec) * sr), 0, buf.length);
    var s1 = clamp(Math.ceil(Math.max(startSec, endSec) * sr), s0, buf.length);
    var len = s1 - s0;
    if (len <= 0 || (s0 === 0 && s1 >= buf.length)) return buf;
    var ac = ensureAudioCtx();
    if (!ac) return buf;
    var out = ac.createBuffer(buf.numberOfChannels, len, sr);
    for (var ch = 0; ch < buf.numberOfChannels; ch++) {
      out.getChannelData(ch).set(buf.getChannelData(ch).subarray(s0, s1));
    }
    return out;
  }

  function pickActiveVideoClip() {
    var sel = getSelectedClip();
    if (sel) return sel;
    var hit = getClipAtTime(playhead);
    if (hit && hit.clip) return hit.clip;
    return state.clips.length ? state.clips[0] : null;
  }

  function resolveAiAudioSource(allowAudioTrackFallback) {
    var selAudio = allowAudioTrackFallback ? getSelectedAudio() : null;
    if (selAudio) {
      var aAsset = mediaById[selAudio.mediaId];
      if (aAsset) {
        return decodeAssetAudio(aAsset).then(function (buf) {
          if (!buf) return null;
          return {
            kind: 'audio',
            item: selAudio,
            asset: aAsset,
            buffer: buf,
            trimIn: selAudio.trimIn,
            trimOut: selAudio.trimOut,
            tlStart: selAudio.offset,
            speed: 1
          };
        });
      }
    }

    var clip = pickActiveVideoClip();
    if (clip) {
      var vAsset = mediaById[clip.mediaId];
      if (vAsset) {
        return decodeAssetAudio(vAsset).then(function (buf) {
          if (buf) {
            return {
              kind: 'clip',
              item: clip,
              asset: vAsset,
              buffer: buf,
              trimIn: clip.trimIn,
              trimOut: clip.trimOut,
              tlStart: clip.tlStart,
              speed: clip.speed || 1
            };
          }
          if (allowAudioTrackFallback && state.audios.length) {
            var fb = state.audios[0];
            var fbAsset = mediaById[fb.mediaId];
            if (fbAsset) {
              return decodeAssetAudio(fbAsset).then(function (fbBuf) {
                if (!fbBuf) return null;
                return {
                  kind: 'audio',
                  item: fb,
                  asset: fbAsset,
                  buffer: fbBuf,
                  trimIn: fb.trimIn,
                  trimOut: fb.trimOut,
                  tlStart: fb.offset,
                  speed: 1
                };
              });
            }
          }
          return null;
        });
      }
    }

    if (allowAudioTrackFallback && state.audios.length) {
      var firstAu = state.audios[0];
      var firstAsset = mediaById[firstAu.mediaId];
      if (firstAsset) {
        return decodeAssetAudio(firstAsset).then(function (buf2) {
          if (!buf2) return null;
          return {
            kind: 'audio',
            item: firstAu,
            asset: firstAsset,
            buffer: buf2,
            trimIn: firstAu.trimIn,
            trimOut: firstAu.trimOut,
            tlStart: firstAu.offset,
            speed: 1
          };
        });
      }
    }
    return Promise.resolve(null);
  }

  function showAiProgress(title, sub, pct) {
    if (API.progress && typeof API.progress.show === 'function') {
      API.progress.show(title, sub, pct);
    }
  }
  function updateAiProgress(pct, sub) {
    if (API.progress && typeof API.progress.update === 'function') {
      API.progress.update(pct, sub);
    }
  }
  function hideAiProgress() {
    if (API.progress && typeof API.progress.hide === 'function') {
      API.progress.hide();
    }
  }

  function runAiWhisperSubtitles() {
    if (isRunningAi || isExporting) return;
    if (!window.STUDIO_AI || typeof window.STUDIO_AI.transcribeAudioBuffer !== 'function') {
      toast('Модуль STUDIO_AI недоступен на странице', 'error');
      return;
    }
    if (!state.clips.length && !state.audios.length) {
      toast('Добавьте видеоклип или аудиодорожку на таймлайн', 'warn');
      return;
    }

    pausePlayback();
    isRunningAi = true;
    var langSel = $('gvWhisperLang');
    var selectedLang = langSel ? langSel.value : 'russian';
    var wBtn = $('gvAiWhisperBtn');
    if (wBtn) {
      wBtn.disabled = true;
      wBtn.innerHTML = ICO.clock + '<span>Расшифровка...</span>';
    }
    showAiProgress('AI-Субтитры (Whisper локально)', 'Декодирование аудиодорожки...', 4);

    resolveAiAudioSource(true).then(function (src) {
      if (!src || !src.buffer) {
        throw new Error('В выбранном клипе нет звуковой дорожки для расшифровки.');
      }
      var targetBuf = sliceAudioBuffer(src.buffer, src.trimIn, src.trimOut);
      return window.STUDIO_AI.transcribeAudioBuffer(targetBuf, {
        language: selectedLang,
        onProgress: function (p) {
          if (!p) return;
          var label = 'Расшифровка речи (Whisper)...';
          if (p.stage === 'resample') label = 'Подготовка аудио (16 кГц)...';
          else if (p.stage === 'load') label = 'Загрузка Whisper (кэшируется в браузере)...';
          else if (p.stage === 'transcribe') label = 'Расшифровка речи локально...';
          else if (p.stage === 'done') label = 'Добавляем субтитры на дорожку T1...';
          updateAiProgress(p.pct, label);
        }
      }).then(function (result) {
        var cues = (result && Array.isArray(result.cues)) ? result.cues : [];
        if (!cues.length) {
          toast('Whisper не нашёл разборчивой речи в этом отрезке', 'warn');
          return;
        }
        pushUndo();
        var added = [];
        for (var i = 0; i < cues.length; i++) {
          var c = cues[i];
          var txt = wrapSubtitleText(c && c.text, 32);
          if (!txt) continue;
          var st = Number((src.tlStart + ((Number(c.startSec) || 0) / src.speed)).toFixed(2));
          var enRaw = src.tlStart + ((Number(c.endSec) || ((Number(c.startSec) || 0) + 1.5)) / src.speed);
          var en = Number(Math.max(st + 0.35, enRaw).toFixed(2));
          var subItem = {
            id: uid('t'),
            text: txt,
            start: Math.max(0, st),
            end: Math.max(0.35, en),
            pos: 'bottom',
            size: 46,
            color: '#0b0e14',
            bgColor: '#facc15',
            style: 'tiktok'
          };
          state.texts.push(subItem);
          added.push(subItem);
        }
        if (!added.length) {
          toast('Whisper вернул пустой результат', 'warn');
          return;
        }
        state.selected = { type: 'text', id: added[0].id };
        recalcLayout();
        switchRightTab('text');
        renderTimeline();
        renderInspector();
        seekTo(added[0].start + 0.05);
        toast('Добавлено AI-субтитров: ' + added.length, 'success');
      });
    }).catch(function (err) {
      toast('Ошибка AI-субтитров: ' + (err && err.message ? err.message : 'не удалось обработать аудио'), 'error');
    }).finally(function () {
      isRunningAi = false;
      hideAiProgress();
      if (wBtn) {
        wBtn.disabled = false;
        wBtn.innerHTML = ICO.subtitles + '<span>AI-Субтитры</span>';
      }
    });
  }

  function renderHighlightPeaksList() {
    var wrap = $('gvPeaksWrap');
    var listEl = $('gvPeaksList');
    if (!wrap || !listEl) return;
    var peaks = foundPeaksState.peaks || [];
    if (!peaks.length) {
      wrap.style.display = 'none';
      listEl.innerHTML = '';
      return;
    }
    wrap.style.display = 'flex';
    var html = '';
    for (var i = 0; i < peaks.length; i++) {
      var pk = peaks[i];
      var pct = Math.round(clamp((Number(pk.score) || 0) * 100, 1, 100));
      html += '<button type="button" class="gv-peak-chip" data-peak-idx="' + i + '" title="Обрезать клип к хайлайту ' + fmtMmSs(pk.startSec) + '–' + fmtMmSs(pk.endSec) + '">' +
        '<span class="gv-peak-label">' + ICO.zapSm + '<span>' + fmtMmSs(pk.startSec) + '–' + fmtMmSs(pk.endSec) + '</span></span>' +
        '<span class="gv-peak-score">пик ' + fmtMmSs(pk.peakSec) + ' · ' + pct + '%</span>' +
      '</button>';
    }
    listEl.innerHTML = html;
  }

  function runAiHighlightPeaks() {
    if (isRunningAi || isExporting) return;
    if (!window.STUDIO_AI || typeof window.STUDIO_AI.findHighlightPeaks !== 'function') {
      toast('Модуль STUDIO_AI недоступен на странице', 'error');
      return;
    }
    var clip = pickActiveVideoClip();
    if (!clip) {
      toast('Сначала добавьте видеоклип на таймлайн', 'warn');
      return;
    }
    var asset = mediaById[clip.mediaId];
    if (!asset) return;

    isRunningAi = true;
    var pBtn = $('gvAiPeaksBtn');
    if (pBtn) {
      pBtn.disabled = true;
      pBtn.innerHTML = ICO.clock + '<span>Анализ громкости...</span>';
    }

    decodeAssetAudio(asset).then(function (buf) {
      if (!buf) {
        throw new Error('В этом клипе нет звуковой дорожки для поиска хайлайтов.');
      }
      var clipLen = Math.min(18, Math.max(3, Math.floor((buf.duration || clip.sourceDur) * 0.45)));
      var peaks = window.STUDIO_AI.findHighlightPeaks(buf, { clipSec: clipLen, maxClips: 4 }) || [];
      foundPeaksState = { clipId: clip.id, peaks: peaks };
      renderHighlightPeaksList();
      if (!peaks.length) {
        toast('Явных пиков громкости не найдено (тихая дорожка)', 'warn');
      } else {
        toast('Найдено хайлайтов: ' + peaks.length + ' — кликните по моменту', 'success');
      }
    }).catch(function (err) {
      toast((err && err.message) || 'Не удалось проанализировать звук клипа', 'error');
    }).finally(function () {
      isRunningAi = false;
      if (pBtn) {
        pBtn.disabled = false;
        pBtn.innerHTML = ICO.zap + '<span>Найти хайлайты по громкости</span>';
      }
    });
  }

  if ($('gvAiWhisperBtn')) {
    $('gvAiWhisperBtn').addEventListener('click', runAiWhisperSubtitles);
  }
  if ($('gvAiPeaksBtn')) {
    $('gvAiPeaksBtn').addEventListener('click', runAiHighlightPeaks);
  }
  if ($('gvPeaksList')) {
    $('gvPeaksList').addEventListener('click', function (ev) {
      var btn = ev.target.closest('[data-peak-idx]');
      if (!btn) return;
      var idx = Number(btn.getAttribute('data-peak-idx'));
      var pk = foundPeaksState.peaks[idx];
      if (!pk) return;
      var clip = null;
      for (var i = 0; i < state.clips.length; i++) {
        if (state.clips[i].id === foundPeaksState.clipId) {
          clip = state.clips[i];
          break;
        }
      }
      if (!clip) clip = pickActiveVideoClip();
      if (!clip) return;

      pausePlayback();
      pushUndo();
      var nextIn = clamp(Number(pk.startSec) || 0, 0, Math.max(0, clip.sourceDur - 0.5));
      var nextOut = clamp(Number(pk.endSec) || (nextIn + 15), Math.min(clip.sourceDur, nextIn + 0.5), clip.sourceDur);
      clip.trimIn = Number(nextIn.toFixed(2));
      clip.trimOut = Number(nextOut.toFixed(2));
      state.selected = { type: 'clip', id: clip.id };

      var shortsToggle = $('gvPeakShortsToggle');
      var switchedShorts = false;
      if (shortsToggle && shortsToggle.checked && state.aspect !== '9:16') {
        state.aspect = '9:16';
        syncAspectAndFitUI();
        switchedShorts = true;
      }

      recalcLayout();
      renderTimeline();
      renderInspector();
      seekTo(clip.tlStart);
      toast('Хайлайт ' + fmtMmSs(nextIn) + '–' + fmtMmSs(nextOut) + (switchedShorts ? ' · 9:16 Shorts' : ''), 'success');
    });
  }

  // Export Tab controls
  $('gvResPills').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-res]');
    if (!b) return;
    state.exportRes = Number(b.getAttribute('data-res'));
    var all = $('gvResPills').querySelectorAll('[data-res]');
    for (var i = 0; i < all.length; i++) all[i].classList.toggle('is-active', all[i] === b);
    updatePreviewCanvasSize();
  });
  $('gvFpsPills').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-fps]');
    if (!b) return;
    state.exportFps = Number(b.getAttribute('data-fps'));
    var all = $('gvFpsPills').querySelectorAll('[data-fps]');
    for (var i = 0; i < all.length; i++) all[i].classList.toggle('is-active', all[i] === b);
  });

  $('gvExportVideoBtn').addEventListener('click', function () { runVideoExport(false); });
  $('gvExportDiscordBtn').addEventListener('click', function () { runVideoExport(true); });
  $('gvExportGifBtn').addEventListener('click', runGifExport);
  $('gvExportPngBtn').addEventListener('click', runPngSnapshot);
  $('gvExportWavBtn').addEventListener('click', runWavExport);
  $('gvExpCancelBtn').addEventListener('click', function () { exportAbort = true; });
  if ($('gvSendDropBtn')) {
    $('gvSendDropBtn').addEventListener('click', function () { sendLastExportToDrop($('gvSendDropBtn')); });
  }
  if ($('gvTransportDropBtn')) {
    $('gvTransportDropBtn').addEventListener('click', function () { sendLastExportToDrop($('gvTransportDropBtn')); });
  }
  if ($('gvRedownloadBtn')) {
    $('gvRedownloadBtn').addEventListener('click', function () {
      if (lastExport && lastExport.blob) downloadBlob(lastExport.blob, lastExport.filename);
    });
  }

  // Timeline Zoom
  zoomRange.addEventListener('input', function () {
    state.zoom = Number(zoomRange.value);
    zoomVal.textContent = state.zoom + '%';
    renderTimeline();
  });
  $('gvZoomFitBtn').addEventListener('click', function () {
    var avail = Math.max(240, (tlScroll.clientWidth || 700) - 48);
    var dur = Math.max(4, totalDuration);
    var targetZoom = clamp(Math.round((avail / dur) / 56 * 100), 50, 400);
    state.zoom = targetZoom;
    zoomRange.value = String(targetZoom);
    zoomVal.textContent = targetZoom + '%';
    renderTimeline();
  });

  // Keyboard Shortcuts
  window.addEventListener('keydown', function (ev) {
    var tag = (ev.target && ev.target.tagName) ? ev.target.tagName.toUpperCase() : '';
    var editingText = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (ev.target && ev.target.isContentEditable);
    if (editingText) return;

    if ((ev.ctrlKey || ev.metaKey) && (ev.code === 'KeyZ')) {
      ev.preventDefault();
      performUndo();
      return;
    }
    if (ev.code === 'Space') {
      ev.preventDefault();
      togglePlayback();
    } else if (ev.code === 'KeyS' && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
      ev.preventDefault();
      splitAtPlayhead();
    } else if (ev.code === 'KeyI' && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
      var hitIn = getClipAtTime(playhead);
      if (hitIn) {
        ev.preventDefault();
        var ci = hitIn.clip;
        var newIn = ci.trimIn + (playhead - ci.tlStart) * ci.speed;
        if (newIn < ci.trimOut - 0.1) {
          pushUndo();
          ci.trimIn = clamp(newIn, 0, ci.trimOut - 0.1);
          state.selected = { type: 'clip', id: ci.id };
          recalcLayout();
          renderTimeline();
          renderInspector();
          seekTo(ci.tlStart);
          toast('Точка In установлена', 'info');
        }
      }
    } else if (ev.code === 'KeyO' && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
      var hitOut = getClipAtTime(playhead);
      if (hitOut) {
        ev.preventDefault();
        var co = hitOut.clip;
        var newOut = co.trimIn + (playhead - co.tlStart) * co.speed;
        if (newOut > co.trimIn + 0.1) {
          pushUndo();
          co.trimOut = clamp(newOut, co.trimIn + 0.1, co.sourceDur);
          state.selected = { type: 'clip', id: co.id };
          recalcLayout();
          renderTimeline();
          renderInspector();
          seekTo(Math.max(co.tlStart, co.tlEnd - 0.02));
          toast('Точка Out установлена', 'info');
        }
      }
    } else if (ev.code === 'KeyJ' && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
      ev.preventDefault();
      pausePlayback();
      seekTo(playhead - 2);
    } else if (ev.code === 'KeyK' && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
      ev.preventDefault();
      pausePlayback();
    } else if (ev.code === 'KeyL' && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
      ev.preventDefault();
      if (!isPlaying) startPlayback();
      else {
        var activeHit = getClipAtTime(playhead);
        if (activeHit) {
          var spds = [1, 1.5, 2, 4];
          var curIdx = spds.indexOf(activeHit.clip.speed);
          activeHit.clip.speed = spds[(curIdx + 1) % spds.length];
          recalcLayout();
          renderTimeline();
          renderInspector();
          toast('Скорость клипа: ' + activeHit.clip.speed + 'x', 'info');
        }
      }
    } else if (ev.code === 'ArrowLeft') {
      ev.preventDefault();
      pausePlayback();
      seekTo(playhead - (ev.shiftKey ? 0.05 : 0.5));
    } else if (ev.code === 'ArrowRight') {
      ev.preventDefault();
      pausePlayback();
      seekTo(playhead + (ev.shiftKey ? 0.05 : 0.5));
    } else if (ev.code === 'Home') {
      ev.preventDefault();
      pausePlayback();
      seekTo(0);
    } else if (ev.code === 'Delete' || ev.code === 'Backspace') {
      ev.preventDefault();
      deleteSelected();
    }
  });

  /* ── Boot & Cross-Tool Handoff ── */
  function clearHandoffQueryParam() {
    try {
      var u = new URL(location.href);
      if (u.searchParams.has('handoff')) {
        u.searchParams.delete('handoff');
        history.replaceState(null, '', u.pathname + u.search + u.hash);
      }
    } catch (_e) {}
  }

  function checkVideoHandoff() {
    if (!window.STUDIO_HANDOFF || typeof window.STUDIO_HANDOFF.consume !== 'function') return;
    window.STUDIO_HANDOFF.consume('video').then(function (item) {
      if (!item || !item.data || !(item.data instanceof Blob)) return;
      var blob = item.data;
      var meta = item.meta && typeof item.meta === 'object' ? item.meta : {};
      var mime = (typeof meta.mimeType === 'string' && meta.mimeType) || blob.type || 'video/webm';
      var isAudio = meta.kind === 'audio' ||
        mime.indexOf('audio/') === 0 ||
        (typeof meta.name === 'string' && /\.(wav|mp3|ogg|m4a|flac|aac)$/i.test(meta.name));

      if (isAudio) {
        var aExt = mime.indexOf('ogg') !== -1 ? 'ogg' : (mime.indexOf('mpeg') !== -1 ? 'mp3' : 'wav');
        var aName = (typeof meta.name === 'string' && meta.name.trim()) ? meta.name.trim() : ('studio-audio.' + aExt);
        var aFile = (blob instanceof File && blob.name) ? blob : new File([blob], aName, { type: mime });
        probeAudioAsset(aFile).then(function (asset) {
          mediaBin.push(asset);
          mediaById[asset.id] = asset;
          renderMediaBin();
          addAudioToTimeline(asset.id);
          toast('Аудиодорожка загружена в Видеомонтаж (A1)', 'success');
          clearHandoffQueryParam();
        }).catch(function (err) {
          toast('Не удалось загрузить аудио: ' + (err && err.message ? err.message : 'ошибка формата'), 'error');
        });
        return;
      }

      var ext = mime.indexOf('mp4') !== -1 ? 'mp4' : 'webm';
      var rawName = (typeof meta.name === 'string' && meta.name.trim()) ? meta.name.trim() : ('studio-record.' + ext);
      var file = (blob instanceof File && blob.name) ? blob : new File([blob], rawName, { type: mime });
      var durHint = Number(meta.duration) || 0;
      probeVideoAsset(file, durHint).then(function (asset) {
        mediaBin.push(asset);
        mediaById[asset.id] = asset;
        renderMediaBin();
        addClipToTimeline(asset.id);
        toast('Запись загружена в Видеомонтаж', 'success');
        clearHandoffQueryParam();
      }).catch(function (err) {
        toast('Не удалось загрузить запись: ' + (err && err.message ? err.message : 'ошибка формата'), 'error');
      });
    }).catch(function () {});
  }

  var detectedCodec = pickBestRecorderMime();
  $('gvCodecTag').textContent = detectedCodec.label;
  updatePreviewCanvasSize();
  renderMediaBin();
  renderLutGrid();
  renderTextPresets();
  recalcLayout();
  renderTimeline();
  renderInspector();
  renderFrame(0);
  checkVideoHandoff();

  /* ── Giga AI Live Studio Bridge ── */
  (function registerVideoAiBridge() {
    var VIDEO_FILTER_MAP = {
      none: 'none',
      cinema: 'teal-orange',
      warm: 'warm-film',
      bw: 'noir',
      vivid: 'punchy'
    };

    function numVal(v) {
      if (typeof v === 'number' && isFinite(v)) return v;
      if (typeof v === 'string' && v.trim() !== '') {
        var n = Number(v);
        if (isFinite(n)) return n;
      }
      return null;
    }

    window.GIGA_AI_STUDIO_BRIDGE = function (tool, cmd) {
      if (tool !== 'video') return { ok: false, error: 'tool_mismatch' };
      var c = (cmd && typeof cmd === 'object') ? cmd : {};
      var applied = [];

      pushUndo();

      var activeClip = pickActiveVideoClip();
      var clipTouched = false;
      var textAdded = null;

      if (typeof c.filterPreset === 'string' && c.filterPreset.trim()) {
        var fk = c.filterPreset.trim().toLowerCase();
        var lutId = VIDEO_FILTER_MAP[fk] || (LUT_MAP[fk] ? fk : null);
        if (lutId) {
          if (activeClip) {
            if (c.applyAll) {
              for (var ci = 0; ci < state.clips.length; ci++) {
                applyLutToClip(state.clips[ci], lutId);
              }
            } else {
              applyLutToClip(activeClip, lutId);
            }
            clipTouched = true;
          }
          var lutMeta = LUT_MAP[lutId];
          if (lutMeta && hudLutEl) {
            hudLutEl.textContent = 'LUT: ' + lutMeta.name;
          }
          applied.push('filterPreset:' + fk);
        }
      }

      var spd = numVal(c.speed);
      if (spd !== null) {
        var clampedSpd = Math.round(clamp(spd, 0.25, 2.0) * 100) / 100;
        if (activeClip) {
          activeClip.speed = clampedSpd;
          clipTouched = true;
        }
        applied.push('speed:' + clampedSpd + 'x');
      }

      var trimStart = numVal(c.trimStartSec);
      var trimEnd = numVal(c.trimEndSec);
      if (activeClip && (trimStart !== null || trimEnd !== null)) {
        var maxDur = Math.max(0.1, Number(activeClip.sourceDur) || 0.1);
        if (trimStart !== null) {
          activeClip.trimIn = clamp(trimStart, 0, Math.max(0, maxDur - 0.1));
          if (activeClip.trimOut < activeClip.trimIn + 0.1) {
            activeClip.trimOut = Math.min(maxDur, activeClip.trimIn + 0.1);
          }
          clipTouched = true;
          applied.push('trimStartSec:' + activeClip.trimIn.toFixed(2));
        }
        if (trimEnd !== null) {
          activeClip.trimOut = clamp(trimEnd, activeClip.trimIn + 0.1, maxDur);
          clipTouched = true;
          applied.push('trimEndSec:' + activeClip.trimOut.toFixed(2));
        }
      }

      var startT = Number(Math.max(0, playhead).toFixed(2));
      var baseTextDur = Math.min(4.5, Math.max(2.5, totalDuration > startT + 0.5 ? totalDuration - startT : 3.5));

      if (typeof c.titleText === 'string' && c.titleText.trim()) {
        var titleItem = {
          id: uid('t'),
          text: c.titleText.trim(),
          start: startT,
          end: Number((startT + baseTextDur).toFixed(2)),
          pos: 'center',
          size: 54,
          color: '#ffffff',
          bgColor: '#000000',
          style: 'cinema'
        };
        state.texts.push(titleItem);
        textAdded = titleItem;
        applied.push('titleText');
      }

      if (typeof c.subtitleText === 'string' && c.subtitleText.trim()) {
        var subItem = {
          id: uid('t'),
          text: c.subtitleText.trim(),
          start: startT,
          end: Number((startT + baseTextDur).toFixed(2)),
          pos: 'bottom',
          size: 42,
          color: '#ffffff',
          bgColor: '#000000',
          style: 'clean'
        };
        state.texts.push(subItem);
        if (!textAdded) textAdded = subItem;
        applied.push('subtitleText');
      }

      if (textAdded) {
        state.selected = { type: 'text', id: textAdded.id };
        switchRightTab('text');
      } else if (clipTouched && activeClip) {
        state.selected = { type: 'clip', id: activeClip.id };
      }

      recalcLayout();
      renderTimeline();
      renderInspector();
      var nextT = totalDuration > 0 ? clamp(playhead, 0, totalDuration) : 0;
      seekTo(nextT);
      renderFrame(nextT);
      toast('Giga AI применил настройки монтажа', 'success');

      return { ok: true, applied: applied.length ? applied.join(', ') : 'updated' };
    };

    try {
      var rawPending = sessionStorage.getItem('giga_ai_pending_studio_cmd');
      if (rawPending) {
        var parsedPending = JSON.parse(rawPending);
        if (parsedPending && parsedPending.tool === 'video' && typeof parsedPending.ts === 'number' && (Date.now() - parsedPending.ts) < 120000) {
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

export function renderStudioVideoPage(options?: StudioVideoPageOptions): string {
  return renderStudioPage({
    activeTool: 'video',
    title: 'GigaStudio Video — Pro Видеоредактор',
    subtitle:
      'Нелинейный видеоредактор в браузере: нарезка, мультидорожечный таймлайн, 8 кино-LUT, субтитры, 9:16 TikTok-режим и экспорт под Discord <10 МБ.',
    publicBaseUrl: options?.publicBaseUrl ?? null,
    extraCss: STUDIO_VIDEO_CSS,
    bodyHtml: buildVideoEditorBodyHtml(),
    clientScript: STUDIO_VIDEO_CLIENT_SCRIPT,
  });
}
