import { renderStudioPage } from './studio-shell.js';
import { studioIcon } from './studio-icons.js';

const SKIP_START_SVG =
  '<svg class="st-ico" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 5v14"/><polygon points="19,5 9,12 19,19" fill="currentColor" stroke="none"/></svg>';
const FADE_IN_SVG =
  '<svg class="st-ico" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 19h18"/><path d="M4 19c4 0 8-3 15-14v14"/></svg>';
const FADE_OUT_SVG =
  '<svg class="st-ico" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 19h18"/><path d="M20 19c-4 0-8-3-15-14v14"/></svg>';
const RADIO_SVG =
  '<svg class="st-ico" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="8" width="18" height="12" rx="2"/><path d="M6 8 15 3"/><circle cx="8.5" cy="14" r="2.2"/><path d="M14 12h4"/><path d="M14 16h4"/></svg>';
const GAUGE_SVG =
  '<svg class="st-ico" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 17a8 8 0 1 1 16 0"/><path d="M12 17l4-5"/><circle cx="12" cy="17" r="1.5" fill="currentColor"/></svg>';

export interface RenderStudioAudioOptions {
  publicBaseUrl?: string | null | undefined;
}

const STUDIO_AUDIO_CSS = `
.st-ico {
  flex-shrink: 0;
  display: inline-block;
  vertical-align: middle;
}

.au-root {
  width: 100%;
  max-width: 100%;
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--st-bg, #0b0c0f);
}

.au-root .st-btn:disabled,
.au-root .st-btn[aria-disabled="true"] {
  opacity: 0.58;
  color: #cbd5e1;
  border-color: rgba(255, 255, 255, 0.14);
}
.au-root .st-btn-accent:disabled,
.au-root .st-btn-accent[aria-disabled="true"] {
  opacity: 0.62;
  color: #e2e8f0;
  background: rgba(168, 85, 247, 0.24);
  border-color: rgba(168, 85, 247, 0.44);
  box-shadow: none;
}
.au-root .au-btn-export-top:disabled {
  opacity: 0.62;
  color: #d1fae5;
  background: rgba(16, 185, 129, 0.22);
  border-color: rgba(52, 211, 153, 0.42);
  box-shadow: none;
}
.au-root .au-btn-discord:disabled {
  opacity: 0.58;
  color: #cbd5e1;
  border-color: rgba(129, 140, 248, 0.36);
}

.au-hidden {
  display: none !important;
}

/* ── Top Studio Mode & Primary Export Bar ── */
.au-modebar {
  min-height: 40px;
  padding: 4px 12px;
  background: #12141a;
  border-bottom: 1px solid var(--st-line);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  flex-shrink: 0;
}

.au-mode-tabs .st-tab {
  height: 27px;
  padding: 0 11px;
  font-size: 12px;
  gap: 6px;
}
.au-mode-tabs .st-tab.active {
  background: var(--st-panel-2);
  border-color: var(--st-line-hi);
  color: #ffffff;
  box-shadow: inset 0 -2px 0 #10b981;
}

.au-mode-right {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.au-btn-export-top {
  background: #10b981;
  border-color: #34d399;
  color: #04150e;
  font-weight: 700;
}
.au-btn-export-top:hover:not(:disabled) {
  background: #34d399;
  border-color: #6ee7b7;
  color: #04150e;
}

.au-rec-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 9px;
  border-radius: 5px;
  background: rgba(239, 68, 68, 0.14);
  border: 1px solid rgba(239, 68, 68, 0.5);
  color: #fecaca;
  font-family: var(--st-mono);
  font-size: 11px;
  font-weight: 700;
}
.au-rec-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #ef4444;
  animation: auPulse 0.85s ease-in-out infinite alternate;
}
@keyframes auPulse {
  from { opacity: 0.35; transform: scale(0.85); }
  to { opacity: 1; transform: scale(1.15); }
}

/* ── Main Workspace Layout ── */
.au-workspace {
  width: 100%;
  max-width: 100%;
  flex: 1 1 auto;
  min-height: 0;
  min-width: 0;
  display: flex;
  flex-direction: row;
  align-items: stretch;
  overflow: hidden;
}

.au-main-col {
  flex: 1 1 0;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--st-bg, #0b0c0f);
}

.au-workspace > .st-sidebar {
  flex: 0 0 310px;
  width: 310px;
  max-width: 310px;
  min-height: 0;
}
.au-workspace > .st-sidebar.st-sidebar-wide {
  --st-sidebar-w: 310px;
  flex: 0 0 310px;
  width: 310px;
  max-width: 310px;
}
.au-workspace > .st-sidebar.st-sidebar-narrow {
  --st-sidebar-w: 264px;
  flex: 0 0 264px;
  width: 264px;
  max-width: 264px;
}

/* ── Compact Single-Row DAW Source + Surgical Edit Strip ── */
.au-daw-bar {
  padding: 5px 8px;
  background: #0f1117;
  border-bottom: 1px solid var(--st-line);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
  flex-wrap: wrap;
  flex-shrink: 0;
}
.au-daw-bar .st-toolbar-group {
  gap: 3px;
}
.au-daw-bar .st-vdiv {
  margin: 0 1px;
}
.au-daw-bar .st-btn-sm {
  height: 25px;
  padding: 0 6px;
  font-size: 10.5px;
  gap: 3px;
}
#auUndoBtn,
#auRedoBtn {
  padding: 0 5px;
  min-width: 25px;
}

.au-btn-rec.recording {
  background: #dc2626;
  border-color: #f87171;
  color: #ffffff;
}

.au-btn-discord {
  background: rgba(88, 101, 242, 0.16);
  border-color: rgba(129, 140, 248, 0.44);
  color: #e0e7ff;
}
.au-btn-discord:hover:not(:disabled) {
  background: rgba(88, 101, 242, 0.3);
  border-color: #818cf8;
  color: #ffffff;
}

.au-btn-handoff {
  background: var(--st-panel-2);
  border-color: var(--st-line-hi);
  color: var(--st-ink);
  font-weight: 600;
}
.au-btn-handoff:hover:not(:disabled) {
  background: var(--st-panel-3);
  border-color: #f59e0b;
  color: #ffffff;
}

.au-stage-wrap {
  flex: 1 1 auto;
  min-height: 240px;
  position: relative;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: #090b0f;
}

.au-stage-wrap.is-drag {
  box-shadow: inset 0 0 0 2px #10b981;
  background: rgba(16, 185, 129, 0.06);
}

.au-empty-overlay {
  position: absolute;
  inset: 16px;
  z-index: 6;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: auto;
}

.au-drop-card {
  width: min(540px, 100%);
  padding: 26px 22px;
  gap: 11px;
  background: rgba(16, 18, 24, 0.95);
  backdrop-filter: blur(8px);
}

.au-drop-actions {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 4px;
}

.au-wave-canvas-box {
  flex: 1 1 auto;
  min-height: 0;
  position: relative;
  width: 100%;
  overflow: hidden;
  cursor: crosshair;
  user-select: none;
  touch-action: none;
}

.au-wave-canvas {
  width: 100%;
  height: 100%;
  display: block;
}

.au-sel-pill {
  position: absolute;
  top: 28px;
  right: 12px;
  z-index: 4;
  padding: 3px 8px;
  border-radius: 5px;
  background: rgba(15, 17, 22, 0.9);
  border: 1px solid rgba(16, 185, 129, 0.48);
  font-family: var(--st-mono);
  font-size: 10.5px;
  color: #d1fae5;
  pointer-events: none;
}

.au-scroll-strip {
  height: 26px;
  padding: 0 10px;
  background: #0d0f15;
  border-top: 1px solid var(--st-line);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-shrink: 0;
}

.au-scroll-track {
  flex: 1 1 auto;
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 120px;
}

/* ── Bottom Transport & Live VU Console ── */
.au-transport {
  padding: 8px 12px;
  background: #12141a;
  border-top: 1px solid var(--st-line);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  flex-shrink: 0;
}

.au-tc-display {
  display: inline-flex;
  align-items: baseline;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 5px;
  background: #090b0f;
  border: 1px solid var(--st-line-hi);
  font-family: var(--st-mono);
  font-variant-numeric: tabular-nums;
}
.au-tc-cur {
  font-size: 14px;
  font-weight: 700;
  color: #f1f3f7;
  letter-spacing: 0.02em;
}
.au-tc-sep {
  font-size: 11px;
  color: var(--st-muted);
}
.au-tc-dur {
  font-size: 11.5px;
  color: var(--st-muted);
}

.au-vu-box {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 9px;
  border-radius: 5px;
  background: #090b0f;
  border: 1px solid var(--st-line);
  min-width: 206px;
}
.au-vu-lbl {
  font-family: var(--st-mono);
  font-size: 9.5px;
  font-weight: 700;
  color: var(--st-muted);
  display: flex;
  flex-direction: column;
  line-height: 1.25;
}
.au-vu-lbl span:first-child { color: #34d399; }
.au-vu-lbl span:last-child { color: #fbbf24; }
.au-vu-canvas {
  width: 156px;
  height: 24px;
  border-radius: 2px;
}
.au-vu-clip {
  font-family: var(--st-mono);
  font-size: 9px;
  font-weight: 700;
  padding: 2px 5px;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.04);
  color: var(--st-muted);
  border: 1px solid var(--st-line);
}
.au-vu-clip.hot {
  background: rgba(239, 68, 68, 0.24);
  border-color: #ef4444;
  color: #fecaca;
}

/* ── FX Sidebar Presets (Symmetrical 2x4 Grid) & Export ── */
.au-sec-title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.au-preset-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 5px;
}
.au-preset-btn {
  height: 30px;
  padding: 0 8px;
  font-size: 11px;
  justify-content: flex-start;
  overflow: hidden;
  text-overflow: ellipsis;
}
.au-preset-btn.active {
  background: rgba(16, 185, 129, 0.16);
  border-color: #10b981;
  color: #ffffff;
  font-weight: 600;
}

.au-export-box {
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.au-export-meta {
  font-family: var(--st-mono);
  font-size: 10.5px;
  color: var(--st-muted);
  padding: 6px 8px;
  border-radius: 5px;
  background: #0c0e14;
  border: 1px solid var(--st-line);
  line-height: 1.45;
}
.au-format-note {
  font-size: 10.5px;
  color: #cbd5e1;
  padding: 6px 8px;
  border-radius: 5px;
  background: rgba(245, 158, 11, 0.08);
  border: 1px solid rgba(245, 158, 11, 0.28);
  line-height: 1.4;
}
.au-handoff-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}
.au-check-row {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 11.5px;
  color: var(--st-muted);
  cursor: pointer;
  user-select: none;
}
.au-check-row input {
  accent-color: #10b981;
  cursor: pointer;
}

.au-denoise-box {
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.au-denoise-modes {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 3px;
  padding: 3px;
  border-radius: 6px;
  background: #0c0e14;
  border: 1px solid var(--st-line);
}
.au-denoise-mode {
  height: 26px;
  padding: 0 3px;
  border-radius: 4px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--st-muted);
  font-size: 10px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: background 0.12s, border-color 0.12s, color 0.12s;
}
.au-denoise-mode:hover {
  color: var(--st-ink);
  background: rgba(255, 255, 255, 0.04);
}
.au-denoise-mode.active {
  background: rgba(16, 185, 129, 0.18);
  border-color: #10b981;
  color: #ffffff;
}
.au-denoise-profile {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 5px 8px;
  border-radius: 5px;
  background: #0c0e14;
  border: 1px solid var(--st-line);
  font-family: var(--st-mono);
  font-size: 10px;
  color: var(--st-muted);
  line-height: 1.35;
}
.au-denoise-profile.is-custom {
  border-color: rgba(16, 185, 129, 0.45);
  background: rgba(16, 185, 129, 0.08);
  color: #a7f3d0;
}
.au-denoise-clear-prof {
  width: 18px;
  height: 18px;
  padding: 0;
  border-radius: 4px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.05);
  color: #d1fae5;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
}
.au-denoise-clear-prof:hover {
  background: rgba(239, 68, 68, 0.25);
  border-color: rgba(239, 68, 68, 0.6);
  color: #ffffff;
}

/* ═══════════════════════════════════════════════════════════════
   TAB 2 — BEATMAKER & SYNTH SEQUENCER (ABLETON / TE HARDWARE)
   ═══════════════════════════════════════════════════════════════ */
.au-seq-top {
  padding: 7px 12px;
  background: #101218;
  border-bottom: 1px solid var(--st-line);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  flex-shrink: 0;
}

.au-pattern-bar {
  padding: 6px 12px;
  background: var(--st-panel);
  border-bottom: 1px solid var(--st-line);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  flex-shrink: 0;
}

.au-pattern-chips {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: wrap;
}
.au-pat-btn.active {
  background: rgba(245, 158, 11, 0.16);
  border-color: #f59e0b;
  color: #ffffff;
  font-weight: 600;
}

.au-pitch-bar {
  padding: 6px 12px;
  background: #0d0f15;
  border-bottom: 1px solid var(--st-line);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  flex-shrink: 0;
}

.au-note-chips {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
}
.au-note-chip {
  height: 24px;
  min-width: 34px;
  padding: 0 7px;
  border-radius: 4px;
  border: 1px solid var(--st-line);
  background: var(--st-panel-2);
  color: var(--st-muted);
  font-family: var(--st-mono);
  font-size: 10.5px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.1s, border-color 0.1s, color 0.1s;
}
.au-note-chip:hover {
  border-color: var(--st-line-hi);
  color: var(--st-ink);
}
.au-note-chip.active {
  background: #10b981;
  border-color: #34d399;
  color: #04150e;
  font-weight: 700;
}

.au-seq-grid-scroll {
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
  padding: 12px;
  background: #090b0f;
}

.au-seq-matrix {
  min-width: 820px;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.au-seq-header-row {
  display: grid;
  grid-template-columns: 236px repeat(16, minmax(30px, 1fr));
  gap: 4px;
  align-items: center;
  padding-bottom: 4px;
}

.au-step-num {
  text-align: center;
  font-family: var(--st-mono);
  font-size: 10px;
  font-weight: 600;
  color: var(--st-muted);
  padding: 2px 0;
  border-radius: 3px;
  transition: background 0.06s, color 0.06s;
}
.au-step-num.beat-start {
  color: #d4d8e2;
}
.au-step-num.playing {
  background: #f59e0b;
  color: #140c02;
  font-weight: 700;
}

.au-seq-row {
  display: grid;
  grid-template-columns: 236px repeat(16, minmax(30px, 1fr));
  gap: 4px;
  align-items: center;
}

.au-ch-ctrl {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 4px 7px;
  height: 36px;
  border-radius: 5px;
  background: #13161e;
  border: 1px solid var(--st-line);
  border-left: 3px solid var(--ch-c, #10b981);
  min-width: 0;
}
.au-ch-ctrl.is-muted {
  opacity: 0.45;
}
.au-ch-idx {
  font-family: var(--st-mono);
  font-size: 9.5px;
  color: var(--st-muted);
  flex-shrink: 0;
}
.au-ch-name {
  flex: 1 1 auto;
  min-width: 0;
  border: 0;
  background: transparent;
  padding: 0;
  text-align: left;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--st-ink);
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.au-ch-name:hover {
  color: #ffffff;
}

.au-ms-btn {
  width: 20px;
  height: 20px;
  padding: 0;
  border-radius: 4px;
  border: 1px solid var(--st-line);
  background: #0d0f15;
  color: var(--st-muted);
  font-family: var(--st-mono);
  font-size: 9.5px;
  font-weight: 700;
  cursor: pointer;
  flex-shrink: 0;
}
.au-ms-btn.m-on {
  background: rgba(239, 68, 68, 0.24);
  border-color: #ef4444;
  color: #fecaca;
}
.au-ms-btn.s-on {
  background: rgba(245, 158, 11, 0.24);
  border-color: #f59e0b;
  color: #fde68a;
}

.au-ch-vol {
  width: 44px;
  flex-shrink: 0;
}

.au-pad {
  position: relative;
  height: 36px;
  border-radius: 4px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: #14171f;
  cursor: pointer;
  user-select: none;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--st-mono);
  font-size: 9.5px;
  font-weight: 700;
  color: transparent;
  transition: background 0.08s, border-color 0.08s;
}
.au-pad.beat-alt {
  background: #191d27;
}
.au-pad:hover {
  border-color: rgba(255, 255, 255, 0.24);
}
.au-pad.on {
  background: color-mix(in srgb, var(--ch-c, #10b981) 62%, #0e1015);
  border-color: color-mix(in srgb, var(--ch-c, #10b981) 85%, #ffffff);
  color: #ffffff;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.25);
}
.au-pad.accent {
  background: var(--ch-c, #10b981);
  border-color: #ffffff;
  color: #090b0f;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.45);
}
.au-pad.accent::after {
  content: '';
  position: absolute;
  top: 3px;
  right: 3px;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: #ffffff;
}
.au-pad.selected-cell {
  outline: 1.5px solid #ffffff;
  outline-offset: -2px;
}
.au-pad.playing {
  border-color: #ffffff;
  filter: brightness(1.18);
}
.au-pad.playing:not(.on):not(.accent) {
  background: rgba(245, 158, 11, 0.14);
}

.au-bpm-box {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 8px;
  border-radius: 5px;
  background: #0a0c10;
  border: 1px solid var(--st-line);
}
.au-bpm-val {
  font-family: var(--st-mono);
  font-size: 12.5px;
  font-weight: 700;
  color: #f59e0b;
  min-width: 56px;
  text-align: center;
}

.au-seq-hint {
  margin-top: 10px;
  font-size: 11px;
  color: var(--st-muted);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

/* ── Responsive Stacking ── */
@media (max-width: 960px) {
  .au-root {
    overflow: visible;
    height: auto;
  }
  .au-workspace {
    flex-direction: column;
    overflow: visible;
    height: auto;
  }
  .au-main-col {
    flex: 0 0 auto;
    width: 100%;
    min-height: 440px;
    overflow: visible;
  }
  .au-workspace > .st-sidebar,
  .au-workspace > .st-sidebar.st-sidebar-wide,
  .au-workspace > .st-sidebar.st-sidebar-narrow {
    width: 100%;
    max-width: none;
    flex: 0 0 auto;
    border-left: 0;
    border-top: 1px solid var(--st-line);
    max-height: none;
    overflow: visible;
  }
  .au-stage-wrap {
    min-height: 300px;
  }
}
`;

export const STUDIO_AUDIO_CLIENT_SCRIPT: string = String.raw`(function () {
  'use strict';

  var API = window.STUDIO_API || {
    toast: function () {},
    fmtTime: function (sec, showMs) {
      var n = Number(sec);
      if (!isFinite(n) || n < 0) n = 0;
      var m = Math.floor(n / 60);
      var s = Math.floor(n % 60);
      var cs = Math.floor((n * 100) % 100);
      var p = function (v) { return v < 10 ? '0' + v : String(v); };
      return showMs ? p(m) + ':' + p(s) + '.' + p(cs) : p(m) + ':' + p(s);
    },
    fmtBytes: function (b) {
      var n = Number(b) || 0;
      if (n < 1024) return n + ' B';
      if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
      return (n / 1048576).toFixed(2) + ' MB';
    },
    downloadBlob: function (blob, filename) {
      var u = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = u;
      a.download = filename || 'studio-audio.wav';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { a.remove(); URL.revokeObjectURL(u); }, 1500);
    },
    progress: { show: function () {}, update: function () {}, hide: function () {} }
  };

  function byId(id) { return document.getElementById(id); }

  function svgIco(path, sz) {
    var s = sz || 13;
    return '<svg class="st-ico" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + '</svg>';
  }
  var ICO = {
    play: svgIco('<polygon points="6,4 20,12 6,20" fill="currentColor" stroke="none"/>', 12),
    pause: svgIco('<rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/>', 12),
    stop: svgIco('<rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor" stroke="none"/>', 11),
    mic: svgIco('<rect x="9" y="2" width="6" height="11" rx="3"/><path d="M5 10a7 7 0 0 0 14 0"/><path d="M12 17v4"/><path d="M8 21h8"/>', 13),
    vol: svgIco('<polygon points="11,5 6,9 2,9 2,15 6,15 11,19"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/>', 13),
    mute: svgIco('<polygon points="11,5 6,9 2,9 2,15 6,15 11,19"/><path d="M22 9l-6 6"/><path d="M16 9l6 6"/>', 13),
    undo: svgIco('<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>', 13),
    redo: svgIco('<path d="M15 14l5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>', 13),
    clock: svgIco('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>', 13),
    download: svgIco('<path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M4 19h16"/>', 13)
  };

  function slugifyTrackName(raw) {
    var s = String(raw || '').trim();
    if (!s || s === 'Нет трека') return 'studio-audio';
    s = s.replace(/\.[a-z0-9]{2,5}$/i, '');
    s = s.toLowerCase()
      .replace(/[^a-z0-9а-яё_-]+/gi, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
    return (s || 'studio-audio').slice(0, 48);
  }

  function buildExportFilename(ext, extraSuffix) {
    var slug = slugifyTrackName(editor.trackName);
    var presetTag = (editor.activePreset && editor.activePreset !== 'original')
      ? ('-' + editor.activePreset)
      : '';
    var suf = extraSuffix ? ('-' + extraSuffix) : '';
    return slug + presetTag + suf + '.' + (ext || 'wav');
  }

  function detectDiscordOpusMime() {
    var candidates = [
      'audio/ogg;codecs=opus',
      'audio/ogg',
      'audio/webm;codecs=opus',
      'audio/webm'
    ];
    if (typeof MediaRecorder !== 'undefined' && typeof MediaRecorder.isTypeSupported === 'function') {
      for (var i = 0; i < candidates.length; i++) {
        if (MediaRecorder.isTypeSupported(candidates[i])) {
          var m = candidates[i];
          var isOgg = m.indexOf('ogg') >= 0;
          return { mime: m, ext: isOgg ? 'ogg' : 'webm', isOgg: isOgg };
        }
      }
    }
    return { mime: '', ext: 'wav', isOgg: false };
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function fmtTimeMs(sec) {
    var n = Number(sec);
    if (!isFinite(n) || n < 0) n = 0;
    var totalMs = Math.round(n * 1000);
    var mins = Math.floor(totalMs / 60000);
    var secs = Math.floor((totalMs % 60000) / 1000);
    var ms = totalMs % 1000;
    var p2 = function (x) { return x < 10 ? '0' + x : String(x); };
    var p3 = function (x) { return x < 10 ? '00' + x : x < 100 ? '0' + x : String(x); };
    return p2(mins) + ':' + p2(secs) + '.' + p3(ms);
  }

  function sliderToLpfHz(pos) {
    var t = clamp(Number(pos) / 100, 0, 1);
    return Math.round(320 * Math.pow(20000 / 320, t));
  }

  function lpfHzToSlider(hz) {
    var f = clamp(Number(hz), 320, 20000);
    return Math.round(100 * Math.log(f / 320) / Math.log(20000 / 320));
  }

  function fmtHz(hz) {
    if (hz >= 19500) return 'Выкл (20 kHz)';
    if (hz >= 1000) return (hz / 1000).toFixed(1) + ' kHz';
    return Math.round(hz) + ' Hz';
  }

  // ── Shared WebAudio Engine Core ───────────────────────────────────────────────
  var audioCtx = null;
  var masterOutGain = null;
  var masterMuted = false;
  var cachedHallIr = null;
  var noiseBufCache = typeof WeakMap === 'function' ? new WeakMap() : null;
  var distCurveCache = {};
  var activeTab = 'editor';

  function getOfflineAudioCtor() {
    return window.OfflineAudioContext || window.webkitOfflineAudioContext;
  }

  function createSafePanner(ctx, panVal) {
    if (typeof ctx.createStereoPanner === 'function') {
      var p = ctx.createStereoPanner();
      p.pan.value = clamp(panVal, -1, 1);
      return p;
    }
    return ctx.createGain();
  }

  function ensureAudioCtx() {
    if (!audioCtx) {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) {
        API.toast('Web Audio API не поддерживается в этом браузере', 'err');
        return null;
      }
      audioCtx = new Ctx();
      masterOutGain = audioCtx.createGain();
      masterOutGain.gain.value = masterMuted ? 0 : 1;
      masterOutGain.connect(audioCtx.destination);
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(function () {});
    }
    return audioCtx;
  }

  // Deterministic seeded PRNG so live & offline Hall Reverb Impulse Responses match 100%
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function createHallImpulse(ctx, seconds, decay) {
    var sr = ctx.sampleRate;
    var len = Math.max(1, Math.floor(sr * (seconds || 2.5)));
    var buf = ctx.createBuffer(2, len, sr);
    var rand = mulberry32(13379001);
    var dec = decay || 2.7;
    for (var ch = 0; ch < 2; ch++) {
      var data = buf.getChannelData(ch);
      var lp = 0;
      for (var i = 0; i < len; i++) {
        var t = i / len;
        var white = rand() * 2 - 1;
        // Progressive high-frequency air damping across hall tail
        var alpha = 0.25 + 0.55 * (1 - t);
        lp += alpha * (white - lp);
        var env = Math.pow(1 - t, dec);
        // Subtle early reflections
        var early = 0;
        if (i === Math.floor(sr * (0.017 + ch * 0.004))) early = 0.52;
        else if (i === Math.floor(sr * (0.031 + ch * 0.005))) early = 0.36;
        else if (i === Math.floor(sr * (0.053 + ch * 0.003))) early = 0.24;
        data[i] = lp * env * 0.72 + early;
      }
    }
    return buf;
  }

  function getLiveHallIr(ctx) {
    if (!cachedHallIr || cachedHallIr.sampleRate !== ctx.sampleRate) {
      cachedHallIr = createHallImpulse(ctx, 2.5, 2.7);
    }
    return cachedHallIr;
  }

  function createNoiseBuffer(ctx) {
    if (noiseBufCache && noiseBufCache.has(ctx)) {
      return noiseBufCache.get(ctx);
    }
    var len = Math.floor(ctx.sampleRate * 1.0);
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var ch = buf.getChannelData(0);
    var rand = mulberry32(424242);
    for (var i = 0; i < len; i++) {
      ch[i] = rand() * 2 - 1;
    }
    if (noiseBufCache) noiseBufCache.set(ctx, buf);
    return buf;
  }

  function makeDistortionCurve(amount) {
    var k = typeof amount === 'number' ? amount : 18;
    if (distCurveCache[k]) return distCurveCache[k];
    var n = 256;
    var curve = new Float32Array(n);
    for (var i = 0; i < n; i++) {
      var x = (i * 2) / n - 1;
      curve[i] = ((3 + k) * x * 20 * (Math.PI / 180)) / (Math.PI + k * Math.abs(x));
    }
    distCurveCache[k] = curve;
    return curve;
  }

  // Convert any decoded AudioBuffer into consistent 2-channel stereo AudioBuffer
  function normalizeToStereoBuffer(ctx, src) {
    var len = src.length;
    var sr = src.sampleRate;
    var out = ctx.createBuffer(2, len, sr);
    var lSrc = src.getChannelData(0);
    var rSrc = src.numberOfChannels > 1 ? src.getChannelData(1) : lSrc;
    out.getChannelData(0).set(lSrc);
    out.getChannelData(1).set(rSrc);
    return out;
  }

  // Pure-JS 16-bit PCM Stereo WAV Encoder
  function encodeWav16Bit(audioBuffer) {
    var numCh = Math.min(2, audioBuffer.numberOfChannels || 1);
    var sr = audioBuffer.sampleRate;
    var len = audioBuffer.length;
    var bytesPerSample = 2;
    var blockAlign = numCh * bytesPerSample;
    var dataSize = len * blockAlign;
    var arrayBuf = new ArrayBuffer(44 + dataSize);
    var view = new DataView(arrayBuf);

    function writeStr(off, s) {
      for (var i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
    }
    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, numCh, true);
    view.setUint32(24, sr, true);
    view.setUint32(28, sr * blockAlign, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, dataSize, true);

    var chData = [];
    for (var c = 0; c < numCh; c++) chData.push(audioBuffer.getChannelData(c));
    var offset = 44;
    for (var i = 0; i < len; i++) {
      for (var ch = 0; ch < numCh; ch++) {
        var sample = chData[ch][i];
        if (sample > 1) sample = 1;
        else if (sample < -1) sample = -1;
        view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
        offset += 2;
      }
    }
    return new Blob([arrayBuf], { type: 'audio/wav' });
  }

  // ═════════════════════════════════════════════════════════════════════════════
  // TAB 1 — WAVEFORM AUDIO EDITOR (AUDACITY WEB)
  // ═════════════════════════════════════════════════════════════════════════════
  var MAX_UNDO = 15;
  var PEAK_BLOCK = 256;

  var editor = {
    buffer: null,
    trackName: 'Нет трека',
    peaks: null, // { block, count, minL, maxL, minR, maxR }
    playhead: 0,
    selStart: 0,
    selEnd: 0,
    zoom: 1,
    scrollFrac: 0,
    loop: false,
    isPlaying: false,
    playNode: null,
    fxNodes: null,
    anchorBufTime: 0,
    anchorWallTime: 0,
    activeSpeed: 1,
    loopBounds: null,
    vuLeft: null,
    vuRight: null,
    vuPeakHoldL: 0,
    vuPeakHoldR: 0,
    vuClipTimer: 0,
    undoStack: [],
    redoStack: [],
    isRecording: false,
    recMediaRecorder: null,
    recStream: null,
    recSourceNode: null,
    recAnalyser: null,
    recChunks: [],
    recStartMs: 0,
    fx: {
      speed: 1.0,
      volume: 100,
      bass: 0,
      mid: 0,
      treble: 0,
      reverb: 0,
      lpfHz: 20000
    },
    activePreset: 'original',
    denoise: {
      intensity: 'medium',
      hpf80: true,
      customProfile: null,
      busy: false
    }
  };

  var FX_PRESETS = {
    original:  { label: 'Оригинал',        speed: 1.00, volume: 100, bass: 0,  mid: 0,  treble: 0,   reverb: 0,  lpfHz: 20000 },
    slowed:    { label: 'Slowed + Reverb', speed: 0.82, volume: 106, bass: 4,  mid: -1, treble: -2,  reverb: 52, lpfHz: 11500 },
    nightcore: { label: 'Nightcore',       speed: 1.28, volume: 105, bass: 3,  mid: 1,  treble: 4,   reverb: 12, lpfHz: 20000 },
    bass:      { label: 'Bass Boosted',    speed: 1.00, volume: 125, bass: 12, mid: -2, treble: 1,   reverb: 4,  lpfHz: 20000 },
    lofi:      { label: 'Lo-Fi Radio',     speed: 0.94, volume: 102, bass: -5, mid: 5,  treble: -10, reverb: 24, lpfHz: 3100 },
    villain:   { label: 'Бас злодея',      speed: 0.72, volume: 118, bass: 10, mid: -3, treble: -5,  reverb: 38, lpfHz: 8500 },
    chipmunk:  { label: 'Бурундук',        speed: 1.45, volume: 106, bass: -4, mid: 3,  treble: 5,   reverb: 8,  lpfHz: 20000 },
    broadcast: { label: 'Голос / Студия',  speed: 1.00, volume: 114, bass: -3, mid: 4,  treble: 3,   reverb: 6,  lpfHz: 15500 }
  };

  // DOM refs (Editor)
  var paneEditor = byId('auPaneEditor');
  var paneSeq = byId('auPaneSeq');
  var tabEditorBtn = byId('auTabEditor');
  var tabSeqBtn = byId('auTabSeq');
  var fileInput = byId('auFileInput');
  var appendInput = byId('auAppendInput');
  var stageWrap = byId('auStageWrap');
  var emptyOverlay = byId('auEmptyOverlay');
  var dropzoneEl = byId('auDropzone');
  var waveBox = byId('auWaveBox');
  var waveCanvas = byId('auWaveCanvas');
  var vuCanvas = byId('auVuCanvas');
  var vuClipEl = byId('auVuClip');
  var seqVuCanvas = byId('auSeqVuCanvas');
  var selPill = byId('auSelPill');
  var tcCurEl = byId('auTcCur');
  var tcDurEl = byId('auTcDur');
  var zoomValEl = byId('auZoomVal');
  var scrollRange = byId('auScrollRange');
  var playBtn = byId('auPlayBtn');
  var loopBtn = byId('auLoopBtn');
  var recBtn = byId('auRecBtn');
  var recPill = byId('auRecPill');
  var recTimerEl = byId('auRecTimer');
  var undoBtn = byId('auUndoBtn');
  var redoBtn = byId('auRedoBtn');
  var trackBadgeEl = byId('auTrackBadge');
  var statusLeftEl = byId('auStatusLeft');
  var statusRightEl = byId('auStatusRight');
  var exportMetaEl = byId('auExportMeta');
  var exportSelOnlyEl = byId('auExportSelOnly');
  var masterMuteBtn = byId('auMasterMuteBtn');
  var topExportWavBtn = byId('auTopExportWavBtn');
  var discordFormatNoteEl = byId('auDiscordFormatNote');
  var exportOpusBtn = byId('auExportOpusBtn');
  var denoiseHpfEl = byId('auDenoiseHpf');
  var denoiseProfileBarEl = byId('auDenoiseProfileBar');
  var denoiseProfileTextEl = byId('auDenoiseProfileText');
  var denoiseResetProfileBtn = byId('auDenoiseResetProfileBtn');

  function hasSelection() {
    return !!(editor.buffer && Math.abs(editor.selEnd - editor.selStart) > 0.01);
  }

  function getSelectionBounds() {
    if (!editor.buffer) return { start: 0, end: 0 };
    var a = clamp(Math.min(editor.selStart, editor.selEnd), 0, editor.buffer.duration);
    var b = clamp(Math.max(editor.selStart, editor.selEnd), 0, editor.buffer.duration);
    return { start: a, end: b };
  }

  function buildPeaks(buf) {
    if (!buf) return null;
    var len = buf.length;
    var count = Math.max(1, Math.ceil(len / PEAK_BLOCK));
    var minL = new Float32Array(count);
    var maxL = new Float32Array(count);
    var minR = new Float32Array(count);
    var maxR = new Float32Array(count);
    var chL = buf.getChannelData(0);
    var chR = buf.numberOfChannels > 1 ? buf.getChannelData(1) : chL;
    for (var b = 0; b < count; b++) {
      var s0 = b * PEAK_BLOCK;
      var s1 = Math.min(len, s0 + PEAK_BLOCK);
      var mnL = 1, mxL = -1, mnR = 1, mxR = -1;
      for (var i = s0; i < s1; i++) {
        var vl = chL[i];
        var vr = chR[i];
        if (vl < mnL) mnL = vl;
        if (vl > mxL) mxL = vl;
        if (vr < mnR) mnR = vr;
        if (vr > mxR) mxR = vr;
      }
      minL[b] = mnL; maxL[b] = mxL;
      minR[b] = mnR; maxR[b] = mxR;
    }
    return { block: PEAK_BLOCK, count: count, minL: minL, maxL: maxL, minR: minR, maxR: maxR };
  }

  function pushUndo(label) {
    if (!editor.buffer) return;
    editor.undoStack.push({
      buffer: editor.buffer,
      selStart: editor.selStart,
      selEnd: editor.selEnd,
      playhead: editor.playhead,
      trackName: editor.trackName,
      label: label || 'Правка'
    });
    if (editor.undoStack.length > MAX_UNDO) {
      editor.undoStack.shift();
    }
    editor.redoStack.length = 0;
    updateUndoButtons();
  }

  function updateUndoButtons() {
    if (undoBtn) {
      undoBtn.disabled = editor.undoStack.length === 0;
      undoBtn.innerHTML = ICO.undo + (editor.undoStack.length ? ('<span>' + editor.undoStack.length + '</span>') : '');
    }
    if (redoBtn) {
      redoBtn.disabled = editor.redoStack.length === 0;
      redoBtn.innerHTML = ICO.redo + (editor.redoStack.length ? ('<span>' + editor.redoStack.length + '</span>') : '');
    }
    updateStatusBar();
  }

  function doUndo() {
    if (!editor.undoStack.length) return;
    stopEditorPlayback();
    var prev = editor.undoStack.pop();
    if (editor.buffer) {
      editor.redoStack.push({
        buffer: editor.buffer,
        selStart: editor.selStart,
        selEnd: editor.selEnd,
        playhead: editor.playhead,
        trackName: editor.trackName,
        label: prev.label
      });
    }
    editor.buffer = prev.buffer;
    editor.selStart = prev.selStart;
    editor.selEnd = prev.selEnd;
    editor.playhead = prev.playhead;
    editor.trackName = prev.trackName;
    editor.peaks = buildPeaks(editor.buffer);
    refreshEditorUI();
    updateUndoButtons();
    API.toast('Отменено: ' + prev.label, 'ok');
  }

  function doRedo() {
    if (!editor.redoStack.length) return;
    stopEditorPlayback();
    var next = editor.redoStack.pop();
    if (editor.buffer) {
      editor.undoStack.push({
        buffer: editor.buffer,
        selStart: editor.selStart,
        selEnd: editor.selEnd,
        playhead: editor.playhead,
        trackName: editor.trackName,
        label: next.label
      });
    }
    editor.buffer = next.buffer;
    editor.selStart = next.selStart;
    editor.selEnd = next.selEnd;
    editor.playhead = next.playhead;
    editor.trackName = next.trackName;
    editor.peaks = buildPeaks(editor.buffer);
    refreshEditorUI();
    updateUndoButtons();
    API.toast('Повторено: ' + next.label, 'ok');
  }

  function setBuffer(buf, name, undoLabel) {
    stopEditorPlayback();
    if (editor.buffer && undoLabel) {
      pushUndo(undoLabel);
    }
    editor.buffer = buf;
    if (name) editor.trackName = name;
    editor.peaks = buildPeaks(buf);
    editor.playhead = 0;
    editor.selStart = 0;
    editor.selEnd = 0;
    editor.zoom = 1;
    editor.scrollFrac = 0;
    if (scrollRange) scrollRange.value = '0';
    refreshEditorUI();
    updateUndoButtons();
  }

  function updateStatusBar() {
    if (!statusLeftEl || !statusRightEl) return;
    if (activeTab === 'editor') {
      if (editor.buffer) {
        var srKhz = (editor.buffer.sampleRate / 1000).toFixed(1);
        statusLeftEl.textContent =
          editor.trackName + ' · ' + srKhz + ' kHz · Stereo · ' +
          fmtTimeMs(editor.buffer.duration) + ' · Undo ' + editor.undoStack.length + '/' + MAX_UNDO;
      } else {
        statusLeftEl.textContent = 'Волновой редактор · Перетащите аудио/видео, запишите микрофон или создайте сэмпл';
      }
      statusRightEl.textContent = 'Space: Старт/Пауза · L: Цикл · R: Микрофон · Ctrl+Z: Отмена · DblClick: Сброс слайдера';
    } else {
      statusLeftEl.textContent =
        'Битмейкер · ' + seq.bpm + ' BPM · Swing ' + seq.swing + '% · 8 каналов · 16 шагов · Lookahead 0ms';
      statusRightEl.textContent = 'ЛКМ: Шаг · ПКМ / Shift+клик: Акцент · Колесо / Alt+клик: Нота · Space: Старт/Стоп';
    }
  }

  function updateExportMeta() {
    if (!exportMetaEl) return;
    if (!editor.buffer) {
      exportMetaEl.textContent = 'Загрузите аудио для расчёта длительности и размера WAV / Discord Soundboard.';
      return;
    }
    var useSel = !!(exportSelOnlyEl && exportSelOnlyEl.checked && hasSelection());
    var b = getSelectionBounds();
    var srcDur = useSel ? (b.end - b.start) : editor.buffer.duration;
    var outDur = (srcDur / editor.fx.speed) + (editor.fx.reverb > 0 ? 1.85 : 0.04);
    var wavBytes = 44 + Math.ceil(outDur * editor.buffer.sampleRate) * 4;
    var mono22kBytes = 44 + Math.ceil(Math.min(outDur, 5.0) * 22050) * 2;
    var fname = buildExportFilename('wav');
    exportMetaEl.innerHTML =
      'Файл: <strong style="color:#f1f3f7">' + (API.esc ? API.esc(fname) : fname) + '</strong><br>' +
      'С FX: <strong style="color:#f1f3f7">' + outDur.toFixed(2) + ' с</strong> (' + editor.fx.speed.toFixed(2) + 'x) · WAV: ~' + API.fmtBytes(wavBytes) + '<br>' +
      'Discord 5с Mono WAV (22 kHz): ~' + API.fmtBytes(mono22kBytes);
  }

  function syncTopExportButton() {
    if (!topExportWavBtn) return;
    if (activeTab === 'sequencer') {
      topExportWavBtn.disabled = false;
      topExportWavBtn.title = 'Офлайн-рендер 4 тактов бита в 16-bit Stereo WAV';
      topExportWavBtn.innerHTML = ICO.download + '<span>Экспорт бита WAV</span>';
    } else {
      topExportWavBtn.disabled = !editor.buffer;
      topExportWavBtn.title = 'Офлайн-рендер трека с FX в 16-bit Stereo WAV';
      topExportWavBtn.innerHTML = ICO.download + '<span>Экспорт WAV</span>';
    }
  }

  function refreshEditorUI() {
    var hasBuf = !!editor.buffer;
    if (emptyOverlay) emptyOverlay.classList.toggle('au-hidden', hasBuf);
    if (tcDurEl) tcDurEl.textContent = fmtTimeMs(hasBuf ? editor.buffer.duration : 0);
    if (tcCurEl) tcCurEl.textContent = fmtTimeMs(editor.playhead);
    if (trackBadgeEl) {
      trackBadgeEl.textContent = hasBuf
        ? (editor.trackName + ' · ' + (editor.buffer.sampleRate / 1000).toFixed(1) + 'kHz')
        : 'Нет файла';
    }
    if (zoomValEl) zoomValEl.textContent = editor.zoom.toFixed(editor.zoom % 1 === 0 ? 0 : 1) + 'x';
    if (scrollRange) {
      scrollRange.disabled = !hasBuf || editor.zoom <= 1.001;
      scrollRange.value = String(Math.round(editor.scrollFrac * 1000));
    }
    if (selPill) {
      if (hasSelection()) {
        var b = getSelectionBounds();
        selPill.classList.remove('au-hidden');
        selPill.textContent = 'Выделение: ' + fmtTimeMs(b.start) + ' → ' + fmtTimeMs(b.end) + ' (' + (b.end - b.start).toFixed(3) + ' с)';
      } else {
        selPill.classList.add('au-hidden');
      }
    }
    var editBtns = document.querySelectorAll('[data-au-needs-buf]');
    for (var i = 0; i < editBtns.length; i++) {
      editBtns[i].disabled = !hasBuf;
    }
    syncTopExportButton();
    updateExportMeta();
    updateStatusBar();
    drawWaveform();
  }

  // ── Shared DSP FX Chain (Live + Offline 100% Identical) ───────────────────────
  function buildFxGraph(ctx, sourceNode, destNode, fx, irBuffer) {
    var lowEq = ctx.createBiquadFilter();
    lowEq.type = 'lowshelf';
    lowEq.frequency.value = 100;
    lowEq.gain.value = fx.bass;

    var midEq = ctx.createBiquadFilter();
    midEq.type = 'peaking';
    midEq.frequency.value = 1000;
    midEq.Q.value = 1.1;
    midEq.gain.value = fx.mid;

    var highEq = ctx.createBiquadFilter();
    highEq.type = 'highshelf';
    highEq.frequency.value = 8000;
    highEq.gain.value = fx.treble;

    var lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.value = clamp(fx.lpfHz, 320, 20000);
    lpf.Q.value = fx.lpfHz < 18000 ? 1.35 : 0.707;

    var wetFrac = clamp(fx.reverb / 100, 0, 1);
    var dryGain = ctx.createGain();
    var wetGain = ctx.createGain();
    dryGain.gain.value = Math.cos(wetFrac * Math.PI * 0.5);
    wetGain.gain.value = Math.sin(wetFrac * Math.PI * 0.5) * 1.15;

    var convolver = ctx.createConvolver();
    convolver.buffer = irBuffer;

    var sumGain = ctx.createGain();
    sumGain.gain.value = clamp(fx.volume / 100, 0, 2.5);

    // Gentle transparent mastering limiter so +12 dB Bass Boost stays punchy without ugly harsh clipping
    var limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -1.5;
    limiter.knee.value = 6;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.12;

    sourceNode.connect(lowEq);
    lowEq.connect(midEq);
    midEq.connect(highEq);
    highEq.connect(lpf);

    lpf.connect(dryGain);
    dryGain.connect(sumGain);

    lpf.connect(convolver);
    convolver.connect(wetGain);
    wetGain.connect(sumGain);

    sumGain.connect(limiter);
    limiter.connect(destNode);

    return {
      lowEq: lowEq,
      midEq: midEq,
      highEq: highEq,
      lpf: lpf,
      dryGain: dryGain,
      wetGain: wetGain,
      sumGain: sumGain,
      limiter: limiter
    };
  }

  function applyLiveFxUpdate() {
    updateExportMeta();
    if (!editor.isPlaying || !editor.fxNodes || !audioCtx) return;
    var now = audioCtx.currentTime;
    var n = editor.fxNodes;
    n.lowEq.gain.setTargetAtTime(editor.fx.bass, now, 0.02);
    n.midEq.gain.setTargetAtTime(editor.fx.mid, now, 0.02);
    n.highEq.gain.setTargetAtTime(editor.fx.treble, now, 0.02);
    n.lpf.frequency.setTargetAtTime(clamp(editor.fx.lpfHz, 320, 20000), now, 0.02);
    n.lpf.Q.setTargetAtTime(editor.fx.lpfHz < 18000 ? 1.35 : 0.707, now, 0.02);
    var wetFrac = clamp(editor.fx.reverb / 100, 0, 1);
    n.dryGain.gain.setTargetAtTime(Math.cos(wetFrac * Math.PI * 0.5), now, 0.02);
    n.wetGain.gain.setTargetAtTime(Math.sin(wetFrac * Math.PI * 0.5) * 1.15, now, 0.02);
    n.sumGain.gain.setTargetAtTime(clamp(editor.fx.volume / 100, 0, 2.5), now, 0.02);

    if (editor.playNode && Math.abs(editor.activeSpeed - editor.fx.speed) > 0.0001) {
      editor.anchorBufTime = getLivePlayhead();
      editor.anchorWallTime = now;
      editor.activeSpeed = editor.fx.speed;
      editor.playNode.playbackRate.setTargetAtTime(editor.activeSpeed, now, 0.015);
    }
  }

  function getLivePlayhead() {
    if (!editor.buffer) return 0;
    if (!editor.isPlaying || !audioCtx) return clamp(editor.playhead, 0, editor.buffer.duration);
    var elapsedBuf = (audioCtx.currentTime - editor.anchorWallTime) * editor.activeSpeed;
    var pos = editor.anchorBufTime + elapsedBuf;
    if (editor.loop && editor.loopBounds) {
      var ls = editor.loopBounds.start;
      var le = editor.loopBounds.end;
      var len = Math.max(0.01, le - ls);
      if (pos >= ls) {
        pos = ls + (((pos - ls) % len) + len) % len;
      }
    }
    return clamp(pos, 0, editor.buffer.duration);
  }

  function stopEditorPlayback() {
    if (editor.isPlaying) {
      editor.playhead = getLivePlayhead();
    }
    editor.isPlaying = false;
    if (editor.playNode) {
      try { editor.playNode.onended = null; editor.playNode.stop(); } catch (e) {}
      try { editor.playNode.disconnect(); } catch (e) {}
      editor.playNode = null;
    }
    if (editor.fxNodes) {
      try { editor.fxNodes.limiter.disconnect(); } catch (e) {}
      editor.fxNodes = null;
    }
    if (playBtn) {
      playBtn.innerHTML = ICO.play + '<span>Играть</span>';
      playBtn.classList.remove('active');
    }
  }

  function startEditorPlayback(fromSec) {
    if (!editor.buffer) {
      API.toast('Сначала загрузите аудио или нажмите «Тестовый сэмпл»', 'warn');
      return;
    }
    if (seq.isPlaying) stopSequencer();
    var ctx = ensureAudioCtx();
    if (!ctx) return;

    stopEditorPlayback();

    var dur = editor.buffer.duration;
    var hasSel = hasSelection();
    var b = getSelectionBounds();
    var startPos = typeof fromSec === 'number' ? clamp(fromSec, 0, dur) : editor.playhead;

    if (hasSel) {
      if (startPos < b.start || startPos >= b.end - 0.005) {
        startPos = b.start;
      }
    } else if (startPos >= dur - 0.01) {
      startPos = 0;
    }

    var src = ctx.createBufferSource();
    src.buffer = editor.buffer;
    src.playbackRate.value = editor.fx.speed;

    var splitter = ctx.createChannelSplitter(2);
    var anL = ctx.createAnalyser();
    var anR = ctx.createAnalyser();
    anL.fftSize = 512;
    anR.fftSize = 512;
    anL.smoothingTimeConstant = 0.65;
    anR.smoothingTimeConstant = 0.65;
    splitter.connect(anL, 0);
    splitter.connect(anR, 1);

    var postTap = ctx.createGain();
    postTap.connect(masterOutGain);
    postTap.connect(splitter);

    var fxNodes = buildFxGraph(ctx, src, postTap, editor.fx, getLiveHallIr(ctx));

    editor.vuLeft = anL;
    editor.vuRight = anR;
    editor.playNode = src;
    editor.fxNodes = fxNodes;
    editor.activeSpeed = editor.fx.speed;
    editor.anchorBufTime = startPos;
    editor.anchorWallTime = ctx.currentTime;
    editor.isPlaying = true;

    if (editor.loop) {
      var ls = hasSel ? b.start : 0;
      var le = hasSel ? b.end : dur;
      src.loop = true;
      src.loopStart = ls;
      src.loopEnd = le;
      editor.loopBounds = { start: ls, end: le };
      src.start(0, startPos);
    } else {
      editor.loopBounds = null;
      var targetEnd = hasSel ? b.end : dur;
      var playLen = Math.max(0.01, (targetEnd - startPos) / Math.max(0.25, editor.fx.speed));
      src.start(0, startPos, playLen);
      src.onended = function () {
        if (editor.playNode !== src) return;
        editor.isPlaying = false;
        editor.playNode = null;
        editor.playhead = hasSel ? b.start : 0;
        if (playBtn) {
          playBtn.innerHTML = ICO.play + '<span>Играть</span>';
          playBtn.classList.remove('active');
        }
        if (tcCurEl) tcCurEl.textContent = fmtTimeMs(editor.playhead);
        drawWaveform();
      };
    }

    if (playBtn) {
      playBtn.innerHTML = ICO.pause + '<span>Пауза</span>';
      playBtn.classList.add('active');
    }
  }

  function toggleEditorPlay() {
    if (editor.isPlaying) {
      stopEditorPlayback();
      if (tcCurEl) tcCurEl.textContent = fmtTimeMs(editor.playhead);
      drawWaveform();
    } else {
      startEditorPlayback();
    }
  }

  // ── Waveform Viewport Helpers & Canvas Renderer ───────────────────────────────
  function getViewRange() {
    if (!editor.buffer) return { start: 0, end: 1, span: 1 };
    var dur = editor.buffer.duration;
    var span = dur / editor.zoom;
    var maxStart = Math.max(0, dur - span);
    var start = clamp(editor.scrollFrac * maxStart, 0, maxStart);
    return { start: start, end: start + span, span: span };
  }

  function timeToX(sec, width) {
    var v = getViewRange();
    return ((sec - v.start) / v.span) * width;
  }

  function xToTime(px, width) {
    if (!editor.buffer || width <= 0) return 0;
    var v = getViewRange();
    return clamp(v.start + (px / width) * v.span, 0, editor.buffer.duration);
  }

  function setZoom(nextZoom, anchorSec) {
    if (!editor.buffer) return;
    var dur = editor.buffer.duration;
    var clamped = clamp(nextZoom, 1, 16);
    var center = typeof anchorSec === 'number' ? anchorSec : editor.playhead;
    editor.zoom = clamped;
    var span = dur / editor.zoom;
    var maxStart = Math.max(0, dur - span);
    if (maxStart <= 0) {
      editor.scrollFrac = 0;
    } else {
      var desiredStart = clamp(center - span * 0.5, 0, maxStart);
      editor.scrollFrac = desiredStart / maxStart;
    }
    if (zoomValEl) zoomValEl.textContent = clamped.toFixed(clamped % 1 === 0 ? 0 : 1) + 'x';
    if (scrollRange) {
      scrollRange.disabled = clamped <= 1.001;
      scrollRange.value = String(Math.round(editor.scrollFrac * 1000));
    }
    drawWaveform();
  }

  function drawWaveform() {
    if (!waveCanvas || !waveBox) return;
    var rect = waveBox.getBoundingClientRect();
    var w = Math.max(200, Math.floor(rect.width));
    var h = Math.max(160, Math.floor(rect.height));
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (waveCanvas.width !== Math.floor(w * dpr) || waveCanvas.height !== Math.floor(h * dpr)) {
      waveCanvas.width = Math.floor(w * dpr);
      waveCanvas.height = Math.floor(h * dpr);
    }
    var g = waveCanvas.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);

    var rulerH = 24;
    var bodyH = h - rulerH;
    var laneH = bodyH * 0.5;
    var midL = rulerH + laneH * 0.5;
    var midR = rulerH + laneH + laneH * 0.5;

    // Background
    g.fillStyle = '#090b10';
    g.fillRect(0, 0, w, h);

    // Ruler strip
    g.fillStyle = '#11141c';
    g.fillRect(0, 0, w, rulerH);
    g.strokeStyle = 'rgba(255,255,255,0.09)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(0, rulerH + 0.5);
    g.lineTo(w, rulerH + 0.5);
    g.moveTo(0, rulerH + laneH + 0.5);
    g.lineTo(w, rulerH + laneH + 0.5);
    g.stroke();

    // Subtle -6dB guides
    g.strokeStyle = 'rgba(255,255,255,0.03)';
    g.setLineDash([3, 4]);
    g.beginPath();
    g.moveTo(0, midL - laneH * 0.24); g.lineTo(w, midL - laneH * 0.24);
    g.moveTo(0, midL + laneH * 0.24); g.lineTo(w, midL + laneH * 0.24);
    g.moveTo(0, midR - laneH * 0.24); g.lineTo(w, midR - laneH * 0.24);
    g.moveTo(0, midR + laneH * 0.24); g.lineTo(w, midR + laneH * 0.24);
    g.stroke();
    g.setLineDash([]);

    // L / R channel labels
    g.font = '700 10px "JetBrains Mono", monospace';
    g.fillStyle = 'rgba(52, 211, 153, 0.85)';
    g.fillText('L', 8, rulerH + 14);
    g.fillStyle = 'rgba(251, 191, 36, 0.85)';
    g.fillText('R', 8, rulerH + laneH + 14);

    if (!editor.buffer || !editor.peaks) {
      g.strokeStyle = 'rgba(255,255,255,0.12)';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(0, Math.floor(midL) + 0.5); g.lineTo(w, Math.floor(midL) + 0.5);
      g.moveTo(0, Math.floor(midR) + 0.5); g.lineTo(w, Math.floor(midR) + 0.5);
      g.stroke();
      return;
    }

    var buf = editor.buffer;
    var dur = buf.duration;
    var v = getViewRange();

    // Time ruler ticks
    var niceSteps = [0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 15, 30, 60, 120];
    var targetPx = 88;
    var rawStep = (v.span / w) * targetPx;
    var tickStep = niceSteps[niceSteps.length - 1];
    for (var sIdx = 0; sIdx < niceSteps.length; sIdx++) {
      if (niceSteps[sIdx] >= rawStep) { tickStep = niceSteps[sIdx]; break; }
    }
    var firstTick = Math.ceil(v.start / tickStep) * tickStep;
    g.font = '500 10px "JetBrains Mono", monospace';
    for (var t = firstTick; t <= v.end + 0.0001; t += tickStep) {
      var tx = Math.round(((t - v.start) / v.span) * w) + 0.5;
      g.strokeStyle = 'rgba(255,255,255,0.12)';
      g.beginPath();
      g.moveTo(tx, rulerH - 7);
      g.lineTo(tx, rulerH);
      g.stroke();

      g.strokeStyle = 'rgba(255,255,255,0.03)';
      g.beginPath();
      g.moveTo(tx, rulerH);
      g.lineTo(tx, h);
      g.stroke();

      g.fillStyle = '#8b93a6';
      var lbl = tickStep < 1 ? t.toFixed(1) + 's' : API.fmtTime(t, false);
      g.fillText(lbl, tx + 4, 15);
    }

    // Selection Region Underlay
    if (hasSelection()) {
      var sb = getSelectionBounds();
      var sx1 = timeToX(sb.start, w);
      var sx2 = timeToX(sb.end, w);
      var rx = Math.max(0, sx1);
      var rw = Math.min(w, sx2) - rx;
      if (rw > 0) {
        g.fillStyle = 'rgba(16, 185, 129, 0.14)';
        g.fillRect(rx, rulerH, rw, bodyH);
        g.fillStyle = 'rgba(16, 185, 129, 0.22)';
        g.fillRect(rx, 0, rw, rulerH);
      }
    }

    // Stereo Waveform Peaks Rendering (Studio Emerald L + Warm Amber R)
    var sr = buf.sampleRate;
    var startSample = Math.floor(v.start * sr);
    var endSample = Math.ceil(v.end * sr);
    var samplesPerPx = (endSample - startSample) / w;
    var ampScale = laneH * 0.44;
    var chL = buf.getChannelData(0);
    var chR = buf.numberOfChannels > 1 ? buf.getChannelData(1) : chL;
    var pk = editor.peaks;

    var gradL = g.createLinearGradient(0, rulerH, 0, rulerH + laneH);
    gradL.addColorStop(0, '#059669');
    gradL.addColorStop(0.5, '#10b981');
    gradL.addColorStop(1, '#059669');

    var gradR = g.createLinearGradient(0, rulerH + laneH, 0, h);
    gradR.addColorStop(0, '#d97706');
    gradR.addColorStop(0.5, '#f59e0b');
    gradR.addColorStop(1, '#d97706');

    var useBlocks = samplesPerPx >= pk.block * 0.75;

    for (var px = 0; px < w; px++) {
      var sA = Math.max(0, Math.floor(startSample + px * samplesPerPx));
      var sB = Math.min(buf.length, Math.max(sA + 1, Math.floor(startSample + (px + 1) * samplesPerPx)));
      var mnL = 0, mxL = 0, mnR = 0, mxR = 0;

      if (useBlocks) {
        var bA = Math.floor(sA / pk.block);
        var bB = Math.min(pk.count - 1, Math.floor((sB - 1) / pk.block));
        mnL = pk.minL[bA]; mxL = pk.maxL[bA];
        mnR = pk.minR[bA]; mxR = pk.maxR[bA];
        for (var bi = bA + 1; bi <= bB; bi++) {
          if (pk.minL[bi] < mnL) mnL = pk.minL[bi];
          if (pk.maxL[bi] > mxL) mxL = pk.maxL[bi];
          if (pk.minR[bi] < mnR) mnR = pk.minR[bi];
          if (pk.maxR[bi] > mxR) mxR = pk.maxR[bi];
        }
      } else {
        mnL = chL[sA] || 0; mxL = mnL;
        mnR = chR[sA] || 0; mxR = mnR;
        var stride = Math.max(1, Math.floor((sB - sA) / 64));
        for (var si = sA + stride; si < sB; si += stride) {
          var vl = chL[si];
          var vr = chR[si];
          if (vl < mnL) mnL = vl;
          if (vl > mxL) mxL = vl;
          if (vr < mnR) mnR = vr;
          if (vr > mxR) mxR = vr;
        }
      }

      var yTopL = midL - mxL * ampScale;
      var yBotL = midL - mnL * ampScale;
      var barHL = Math.max(1.2, yBotL - yTopL);
      g.fillStyle = gradL;
      g.fillRect(px, yTopL, 1, barHL);

      var yTopR = midR - mxR * ampScale;
      var yBotR = midR - mnR * ampScale;
      var barHR = Math.max(1.2, yBotR - yTopR);
      g.fillStyle = gradR;
      g.fillRect(px, yTopR, 1, barHR);
    }

    // Crisp hairline zero-crossing center axes
    g.strokeStyle = 'rgba(255,255,255,0.16)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(0, Math.floor(midL) + 0.5); g.lineTo(w, Math.floor(midL) + 0.5);
    g.moveTo(0, Math.floor(midR) + 0.5); g.lineTo(w, Math.floor(midR) + 0.5);
    g.stroke();

    // Selection Handles Overlay
    if (hasSelection()) {
      var sb2 = getSelectionBounds();
      var hx1 = timeToX(sb2.start, w);
      var hx2 = timeToX(sb2.end, w);
      g.strokeStyle = '#34d399';
      g.lineWidth = 1.5;
      if (hx1 >= -2 && hx1 <= w + 2) {
        g.beginPath(); g.moveTo(hx1, 0); g.lineTo(hx1, h); g.stroke();
        g.fillStyle = '#10b981';
        g.fillRect(hx1 - 4, 2, 8, 12);
      }
      if (hx2 >= -2 && hx2 <= w + 2) {
        g.beginPath(); g.moveTo(hx2, 0); g.lineTo(hx2, h); g.stroke();
        g.fillStyle = '#10b981';
        g.fillRect(hx2 - 4, 2, 8, 12);
      }
    }

    // Precision Hardware Playhead
    var ph = editor.isPlaying ? getLivePlayhead() : editor.playhead;
    var phX = timeToX(ph, w);
    if (phX >= -4 && phX <= w + 4) {
      g.save();
      g.strokeStyle = '#f8fafc';
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(phX, 0);
      g.lineTo(phX, h);
      g.stroke();
      g.fillStyle = '#f59e0b';
      g.beginPath();
      g.moveTo(phX - 5, 0);
      g.lineTo(phX + 5, 0);
      g.lineTo(phX, 9);
      g.closePath();
      g.fill();
      g.restore();
    }

    // Duration watermark bottom-right
    g.fillStyle = 'rgba(148,163,184,0.55)';
    g.font = '500 10px "JetBrains Mono", monospace';
    var infoTxt = fmtTimeMs(dur) + ' · ' + (sr / 1000).toFixed(1) + 'kHz';
    var tw = g.measureText(infoTxt).width;
    g.fillText(infoTxt, w - tw - 10, h - 8);
  }

  // ── Live Stereo Peak VU Meter Renderer ────────────────────────────────────────
  var vuTimeDataL = new Uint8Array(512);
  var vuTimeDataR = new Uint8Array(512);

  function readPeakFromAnalyser(an, arr) {
    if (!an) return 0;
    an.getByteTimeDomainData(arr);
    var pk = 0;
    for (var i = 0; i < arr.length; i++) {
      var v = Math.abs((arr[i] - 128) / 128);
      if (v > pk) pk = v;
    }
    return pk;
  }

  function renderVuToCanvas(canvasEl, mL, mR, holdL, holdR) {
    if (!canvasEl) return;
    var g = canvasEl.getContext('2d');
    var w = canvasEl.width;
    var h = canvasEl.height;
    g.fillStyle = '#07090e';
    g.fillRect(0, 0, w, h);

    var segs = 24;
    var segW = (w - 4) / segs;
    var drawLane = function (val, hold, y, lh) {
      var lit = Math.round(val * segs);
      var holdSeg = Math.min(segs - 1, Math.floor(hold * segs));
      for (var i = 0; i < segs; i++) {
        var frac = i / segs;
        var col = frac > 0.86 ? '#f43f5e' : frac > 0.68 ? '#f59e0b' : '#34d399';
        g.fillStyle = i < lit ? col : 'rgba(255,255,255,0.06)';
        g.fillRect(2 + i * segW, y, Math.max(1, segW - 2), lh);
      }
      if (hold > 0.03) {
        g.fillStyle = '#ffffff';
        g.fillRect(2 + holdSeg * segW, y, Math.max(1.5, segW - 2), lh);
      }
    };

    var lh = Math.max(4, Math.floor((h - 10) / 2));
    drawLane(mL, holdL, 3, lh);
    drawLane(mR, holdR, 7 + lh, lh);
  }

  function drawVuMeter() {
    var lv = 0, rv = 0;
    if (editor.isRecording && editor.recAnalyser) {
      lv = readPeakFromAnalyser(editor.recAnalyser, vuTimeDataL);
      rv = lv;
    } else if (editor.isPlaying && editor.vuLeft && editor.vuRight) {
      lv = readPeakFromAnalyser(editor.vuLeft, vuTimeDataL);
      rv = readPeakFromAnalyser(editor.vuRight, vuTimeDataR);
    } else if (seq.isPlaying && seq.vuLeft && seq.vuRight) {
      lv = readPeakFromAnalyser(seq.vuLeft, vuTimeDataL);
      rv = readPeakFromAnalyser(seq.vuRight, vuTimeDataR);
    }

    var toMeter = function (lin) {
      if (lin <= 0.002) return 0;
      var db = 20 * Math.log10(lin);
      return clamp((db + 48) / 48, 0, 1);
    };
    var mL = toMeter(lv);
    var mR = toMeter(rv);

    editor.vuPeakHoldL = Math.max(mL, editor.vuPeakHoldL * 0.965);
    editor.vuPeakHoldR = Math.max(mR, editor.vuPeakHoldR * 0.965);

    if (lv >= 0.985 || rv >= 0.985) {
      editor.vuClipTimer = 28;
    } else if (editor.vuClipTimer > 0) {
      editor.vuClipTimer -= 1;
    }
    if (vuClipEl) vuClipEl.classList.toggle('hot', editor.vuClipTimer > 0);

    if (activeTab === 'editor') {
      renderVuToCanvas(vuCanvas, mL, mR, editor.vuPeakHoldL, editor.vuPeakHoldR);
    } else {
      renderVuToCanvas(seqVuCanvas, mL, mR, editor.vuPeakHoldL, editor.vuPeakHoldR);
    }
  }

  // ── Waveform Mouse/Pointer Interaction (Click, Drag Selection, Edge Handles) ──
  var dragMode = null; // 'new' | 'left' | 'right'
  var dragOriginTime = 0;
  var dragOriginX = 0;
  var didMoveDrag = false;

  if (waveBox) {
    waveBox.addEventListener('pointerdown', function (ev) {
      if (!editor.buffer || ev.button !== 0) return;
      waveBox.setPointerCapture(ev.pointerId);
      var rect = waveBox.getBoundingClientRect();
      var x = clamp(ev.clientX - rect.left, 0, rect.width);
      var t = xToTime(x, rect.width);
      dragOriginX = x;
      dragOriginTime = t;
      didMoveDrag = false;

      if (hasSelection()) {
        var sb = getSelectionBounds();
        var x1 = timeToX(sb.start, rect.width);
        var x2 = timeToX(sb.end, rect.width);
        if (Math.abs(x - x1) <= 9) {
          dragMode = 'left';
          editor.selStart = sb.start;
          editor.selEnd = sb.end;
          return;
        }
        if (Math.abs(x - x2) <= 9) {
          dragMode = 'right';
          editor.selStart = sb.start;
          editor.selEnd = sb.end;
          return;
        }
      }
      dragMode = 'new';
    });

    waveBox.addEventListener('pointermove', function (ev) {
      if (!editor.buffer) return;
      var rect = waveBox.getBoundingClientRect();
      var x = clamp(ev.clientX - rect.left, 0, rect.width);

      if (!dragMode) {
        if (hasSelection()) {
          var sb = getSelectionBounds();
          var x1 = timeToX(sb.start, rect.width);
          var x2 = timeToX(sb.end, rect.width);
          waveBox.style.cursor = (Math.abs(x - x1) <= 9 || Math.abs(x - x2) <= 9) ? 'ew-resize' : 'crosshair';
        } else {
          waveBox.style.cursor = 'crosshair';
        }
        return;
      }

      if (Math.abs(x - dragOriginX) >= 4) didMoveDrag = true;
      var t = xToTime(x, rect.width);
      if (dragMode === 'new' && didMoveDrag) {
        editor.selStart = dragOriginTime;
        editor.selEnd = t;
        editor.playhead = Math.min(dragOriginTime, t);
      } else if (dragMode === 'left') {
        editor.selStart = t;
        editor.playhead = Math.min(editor.selStart, editor.selEnd);
      } else if (dragMode === 'right') {
        editor.selEnd = t;
      }
      refreshEditorUI();
    });

    var endPointerDrag = function (ev) {
      if (!dragMode) return;
      var mode = dragMode;
      dragMode = null;
      if (waveBox.hasPointerCapture(ev.pointerId)) {
        waveBox.releasePointerCapture(ev.pointerId);
      }
      if (mode === 'new' && !didMoveDrag) {
        editor.selStart = 0;
        editor.selEnd = 0;
        editor.playhead = dragOriginTime;
        if (editor.isPlaying) {
          startEditorPlayback(dragOriginTime);
        }
        refreshEditorUI();
      } else if (hasSelection()) {
        var sb = getSelectionBounds();
        editor.selStart = sb.start;
        editor.selEnd = sb.end;
        if (editor.isPlaying && editor.loop) {
          startEditorPlayback(sb.start);
        }
        refreshEditorUI();
      }
    };

    waveBox.addEventListener('pointerup', endPointerDrag);
    waveBox.addEventListener('pointercancel', endPointerDrag);

    waveBox.addEventListener('dblclick', function () {
      if (!editor.buffer) return;
      editor.selStart = 0;
      editor.selEnd = editor.buffer.duration;
      editor.playhead = 0;
      refreshEditorUI();
    });

    waveBox.addEventListener('wheel', function (ev) {
      if (!editor.buffer) return;
      if (ev.ctrlKey || ev.shiftKey || editor.zoom > 1) {
        ev.preventDefault();
        var rect = waveBox.getBoundingClientRect();
        var tAtCursor = xToTime(clamp(ev.clientX - rect.left, 0, rect.width), rect.width);
        if (ev.shiftKey && editor.zoom > 1) {
          var step = (ev.deltaY > 0 ? 0.08 : -0.08);
          editor.scrollFrac = clamp(editor.scrollFrac + step, 0, 1);
          if (scrollRange) scrollRange.value = String(Math.round(editor.scrollFrac * 1000));
          drawWaveform();
        } else {
          var factor = ev.deltaY < 0 ? 1.35 : 1 / 1.35;
          setZoom(editor.zoom * factor, tAtCursor);
        }
      }
    }, { passive: false });
  }

  // ── Audio File Decode, Append, Mic Record & Test Synth Sample ─────────────────
  async function decodeMediaFile(file) {
    var ctx = ensureAudioCtx();
    if (!ctx) return null;
    API.progress.show('Декодирование аудио...', file.name + ' (' + API.fmtBytes(file.size) + ')', null);
    try {
      var ab = await file.arrayBuffer();
      var decoded = await ctx.decodeAudioData(ab.slice(0));
      var stereo = normalizeToStereoBuffer(ctx, decoded);
      API.progress.hide();
      return stereo;
    } catch (err) {
      API.progress.hide();
      API.toast('Не удалось декодировать аудиодорожку файла: ' + file.name, 'err');
      return null;
    }
  }

  async function loadFileIntoEditor(file) {
    if (!file) return;
    var buf = await decodeMediaFile(file);
    if (!buf) return;
    editor.denoise.customProfile = null;
    updateDenoiseUI();
    setBuffer(buf, file.name, 'Загрузка файла');
    API.toast('Загружен трек: ' + file.name + ' (' + buf.duration.toFixed(2) + ' с)', 'ok');
  }

  async function resampleBuffer(srcBuf, targetSampleRate) {
    if (srcBuf.sampleRate === targetSampleRate) return srcBuf;
    var len = Math.max(1, Math.ceil(srcBuf.duration * targetSampleRate));
    var OffCtor = getOfflineAudioCtor();
    var off = new OffCtor(2, len, targetSampleRate);
    var src = off.createBufferSource();
    src.buffer = srcBuf;
    src.connect(off.destination);
    src.start(0);
    return await off.startRendering();
  }

  async function appendFileToEditor(file) {
    if (!file) return;
    if (!editor.buffer) {
      await loadFileIntoEditor(file);
      return;
    }
    var ctx = ensureAudioCtx();
    if (!ctx) return;
    var extra = await decodeMediaFile(file);
    if (!extra) return;

    var cur = editor.buffer;
    if (extra.sampleRate !== cur.sampleRate) {
      extra = await resampleBuffer(extra, cur.sampleRate);
    }
    var totalLen = cur.length + extra.length;
    var out = ctx.createBuffer(2, totalLen, cur.sampleRate);
    for (var c = 0; c < 2; c++) {
      var dst = out.getChannelData(c);
      var a = cur.getChannelData(Math.min(c, cur.numberOfChannels - 1));
      var b = extra.getChannelData(Math.min(c, extra.numberOfChannels - 1));
      dst.set(a, 0);
      dst.set(b, cur.length);
    }
    var oldDur = cur.duration;
    pushUndo('Доклейка трека');
    editor.buffer = out;
    editor.peaks = buildPeaks(out);
    editor.selStart = oldDur;
    editor.selEnd = out.duration;
    editor.playhead = oldDur;
    refreshEditorUI();
    API.toast('Доклеено в конец: +' + extra.duration.toFixed(2) + ' с (' + file.name + ')', 'ok');
  }

  // Synthesize lush 8-second Stereo Synthwave Chord + Beat + Arp Demo Loop
  async function generateTestSample() {
    var sr = 44100;
    var dur = 8.0; // 4 bars at 120 BPM
    var OffCtor = getOfflineAudioCtor();
    var off = new OffCtor(2, Math.floor(sr * dur), sr);
    var ir = createHallImpulse(off, 2.2, 2.6);

    var master = off.createGain();
    master.gain.value = 0.88;
    var limiter = off.createDynamicsCompressor();
    limiter.threshold.value = -2;
    limiter.ratio.value = 8;
    master.connect(limiter);
    limiter.connect(off.destination);

    var revBus = off.createConvolver();
    revBus.buffer = ir;
    var revGain = off.createGain();
    revGain.gain.value = 0.34;
    revBus.connect(revGain);
    revGain.connect(master);

    var noise = createNoiseBuffer(off);
    var stepDur = 0.125; // 120 BPM 16th

    // Lush 4-bar Synthwave Pad Chords: Am7 -> Fmaj7 -> Cmaj7 -> G6
    var chords = [
      [220.00, 261.63, 329.63, 392.00],
      [174.61, 220.00, 261.63, 329.63],
      [130.81, 196.00, 246.94, 329.63],
      [196.00, 246.94, 293.66, 329.63]
    ];
    var bassRoots = [55.00, 43.65, 65.41, 49.00];

    for (var bar = 0; bar < 4; bar++) {
      var barT = bar * 2.0;
      var notes = chords[bar];
      for (var ni = 0; ni < notes.length; ni++) {
        for (var det = -1; det <= 1; det += 2) {
          var osc = off.createOscillator();
          var flt = off.createBiquadFilter();
          var g = off.createGain();
          var pan = createSafePanner(off, det * 0.45);
          osc.type = 'sawtooth';
          osc.frequency.value = notes[ni];
          osc.detune.value = det * 9;
          flt.type = 'lowpass';
          flt.frequency.setValueAtTime(650, barT);
          flt.frequency.exponentialRampToValueAtTime(2800, barT + 0.9);
          flt.frequency.exponentialRampToValueAtTime(900, barT + 1.95);
          g.gain.setValueAtTime(0.0001, barT);
          g.gain.linearRampToValueAtTime(0.055, barT + 0.12);
          g.gain.setValueAtTime(0.05, barT + 1.65);
          g.gain.exponentialRampToValueAtTime(0.0001, barT + 1.98);
          osc.connect(flt); flt.connect(g); g.connect(pan);
          pan.connect(master);
          pan.connect(revBus);
          osc.start(barT);
          osc.stop(barT + 2.0);
        }
      }

      // Driving 8th-note Synthwave Bass
      for (var eb = 0; eb < 8; eb++) {
        var bt = barT + eb * 0.25;
        var bOsc = off.createOscillator();
        var bFlt = off.createBiquadFilter();
        var bG = off.createGain();
        bOsc.type = 'sawtooth';
        bOsc.frequency.value = bassRoots[bar] * (eb % 2 === 1 ? 2 : 1);
        bFlt.type = 'lowpass';
        bFlt.frequency.setValueAtTime(950, bt);
        bFlt.frequency.exponentialRampToValueAtTime(220, bt + 0.22);
        bG.gain.setValueAtTime(0.24, bt);
        bG.gain.exponentialRampToValueAtTime(0.001, bt + 0.23);
        bOsc.connect(bFlt); bFlt.connect(bG); bG.connect(master);
        bOsc.start(bt); bOsc.stop(bt + 0.24);
      }

      // Shimmering 16th Stereo Arpeggio
      var arp = [notes[0] * 2, notes[1] * 2, notes[2] * 2, notes[3] * 2, notes[2] * 2, notes[1] * 2];
      for (var st = 0; st < 16; st++) {
        var at = barT + st * stepDur;
        var aOsc = off.createOscillator();
        var aG = off.createGain();
        var aPan = createSafePanner(off, Math.sin(st * 0.85) * 0.65);
        aOsc.type = 'triangle';
        aOsc.frequency.value = arp[st % arp.length];
        aG.gain.setValueAtTime(0.001, at);
        aG.gain.linearRampToValueAtTime(0.095, at + 0.008);
        aG.gain.exponentialRampToValueAtTime(0.0008, at + 0.16);
        aOsc.connect(aG); aG.connect(aPan);
        aPan.connect(master); aPan.connect(revBus);
        aOsc.start(at); aOsc.stop(at + 0.18);
      }

      // 4-on-the-floor Kick + Gated Snare + 16th Hats
      for (var beat = 0; beat < 4; beat++) {
        var kt = barT + beat * 0.5;
        var kOsc = off.createOscillator();
        var kG = off.createGain();
        kOsc.type = 'sine';
        kOsc.frequency.setValueAtTime(145, kt);
        kOsc.frequency.exponentialRampToValueAtTime(46, kt + 0.065);
        kG.gain.setValueAtTime(0.82, kt);
        kG.gain.exponentialRampToValueAtTime(0.001, kt + 0.28);
        kOsc.connect(kG); kG.connect(master);
        kOsc.start(kt); kOsc.stop(kt + 0.30);

        if (beat === 1 || beat === 3) {
          var sSrc = off.createBufferSource();
          sSrc.buffer = noise;
          var sFlt = off.createBiquadFilter();
          sFlt.type = 'bandpass';
          sFlt.frequency.value = 1750;
          var sG = off.createGain();
          sG.gain.setValueAtTime(0.42, kt);
          sG.gain.exponentialRampToValueAtTime(0.001, kt + 0.21);
          sSrc.connect(sFlt); sFlt.connect(sG);
          sG.connect(master); sG.connect(revBus);
          sSrc.start(kt); sSrc.stop(kt + 0.22);
        }
      }

      for (var hh = 0; hh < 16; hh++) {
        var ht = barT + hh * stepDur;
        var hSrc = off.createBufferSource();
        hSrc.buffer = noise;
        var hFlt = off.createBiquadFilter();
        hFlt.type = 'highpass';
        hFlt.frequency.value = 8200;
        var hG = off.createGain();
        hG.gain.setValueAtTime(hh % 2 === 0 ? 0.11 : 0.06, ht);
        hG.gain.exponentialRampToValueAtTime(0.0005, ht + 0.045);
        hSrc.connect(hFlt); hFlt.connect(hG); hG.connect(master);
        hSrc.start(ht); hSrc.stop(ht + 0.05);
      }
    }

    var rendered = await off.startRendering();
    editor.denoise.customProfile = null;
    updateDenoiseUI();
    setBuffer(rendered, 'synthwave-demo-120bpm.wav', 'Тестовый сэмпл');
    API.toast('Синтезирован 8-сек стерео сэмпл (Synthwave 120 BPM)', 'ok');
  }

  // Microphone Recording -> Decode straight into Waveform
  async function toggleMicRecord() {
    if (editor.isRecording) {
      stopMicRecord();
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      API.toast('Доступ к микрофону недоступен (требуется HTTPS или localhost)', 'err');
      return;
    }
    var ctx = ensureAudioCtx();
    if (!ctx) return;

    stopEditorPlayback();
    if (seq.isPlaying) stopSequencer();

    try {
      var stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      var mime = '';
      var candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4'];
      if (typeof MediaRecorder !== 'undefined' && typeof MediaRecorder.isTypeSupported === 'function') {
        for (var i = 0; i < candidates.length; i++) {
          if (MediaRecorder.isTypeSupported(candidates[i])) { mime = candidates[i]; break; }
        }
      }
      var mr = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      editor.recChunks = [];
      editor.recStream = stream;
      editor.recMediaRecorder = mr;
      editor.recStartMs = performance.now();
      editor.isRecording = true;

      var micSrc = ctx.createMediaStreamSource(stream);
      var an = ctx.createAnalyser();
      an.fftSize = 512;
      micSrc.connect(an);
      editor.recSourceNode = micSrc;
      editor.recAnalyser = an;

      mr.ondataavailable = function (ev) {
        if (ev.data && ev.data.size > 0) editor.recChunks.push(ev.data);
      };
      mr.onstop = async function () {
        var blob = new Blob(editor.recChunks, { type: mr.mimeType || 'audio/webm' });
        cleanupMicStream();
        if (blob.size < 64) {
          API.toast('Запись слишком короткая', 'warn');
          return;
        }
        try {
          var ab = await blob.arrayBuffer();
          var dec = await ctx.decodeAudioData(ab.slice(0));
          var stereo = normalizeToStereoBuffer(ctx, dec);
          editor.denoise.customProfile = null;
          updateDenoiseUI();
          setBuffer(stereo, 'mic-recording.wav', 'Запись микрофона');
          API.toast('Запись добавлена на таймлайн (' + stereo.duration.toFixed(2) + ' с)', 'ok');
        } catch (err) {
          API.toast('Не удалось декодировать запись микрофона', 'err');
        }
      };

      mr.start(100);
      if (recBtn) {
        recBtn.classList.add('recording');
        recBtn.innerHTML = ICO.stop + '<span>Стоп</span>';
      }
      if (recPill) recPill.classList.remove('au-hidden');
      API.toast('Идёт запись с микрофона... Нажмите R или кнопку ещё раз для остановки', 'ok');
    } catch (err) {
      cleanupMicStream();
      API.toast('Нет доступа к микрофону (разрешите в браузере)', 'err');
    }
  }

  function cleanupMicStream() {
    editor.isRecording = false;
    if (editor.recSourceNode) {
      try { editor.recSourceNode.disconnect(); } catch (e) {}
      editor.recSourceNode = null;
    }
    editor.recAnalyser = null;
    if (editor.recStream) {
      editor.recStream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} });
      editor.recStream = null;
    }
    editor.recMediaRecorder = null;
    if (recBtn) {
      recBtn.classList.remove('recording');
      recBtn.innerHTML = ICO.mic + '<span>Запись</span>';
    }
    if (recPill) recPill.classList.add('au-hidden');
  }

  function stopMicRecord() {
    if (editor.recMediaRecorder && editor.recMediaRecorder.state !== 'inactive') {
      try { editor.recMediaRecorder.stop(); } catch (e) { cleanupMicStream(); }
    } else {
      cleanupMicStream();
    }
  }

  // ── Surgical Audio Editing Operations ─────────────────────────────────────────
  function cloneBuffer(ctx, src) {
    var out = ctx.createBuffer(src.numberOfChannels, src.length, src.sampleRate);
    for (var c = 0; c < src.numberOfChannels; c++) {
      out.getChannelData(c).set(src.getChannelData(c));
    }
    return out;
  }

  function editTrim() {
    if (!editor.buffer) return;
    if (!hasSelection()) {
      API.toast('Выделите область на волне мышью для обрезки', 'warn');
      return;
    }
    var ctx = ensureAudioCtx();
    if (!ctx) return;
    var b = getSelectionBounds();
    var sr = editor.buffer.sampleRate;
    var i0 = Math.floor(b.start * sr);
    var i1 = Math.min(editor.buffer.length, Math.ceil(b.end * sr));
    var newLen = Math.max(1, i1 - i0);
    var out = ctx.createBuffer(2, newLen, sr);
    for (var c = 0; c < 2; c++) {
      var s = editor.buffer.getChannelData(Math.min(c, editor.buffer.numberOfChannels - 1));
      out.getChannelData(c).set(s.subarray(i0, i1));
    }
    setBuffer(out, editor.trackName, 'Обрезка (Trim)');
    API.toast('Оставлено выделение: ' + out.duration.toFixed(2) + ' с', 'ok');
  }

  function editCut() {
    if (!editor.buffer) return;
    if (!hasSelection()) {
      API.toast('Выделите фрагмент, который нужно вырезать', 'warn');
      return;
    }
    var ctx = ensureAudioCtx();
    if (!ctx) return;
    var b = getSelectionBounds();
    var sr = editor.buffer.sampleRate;
    var i0 = Math.floor(b.start * sr);
    var i1 = Math.min(editor.buffer.length, Math.ceil(b.end * sr));
    var remain = editor.buffer.length - (i1 - i0);
    if (remain < Math.floor(sr * 0.02)) {
      API.toast('Нельзя вырезать весь трек целиком', 'warn');
      return;
    }
    var out = ctx.createBuffer(2, remain, sr);
    var xfade = Math.min(Math.floor(sr * 0.003), i0, editor.buffer.length - i1);
    for (var c = 0; c < 2; c++) {
      var s = editor.buffer.getChannelData(Math.min(c, editor.buffer.numberOfChannels - 1));
      var d = out.getChannelData(c);
      d.set(s.subarray(0, i0), 0);
      d.set(s.subarray(i1), i0);
      for (var k = 0; k < xfade; k++) {
        var w = k / xfade;
        d[i0 - xfade + k] = d[i0 - xfade + k] * (1 - w) + s[i1 - xfade + k] * w;
      }
    }
    setBuffer(out, editor.trackName, 'Вырезать (Cut)');
    editor.playhead = clamp(b.start, 0, out.duration);
    refreshEditorUI();
    API.toast('Вырезано ' + (b.end - b.start).toFixed(2) + ' с', 'ok');
  }

  function editSilence() {
    if (!editor.buffer) return;
    if (!hasSelection()) {
      API.toast('Выделите область на волне, чтобы заглушить её', 'warn');
      return;
    }
    stopEditorPlayback();
    var ctx = ensureAudioCtx();
    if (!ctx) return;
    var out = cloneBuffer(ctx, editor.buffer);
    var b = getSelectionBounds();
    var sr = out.sampleRate;
    var i0 = Math.floor(b.start * sr);
    var i1 = Math.min(out.length, Math.ceil(b.end * sr));
    var ramp = Math.min(Math.floor(sr * 0.003), Math.floor((i1 - i0) / 2));
    for (var c = 0; c < out.numberOfChannels; c++) {
      var d = out.getChannelData(c);
      for (var r = 0; r < ramp; r++) {
        var f = 1 - r / ramp;
        d[i0 + r] *= f;
        d[i1 - 1 - r] *= f;
      }
      for (var i = i0 + ramp; i < i1 - ramp; i++) d[i] = 0;
    }
    pushUndo('Заглушить (Silence)');
    editor.buffer = out;
    editor.peaks = buildPeaks(out);
    refreshEditorUI();
    API.toast('Фрагмент заглушен', 'ok');
  }

  function applyNormalizeToRange(buf, i0, i1, targetDb) {
    var peak = 0;
    for (var c = 0; c < buf.numberOfChannels; c++) {
      var d = buf.getChannelData(c);
      for (var i = i0; i < i1; i++) {
        var a = Math.abs(d[i]);
        if (a > peak) peak = a;
      }
    }
    if (peak < 0.00001) return 1;
    var target = Math.pow(10, (targetDb || -1) / 20);
    var gain = target / peak;
    for (var ch = 0; ch < buf.numberOfChannels; ch++) {
      var arr = buf.getChannelData(ch);
      for (var j = i0; j < i1; j++) arr[j] = clamp(arr[j] * gain, -1, 1);
    }
    return gain;
  }

  function editNormalize() {
    if (!editor.buffer) return;
    stopEditorPlayback();
    var ctx = ensureAudioCtx();
    if (!ctx) return;
    var out = cloneBuffer(ctx, editor.buffer);
    var sr = out.sampleRate;
    var hasSel = hasSelection();
    var b = getSelectionBounds();
    var i0 = hasSel ? Math.floor(b.start * sr) : 0;
    var i1 = hasSel ? Math.min(out.length, Math.ceil(b.end * sr)) : out.length;
    var gain = applyNormalizeToRange(out, i0, i1, -1.0);
    pushUndo('Нормализация -1 dB');
    editor.buffer = out;
    editor.peaks = buildPeaks(out);
    refreshEditorUI();
    var dbDelta = (20 * Math.log10(gain)).toFixed(1);
    API.toast('Нормализовано к -1.0 dBFS (' + (gain >= 1 ? '+' : '') + dbDelta + ' dB)', 'ok');
  }

  function editFade(dir) {
    if (!editor.buffer) return;
    stopEditorPlayback();
    var ctx = ensureAudioCtx();
    if (!ctx) return;
    var out = cloneBuffer(ctx, editor.buffer);
    var sr = out.sampleRate;
    var i0, i1;
    if (hasSelection()) {
      var b = getSelectionBounds();
      i0 = Math.floor(b.start * sr);
      i1 = Math.min(out.length, Math.ceil(b.end * sr));
    } else {
      var fadeSamples = Math.min(Math.floor(sr * 1.5), Math.floor(out.length * 0.35));
      if (dir === 'in') { i0 = 0; i1 = fadeSamples; }
      else { i0 = out.length - fadeSamples; i1 = out.length; }
    }
    var span = Math.max(1, i1 - i0);
    for (var c = 0; c < out.numberOfChannels; c++) {
      var d = out.getChannelData(c);
      for (var i = i0; i < i1; i++) {
        var t = (i - i0) / span;
        var env = dir === 'in'
          ? 0.5 * (1 - Math.cos(Math.PI * t))
          : 0.5 * (1 + Math.cos(Math.PI * t));
        d[i] *= env;
      }
    }
    pushUndo(dir === 'in' ? 'Fade In' : 'Fade Out');
    editor.buffer = out;
    editor.peaks = buildPeaks(out);
    refreshEditorUI();
    API.toast(dir === 'in' ? 'Применён плавный Fade In' : 'Применён плавный Fade Out', 'ok');
  }

  function editReverse() {
    if (!editor.buffer) return;
    stopEditorPlayback();
    var ctx = ensureAudioCtx();
    if (!ctx) return;
    var out = cloneBuffer(ctx, editor.buffer);
    var sr = out.sampleRate;
    var hasSel = hasSelection();
    var b = getSelectionBounds();
    var i0 = hasSel ? Math.floor(b.start * sr) : 0;
    var i1 = hasSel ? Math.min(out.length, Math.ceil(b.end * sr)) : out.length;
    for (var c = 0; c < out.numberOfChannels; c++) {
      var d = out.getChannelData(c);
      var l = i0, r = i1 - 1;
      while (l < r) {
        var tmp = d[l];
        d[l] = d[r];
        d[r] = tmp;
        l += 1;
        r -= 1;
      }
    }
    pushUndo('Реверс');
    editor.buffer = out;
    editor.peaks = buildPeaks(out);
    refreshEditorUI();
    API.toast(hasSel ? 'Выделение развёрнуто задом наперёд' : 'Трек развёрнут задом наперёд', 'ok');
  }

  function editDiscordSoundboard5s() {
    if (!editor.buffer) return;
    var ctx = ensureAudioCtx();
    if (!ctx) return;
    var dur = editor.buffer.duration;
    var start = clamp(editor.playhead, 0, dur);
    var end = start + 5.0;
    if (end > dur) {
      end = dur;
      start = Math.max(0, dur - 5.0);
    }
    var sr = editor.buffer.sampleRate;
    var i0 = Math.floor(start * sr);
    var i1 = Math.min(editor.buffer.length, Math.ceil(end * sr));
    var newLen = Math.max(1, i1 - i0);
    var out = ctx.createBuffer(2, newLen, sr);
    for (var c = 0; c < 2; c++) {
      var s = editor.buffer.getChannelData(Math.min(c, editor.buffer.numberOfChannels - 1));
      out.getChannelData(c).set(s.subarray(i0, i1));
    }
    // Gentle 8ms anti-click edges + loudness normalize to -1.0 dB
    var edge = Math.min(Math.floor(sr * 0.008), Math.floor(newLen / 4));
    for (var ch = 0; ch < 2; ch++) {
      var arr = out.getChannelData(ch);
      for (var k = 0; k < edge; k++) {
        var g = k / edge;
        arr[k] *= g;
        arr[newLen - 1 - k] *= g;
      }
    }
    applyNormalizeToRange(out, 0, newLen, -1.0);
    setBuffer(out, slugifyTrackName(editor.trackName) + '-5s.wav', 'Обрезка 5с Discord Soundboard');
    editor.selStart = 0;
    editor.selEnd = out.duration;
    refreshEditorUI();
    API.toast('Готово для Discord Soundboard (' + out.duration.toFixed(2) + ' с · -1 dB) — скачайте 5с Mono WAV или Opus', 'ok');
  }

  // ── Offline STFT Spectral-Subtraction Speech Denoiser (N=1024, Hop=256) ───────
  var DENOISE_FFT_N = 1024;
  var DENOISE_FFT_HALF = (DENOISE_FFT_N >> 1) + 1;
  var DENOISE_HOP = 256;
  var DENOISE_CHUNK_FRAMES = 120;

  var DENOISE_PRESETS = {
    soft:   { label: 'Мягкий (50%)',  alpha: 1.40, floor: 0.22,  releaseSmooth: 0.65 },
    medium: { label: 'Средний (75%)', alpha: 2.15, floor: 0.09,  releaseSmooth: 0.72 },
    strong: { label: 'Сильный (95%)', alpha: 3.10, floor: 0.025, releaseSmooth: 0.76 }
  };

  var stftTables = null;
  function getStftTables() {
    if (stftTables) return stftTables;
    var N = DENOISE_FFT_N;
    var half = N >> 1;
    var bits = 10;
    var bitRev = new Uint16Array(N);
    for (var i = 0; i < N; i++) {
      var rev = 0;
      var x = i;
      for (var b = 0; b < bits; b++) {
        rev = (rev << 1) | (x & 1);
        x >>= 1;
      }
      bitRev[i] = rev;
    }
    var cosT = new Float32Array(half);
    var sinT = new Float32Array(half);
    for (var k = 0; k < half; k++) {
      var ang = (2 * Math.PI * k) / N;
      cosT[k] = Math.cos(ang);
      sinT[k] = Math.sin(ang);
    }
    var win = new Float32Array(N);
    var winSq = new Float32Array(N);
    for (var n = 0; n < N; n++) {
      var w = 0.5 * (1 - Math.cos((2 * Math.PI * n) / N));
      win[n] = w;
      winSq[n] = w * w;
    }
    stftTables = { bitRev: bitRev, cosT: cosT, sinT: sinT, win: win, winSq: winSq };
    return stftTables;
  }

  function radix2Fft(re, im, inverse) {
    var T = getStftTables();
    var N = DENOISE_FFT_N;
    var bitRev = T.bitRev;
    var cosT = T.cosT;
    var sinT = T.sinT;

    for (var i = 0; i < N; i++) {
      var j = bitRev[i];
      if (i < j) {
        var tr = re[i]; re[i] = re[j]; re[j] = tr;
        var ti = im[i]; im[i] = im[j]; im[j] = ti;
      }
    }

    for (var size = 2; size <= N; size <<= 1) {
      var half = size >> 1;
      var step = N / size;
      for (var start = 0; start < N; start += size) {
        for (var k = 0; k < half; k++) {
          var tIdx = k * step;
          var wr = cosT[tIdx];
          var wi = inverse ? sinT[tIdx] : -sinT[tIdx];
          var a = start + k;
          var b = a + half;
          var uRe = re[a];
          var uIm = im[a];
          var vRe = re[b];
          var vIm = im[b];
          var pRe = wr * vRe - wi * vIm;
          var pIm = wr * vIm + wi * vRe;
          re[a] = uRe + pRe;
          im[a] = uIm + pIm;
          re[b] = uRe - pRe;
          im[b] = uIm - pIm;
        }
      }
    }

    if (inverse) {
      var invN = 1 / N;
      for (var m = 0; m < N; m++) {
        re[m] *= invN;
        im[m] *= invN;
      }
    }
  }

  function applyHighPass80(srcData, sampleRate) {
    var len = srcData.length;
    var out = new Float32Array(len);
    var fc = 80;
    var q = 0.70710678;
    var w0 = (2 * Math.PI * fc) / sampleRate;
    var cosW0 = Math.cos(w0);
    var alpha = Math.sin(w0) / (2 * q);
    var a0 = 1 + alpha;
    var b0 = ((1 + cosW0) * 0.5) / a0;
    var b1 = -(1 + cosW0) / a0;
    var b2 = b0;
    var a1 = (-2 * cosW0) / a0;
    var a2 = (1 - alpha) / a0;
    var z1 = 0;
    var z2 = 0;
    for (var i = 0; i < len; i++) {
      var x = srcData[i];
      var y = b0 * x + z1;
      z1 = b1 * x - a1 * y + z2;
      z2 = b2 * x - a2 * y;
      out[i] = y;
    }
    return out;
  }

  function yieldUiTick() {
    return new Promise(function (resolve) { setTimeout(resolve, 0); });
  }

  function computeMedianSpectrumForFrames(chData, frameStarts) {
    var T = getStftTables();
    var win = T.win;
    var N = DENOISE_FFT_N;
    var halfBins = DENOISE_FFT_HALF;
    var count = frameStarts.length;
    var profile = new Float32Array(halfBins);
    if (count === 0) return profile;

    var binVals = new Float32Array(halfBins * count);
    var re = new Float32Array(N);
    var im = new Float32Array(N);
    var len = chData.length;

    for (var fi = 0; fi < count; fi++) {
      var st = frameStarts[fi];
      for (var n = 0; n < N; n++) {
        var idx = st + n;
        re[n] = (idx >= 0 && idx < len) ? chData[idx] * win[n] : 0;
        im[n] = 0;
      }
      radix2Fft(re, im, false);
      for (var k = 0; k < halfBins; k++) {
        binVals[k * count + fi] = Math.hypot(re[k], im[k]);
      }
    }

    var scratch = new Float32Array(count);
    var mid = count >> 1;
    for (var b = 0; b < halfBins; b++) {
      var off = b * count;
      for (var f = 0; f < count; f++) scratch[f] = binVals[off + f];
      scratch.sort();
      if (count >= 4) {
        var lo = Math.floor(count * 0.35);
        var hi = Math.max(lo + 1, Math.ceil(count * 0.70));
        var sum = 0;
        for (var q = lo; q < hi; q++) sum += scratch[q];
        profile[b] = sum / (hi - lo);
      } else {
        profile[b] = count % 2 === 1 ? scratch[mid] : 0.5 * (scratch[mid - 1] + scratch[mid]);
      }
    }
    return profile;
  }

  function estimateAutoNoiseProfile(chData) {
    var N = DENOISE_FFT_N;
    var hop = DENOISE_HOP;
    var len = chData.length;
    if (len < N * 2) {
      return new Float32Array(DENOISE_FFT_HALF);
    }

    var totalFrames = Math.floor((len - N) / hop) + 1;
    var entries = [];
    for (var fi = 0; fi < totalFrames; fi++) {
      var st = fi * hop;
      var sumSq = 0;
      for (var n = 0; n < N; n += 2) {
        var v = chData[st + n];
        sumSq += v * v;
      }
      var rms = Math.sqrt(sumSq / (N >> 1));
      if (rms > 1e-6) {
        entries.push({ start: st, rms: rms });
      }
    }

    if (entries.length === 0) {
      return new Float32Array(DENOISE_FFT_HALF);
    }

    entries.sort(function (a, b) { return a.rms - b.rms; });
    var takeCount = Math.max(6, Math.ceil(entries.length * 0.12));
    if (takeCount > entries.length) takeCount = entries.length;

    var selectedStarts = [];
    var maxSample = 160;
    if (takeCount <= maxSample) {
      for (var i = 0; i < takeCount; i++) selectedStarts.push(entries[i].start);
    } else {
      for (var j = 0; j < maxSample; j++) {
        var idx = Math.floor((j * takeCount) / maxSample);
        selectedStarts.push(entries[idx].start);
      }
    }
    return computeMedianSpectrumForFrames(chData, selectedStarts);
  }

  function updateDenoiseUI() {
    var modeBtns = document.querySelectorAll('[data-denoise-mode]');
    for (var i = 0; i < modeBtns.length; i++) {
      var isAct = modeBtns[i].getAttribute('data-denoise-mode') === editor.denoise.intensity;
      modeBtns[i].classList.toggle('active', isAct);
      modeBtns[i].setAttribute('aria-pressed', isAct ? 'true' : 'false');
    }
    if (denoiseHpfEl) denoiseHpfEl.checked = !!editor.denoise.hpf80;
    var prof = editor.denoise.customProfile;
    if (denoiseProfileBarEl) denoiseProfileBarEl.classList.toggle('is-custom', !!prof);
    if (denoiseProfileTextEl) {
      denoiseProfileTextEl.textContent = prof
        ? ('Профиль: выделение ' + prof.durationSec.toFixed(2) + ' с')
        : 'Профиль: авто (12% тихих кадров)';
    }
    if (denoiseResetProfileBtn) {
      denoiseResetProfileBtn.classList.toggle('au-hidden', !prof);
    }
  }

  function captureNoiseProfileFromSelection() {
    if (!editor.buffer || editor.denoise.busy) return;
    if (!hasSelection()) {
      API.toast('Выделите 0.3–1.0с чистого шума на волне, затем нажмите «Взять профиль из выделения»', 'warn');
      return;
    }
    var buf = editor.buffer;
    var sr = buf.sampleRate;
    var b = getSelectionBounds();
    var i0 = Math.floor(b.start * sr);
    var i1 = Math.min(buf.length, Math.ceil(b.end * sr));
    var segLen = i1 - i0;
    if (segLen < Math.floor(sr * 0.04)) {
      API.toast('Выделение слишком короткое — выделите минимум 0.1с шума', 'warn');
      return;
    }

    var rawProfiles = [];
    var hpfProfiles = [];
    var numCh = Math.min(2, buf.numberOfChannels);
    var padPre = Math.min(2048, i0);

    for (var c = 0; c < numCh; c++) {
      var fullCh = buf.getChannelData(c);
      var segRaw = fullCh.slice(i0, i1);
      var segHpfFull = applyHighPass80(fullCh.slice(i0 - padPre, i1), sr);
      var segHpf = segHpfFull.subarray(padPre);

      var frames = [];
      if (segLen <= DENOISE_FFT_N) {
        frames.push(0);
      } else {
        var nF = Math.floor((segLen - DENOISE_FFT_N) / DENOISE_HOP) + 1;
        var stride = Math.max(1, Math.floor(nF / 160));
        for (var f = 0; f < nF; f += stride) {
          frames.push(f * DENOISE_HOP);
        }
      }
      rawProfiles.push(computeMedianSpectrumForFrames(segRaw, frames));
      hpfProfiles.push(computeMedianSpectrumForFrames(segHpf, frames));
    }
    if (numCh === 1) {
      rawProfiles.push(rawProfiles[0]);
      hpfProfiles.push(hpfProfiles[0]);
    }

    var durSec = segLen / sr;
    editor.denoise.customProfile = {
      sampleRate: sr,
      durationSec: durSec,
      raw: rawProfiles,
      hpf: hpfProfiles
    };
    editor.selStart = 0;
    editor.selEnd = 0;
    updateDenoiseUI();
    refreshEditorUI();
    API.toast('Профиль шума захвачен (' + durSec.toFixed(2) + ' с) — нажмите «Очистить шум» для всего трека', 'ok');
  }

  async function editSpeechDenoise() {
    if (!editor.buffer || editor.denoise.busy) return;
    stopEditorPlayback();
    var ctx = ensureAudioCtx();
    if (!ctx) return;

    var startBuf = editor.buffer;
    var buf = startBuf;
    var sr = buf.sampleRate;
    var numCh = Math.min(2, buf.numberOfChannels);
    var hasSel = hasSelection();
    var b = getSelectionBounds();
    var i0 = hasSel ? Math.floor(b.start * sr) : 0;
    var i1 = hasSel ? Math.min(buf.length, Math.ceil(b.end * sr)) : buf.length;
    var segLen = i1 - i0;
    if (segLen < 64) {
      API.toast('Слишком короткий фрагмент для шумоподавления', 'warn');
      return;
    }

    var presetKey = editor.denoise.intensity || 'medium';
    var preset = DENOISE_PRESETS[presetKey] || DENOISE_PRESETS.medium;
    var useHpf = !!editor.denoise.hpf80;
    var customProf = (editor.denoise.customProfile && editor.denoise.customProfile.sampleRate === sr)
      ? editor.denoise.customProfile
      : null;

    if (!customProf && segLen < DENOISE_FFT_N * 2) {
      var minMs = Math.ceil((DENOISE_FFT_N * 2 * 1000) / sr);
      API.toast(
        'Фрагмент слишком короткий для автопрофиля шума (нужно >= ' + minMs + ' мс) — выделите участок длиннее или снимите ручной профиль шума',
        'warn'
      );
      return;
    }

    editor.denoise.busy = true;
    var T = getStftTables();
    var win = T.win;
    var winSq = T.winSq;
    var N = DENOISE_FFT_N;
    var halfBins = DENOISE_FFT_HALF;
    var hop = DENOISE_HOP;
    var alpha = preset.alpha;
    var floor = preset.floor;
    var relSmooth = preset.releaseSmooth;
    var eps = 1e-9;

    var out = cloneBuffer(ctx, buf);
    var firstFrameStart = -(N - hop);
    var totalFramesPerCh = Math.floor((segLen - 1 - firstFrameStart) / hop) + 1;
    var grandTotalFrames = totalFramesPerCh * numCh;
    var doneFrames = 0;

    API.progress.show(
      'Шумодав голоса (STFT)...',
      (customProf ? ('Профиль выделения (' + customProf.durationSec.toFixed(2) + ' с)') : 'Автооценка шума (12% тихих кадров)') +
        ' · ' + preset.label,
      2
    );

    try {
      await yieldUiTick();
      if (editor.buffer !== startBuf) return;

      var padPre = Math.min(N, i0);
      var padPost = Math.min(N, buf.length - i1);

      var workFulls = [];
      var noiseMags = [];
      var outAccs = [];
      var res = [];
      var ims = [];
      var mags = [];
      var prevGains = [];
      var curGains = [];
      var smoothGains = [];

      for (var cInit = 0; cInit < numCh; cInit++) {
        var fullCh = buf.getChannelData(cInit);
        var sliceWithPad = fullCh.slice(i0 - padPre, i1 + padPost);
        var workFull = useHpf ? applyHighPass80(sliceWithPad, sr) : sliceWithPad;
        var segSrc = workFull.subarray(padPre, padPre + segLen);
        workFulls.push(workFull);

        if (customProf) {
          noiseMags.push(useHpf ? customProf.hpf[cInit] : customProf.raw[cInit]);
        } else {
          API.progress.update(
            Math.round(((cInit + 1) / (numCh * 10)) * 100),
            'Оценка профиля шума · Канал ' + (cInit === 0 ? 'L' : 'R') + '...'
          );
          await yieldUiTick();
          if (editor.buffer !== startBuf) return;
          noiseMags.push(estimateAutoNoiseProfile(segSrc));
        }

        outAccs.push(new Float32Array(segLen));
        res.push(new Float32Array(N));
        ims.push(new Float32Array(N));
        mags.push(new Float32Array(halfBins));
        var pgArr = new Float32Array(halfBins);
        pgArr.fill(1.0);
        prevGains.push(pgArr);
        curGains.push(new Float32Array(halfBins));
        smoothGains.push(new Float32Array(halfBins));
      }

      var winAcc = new Float32Array(segLen);
      var chunkCounter = 0;

      for (var fi = 0; fi < totalFramesPerCh; fi++) {
        var fStart = firstFrameStart + fi * hop;

        for (var c = 0; c < numCh; c++) {
          var wf = workFulls[c];
          var wfLen = wf.length;
          var re = res[c];
          var im = ims[c];
          var mag = mags[c];
          var noiseMag = noiseMags[c];
          var prevGain = prevGains[c];
          var curGain = curGains[c];
          var smoothGain = smoothGains[c];

          for (var n = 0; n < N; n++) {
            var wIdx = padPre + fStart + n;
            re[n] = (wIdx >= 0 && wIdx < wfLen) ? wf[wIdx] * win[n] : 0;
            im[n] = 0;
          }

          radix2Fft(re, im, false);

          for (var k = 0; k < halfBins; k++) {
            mag[k] = Math.hypot(re[k], im[k]);
          }

          for (var k2 = 0; k2 < halfBins; k2++) {
            var mCenter = mag[k2];
            var mSmooth = (k2 > 0 && k2 < halfBins - 1)
              ? (0.2 * mag[k2 - 1] + 0.6 * mCenter + 0.2 * mag[k2 + 1])
              : mCenter;
            var rawG = 1 - alpha * (noiseMag[k2] / (mSmooth + eps));
            if (rawG < floor) rawG = floor;
            else if (rawG > 1) rawG = 1;

            var pg = prevGain[k2];
            var gVal = rawG > pg
              ? (0.32 * pg + 0.68 * rawG)
              : (relSmooth * pg + (1 - relSmooth) * rawG);
            curGain[k2] = gVal;
            prevGain[k2] = gVal;
          }

          smoothGain[0] = curGain[0];
          smoothGain[halfBins - 1] = curGain[halfBins - 1];
          for (var k3 = 1; k3 < halfBins - 1; k3++) {
            smoothGain[k3] = 0.15 * curGain[k3 - 1] + 0.70 * curGain[k3] + 0.15 * curGain[k3 + 1];
          }
        }

        // Linked stereo gain prevents L/R stereo image pumping
        if (numCh === 2) {
          var gainL = smoothGains[0];
          var gainR = smoothGains[1];
          for (var kl = 0; kl < halfBins; kl++) {
            var gLink = Math.min(gainL[kl], gainR[kl]);
            gainL[kl] = gLink;
            gainR[kl] = gLink;
          }
        }

        var nLo = fStart < 0 ? -fStart : 0;
        var nHi = fStart + N > segLen ? (segLen - fStart) : N;

        for (var c2 = 0; c2 < numCh; c2++) {
          var re2 = res[c2];
          var im2 = ims[c2];
          var sg2 = smoothGains[c2];
          var outAcc = outAccs[c2];

          re2[0] *= sg2[0];
          im2[0] = 0;
          re2[halfBins - 1] *= sg2[halfBins - 1];
          im2[halfBins - 1] = 0;
          for (var k4 = 1; k4 < halfBins - 1; k4++) {
            var gk = sg2[k4];
            var rVal = re2[k4] * gk;
            var iVal = im2[k4] * gk;
            re2[k4] = rVal;
            im2[k4] = iVal;
            re2[N - k4] = rVal;
            im2[N - k4] = -iVal;
          }

          radix2Fft(re2, im2, true);

          for (var s = nLo; s < nHi; s++) {
            outAcc[fStart + s] += re2[s] * win[s];
          }
        }

        for (var sw = nLo; sw < nHi; sw++) {
          winAcc[fStart + sw] += winSq[sw];
        }

        doneFrames += numCh;
        chunkCounter += numCh;
        if (chunkCounter >= DENOISE_CHUNK_FRAMES) {
          chunkCounter = 0;
          var pct = Math.min(99, Math.round((doneFrames / Math.max(1, grandTotalFrames)) * 98));
          API.progress.update(
            pct,
            'STFT очистка · ' + (numCh === 2 ? 'Стерео' : 'Моно') + ' · ' + pct + '%'
          );
          await yieldUiTick();
          if (editor.buffer !== startBuf) return;
        }
      }

      var xfade = hasSel ? Math.min(Math.floor(sr * 0.01), Math.floor(segLen / 4)) : 0;
      for (var cOut = 0; cOut < numCh; cOut++) {
        var dst = out.getChannelData(cOut);
        var accOut = outAccs[cOut];
        for (var p = 0; p < segLen; p++) {
          var norm = winAcc[p] > 1e-6 ? (accOut[p] / winAcc[p]) : accOut[p];
          var clamped = norm > 1 ? 1 : norm < -1 ? -1 : norm;
          if (xfade > 0 && p < xfade) {
            var mixIn = p / xfade;
            dst[i0 + p] = dst[i0 + p] * (1 - mixIn) + clamped * mixIn;
          } else if (xfade > 0 && p >= segLen - xfade) {
            var mixOut = (segLen - 1 - p) / xfade;
            dst[i0 + p] = dst[i0 + p] * (1 - mixOut) + clamped * mixOut;
          } else {
            dst[i0 + p] = clamped;
          }
        }
      }

      if (numCh === 1 && out.numberOfChannels > 1) {
        out.getChannelData(1).set(out.getChannelData(0));
      }

      if (editor.buffer !== startBuf) return;

      API.progress.update(100, 'Готово');
      pushUndo('Шумодав голоса (' + preset.label + ')');
      editor.buffer = out;
      editor.peaks = buildPeaks(out);
      refreshEditorUI();
      API.toast('Шум удалён (профиль шума обработан)', 'ok');
    } catch (err) {
      API.toast('Ошибка шумоподавления: ' + (err && err.message ? err.message : 'unknown'), 'err');
    } finally {
      editor.denoise.busy = false;
      setTimeout(function () { API.progress.hide(); }, 180);
    }
  }

  // ── Offline FX Render + WAV, Discord Soundboard & Cross-Tool Handoff ─────────
  async function renderEditorOffline(options) {
    if (!editor.buffer) return null;
    var opts = options || {};
    var sr = editor.buffer.sampleRate;
    var useSel = !!(opts.selectionOnly && hasSelection());
    var b = getSelectionBounds();
    var startSec = useSel ? b.start : 0;
    var sliceDur = useSel ? (b.end - b.start) : editor.buffer.duration;

    var ctx = ensureAudioCtx();
    var i0 = Math.floor(startSec * sr);
    var i1 = Math.min(editor.buffer.length, Math.ceil((startSec + sliceDur) * sr));
    var sliceBuf = ctx.createBuffer(2, Math.max(1, i1 - i0), sr);
    for (var c = 0; c < 2; c++) {
      var srcData = editor.buffer.getChannelData(Math.min(c, editor.buffer.numberOfChannels - 1));
      sliceBuf.getChannelData(c).set(srcData.subarray(i0, i1));
    }

    var reverbTail = editor.fx.reverb > 0 ? 1.85 : 0.04;
    var outDur = (sliceBuf.duration / editor.fx.speed) + reverbTail;
    if (opts.maxSeconds && outDur > opts.maxSeconds) {
      outDur = opts.maxSeconds;
    }
    var outLen = Math.max(1, Math.ceil(outDur * sr));

    var OffCtor = getOfflineAudioCtor();
    var off = new OffCtor(2, outLen, sr);
    var srcNode = off.createBufferSource();
    srcNode.buffer = sliceBuf;
    srcNode.playbackRate.value = editor.fx.speed;

    var ir = createHallImpulse(off, 2.5, 2.7);
    buildFxGraph(off, srcNode, off.destination, editor.fx, ir);
    srcNode.start(0);

    return await off.startRendering();
  }

  async function renderMono22kBuffer(stereoBuf, maxSec) {
    var targetSr = 22050;
    var dur = Math.min(stereoBuf.duration, maxSec || 5.0);
    var len = Math.max(1, Math.ceil(dur * targetSr));
    var OffCtor = getOfflineAudioCtor();
    var off = new OffCtor(1, len, targetSr);
    var src = off.createBufferSource();
    src.buffer = stereoBuf;
    src.connect(off.destination);
    src.start(0);
    return await off.startRendering();
  }

  async function exportEditorWav() {
    if (!editor.buffer) return;
    var t0 = performance.now();
    var selOnly = !!(exportSelOnlyEl && exportSelOnlyEl.checked && hasSelection());
    var fname = buildExportFilename('wav');
    API.progress.show('Offline рендер WAV...', 'Применение Speed / EQ / Reverb через OfflineAudioContext', 35);
    try {
      var rendered = await renderEditorOffline({ selectionOnly: selOnly });
      if (!rendered) { API.progress.hide(); return; }
      API.progress.update(80, 'Кодирование 16-bit PCM Stereo WAV...');
      var wavBlob = encodeWav16Bit(rendered);
      API.progress.update(100, 'Готово');
      API.downloadBlob(wavBlob, fname);
      var ms = Math.round(performance.now() - t0);
      setTimeout(function () { API.progress.hide(); }, 200);
      API.toast('Скачан ' + fname + ' · ' + API.fmtBytes(wavBlob.size) + ' (' + ms + ' мс)', 'ok');
    } catch (err) {
      API.progress.hide();
      API.toast('Ошибка офлайн-рендера WAV', 'err');
    }
  }

  async function exportDiscordSoundboardMonoWav() {
    if (!editor.buffer) return;
    var t0 = performance.now();
    var selOnly = !!(exportSelOnlyEl && exportSelOnlyEl.checked && hasSelection());
    var fname = buildExportFilename('wav', 'discord-5s-22k');
    API.progress.show('Рендер 5с Mono WAV (Discord)...', 'Офлайн-рендер FX + 22.05 kHz Mono (<= 220 KB)', 35);
    try {
      var rendered = await renderEditorOffline({ selectionOnly: selOnly, maxSeconds: 5.0 });
      if (!rendered) { API.progress.hide(); return; }
      API.progress.update(70, 'Даунмикс в 22.05 kHz 16-bit Mono WAV...');
      var monoBuf = await renderMono22kBuffer(rendered, 5.0);
      var wavBlob = encodeWav16Bit(monoBuf);
      API.progress.update(100, 'Готово');
      API.downloadBlob(wavBlob, fname);
      var ms = Math.round(performance.now() - t0);
      setTimeout(function () { API.progress.hide(); }, 200);
      var okLimit = wavBlob.size <= 512 * 1024;
      API.toast(
        'Скачан ' + fname + ' · ' + API.fmtBytes(wavBlob.size) + (okLimit ? ' (проходит лимит Discord <= 512 KB, ' + ms + ' мс)' : ' (>512 KB)'),
        okLimit ? 'ok' : 'warn'
      );
    } catch (err) {
      API.progress.hide();
      API.toast('Ошибка экспорта 5с Mono WAV', 'err');
    }
  }

  async function exportDiscordSoundboardWebm() {
    if (!editor.buffer) return;
    var selOnly = !!(exportSelOnlyEl && exportSelOnlyEl.checked && hasSelection());
    var opusInfo = detectDiscordOpusMime();
    if (!opusInfo.mime) {
      await exportDiscordSoundboardMonoWav();
      return;
    }

    API.progress.show('Рендер Discord Soundboard...', 'Обработка FX через OfflineAudioContext (макс 5.0с)', 15);
    try {
      var rendered = await renderEditorOffline({ selectionOnly: selOnly, maxSeconds: 5.0 });
      if (!rendered) { API.progress.hide(); return; }

      var ctx = ensureAudioCtx();
      var dest = ctx.createMediaStreamDestination();
      var src = ctx.createBufferSource();
      src.buffer = rendered;
      src.connect(dest);

      var recorder = new MediaRecorder(dest.stream, { mimeType: opusInfo.mime, audioBitsPerSecond: 96000 });
      var chunks = [];
      recorder.ondataavailable = function (ev) {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      var totalMs = Math.max(200, Math.round(rendered.duration * 1000));
      var startedAt = performance.now();
      var fmtLabel = opusInfo.isOgg ? 'OGG Opus' : 'WebM Opus';
      var ticker = setInterval(function () {
        var frac = clamp((performance.now() - startedAt) / totalMs, 0, 0.98);
        API.progress.update(20 + frac * 76, 'Кодирование ' + fmtLabel + ' (<512 KB)... ' + Math.round(frac * 100) + '%');
      }, 60);

      var doneBlob = await new Promise(function (resolve) {
        recorder.onstop = function () {
          clearInterval(ticker);
          resolve(new Blob(chunks, { type: opusInfo.mime }));
        };
        src.onended = function () {
          setTimeout(function () {
            if (recorder.state !== 'inactive') recorder.stop();
          }, 90);
        };
        recorder.start(100);
        src.start(0);
      });

      var fname = buildExportFilename(opusInfo.ext, 'soundboard');
      API.progress.update(100, 'Готово · ' + API.fmtBytes(doneBlob.size));
      API.downloadBlob(doneBlob, fname);
      setTimeout(function () { API.progress.hide(); }, 200);
      var okLimit = doneBlob.size <= 512 * 1024;
      var suffix = opusInfo.isOgg
        ? (okLimit ? ' (OGG Opus · лимит Discord <= 512 KB)' : ' (>512 KB, обрежьте короче)')
        : ' (WebM Opus — если Discord отклонит .webm, нажмите «5с Mono WAV»)';
      API.toast('Скачан ' + fname + ' · ' + API.fmtBytes(doneBlob.size) + suffix, okLimit && opusInfo.isOgg ? 'ok' : 'warn');
    } catch (err) {
      API.progress.hide();
      API.toast('Не удалось закодировать Opus', 'err');
    }
  }

  async function handoffRenderedAudio(kind, targetUrl, renderFn, fname, btnEl) {
    if (!window.STUDIO_HANDOFF || typeof window.STUDIO_HANDOFF.save !== 'function') {
      API.toast('Модуль STUDIO_HANDOFF недоступен — скачайте WAV и откройте инструмент вручную', 'warn');
      return;
    }
    var prevHtml = btnEl ? btnEl.innerHTML : '';
    if (btnEl) {
      btnEl.disabled = true;
      btnEl.innerHTML = ICO.clock + '<span>Рендер...</span>';
    }
    API.progress.show('Подготовка передачи...', 'Офлайн-рендер WAV для ' + (kind === 'video' ? 'Видеомонтажа' : 'P2P Drop'), 45);
    try {
      var rendered = await renderFn();
      if (!rendered) {
        API.progress.hide();
        if (btnEl) { btnEl.disabled = false; btnEl.innerHTML = prevHtml; }
        return;
      }
      var wavBlob = encodeWav16Bit(rendered);
      API.progress.update(85, 'Сохранение в GigaStudio Handoff...');
      await Promise.resolve(window.STUDIO_HANDOFF.save(kind, wavBlob, {
        name: fname,
        mimeType: 'audio/wav',
        kind: 'audio',
        duration: rendered.duration,
        size: wavBlob.size,
        source: 'studio-audio'
      }));
      API.progress.hide();
      window.location.href = targetUrl;
    } catch (err) {
      API.progress.hide();
      if (btnEl) {
        btnEl.disabled = false;
        btnEl.innerHTML = prevHtml;
      }
      API.toast('Не удалось передать аудио: ' + (err && err.message ? err.message : 'ошибка хранилища'), 'err');
    }
  }

  function handoffEditorTo(kind, targetUrl, btnEl) {
    if (!editor.buffer) {
      API.toast('Сначала загрузите или синтезируйте аудио', 'warn');
      return;
    }
    var selOnly = !!(exportSelOnlyEl && exportSelOnlyEl.checked && hasSelection());
    var fname = buildExportFilename('wav');
    handoffRenderedAudio(kind, targetUrl, function () {
      return renderEditorOffline({ selectionOnly: selOnly });
    }, fname, btnEl);
  }

  function handoffBeatTo(kind, targetUrl, btnEl) {
    var fname = 'gigastudio-beat-' + seq.bpm + 'bpm.wav';
    handoffRenderedAudio(kind, targetUrl, function () {
      return renderBeatOffline(4);
    }, fname, btnEl);
  }

  function initDiscordFormatIndicator() {
    var info = detectDiscordOpusMime();
    if (exportOpusBtn) {
      if (info.mime) {
        exportOpusBtn.innerHTML = ICO.download + '<span>Discord Soundboard (' + (info.isOgg ? 'OGG Opus' : 'WebM Opus') + ')</span>';
      } else {
        exportOpusBtn.innerHTML = ICO.download + '<span>Discord Soundboard (5с WAV)</span>';
      }
    }
    if (discordFormatNoteEl) {
      if (info.isOgg) {
        discordFormatNoteEl.textContent = 'Формат: OGG Opus (.ogg) поддерживается нативно — или 5с Mono WAV (22 kHz, ~215 KB).';
      } else if (info.mime) {
        discordFormatNoteEl.textContent = 'Браузер пишет WebM Opus (без .ogg). Для 100% загрузки в Discord используйте 5с Mono WAV (~215 KB, <= 512 KB).';
      } else {
        discordFormatNoteEl.textContent = 'Opus недоступен — используется 5с Mono WAV (22 kHz, <= 220 KB, 100% совместим).';
      }
    }
  }

  // ── FX Sliders & 7 Viral Presets Binding ──────────────────────────────────────
  function syncFxControlsFromState() {
    var setVal = function (id, val) { var el = byId(id); if (el) el.value = String(val); };
    var setTxt = function (id, txt) { var el = byId(id); if (el) el.textContent = txt; };

    setVal('auFxSpeed', editor.fx.speed.toFixed(2));
    setTxt('auFxSpeedVal', editor.fx.speed.toFixed(2) + 'x');

    setVal('auFxVol', Math.round(editor.fx.volume));
    setTxt('auFxVolVal', Math.round(editor.fx.volume) + '%');

    setVal('auFxBass', editor.fx.bass);
    setTxt('auFxBassVal', (editor.fx.bass > 0 ? '+' : '') + editor.fx.bass + ' dB');

    setVal('auFxMid', editor.fx.mid);
    setTxt('auFxMidVal', (editor.fx.mid > 0 ? '+' : '') + editor.fx.mid + ' dB');

    setVal('auFxTreble', editor.fx.treble);
    setTxt('auFxTrebleVal', (editor.fx.treble > 0 ? '+' : '') + editor.fx.treble + ' dB');

    setVal('auFxReverb', Math.round(editor.fx.reverb));
    setTxt('auFxReverbVal', Math.round(editor.fx.reverb) + '%');

    setVal('auFxLpf', lpfHzToSlider(editor.fx.lpfHz));
    setTxt('auFxLpfVal', fmtHz(editor.fx.lpfHz));

    var pBtns = document.querySelectorAll('[data-au-preset]');
    for (var i = 0; i < pBtns.length; i++) {
      pBtns[i].classList.toggle('active', pBtns[i].getAttribute('data-au-preset') === editor.activePreset);
    }
    applyLiveFxUpdate();
  }

  function applyFxPreset(key) {
    var p = FX_PRESETS[key];
    if (!p) return;
    editor.fx.speed = p.speed;
    editor.fx.volume = p.volume;
    editor.fx.bass = p.bass;
    editor.fx.mid = p.mid;
    editor.fx.treble = p.treble;
    editor.fx.reverb = p.reverb;
    editor.fx.lpfHz = p.lpfHz;
    editor.activePreset = key;
    syncFxControlsFromState();
    API.toast('Пресет FX: ' + p.label, 'ok');
  }

  function bindFxSlider(id, onVal) {
    var el = byId(id);
    if (!el) return;
    el.addEventListener('input', function () {
      editor.activePreset = '';
      onVal(Number(el.value));
      syncFxControlsFromState();
    });
  }

  bindFxSlider('auFxSpeed', function (v) { editor.fx.speed = clamp(v, 0.5, 2.0); });
  var speedEl = byId('auFxSpeed');
  if (speedEl) {
    speedEl.addEventListener('change', function () {
      if (editor.isPlaying && !editor.loop) {
        startEditorPlayback(getLivePlayhead());
      }
    });
  }
  bindFxSlider('auFxVol', function (v) { editor.fx.volume = clamp(v, 0, 250); });
  bindFxSlider('auFxBass', function (v) { editor.fx.bass = clamp(v, -18, 18); });
  bindFxSlider('auFxMid', function (v) { editor.fx.mid = clamp(v, -18, 18); });
  bindFxSlider('auFxTreble', function (v) { editor.fx.treble = clamp(v, -18, 18); });
  bindFxSlider('auFxReverb', function (v) { editor.fx.reverb = clamp(v, 0, 100); });
  bindFxSlider('auFxLpf', function (v) { editor.fx.lpfHz = sliderToLpfHz(v); });

  var presetNodes = document.querySelectorAll('[data-au-preset]');
  for (var pi = 0; pi < presetNodes.length; pi++) {
    (function (btn) {
      btn.addEventListener('click', function () {
        applyFxPreset(btn.getAttribute('data-au-preset'));
      });
    })(presetNodes[pi]);
  }

  // ═════════════════════════════════════════════════════════════════════════════
  // TAB 2 — BEATMAKER & SYNTH SEQUENCER (ABLETON / FL STUDIO LITE)
  // ═════════════════════════════════════════════════════════════════════════════
  var BASS_NOTES = [
    { name: 'G1',  hz: 49.00 },
    { name: 'G#1', hz: 51.91 },
    { name: 'A#1', hz: 58.27 },
    { name: 'C2',  hz: 65.41 },
    { name: 'D#2', hz: 77.78 },
    { name: 'F2',  hz: 87.31 },
    { name: 'G2',  hz: 98.00 },
    { name: 'G#2', hz: 103.83 },
    { name: 'A#2', hz: 116.54 },
    { name: 'C3',  hz: 130.81 }
  ];

  var CHORD_PRESETS = [
    { name: 'Cm7', notes: [130.81, 155.56, 196.00, 233.08] },
    { name: 'Ab',  notes: [103.83, 130.81, 155.56, 196.00] },
    { name: 'Bb',  notes: [116.54, 146.83, 174.61, 233.08] },
    { name: 'Fm7', notes: [174.61, 207.65, 261.63, 311.13] },
    { name: 'Gm7', notes: [196.00, 233.08, 293.66, 349.23] },
    { name: 'Eb',  notes: [155.56, 196.00, 233.08, 293.66] }
  ];

  var MELODY_NOTES = [
    { name: 'C4',  hz: 261.63 },
    { name: 'D4',  hz: 293.66 },
    { name: 'D#4', hz: 311.13 },
    { name: 'F4',  hz: 349.23 },
    { name: 'G4',  hz: 392.00 },
    { name: 'G#4', hz: 415.30 },
    { name: 'A#4', hz: 466.16 },
    { name: 'C5',  hz: 523.25 },
    { name: 'D#5', hz: 622.25 },
    { name: 'G5',  hz: 783.99 }
  ];

  var SEQ_CHANNELS = [
    { id: 'kick',    name: 'Kick 808',     color: '#f43f5e', melodic: false, defaultVol: 0.96 },
    { id: 'snare',   name: 'Snare',        color: '#fb923c', melodic: false, defaultVol: 0.84 },
    { id: 'hihat',   name: 'Hi-Hat',       color: '#facc15', melodic: false, defaultVol: 0.68 },
    { id: 'openhat', name: 'Open Hat',     color: '#a3e635', melodic: false, defaultVol: 0.62 },
    { id: 'clap',    name: 'Clap',         color: '#10b981', melodic: false, defaultVol: 0.78 },
    { id: 'bass',    name: '808 Bass',     color: '#38bdf8', melodic: 'bass', defaultVol: 0.90 },
    { id: 'chords',  name: 'Synth Chords', color: '#f59e0b', melodic: 'chord', defaultVol: 0.68 },
    { id: 'melody',  name: 'Melody Pluck', color: '#e879f9', melodic: 'melody', defaultVol: 0.72 }
  ];

  function createEmptyTracks() {
    return SEQ_CHANNELS.map(function (ch) {
      var steps = new Array(16).fill(0);
      var notes = new Array(16).fill(ch.melodic === 'bass' ? 3 : ch.melodic === 'melody' ? 4 : 0);
      return {
        steps: steps,
        notes: notes,
        vol: ch.defaultVol,
        muted: false,
        solo: false
      };
    });
  }

  var seq = {
    bpm: 130,
    swing: 10,
    filterHz: 16500,
    reverb: 24,
    activePattern: 'phonk',
    tracks: createEmptyTracks(),
    brushNote: { 5: 3, 6: 0, 7: 4 },
    selectedCell: { ch: 7, step: 0 },
    isPlaying: false,
    nextStep: 0,
    nextNoteTime: 0,
    timerId: null,
    visualQueue: [],
    currentVisualStep: -1,
    bus: null,
    vuLeft: null,
    vuRight: null
  };

  var SEQ_PATTERNS = {
    phonk: {
      label: 'Phonk Drift (130 BPM)',
      bpm: 130, swing: 10, filterHz: 16500, reverb: 24,
      steps: [
        [2,0,0,1, 0,0,2,0, 1,0,0,0, 0,0,1,0], // Kick
        [0,0,0,0, 2,0,0,0, 0,0,0,0, 2,0,0,1], // Snare
        [1,1,2,1, 1,1,2,1, 1,1,2,1, 1,2,1,1], // Hi-Hat
        [0,0,0,0, 0,0,0,1, 0,0,0,0, 0,0,0,1], // Open Hat
        [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0], // Clap
        [2,0,0,1, 0,0,2,0, 1,0,1,0, 0,1,0,0], // 808 Bass
        [1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0], // Chords
        [2,0,1,0, 0,1,2,0, 1,0,2,0, 1,0,1,0]  // Melody (Memphis cowbell-lead groove)
      ],
      notes: {
        5: [3,3,3,3, 3,3,1,1, 1,1,0,0, 0,2,2,3],
        6: [0,0,0,0, 0,0,0,0, 1,1,1,1, 4,4,4,4],
        7: [4,4,7,7, 7,5,4,4, 2,2,4,4, 0,0,2,2]
      }
    },
    lofi: {
      label: 'Lo-Fi Study (82 BPM)',
      bpm: 82, swing: 28, filterHz: 5200, reverb: 38,
      steps: [
        [2,0,0,0, 0,0,0,1, 0,0,1,0, 0,0,0,0],
        [0,0,0,0, 2,0,0,0, 0,0,0,0, 2,0,0,0],
        [1,0,1,0, 1,0,1,1, 1,0,1,0, 1,0,1,0],
        [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,1,0],
        [0,0,0,0, 1,0,0,0, 0,0,0,0, 0,0,0,0],
        [1,0,0,0, 0,0,0,1, 1,0,0,0, 0,0,1,0],
        [2,0,0,0, 0,0,1,0, 2,0,0,0, 0,0,1,0],
        [0,0,1,0, 0,1,0,0, 0,0,1,0, 0,1,0,1]
      ],
      notes: {
        5: [3,3,3,3, 3,3,3,4, 5,5,5,5, 5,5,2,2],
        6: [0,0,0,0, 0,0,5,5, 3,3,3,3, 3,3,4,4],
        7: [4,4,7,7, 7,6,4,4, 5,5,4,4, 4,2,0,2]
      }
    },
    trap: {
      label: 'Trap 808 (140 BPM)',
      bpm: 140, swing: 6, filterHz: 18500, reverb: 22,
      steps: [
        [2,0,0,0, 0,0,1,0, 0,0,2,0, 0,0,0,0],
        [0,0,0,0, 0,0,0,0, 2,0,0,0, 0,0,0,0],
        [1,1,1,2, 1,1,1,1, 1,2,1,1, 2,1,2,1],
        [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
        [0,0,0,0, 0,0,0,0, 2,0,0,0, 0,0,0,1],
        [2,0,0,0, 0,0,1,0, 0,0,2,0, 0,1,0,0],
        [1,0,0,0, 0,0,0,0, 0,0,0,0, 1,0,0,0],
        [1,0,0,1, 0,0,2,0, 0,1,0,0, 1,0,1,0]
      ],
      notes: {
        5: [3,3,3,3, 3,3,3,3, 3,3,1,1, 1,6,6,6],
        6: [0,0,0,0, 0,0,0,0, 0,0,0,0, 1,1,1,1],
        7: [7,7,7,6, 6,6,4,4, 4,5,5,5, 4,4,2,2]
      }
    },
    synthwave: {
      label: 'Synthwave 80s (112 BPM)',
      bpm: 112, swing: 0, filterHz: 14500, reverb: 40,
      steps: [
        [2,0,0,0, 2,0,0,0, 2,0,0,0, 2,0,0,0],
        [0,0,0,0, 2,0,0,0, 0,0,0,0, 2,0,0,0],
        [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,1],
        [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,0],
        [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
        [2,0,1,0, 2,0,1,0, 2,0,1,0, 2,0,1,0],
        [2,0,0,0, 0,0,0,0, 2,0,0,0, 0,0,0,0],
        [1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,2,1]
      ],
      notes: {
        5: [3,3,9,9, 3,3,9,9, 1,1,7,7, 2,2,8,8],
        6: [0,0,0,0, 0,0,0,0, 1,1,1,1, 2,2,2,2],
        7: [0,2,4,7, 4,2,0,2, 5,7,8,7, 6,4,7,8]
      }
    },
    house: {
      label: 'Deep House (124 BPM)',
      bpm: 124, swing: 16, filterHz: 11200, reverb: 30,
      steps: [
        [2,0,0,0, 2,0,0,0, 2,0,0,0, 2,0,0,0],
        [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
        [1,0,0,1, 1,0,0,1, 1,0,0,1, 1,0,1,0],
        [0,0,2,0, 0,0,2,0, 0,0,2,0, 0,0,2,0],
        [0,0,0,0, 2,0,0,0, 0,0,0,0, 2,0,0,0],
        [0,0,1,0, 0,1,0,1, 0,0,2,0, 0,1,0,0],
        [2,0,0,1, 0,0,1,0, 0,0,0,1, 0,0,1,0],
        [0,0,0,0, 1,0,0,1, 0,0,0,0, 1,0,1,0]
      ],
      notes: {
        5: [3,3,3,3, 3,4,4,6, 6,6,5,5, 5,4,3,3],
        6: [0,0,0,0, 0,0,3,3, 3,3,3,4, 4,4,5,5],
        7: [4,4,4,4, 7,7,7,6, 6,6,6,6, 4,4,2,2]
      }
    },
    dnb: {
      label: 'Drum & Bass (172 BPM)',
      bpm: 172, swing: 4, filterHz: 19000, reverb: 26,
      steps: [
        [2,0,0,0, 0,0,0,0, 0,0,2,0, 0,0,0,0],
        [0,0,0,0, 2,0,0,1, 0,1,0,0, 2,0,0,1],
        [1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,2,1],
        [0,0,1,0, 0,0,0,0, 0,0,1,0, 0,0,0,0],
        [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
        [2,0,0,0, 0,0,1,0, 0,0,2,0, 0,0,1,0],
        [2,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
        [1,0,0,1, 0,0,1,0, 2,0,0,1, 0,1,0,0]
      ],
      notes: {
        5: [3,3,3,3, 3,3,4,4, 4,4,1,1, 1,1,2,2],
        6: [0,0,0,0, 0,0,0,0, 3,3,3,3, 3,3,3,3],
        7: [7,7,7,8, 8,8,9,9, 7,7,7,6, 6,4,4,4]
      }
    }
  };

  function getChannelPalette(chIdx) {
    var m = SEQ_CHANNELS[chIdx].melodic;
    if (m === 'bass') return BASS_NOTES;
    if (m === 'chord') return CHORD_PRESETS;
    if (m === 'melody') return MELODY_NOTES;
    return null;
  }

  function getStepNoteLabel(chIdx, noteIdx) {
    var pal = getChannelPalette(chIdx);
    if (!pal) return '';
    return pal[clamp(noteIdx, 0, pal.length - 1)].name;
  }

  // Pure WebAudio Synthesis for All 8 Studio Channels (Live + Offline Identical)
  function triggerSynthChannel(ctx, dryDest, wetDest, chIdx, time, vel, noteIdx, stepDur, trackVol) {
    var v = clamp(vel * trackVol, 0, 1.5);
    if (v <= 0.001) return;
    var noise = createNoiseBuffer(ctx);

    if (chIdx === 0) {
      // Kick 808: pitch-swept sub punch + transient click + warm drive
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      var shaper = ctx.createWaveShaper();
      shaper.curve = makeDistortionCurve(14);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(160, time);
      osc.frequency.exponentialRampToValueAtTime(45, time + 0.068);
      osc.frequency.exponentialRampToValueAtTime(38, time + 0.34);
      g.gain.setValueAtTime(v * 0.95, time);
      g.gain.exponentialRampToValueAtTime(0.0008, time + 0.36);
      osc.connect(shaper); shaper.connect(g); g.connect(dryDest);
      osc.start(time); osc.stop(time + 0.38);

      // Punch click
      var clk = ctx.createOscillator();
      var cg = ctx.createGain();
      clk.type = 'triangle';
      clk.frequency.setValueAtTime(900, time);
      clk.frequency.exponentialRampToValueAtTime(120, time + 0.015);
      cg.gain.setValueAtTime(v * 0.28, time);
      cg.gain.exponentialRampToValueAtTime(0.001, time + 0.018);
      clk.connect(cg); cg.connect(dryDest);
      clk.start(time); clk.stop(time + 0.02);
      return;
    }

    if (chIdx === 1) {
      // Snare: crisp bandpass noise + pitched triangle body
      var nSrc = ctx.createBufferSource();
      nSrc.buffer = noise;
      var bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1850;
      bp.Q.value = 0.85;
      var ng = ctx.createGain();
      ng.gain.setValueAtTime(v * 0.62, time);
      ng.gain.exponentialRampToValueAtTime(0.001, time + 0.19);
      nSrc.connect(bp); bp.connect(ng);
      ng.connect(dryDest); ng.connect(wetDest);
      nSrc.start(time); nSrc.stop(time + 0.21);

      var bOsc = ctx.createOscillator();
      var bg = ctx.createGain();
      bOsc.type = 'triangle';
      bOsc.frequency.setValueAtTime(215, time);
      bOsc.frequency.exponentialRampToValueAtTime(118, time + 0.08);
      bg.gain.setValueAtTime(v * 0.42, time);
      bg.gain.exponentialRampToValueAtTime(0.001, time + 0.11);
      bOsc.connect(bg); bg.connect(dryDest);
      bOsc.start(time); bOsc.stop(time + 0.12);
      return;
    }

    if (chIdx === 2 || chIdx === 3) {
      // Hi-Hat / Open Hat: metallic high-pass noise + inharmonic shimmer
      var isOpen = chIdx === 3;
      var decay = isOpen ? 0.29 : 0.046;
      var hSrc = ctx.createBufferSource();
      hSrc.buffer = noise;
      var hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = isOpen ? 6800 : 8200;
      var hg = ctx.createGain();
      hg.gain.setValueAtTime(v * (isOpen ? 0.34 : 0.28), time);
      hg.gain.exponentialRampToValueAtTime(0.0006, time + decay);
      hSrc.connect(hp); hp.connect(hg);
      hg.connect(dryDest);
      if (isOpen) hg.connect(wetDest);
      hSrc.start(time); hSrc.stop(time + decay + 0.015);

      // Metallic square partials
      var freqs = [317, 463, 629];
      for (var fi = 0; fi < freqs.length; fi++) {
        var mOsc = ctx.createOscillator();
        var mHp = ctx.createBiquadFilter();
        var mG = ctx.createGain();
        mOsc.type = 'square';
        mOsc.frequency.value = freqs[fi] * 2.2;
        mHp.type = 'highpass';
        mHp.frequency.value = 7200;
        mG.gain.setValueAtTime(v * 0.04, time);
        mG.gain.exponentialRampToValueAtTime(0.0004, time + decay * 0.85);
        mOsc.connect(mHp); mHp.connect(mG); mG.connect(dryDest);
        mOsc.start(time); mOsc.stop(time + decay);
      }
      return;
    }

    if (chIdx === 4) {
      // Clap: classic 4-burst stereo staggered filtered noise
      var bursts = [0, 0.011, 0.022, 0.034];
      for (var bi = 0; bi < bursts.length; bi++) {
        var bt = time + bursts[bi];
        var cSrc = ctx.createBufferSource();
        cSrc.buffer = noise;
        var cBp = ctx.createBiquadFilter();
        cBp.type = 'bandpass';
        cBp.frequency.value = 1200 + bi * 140;
        cBp.Q.value = 1.4;
        var cG = ctx.createGain();
        var isLast = bi === bursts.length - 1;
        cG.gain.setValueAtTime(v * (isLast ? 0.54 : 0.36), bt);
        cG.gain.exponentialRampToValueAtTime(0.001, bt + (isLast ? 0.17 : 0.028));
        cSrc.connect(cBp); cBp.connect(cG);
        cG.connect(dryDest); cG.connect(wetDest);
        cSrc.start(bt); cSrc.stop(bt + (isLast ? 0.19 : 0.035));
      }
      return;
    }

    if (chIdx === 5) {
      // 808 Bass: warm saturated sub-bass with punchy attack
      var bInfo = BASS_NOTES[clamp(noteIdx, 0, BASS_NOTES.length - 1)];
      var dur = Math.max(0.24, stepDur * 2.6);
      var sub = ctx.createOscillator();
      var harmonic = ctx.createOscillator();
      var flt = ctx.createBiquadFilter();
      var drive = ctx.createWaveShaper();
      var g = ctx.createGain();
      drive.curve = makeDistortionCurve(24);
      sub.type = 'sine';
      harmonic.type = 'triangle';
      sub.frequency.setValueAtTime(bInfo.hz * 1.18, time);
      sub.frequency.exponentialRampToValueAtTime(bInfo.hz, time + 0.032);
      harmonic.frequency.setValueAtTime(bInfo.hz * 2, time);
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(580, time);
      flt.frequency.exponentialRampToValueAtTime(220, time + dur);
      var hGain = ctx.createGain();
      hGain.gain.value = 0.28;
      g.gain.setValueAtTime(0.001, time);
      g.gain.linearRampToValueAtTime(v * 0.68, time + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, time + dur);
      sub.connect(drive);
      harmonic.connect(hGain); hGain.connect(drive);
      drive.connect(flt); flt.connect(g); g.connect(dryDest);
      sub.start(time); harmonic.start(time);
      sub.stop(time + dur + 0.02); harmonic.stop(time + dur + 0.02);
      return;
    }

    if (chIdx === 6) {
      // Synth Chords: lush detuned warm saw pad triad/7th with filter envelope
      var chInfo = CHORD_PRESETS[clamp(noteIdx, 0, CHORD_PRESETS.length - 1)];
      var cDur = Math.max(0.45, stepDur * 4.5);
      var cFlt = ctx.createBiquadFilter();
      var cGain = ctx.createGain();
      cFlt.type = 'lowpass';
      cFlt.Q.value = 1.6;
      cFlt.frequency.setValueAtTime(480, time);
      cFlt.frequency.exponentialRampToValueAtTime(3200, time + 0.09);
      cFlt.frequency.exponentialRampToValueAtTime(820, time + cDur);
      cGain.gain.setValueAtTime(0.0005, time);
      cGain.gain.linearRampToValueAtTime(v * 0.14, time + 0.025);
      cGain.gain.exponentialRampToValueAtTime(0.0008, time + cDur);
      cFlt.connect(cGain);
      cGain.connect(dryDest);
      cGain.connect(wetDest);

      for (var ci = 0; ci < chInfo.notes.length; ci++) {
        var f = chInfo.notes[ci];
        for (var det = -1; det <= 1; det += 2) {
          var o = ctx.createOscillator();
          o.type = 'sawtooth';
          o.frequency.value = f;
          o.detune.value = det * 8;
          o.connect(cFlt);
          o.start(time);
          o.stop(time + cDur + 0.03);
        }
      }
      return;
    }

    if (chIdx === 7) {
      // Melody Pluck: crisp FM bell / phonk-synth pluck lead
      var mInfo = MELODY_NOTES[clamp(noteIdx, 0, MELODY_NOTES.length - 1)];
      var mDur = Math.max(0.22, stepDur * 2.1);
      var car = ctx.createOscillator();
      var mod = ctx.createOscillator();
      var modGain = ctx.createGain();
      var outG = ctx.createGain();
      var pan = createSafePanner(ctx, ((noteIdx % 5) - 2) * 0.16);
      car.type = 'triangle';
      mod.type = 'sine';
      car.frequency.value = mInfo.hz;
      mod.frequency.value = mInfo.hz * 2.0;
      modGain.gain.setValueAtTime(mInfo.hz * 1.4, time);
      modGain.gain.exponentialRampToValueAtTime(1.0, time + 0.09);
      outG.gain.setValueAtTime(0.001, time);
      outG.gain.linearRampToValueAtTime(v * 0.36, time + 0.006);
      outG.gain.exponentialRampToValueAtTime(0.0008, time + mDur);

      mod.connect(modGain);
      modGain.connect(car.frequency);
      car.connect(outG);
      outG.connect(pan);
      pan.connect(dryDest);
      pan.connect(wetDest);
      car.start(time); mod.start(time);
      car.stop(time + mDur + 0.02); mod.stop(time + mDur + 0.02);
    }
  }

  function buildSeqMasterBus(ctx, destNode, irBuffer) {
    var dryIn = ctx.createGain();
    var wetIn = ctx.createGain();

    var convolver = ctx.createConvolver();
    convolver.buffer = irBuffer;
    var wetGain = ctx.createGain();
    wetGain.gain.value = clamp(seq.reverb / 100, 0, 1) * 0.9;

    var masterFilter = ctx.createBiquadFilter();
    masterFilter.type = 'lowpass';
    masterFilter.frequency.value = clamp(seq.filterHz, 320, 20000);
    masterFilter.Q.value = seq.filterHz < 16000 ? 1.8 : 0.707;

    var limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -2.0;
    limiter.knee.value = 6;
    limiter.ratio.value = 10;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.1;

    dryIn.connect(masterFilter);
    wetIn.connect(convolver);
    convolver.connect(wetGain);
    wetGain.connect(masterFilter);
    masterFilter.connect(limiter);
    limiter.connect(destNode);

    return {
      dryIn: dryIn,
      wetIn: wetIn,
      wetGain: wetGain,
      masterFilter: masterFilter,
      limiter: limiter
    };
  }

  function ensureLiveSeqBus() {
    var ctx = ensureAudioCtx();
    if (!ctx) return null;
    if (!seq.bus) {
      var tap = ctx.createGain();
      var splitter = ctx.createChannelSplitter(2);
      var anL = ctx.createAnalyser();
      var anR = ctx.createAnalyser();
      anL.fftSize = 512;
      anR.fftSize = 512;
      splitter.connect(anL, 0);
      splitter.connect(anR, 1);
      tap.connect(masterOutGain);
      tap.connect(splitter);
      seq.vuLeft = anL;
      seq.vuRight = anR;
      seq.bus = buildSeqMasterBus(ctx, tap, getLiveHallIr(ctx));
    }
    return seq.bus;
  }

  function updateLiveSeqMaster() {
    if (!seq.bus || !audioCtx) return;
    var now = audioCtx.currentTime;
    seq.bus.masterFilter.frequency.setTargetAtTime(clamp(seq.filterHz, 320, 20000), now, 0.02);
    seq.bus.masterFilter.Q.setTargetAtTime(seq.filterHz < 16000 ? 1.8 : 0.707, now, 0.02);
    seq.bus.wetGain.gain.setTargetAtTime(clamp(seq.reverb / 100, 0, 1) * 0.9, now, 0.02);
  }

  function isChannelAudible(chIdx) {
    var anySolo = false;
    for (var i = 0; i < seq.tracks.length; i++) {
      if (seq.tracks[i].solo) { anySolo = true; break; }
    }
    if (anySolo) return seq.tracks[chIdx].solo;
    return !seq.tracks[chIdx].muted;
  }

  function scheduleSeqStep(ctx, bus, stepIdx, time, stepDur) {
    var swingOffset = (stepIdx % 2 === 1) ? (seq.swing / 100) * stepDur * 0.55 : 0;
    var t = time + swingOffset;
    for (var c = 0; c < SEQ_CHANNELS.length; c++) {
      if (!isChannelAudible(c)) continue;
      var tr = seq.tracks[c];
      var stVal = tr.steps[stepIdx];
      if (!stVal) continue;
      var vel = stVal === 2 ? 1.0 : 0.72;
      triggerSynthChannel(ctx, bus.dryIn, bus.wetIn, c, t, vel, tr.notes[stepIdx], stepDur, tr.vol);
    }
  }

  function seqLookaheadTick() {
    if (!seq.isPlaying || !audioCtx || !seq.bus) return;
    var stepDur = 60 / seq.bpm / 4;
    while (seq.nextNoteTime < audioCtx.currentTime + 0.12) {
      var st = seq.nextStep;
      var t = seq.nextNoteTime;
      scheduleSeqStep(audioCtx, seq.bus, st, t, stepDur);
      seq.visualQueue.push({ step: st, time: t });
      seq.nextNoteTime += stepDur;
      seq.nextStep = (seq.nextStep + 1) % 16;
    }
  }

  function startSequencer() {
    if (editor.isPlaying) stopEditorPlayback();
    var ctx = ensureAudioCtx();
    var bus = ensureLiveSeqBus();
    if (!ctx || !bus) return;
    updateLiveSeqMaster();

    seq.isPlaying = true;
    seq.nextStep = 0;
    seq.nextNoteTime = ctx.currentTime + 0.04;
    seq.visualQueue = [];
    seq.currentVisualStep = -1;

    if (seq.timerId) clearInterval(seq.timerId);
    seq.timerId = setInterval(seqLookaheadTick, 25);
    seqLookaheadTick();

    var btn = byId('auSeqPlayBtn');
    if (btn) {
      btn.innerHTML = ICO.stop + '<span>Стоп</span>';
      btn.classList.add('active');
    }
  }

  function stopSequencer() {
    seq.isPlaying = false;
    if (seq.timerId) {
      clearInterval(seq.timerId);
      seq.timerId = null;
    }
    seq.visualQueue = [];
    setVisualStepColumn(-1);
    var btn = byId('auSeqPlayBtn');
    if (btn) {
      btn.innerHTML = ICO.play + '<span>Играть бит</span>';
      btn.classList.remove('active');
    }
  }

  function toggleSequencer() {
    if (seq.isPlaying) stopSequencer();
    else startSequencer();
  }

  function setVisualStepColumn(stepIdx) {
    if (seq.currentVisualStep === stepIdx) return;
    var prev = seq.currentVisualStep;
    seq.currentVisualStep = stepIdx;
    if (prev >= 0) {
      var oldEls = document.querySelectorAll('[data-seq-col="' + prev + '"]');
      for (var i = 0; i < oldEls.length; i++) oldEls[i].classList.remove('playing');
    }
    if (stepIdx >= 0) {
      var newEls = document.querySelectorAll('[data-seq-col="' + stepIdx + '"]');
      for (var j = 0; j < newEls.length; j++) newEls[j].classList.add('playing');
    }
  }

  // Offline 4-Bar Beat Renderer (for WAV Export AND Direct Handoff to Waveform Editor!)
  async function renderBeatOffline(bars) {
    var numBars = bars || 4;
    var sr = 44100;
    var stepDur = 60 / seq.bpm / 4;
    var totalSteps = numBars * 16;
    var tail = seq.reverb > 0 ? 1.25 : 0.25;
    var totalDur = totalSteps * stepDur + tail;
    var OffCtor = getOfflineAudioCtor();
    var off = new OffCtor(2, Math.ceil(totalDur * sr), sr);
    var ir = createHallImpulse(off, 2.5, 2.7);
    var bus = buildSeqMasterBus(off, off.destination, ir);

    for (var s = 0; s < totalSteps; s++) {
      scheduleSeqStep(off, bus, s % 16, s * stepDur + 0.01, stepDur);
    }
    return await off.startRendering();
  }

  async function exportBeatWav() {
    var t0 = performance.now();
    API.progress.show('Рендер бита (4 такта)...', seq.bpm + ' BPM · 8 синтезированных каналов + Master FX', 35);
    try {
      var rendered = await renderBeatOffline(4);
      API.progress.update(82, 'Кодирование 16-bit Stereo WAV...');
      var blob = encodeWav16Bit(rendered);
      var fname = 'gigastudio-beat-' + seq.bpm + 'bpm.wav';
      API.downloadBlob(blob, fname);
      API.progress.update(100, 'Готово');
      var ms = Math.round(performance.now() - t0);
      setTimeout(function () { API.progress.hide(); }, 200);
      API.toast('Скачан ' + fname + ' · ' + API.fmtBytes(blob.size) + ' (' + ms + ' мс)', 'ok');
    } catch (err) {
      API.progress.hide();
      API.toast('Ошибка экспорта бита', 'err');
    }
  }

  async function sendBeatToWaveformEditor() {
    API.progress.show('Перенос бита в редактор...', 'Офлайн-рендер 4 тактов (' + seq.bpm + ' BPM)', 40);
    try {
      if (seq.isPlaying) stopSequencer();
      var rendered = await renderBeatOffline(4);
      API.progress.hide();
      editor.denoise.customProfile = null;
      updateDenoiseUI();
      setBuffer(rendered, 'beat-' + seq.bpm + 'bpm-4bars.wav', 'Бит из Секвенсора');
      switchTab('editor');
      API.toast('Бит открыт в Волновом редакторе — попробуйте Slowed+Reverb или обрезку', 'ok');
    } catch (err) {
      API.progress.hide();
      API.toast('Не удалось перенести бит в редактор', 'err');
    }
  }

  // ── Sequencer Grid DOM Builder & Interactive Painting ─────────────────────────
  var seqMatrixEl = byId('auSeqMatrix');
  var pitchBarEl = byId('auPitchBar');
  var padPaintActive = false;
  var padPaintValue = 1;

  function auditionChannel(chIdx, noteIdx) {
    var ctx = ensureAudioCtx();
    var bus = ensureLiveSeqBus();
    if (!ctx || !bus) return;
    var stepDur = 60 / seq.bpm / 4;
    var n = typeof noteIdx === 'number' ? noteIdx : (seq.brushNote[chIdx] || 0);
    triggerSynthChannel(ctx, bus.dryIn, bus.wetIn, chIdx, ctx.currentTime + 0.005, 0.85, n, stepDur, seq.tracks[chIdx].vol);
  }

  function renderPitchSelector() {
    if (!pitchBarEl) return;
    var ch = seq.selectedCell.ch;
    if (!SEQ_CHANNELS[ch] || !SEQ_CHANNELS[ch].melodic) ch = 7;
    var pal = getChannelPalette(ch);
    var curNote = seq.brushNote[ch] || 0;
    var selStep = seq.selectedCell.ch === ch ? seq.selectedCell.step : -1;
    if (selStep >= 0 && seq.tracks[ch].steps[selStep] > 0) {
      curNote = seq.tracks[ch].notes[selStep];
    }

    var chTabs = [5, 6, 7].map(function (idx) {
      var active = idx === ch ? ' active' : '';
      return '<button type="button" class="st-btn st-btn-sm' + active + '" data-pitch-ch="' + idx + '">' + SEQ_CHANNELS[idx].name + '</button>';
    }).join('');

    var chips = pal.map(function (item, idx) {
      var active = idx === curNote ? ' active' : '';
      return '<button type="button" class="au-note-chip' + active + '" data-pitch-note="' + idx + '">' + item.name + '</button>';
    }).join('');

    pitchBarEl.innerHTML =
      '<div class="st-toolbar-group"><span class="st-label" style="margin:0">Тон / Аккорд:</span>' + chTabs + '</div>' +
      '<div class="au-note-chips">' + chips + '</div>';

    var cBtns = pitchBarEl.querySelectorAll('[data-pitch-ch]');
    for (var i = 0; i < cBtns.length; i++) {
      cBtns[i].addEventListener('click', function () {
        seq.selectedCell = { ch: Number(this.getAttribute('data-pitch-ch')), step: 0 };
        renderPitchSelector();
        updateSelectedCellHighlight();
      });
    }
    var nBtns = pitchBarEl.querySelectorAll('[data-pitch-note]');
    for (var j = 0; j < nBtns.length; j++) {
      nBtns[j].addEventListener('click', function () {
        var nIdx = Number(this.getAttribute('data-pitch-note'));
        seq.brushNote[ch] = nIdx;
        if (seq.selectedCell.ch === ch && seq.tracks[ch].steps[seq.selectedCell.step] > 0) {
          seq.tracks[ch].notes[seq.selectedCell.step] = nIdx;
          refreshSinglePad(ch, seq.selectedCell.step);
        }
        auditionChannel(ch, nIdx);
        renderPitchSelector();
      });
    }
  }

  function updateSelectedCellHighlight() {
    var prev = document.querySelectorAll('.au-pad.selected-cell');
    for (var i = 0; i < prev.length; i++) prev[i].classList.remove('selected-cell');
    var target = document.querySelector('.au-pad[data-ch="' + seq.selectedCell.ch + '"][data-step="' + seq.selectedCell.step + '"]');
    if (target) target.classList.add('selected-cell');
  }

  function refreshSinglePad(chIdx, stepIdx) {
    var pad = document.querySelector('.au-pad[data-ch="' + chIdx + '"][data-step="' + stepIdx + '"]');
    if (!pad) return;
    var val = seq.tracks[chIdx].steps[stepIdx];
    pad.classList.toggle('on', val === 1);
    pad.classList.toggle('accent', val === 2);
    if (SEQ_CHANNELS[chIdx].melodic && val > 0) {
      pad.textContent = getStepNoteLabel(chIdx, seq.tracks[chIdx].notes[stepIdx]);
    } else {
      pad.textContent = val === 2 ? 'A' : '';
    }
  }

  function buildSeqMatrixDOM() {
    if (!seqMatrixEl) return;
    var html = '<div class="au-seq-header-row"><div class="st-mono st-muted" style="font-size:10.5px;padding-left:6px">КАНАЛ · M / S · VOL</div>';
    for (var s = 0; s < 16; s++) {
      var beatCls = s % 4 === 0 ? ' beat-start' : '';
      html += '<div class="au-step-num' + beatCls + '" data-seq-col="' + s + '">' + (s + 1) + '</div>';
    }
    html += '</div>';

    for (var c = 0; c < SEQ_CHANNELS.length; c++) {
      var meta = SEQ_CHANNELS[c];
      var tr = seq.tracks[c];
      var chNum = '0' + (c + 1);
      html += '<div class="au-seq-row" style="--ch-c:' + meta.color + '">';
      html += '<div class="au-ch-ctrl' + (tr.muted ? ' is-muted' : '') + '" data-ch-ctrl="' + c + '">' +
        '<span class="au-ch-idx">' + chNum + '</span>' +
        '<button type="button" class="au-ch-name" data-audition-ch="' + c + '" title="Нажмите, чтобы послушать инструмент">' + meta.name + '</button>' +
        '<button type="button" class="au-ms-btn' + (tr.muted ? ' m-on' : '') + '" data-mute-ch="' + c + '" title="Mute">M</button>' +
        '<button type="button" class="au-ms-btn' + (tr.solo ? ' s-on' : '') + '" data-solo-ch="' + c + '" title="Solo">S</button>' +
        '<input type="range" class="st-range au-ch-vol" data-vol-ch="' + c + '" min="0" max="120" value="' + Math.round(tr.vol * 100) + '" data-default="' + Math.round(meta.defaultVol * 100) + '" title="Громкость канала">' +
        '</div>';

      for (var st = 0; st < 16; st++) {
        var val = tr.steps[st];
        var beatAlt = Math.floor(st / 4) % 2 === 1 ? ' beat-alt' : '';
        var stateCls = val === 2 ? ' accent' : val === 1 ? ' on' : '';
        var lbl = meta.melodic && val > 0 ? getStepNoteLabel(c, tr.notes[st]) : (val === 2 ? 'A' : '');
        html += '<button type="button" class="au-pad' + beatAlt + stateCls + '" data-ch="' + c + '" data-step="' + st + '" data-seq-col="' + st + '">' + lbl + '</button>';
      }
      html += '</div>';
    }

    seqMatrixEl.innerHTML = html;

    // Bind channel auditions, M/S, Volume
    var audBtns = seqMatrixEl.querySelectorAll('[data-audition-ch]');
    for (var ai = 0; ai < audBtns.length; ai++) {
      audBtns[ai].addEventListener('click', function () {
        var chIdx = Number(this.getAttribute('data-audition-ch'));
        if (SEQ_CHANNELS[chIdx].melodic) {
          seq.selectedCell = { ch: chIdx, step: 0 };
          renderPitchSelector();
        }
        auditionChannel(chIdx);
      });
    }

    var mBtns = seqMatrixEl.querySelectorAll('[data-mute-ch]');
    for (var mi = 0; mi < mBtns.length; mi++) {
      mBtns[mi].addEventListener('click', function () {
        var chIdx = Number(this.getAttribute('data-mute-ch'));
        seq.tracks[chIdx].muted = !seq.tracks[chIdx].muted;
        this.classList.toggle('m-on', seq.tracks[chIdx].muted);
        var box = seqMatrixEl.querySelector('[data-ch-ctrl="' + chIdx + '"]');
        if (box) box.classList.toggle('is-muted', seq.tracks[chIdx].muted);
      });
    }

    var sBtns = seqMatrixEl.querySelectorAll('[data-solo-ch]');
    for (var si = 0; si < sBtns.length; si++) {
      sBtns[si].addEventListener('click', function () {
        var chIdx = Number(this.getAttribute('data-solo-ch'));
        seq.tracks[chIdx].solo = !seq.tracks[chIdx].solo;
        this.classList.toggle('s-on', seq.tracks[chIdx].solo);
      });
    }

    var vInputs = seqMatrixEl.querySelectorAll('[data-vol-ch]');
    for (var vi = 0; vi < vInputs.length; vi++) {
      vInputs[vi].addEventListener('input', function () {
        var chIdx = Number(this.getAttribute('data-vol-ch'));
        seq.tracks[chIdx].vol = clamp(Number(this.value) / 100, 0, 1.2);
      });
    }

    // Bind Pad clicks, drag-paint, right-click/shift-click accent, alt-click/wheel pitch
    var pads = seqMatrixEl.querySelectorAll('.au-pad');
    for (var p = 0; p < pads.length; p++) {
      (function (padEl) {
        var chIdx = Number(padEl.getAttribute('data-ch'));
        var stepIdx = Number(padEl.getAttribute('data-step'));

        padEl.addEventListener('contextmenu', function (ev) {
          ev.preventDefault();
          var cur = seq.tracks[chIdx].steps[stepIdx];
          seq.tracks[chIdx].steps[stepIdx] = cur === 2 ? 0 : 2;
          if (SEQ_CHANNELS[chIdx].melodic && seq.tracks[chIdx].steps[stepIdx] > 0) {
            seq.tracks[chIdx].notes[stepIdx] = seq.brushNote[chIdx] || 0;
            seq.selectedCell = { ch: chIdx, step: stepIdx };
            renderPitchSelector();
          }
          refreshSinglePad(chIdx, stepIdx);
          updateSelectedCellHighlight();
          if (seq.tracks[chIdx].steps[stepIdx] > 0 && !seq.isPlaying) {
            auditionChannel(chIdx, seq.tracks[chIdx].notes[stepIdx]);
          }
        });

        padEl.addEventListener('pointerdown', function (ev) {
          if (ev.button !== 0) return;
          ev.preventDefault();

          if (ev.altKey && SEQ_CHANNELS[chIdx].melodic) {
            var pal = getChannelPalette(chIdx);
            if (seq.tracks[chIdx].steps[stepIdx] === 0) seq.tracks[chIdx].steps[stepIdx] = 1;
            seq.tracks[chIdx].notes[stepIdx] = (seq.tracks[chIdx].notes[stepIdx] + 1) % pal.length;
            seq.brushNote[chIdx] = seq.tracks[chIdx].notes[stepIdx];
            seq.selectedCell = { ch: chIdx, step: stepIdx };
            refreshSinglePad(chIdx, stepIdx);
            renderPitchSelector();
            updateSelectedCellHighlight();
            auditionChannel(chIdx, seq.tracks[chIdx].notes[stepIdx]);
            return;
          }

          if (ev.shiftKey) {
            var curA = seq.tracks[chIdx].steps[stepIdx];
            seq.tracks[chIdx].steps[stepIdx] = curA === 2 ? 1 : 2;
            if (SEQ_CHANNELS[chIdx].melodic) {
              seq.selectedCell = { ch: chIdx, step: stepIdx };
              renderPitchSelector();
            }
            refreshSinglePad(chIdx, stepIdx);
            updateSelectedCellHighlight();
            if (!seq.isPlaying) auditionChannel(chIdx, seq.tracks[chIdx].notes[stepIdx]);
            return;
          }

          var nextVal = seq.tracks[chIdx].steps[stepIdx] > 0 ? 0 : 1;
          padPaintActive = true;
          padPaintValue = nextVal;
          seq.tracks[chIdx].steps[stepIdx] = nextVal;
          if (SEQ_CHANNELS[chIdx].melodic) {
            if (nextVal > 0) seq.tracks[chIdx].notes[stepIdx] = seq.brushNote[chIdx] || 0;
            seq.selectedCell = { ch: chIdx, step: stepIdx };
            renderPitchSelector();
          }
          refreshSinglePad(chIdx, stepIdx);
          updateSelectedCellHighlight();
          if (nextVal > 0 && !seq.isPlaying) {
            auditionChannel(chIdx, seq.tracks[chIdx].notes[stepIdx]);
          }
        });

        padEl.addEventListener('pointerenter', function () {
          if (!padPaintActive) return;
          if (seq.tracks[chIdx].steps[stepIdx] === padPaintValue) return;
          seq.tracks[chIdx].steps[stepIdx] = padPaintValue;
          if (SEQ_CHANNELS[chIdx].melodic && padPaintValue > 0) {
            seq.tracks[chIdx].notes[stepIdx] = seq.brushNote[chIdx] || 0;
          }
          refreshSinglePad(chIdx, stepIdx);
        });

        padEl.addEventListener('wheel', function (ev) {
          if (!SEQ_CHANNELS[chIdx].melodic) return;
          ev.preventDefault();
          var pal = getChannelPalette(chIdx);
          if (seq.tracks[chIdx].steps[stepIdx] === 0) seq.tracks[chIdx].steps[stepIdx] = 1;
          var dir = ev.deltaY < 0 ? 1 : -1;
          var next = (seq.tracks[chIdx].notes[stepIdx] + dir + pal.length) % pal.length;
          seq.tracks[chIdx].notes[stepIdx] = next;
          seq.brushNote[chIdx] = next;
          seq.selectedCell = { ch: chIdx, step: stepIdx };
          refreshSinglePad(chIdx, stepIdx);
          renderPitchSelector();
          updateSelectedCellHighlight();
          if (!seq.isPlaying) auditionChannel(chIdx, next);
        }, { passive: false });
      })(pads[p]);
    }

    renderPitchSelector();
    updateSelectedCellHighlight();
  }

  window.addEventListener('pointerup', function () { padPaintActive = false; });

  function syncSeqControlsUI() {
    var bpmSlider = byId('auSeqBpm');
    var bpmVal = byId('auSeqBpmVal');
    var swingSlider = byId('auSeqSwing');
    var swingVal = byId('auSeqSwingVal');
    var fltSlider = byId('auSeqFilter');
    var fltVal = byId('auSeqFilterVal');
    var revSlider = byId('auSeqReverb');
    var revVal = byId('auSeqReverbVal');

    if (bpmSlider) bpmSlider.value = String(seq.bpm);
    if (bpmVal) bpmVal.textContent = seq.bpm + ' BPM';
    if (swingSlider) swingSlider.value = String(seq.swing);
    if (swingVal) swingVal.textContent = seq.swing + '%';
    if (fltSlider) fltSlider.value = String(lpfHzToSlider(seq.filterHz));
    if (fltVal) fltVal.textContent = fmtHz(seq.filterHz);
    if (revSlider) revSlider.value = String(seq.reverb);
    if (revVal) revVal.textContent = seq.reverb + '%';

    var patBtns = document.querySelectorAll('[data-seq-pat]');
    for (var i = 0; i < patBtns.length; i++) {
      patBtns[i].classList.toggle('active', patBtns[i].getAttribute('data-seq-pat') === seq.activePattern);
    }
    updateLiveSeqMaster();
    updateStatusBar();
  }

  function loadSeqPattern(key, silent) {
    var pat = SEQ_PATTERNS[key];
    if (!pat) return;
    seq.bpm = pat.bpm;
    seq.swing = pat.swing;
    seq.filterHz = pat.filterHz;
    seq.reverb = pat.reverb;
    seq.activePattern = key;

    for (var c = 0; c < SEQ_CHANNELS.length; c++) {
      seq.tracks[c].steps = pat.steps[c].slice();
      seq.tracks[c].muted = false;
      seq.tracks[c].solo = false;
      if (pat.notes[c]) seq.tracks[c].notes = pat.notes[c].slice();
    }
    buildSeqMatrixDOM();
    syncSeqControlsUI();
    if (!silent) API.toast('Загружен паттерн: ' + pat.label, 'ok');
  }

  function clearSeqPattern() {
    seq.activePattern = '';
    for (var c = 0; c < SEQ_CHANNELS.length; c++) {
      seq.tracks[c].steps.fill(0);
    }
    buildSeqMatrixDOM();
    syncSeqControlsUI();
    API.toast('Сетка очищена', 'ok');
  }

  function randomizeSeqGroove() {
    seq.activePattern = '';
    var pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
    var kickPats = [
      [2,0,0,0, 0,0,1,0, 2,0,0,1, 0,0,0,0],
      [2,0,0,1, 0,0,2,0, 1,0,0,0, 0,0,1,0],
      [2,0,0,0, 2,0,0,0, 2,0,0,0, 2,0,0,1],
      [2,0,0,0, 0,0,0,0, 0,0,2,0, 0,1,0,0]
    ];
    var snarePats = [
      [0,0,0,0, 2,0,0,0, 0,0,0,0, 2,0,0,0],
      [0,0,0,0, 2,0,0,1, 0,0,0,0, 2,0,1,0],
      [0,0,0,0, 0,0,0,0, 2,0,0,0, 0,0,0,1]
    ];
    seq.tracks[0].steps = pick(kickPats).slice();
    seq.tracks[1].steps = pick(snarePats).slice();

    // Hats + Open Hat + Clap
    for (var s = 0; s < 16; s++) {
      seq.tracks[2].steps[s] = Math.random() < (s % 2 === 0 ? 0.85 : 0.45) ? (Math.random() < 0.25 ? 2 : 1) : 0;
      seq.tracks[3].steps[s] = (s % 4 === 2 && Math.random() < 0.45) ? 1 : 0;
      seq.tracks[4].steps[s] = (s === 4 || s === 12) && Math.random() < 0.75 ? 1 : 0;
    }

    // Bass follows kick + syncopation
    var bassPool = [0, 1, 2, 3, 4, 5, 6];
    var root = pick([3, 1, 0]);
    for (var b = 0; b < 16; b++) {
      var hit = seq.tracks[0].steps[b] > 0 ? (Math.random() < 0.85 ? 2 : 0) : (Math.random() < 0.22 ? 1 : 0);
      seq.tracks[5].steps[b] = hit;
      seq.tracks[5].notes[b] = b < 8 ? root : pick(bassPool);
    }

    // Chords on downbeats
    var c1 = pick([0, 1, 3]);
    var c2 = pick([1, 2, 4, 5]);
    seq.tracks[6].steps.fill(0);
    seq.tracks[6].steps[0] = 2;
    seq.tracks[6].notes[0] = c1;
    seq.tracks[6].steps[8] = 1;
    seq.tracks[6].notes[8] = c2;
    if (Math.random() < 0.45) {
      seq.tracks[6].steps[14] = 1;
      seq.tracks[6].notes[14] = pick([2, 4, 5]);
    }

    // Catchy pentatonic melody pluck
    var melPool = [0, 2, 3, 4, 6, 7, 8];
    for (var m = 0; m < 16; m++) {
      var on = Math.random() < (m % 2 === 0 ? 0.55 : 0.25);
      seq.tracks[7].steps[m] = on ? (Math.random() < 0.25 ? 2 : 1) : 0;
      seq.tracks[7].notes[m] = pick(melPool);
    }

    buildSeqMatrixDOM();
    syncSeqControlsUI();
    API.toast('Сгенерирован новый грув', 'ok');
  }

  // ── Tab Switching & Master Mute ───────────────────────────────────────────────
  function switchTab(tab) {
    activeTab = tab === 'sequencer' ? 'sequencer' : 'editor';
    if (paneEditor) paneEditor.classList.toggle('au-hidden', activeTab !== 'editor');
    if (paneSeq) paneSeq.classList.toggle('au-hidden', activeTab !== 'sequencer');
    if (tabEditorBtn) {
      tabEditorBtn.classList.toggle('active', activeTab === 'editor');
      tabEditorBtn.setAttribute('aria-selected', activeTab === 'editor' ? 'true' : 'false');
    }
    if (tabSeqBtn) {
      tabSeqBtn.classList.toggle('active', activeTab === 'sequencer');
      tabSeqBtn.setAttribute('aria-selected', activeTab === 'sequencer' ? 'true' : 'false');
    }
    if (activeTab === 'editor') {
      requestAnimationFrame(drawWaveform);
    }
    syncTopExportButton();
    updateStatusBar();
  }

  function toggleMasterMute() {
    masterMuted = !masterMuted;
    if (masterOutGain && audioCtx) {
      masterOutGain.gain.setTargetAtTime(masterMuted ? 0 : 1, audioCtx.currentTime, 0.01);
    }
    if (masterMuteBtn) {
      masterMuteBtn.innerHTML = masterMuted ? (ICO.mute + '<span>Mute</span>') : (ICO.vol + '<span>Мастер</span>');
      masterMuteBtn.classList.toggle('active', masterMuted);
    }
    API.toast(masterMuted ? 'Мастер-канал приглушён (Mute)' : 'Звук включён', masterMuted ? 'warn' : 'ok');
  }

  // ── Bind All UI Controls ──────────────────────────────────────────────────────
  if (tabEditorBtn) tabEditorBtn.addEventListener('click', function () { switchTab('editor'); });
  if (tabSeqBtn) tabSeqBtn.addEventListener('click', function () { switchTab('sequencer'); });
  if (masterMuteBtn) masterMuteBtn.addEventListener('click', toggleMasterMute);

  var openFileBtn = byId('auOpenFileBtn');
  var dropPickBtn = byId('auDropPickBtn');
  if (openFileBtn && fileInput) openFileBtn.addEventListener('click', function () { fileInput.click(); });
  if (dropPickBtn && fileInput) dropPickBtn.addEventListener('click', function (ev) { ev.stopPropagation(); fileInput.click(); });
  if (dropzoneEl && fileInput) {
    dropzoneEl.addEventListener('click', function (ev) {
      if (ev.target && ev.target.closest('button')) return;
      fileInput.click();
    });
  }
  if (fileInput) {
    fileInput.addEventListener('change', function () {
      if (fileInput.files && fileInput.files[0]) loadFileIntoEditor(fileInput.files[0]);
      fileInput.value = '';
    });
  }

  var appendBtn = byId('auAppendBtn');
  if (appendBtn && appendInput) appendBtn.addEventListener('click', function () { appendInput.click(); });
  if (appendInput) {
    appendInput.addEventListener('change', function () {
      if (appendInput.files && appendInput.files[0]) appendFileToEditor(appendInput.files[0]);
      appendInput.value = '';
    });
  }

  // Drag & Drop anywhere on Stage
  if (stageWrap) {
    var dragDepth = 0;
    stageWrap.addEventListener('dragenter', function (ev) {
      ev.preventDefault();
      dragDepth += 1;
      stageWrap.classList.add('is-drag');
      if (dropzoneEl) dropzoneEl.classList.add('is-drag');
    });
    stageWrap.addEventListener('dragover', function (ev) {
      ev.preventDefault();
      if (ev.dataTransfer) ev.dataTransfer.dropEffect = 'copy';
    });
    stageWrap.addEventListener('dragleave', function () {
      dragDepth = Math.max(0, dragDepth - 1);
      if (dragDepth === 0) {
        stageWrap.classList.remove('is-drag');
        if (dropzoneEl) dropzoneEl.classList.remove('is-drag');
      }
    });
    stageWrap.addEventListener('drop', function (ev) {
      ev.preventDefault();
      dragDepth = 0;
      stageWrap.classList.remove('is-drag');
      if (dropzoneEl) dropzoneEl.classList.remove('is-drag');
      if (ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0]) {
        loadFileIntoEditor(ev.dataTransfer.files[0]);
      }
    });
  }

  var sampleBtn = byId('auSampleBtn');
  var dropSampleBtn = byId('auDropSampleBtn');
  if (sampleBtn) sampleBtn.addEventListener('click', generateTestSample);
  if (dropSampleBtn) dropSampleBtn.addEventListener('click', function (ev) { ev.stopPropagation(); generateTestSample(); });

  var dropRecBtn = byId('auDropRecBtn');
  if (recBtn) recBtn.addEventListener('click', toggleMicRecord);
  if (dropRecBtn) dropRecBtn.addEventListener('click', function (ev) { ev.stopPropagation(); toggleMicRecord(); });

  if (playBtn) playBtn.addEventListener('click', toggleEditorPlay);
  var stopBtn = byId('auStopBtn');
  if (stopBtn) {
    stopBtn.addEventListener('click', function () {
      stopEditorPlayback();
      editor.playhead = hasSelection() ? getSelectionBounds().start : 0;
      refreshEditorUI();
    });
  }
  var toStartBtn = byId('auToStartBtn');
  if (toStartBtn) {
    toStartBtn.addEventListener('click', function () {
      editor.playhead = 0;
      if (editor.isPlaying) startEditorPlayback(0);
      else refreshEditorUI();
    });
  }
  if (loopBtn) {
    loopBtn.addEventListener('click', function () {
      editor.loop = !editor.loop;
      loopBtn.classList.toggle('active', editor.loop);
      loopBtn.setAttribute('aria-pressed', editor.loop ? 'true' : 'false');
      if (editor.isPlaying) startEditorPlayback(getLivePlayhead());
      API.toast(editor.loop ? 'Цикл включён' : 'Цикл выключен', 'ok');
    });
  }

  var zoomOutBtn = byId('auZoomOut');
  var zoomInBtn = byId('auZoomIn');
  var zoomFitBtn = byId('auZoomFit');
  if (zoomOutBtn) zoomOutBtn.addEventListener('click', function () { setZoom(editor.zoom / 2); });
  if (zoomInBtn) zoomInBtn.addEventListener('click', function () { setZoom(editor.zoom * 2); });
  if (zoomFitBtn) zoomFitBtn.addEventListener('click', function () { setZoom(1); });
  if (scrollRange) {
    scrollRange.addEventListener('input', function () {
      editor.scrollFrac = clamp(Number(scrollRange.value) / 1000, 0, 1);
      drawWaveform();
    });
  }

  // Edit toolbar buttons
  if (undoBtn) undoBtn.addEventListener('click', doUndo);
  if (redoBtn) redoBtn.addEventListener('click', doRedo);
  var bindClick = function (id, fn) { var el = byId(id); if (el) el.addEventListener('click', fn); };
  bindClick('auTrimBtn', editTrim);
  bindClick('auCutBtn', editCut);
  bindClick('auSilenceBtn', editSilence);
  bindClick('auNormBtn', editNormalize);
  bindClick('auFadeInBtn', function () { editFade('in'); });
  bindClick('auFadeOutBtn', function () { editFade('out'); });
  bindClick('auReverseBtn', editReverse);
  bindClick('auDiscord5sBtn', editDiscordSoundboard5s);
  bindClick('auDenoiseRunBtn', editSpeechDenoise);
  bindClick('auDenoiseProfileBtn', captureNoiseProfileFromSelection);
  if (denoiseResetProfileBtn) {
    denoiseResetProfileBtn.addEventListener('click', function () {
      editor.denoise.customProfile = null;
      updateDenoiseUI();
      API.toast('Профиль сброшен на автооценку шума', 'ok');
    });
  }
  if (denoiseHpfEl) {
    denoiseHpfEl.addEventListener('change', function () {
      editor.denoise.hpf80 = !!denoiseHpfEl.checked;
    });
  }
  var denoiseModeNodes = document.querySelectorAll('[data-denoise-mode]');
  for (var dni = 0; dni < denoiseModeNodes.length; dni++) {
    (function (btn) {
      btn.addEventListener('click', function () {
        var mode = btn.getAttribute('data-denoise-mode');
        if (!DENOISE_PRESETS[mode]) return;
        editor.denoise.intensity = mode;
        updateDenoiseUI();
      });
    })(denoiseModeNodes[dni]);
  }
  bindClick('auTopExportWavBtn', function () {
    if (activeTab === 'sequencer') exportBeatWav();
    else exportEditorWav();
  });
  bindClick('auExportWavBtn', exportEditorWav);
  bindClick('auExportDiscordWavBtn', exportDiscordSoundboardMonoWav);
  bindClick('auExportOpusBtn', exportDiscordSoundboardWebm);
  bindClick('auSendVideoBtn', function () { handoffEditorTo('video', '/studio/video?handoff=1', byId('auSendVideoBtn')); });
  bindClick('auSendDropBtn', function () { handoffEditorTo('drop', '/studio/drop?handoff=1', byId('auSendDropBtn')); });
  bindClick('auResetFxBtn', function () { applyFxPreset('original'); });
  if (exportSelOnlyEl) exportSelOnlyEl.addEventListener('change', updateExportMeta);

  // Sequencer controls
  bindClick('auSeqPlayBtn', toggleSequencer);
  bindClick('auSeqRandBtn', randomizeSeqGroove);
  bindClick('auSeqClearBtn', clearSeqPattern);
  bindClick('auSeqExportBtn', exportBeatWav);
  bindClick('auSeqToEditorBtn', sendBeatToWaveformEditor);
  bindClick('auSeqExportBtnSide', exportBeatWav);
  bindClick('auSeqToEditorBtnSide', sendBeatToWaveformEditor);
  bindClick('auSeqSendVideoBtn', function () { handoffBeatTo('video', '/studio/video?handoff=1', byId('auSeqSendVideoBtn')); });
  bindClick('auSeqSendDropBtn', function () { handoffBeatTo('drop', '/studio/drop?handoff=1', byId('auSeqSendDropBtn')); });
  bindClick('auBpmMinus', function () { seq.bpm = clamp(seq.bpm - 5, 65, 185); syncSeqControlsUI(); });
  bindClick('auBpmPlus', function () { seq.bpm = clamp(seq.bpm + 5, 65, 185); syncSeqControlsUI(); });

  var bpmRange = byId('auSeqBpm');
  if (bpmRange) bpmRange.addEventListener('input', function () { seq.bpm = clamp(Number(bpmRange.value), 65, 185); syncSeqControlsUI(); });
  var swingRange = byId('auSeqSwing');
  if (swingRange) swingRange.addEventListener('input', function () { seq.swing = clamp(Number(swingRange.value), 0, 50); syncSeqControlsUI(); });
  var seqFltRange = byId('auSeqFilter');
  if (seqFltRange) seqFltRange.addEventListener('input', function () { seq.filterHz = sliderToLpfHz(seqFltRange.value); syncSeqControlsUI(); });
  var seqRevRange = byId('auSeqReverb');
  if (seqRevRange) seqRevRange.addEventListener('input', function () { seq.reverb = clamp(Number(seqRevRange.value), 0, 100); syncSeqControlsUI(); });

  var patBtns = document.querySelectorAll('[data-seq-pat]');
  for (var pbi = 0; pbi < patBtns.length; pbi++) {
    (function (b) {
      b.addEventListener('click', function () {
        loadSeqPattern(b.getAttribute('data-seq-pat'), false);
      });
    })(patBtns[pbi]);
  }

  // ── Keyboard Shortcuts (Matched with Help Modal) ──────────────────────────────
  document.addEventListener('keydown', function (ev) {
    if (document.querySelector('.st-modal-backdrop.open')) return;
    var act = document.activeElement;
    if (act && (act.tagName === 'INPUT' || act.tagName === 'TEXTAREA' || act.tagName === 'SELECT')) {
      if (act.type !== 'range' && act.type !== 'checkbox') return;
    }

    if ((ev.ctrlKey || ev.metaKey) && !ev.altKey) {
      var k = ev.key.toLowerCase();
      if (k === 'z' && activeTab === 'editor') {
        ev.preventDefault();
        if (ev.shiftKey) doRedo();
        else doUndo();
        return;
      }
      if (k === 'y' && activeTab === 'editor') {
        ev.preventDefault();
        doRedo();
        return;
      }
    }

    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;

    if (ev.code === 'Space') {
      ev.preventDefault();
      if (activeTab === 'editor') toggleEditorPlay();
      else toggleSequencer();
      return;
    }
    var key = ev.key.toLowerCase();
    if (key === 'l' && activeTab === 'editor') {
      ev.preventDefault();
      if (loopBtn) loopBtn.click();
    } else if (key === 'm') {
      ev.preventDefault();
      toggleMasterMute();
    } else if (key === 'r' && activeTab === 'editor') {
      ev.preventDefault();
      toggleMicRecord();
    }
  });

  // ── 60 FPS Studio Animation Loop (Playhead, Auto-Scroll, VU Meter, Seq Sweep) ─
  function animFrame() {
    if (editor.isPlaying && editor.buffer) {
      var ph = getLivePlayhead();
      editor.playhead = ph;
      if (tcCurEl) tcCurEl.textContent = fmtTimeMs(ph);

      // Auto-follow playhead when zoomed in
      if (editor.zoom > 1.01) {
        var v = getViewRange();
        if (ph > v.end - v.span * 0.08 || ph < v.start) {
          var maxStart = Math.max(0.0001, editor.buffer.duration - v.span);
          editor.scrollFrac = clamp((ph - v.span * 0.15) / maxStart, 0, 1);
          if (scrollRange) scrollRange.value = String(Math.round(editor.scrollFrac * 1000));
        }
      }
      if (activeTab === 'editor') drawWaveform();
    }

    if (editor.isRecording && recTimerEl) {
      var recSec = (performance.now() - editor.recStartMs) / 1000;
      recTimerEl.textContent = fmtTimeMs(recSec).slice(0, 7);
    }

    if (seq.isPlaying && audioCtx) {
      var now = audioCtx.currentTime;
      var latestStep = seq.currentVisualStep;
      while (seq.visualQueue.length > 0 && seq.visualQueue[0].time <= now + 0.015) {
        latestStep = seq.visualQueue.shift().step;
      }
      if (latestStep !== seq.currentVisualStep) {
        setVisualStepColumn(latestStep);
      }
    }

    drawVuMeter();
    requestAnimationFrame(animFrame);
  }

  window.addEventListener('resize', function () {
    if (activeTab === 'editor') drawWaveform();
  });

  function checkAudioHandoff() {
    if (!window.STUDIO_HANDOFF || typeof window.STUDIO_HANDOFF.consume !== 'function') return;
    window.STUDIO_HANDOFF.consume('audio').then(function (item) {
      if (!item || !item.data || !(item.data instanceof Blob)) return;
      var meta = item.meta && typeof item.meta === 'object' ? item.meta : {};
      var mime = (typeof meta.mimeType === 'string' && meta.mimeType) || item.data.type || 'audio/wav';
      var rawName = (typeof meta.name === 'string' && meta.name.trim()) ? meta.name.trim() : 'studio-audio.wav';
      var file = (item.data instanceof File && item.data.name) ? item.data : new File([item.data], rawName, { type: mime });
      loadFileIntoEditor(file);
      try {
        var u = new URL(location.href);
        if (u.searchParams.has('handoff')) {
          u.searchParams.delete('handoff');
          history.replaceState(null, '', u.pathname + u.search + u.hash);
        }
      } catch (_e) {}
    }).catch(function () {});
  }

  // ── Boot Studio ───────────────────────────────────────────────────────────────
  loadSeqPattern('phonk', true);
  syncFxControlsFromState();
  updateDenoiseUI();
  initDiscordFormatIndicator();
  refreshEditorUI();
  updateUndoButtons();
  checkAudioHandoff();

  // ── Giga AI Live Studio Bridge ────────────────────────────────────────────────
  (function registerAudioAiBridge() {
    function numVal(v) {
      if (typeof v === 'number' && isFinite(v)) return v;
      if (typeof v === 'string' && v.trim() !== '') {
        var n = Number(v);
        if (isFinite(n)) return n;
      }
      return null;
    }

    window.GIGA_AI_STUDIO_BRIDGE = function (tool, cmd) {
      if (tool !== 'audio') return { ok: false, error: 'tool_mismatch' };
      var c = (cmd && typeof cmd === 'object') ? cmd : {};
      var applied = [];

      if (activeTab !== 'editor') {
        switchTab('editor');
      }

      if (typeof c.preset === 'string' && c.preset.trim()) {
        var pKey = c.preset.trim().toLowerCase();
        var preset = FX_PRESETS[pKey];
        if (preset) {
          editor.fx.speed = preset.speed;
          editor.fx.volume = preset.volume;
          editor.fx.bass = preset.bass;
          editor.fx.mid = preset.mid;
          editor.fx.treble = preset.treble;
          editor.fx.reverb = preset.reverb;
          editor.fx.lpfHz = preset.lpfHz;
          editor.activePreset = pKey;
          applied.push('preset:' + pKey);
        }
      }

      var customFx = false;
      var bassVal = numVal(c.bassDb !== undefined ? c.bassDb : c.bass);
      if (bassVal !== null) {
        editor.fx.bass = clamp(Math.round(bassVal), -12, 12);
        customFx = true;
        applied.push('bassDb:' + editor.fx.bass);
      }

      var midVal = numVal(c.midDb !== undefined ? c.midDb : c.mid);
      if (midVal !== null) {
        editor.fx.mid = clamp(Math.round(midVal), -12, 12);
        customFx = true;
        applied.push('midDb:' + editor.fx.mid);
      }

      var trebleVal = numVal(c.trebleDb !== undefined ? c.trebleDb : c.treble);
      if (trebleVal !== null) {
        editor.fx.treble = clamp(Math.round(trebleVal), -12, 12);
        customFx = true;
        applied.push('trebleDb:' + editor.fx.treble);
      }

      var revVal = numVal(c.reverbMix !== undefined ? c.reverbMix : c.reverb);
      if (revVal !== null) {
        editor.fx.reverb = clamp(Math.round(revVal), 0, 100);
        customFx = true;
        applied.push('reverbMix:' + editor.fx.reverb);
      }

      var spdVal = numVal(c.speed);
      var pitchVal = numVal(c.pitchSemitones);
      if (spdVal !== null || pitchVal !== null) {
        var baseSpd = spdVal !== null ? clamp(spdVal, 0.5, 2.0) : 1.0;
        var semi = pitchVal !== null ? clamp(pitchVal, -12, 12) : 0;
        var combinedRate = clamp(baseSpd * Math.pow(2, semi / 12), 0.5, 2.0);
        editor.fx.speed = Math.round(combinedRate * 100) / 100;
        customFx = true;
        if (spdVal !== null) applied.push('speed:' + editor.fx.speed.toFixed(2) + 'x');
        if (pitchVal !== null) applied.push('pitchSemitones:' + semi);
      }

      if (customFx) {
        editor.activePreset = '';
      }

      syncFxControlsFromState();

      if (c.normalize === true && editor.buffer) {
        editNormalize();
        applied.push('normalize');
      }

      API.toast('Giga AI настроил звук', 'ok');
      return { ok: true, applied: applied.length ? applied.join(', ') : 'updated' };
    };

    try {
      var rawPending = sessionStorage.getItem('giga_ai_pending_studio_cmd');
      if (rawPending) {
        var parsedPending = JSON.parse(rawPending);
        if (parsedPending && parsedPending.tool === 'audio' && typeof parsedPending.ts === 'number' && (Date.now() - parsedPending.ts) < 120000) {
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

  requestAnimationFrame(animFrame);
})();`;

function buildAudioBodyHtml(): string {
  return `<div class="au-root">
  <!-- Hidden File Inputs -->
  <input type="file" id="auFileInput" accept=".mp3,.wav,.ogg,.m4a,.flac,.webm,.mp4,.aac,audio/*,video/*" hidden>
  <input type="file" id="auAppendInput" accept=".mp3,.wav,.ogg,.m4a,.flac,.webm,.mp4,.aac,audio/*,video/*" hidden>

  <!-- Studio Mode & Top Primary Export Header -->
  <div class="au-modebar">
    <div class="st-tabs au-mode-tabs" role="tablist" aria-label="Режимы аудио-студии">
      <button type="button" class="st-tab active" id="auTabEditor" role="tab" aria-selected="true">${studioIcon('waveform', 14)}<span>Волновой редактор</span></button>
      <button type="button" class="st-tab" id="auTabSeq" role="tab" aria-selected="false">${studioIcon('grid', 14)}<span>Битмейкер</span></button>
    </div>

    <div class="au-mode-right">
      <span class="au-rec-pill au-hidden" id="auRecPill"><span class="au-rec-dot"></span>REC <span id="auRecTimer">00:00.0</span></span>
      <span class="st-badge" id="auTrackBadge">Нет файла</span>
      <button type="button" class="st-btn st-btn-sm" id="auMasterMuteBtn" title="Приглушить мастер-канал (M)">${studioIcon('volume', 13)}<span>Мастер</span></button>
      <button type="button" class="st-btn st-btn-sm au-btn-export-top" id="auTopExportWavBtn" disabled title="Офлайн-рендер трека с FX в 16-bit Stereo WAV">${studioIcon('download', 13)}<span>Экспорт WAV</span></button>
    </div>
  </div>

  <!-- ════════════════════════════════════════════════════════════════════════
       TAB 1 — WAVEFORM AUDIO EDITOR (MATTE DAW)
       ════════════════════════════════════════════════════════════════════════ -->
  <div class="au-workspace st-workspace" id="auPaneEditor">
    <div class="au-main-col">
      <!-- Unified Compact DAW Source & Surgical Edit Strip -->
      <div class="au-daw-bar">
        <div class="st-toolbar-group">
          <button type="button" class="st-btn st-btn-sm st-btn-accent" id="auOpenFileBtn" title="Открыть аудио или видео файл">${studioIcon('folder', 13)}<span>Открыть</span></button>
          <button type="button" class="st-btn st-btn-sm au-btn-rec" id="auRecBtn" title="Записать с микрофона (R)">${studioIcon('mic', 13)}<span>Запись</span></button>
          <button type="button" class="st-btn st-btn-sm" id="auSampleBtn" title="Синтезировать 8-сек стерео сэмпл">${studioIcon('music', 13)}<span>Сэмпл</span></button>
          <button type="button" class="st-btn st-btn-sm" id="auAppendBtn" data-au-needs-buf disabled title="Доклеить другой трек в конец таймлайна">${studioIcon('plus', 13)}<span>Доклеить</span></button>
          <span class="st-vdiv" aria-hidden="true"></span>
          <button type="button" class="st-btn st-btn-sm" id="auUndoBtn" disabled title="Отменить (Ctrl+Z)" aria-label="Отменить">${studioIcon('undo', 13)}</button>
          <button type="button" class="st-btn st-btn-sm" id="auRedoBtn" disabled title="Повторить (Ctrl+Shift+Z)" aria-label="Повторить">${studioIcon('redo', 13)}</button>
          <span class="st-vdiv" aria-hidden="true"></span>
          <button type="button" class="st-btn st-btn-sm" id="auTrimBtn" data-au-needs-buf disabled title="Оставить только выделенную область">${studioIcon('scissors', 13)}<span>Trim</span></button>
          <button type="button" class="st-btn st-btn-sm" id="auCutBtn" data-au-needs-buf disabled title="Вырезать выделенную область и склеить">${studioIcon('trash', 13)}<span>Cut</span></button>
          <button type="button" class="st-btn st-btn-sm" id="auSilenceBtn" data-au-needs-buf disabled title="Заглушить выделенную область">${studioIcon('volumeMute', 13)}<span>Тишина</span></button>
          <button type="button" class="st-btn st-btn-sm" id="auNormBtn" data-au-needs-buf disabled title="Нормализовать громкость до -1.0 dBFS">${GAUGE_SVG}<span>-1 dB</span></button>
          <button type="button" class="st-btn st-btn-sm" id="auFadeInBtn" data-au-needs-buf disabled title="Плавное появление">${FADE_IN_SVG}<span>Fade In</span></button>
          <button type="button" class="st-btn st-btn-sm" id="auFadeOutBtn" data-au-needs-buf disabled title="Плавное затухание">${FADE_OUT_SVG}<span>Fade Out</span></button>
          <button type="button" class="st-btn st-btn-sm" id="auReverseBtn" data-au-needs-buf disabled title="Развернуть задом наперёд">${studioIcon('rotateCw', 13)}<span>Реверс</span></button>
        </div>
        <div class="st-toolbar-group">
          <button type="button" class="st-btn st-btn-sm au-btn-discord" id="auDiscord5sBtn" data-au-needs-buf disabled title="Обрезать ровно 5.0с от плейхеда и нормализовать к -1 dB для Discord Soundboard">${studioIcon('zap', 13)}<span>5с Discord</span></button>
        </div>
      </div>

      <!-- High-DPI Stereo Waveform Stage -->
      <div class="au-stage-wrap st-stage" id="auStageWrap">
        <div class="au-empty-overlay" id="auEmptyOverlay">
          <div class="st-dropzone au-drop-card" id="auDropzone">
            <div class="st-dropzone-ic">${studioIcon('headphones', 20)}</div>
            <div class="st-dropzone-title">Перетащите аудио или видео файл сюда</div>
            <div class="st-dropzone-sub">MP3 · WAV · OGG · M4A · FLAC · WebM · MP4 (автоизвлечение звука 100% локально)</div>
            <div class="au-drop-actions">
              <button type="button" class="st-btn st-btn-accent" id="auDropPickBtn">${studioIcon('folder', 14)}<span>Выбрать файл</span></button>
              <button type="button" class="st-btn" id="auDropSampleBtn">${studioIcon('music', 14)}<span>Тестовый сэмпл (8с)</span></button>
              <button type="button" class="st-btn" id="auDropRecBtn">${studioIcon('mic', 14)}<span>Записать микрофон</span></button>
            </div>
          </div>
        </div>

        <div class="au-wave-canvas-box" id="auWaveBox" title="Клик: плейхед · Перетягивание: выделение · Двойной клик: выбрать всё · Колесо: масштаб">
          <canvas class="au-wave-canvas" id="auWaveCanvas"></canvas>
          <div class="au-sel-pill au-hidden" id="auSelPill"></div>
        </div>

        <!-- Zoom & Horizontal Scroll Bar -->
        <div class="au-scroll-strip">
          <div class="st-toolbar-group">
            <span class="st-mono st-muted" style="font-size:10.5px">Масштаб:</span>
            <button type="button" class="st-btn st-btn-sm st-btn-ghost" id="auZoomOut" title="Уменьшить масштаб">−</button>
            <span class="st-badge" id="auZoomVal">1x</span>
            <button type="button" class="st-btn st-btn-sm st-btn-ghost" id="auZoomIn" title="Увеличить масштаб (до 16x)">+</button>
            <button type="button" class="st-btn st-btn-sm st-btn-ghost" id="auZoomFit" title="Показать весь трек">100%</button>
          </div>
          <div class="au-scroll-track">
            <span class="st-mono st-muted" style="font-size:10px">Панорама</span>
            <input type="range" class="st-range" id="auScrollRange" min="0" max="1000" value="0" disabled aria-label="Прокрутка таймлайна">
          </div>
        </div>
      </div>

      <!-- Transport & Live Stereo VU Meter -->
      <div class="au-transport">
        <div class="st-toolbar-group">
          <button type="button" class="st-btn st-btn-sm" id="auToStartBtn" data-au-needs-buf disabled title="В начало" aria-label="В начало">${SKIP_START_SVG}</button>
          <button type="button" class="st-btn st-btn-accent" id="auPlayBtn" data-au-needs-buf disabled title="Воспроизведение / Пауза (Space)">${studioIcon('play', 12)}<span>Играть</span></button>
          <button type="button" class="st-btn st-btn-sm" id="auStopBtn" data-au-needs-buf disabled title="Стоп" aria-label="Стоп">${studioIcon('stop', 11)}</button>
          <button type="button" class="st-btn st-btn-sm" id="auLoopBtn" aria-pressed="false" title="Цикл выделения или всего трека (L)">${studioIcon('rotateCw', 13)}<span>Цикл</span></button>
        </div>

        <div class="au-tc-display" aria-label="Таймкод">
          <span class="au-tc-cur" id="auTcCur">00:00.000</span>
          <span class="au-tc-sep">/</span>
          <span class="au-tc-dur" id="auTcDur">00:00.000</span>
        </div>

        <div class="au-vu-box" title="Стерео пиковый VU-метр в реальном времени">
          <div class="au-vu-lbl"><span>L</span><span>R</span></div>
          <canvas class="au-vu-canvas" id="auVuCanvas" width="156" height="24"></canvas>
          <span class="au-vu-clip" id="auVuClip">CLIP</span>
        </div>
      </div>
    </div>

    <!-- Right Mastering, FX & Offline Export Sidebar -->
    <aside class="st-sidebar st-sidebar-wide" aria-label="Эффекты мастеринга и экспорт">
      <div class="st-sidebar-head">
        <span class="au-sec-title">${studioIcon('sliders', 13)}<span>МАСТЕРИНГ И FX</span></span>
        <button type="button" class="st-btn st-btn-sm st-btn-ghost" id="auResetFxBtn" title="Сбросить все эффекты">Сброс</button>
      </div>

      <details class="st-sec" open>
        <summary class="st-sec-head"><span class="au-sec-title">${studioIcon('zap', 12)}<span>Пресеты FX (8)</span></span></summary>
        <div class="st-sec-body">
          <div class="au-preset-grid">
            <button type="button" class="st-btn au-preset-btn active" data-au-preset="original">${studioIcon('sliders', 12)}<span>Оригинал</span></button>
            <button type="button" class="st-btn au-preset-btn" data-au-preset="slowed">${studioIcon('clock', 12)}<span>Slowed + Rev</span></button>
            <button type="button" class="st-btn au-preset-btn" data-au-preset="nightcore">${studioIcon('zap', 12)}<span>Nightcore</span></button>
            <button type="button" class="st-btn au-preset-btn" data-au-preset="bass">${studioIcon('volume', 12)}<span>Bass Boost</span></button>
            <button type="button" class="st-btn au-preset-btn" data-au-preset="lofi">${RADIO_SVG}<span>Lo-Fi Radio</span></button>
            <button type="button" class="st-btn au-preset-btn" data-au-preset="villain">${studioIcon('waveform', 12)}<span>Бас злодея</span></button>
            <button type="button" class="st-btn au-preset-btn" data-au-preset="chipmunk">${studioIcon('sparkles', 12)}<span>Бурундук</span></button>
            <button type="button" class="st-btn au-preset-btn" data-au-preset="broadcast">${studioIcon('mic', 12)}<span>Голос / Студия</span></button>
          </div>
        </div>
      </details>

      <details class="st-sec" open id="auDenoiseSec">
        <summary class="st-sec-head"><span class="au-sec-title">${studioIcon('sparkles', 12)}<span>Шумодав голоса</span></span></summary>
        <div class="st-sec-body">
          <div class="au-denoise-box">
            <div class="au-denoise-modes" role="group" aria-label="Интенсивность шумоподавления">
              <button type="button" class="au-denoise-mode" data-denoise-mode="soft" aria-pressed="false">Мягкий (50%)</button>
              <button type="button" class="au-denoise-mode active" data-denoise-mode="medium" aria-pressed="true">Средний (75%)</button>
              <button type="button" class="au-denoise-mode" data-denoise-mode="strong" aria-pressed="false">Сильный (95%)</button>
            </div>
            <label class="au-check-row" title="Убирает низкочастотный гул сети 50/60 Hz и стук по столу">
              <input type="checkbox" id="auDenoiseHpf" checked>
              <span>Фильтр гула 80 Hz (HPF)</span>
            </label>
            <div class="au-denoise-profile" id="auDenoiseProfileBar">
              <span id="auDenoiseProfileText">Профиль: авто (12% тихих кадров)</span>
              <button type="button" class="au-denoise-clear-prof au-hidden" id="auDenoiseResetProfileBtn" title="Сбросить на автопрофиль" aria-label="Сбросить профиль шума">${studioIcon('close', 11)}</button>
            </div>
            <button type="button" class="st-btn st-btn-accent st-btn-block" id="auDenoiseRunBtn" data-au-needs-buf disabled title="Очистить выделение или весь трек (STFT спектральное вычитание, отменяется через Ctrl+Z)">${studioIcon('sparkles', 13)}<span>Очистить шум</span></button>
            <button type="button" class="st-btn st-btn-sm st-btn-block" id="auDenoiseProfileBtn" data-au-needs-buf disabled title="Выделите ~0.5с чистого шума комнаты/вентилятора, чтобы очистить весь трек по точному профилю">${studioIcon('waveform', 13)}<span>Взять профиль из выделения</span></button>
          </div>
        </div>
      </details>

      <details class="st-sec" open>
        <summary class="st-sec-head"><span class="au-sec-title">${studioIcon('sliders', 12)}<span>Скорость, 3-Band EQ и Пространство</span></span></summary>
        <div class="st-sec-body">
          <div class="st-slider-row">
            <div class="st-slider-head">
              <span class="st-slider-label">Скорость / Питч</span>
              <span class="st-slider-val" id="auFxSpeedVal">1.00x</span>
            </div>
            <input type="range" class="st-range" id="auFxSpeed" min="0.50" max="2.00" step="0.01" value="1.00" data-default="1.00">
          </div>

          <div class="st-slider-row">
            <div class="st-slider-head">
              <span class="st-slider-label">Громкость (Limiter)</span>
              <span class="st-slider-val" id="auFxVolVal">100%</span>
            </div>
            <input type="range" class="st-range" id="auFxVol" min="0" max="250" step="1" value="100" data-default="100">
          </div>

          <div class="st-divider"></div>

          <div class="st-slider-row">
            <div class="st-slider-head">
              <span class="st-slider-label">Бас (100 Hz)</span>
              <span class="st-slider-val" id="auFxBassVal">0 dB</span>
            </div>
            <input type="range" class="st-range" id="auFxBass" min="-18" max="18" step="1" value="0" data-default="0">
          </div>

          <div class="st-slider-row">
            <div class="st-slider-head">
              <span class="st-slider-label">Середина (1 kHz)</span>
              <span class="st-slider-val" id="auFxMidVal">0 dB</span>
            </div>
            <input type="range" class="st-range" id="auFxMid" min="-18" max="18" step="1" value="0" data-default="0">
          </div>

          <div class="st-slider-row">
            <div class="st-slider-head">
              <span class="st-slider-label">Верха (8 kHz)</span>
              <span class="st-slider-val" id="auFxTrebleVal">0 dB</span>
            </div>
            <input type="range" class="st-range" id="auFxTreble" min="-18" max="18" step="1" value="0" data-default="0">
          </div>

          <div class="st-divider"></div>

          <div class="st-slider-row">
            <div class="st-slider-head">
              <span class="st-slider-label">Реверберация (Hall IR)</span>
              <span class="st-slider-val" id="auFxReverbVal">0%</span>
            </div>
            <input type="range" class="st-range" id="auFxReverb" min="0" max="100" step="1" value="0" data-default="0">
          </div>

          <div class="st-slider-row">
            <div class="st-slider-head">
              <span class="st-slider-label">Lo-Fi Low-Pass фильтр</span>
              <span class="st-slider-val" id="auFxLpfVal">Выкл (20 kHz)</span>
            </div>
            <input type="range" class="st-range" id="auFxLpf" min="0" max="100" step="1" value="100" data-default="100">
          </div>
        </div>
      </details>

      <details class="st-sec" open>
        <summary class="st-sec-head"><span class="au-sec-title">${studioIcon('download', 12)}<span>Экспорт и Передача</span></span></summary>
        <div class="st-sec-body">
          <div class="au-export-box">
            <label class="au-check-row">
              <input type="checkbox" id="auExportSelOnly">
              <span>Экспортировать только выделение</span>
            </label>
            <div class="au-export-meta" id="auExportMeta">Загрузите аудио для расчёта длительности и размера.</div>
            <button type="button" class="st-btn st-btn-accent st-btn-block" id="auExportWavBtn" data-au-needs-buf disabled>${studioIcon('download', 13)}<span>Скачать Stereo WAV</span></button>
            <div class="au-format-note" id="auDiscordFormatNote">Проверка поддержки OGG Opus...</div>
            <button type="button" class="st-btn au-btn-discord st-btn-block" id="auExportDiscordWavBtn" data-au-needs-buf disabled title="Мгновенный 5с Mono WAV 22.05 kHz (~215 KB <= 512 KB, 100% совместим с Discord)">${studioIcon('zap', 13)}<span>5с Mono WAV (22 kHz · &lt;220 KB)</span></button>
            <button type="button" class="st-btn st-btn-block" id="auExportOpusBtn" data-au-needs-buf disabled title="Офлайн рендер + Opus кодирование до 5с">${studioIcon('download', 13)}<span>Discord Soundboard (Opus)</span></button>
            <div class="st-divider"></div>
            <div class="au-handoff-row">
              <button type="button" class="st-btn st-btn-sm au-btn-handoff" id="auSendVideoBtn" data-au-needs-buf disabled title="Передать WAV с эффектами в Видеомонтаж на дорожку A1">${studioIcon('film', 13)}<span>В Видео</span></button>
              <button type="button" class="st-btn st-btn-sm au-btn-handoff" id="auSendDropBtn" data-au-needs-buf disabled title="Передать WAV с эффектами в P2P Drop">${studioIcon('send', 13)}<span>В P2P Drop</span></button>
            </div>
          </div>
        </div>
      </details>
    </aside>
  </div>

  <!-- ════════════════════════════════════════════════════════════════════════
       TAB 2 — BEATMAKER & SYNTH SEQUENCER (ABLETON / TE HARDWARE)
       ════════════════════════════════════════════════════════════════════════ -->
  <div class="au-workspace st-workspace au-hidden" id="auPaneSeq">
    <div class="au-main-col">
      <!-- Beatmaker Transport & Master Controls -->
      <div class="au-seq-top">
        <div class="st-toolbar-group">
          <button type="button" class="st-btn st-btn-accent" id="auSeqPlayBtn" title="Старт / Стоп бита (Space)">${studioIcon('play', 12)}<span>Играть бит</span></button>
          <div class="au-bpm-box">
            <button type="button" class="st-btn st-btn-sm st-btn-ghost" id="auBpmMinus" title="-5 BPM">−5</button>
            <span class="au-bpm-val" id="auSeqBpmVal">130 BPM</span>
            <input type="range" class="st-range" id="auSeqBpm" min="65" max="185" step="1" value="130" data-default="130" style="width:92px" aria-label="Темп BPM">
            <button type="button" class="st-btn st-btn-sm st-btn-ghost" id="auBpmPlus" title="+5 BPM">+5</button>
          </div>
        </div>

        <div class="st-toolbar-group">
          <button type="button" class="st-btn st-btn-sm" id="auSeqRandBtn" title="Сгенерировать случайный музыкальный грув">${studioIcon('sparkles', 13)}<span>Случайный грув</span></button>
          <button type="button" class="st-btn st-btn-sm st-btn-ghost" id="auSeqClearBtn" title="Очистить все шаги">${studioIcon('trash', 13)}<span>Очистить</span></button>
          <button type="button" class="st-btn st-btn-sm" id="auSeqToEditorBtn" title="Отрендерить 4 такта и открыть в Волновом редакторе для Slowed+Reverb / нарезки">${studioIcon('waveform', 13)}<span>В Редактор</span></button>
          <button type="button" class="st-btn st-btn-sm st-btn-accent" id="auSeqExportBtn" title="Офлайн-рендер 4 тактов в студийный стерео WAV">${studioIcon('download', 13)}<span>Экспорт WAV (4 такта)</span></button>
        </div>
      </div>

      <!-- 6 Instant Starter Patterns -->
      <div class="au-pattern-bar">
        <div class="au-pattern-chips">
          <span class="st-label" style="margin:0 4px 0 0">Паттерны:</span>
          <button type="button" class="st-btn st-btn-sm au-pat-btn active" data-seq-pat="phonk">Phonk Drift (130)</button>
          <button type="button" class="st-btn st-btn-sm au-pat-btn" data-seq-pat="lofi">Lo-Fi Study (82)</button>
          <button type="button" class="st-btn st-btn-sm au-pat-btn" data-seq-pat="trap">Trap 808 (140)</button>
          <button type="button" class="st-btn st-btn-sm au-pat-btn" data-seq-pat="synthwave">Synthwave 80s (112)</button>
          <button type="button" class="st-btn st-btn-sm au-pat-btn" data-seq-pat="house">Deep House (124)</button>
          <button type="button" class="st-btn st-btn-sm au-pat-btn" data-seq-pat="dnb">Drum &amp; Bass (172)</button>
        </div>
      </div>

      <!-- Interactive Note / Chord Selector Bar for Melodic Channels -->
      <div class="au-pitch-bar" id="auPitchBar"></div>

      <!-- 8-Channel x 16-Step Hardware Sequencer Matrix -->
      <div class="au-seq-grid-scroll">
        <div class="au-seq-matrix" id="auSeqMatrix"></div>
        <div class="au-seq-hint">
          <span><strong>ЛКМ / протяжка</strong> — рисовать шаги · <strong>ПКМ / Shift+клик</strong> — акцент (A) · <strong>Колесо / Alt+клик</strong> на басе, аккордах и мелодии — сменить ноту</span>
          <span class="st-mono">100% WebAudio Synth · 0 внешних сэмплов</span>
        </div>
      </div>
    </div>

    <!-- Right Beatmaker Master Rack Sidebar -->
    <aside class="st-sidebar st-sidebar-narrow" aria-label="Мастер-секция битмейкера">
      <div class="st-sidebar-head">
        <span class="au-sec-title">${studioIcon('sliders', 13)}<span>МАСТЕР-ШИНА БИТА</span></span>
      </div>

      <details class="st-sec" open>
        <summary class="st-sec-head"><span class="au-sec-title">${studioIcon('waveform', 12)}<span>Грув и Мастер FX</span></span></summary>
        <div class="st-sec-body">
          <div class="st-slider-row">
            <div class="st-slider-head">
              <span class="st-slider-label">Swing (Свинг грува)</span>
              <span class="st-slider-val" id="auSeqSwingVal">10%</span>
            </div>
            <input type="range" class="st-range" id="auSeqSwing" min="0" max="50" step="1" value="10" data-default="0">
          </div>

          <div class="st-slider-row">
            <div class="st-slider-head">
              <span class="st-slider-label">Master Filter (LPF)</span>
              <span class="st-slider-val" id="auSeqFilterVal">16.5 kHz</span>
            </div>
            <input type="range" class="st-range" id="auSeqFilter" min="0" max="100" step="1" value="95" data-default="100">
          </div>

          <div class="st-slider-row">
            <div class="st-slider-head">
              <span class="st-slider-label">Master Reverb (Hall)</span>
              <span class="st-slider-val" id="auSeqReverbVal">24%</span>
            </div>
            <input type="range" class="st-range" id="auSeqReverb" min="0" max="100" step="1" value="24" data-default="20">
          </div>
        </div>
      </details>

      <details class="st-sec" open>
        <summary class="st-sec-head"><span class="au-sec-title">${GAUGE_SVG}<span>Уровень мастер-шины</span></span></summary>
        <div class="st-sec-body">
          <div class="au-vu-box" style="min-width:0;width:100%;justify-content:space-between">
            <div class="au-vu-lbl"><span>L</span><span>R</span></div>
            <canvas class="au-vu-canvas" id="auSeqVuCanvas" width="190" height="24" style="flex:1 1 auto;width:100%"></canvas>
          </div>
        </div>
      </details>

      <details class="st-sec" open>
        <summary class="st-sec-head"><span class="au-sec-title">${studioIcon('download', 12)}<span>Экспорт и Передача</span></span></summary>
        <div class="st-sec-body">
          <div class="au-export-meta">
            Рендерит 4 полных такта (64 шага) со свингом, микшером, фильтром и ревербом через <strong>OfflineAudioContext</strong>.
          </div>
          <button type="button" class="st-btn st-btn-accent st-btn-block" id="auSeqExportBtnSide">${studioIcon('download', 13)}<span>Экспорт 4 тактов (WAV)</span></button>
          <button type="button" class="st-btn st-btn-block" id="auSeqToEditorBtnSide">${studioIcon('waveform', 13)}<span>В Волновой редактор</span></button>
          <div class="au-handoff-row">
            <button type="button" class="st-btn st-btn-sm au-btn-handoff" id="auSeqSendVideoBtn" title="Отрендерить бит и передать в Видеомонтаж">${studioIcon('film', 13)}<span>В Видео</span></button>
            <button type="button" class="st-btn st-btn-sm au-btn-handoff" id="auSeqSendDropBtn" title="Отрендерить бит и передать в P2P Drop">${studioIcon('send', 13)}<span>В P2P Drop</span></button>
          </div>
        </div>
      </details>
    </aside>
  </div>

  <!-- Studio Status Bar -->
  <div class="st-statusbar">
    <span id="auStatusLeft">GigaStudio Audio · WebAudio Engine</span>
    <span id="auStatusRight">Space: Старт/Пауза · L: Цикл · M: Mute · R: Запись</span>
  </div>
</div>`;
}

export function renderStudioAudioPage(options?: RenderStudioAudioOptions): string {
  return renderStudioPage({
    activeTool: 'audio',
    title: 'Аудио и Битмейкер — GigaStudio Audio',
    subtitle:
      'Студийный волновой аудиоредактор и 8-канальный синт-битмейкер на Web Audio API — без водяных знаков и загрузок на сервер.',
    bodyHtml: buildAudioBodyHtml(),
    extraCss: STUDIO_AUDIO_CSS,
    clientScript: STUDIO_AUDIO_CLIENT_SCRIPT,
    publicBaseUrl: options?.publicBaseUrl,
  });
}
