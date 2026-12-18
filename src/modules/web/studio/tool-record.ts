/**
 * GigaStudio Screen & Webcam Recorder (`/studio/record`) —
 * Loom / Mini-OBS в браузере: композитинг экрана + кружочек веб-камеры PiP +
 * WebAudio микшер (системный звук + микрофон со стерео VU-метром) +
 * живой маркер аннотаций + пресет Discord (<9.5 МБ) + мгновенный handoff.
 */

import { renderStudioPage } from './studio-shell.js';
import { studioIcon } from './studio-icons.js';

function grSvg(paths: string, size = 14): string {
  return `<svg class="st-ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
}

const GR_ICO = {
  radio: '<circle cx="12" cy="12" r="2" fill="currentColor" stroke="none"/><path d="M8.5 8.5a5 5 0 0 0 0 7"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M5.6 5.6a9 9 0 0 0 0 12.8"/><path d="M18.4 5.6a9 9 0 0 1 0 12.8"/>',
  arrowUpRight: '<path d="M5 19 19 5"/><path d="M9 5h10v10"/>',
  circle: '<circle cx="12" cy="12" r="8"/>',
  rect: '<rect x="4" y="5" width="16" height="14" rx="2"/>',
  flipH: '<path d="M12 3v18"/><path d="M8 7l-5 5 5 5V7z"/><path d="M16 7l5 5-5 5V7z"/>',
  cornerTL: '<rect x="3" y="4" width="18" height="16" rx="2"/><rect x="6" y="7" width="5" height="4" rx="1" fill="currentColor" stroke="none"/>',
  cornerTR: '<rect x="3" y="4" width="18" height="16" rx="2"/><rect x="13" y="7" width="5" height="4" rx="1" fill="currentColor" stroke="none"/>',
  cornerBL: '<rect x="3" y="4" width="18" height="16" rx="2"/><rect x="6" y="13" width="5" height="4" rx="1" fill="currentColor" stroke="none"/>',
  cornerBR: '<rect x="3" y="4" width="18" height="16" rx="2"/><rect x="13" y="13" width="5" height="4" rx="1" fill="currentColor" stroke="none"/>',
} as const;

export interface StudioRecordPageOptions {
  publicBaseUrl?: string | null;
}

const STUDIO_RECORD_CSS = `
.gr-app {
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

.gr-app .st-ico {
  display: inline-block;
  flex-shrink: 0;
  vertical-align: middle;
}

/* ── Top Studio Control Strip ── */
.gr-toolbar {
  flex: 0 0 auto;
  min-height: 44px;
  padding: 5px 12px;
  background: var(--st-panel, #13151a);
  border-bottom: 1px solid var(--st-line, rgba(255, 255, 255, 0.09));
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.gr-tb-group {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.gr-studio-tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 28px;
  padding: 0 9px;
  border-radius: 6px;
  background: rgba(244, 63, 94, 0.12);
  border: 1px solid rgba(244, 63, 94, 0.34);
  font-family: var(--st-brand);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: #ffe4e6;
  white-space: nowrap;
}

.gr-state-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 26px;
  padding: 0 9px;
  border-radius: 999px;
  border: 1px solid var(--st-line);
  background: #0d0f14;
  font-family: var(--st-mono);
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.05em;
  color: var(--st-muted);
  white-space: nowrap;
}
.gr-state-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--st-muted);
  flex-shrink: 0;
}
.gr-state-pill.is-ready {
  border-color: rgba(34, 197, 94, 0.32);
  background: rgba(34, 197, 94, 0.1);
  color: #86efac;
}
.gr-state-pill.is-ready .gr-state-dot {
  background: #22c55e;
  box-shadow: 0 0 8px rgba(34, 197, 94, 0.75);
}
.gr-state-pill.is-count {
  border-color: rgba(245, 158, 11, 0.45);
  background: rgba(245, 158, 11, 0.14);
  color: #fde68a;
}
.gr-state-pill.is-count .gr-state-dot {
  background: #f59e0b;
  animation: grRecPulse 0.7s ease-in-out infinite;
}
.gr-state-pill.is-rec {
  border-color: rgba(244, 63, 94, 0.65);
  background: rgba(244, 63, 94, 0.2);
  color: #fecdd3;
}
.gr-state-pill.is-rec .gr-state-dot {
  background: #f43f5e;
  box-shadow: 0 0 10px #f43f5e;
  animation: grRecPulse 1s ease-in-out infinite;
}
.gr-state-pill.is-paused {
  border-color: rgba(245, 158, 11, 0.5);
  background: rgba(245, 158, 11, 0.16);
  color: #fcd34d;
}
.gr-state-pill.is-paused .gr-state-dot {
  background: #f59e0b;
}
.gr-state-pill.is-review {
  border-color: rgba(56, 189, 248, 0.45);
  background: rgba(56, 189, 248, 0.14);
  color: #bae6fd;
}
.gr-state-pill.is-review .gr-state-dot {
  background: #38bdf8;
  box-shadow: 0 0 8px rgba(56, 189, 248, 0.7);
}

@keyframes grRecPulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.35; transform: scale(0.84); }
}

.gr-discord-pill {
  height: 28px;
  padding: 0 10px;
  border-radius: 6px;
  border: 1px solid rgba(88, 101, 242, 0.36);
  background: rgba(88, 101, 242, 0.12);
  color: #c7d2fe;
  font-size: 11.5px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.14s, border-color 0.14s, box-shadow 0.14s, color 0.14s;
}
.gr-discord-pill:hover {
  background: rgba(88, 101, 242, 0.22);
  border-color: rgba(129, 140, 248, 0.65);
  color: #ffffff;
}
.gr-discord-pill.active {
  background: #5865f2;
  border-color: #818cf8;
  color: #ffffff;
  box-shadow: 0 0 14px rgba(88, 101, 242, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.24);
}

.gr-telemetry-top {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 3px 10px;
  border-radius: 6px;
  background: #0d0f14;
  border: 1px solid var(--st-line);
  font-family: var(--st-mono);
  font-size: 11.5px;
  font-variant-numeric: tabular-nums;
}
.gr-tel-sep {
  width: 1px;
  height: 12px;
  background: var(--st-line);
}
.gr-tel-time {
  color: #f8fafc;
  font-weight: 700;
  min-width: 56px;
  text-align: center;
}
.gr-tel-size {
  color: #cbd5e1;
  font-weight: 600;
}
.gr-tel-size.is-warn { color: #fcd34d; }
.gr-tel-size.is-danger { color: #fca5a5; }

/* ── Main 3-Column Darkroom Grid ── */
.gr-workspace {
  flex: 1 1 auto;
  min-height: 0;
  display: grid;
  grid-template-columns: 284px minmax(0, 1fr) 298px;
  gap: 1px;
  background: var(--st-line, rgba(255, 255, 255, 0.09));
  overflow: hidden;
}

.gr-panel {
  min-height: 0;
  background: var(--st-panel, #13151a);
  display: flex;
  flex-direction: column;
  overflow-y: auto;
  overflow-x: hidden;
  padding-bottom: 28px;
}
.gr-panel > * {
  flex-shrink: 0;
}
.gr-panel > details.st-sec:last-child {
  margin-bottom: 18px;
}
.gr-panel .st-sec-head {
  gap: 6px;
}
.gr-sec-title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.gr-panel .st-sec-body {
  padding-bottom: 14px;
}
.gr-panel .st-tabs {
  flex-wrap: wrap;
}
.gr-panel .st-tab {
  min-width: 0;
  padding: 0 7px;
  font-size: 11px;
}

.gr-center {
  min-width: 0;
  min-height: 0;
  background: var(--st-bg, #0b0c0f);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

/* ── Source Cards (Left Panel) ── */
.gr-src-card {
  border-radius: var(--st-radius);
  border: 1px solid var(--st-line);
  background: #0e1016;
  padding: 9px 10px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  transition: border-color 0.14s, background 0.14s;
}
.gr-src-card.is-on {
  border-color: rgba(34, 197, 94, 0.42);
  background: linear-gradient(180deg, rgba(34, 197, 94, 0.06), #0e1016);
}
.gr-src-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.gr-src-title {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--st-ink);
  min-width: 0;
}
.gr-src-meta {
  font-family: var(--st-mono);
  font-size: 10.5px;
  color: var(--st-muted);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.gr-src-pill {
  font-family: var(--st-mono);
  font-size: 9.5px;
  font-weight: 700;
  padding: 2px 6px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid var(--st-line);
  color: var(--st-muted);
  white-space: nowrap;
}
.gr-src-card.is-on .gr-src-pill {
  background: rgba(34, 197, 94, 0.16);
  border-color: rgba(34, 197, 94, 0.42);
  color: #86efac;
}
.gr-src-actions {
  display: flex;
  gap: 6px;
}
.gr-src-actions .st-btn {
  flex: 1 1 0;
}

/* ── Audio Mixer & Stereo VU Meter ── */
.gr-vu-box {
  border-radius: var(--st-radius);
  border: 1px solid var(--st-line);
  background: #0a0c11;
  padding: 8px 9px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.gr-vu-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-family: var(--st-mono);
  font-size: 10px;
  color: var(--st-muted);
}
.gr-vu-canvas {
  width: 100%;
  height: 54px;
  border-radius: 5px;
  background: #07090d;
  border: 1px solid rgba(255, 255, 255, 0.06);
}
.gr-ch-strip {
  border-radius: var(--st-radius-sm);
  border: 1px solid var(--st-line);
  background: #0e1016;
  padding: 8px 9px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.gr-ch-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.gr-ch-name {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--st-ink);
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.gr-ch-meter {
  height: 4px;
  width: 100%;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  overflow: hidden;
}
.gr-ch-meter-fill {
  height: 100%;
  width: 0%;
  border-radius: 999px;
  background: linear-gradient(90deg, #22c55e 0%, #eab308 74%, #f43f5e 100%);
  transition: width 0.05s linear;
}
.gr-mic-denoise-row {
  margin-top: 2px;
  padding-top: 6px;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
  font-size: 11px;
  color: var(--st-ink);
}
.gr-mic-denoise-r {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.gr-gate-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: rgba(148, 163, 184, 0.25);
  border: 1px solid rgba(255, 255, 255, 0.14);
  transition: background 0.08s, box-shadow 0.08s;
}
.gr-gate-dot.is-open {
  background: #22c55e;
  border-color: #86efac;
  box-shadow: 0 0 7px rgba(34, 197, 94, 0.75);
}
.gr-gate-dot.is-gated {
  background: rgba(245, 158, 11, 0.55);
  border-color: rgba(251, 191, 36, 0.55);
}

/* ── Session Takes List ── */
.gr-takes-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.gr-take-item {
  border-radius: var(--st-radius-sm);
  border: 1px solid var(--st-line);
  background: #0e1016;
  padding: 7px 9px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  cursor: pointer;
  transition: border-color 0.12s, background 0.12s;
}
.gr-take-item:hover {
  border-color: var(--st-line-hi);
  background: #141822;
}
.gr-take-item.active {
  border-color: rgba(244, 63, 94, 0.55);
  background: rgba(244, 63, 94, 0.1);
}
.gr-take-info {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.gr-take-name {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--st-ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.gr-take-sub {
  font-family: var(--st-mono);
  font-size: 10px;
  color: var(--st-muted);
}

/* ── Center Live Composition Stage ── */
.gr-stage {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 14px;
  overflow: hidden;
  background-color: #090a0e;
  background-image:
    radial-gradient(circle at 50% 44%, rgba(244, 63, 94, 0.06), transparent 62%),
    linear-gradient(rgba(255, 255, 255, 0.022) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.022) 1px, transparent 1px);
  background-size: 100% 100%, 28px 28px, 28px 28px;
}

.gr-canvas-shell {
  position: relative;
  max-width: 100%;
  max-height: 100%;
  aspect-ratio: 16 / 9;
  width: min(100%, calc((100vh - 210px) * 16 / 9));
  border-radius: 10px;
  overflow: hidden;
  background: #07080b;
  border: 1.5px solid rgba(255, 255, 255, 0.12);
  box-shadow: 0 22px 60px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255, 255, 255, 0.06);
  transition: border-color 0.2s, box-shadow 0.2s;
}
.gr-canvas-shell.is-recording {
  border-color: rgba(244, 63, 94, 0.85);
  box-shadow: 0 0 0 2px rgba(244, 63, 94, 0.25), 0 22px 64px rgba(244, 63, 94, 0.16);
}
.gr-canvas-shell.is-paused {
  border-color: rgba(245, 158, 11, 0.85);
  box-shadow: 0 0 0 2px rgba(245, 158, 11, 0.22), 0 20px 56px rgba(0, 0, 0, 0.65);
}
.gr-canvas-shell.is-pen-mode {
  border-color: rgba(250, 204, 21, 0.78);
}

#grCanvas {
  width: 100%;
  height: 100%;
  display: block;
  touch-action: none;
  background: #07080b;
}
.gr-canvas-shell.is-pen-mode #grCanvas {
  cursor: crosshair;
}
.gr-canvas-shell.is-bubble-hover #grCanvas {
  cursor: grab;
}
.gr-canvas-shell.is-bubble-drag #grCanvas {
  cursor: grabbing;
}

.gr-stage-hud-top {
  position: absolute;
  top: 10px;
  left: 10px;
  right: 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  pointer-events: none;
  z-index: 10;
}
.gr-hud-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 5px;
  background: rgba(9, 11, 15, 0.92);
  border: 1px solid rgba(255, 255, 255, 0.24);
  backdrop-filter: blur(8px);
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.68);
  font-family: var(--st-mono);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: #f8fafc;
}
.gr-hud-chip.is-pen {
  border-color: rgba(250, 204, 21, 0.72);
  background: rgba(24, 18, 6, 0.94);
  color: #fde047;
}

/* ── Standby Quick-Start Overlay ── */
.gr-standby {
  position: absolute;
  inset: 0;
  z-index: 8;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  text-align: center;
  padding: 48px 20px 18px;
  gap: 11px;
  overflow-y: auto;
  background: radial-gradient(circle at 50% 42%, rgba(244, 63, 94, 0.07), rgba(9, 10, 14, 0.95) 68%);
  transition: opacity 0.18s ease;
}
.gr-standby.hidden {
  opacity: 0;
  pointer-events: none;
  display: none;
}
.gr-standby-icon {
  margin-top: auto;
  width: 46px;
  height: 46px;
  flex-shrink: 0;
  border-radius: 12px;
  background: #171a22;
  border: 1px solid rgba(244, 63, 94, 0.42);
  color: #f43f5e;
  display: flex;
  align-items: center;
  justify-content: center;
}
.gr-standby-title {
  margin: 0;
  font-family: var(--st-brand);
  font-size: clamp(16px, 2vw, 21px);
  font-weight: 700;
  color: #f8fafc;
}
.gr-standby-sub {
  margin: 0;
  max-width: 440px;
  font-size: 12.5px;
  color: var(--st-muted);
  line-height: 1.5;
}
.gr-standby-btns {
  margin-bottom: auto;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  flex-wrap: wrap;
}

/* ── 3-2-1 Countdown Overlay ── */
.gr-countdown {
  position: absolute;
  inset: 0;
  z-index: 14;
  display: none;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  background: rgba(7, 8, 12, 0.72);
  backdrop-filter: blur(5px);
}
.gr-countdown.open {
  display: flex;
}
.gr-count-ring {
  width: 118px;
  height: 118px;
  border-radius: 50%;
  border: 3px solid rgba(244, 63, 94, 0.82);
  background: radial-gradient(circle, rgba(244, 63, 94, 0.26), rgba(11, 12, 16, 0.88));
  box-shadow: 0 0 42px rgba(244, 63, 94, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--st-brand);
  font-size: 56px;
  font-weight: 700;
  color: #ffffff;
  animation: grCountPop 0.92s ease-out infinite;
}
@keyframes grCountPop {
  0% { transform: scale(1.16); opacity: 0.75; }
  30% { transform: scale(1); opacity: 1; }
  100% { transform: scale(0.94); opacity: 0.9; }
}
.gr-count-lbl {
  font-family: var(--st-mono);
  font-size: 12px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #fecdd3;
}

/* ── Instant Post-Recording Review Stage ── */
.gr-review {
  display: none;
  flex-direction: column;
  width: 100%;
  height: 100%;
  max-width: 1020px;
  gap: 12px;
  min-height: 0;
}
.gr-review.open {
  display: flex;
}
.gr-review-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  padding: 8px 12px;
  border-radius: var(--st-radius);
  background: var(--st-panel);
  border: 1px solid var(--st-line);
}
.gr-review-title {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-family: var(--st-brand);
  font-size: 14px;
  font-weight: 700;
}
.gr-review-video-wrap {
  flex: 1 1 auto;
  min-height: 180px;
  border-radius: 10px;
  border: 1px solid var(--st-line-hi);
  background: #050608;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 20px 54px rgba(0, 0, 0, 0.65);
}
#grPreviewVideo {
  width: 100%;
  height: 100%;
  max-height: 100%;
  object-fit: contain;
  background: #000000;
}
.gr-post-bar {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  padding: 10px 12px;
  border-radius: var(--st-radius);
  background: var(--st-panel);
  border: 1px solid var(--st-line-hi);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.45);
}
.gr-post-group {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.gr-btn-drop {
  background: rgba(245, 158, 11, 0.16);
  border-color: rgba(245, 158, 11, 0.46);
  color: #fde68a;
  font-weight: 600;
}
.gr-btn-drop:hover {
  background: #f59e0b;
  border-color: #fbbf24;
  color: #140c02;
}

/* ── Bottom Hardware Transport Dock ── */
.gr-transport {
  flex: 0 0 auto;
  min-height: 62px;
  padding: 8px 14px;
  background: var(--st-panel);
  border-top: 1px solid var(--st-line);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.gr-trans-l, .gr-trans-c, .gr-trans-r {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.gr-btn-rec {
  height: 38px;
  padding: 0 18px;
  border-radius: 999px;
  border: 1px solid #fb7185;
  background: linear-gradient(180deg, #f43f5e 0%, #dc2626 100%);
  color: #ffffff;
  font-size: 12.5px;
  font-weight: 700;
  letter-spacing: 0.01em;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  cursor: pointer;
  box-shadow: 0 2px 12px rgba(244, 63, 94, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.22);
  transition: transform 0.1s, filter 0.14s, box-shadow 0.14s;
}
.gr-btn-rec:hover {
  filter: brightness(1.07);
  box-shadow: 0 3px 16px rgba(244, 63, 94, 0.38), inset 0 1px 0 rgba(255, 255, 255, 0.28);
}
.gr-btn-rec:active { transform: scale(0.98); }
.gr-btn-rec:disabled { opacity: 0.45; pointer-events: none; }

.gr-btn-stop {
  height: 40px;
  padding: 0 16px;
  border-radius: 999px;
  border: 1px solid rgba(239, 68, 68, 0.55);
  background: rgba(239, 68, 68, 0.2);
  color: #fecaca;
  font-size: 13px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  cursor: pointer;
  transition: background 0.14s, color 0.14s;
}
.gr-btn-stop:hover {
  background: #ef4444;
  color: #ffffff;
}
.gr-btn-stop:disabled { opacity: 0.38; pointer-events: none; }

.gr-btn-pause {
  height: 40px;
  padding: 0 14px;
  border-radius: 999px;
}

.gr-discord-meter {
  width: 146px;
  display: none;
  flex-direction: column;
  gap: 3px;
}
.gr-discord-meter.show {
  display: flex;
}
.gr-discord-meter-lbl {
  display: flex;
  justify-content: space-between;
  font-family: var(--st-mono);
  font-size: 9.5px;
  color: #c7d2fe;
}
.gr-discord-bar {
  height: 5px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.1);
  overflow: hidden;
}
.gr-discord-bar-fill {
  height: 100%;
  width: 0%;
  background: linear-gradient(90deg, #5865f2, #38bdf8);
  transition: width 0.25s linear;
}
.gr-discord-bar-fill.is-warn {
  background: linear-gradient(90deg, #f59e0b, #f97316);
}
.gr-discord-bar-fill.is-danger {
  background: #ef4444;
}

/* ── Right Inspector Controls (Compact Vertical Rhythm) ── */
.gr-right .st-sidebar-head {
  padding: 8px 11px;
}
.gr-right .st-sec-head {
  padding: 7px 11px;
}
.gr-right .st-sec-body {
  padding: 6px 11px 10px;
  gap: 7px;
}
.gr-right .st-label {
  margin-bottom: 3px;
}
.gr-right .gr-pos-grid {
  gap: 5px;
}
.gr-right .gr-pos-btn {
  height: 30px;
}
.gr-right .gr-swatch {
  width: 22px;
  height: 22px;
}
.gr-right .gr-color-pick {
  width: 24px;
  height: 24px;
}
.gr-right .gr-pen-grid .st-tab {
  height: 26px;
}
.gr-right .gr-annot-note {
  padding: 4px 8px;
}
.gr-right .gr-hint {
  line-height: 1.35;
}

.gr-pos-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}
.gr-pos-btn {
  height: 34px;
  padding: 0 8px;
  border-radius: 6px;
  border: 1px solid var(--st-line);
  background: #0e1016;
  color: var(--st-muted);
  font-size: 11px;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  cursor: pointer;
  transition: background 0.12s, border-color 0.12s, color 0.12s;
}
.gr-pos-btn:hover {
  border-color: var(--st-line-hi);
  color: var(--st-ink);
  background: var(--st-panel-2);
}
.gr-pos-btn.active {
  border-color: var(--st-accent-border);
  background: var(--st-accent-soft);
  color: #ffffff;
  font-weight: 600;
}

.gr-swatch-row {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
}
.gr-swatch {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: 2px solid rgba(255, 255, 255, 0.16);
  cursor: pointer;
  padding: 0;
  transition: transform 0.12s, border-color 0.12s, box-shadow 0.12s;
}
.gr-swatch:hover {
  transform: scale(1.1);
}
.gr-swatch.active {
  border-color: #ffffff;
  box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.25);
  transform: scale(1.08);
}
.gr-color-pick {
  width: 26px;
  height: 26px;
  padding: 1px;
  border-radius: 6px;
  border: 1px solid var(--st-line-hi);
  background: #0d0f14;
  cursor: pointer;
}

.gr-check-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
  color: #cbd5e1;
  cursor: pointer;
}
.gr-check-lbl {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.gr-check-row input[type="checkbox"] {
  accent-color: var(--st-accent);
  width: 15px;
  height: 15px;
  cursor: pointer;
}

/* ── Compact Equal-Width 2x2 Annotation Tool Grid (Zero Clipping) ── */
.gr-pen-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 4px;
  width: 100%;
  padding: 3px;
  border-radius: 7px;
  background: #0d0f14;
  border: 1px solid var(--st-line);
}
.gr-pen-grid .st-tab {
  width: 100%;
  min-width: 0;
  height: 28px;
  padding: 0 6px;
  font-size: 11px;
}

.gr-annot-note {
  font-size: 11px;
  color: var(--st-muted);
  padding: 5px 8px;
  border-radius: 6px;
  background: #0d0f14;
  border: 1px solid var(--st-line);
  line-height: 1.35;
}

.gr-discord-card {
  border-radius: var(--st-radius);
  border: 1px solid rgba(88, 101, 242, 0.32);
  background: #0e1016;
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.gr-discord-card.is-on {
  border-color: rgba(129, 140, 248, 0.72);
  background: linear-gradient(180deg, rgba(88, 101, 242, 0.14), #0e1016);
}
.gr-discord-toggle {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 38px;
  padding: 6px 10px;
  border-radius: 999px;
  border: 1px solid rgba(88, 101, 242, 0.42);
  background: rgba(88, 101, 242, 0.12);
  color: #e0e7ff;
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.14s, border-color 0.14s, color 0.14s;
}
.gr-discord-toggle:hover {
  background: rgba(88, 101, 242, 0.22);
  border-color: rgba(129, 140, 248, 0.72);
}
.gr-discord-card.is-on .gr-discord-toggle {
  background: #5865f2;
  border-color: #818cf8;
  color: #ffffff;
}
.gr-discord-toggle-l {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.gr-discord-native {
  position: absolute;
  opacity: 0;
  width: 1px;
  height: 1px;
  pointer-events: none;
}
.gr-switch-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-family: var(--st-mono);
  font-size: 9.5px;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: 999px;
  background: rgba(11, 13, 18, 0.55);
  border: 1px solid rgba(255, 255, 255, 0.18);
  color: #c7d2fe;
  flex-shrink: 0;
}
.gr-discord-card.is-on .gr-switch-pill {
  background: rgba(255, 255, 255, 0.2);
  border-color: rgba(255, 255, 255, 0.38);
  color: #ffffff;
}
.gr-discord-info {
  font-family: var(--st-mono);
  font-size: 10.5px;
  color: #c7d2fe;
  line-height: 1.45;
  padding: 0 2px;
}

.gr-hint {
  font-size: 11px;
  color: var(--st-muted);
  line-height: 1.45;
  overflow-wrap: anywhere;
}

.gr-hidden {
  display: none !important;
}

/* ── Responsive Stacking ── */
@media (max-width: 1160px) {
  .gr-workspace {
    grid-template-columns: 248px minmax(0, 1fr) 264px;
  }
}

@media (max-width: 960px) {
  .gr-app {
    height: auto;
    overflow: visible;
  }
  .gr-workspace {
    display: flex;
    flex-direction: column;
    overflow: visible;
  }
  .gr-center {
    order: 1;
  }
  .gr-left {
    order: 2;
  }
  .gr-right {
    order: 3;
  }
  .gr-panel {
    overflow: visible;
  }
  .gr-canvas-shell {
    width: 100%;
  }
}
`;

function buildRecordBodyHtml(): string {
  return `<div class="gr-app" id="grApp">
  <!-- Top Studio Control Strip -->
  <div class="gr-toolbar">
    <div class="gr-tb-group">
      <span class="gr-studio-tag">${studioIcon('circleDot', 13)}<span>REC STUDIO</span></span>
      <span class="gr-state-pill" id="grStatePill"><span class="gr-state-dot" aria-hidden="true"></span><span id="grStateText">ОЖИДАНИЕ</span></span>
      <span class="st-badge" id="grSpecBadge">1280×720 · 30 FPS</span>
      <span class="st-badge" id="grCodecBadge">WEBM</span>
    </div>
    <div class="gr-tb-group">
      <button type="button" class="gr-discord-pill" id="grTopDiscordBtn" aria-pressed="false" title="Ограничить битрейт, чтобы запись поместилась в Discord (<9.5 МБ)">
        ${studioIcon('shieldCheck', 13)}<span>Режим Discord (&lt;9.5 МБ)</span>
      </button>
      <div class="gr-telemetry-top" aria-label="Таймер и размер записи">
        <span class="gr-tel-time" id="grTopTimer">00:00.0</span>
        <span class="gr-tel-sep" aria-hidden="true"></span>
        <span class="gr-tel-size" id="grTopSize">0.00 MB</span>
      </div>
    </div>
  </div>

  <!-- Main 3-Column Mini-OBS Hardware Broadcast Workspace -->
  <div class="gr-workspace">
    <!-- LEFT SIDEBAR: Sources, Audio Mixer & Session Takes -->
    <aside class="gr-panel gr-left" aria-label="Источники и аудиомикшер">
      <div class="st-sidebar-head">
        <span class="gr-sec-title">${grSvg(GR_ICO.radio, 13)}<span>Источники и звук</span></span>
        <span class="st-mono" id="grSrcCount">0 / 3</span>
      </div>

      <details class="st-sec" open>
        <summary class="st-sec-head"><span class="gr-sec-title">${studioIcon('monitor', 13)}<span>Источники захвата</span></span></summary>
        <div class="st-sec-body">
          <!-- Screen Capture Source -->
          <div class="gr-src-card" id="grCardScreen">
            <div class="gr-src-head">
              <span class="gr-src-title">${studioIcon('monitor', 14)}<span>Экран + Сист. звук</span></span>
              <span class="gr-src-pill" id="grScreenPill">ВЫКЛ</span>
            </div>
            <div class="gr-src-meta">
              <span id="grScreenMeta">Окно, вкладка или весь экран</span>
              <span id="grScreenAudioTag"></span>
            </div>
            <div class="gr-src-actions">
              <button type="button" class="st-btn st-btn-sm st-btn-accent" id="grBtnScreen">${studioIcon('monitor', 13)}<span>Выбрать экран</span></button>
              <button type="button" class="st-btn st-btn-sm gr-hidden" id="grBtnScreenSwitch" title="Выбрать другое окно или экран">${studioIcon('rotateCw', 13)}<span>Сменить</span></button>
            </div>
          </div>

          <!-- Circular Webcam Bubble Source -->
          <div class="gr-src-card" id="grCardCam">
            <div class="gr-src-head">
              <span class="gr-src-title">${studioIcon('camera', 14)}<span>Вебка-кружочек (PiP)</span></span>
              <span class="gr-src-pill" id="grCamPill">ВЫКЛ</span>
            </div>
            <div class="gr-src-meta">
              <span id="grCamMeta">Вшивается в холст кружочком</span>
            </div>
            <select class="st-select gr-hidden" id="grCamSelect" aria-label="Выбор веб-камеры"></select>
            <div class="gr-src-actions">
              <button type="button" class="st-btn st-btn-sm" id="grBtnCam">${studioIcon('camera', 13)}<span>Включить вебку</span></button>
            </div>
          </div>

          <!-- Microphone Source -->
          <div class="gr-src-card" id="grCardMic">
            <div class="gr-src-head">
              <span class="gr-src-title">${studioIcon('mic', 14)}<span>Микрофон</span></span>
              <span class="gr-src-pill" id="grMicPill">ВЫКЛ</span>
            </div>
            <div class="gr-src-meta">
              <span id="grMicMeta">Микшируется с системным звуком</span>
            </div>
            <select class="st-select gr-hidden" id="grMicSelect" aria-label="Выбор микрофона"></select>
            <div class="gr-src-actions">
              <button type="button" class="st-btn st-btn-sm" id="grBtnMic">${studioIcon('mic', 13)}<span>Включить мик</span></button>
            </div>
          </div>
        </div>
      </details>

      <!-- Live Stereo Audio Mixer & VU Meter -->
      <details class="st-sec" open>
        <summary class="st-sec-head"><span class="gr-sec-title">${studioIcon('sliders', 13)}<span>Аудиомикшер · Stereo VU</span></span></summary>
        <div class="st-sec-body">
          <div class="gr-vu-box">
            <div class="gr-vu-head">
              <span>MASTER STEREO VU (L / R)</span>
              <span id="grVuPeak">-∞ dB</span>
            </div>
            <canvas class="gr-vu-canvas" id="grVuCanvas" width="248" height="54"></canvas>
          </div>

          <!-- System Audio Channel -->
          <div class="gr-ch-strip">
            <div class="gr-ch-top">
              <span class="gr-ch-name">${studioIcon('monitor', 13)}<span>Системный звук</span></span>
              <button type="button" class="st-btn st-btn-sm st-btn-ghost" id="grSysMuteBtn" aria-pressed="false" title="Приглушить системный звук" aria-label="Приглушить системный звук">${studioIcon('volume', 14)}</button>
            </div>
            <div class="gr-ch-meter"><div class="gr-ch-meter-fill" id="grSysMeter"></div></div>
            <div class="st-slider-row">
              <div class="st-slider-head">
                <span class="st-slider-label">Громкость</span>
                <span class="st-slider-val" id="grSysGainVal">100%</span>
              </div>
              <input type="range" class="st-range" id="grSysGain" min="0" max="200" step="1" value="100" data-default="100" aria-label="Громкость системного звука">
            </div>
          </div>

          <!-- Microphone Channel -->
          <div class="gr-ch-strip">
            <div class="gr-ch-top">
              <span class="gr-ch-name">${studioIcon('mic', 13)}<span>Микрофон</span></span>
              <button type="button" class="st-btn st-btn-sm st-btn-ghost" id="grMicMuteBtn" aria-pressed="false" title="Приглушить микрофон (M)" aria-label="Приглушить микрофон">${studioIcon('volume', 14)}</button>
            </div>
            <div class="gr-ch-meter"><div class="gr-ch-meter-fill" id="grMicMeter"></div></div>
            <div class="st-slider-row">
              <div class="st-slider-head">
                <span class="st-slider-label">Усиление</span>
                <span class="st-slider-val" id="grMicGainVal">100%</span>
              </div>
              <input type="range" class="st-range" id="grMicGain" min="0" max="200" step="1" value="100" data-default="100" aria-label="Громкость микрофона">
            </div>
            <label class="gr-check-row gr-mic-denoise-row" title="85 Hz HPF + 3.2 kHz присутствие + 8.5 kHz LPF + компрессор + RMS Noise Gate">
              <span class="gr-check-lbl">${studioIcon('sparkles', 13)}<span>Шумодав микрофона</span></span>
              <span class="gr-mic-denoise-r">
                <span class="gr-gate-dot" id="grMicGateDot" title="Индикатор Noise Gate" aria-hidden="true"></span>
                <input type="checkbox" id="grMicDenoiseCheck" checked>
              </span>
            </label>
          </div>

          <div class="gr-hint">Микширование через <code>AudioContext</code> без локального эха.</div>
        </div>
      </details>

      <!-- Session Takes -->
      <details class="st-sec" open>
        <summary class="st-sec-head"><span class="gr-sec-title">${studioIcon('film', 13)}<span>Дубли сессии</span></span></summary>
        <div class="st-sec-body">
          <div class="gr-takes-list" id="grTakesList">
            <div class="gr-hint">Записанные дубли появятся здесь — можно пересматривать и сравнивать.</div>
          </div>
        </div>
      </details>
    </aside>

    <!-- CENTER: Live Composition Canvas + Instant Post-Recording Studio Bar -->
    <main class="gr-center">
      <div class="gr-stage" id="grStage">
        <!-- Live Composition Monitor -->
        <div class="gr-canvas-shell" id="grCanvasShell">
          <canvas id="grCanvas" width="1280" height="720"></canvas>

          <div class="gr-stage-hud-top">
            <span class="gr-hud-chip" id="grHudSource">LIVE COMPOSITOR · 1280×720</span>
            <span class="gr-hud-chip is-pen gr-hidden" id="grHudPen">${studioIcon('penTool', 12)}<span>МАРКЕР АКТИВЕН</span></span>
          </div>

          <!-- Onboarding Overlay (hidden once screen or webcam connects) -->
          <div class="gr-standby" id="grStandbyOverlay">
            <div class="gr-standby-icon" aria-hidden="true">${studioIcon('circleDot', 24)}</div>
            <h1 class="gr-standby-title">GigaStudio Broadcast Recorder</h1>
            <p class="gr-standby-sub">
              Запись экрана со звуком, кружочек веб-камеры PiP, живой маркер аннотаций и режим Discord &lt;9.5 МБ — локально в браузере.
            </p>
            <div class="gr-standby-btns">
              <button type="button" class="st-btn st-btn-accent" id="grQuickLoomBtn">${studioIcon('video', 14)}<span>Экран + Вебка + Мик</span></button>
              <button type="button" class="st-btn" id="grQuickScreenBtn">${studioIcon('monitor', 14)}<span>Только экран</span></button>
              <button type="button" class="st-btn" id="grQuickCamBtn">${studioIcon('camera', 14)}<span>Только вебка</span></button>
            </div>
          </div>

          <!-- 3-2-1 Countdown Overlay -->
          <div class="gr-countdown" id="grCountdownOverlay" aria-live="assertive">
            <div class="gr-count-ring" id="grCountNum">3</div>
            <div class="gr-count-lbl">ПРИГОТОВЬТЕСЬ К ЗАПИСИ · REC</div>
            <button type="button" class="st-btn st-btn-sm" id="grCancelCountBtn">Отмена (Esc)</button>
          </div>
        </div>

        <!-- Instant Post-Recording Studio Review -->
        <div class="gr-review" id="grReviewWrap">
          <div class="gr-review-head">
            <div class="gr-review-title">
              ${studioIcon('check', 15)}
              <span id="grReviewTitle">Запись готова</span>
            </div>
            <div class="st-row" style="flex-wrap:wrap">
              <span class="st-badge" id="grReviewDur">00:00</span>
              <span class="st-badge" id="grReviewSize">0.00 MB</span>
              <span class="st-badge" id="grReviewRes">1280×720</span>
              <span class="st-badge st-badge-ok gr-hidden" id="grReviewDiscordBadge">Discord OK</span>
            </div>
          </div>

          <div class="gr-review-video-wrap">
            <video id="grPreviewVideo" controls playsinline></video>
          </div>

          <div class="gr-post-bar">
            <div class="gr-post-group">
              <button type="button" class="st-btn" id="grBtnDownload">${studioIcon('download', 14)}<span>Скачать (.webm)</span></button>
              <button type="button" class="st-btn st-btn-accent" id="grBtnToVideo">${studioIcon('film', 14)}<span>Открыть в Видеомонтаже</span></button>
              <button type="button" class="st-btn gr-btn-drop" id="grBtnToDrop">${studioIcon('send', 14)}<span>Передать через P2P Drop</span></button>
            </div>
            <div class="gr-post-group">
              <button type="button" class="st-btn st-btn-ghost" id="grBtnNewTake">${studioIcon('rotateCw', 14)}<span>Новый дубль</span></button>
            </div>
          </div>
        </div>
      </div>

      <!-- Bottom Hardware Transport Dock -->
      <div class="gr-transport" id="grTransportBar">
        <div class="gr-trans-l">
          <button type="button" class="st-btn st-btn-sm" id="grTransportPenBtn" aria-pressed="false" title="Рисование поверх холста предпросмотра (D)">${studioIcon('penTool', 13)}<span>Маркер</span></button>
          <button type="button" class="st-icon-btn" id="grUndoStrokeBtn" title="Отменить последний штрих (Ctrl/Cmd+Z)" aria-label="Отменить штрих">${studioIcon('undo', 14)}</button>
          <button type="button" class="st-icon-btn" id="grClearStrokeBtn" title="Очистить все аннотации (C)" aria-label="Очистить аннотации">${studioIcon('trash', 14)}</button>
        </div>

        <div class="gr-trans-c">
          <button type="button" class="gr-btn-rec" id="grBtnRec" title="Начать запись (R)">
            ${studioIcon('circleDot', 14)}
            <span id="grBtnRecText">Начать запись</span>
          </button>
          <button type="button" class="st-btn gr-btn-pause gr-hidden" id="grBtnPause" title="Пауза / Продолжить (P)">${studioIcon('pause', 13)}<span>Пауза</span></button>
          <button type="button" class="gr-btn-stop gr-hidden" id="grBtnStop" title="Остановить запись (R)">${studioIcon('stop', 13)}<span>Стоп</span></button>
        </div>

        <div class="gr-trans-r">
          <div class="gr-discord-meter" id="grDiscordMeter">
            <div class="gr-discord-meter-lbl">
              <span>DISCORD</span>
              <span id="grDiscordMeterVal">0.0 / 9.5 MB</span>
            </div>
            <div class="gr-discord-bar"><div class="gr-discord-bar-fill" id="grDiscordBarFill"></div></div>
          </div>
          <span class="st-badge st-mono" id="grBitrateBadge">4.13 Mbps</span>
        </div>
      </div>
    </main>

    <!-- RIGHT INSPECTOR: Webcam Bubble, Highlighter Pen & Encoding Quality -->
    <aside class="gr-panel gr-right" aria-label="Инспектор кружочка, маркера и качества">
      <div class="st-sidebar-head">
        <span class="gr-sec-title">${studioIcon('sliders', 13)}<span>Инспектор сцены</span></span>
        <span class="st-mono">DECK</span>
      </div>

      <!-- Webcam Bubble Controls -->
      <details class="st-sec" open>
        <summary class="st-sec-head"><span class="gr-sec-title">${studioIcon('camera', 13)}<span>Вебка-кружочек (PiP)</span></span></summary>
        <div class="st-sec-body">
          <div>
            <span class="st-label">Позиция на экране</span>
            <div class="gr-pos-grid" id="grBubblePosGrid">
              <button type="button" class="gr-pos-btn" data-pos="top-left">${grSvg(GR_ICO.cornerTL, 13)}<span>Верх лево</span></button>
              <button type="button" class="gr-pos-btn" data-pos="top-right">${grSvg(GR_ICO.cornerTR, 13)}<span>Верх право</span></button>
              <button type="button" class="gr-pos-btn" data-pos="bottom-left">${grSvg(GR_ICO.cornerBL, 13)}<span>Низ лево</span></button>
              <button type="button" class="gr-pos-btn active" data-pos="bottom-right">${grSvg(GR_ICO.cornerBR, 13)}<span>Низ право</span></button>
            </div>
          </div>

          <div>
            <span class="st-label">Размер кружочка</span>
            <div class="st-tabs" style="width:100%" id="grBubbleSizeTabs">
              <button type="button" class="st-tab" style="flex:1" data-size="S">S · Малый</button>
              <button type="button" class="st-tab active" style="flex:1" data-size="M">M · Средний</button>
              <button type="button" class="st-tab" style="flex:1" data-size="L">L · Крупный</button>
            </div>
          </div>

          <div>
            <span class="st-label">Цвет рамки</span>
            <div class="gr-swatch-row" id="grBubbleColors">
              <button type="button" class="gr-swatch active" data-bcolor="#cbd5e1" style="background:linear-gradient(135deg,#e2e8f0,#94a3b8)" title="Матовый алюминий"></button>
              <button type="button" class="gr-swatch" data-bcolor="#f43f5e" style="background:#f43f5e" title="Малиновый"></button>
              <button type="button" class="gr-swatch" data-bcolor="#38bdf8" style="background:#38bdf8" title="Сапфировый"></button>
              <button type="button" class="gr-swatch" data-bcolor="#10b981" style="background:#10b981" title="Изумруд"></button>
              <button type="button" class="gr-swatch" data-bcolor="#f59e0b" style="background:#f59e0b" title="Янтарь"></button>
              <button type="button" class="gr-swatch" data-bcolor="#ffffff" style="background:#ffffff" title="Белый"></button>
              <input type="color" class="gr-color-pick" id="grBubbleCustomColor" value="#cbd5e1" title="Свой цвет рамки" aria-label="Свой цвет рамки">
            </div>
          </div>

          <label class="gr-check-row">
            <span class="gr-check-lbl">${grSvg(GR_ICO.flipH, 13)}<span>Отразить зеркально</span></span>
            <input type="checkbox" id="grCamMirror" checked>
          </label>
          <label class="gr-check-row">
            <span class="gr-check-lbl">${studioIcon('sun', 13)}<span>Мягкое свечение рамки</span></span>
            <input type="checkbox" id="grBubbleGlow">
          </label>
          <div class="gr-hint">Кружочек можно перетаскивать мышью прямо по холсту.</div>
        </div>
      </details>

      <!-- Live Annotation Highlighter Pen -->
      <details class="st-sec" open>
        <summary class="st-sec-head"><span class="gr-sec-title">${studioIcon('penTool', 13)}<span>Живой маркер аннотаций</span></span></summary>
        <div class="st-sec-body">
          <button type="button" class="st-btn st-btn-sm st-btn-block" id="grSidePenToggle" aria-pressed="false">${studioIcon('penTool', 13)}<span>Включить рисование (D)</span></button>
          <div class="gr-annot-note">Рисование поверх холста предпросмотра</div>

          <div>
            <span class="st-label">Инструмент</span>
            <div class="gr-pen-grid" id="grPenToolTabs">
              <button type="button" class="st-tab active" data-tool="pen">${studioIcon('penTool', 12)}<span>Перо</span></button>
              <button type="button" class="st-tab" data-tool="arrow">${grSvg(GR_ICO.arrowUpRight, 12)}<span>Стрелка</span></button>
              <button type="button" class="st-tab" data-tool="circle">${grSvg(GR_ICO.circle, 12)}<span>Круг</span></button>
              <button type="button" class="st-tab" data-tool="rect">${grSvg(GR_ICO.rect, 12)}<span>Рамка</span></button>
            </div>
          </div>

          <div>
            <span class="st-label">Цвет маркера</span>
            <div class="gr-swatch-row" id="grPenColors">
              <button type="button" class="gr-swatch active" data-pcolor="#f43f5e" style="background:#f43f5e" title="Красный маркер"></button>
              <button type="button" class="gr-swatch" data-pcolor="#facc15" style="background:#facc15" title="Жёлтый хайлайтер"></button>
              <button type="button" class="gr-swatch" data-pcolor="#38bdf8" style="background:#38bdf8" title="Голубой"></button>
              <button type="button" class="gr-swatch" data-pcolor="#22c55e" style="background:#22c55e" title="Зелёный"></button>
              <button type="button" class="gr-swatch" data-pcolor="#ffffff" style="background:#ffffff" title="Белый"></button>
            </div>
          </div>

          <div class="st-slider-row">
            <div class="st-slider-head">
              <span class="st-slider-label">Толщина линии</span>
              <span class="st-slider-val" id="grPenWidthVal">6 px</span>
            </div>
            <input type="range" class="st-range" id="grPenWidth" min="2" max="16" step="1" value="6" data-default="6" aria-label="Толщина маркера">
          </div>

          <label class="gr-check-row">
            <span class="gr-check-lbl">${studioIcon('clock', 13)}<span>Авто-затухание (лазер 4с)</span></span>
            <input type="checkbox" id="grPenAutoFade">
          </label>

          <div class="st-grid-2">
            <button type="button" class="st-btn st-btn-sm" id="grSideUndoBtn">${studioIcon('undo', 13)}<span>Отменить</span></button>
            <button type="button" class="st-btn st-btn-sm st-btn-danger" id="grSideClearBtn">${studioIcon('trash', 13)}<span>Очистить</span></button>
          </div>
        </div>
      </details>

      <!-- Quality, Resolution & Discord Mode -->
      <details class="st-sec" open>
        <summary class="st-sec-head"><span class="gr-sec-title">${studioIcon('settings', 13)}<span>Видео и Режим Discord</span></span></summary>
        <div class="st-sec-body">
          <div class="gr-discord-card" id="grDiscordCard">
            <label class="gr-discord-toggle" for="grDiscordCheck">
              <input type="checkbox" class="gr-discord-native" id="grDiscordCheck" aria-label="Режим Discord менее 9.5 МБ">
              <span class="gr-discord-toggle-l">${studioIcon('shieldCheck', 14)}<span>Режим Discord (&lt;9.5 МБ)</span></span>
              <span class="gr-switch-pill" id="grDiscordSwitchVal">ВЫКЛ</span>
            </label>
            <div class="gr-discord-info" id="grDiscordInfo">
              Выключен · Свободный битрейт для максимальной чёткости.
            </div>
            <div class="gr-hidden" id="grDiscordOpts">
              <span class="st-label">Целевая длина ролика</span>
              <div class="st-tabs" style="width:100%;margin-bottom:8px" id="grDiscordDurTabs">
                <button type="button" class="st-tab" style="flex:1" data-ddur="30">30с HD</button>
                <button type="button" class="st-tab active" style="flex:1" data-ddur="60">60с Баланс</button>
                <button type="button" class="st-tab" style="flex:1" data-ddur="120">120с Длин.</button>
              </div>
              <label class="gr-check-row">
                <span class="gr-check-lbl">${studioIcon('stop', 12)}<span>Авто-стоп на 9.3 МБ</span></span>
                <input type="checkbox" id="grDiscordAutoStop" checked>
              </label>
            </div>
          </div>

          <div>
            <span class="st-label">Разрешение холста</span>
            <div class="st-tabs" style="width:100%" id="grResTabs">
              <button type="button" class="st-tab active" style="flex:1" data-res="720">1280×720 HD</button>
              <button type="button" class="st-tab" style="flex:1" data-res="1080">1920×1080 FHD</button>
            </div>
          </div>

          <div>
            <span class="st-label">Частота кадров</span>
            <div class="st-tabs" style="width:100%" id="grFpsTabs">
              <button type="button" class="st-tab active" style="flex:1" data-fps="30">30 FPS</button>
              <button type="button" class="st-tab" style="flex:1" data-fps="60">60 FPS</button>
            </div>
          </div>

          <div id="grQualityBox">
            <span class="st-label">Битрейт (вне режима Discord)</span>
            <select class="st-select" id="grQualitySelect" aria-label="Качество битрейта">
              <option value="2500000">Эконом · 2.5 Mbps</option>
              <option value="4000000" selected>Стандарт · 4.0 Mbps</option>
              <option value="6500000">Высокое · 6.5 Mbps</option>
              <option value="10000000">Студийное · 10 Mbps</option>
            </select>
          </div>

          <div>
            <span class="st-label">Обратный отсчёт перед REC</span>
            <div class="st-tabs" style="width:100%" id="grCountdownTabs">
              <button type="button" class="st-tab" style="flex:1" data-cd="0">Выкл</button>
              <button type="button" class="st-tab active" style="flex:1" data-cd="3">3 сек</button>
              <button type="button" class="st-tab" style="flex:1" data-cd="5">5 сек</button>
            </div>
          </div>
        </div>
      </details>
    </aside>
  </div>

  <!-- Bottom Telemetry Status Bar -->
  <footer class="st-statusbar">
    <span id="grStatusLeft">Canvas Compositor · WebAudio Mixer · MediaRecorder (локально)</span>
    <span><kbd class="st-kbd">R</kbd> REC · <kbd class="st-kbd">P</kbd> Пауза · <kbd class="st-kbd">D</kbd> Маркер · <kbd class="st-kbd">C</kbd> Очистить · <kbd class="st-kbd">M</kbd> Мик</span>
  </footer>
</div>`;
}

export const STUDIO_RECORD_CLIENT_SCRIPT = `(function () {
  'use strict';

  var API = window.STUDIO_API || {
    toast: function () {},
    fmtTime: function (s) {
      var n = Math.max(0, Number(s) || 0);
      var m = Math.floor(n / 60);
      var sec = Math.floor(n % 60);
      return (m < 10 ? '0' : '') + m + ':' + (sec < 10 ? '0' : '') + sec;
    },
    fmtBytes: function (b) {
      return ((Number(b) || 0) / (1024 * 1024)).toFixed(2) + ' MB';
    },
    downloadBlob: function (blob, name) {
      var u = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = u;
      a.download = name || 'recording.webm';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () {
        a.remove();
        URL.revokeObjectURL(u);
      }, 1200);
    },
    esc: function (v) {
      return String(v == null ? '' : v)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }
  };

  function $(id) {
    return document.getElementById(id);
  }

  function toast(msg, kind) {
    if (API && typeof API.toast === 'function') {
      API.toast(msg, kind);
    }
  }

  var GR_SVG_PATHS = {
    monitor: '<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8"/><path d="M12 17v4"/>',
    camera: '<path d="M4 7h3l2-2h6l2 2h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z"/><circle cx="12" cy="13" r="3.5"/>',
    mic: '<rect x="9" y="2" width="6" height="11" rx="3"/><path d="M5 10a7 7 0 0 0 14 0"/><path d="M12 17v4"/><path d="M8 21h8"/>',
    stop: '<rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor" stroke="none"/>',
    play: '<polygon points="6,4 20,12 6,20" fill="currentColor" stroke="none"/>',
    pause: '<rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/>',
    volume: '<polygon points="11,5 6,9 2,9 2,15 6,15 11,19"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/>',
    volumeMute: '<polygon points="11,5 6,9 2,9 2,15 6,15 11,19"/><path d="M22 9l-6 6"/><path d="M16 9l6 6"/>',
    penTool: '<path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><circle cx="11" cy="11" r="1.5"/>',
    film: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16"/><path d="M17 4v16"/><path d="M3 9h4"/><path d="M3 15h4"/><path d="M17 9h4"/><path d="M17 15h4"/>',
    send: '<path d="M22 2 11 13"/><polygon points="22,2 15,22 11,13 2,9"/>',
    shieldCheck: '<path d="M12 2 4 5v6c0 5.5 3.4 9.6 8 11 4.6-1.4 8-5.5 8-11V5l-8-3z"/><path d="M9 12l2 2 4-4"/>',
    close: '<path d="M18 6 6 18"/><path d="M6 6l12 12"/>'
  };

  function grIco(name, size) {
    var s = size || 13;
    var p = GR_SVG_PATHS[name] || GR_SVG_PATHS.film;
    return '<svg class="st-ico" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  }

  /* ── DOM Elements ── */
  var canvas = $('grCanvas');
  var ctx = canvas ? canvas.getContext('2d', { alpha: false }) : null;
  var canvasShell = $('grCanvasShell');
  var standbyOverlay = $('grStandbyOverlay');
  var countdownOverlay = $('grCountdownOverlay');
  var countNumEl = $('grCountNum');
  var reviewWrap = $('grReviewWrap');
  var previewVideo = $('grPreviewVideo');

  var statePill = $('grStatePill');
  var stateText = $('grStateText');
  var specBadge = $('grSpecBadge');
  var codecBadge = $('grCodecBadge');
  var topDiscordBtn = $('grTopDiscordBtn');
  var topTimerEl = $('grTopTimer');
  var topSizeEl = $('grTopSize');
  var hudSourceEl = $('grHudSource');
  var hudPenEl = $('grHudPen');
  var srcCountEl = $('grSrcCount');
  var statusLeftEl = $('grStatusLeft');

  var cardScreen = $('grCardScreen');
  var screenPill = $('grScreenPill');
  var screenMeta = $('grScreenMeta');
  var screenAudioTag = $('grScreenAudioTag');
  var btnScreen = $('grBtnScreen');
  var btnScreenSwitch = $('grBtnScreenSwitch');

  var cardCam = $('grCardCam');
  var camPill = $('grCamPill');
  var camMeta = $('grCamMeta');
  var camSelect = $('grCamSelect');
  var btnCam = $('grBtnCam');

  var cardMic = $('grCardMic');
  var micPill = $('grMicPill');
  var micMeta = $('grMicMeta');
  var micSelect = $('grMicSelect');
  var btnMic = $('grBtnMic');

  var vuCanvas = $('grVuCanvas');
  var vuCtx = vuCanvas ? vuCanvas.getContext('2d') : null;
  var vuPeakEl = $('grVuPeak');
  var sysMuteBtn = $('grSysMuteBtn');
  var micMuteBtn = $('grMicMuteBtn');
  var sysMeterFill = $('grSysMeter');
  var micMeterFill = $('grMicMeter');
  var sysGainRange = $('grSysGain');
  var sysGainVal = $('grSysGainVal');
  var micGainRange = $('grMicGain');
  var micGainVal = $('grMicGainVal');
  var micDenoiseCheck = $('grMicDenoiseCheck');
  var micGateDot = $('grMicGateDot');

  var takesListEl = $('grTakesList');
  var transportBar = $('grTransportBar');
  var transportPenBtn = $('grTransportPenBtn');
  var sidePenToggle = $('grSidePenToggle');
  var btnRec = $('grBtnRec');
  var btnRecText = $('grBtnRecText');
  var btnPause = $('grBtnPause');
  var btnStop = $('grBtnStop');
  var discordMeter = $('grDiscordMeter');
  var discordMeterVal = $('grDiscordMeterVal');
  var discordBarFill = $('grDiscordBarFill');
  var bitrateBadge = $('grBitrateBadge');

  var discordCard = $('grDiscordCard');
  var discordCheck = $('grDiscordCheck');
  var discordSwitchVal = $('grDiscordSwitchVal');
  var discordInfo = $('grDiscordInfo');
  var discordOpts = $('grDiscordOpts');
  var discordAutoStopCheck = $('grDiscordAutoStop');
  var qualityBox = $('grQualityBox');
  var qualitySelect = $('grQualitySelect');

  var reviewTitle = $('grReviewTitle');
  var reviewDur = $('grReviewDur');
  var reviewSize = $('grReviewSize');
  var reviewRes = $('grReviewRes');
  var reviewDiscordBadge = $('grReviewDiscordBadge');
  var btnDownload = $('grBtnDownload');
  var btnToVideo = $('grBtnToVideo');
  var btnToDrop = $('grBtnToDrop');
  var btnNewTake = $('grBtnNewTake');

  if (!canvas || !ctx) return;

  /* ── Hidden Live Video Sink Container (ensures browser decodes frames reliably) ── */
  var hiddenMediaHost = document.createElement('div');
  hiddenMediaHost.style.cssText =
    'position:fixed;left:-9999px;top:-9999px;width:2px;height:2px;opacity:0.001;pointer-events:none;overflow:hidden;';
  document.body.appendChild(hiddenMediaHost);

  var screenVideo = document.createElement('video');
  screenVideo.muted = true;
  screenVideo.playsInline = true;
  screenVideo.autoplay = true;
  hiddenMediaHost.appendChild(screenVideo);

  var camVideo = document.createElement('video');
  camVideo.muted = true;
  camVideo.playsInline = true;
  camVideo.autoplay = true;
  hiddenMediaHost.appendChild(camVideo);

  /* ── Core Recorder State ── */
  var DISCORD_LIMIT_BYTES = 9.5 * 1024 * 1024;
  var DISCORD_AUTOSTOP_BYTES = 9.28 * 1024 * 1024;
  var DISCORD_AUDIO_BPS = 96000;
  var NORMAL_AUDIO_BPS = 128000;

  var state = {
    width: 1280,
    height: 720,
    fps: 30,
    qualityBps: 4000000,
    discordMode: false,
    discordTargetSec: 60,
    discordAutoStop: true,
    countdownSec: 3,

    mode: 'idle', /* idle | countdown | recording | paused | review */
    screenStream: null,
    screenHasAudio: false,
    camStream: null,
    micStream: null,

    sysGain: 1.0,
    sysMuted: false,
    micGain: 1.0,
    micMuted: false,
    micDenoise: true,

    bubblePos: 'bottom-right',
    bubbleSize: 'M',
    bubbleColor: '#cbd5e1',
    bubbleGlow: false,
    camMirror: true,
    bubbleCustomNorm: null, /* { x, y } if dragged manually */
    bubbleCurX: 0,
    bubbleCurY: 0,
    bubbleCurR: 0,
    bubbleInitialized: false,
    draggingBubble: false,
    dragOffsetX: 0,
    dragOffsetY: 0,

    penEnabled: false,
    penTool: 'pen', /* pen | arrow | circle | rect */
    penColor: '#f43f5e',
    penWidth: 6,
    penAutoFade: false,
    strokes: [],
    activeStroke: null,

    recorder: null,
    recordStream: null,
    chunks: [],
    recordedBytes: 0,
    accumulatedMs: 0,
    segmentStartMs: 0,
    discordWarned: false,
    stopping: false,

    countdownTimer: null,
    countdownRemaining: 0,

    takes: [],
    activeTakeId: null,
    takeCounter: 0
  };

  /* ── WebAudio Mixer Engine ── */
  var audio = {
    ctx: null,
    masterGain: null,
    mixDest: null,
    keepAliveOsc: null,
    keepAliveGain: null,
    splitter: null,
    analyserL: null,
    analyserR: null,
    sysSource: null,
    sysGainNode: null,
    sysAnalyser: null,
    micSource: null,
    micInputNode: null,
    micHpf: null,
    micPresenceEq: null,
    micLpf: null,
    micCompressor: null,
    micGateAnalyser: null,
    micGateGain: null,
    micCleanOut: null,
    micBypassOut: null,
    micGainNode: null,
    micAnalyser: null,
    bufL: null,
    bufR: null,
    bufSys: null,
    bufMic: null,
    bufMicGate: null,
    bufMicGateByte: null,
    micGateOpen: false,
    micGateHoldUntil: 0,
    peakHoldL: 0,
    peakHoldR: 0,
    peakDb: -Infinity
  };

  var MIC_GATE_FLOOR = 0.06;
  var MIC_GATE_OPEN_RMS = 0.014;
  var MIC_GATE_CLOSE_RMS = 0.009;
  var MIC_GATE_HOLD_MS = 140;
  var MIC_GATE_ATTACK_SEC = 0.015;
  var MIC_GATE_RELEASE_SEC = 0.180;

  function ensureAudioMixer() {
    var AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audio.ctx) {
      audio.ctx = new AudioCtx();
      audio.masterGain = audio.ctx.createGain();
      audio.masterGain.gain.value = 1.0;

      audio.mixDest = audio.ctx.createMediaStreamDestination();
      audio.masterGain.connect(audio.mixDest);

      /* Silent clock keepalive prevents MediaRecorder audio stalls when sources mute */
      try {
        audio.keepAliveOsc = audio.ctx.createOscillator();
        audio.keepAliveGain = audio.ctx.createGain();
        audio.keepAliveGain.gain.value = 0.00001;
        audio.keepAliveOsc.connect(audio.keepAliveGain);
        audio.keepAliveGain.connect(audio.masterGain);
        audio.keepAliveOsc.start();
      } catch (e) {
        /* ignore if oscillator unavailable */
      }

      audio.splitter = audio.ctx.createChannelSplitter(2);
      audio.analyserL = audio.ctx.createAnalyser();
      audio.analyserR = audio.ctx.createAnalyser();
      audio.analyserL.fftSize = 256;
      audio.analyserR.fftSize = 256;
      audio.analyserL.smoothingTimeConstant = 0.72;
      audio.analyserR.smoothingTimeConstant = 0.72;
      audio.masterGain.connect(audio.splitter);
      audio.splitter.connect(audio.analyserL, 0);
      audio.splitter.connect(audio.analyserR, 1);

      audio.sysGainNode = audio.ctx.createGain();
      audio.sysAnalyser = audio.ctx.createAnalyser();
      audio.sysAnalyser.fftSize = 128;
      audio.sysGainNode.connect(audio.masterGain);
      audio.sysGainNode.connect(audio.sysAnalyser);

      audio.micGainNode = audio.ctx.createGain();
      audio.micAnalyser = audio.ctx.createAnalyser();
      audio.micAnalyser.fftSize = 128;
      audio.micGainNode.connect(audio.masterGain);
      audio.micGainNode.connect(audio.micAnalyser);

      /* Live Broadcast Voice Chain: 85 Hz HPF -> 3.2 kHz +2.5 dB -> 8.5 kHz LPF -> Compressor -> RMS Noise Gate */
      audio.micInputNode = audio.ctx.createGain();
      audio.micInputNode.gain.value = 1.0;

      audio.micHpf = audio.ctx.createBiquadFilter();
      audio.micHpf.type = 'highpass';
      audio.micHpf.frequency.value = 85;
      audio.micHpf.Q.value = 0.707;

      audio.micPresenceEq = audio.ctx.createBiquadFilter();
      audio.micPresenceEq.type = 'peaking';
      audio.micPresenceEq.frequency.value = 3200;
      audio.micPresenceEq.Q.value = 1.0;
      audio.micPresenceEq.gain.value = 2.5;

      audio.micLpf = audio.ctx.createBiquadFilter();
      audio.micLpf.type = 'lowpass';
      audio.micLpf.frequency.value = 8500;
      audio.micLpf.Q.value = 0.707;

      audio.micCompressor = audio.ctx.createDynamicsCompressor();
      audio.micCompressor.threshold.value = -22;
      audio.micCompressor.knee.value = 18;
      audio.micCompressor.ratio.value = 3.2;
      audio.micCompressor.attack.value = 0.008;
      audio.micCompressor.release.value = 0.16;

      audio.micGateAnalyser = audio.ctx.createAnalyser();
      audio.micGateAnalyser.fftSize = 256;
      audio.micGateAnalyser.smoothingTimeConstant = 0.35;

      audio.micGateGain = audio.ctx.createGain();
      audio.micGateGain.gain.value = MIC_GATE_FLOOR;

      audio.micCleanOut = audio.ctx.createGain();
      audio.micBypassOut = audio.ctx.createGain();

      audio.micInputNode.connect(audio.micHpf);
      audio.micHpf.connect(audio.micPresenceEq);
      audio.micPresenceEq.connect(audio.micLpf);
      audio.micLpf.connect(audio.micCompressor);
      audio.micCompressor.connect(audio.micGateAnalyser);
      audio.micCompressor.connect(audio.micGateGain);
      audio.micGateGain.connect(audio.micCleanOut);
      audio.micCleanOut.connect(audio.micGainNode);

      audio.micInputNode.connect(audio.micBypassOut);
      audio.micBypassOut.connect(audio.micGainNode);

      audio.bufL = new Uint8Array(audio.analyserL.frequencyBinCount);
      audio.bufR = new Uint8Array(audio.analyserR.frequencyBinCount);
      audio.bufSys = new Uint8Array(audio.sysAnalyser.frequencyBinCount);
      audio.bufMic = new Uint8Array(audio.micAnalyser.frequencyBinCount);
      audio.bufMicGate = typeof Float32Array !== 'undefined' ? new Float32Array(audio.micGateAnalyser.fftSize) : null;
      audio.bufMicGateByte = new Uint8Array(audio.micGateAnalyser.fftSize);

      applyAudioGains();
    }
    if (audio.ctx.state === 'suspended') {
      audio.ctx.resume().catch(function () {});
    }
    return audio.ctx;
  }

  function applyAudioGains() {
    if (!audio.ctx) return;
    var now = audio.ctx.currentTime;
    if (audio.sysGainNode) {
      var sg = state.sysMuted ? 0 : state.sysGain;
      audio.sysGainNode.gain.setTargetAtTime(sg, now, 0.015);
    }
    if (audio.micGainNode) {
      var mg = state.micMuted ? 0 : state.micGain;
      audio.micGainNode.gain.setTargetAtTime(mg, now, 0.015);
    }
    if (audio.micCleanOut && audio.micBypassOut) {
      audio.micCleanOut.gain.cancelScheduledValues(now);
      audio.micBypassOut.gain.cancelScheduledValues(now);
      audio.micCleanOut.gain.setTargetAtTime(state.micDenoise ? 1.0 : 0.0, now, 0.015);
      audio.micBypassOut.gain.setTargetAtTime(state.micDenoise ? 0.0 : 1.0, now, 0.015);
    }
  }

  function updateMicNoiseGate() {
    var active = !!(
      audio.ctx &&
      audio.ctx.state === 'running' &&
      audio.micGateGain &&
      audio.micGateAnalyser &&
      state.micStream &&
      !state.micMuted &&
      state.micDenoise
    );
    if (!active) {
      if (audio.ctx && audio.micGateGain) {
        var targetOff = state.micDenoise ? MIC_GATE_FLOOR : 1.0;
        if (audio.micGateOpen || Math.abs(audio.micGateGain.gain.value - targetOff) > 0.01) {
          audio.micGateOpen = false;
          var nowCtx = audio.ctx.currentTime;
          audio.micGateGain.gain.cancelScheduledValues(nowCtx);
          audio.micGateGain.gain.setTargetAtTime(targetOff, nowCtx, 0.02);
        }
      }
      if (micGateDot) {
        micGateDot.classList.remove('is-open', 'is-gated');
      }
      return;
    }

    var sumSq = 0;
    var len = 0;
    if (typeof audio.micGateAnalyser.getFloatTimeDomainData === 'function' && audio.bufMicGate) {
      audio.micGateAnalyser.getFloatTimeDomainData(audio.bufMicGate);
      len = audio.bufMicGate.length;
      for (var i = 0; i < len; i += 1) {
        var s = audio.bufMicGate[i];
        sumSq += s * s;
      }
    } else if (audio.bufMicGateByte) {
      audio.micGateAnalyser.getByteTimeDomainData(audio.bufMicGateByte);
      len = audio.bufMicGateByte.length;
      for (var j = 0; j < len; j += 1) {
        var v = (audio.bufMicGateByte[j] - 128) / 128;
        sumSq += v * v;
      }
    }
    var rms = len > 0 ? Math.sqrt(sumSq / len) : 0;
    var nowMs = performance.now();
    var nowCtx = audio.ctx.currentTime;

    if (rms >= MIC_GATE_OPEN_RMS) {
      audio.micGateHoldUntil = nowMs + MIC_GATE_HOLD_MS;
      if (!audio.micGateOpen) {
        audio.micGateOpen = true;
        var curOpen = audio.micGateGain.gain.value;
        audio.micGateGain.gain.cancelScheduledValues(nowCtx);
        audio.micGateGain.gain.setValueAtTime(curOpen, nowCtx);
        audio.micGateGain.gain.linearRampToValueAtTime(1.0, nowCtx + MIC_GATE_ATTACK_SEC);
      }
    } else if (rms >= MIC_GATE_CLOSE_RMS && audio.micGateOpen) {
      audio.micGateHoldUntil = nowMs + 90;
    } else if (audio.micGateOpen && nowMs >= audio.micGateHoldUntil) {
      audio.micGateOpen = false;
      var curClose = audio.micGateGain.gain.value;
      audio.micGateGain.gain.cancelScheduledValues(nowCtx);
      audio.micGateGain.gain.setValueAtTime(curClose, nowCtx);
      audio.micGateGain.gain.linearRampToValueAtTime(MIC_GATE_FLOOR, nowCtx + MIC_GATE_RELEASE_SEC);
    }

    if (micGateDot) {
      micGateDot.classList.toggle('is-open', audio.micGateOpen);
      micGateDot.classList.toggle('is-gated', !audio.micGateOpen);
    }
  }

  function disconnectSysAudio() {
    if (audio.sysSource) {
      try { audio.sysSource.disconnect(); } catch (e) {}
      audio.sysSource = null;
    }
  }

  function connectSysAudio(stream) {
    disconnectSysAudio();
    if (!stream) return;
    var tracks = stream.getAudioTracks();
    state.screenHasAudio = tracks.length > 0;
    if (!tracks.length) return;
    var actx = ensureAudioMixer();
    if (!actx || !audio.sysGainNode) return;
    try {
      var audioOnly = new MediaStream(tracks);
      audio.sysSource = actx.createMediaStreamSource(audioOnly);
      audio.sysSource.connect(audio.sysGainNode);
    } catch (e) {
      state.screenHasAudio = false;
    }
  }

  function disconnectMicAudio() {
    if (audio.micSource) {
      try { audio.micSource.disconnect(); } catch (e) {}
      audio.micSource = null;
    }
  }

  function connectMicAudio(stream) {
    disconnectMicAudio();
    if (!stream || !stream.getAudioTracks().length) return;
    var actx = ensureAudioMixer();
    if (!actx || !audio.micInputNode) return;
    try {
      audio.micSource = actx.createMediaStreamSource(stream);
      audio.micSource.connect(audio.micInputNode);
      applyAudioGains();
    } catch (e) {
      toast('Не удалось подключить микрофон к микшеру', 'warn');
    }
  }

  function playCountdownBeep(finalTone) {
    try {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      var actx = ensureAudioMixer();
      if (!actx) return;
      var osc = actx.createOscillator();
      var g = actx.createGain();
      osc.type = 'sine';
      osc.frequency.value = finalTone ? 880 : 540;
      g.gain.setValueAtTime(0.06, actx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + (finalTone ? 0.14 : 0.09));
      osc.connect(g);
      g.connect(actx.destination);
      osc.start();
      osc.stop(actx.currentTime + (finalTone ? 0.15 : 0.1));
    } catch (e) {
      /* ignore audio cue errors */
    }
  }

  /* ── Pure-JS WebM Duration EBML Patcher (fixes Chromium unseekable MediaRecorder blobs) ── */
  function readEbmlId(bytes, pos) {
    if (pos >= bytes.length) return null;
    var first = bytes[pos];
    if (first === 0) return null;
    var len = 1;
    var mask = 0x80;
    while (len <= 4 && (first & mask) === 0) {
      mask >>= 1;
      len += 1;
    }
    if (len > 4 || pos + len > bytes.length) return null;
    var id = 0;
    for (var i = 0; i < len; i += 1) {
      id = id * 256 + bytes[pos + i];
    }
    return { id: id, len: len };
  }

  function readEbmlSize(bytes, pos) {
    if (pos >= bytes.length) return null;
    var first = bytes[pos];
    if (first === 0) return null;
    var len = 1;
    var mask = 0x80;
    while (len <= 8 && (first & mask) === 0) {
      mask >>= 1;
      len += 1;
    }
    if (len > 8 || pos + len > bytes.length) return null;
    var firstData = first & (mask - 1);
    var isUnknown = firstData === (mask - 1);
    var val = firstData;
    for (var i = 1; i < len; i += 1) {
      var b = bytes[pos + i];
      if (b !== 0xff) isUnknown = false;
      val = val * 256 + b;
    }
    return { value: val, len: len, unknown: isUnknown };
  }

  function encodeEbmlSize(value, preferredLen) {
    var len = Math.max(1, Math.min(8, preferredLen || 1));
    while (len < 8) {
      if (value <= Math.pow(2, 7 * len) - 2) break;
      len += 1;
    }
    var out = new Uint8Array(len);
    var rem = Math.floor(value);
    for (var i = len - 1; i >= 0; i -= 1) {
      out[i] = rem % 256;
      rem = Math.floor(rem / 256);
    }
    out[0] |= (0x80 >> (len - 1));
    return out;
  }

  function patchWebmDuration(blob, durationMs) {
    if (!blob || !(blob instanceof Blob) || blob.size < 32 || !isFinite(durationMs) || durationMs <= 0) {
      return Promise.resolve(blob);
    }
    var headLen = Math.min(blob.size, 65536);
    return blob.slice(0, headLen).arrayBuffer().then(function (ab) {
      var bytes = new Uint8Array(ab);
      var view = new DataView(ab);
      var ebmlId = readEbmlId(bytes, 0);
      if (!ebmlId || ebmlId.id !== 0x1a45dfa3) return blob;
      var ebmlSz = readEbmlSize(bytes, ebmlId.len);
      if (!ebmlSz || ebmlSz.unknown) return blob;

      var pos = ebmlId.len + ebmlSz.len + ebmlSz.value;
      var seg = null;
      while (pos < bytes.length) {
        var topId = readEbmlId(bytes, pos);
        if (!topId) return blob;
        var topSz = readEbmlSize(bytes, pos + topId.len);
        if (!topSz) return blob;
        var dataStart = pos + topId.len + topSz.len;
        if (topId.id === 0x18538067) {
          seg = {
            sizePos: pos + topId.len,
            sizeLen: topSz.len,
            sizeVal: topSz.value,
            unknown: topSz.unknown,
            dataStart: dataStart
          };
          break;
        }
        if (topSz.unknown) return blob;
        pos = dataStart + topSz.value;
      }
      if (!seg) return blob;

      var segLimit = seg.unknown ? bytes.length : Math.min(bytes.length, seg.dataStart + seg.sizeVal);
      var childPos = seg.dataStart;
      var info = null;
      var hasSeekHeadBeforeInfo = false;
      while (childPos < segLimit) {
        var cid = readEbmlId(bytes, childPos);
        if (!cid) break;
        var csz = readEbmlSize(bytes, childPos + cid.len);
        if (!csz) break;
        var cStart = childPos + cid.len + csz.len;
        if (cid.id === 0x114d9b74) {
          hasSeekHeadBeforeInfo = true;
        }
        if (cid.id === 0x1549a966) {
          info = {
            sizePos: childPos + cid.len,
            sizeLen: csz.len,
            sizeVal: csz.value,
            unknown: csz.unknown,
            dataStart: cStart
          };
          break;
        }
        if (cid.id === 0x1f43b675 || csz.unknown) break;
        childPos = cStart + csz.value;
      }
      if (!info || info.unknown || info.dataStart + info.sizeVal > bytes.length) return blob;

      var infoEnd = info.dataStart + info.sizeVal;
      var timecodeScale = 1000000;
      var durElem = null;
      var ip = info.dataStart;
      while (ip < infoEnd) {
        var iid = readEbmlId(bytes, ip);
        if (!iid) break;
        var isz = readEbmlSize(bytes, ip + iid.len);
        if (!isz || isz.unknown) break;
        var iData = ip + iid.len + isz.len;
        if (iData + isz.value > infoEnd) break;
        if (iid.id === 0x2ad7b1 && isz.value > 0 && isz.value <= 8) {
          var ts = 0;
          for (var ti = 0; ti < isz.value; ti += 1) ts = ts * 256 + bytes[iData + ti];
          if (ts > 0) timecodeScale = ts;
        } else if (iid.id === 0x4489 && (isz.value === 4 || isz.value === 8)) {
          durElem = { dataStart: iData, size: isz.value };
        }
        ip = iData + isz.value;
      }

      var durTicks = (durationMs * 1000000) / timecodeScale;
      var mimeType = blob.type || 'video/webm';

      if (durElem) {
        if (durElem.size === 8) view.setFloat64(durElem.dataStart, durTicks, false);
        else view.setFloat32(durElem.dataStart, durTicks, false);
        return new Blob([bytes, blob.slice(headLen)], { type: mimeType });
      }

      /* SeekHead precedes Info: inserting Duration would shift byte offsets and invalidate SeekHead */
      if (hasSeekHeadBeforeInfo) {
        return blob;
      }

      var durBox = new Uint8Array(11);
      durBox[0] = 0x44;
      durBox[1] = 0x89;
      durBox[2] = 0x88;
      new DataView(durBox.buffer).setFloat64(3, durTicks, false);

      var newInfoSizeBytes = encodeEbmlSize(info.sizeVal + 11, info.sizeLen);
      var sizeDelta = newInfoSizeBytes.length - info.sizeLen;
      var totalDelta = 11 + sizeDelta;
      var patchedHead = new Uint8Array(bytes.length + totalDelta);

      patchedHead.set(bytes.subarray(0, info.sizePos), 0);
      patchedHead.set(newInfoSizeBytes, info.sizePos);
      patchedHead.set(bytes.subarray(info.dataStart, infoEnd), info.sizePos + newInfoSizeBytes.length);
      patchedHead.set(durBox, infoEnd + sizeDelta);
      patchedHead.set(bytes.subarray(infoEnd), infoEnd + totalDelta);

      if (!seg.unknown) {
        var newSegVal = seg.sizeVal + totalDelta;
        var newSegSizeBytes = encodeEbmlSize(newSegVal, seg.sizeLen);
        if (newSegSizeBytes.length === seg.sizeLen) {
          patchedHead.set(newSegSizeBytes, seg.sizePos);
        } else {
          var segDelta = newSegSizeBytes.length - seg.sizeLen;
          var expanded = new Uint8Array(patchedHead.length + segDelta);
          expanded.set(patchedHead.subarray(0, seg.sizePos), 0);
          expanded.set(newSegSizeBytes, seg.sizePos);
          expanded.set(patchedHead.subarray(seg.sizePos + seg.sizeLen), seg.sizePos + newSegSizeBytes.length);
          patchedHead = expanded;
        }
      }

      return new Blob([patchedHead, blob.slice(headLen)], { type: mimeType });
    }).catch(function () {
      return blob;
    });
  }

  /* ── Bitrate & Codec Helpers ── */
  function getTargetBitrates() {
    if (state.discordMode) {
      /* Reserve ~9.0 MB usable budget for container overhead & spikes so result stays strictly <9.5 MB */
      var usableBits = 8.95 * 1024 * 1024 * 8;
      var totalBps = Math.floor(usableBits / state.discordTargetSec);
      var audioBps = DISCORD_AUDIO_BPS;
      var videoBps = Math.max(320000, Math.min(2800000, totalBps - audioBps));
      return { videoBps: videoBps, audioBps: audioBps, totalBps: videoBps + audioBps };
    }
    return {
      videoBps: state.qualityBps,
      audioBps: NORMAL_AUDIO_BPS,
      totalBps: state.qualityBps + NORMAL_AUDIO_BPS
    };
  }

  function pickRecorderMime(hasAudio) {
    if (typeof window.MediaRecorder === 'undefined') {
      return { mimeType: '', label: 'UNSUPPORTED' };
    }
    var list = hasAudio
      ? [
          { mime: 'video/webm;codecs=vp9,opus', label: 'VP9 + OPUS' },
          { mime: 'video/webm;codecs=vp8,opus', label: 'VP8 + OPUS' },
          { mime: 'video/webm;codecs=h264,opus', label: 'H264 + OPUS' },
          { mime: 'video/webm', label: 'WEBM' }
        ]
      : [
          { mime: 'video/webm;codecs=vp9', label: 'VP9' },
          { mime: 'video/webm;codecs=vp8', label: 'VP8' },
          { mime: 'video/webm;codecs=h264', label: 'H264' },
          { mime: 'video/webm', label: 'WEBM' }
        ];
    for (var i = 0; i < list.length; i += 1) {
      try {
        if (MediaRecorder.isTypeSupported(list[i].mime)) {
          return { mimeType: list[i].mime, label: list[i].label };
        }
      } catch (e) {}
    }
    return { mimeType: '', label: 'WEBM AUTO' };
  }

  function formatRecTime(ms) {
    var total = Math.max(0, Number(ms) || 0);
    var mins = Math.floor(total / 60000);
    var secs = Math.floor((total % 60000) / 1000);
    var tenths = Math.floor((total % 1000) / 100);
    var pad = function (v) { return v < 10 ? '0' + v : String(v); };
    return pad(mins) + ':' + pad(secs) + '.' + tenths;
  }

  function formatMb(bytes) {
    var mb = (Number(bytes) || 0) / (1024 * 1024);
    return mb.toFixed(2) + ' MB';
  }

  function getElapsedMs() {
    if (state.mode === 'recording' && state.segmentStartMs > 0) {
      return state.accumulatedMs + (performance.now() - state.segmentStartMs);
    }
    return state.accumulatedMs;
  }

  function buildTakeFilename() {
    var d = new Date();
    var p = function (n) { return n < 10 ? '0' + n : String(n); };
    return (
      'gigastudio-rec-' +
      d.getFullYear() +
      p(d.getMonth() + 1) +
      p(d.getDate()) +
      '-' +
      p(d.getHours()) +
      p(d.getMinutes()) +
      p(d.getSeconds()) +
      '.webm'
    );
  }

  /* ── Device Enumeration ── */
  function refreshDevices() {
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.enumerateDevices !== 'function') {
      return;
    }
    navigator.mediaDevices.enumerateDevices().then(function (devices) {
      var cams = devices.filter(function (d) { return d.kind === 'videoinput'; });
      var mics = devices.filter(function (d) { return d.kind === 'audioinput'; });

      if (camSelect && cams.length > 0 && cams.some(function (c) { return !!c.label; })) {
        var prevCam = camSelect.value;
        camSelect.innerHTML = cams.map(function (c, idx) {
          return '<option value="' + API.esc(c.deviceId) + '">' + API.esc(c.label || ('Камера #' + (idx + 1))) + '</option>';
        }).join('');
        if (prevCam) camSelect.value = prevCam;
        camSelect.classList.remove('gr-hidden');
      }

      if (micSelect && mics.length > 0 && mics.some(function (m) { return !!m.label; })) {
        var prevMic = micSelect.value;
        micSelect.innerHTML = mics.map(function (m, idx) {
          return '<option value="' + API.esc(m.deviceId) + '">' + API.esc(m.label || ('Микрофон #' + (idx + 1))) + '</option>';
        }).join('');
        if (prevMic) micSelect.value = prevMic;
        micSelect.classList.remove('gr-hidden');
      }
    }).catch(function () {});
  }

  /* ── Source Capture Controls ── */
  function stopStreamTracks(stream) {
    if (!stream) return;
    stream.getTracks().forEach(function (t) {
      try { t.stop(); } catch (e) {}
    });
  }

  function stopScreenCapture() {
    disconnectSysAudio();
    if (state.screenStream) {
      stopStreamTracks(state.screenStream);
      state.screenStream = null;
    }
    state.screenHasAudio = false;
    screenVideo.srcObject = null;
    syncUi();
  }

  function startScreenCapture() {
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getDisplayMedia !== 'function') {
      toast('Захват экрана не поддерживается этим браузером', 'err');
      return Promise.resolve(false);
    }
    ensureAudioMixer();
    var constraints = {
      video: {
        width: { ideal: state.width },
        height: { ideal: state.height },
        frameRate: { ideal: state.fps, max: 60 }
      },
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false
      }
    };
    return navigator.mediaDevices.getDisplayMedia(constraints).then(function (stream) {
      if (state.screenStream) {
        disconnectSysAudio();
        stopStreamTracks(state.screenStream);
      }
      state.screenStream = stream;
      screenVideo.srcObject = stream;
      screenVideo.play().catch(function () {});
      connectSysAudio(stream);

      var vTrack = stream.getVideoTracks()[0];
      if (vTrack) {
        vTrack.addEventListener('ended', function () {
          if (state.screenStream !== stream) return;
          stopScreenCapture();
          if (state.mode === 'recording' || state.mode === 'paused') {
            if (!state.camStream) {
              toast('Захват экрана остановлен — завершаем запись', 'warn');
              stopRecording();
            } else {
              toast('Экран отключён — запись продолжается с веб-камеры', 'warn');
            }
          } else {
            toast('Захват экрана остановлен', 'info');
          }
        });
      }

      if (state.mode === 'review') {
        enterLiveMode();
      }
      syncUi();
      toast(
        state.screenHasAudio
          ? 'Экран и системный звук подключены'
          : 'Экран подключён (без системного звука)',
        'ok'
      );
      return true;
    }).catch(function (err) {
      if (err && err.name !== 'NotAllowedError' && err.name !== 'AbortError') {
        toast('Ошибка захвата экрана: ' + err.message, 'err');
      }
      return false;
    });
  }

  function stopCamCapture() {
    if (state.camStream) {
      stopStreamTracks(state.camStream);
      state.camStream = null;
    }
    camVideo.srcObject = null;
    syncUi();
  }

  function startCamCapture(deviceId) {
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      toast('Веб-камера недоступна в этом браузере', 'err');
      return Promise.resolve(false);
    }
    var videoConstraints = {
      width: { ideal: 720 },
      height: { ideal: 720 },
      facingMode: 'user'
    };
    if (deviceId) {
      videoConstraints.deviceId = { exact: deviceId };
      delete videoConstraints.facingMode;
    }
    return navigator.mediaDevices.getUserMedia({ video: videoConstraints, audio: false }).then(function (stream) {
      if (state.camStream) {
        stopStreamTracks(state.camStream);
      }
      state.camStream = stream;
      camVideo.srcObject = stream;
      camVideo.play().catch(function () {});

      var vTrack = stream.getVideoTracks()[0];
      if (vTrack) {
        vTrack.addEventListener('ended', function () {
          if (state.camStream !== stream) return;
          stopCamCapture();
          toast('Веб-камера отключена', 'warn');
        });
      }

      if (state.mode === 'review') {
        enterLiveMode();
      }
      refreshDevices();
      syncUi();
      toast('Вебка-кружочек (PiP) включён', 'ok');
      return true;
    }).catch(function (err) {
      if (err && err.name === 'NotAllowedError') {
        toast('Доступ к веб-камере отклонён', 'warn');
      } else {
        toast('Не удалось запустить веб-камеру', 'err');
      }
      return false;
    });
  }

  function stopMicCapture() {
    disconnectMicAudio();
    if (state.micStream) {
      stopStreamTracks(state.micStream);
      state.micStream = null;
    }
    syncUi();
  }

  function startMicCapture(deviceId) {
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      toast('Микрофон недоступен в этом браузере', 'err');
      return Promise.resolve(false);
    }
    ensureAudioMixer();
    var audioConstraints = {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true
    };
    if (deviceId) {
      audioConstraints.deviceId = { exact: deviceId };
    }
    return navigator.mediaDevices.getUserMedia({ audio: audioConstraints, video: false }).then(function (stream) {
      if (state.micStream) {
        disconnectMicAudio();
        stopStreamTracks(state.micStream);
      }
      state.micStream = stream;
      connectMicAudio(stream);

      var aTrack = stream.getAudioTracks()[0];
      if (aTrack) {
        aTrack.addEventListener('ended', function () {
          if (state.micStream !== stream) return;
          stopMicCapture();
          toast('Микрофон отключён', 'warn');
        });
      }

      refreshDevices();
      syncUi();
      toast('Микрофон подключён к микшеру', 'ok');
      return true;
    }).catch(function (err) {
      if (err && err.name === 'NotAllowedError') {
        toast('Доступ к микрофону отклонён', 'warn');
      } else {
        toast('Не удалось подключить микрофон', 'err');
      }
      return false;
    });
  }

  function startQuickLoomBundle() {
    startScreenCapture().then(function (ok) {
      if (!ok) return;
      startCamCapture().then(function () {
        startMicCapture();
      });
    });
  }

  /* ── Bubble Geometry & Smooth Glide ── */
  function getBubbleRadius(w, h) {
    var factor = state.bubbleSize === 'S' ? 0.088 : state.bubbleSize === 'L' ? 0.165 : 0.122;
    return Math.round(Math.min(w, h) * factor);
  }

  function getBubbleTarget(w, h) {
    var r = getBubbleRadius(w, h);
    var pad = Math.round(Math.min(w, h) * 0.036);
    if (state.bubbleCustomNorm) {
      var cx = Math.max(r + 12, Math.min(w - r - 12, state.bubbleCustomNorm.x * w));
      var cy = Math.max(r + 12, Math.min(h - r - 12, state.bubbleCustomNorm.y * h));
      return { x: cx, y: cy, r: r };
    }
    var x = state.bubblePos.indexOf('left') !== -1 ? pad + r : w - pad - r;
    var y = state.bubblePos.indexOf('top') !== -1 ? pad + r : h - pad - r;
    return { x: x, y: y, r: r };
  }

  /* ── Annotation Drawing Helpers ── */
  function drawStrokeOnCtx(c, st, w, h, alphaMul) {
    if (!st || !st.points || st.points.length === 0) return;
    var scale = w / 1280;
    var lw = Math.max(2, st.width * scale);

    c.save();
    c.globalAlpha = Math.max(0, Math.min(1, alphaMul));
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = st.color;
    c.fillStyle = st.color;
    c.shadowColor = st.color;
    c.shadowBlur = Math.max(8, lw * 2.2);
    c.lineWidth = lw;

    var p0 = st.points[0];
    var pLast = st.points[st.points.length - 1];
    var x0 = p0.x * w;
    var y0 = p0.y * h;
    var x1 = pLast.x * w;
    var y1 = pLast.y * h;

    if (st.tool === 'pen') {
      c.beginPath();
      c.moveTo(x0, y0);
      if (st.points.length === 1) {
        c.lineTo(x0 + 0.5, y0 + 0.5);
      } else {
        for (var i = 1; i < st.points.length - 1; i += 1) {
          var cur = st.points[i];
          var nxt = st.points[i + 1];
          var midX = ((cur.x + nxt.x) * 0.5) * w;
          var midY = ((cur.y + nxt.y) * 0.5) * h;
          c.quadraticCurveTo(cur.x * w, cur.y * h, midX, midY);
        }
        c.lineTo(x1, y1);
      }
      c.stroke();

      /* Crisp bright inner core for neon highlighter look */
      c.shadowBlur = 0;
      c.strokeStyle = 'rgba(255,255,255,0.45)';
      c.lineWidth = Math.max(1, lw * 0.34);
      c.stroke();
    } else if (st.tool === 'arrow') {
      var dx = x1 - x0;
      var dy = y1 - y0;
      var len = Math.hypot(dx, dy);
      if (len > 4) {
        var angle = Math.atan2(dy, dx);
        var headLen = Math.max(14 * scale, lw * 3.4);
        var headAngle = Math.PI / 6.5;

        c.beginPath();
        c.moveTo(x0, y0);
        c.lineTo(x1 - Math.cos(angle) * (headLen * 0.55), y1 - Math.sin(angle) * (headLen * 0.55));
        c.stroke();

        c.beginPath();
        c.moveTo(x1, y1);
        c.lineTo(x1 - headLen * Math.cos(angle - headAngle), y1 - headLen * Math.sin(angle - headAngle));
        c.lineTo(x1 - headLen * Math.cos(angle + headAngle), y1 - headLen * Math.sin(angle + headAngle));
        c.closePath();
        c.fill();
      }
    } else if (st.tool === 'circle') {
      var rx = Math.abs(x1 - x0) * 0.5;
      var ry = Math.abs(y1 - y0) * 0.5;
      var cx = (x0 + x1) * 0.5;
      var cy = (y0 + y1) * 0.5;
      if (rx > 2 || ry > 2) {
        c.beginPath();
        c.ellipse(cx, cy, Math.max(2, rx), Math.max(2, ry), 0, 0, Math.PI * 2);
        c.stroke();
      }
    } else if (st.tool === 'rect') {
      var rx0 = Math.min(x0, x1);
      var ry0 = Math.min(y0, y1);
      var rw = Math.abs(x1 - x0);
      var rh = Math.abs(y1 - y0);
      if (rw > 3 && rh > 3) {
        var rad = Math.min(12 * scale, rw * 0.25, rh * 0.25);
        c.beginPath();
        c.moveTo(rx0 + rad, ry0);
        c.lineTo(rx0 + rw - rad, ry0);
        c.quadraticCurveTo(rx0 + rw, ry0, rx0 + rw, ry0 + rad);
        c.lineTo(rx0 + rw, ry0 + rh - rad);
        c.quadraticCurveTo(rx0 + rw, ry0 + rh, rx0 + rw - rad, ry0 + rh);
        c.lineTo(rx0 + rad, ry0 + rh);
        c.quadraticCurveTo(rx0, ry0 + rh, rx0, ry0 + rh - rad);
        c.lineTo(rx0, ry0 + rad);
        c.quadraticCurveTo(rx0, ry0, rx0 + rad, ry0);
        c.closePath();
        c.stroke();
      }
    }
    c.restore();
  }

  /* ── Main Live Composition Render Frame ── */
  var lastDrawTs = 0;

  function drawCompositeFrame() {
    lastDrawTs = performance.now();
    var w = state.width;
    var h = state.height;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    /* Background Matte */
    ctx.fillStyle = '#08090d';
    ctx.fillRect(0, 0, w, h);

    var hasScreenReady = !!(state.screenStream && screenVideo.readyState >= 2 && screenVideo.videoWidth > 0);
    var hasCamReady = !!(state.camStream && camVideo.readyState >= 2 && camVideo.videoWidth > 0);

    /* Layer 1: Primary Video Feed (Screen or Full-Frame Cam) */
    if (hasScreenReady) {
      var sw = screenVideo.videoWidth;
      var sh = screenVideo.videoHeight;
      var scale = Math.min(w / sw, h / sh);
      var dw = sw * scale;
      var dh = sh * scale;
      var dx = (w - dw) * 0.5;
      var dy = (h - dh) * 0.5;
      ctx.drawImage(screenVideo, dx, dy, dw, dh);
    } else if (hasCamReady) {
      var cw = camVideo.videoWidth;
      var ch = camVideo.videoHeight;
      var cScale = Math.max(w / cw, h / ch);
      var cdw = cw * cScale;
      var cdh = ch * cScale;
      var cdx = (w - cdw) * 0.5;
      var cdy = (h - cdh) * 0.5;
      ctx.save();
      if (state.camMirror) {
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(camVideo, cdx, cdy, cdw, cdh);
      ctx.restore();
    } else {
      /* Subtle Darkroom Grid on Standby Canvas */
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.03)';
      ctx.lineWidth = 1;
      for (var gx = 40; gx < w; gx += 40) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (var gy = 40; gy < h; gy += 40) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }
      ctx.restore();
    }

    /* Layer 2: Live Annotation Highlighter Strokes */
    var now = performance.now();
    if (state.strokes.length > 0) {
      var alive = [];
      for (var si = 0; si < state.strokes.length; si += 1) {
        var st = state.strokes[si];
        var alpha = 1;
        if (st.fade && st.finishedAt) {
          var age = now - st.finishedAt;
          if (age >= 4000) continue;
          if (age > 3000) alpha = 1 - (age - 3000) / 1000;
        }
        drawStrokeOnCtx(ctx, st, w, h, alpha);
        alive.push(st);
      }
      if (alive.length !== state.strokes.length) {
        state.strokes = alive;
      }
    }
    if (state.activeStroke) {
      drawStrokeOnCtx(ctx, state.activeStroke, w, h, 1);
    }

    /* Layer 3: Glowing Circular Webcam Bubble PiP (when screen + webcam both active) */
    if (hasScreenReady && hasCamReady) {
      var target = getBubbleTarget(w, h);
      if (!state.bubbleInitialized || state.draggingBubble) {
        state.bubbleCurX = target.x;
        state.bubbleCurY = target.y;
        state.bubbleCurR = target.r;
        state.bubbleInitialized = true;
      } else {
        state.bubbleCurX += (target.x - state.bubbleCurX) * 0.24;
        state.bubbleCurY += (target.y - state.bubbleCurY) * 0.24;
        state.bubbleCurR += (target.r - state.bubbleCurR) * 0.24;
      }

      var bx = state.bubbleCurX;
      var by = state.bubbleCurY;
      var br = state.bubbleCurR;
      var borderW = Math.max(2.5, Math.round(br * 0.036));
      var isAluminum = state.bubbleColor.toLowerCase() === '#cbd5e1';

      /* Clean Studio Drop Shadow (restrained glow only when explicitly enabled) */
      ctx.save();
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.shadowColor = state.bubbleGlow ? state.bubbleColor : 'rgba(0,0,0,0.58)';
      ctx.shadowBlur = state.bubbleGlow ? Math.round(br * 0.18) : Math.round(br * 0.15);
      ctx.shadowOffsetY = state.bubbleGlow ? 0 : Math.round(br * 0.05);
      ctx.fillStyle = '#090b10';
      ctx.fill();
      ctx.restore();

      /* Clipped 1:1 Center-Cropped Webcam Video */
      ctx.save();
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();

      var vw = camVideo.videoWidth;
      var vh = camVideo.videoHeight;
      var side = Math.min(vw, vh);
      var sx = (vw - side) * 0.5;
      var sy = (vh - side) * 0.5;

      if (state.camMirror) {
        ctx.translate(bx, by);
        ctx.scale(-1, 1);
        ctx.drawImage(camVideo, sx, sy, side, side, -br, -br, br * 2, br * 2);
      } else {
        ctx.drawImage(camVideo, sx, sy, side, side, bx - br, by - br, br * 2, br * 2);
      }
      ctx.restore();

      /* Matte-Aluminum Bezel Ring + Crisp Outer/Inner Hairlines */
      ctx.save();
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.lineWidth = borderW;
      if (isAluminum) {
        var rimGrad = ctx.createLinearGradient(bx - br, by - br, bx + br, by + br);
        rimGrad.addColorStop(0, '#e2e8f0');
        rimGrad.addColorStop(0.5, '#94a3b8');
        rimGrad.addColorStop(1, '#cbd5e1');
        ctx.strokeStyle = rimGrad;
      } else {
        ctx.strokeStyle = state.bubbleColor;
      }
      if (state.bubbleGlow) {
        ctx.shadowColor = state.bubbleColor;
        ctx.shadowBlur = Math.round(br * 0.14);
      }
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(bx, by, br + borderW * 0.5, 0, Math.PI * 2);
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(0,0,0,0.48)';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(bx, by, Math.max(2, br - borderW * 0.65), 0, Math.PI * 2);
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(255,255,255,0.24)';
      ctx.stroke();
      ctx.restore();
    }
  }

  /* ── Stereo VU Meter Renderer ── */
  function computeRmsLevel(analyser, buf) {
    if (!analyser || !buf) return 0;
    analyser.getByteTimeDomainData(buf);
    var sum = 0;
    for (var i = 0; i < buf.length; i += 1) {
      var v = (buf[i] - 128) / 128;
      sum += v * v;
    }
    var rms = Math.sqrt(sum / buf.length);
    /* Boost slightly for perceptual meter response */
    return Math.min(1, rms * 2.6);
  }

  function drawStereoVuMeter() {
    if (!vuCtx || !vuCanvas) return;
    var w = vuCanvas.width;
    var h = vuCanvas.height;

    var lvL = 0;
    var lvR = 0;
    var lvSys = 0;
    var lvMic = 0;

    if (audio.ctx && audio.ctx.state === 'running') {
      lvL = computeRmsLevel(audio.analyserL, audio.bufL);
      lvR = computeRmsLevel(audio.analyserR, audio.bufR);
      lvSys = state.screenHasAudio && !state.sysMuted ? computeRmsLevel(audio.sysAnalyser, audio.bufSys) : 0;
      lvMic = state.micStream && !state.micMuted ? computeRmsLevel(audio.micAnalyser, audio.bufMic) : 0;
    }

    if (sysMeterFill) sysMeterFill.style.width = Math.round(lvSys * 100) + '%';
    if (micMeterFill) micMeterFill.style.width = Math.round(lvMic * 100) + '%';

    audio.peakHoldL = Math.max(lvL, audio.peakHoldL * 0.965);
    audio.peakHoldR = Math.max(lvR, audio.peakHoldR * 0.965);

    var peakLin = Math.max(audio.peakHoldL, audio.peakHoldR);
    if (vuPeakEl) {
      if (peakLin < 0.004) {
        vuPeakEl.textContent = '-∞ dB';
      } else {
        var db = Math.max(-48, Math.min(0, 20 * Math.log10(peakLin)));
        vuPeakEl.textContent = db.toFixed(1) + ' dB';
      }
    }

    vuCtx.clearRect(0, 0, w, h);
    vuCtx.fillStyle = '#07090d';
    vuCtx.fillRect(0, 0, w, h);

    var segs = 28;
    var labelW = 16;
    var padX = 6;
    var gap = 2;
    var barAreaW = w - labelW - padX * 2;
    var segW = (barAreaW - gap * (segs - 1)) / segs;

    var drawRow = function (label, y, barH, level, peak) {
      vuCtx.fillStyle = '#8b93a6';
      vuCtx.font = '600 9px JetBrains Mono, monospace';
      vuCtx.textBaseline = 'middle';
      vuCtx.fillText(label, 5, y + barH * 0.5);

      var lit = Math.round(level * segs);
      var peakIdx = Math.min(segs - 1, Math.floor(peak * segs));

      for (var i = 0; i < segs; i += 1) {
        var sx = labelW + padX + i * (segW + gap);
        var ratio = i / segs;
        var colOn = ratio < 0.68 ? '#22c55e' : ratio < 0.88 ? '#f59e0b' : '#f43f5e';
        var colOff = ratio < 0.68 ? 'rgba(34,197,94,0.12)' : ratio < 0.88 ? 'rgba(245,158,11,0.12)' : 'rgba(244,63,94,0.14)';
        var isLit = i < lit || (peak > 0.02 && i === peakIdx);
        vuCtx.fillStyle = isLit ? colOn : colOff;
        vuCtx.fillRect(sx, y, Math.max(2, segW), barH);
      }
    };

    drawRow('L', 9, 13, lvL, audio.peakHoldL);
    drawRow('R', 28, 13, lvR, audio.peakHoldR);

    /* dB Scale Markers */
    vuCtx.fillStyle = 'rgba(139,147,166,0.55)';
    vuCtx.font = '500 8px JetBrains Mono, monospace';
    vuCtx.fillText('-48', labelW + padX, 50);
    vuCtx.fillText('-12', labelW + padX + barAreaW * 0.64, 50);
    vuCtx.fillText('0 dB', w - 24, 50);
  }

  /* ── Dual-Driver Frame Loop (rAF + Background Anti-Throttle Blob Worker) ── */
  var bgWorker = null;
  var bgFallbackTimer = null;

  function startBackgroundPumper() {
    stopBackgroundPumper();
    var intervalMs = Math.max(15, Math.round(1000 / state.fps));
    try {
      var workerCode = 'var t=setInterval(function(){postMessage(1);},' + intervalMs + ');onmessage=function(){clearInterval(t);};';
      var blob = new Blob([workerCode], { type: 'application/javascript' });
      var url = URL.createObjectURL(blob);
      bgWorker = new Worker(url);
      URL.revokeObjectURL(url);
      bgWorker.onmessage = function () {
        if (state.mode === 'recording') {
          updateMicNoiseGate();
          if (performance.now() - lastDrawTs >= intervalMs * 0.85) {
            drawCompositeFrame();
          }
        }
      };
    } catch (e) {
      bgFallbackTimer = setInterval(function () {
        if (state.mode === 'recording') {
          updateMicNoiseGate();
          if (performance.now() - lastDrawTs >= intervalMs * 0.85) {
            drawCompositeFrame();
          }
        }
      }, intervalMs);
    }
  }

  function stopBackgroundPumper() {
    if (bgWorker) {
      try {
        bgWorker.postMessage('stop');
        bgWorker.terminate();
      } catch (e) {}
      bgWorker = null;
    }
    if (bgFallbackTimer) {
      clearInterval(bgFallbackTimer);
      bgFallbackTimer = null;
    }
  }

  function animationLoop() {
    if (state.mode !== 'review') {
      drawCompositeFrame();
    }
    updateMicNoiseGate();
    drawStereoVuMeter();
    if (state.mode === 'recording' || state.mode === 'paused') {
      updateLiveTelemetry();
    }
    window.requestAnimationFrame(animationLoop);
  }

  /* ── Canvas Pointer Interaction (Annotation Pen + Webcam Bubble Drag) ── */
  function getCanvasNormPoint(ev) {
    var rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return { x: 0.5, y: 0.5 };
    return {
      x: Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (ev.clientY - rect.top) / rect.height))
    };
  }

  function isPointInsideBubble(nx, ny) {
    if (!state.screenStream || !state.camStream || !state.bubbleInitialized) return false;
    var px = nx * state.width;
    var py = ny * state.height;
    var dist = Math.hypot(px - state.bubbleCurX, py - state.bubbleCurY);
    return dist <= state.bubbleCurR + 10;
  }

  canvas.addEventListener('pointerdown', function (ev) {
    if (ev.button !== 0 || state.mode === 'review') return;
    var pt = getCanvasNormPoint(ev);

    if (state.penEnabled) {
      canvas.setPointerCapture(ev.pointerId);
      state.activeStroke = {
        tool: state.penTool,
        color: state.penColor,
        width: state.penWidth,
        fade: state.penAutoFade,
        points: [pt],
        finishedAt: 0
      };
      return;
    }

    if (isPointInsideBubble(pt.x, pt.y)) {
      canvas.setPointerCapture(ev.pointerId);
      state.draggingBubble = true;
      state.dragOffsetX = pt.x * state.width - state.bubbleCurX;
      state.dragOffsetY = pt.y * state.height - state.bubbleCurY;
      canvasShell.classList.add('is-bubble-drag');
    }
  });

  canvas.addEventListener('pointermove', function (ev) {
    if (state.mode === 'review') return;
    var pt = getCanvasNormPoint(ev);

    if (state.activeStroke) {
      if (state.activeStroke.tool === 'pen') {
        var last = state.activeStroke.points[state.activeStroke.points.length - 1];
        if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) > 0.002) {
          state.activeStroke.points.push(pt);
        }
      } else {
        if (state.activeStroke.points.length < 2) state.activeStroke.points.push(pt);
        else state.activeStroke.points[1] = pt;
      }
      return;
    }

    if (state.draggingBubble) {
      var targetX = pt.x * state.width - state.dragOffsetX;
      var targetY = pt.y * state.height - state.dragOffsetY;
      state.bubbleCustomNorm = {
        x: Math.max(0.04, Math.min(0.96, targetX / state.width)),
        y: Math.max(0.04, Math.min(0.96, targetY / state.height))
      };
      clearBubbleCornerActive();
      return;
    }

    if (!state.penEnabled) {
      canvasShell.classList.toggle('is-bubble-hover', isPointInsideBubble(pt.x, pt.y));
    }
  });

  function finishPointerAction(ev) {
    if (state.activeStroke) {
      state.activeStroke.finishedAt = performance.now();
      state.strokes.push(state.activeStroke);
      state.activeStroke = null;
    }
    if (state.draggingBubble) {
      state.draggingBubble = false;
      canvasShell.classList.remove('is-bubble-drag');
    }
    try {
      if (ev && ev.pointerId != null && canvas.hasPointerCapture(ev.pointerId)) {
        canvas.releasePointerCapture(ev.pointerId);
      }
    } catch (e) {}
  }

  canvas.addEventListener('pointerup', finishPointerAction);
  canvas.addEventListener('pointercancel', finishPointerAction);

  function setPenEnabled(next) {
    state.penEnabled = !!next;
    canvasShell.classList.toggle('is-pen-mode', state.penEnabled);
    if (hudPenEl) hudPenEl.classList.toggle('gr-hidden', !state.penEnabled);
    if (transportPenBtn) {
      transportPenBtn.classList.toggle('active', state.penEnabled);
      transportPenBtn.setAttribute('aria-pressed', String(state.penEnabled));
    }
    if (sidePenToggle) {
      sidePenToggle.classList.toggle('active', state.penEnabled);
      sidePenToggle.setAttribute('aria-pressed', String(state.penEnabled));
      sidePenToggle.innerHTML = grIco('penTool', 13) + '<span>' + (state.penEnabled ? 'Рисование ВКЛ (D)' : 'Включить рисование (D)') + '</span>';
    }
  }

  function undoStroke() {
    if (!state.strokes.length) return;
    state.strokes.pop();
  }

  function clearStrokes() {
    state.strokes = [];
    state.activeStroke = null;
  }

  function clearBubbleCornerActive() {
    var btns = document.querySelectorAll('#grBubblePosGrid [data-pos]');
    btns.forEach(function (b) { b.classList.remove('active'); });
  }

  /* ── Recording Lifecycle (Countdown -> Start -> Pause/Resume -> Stop -> Review) ── */
  function cancelCountdown() {
    if (state.countdownTimer) {
      clearInterval(state.countdownTimer);
      state.countdownTimer = null;
    }
    countdownOverlay.classList.remove('open');
    if (state.mode === 'countdown') {
      state.mode = 'idle';
      syncUi();
    }
  }

  function requestStartRecording() {
    if (state.mode === 'recording' || state.mode === 'paused' || state.mode === 'countdown') return;

    if (typeof window.MediaRecorder === 'undefined') {
      toast('MediaRecorder не поддерживается вашим браузером', 'err');
      return;
    }

    if (!state.screenStream && !state.camStream) {
      startScreenCapture().then(function (ok) {
        if (ok) beginCountdownOrRecord();
      });
      return;
    }
    beginCountdownOrRecord();
  }

  function beginCountdownOrRecord() {
    if (state.mode === 'review') enterLiveMode();
    if (state.countdownSec <= 0) {
      startActualRecording();
      return;
    }
    state.mode = 'countdown';
    state.countdownRemaining = state.countdownSec;
    countNumEl.textContent = String(state.countdownRemaining);
    countdownOverlay.classList.add('open');
    playCountdownBeep(false);
    syncUi();

    state.countdownTimer = setInterval(function () {
      state.countdownRemaining -= 1;
      if (state.countdownRemaining <= 0) {
        clearInterval(state.countdownTimer);
        state.countdownTimer = null;
        countdownOverlay.classList.remove('open');
        playCountdownBeep(true);
        startActualRecording();
      } else {
        countNumEl.textContent = String(state.countdownRemaining);
        playCountdownBeep(false);
      }
    }, 1000);
  }

  function startActualRecording() {
    drawCompositeFrame();

    /* Always attach mixDest audio track (keepalive osc prevents stalls) so mid-recording mic/unmute captures live audio */
    ensureAudioMixer();
    var audioTracks = [];
    if (audio.mixDest && audio.mixDest.stream) {
      audioTracks = audio.mixDest.stream.getAudioTracks();
    }

    var canvasStream;
    try {
      canvasStream = canvas.captureStream(state.fps);
    } catch (e) {
      toast('Не удалось захватить поток холста', 'err');
      state.mode = 'idle';
      syncUi();
      return;
    }

    var tracks = canvasStream.getVideoTracks().concat(audioTracks);
    var combinedStream = new MediaStream(tracks);
    var mimeInfo = pickRecorderMime(audioTracks.length > 0);
    var rates = getTargetBitrates();

    var recOptions = {
      videoBitsPerSecond: rates.videoBps
    };
    if (audioTracks.length > 0) {
      recOptions.audioBitsPerSecond = rates.audioBps;
    }
    if (mimeInfo.mimeType) {
      recOptions.mimeType = mimeInfo.mimeType;
    }

    var recorder;
    try {
      recorder = new MediaRecorder(combinedStream, recOptions);
    } catch (err) {
      try {
        recorder = new MediaRecorder(combinedStream);
      } catch (err2) {
        toast('Ошибка запуска MediaRecorder: ' + (err2 && err2.message ? err2.message : 'unknown'), 'err');
        state.mode = 'idle';
        syncUi();
        return;
      }
    }

    state.recorder = recorder;
    state.recordStream = combinedStream;
    state.chunks = [];
    state.recordedBytes = 0;
    state.accumulatedMs = 0;
    state.segmentStartMs = performance.now();
    state.discordWarned = false;
    state.stopping = false;
    state.mode = 'recording';

    if (codecBadge) codecBadge.textContent = mimeInfo.label;

    recorder.ondataavailable = function (ev) {
      if (ev.data && ev.data.size > 0) {
        state.chunks.push(ev.data);
        state.recordedBytes += ev.data.size;
        updateLiveTelemetry();

        if (state.discordMode && !state.stopping) {
          if (!state.discordWarned && state.recordedBytes >= 8.3 * 1024 * 1024) {
            state.discordWarned = true;
            toast('Приближаемся к лимиту Discord 9.5 МБ!', 'warn');
          }
          if (state.discordAutoStop && state.recordedBytes >= DISCORD_AUTOSTOP_BYTES) {
            state.stopping = true;
            toast('Авто-стоп Discord: достигнут безопасный предел <9.5 МБ', 'ok');
            stopRecording();
          }
        }
      }
    };

    recorder.onerror = function () {
      toast('Сбой записи MediaRecorder', 'err');
      stopRecording();
    };

    recorder.onstop = function () {
      stopBackgroundPumper();
      if (state.segmentStartMs > 0) {
        state.accumulatedMs += performance.now() - state.segmentStartMs;
        state.segmentStartMs = 0;
      }
      var elapsedMs = Math.max(200, Math.round(state.accumulatedMs));
      var durationSec = elapsedMs / 1000;
      var finalType = (recorder && recorder.mimeType) || mimeInfo.mimeType || 'video/webm';
      var rawBlob = new Blob(state.chunks, { type: finalType });
      state.chunks = [];
      state.recorder = null;
      state.recordStream = null;
      state.stopping = false;

      if (rawBlob.size < 128) {
        state.mode = 'idle';
        syncUi();
        toast('Запись оказалась пустой — попробуйте ещё раз', 'warn');
        return;
      }

      var takeWidth = state.width;
      var takeHeight = state.height;
      var takeFps = state.fps;

      patchWebmDuration(rawBlob, elapsedMs).then(function (fixedBlob) {
        state.takeCounter += 1;
        var take = {
          id: 'take-' + state.takeCounter + '-' + Date.now(),
          index: state.takeCounter,
          name: buildTakeFilename(),
          blob: fixedBlob,
          url: URL.createObjectURL(fixedBlob),
          size: fixedBlob.size,
          durationSec: durationSec,
          width: takeWidth,
          height: takeHeight,
          fps: takeFps,
          discordFit: fixedBlob.size <= DISCORD_LIMIT_BYTES
        };

        state.takes.unshift(take);
        if (state.takes.length > 6) {
          var dropped = state.takes.pop();
          if (dropped && dropped.url) URL.revokeObjectURL(dropped.url);
        }

        openTakeReview(take);
        toast('Запись сохранена (' + formatMb(take.size) + ')', 'ok');
      });
    };

    startBackgroundPumper();
    try {
      recorder.start(500);
    } catch (e) {
      stopBackgroundPumper();
      toast('Не удалось начать запись потока', 'err');
      state.mode = 'idle';
    }
    syncUi();
  }

  function togglePauseRecording() {
    if (!state.recorder) return;
    if (state.mode === 'recording') {
      try {
        state.recorder.pause();
        state.accumulatedMs += performance.now() - state.segmentStartMs;
        state.segmentStartMs = 0;
        state.mode = 'paused';
        syncUi();
        toast('Запись на паузе', 'info');
      } catch (e) {
        toast('Пауза не поддерживается этим кодеком', 'warn');
      }
    } else if (state.mode === 'paused') {
      try {
        state.recorder.resume();
        state.segmentStartMs = performance.now();
        state.mode = 'recording';
        syncUi();
        toast('Запись продолжена', 'ok');
      } catch (e) {
        toast('Не удалось возобновить запись', 'err');
      }
    }
  }

  function stopRecording() {
    if (state.mode === 'countdown') {
      cancelCountdown();
      return;
    }
    if (!state.recorder) return;
    if (state.mode === 'recording' && state.segmentStartMs > 0) {
      state.accumulatedMs += performance.now() - state.segmentStartMs;
      state.segmentStartMs = 0;
    }
    try {
      if (state.recorder.state !== 'inactive') {
        state.recorder.stop();
      }
    } catch (e) {
      state.mode = 'idle';
      stopBackgroundPumper();
      syncUi();
    }
  }

  /* ── Instant Post-Recording Studio Review & Handoff ── */
  function getActiveTake() {
    for (var i = 0; i < state.takes.length; i += 1) {
      if (state.takes[i].id === state.activeTakeId) return state.takes[i];
    }
    return state.takes[0] || null;
  }

  function openTakeReview(take) {
    if (!take) return;
    state.activeTakeId = take.id;
    state.mode = 'review';

    canvasShell.classList.add('gr-hidden');
    transportBar.classList.add('gr-hidden');
    reviewWrap.classList.add('open');

    previewVideo.src = take.url;
    previewVideo.currentTime = 0;

    reviewTitle.textContent = 'Дубль #' + take.index + ' · ' + take.name;
    reviewDur.textContent = API.fmtTime(take.durationSec, false);
    reviewSize.textContent = formatMb(take.size);
    reviewRes.textContent = take.width + '×' + take.height + ' · ' + take.fps + ' FPS';

    reviewDiscordBadge.classList.remove('gr-hidden', 'st-badge-ok', 'st-badge-warn');
    if (take.discordFit) {
      reviewDiscordBadge.classList.add('st-badge-ok');
      reviewDiscordBadge.textContent = 'Discord OK (<9.5 МБ)';
    } else {
      reviewDiscordBadge.classList.add('st-badge-warn');
      reviewDiscordBadge.textContent = '> 9.5 МБ (сожми в Монтаже)';
    }

    renderTakesList();
    syncUi();
  }

  function enterLiveMode() {
    try { previewVideo.pause(); } catch (e) {}
    state.mode = 'idle';
    state.recordedBytes = 0;
    state.accumulatedMs = 0;
    reviewWrap.classList.remove('open');
    canvasShell.classList.remove('gr-hidden');
    transportBar.classList.remove('gr-hidden');
    updateLiveTelemetry();
    syncUi();
  }

  function handoffActiveTake(kind, targetUrl, btnEl, defaultHtml) {
    var take = getActiveTake();
    if (!take || !take.blob) {
      toast('Нет готовой записи для передачи', 'warn');
      return;
    }
    if (!window.STUDIO_HANDOFF || typeof window.STUDIO_HANDOFF.save !== 'function') {
      toast('Модуль STUDIO_HANDOFF недоступен — скачайте .webm и откройте инструмент вручную', 'warn');
      return;
    }

    if (btnEl) {
      btnEl.disabled = true;
      btnEl.textContent = 'Передача...';
    }

    var meta = {
      name: take.name,
      mimeType: take.blob.type || 'video/webm',
      size: take.size,
      duration: take.durationSec,
      width: take.width,
      height: take.height,
      source: 'studio-record'
    };

    Promise.resolve(window.STUDIO_HANDOFF.save(kind, take.blob, meta))
      .then(function () {
        window.location.href = targetUrl;
      })
      .catch(function (err) {
        if (btnEl) {
          btnEl.disabled = false;
          btnEl.innerHTML = defaultHtml;
        }
        toast('Не удалось передать файл: ' + (err && err.message ? err.message : 'ошибка хранилища'), 'err');
      });
  }

  function renderTakesList() {
    if (!takesListEl) return;
    if (!state.takes.length) {
      takesListEl.innerHTML = '<div class="gr-hint">Записанные дубли появятся здесь — можно пересматривать и сравнивать.</div>';
      return;
    }
    takesListEl.innerHTML = state.takes.map(function (t) {
      var isAct = state.mode === 'review' && state.activeTakeId === t.id;
      var fitIcon = t.discordFit ? grIco('shieldCheck', 12) : grIco('film', 12);
      return (
        '<div class="gr-take-item' + (isAct ? ' active' : '') + '" data-take-id="' + API.esc(t.id) + '">' +
          '<div class="gr-take-info">' +
            '<span class="gr-take-name" style="display:inline-flex;align-items:center;gap:5px">' + fitIcon + '<span>Дубль #' + t.index + '</span></span>' +
            '<span class="gr-take-sub">' + API.esc(API.fmtTime(t.durationSec, false)) + ' · ' + API.esc(formatMb(t.size)) + ' · ' + t.height + 'p</span>' +
          '</div>' +
          '<button type="button" class="st-icon-btn" data-del-take="' + API.esc(t.id) + '" title="Удалить дубль" aria-label="Удалить дубль">' + grIco('close', 13) + '</button>' +
        '</div>'
      );
    }).join('');
  }

  /* ── Telemetry & UI Synchronization ── */
  function updateLiveTelemetry() {
    var ms = getElapsedMs();
    var bytes = state.recordedBytes;

    /* Smoothly estimate in-flight bytes between 500ms MediaRecorder chunks */
    if (state.mode === 'recording' && bytes === 0 && ms > 400) {
      var rates = getTargetBitrates();
      bytes = Math.round((rates.totalBps / 8) * (ms / 1000));
    }

    if (topTimerEl) topTimerEl.textContent = formatRecTime(ms);
    if (topSizeEl) {
      topSizeEl.textContent = state.discordMode
        ? formatMb(bytes) + ' / 9.5 MB'
        : formatMb(bytes);
      topSizeEl.classList.toggle('is-warn', state.discordMode && bytes >= 7.6 * 1024 * 1024 && bytes < 8.8 * 1024 * 1024);
      topSizeEl.classList.toggle('is-danger', state.discordMode && bytes >= 8.8 * 1024 * 1024);
    }

    if (discordMeter && discordMeterVal && discordBarFill) {
      var pct = Math.min(100, (bytes / DISCORD_LIMIT_BYTES) * 100);
      discordMeterVal.textContent = (bytes / (1024 * 1024)).toFixed(1) + ' / 9.5 MB';
      discordBarFill.style.width = pct.toFixed(1) + '%';
      discordBarFill.classList.toggle('is-warn', pct >= 78 && pct < 92);
      discordBarFill.classList.toggle('is-danger', pct >= 92);
    }
  }

  function syncUi() {
    var hasScreen = !!state.screenStream;
    var hasCam = !!state.camStream;
    var hasMic = !!state.micStream;
    var activeSources = (hasScreen ? 1 : 0) + (hasCam ? 1 : 0) + (hasMic ? 1 : 0);
    var isLiveBusy = state.mode === 'recording' || state.mode === 'paused' || state.mode === 'countdown';

    if (srcCountEl) srcCountEl.textContent = activeSources + ' / 3';

    /* Source Cards */
    cardScreen.classList.toggle('is-on', hasScreen);
    screenPill.textContent = hasScreen ? 'АКТИВЕН' : 'ВЫКЛ';
    if (hasScreen) {
      var sTrack = state.screenStream.getVideoTracks()[0];
      var sSet = sTrack && typeof sTrack.getSettings === 'function' ? sTrack.getSettings() : {};
      var resStr = sSet.width && sSet.height ? sSet.width + '×' + sSet.height : 'Захват экрана';
      screenMeta.textContent = resStr;
      screenAudioTag.textContent = state.screenHasAudio ? 'Звук ВКЛ' : 'Без звука';
      btnScreen.innerHTML = grIco('stop', 12) + '<span>Отключить</span>';
      btnScreen.classList.remove('st-btn-accent');
      btnScreen.classList.add('st-btn-danger');
      btnScreenSwitch.classList.remove('gr-hidden');
    } else {
      screenMeta.textContent = 'Окно, вкладка или весь экран';
      screenAudioTag.textContent = '';
      btnScreen.innerHTML = grIco('monitor', 13) + '<span>Выбрать экран</span>';
      btnScreen.classList.add('st-btn-accent');
      btnScreen.classList.remove('st-btn-danger');
      btnScreenSwitch.classList.add('gr-hidden');
    }

    cardCam.classList.toggle('is-on', hasCam);
    camPill.textContent = hasCam ? 'АКТИВЕН' : 'ВЫКЛ';
    camMeta.textContent = hasCam
      ? (hasScreen ? 'Кружочек PiP поверх экрана' : 'Полноэкранный режим веб-камеры')
      : 'Вшивается в холст кружочком';
    btnCam.innerHTML = hasCam ? (grIco('stop', 12) + '<span>Выключить вебку</span>') : (grIco('camera', 13) + '<span>Включить вебку</span>');
    btnCam.classList.toggle('st-btn-danger', hasCam);

    cardMic.classList.toggle('is-on', hasMic);
    micPill.textContent = hasMic ? (state.micMuted ? 'MUTE' : 'АКТИВЕН') : 'ВЫКЛ';
    micMeta.textContent = hasMic
      ? (state.micMuted ? 'Микрофон приглушён (M)' : (state.micDenoise ? 'Шумодав + стерео-микшер' : 'Подключён к стерео-микшеру'))
      : 'Микшируется с системным звуком';
    if (micDenoiseCheck) micDenoiseCheck.checked = state.micDenoise;
    btnMic.innerHTML = hasMic ? (grIco('stop', 12) + '<span>Выключить мик</span>') : (grIco('mic', 13) + '<span>Включить мик</span>');
    btnMic.classList.toggle('st-btn-danger', hasMic);

    /* Standby Overlay */
    standbyOverlay.classList.toggle('hidden', hasScreen || hasCam);

    /* Top Status Pill */
    statePill.classList.remove('is-ready', 'is-count', 'is-rec', 'is-paused', 'is-review');
    if (state.mode === 'recording') {
      statePill.classList.add('is-rec');
      stateText.textContent = 'REC';
    } else if (state.mode === 'paused') {
      statePill.classList.add('is-paused');
      stateText.textContent = 'ПАУЗА';
    } else if (state.mode === 'countdown') {
      statePill.classList.add('is-count');
      stateText.textContent = 'ОТСЧЁТ ' + state.countdownRemaining;
    } else if (state.mode === 'review') {
      statePill.classList.add('is-review');
      stateText.textContent = 'ПРЕВЬЮ';
    } else if (hasScreen || hasCam) {
      statePill.classList.add('is-ready');
      stateText.textContent = 'ГОТОВ К REC';
    } else {
      stateText.textContent = 'ВЫБЕРИ ИСТОЧНИК';
    }

    canvasShell.classList.toggle('is-recording', state.mode === 'recording');
    canvasShell.classList.toggle('is-paused', state.mode === 'paused');

    /* Transport Buttons */
    btnRec.classList.toggle('gr-hidden', state.mode === 'recording' || state.mode === 'paused');
    btnRec.disabled = state.mode === 'countdown';
    btnRecText.textContent = hasScreen || hasCam ? 'Начать запись' : 'Выбрать экран и записать';

    btnPause.classList.toggle('gr-hidden', state.mode !== 'recording' && state.mode !== 'paused');
    btnPause.innerHTML = state.mode === 'paused' ? (grIco('play', 12) + '<span>Продолжить</span>') : (grIco('pause', 12) + '<span>Пауза</span>');

    btnStop.classList.toggle('gr-hidden', state.mode !== 'recording' && state.mode !== 'paused');

    /* Discord Mode & Bitrate Display */
    var rates = getTargetBitrates();
    var mbpsText = (rates.totalBps / 1000000).toFixed(2) + ' Mbps';
    if (bitrateBadge) bitrateBadge.textContent = state.discordMode ? 'DISCORD · ' + mbpsText : mbpsText;
    if (specBadge) specBadge.textContent = state.width + '×' + state.height + ' · ' + state.fps + ' FPS';
    if (hudSourceEl) {
      var modeLbl = hasScreen && hasCam
        ? 'ЭКРАН + ВЕБКА PiP'
        : hasScreen
          ? 'ЗАХВАТ ЭКРАНА'
          : hasCam
            ? 'ВЕБ-КАМЕРА'
            : 'LIVE COMPOSITOR';
      hudSourceEl.textContent = modeLbl + ' · ' + state.width + '×' + state.height + ' · ' + state.fps + ' FPS';
    }

    topDiscordBtn.classList.toggle('active', state.discordMode);
    topDiscordBtn.setAttribute('aria-pressed', String(state.discordMode));
    discordCheck.checked = state.discordMode;
    if (discordSwitchVal) discordSwitchVal.textContent = state.discordMode ? 'ВКЛ' : 'ВЫКЛ';
    discordCard.classList.toggle('is-on', state.discordMode);
    discordOpts.classList.toggle('gr-hidden', !state.discordMode);
    qualityBox.classList.toggle('gr-hidden', state.discordMode);
    discordMeter.classList.toggle('show', state.discordMode);

    if (state.discordMode) {
      discordInfo.textContent =
        'Видео ' + (rates.videoBps / 1000000).toFixed(2) + ' Mbps + Аудио 96 kbps · до ~' + state.discordTargetSec + 'с гарантированно <9.5 МБ';
    } else {
      discordInfo.textContent = 'Выключен · Свободный битрейт (' + mbpsText + ') для максимальной чёткости.';
    }

    /* Lock Resolution / FPS / Discord settings while recording */
    var lockSelectors = document.querySelectorAll('#grResTabs button, #grFpsTabs button, #grDiscordDurTabs button, #grCountdownTabs button');
    lockSelectors.forEach(function (el) { el.disabled = isLiveBusy; });
    qualitySelect.disabled = isLiveBusy;
    discordCheck.disabled = isLiveBusy;
    topDiscordBtn.disabled = isLiveBusy;

    /* Audio Mute Buttons */
    sysMuteBtn.innerHTML = grIco(state.sysMuted ? 'volumeMute' : 'volume', 14);
    sysMuteBtn.setAttribute('aria-pressed', String(state.sysMuted));
    micMuteBtn.innerHTML = grIco(state.micMuted ? 'volumeMute' : 'volume', 14);
    micMuteBtn.setAttribute('aria-pressed', String(state.micMuted));

    if (statusLeftEl) {
      var parts = [];
      if (hasScreen) parts.push('Экран');
      if (state.screenHasAudio) parts.push('Сист.звук');
      if (hasCam) parts.push('Вебка PiP');
      if (hasMic) parts.push(state.micMuted ? 'Мик (Mute)' : 'Мик');
      statusLeftEl.textContent = parts.length
        ? 'Активно: ' + parts.join(' + ') + ' · ' + state.width + '×' + state.height + '@' + state.fps
        : 'Canvas Compositor · WebAudio Mixer · MediaRecorder (локально)';
    }

    updateLiveTelemetry();
  }

  /* ── Event Wiring ── */
  btnScreen.addEventListener('click', function () {
    if (state.screenStream) stopScreenCapture();
    else startScreenCapture();
  });
  btnScreenSwitch.addEventListener('click', function () {
    startScreenCapture();
  });

  btnCam.addEventListener('click', function () {
    if (state.camStream) stopCamCapture();
    else startCamCapture(camSelect.value || '');
  });
  camSelect.addEventListener('change', function () {
    if (state.camStream) startCamCapture(camSelect.value);
  });

  btnMic.addEventListener('click', function () {
    if (state.micStream) stopMicCapture();
    else startMicCapture(micSelect.value || '');
  });
  micSelect.addEventListener('change', function () {
    if (state.micStream) startMicCapture(micSelect.value);
  });

  $('grQuickLoomBtn').addEventListener('click', startQuickLoomBundle);
  $('grQuickScreenBtn').addEventListener('click', function () { startScreenCapture(); });
  $('grQuickCamBtn').addEventListener('click', function () { startCamCapture(); });
  $('grCancelCountBtn').addEventListener('click', cancelCountdown);

  /* Audio Mixer Sliders & Mutes */
  sysGainRange.addEventListener('input', function () {
    var pct = Number(sysGainRange.value) || 0;
    state.sysGain = pct / 100;
    sysGainVal.textContent = pct + '%';
    applyAudioGains();
  });
  micGainRange.addEventListener('input', function () {
    var pct = Number(micGainRange.value) || 0;
    state.micGain = pct / 100;
    micGainVal.textContent = pct + '%';
    applyAudioGains();
  });
  sysMuteBtn.addEventListener('click', function () {
    state.sysMuted = !state.sysMuted;
    applyAudioGains();
    syncUi();
  });
  micMuteBtn.addEventListener('click', function () {
    state.micMuted = !state.micMuted;
    applyAudioGains();
    syncUi();
  });
  if (micDenoiseCheck) {
    micDenoiseCheck.addEventListener('change', function () {
      state.micDenoise = !!micDenoiseCheck.checked;
      applyAudioGains();
      updateMicNoiseGate();
      syncUi();
      toast(
        state.micDenoise
          ? 'Шумодав микрофона включён (85 Hz HPF · EQ · Gate)'
          : 'Шумодав микрофона выключен (чистый вход)',
        'ok'
      );
    });
  }

  /* Transport Controls */
  btnRec.addEventListener('click', requestStartRecording);
  btnPause.addEventListener('click', togglePauseRecording);
  btnStop.addEventListener('click', stopRecording);

  transportPenBtn.addEventListener('click', function () { setPenEnabled(!state.penEnabled); });
  sidePenToggle.addEventListener('click', function () { setPenEnabled(!state.penEnabled); });
  $('grUndoStrokeBtn').addEventListener('click', undoStroke);
  $('grClearStrokeBtn').addEventListener('click', clearStrokes);
  $('grSideUndoBtn').addEventListener('click', undoStroke);
  $('grSideClearBtn').addEventListener('click', clearStrokes);

  /* Post-Recording Bar */
  btnDownload.addEventListener('click', function () {
    var take = getActiveTake();
    if (!take) return;
    API.downloadBlob(take.blob, take.name);
    toast('Скачивание ' + take.name, 'ok');
  });
  btnToVideo.addEventListener('click', function () {
    handoffActiveTake('video', '/studio/video?handoff=1', btnToVideo, grIco('film', 14) + '<span>Открыть в Видеомонтаже</span>');
  });
  btnToDrop.addEventListener('click', function () {
    handoffActiveTake('drop', '/studio/drop?handoff=1', btnToDrop, grIco('send', 14) + '<span>Передать через P2P Drop</span>');
  });
  btnNewTake.addEventListener('click', enterLiveMode);

  /* Session Takes List */
  takesListEl.addEventListener('click', function (ev) {
    var delBtn = ev.target && ev.target.closest ? ev.target.closest('[data-del-take]') : null;
    if (delBtn) {
      ev.stopPropagation();
      var delId = delBtn.getAttribute('data-del-take');
      var idx = -1;
      for (var i = 0; i < state.takes.length; i += 1) {
        if (state.takes[i].id === delId) { idx = i; break; }
      }
      if (idx !== -1) {
        var removed = state.takes.splice(idx, 1)[0];
        if (removed && removed.url) URL.revokeObjectURL(removed.url);
        if (state.activeTakeId === delId) {
          if (state.takes.length > 0) openTakeReview(state.takes[0]);
          else enterLiveMode();
        }
        renderTakesList();
      }
      return;
    }
    var item = ev.target && ev.target.closest ? ev.target.closest('[data-take-id]') : null;
    if (item) {
      if (state.mode === 'recording' || state.mode === 'paused') {
        toast('Сначала остановите текущую запись', 'warn');
        return;
      }
      var id = item.getAttribute('data-take-id');
      for (var j = 0; j < state.takes.length; j += 1) {
        if (state.takes[j].id === id) {
          openTakeReview(state.takes[j]);
          break;
        }
      }
    }
  });

  /* Webcam Bubble Inspector */
  $('grBubblePosGrid').addEventListener('click', function (ev) {
    var btn = ev.target && ev.target.closest ? ev.target.closest('[data-pos]') : null;
    if (!btn) return;
    state.bubblePos = btn.getAttribute('data-pos') || 'bottom-right';
    state.bubbleCustomNorm = null;
    clearBubbleCornerActive();
    btn.classList.add('active');
  });

  $('grBubbleSizeTabs').addEventListener('click', function (ev) {
    var btn = ev.target && ev.target.closest ? ev.target.closest('[data-size]') : null;
    if (!btn) return;
    state.bubbleSize = btn.getAttribute('data-size') || 'M';
    document.querySelectorAll('#grBubbleSizeTabs [data-size]').forEach(function (b) {
      b.classList.toggle('active', b === btn);
    });
  });

  $('grBubbleColors').addEventListener('click', function (ev) {
    var sw = ev.target && ev.target.closest ? ev.target.closest('[data-bcolor]') : null;
    if (!sw) return;
    var col = sw.getAttribute('data-bcolor') || '#cbd5e1';
    state.bubbleColor = col;
    $('grBubbleCustomColor').value = col;
    document.querySelectorAll('#grBubbleColors [data-bcolor]').forEach(function (s) {
      s.classList.toggle('active', s === sw);
    });
  });

  $('grBubbleCustomColor').addEventListener('input', function (ev) {
    state.bubbleColor = ev.target.value || '#cbd5e1';
    document.querySelectorAll('#grBubbleColors [data-bcolor]').forEach(function (s) {
      s.classList.remove('active');
    });
  });

  $('grCamMirror').addEventListener('change', function (ev) {
    state.camMirror = !!ev.target.checked;
  });

  $('grBubbleGlow').addEventListener('change', function (ev) {
    state.bubbleGlow = !!ev.target.checked;
  });

  /* Annotation Highlighter Inspector */
  $('grPenToolTabs').addEventListener('click', function (ev) {
    var btn = ev.target && ev.target.closest ? ev.target.closest('[data-tool]') : null;
    if (!btn) return;
    state.penTool = btn.getAttribute('data-tool') || 'pen';
    document.querySelectorAll('#grPenToolTabs [data-tool]').forEach(function (b) {
      b.classList.toggle('active', b === btn);
    });
    if (!state.penEnabled) setPenEnabled(true);
  });

  $('grPenColors').addEventListener('click', function (ev) {
    var sw = ev.target && ev.target.closest ? ev.target.closest('[data-pcolor]') : null;
    if (!sw) return;
    state.penColor = sw.getAttribute('data-pcolor') || '#f43f5e';
    document.querySelectorAll('#grPenColors [data-pcolor]').forEach(function (s) {
      s.classList.toggle('active', s === sw);
    });
  });

  $('grPenWidth').addEventListener('input', function (ev) {
    state.penWidth = Number(ev.target.value) || 6;
    $('grPenWidthVal').textContent = state.penWidth + ' px';
  });

  $('grPenAutoFade').addEventListener('change', function (ev) {
    state.penAutoFade = !!ev.target.checked;
  });

  /* Discord Mode & Video Settings */
  function setDiscordMode(enabled) {
    if (state.mode === 'recording' || state.mode === 'paused' || state.mode === 'countdown') return;
    state.discordMode = !!enabled;
    syncUi();
    if (state.discordMode) {
      toast('Режим Discord (<9.5 МБ) включён', 'ok');
    }
  }

  topDiscordBtn.addEventListener('click', function () {
    setDiscordMode(!state.discordMode);
  });
  discordCheck.addEventListener('change', function () {
    setDiscordMode(discordCheck.checked);
  });
  discordAutoStopCheck.addEventListener('change', function () {
    state.discordAutoStop = !!discordAutoStopCheck.checked;
  });

  $('grDiscordDurTabs').addEventListener('click', function (ev) {
    var btn = ev.target && ev.target.closest ? ev.target.closest('[data-ddur]') : null;
    if (!btn || btn.disabled) return;
    state.discordTargetSec = Number(btn.getAttribute('data-ddur')) || 60;
    document.querySelectorAll('#grDiscordDurTabs [data-ddur]').forEach(function (b) {
      b.classList.toggle('active', b === btn);
    });
    syncUi();
  });

  $('grResTabs').addEventListener('click', function (ev) {
    var btn = ev.target && ev.target.closest ? ev.target.closest('[data-res]') : null;
    if (!btn || btn.disabled) return;
    var r = btn.getAttribute('data-res');
    if (r === '1080') {
      state.width = 1920;
      state.height = 1080;
    } else {
      state.width = 1280;
      state.height = 720;
    }
    state.bubbleInitialized = false;
    document.querySelectorAll('#grResTabs [data-res]').forEach(function (b) {
      b.classList.toggle('active', b === btn);
    });
    syncUi();
  });

  $('grFpsTabs').addEventListener('click', function (ev) {
    var btn = ev.target && ev.target.closest ? ev.target.closest('[data-fps]') : null;
    if (!btn || btn.disabled) return;
    state.fps = Number(btn.getAttribute('data-fps')) === 60 ? 60 : 30;
    document.querySelectorAll('#grFpsTabs [data-fps]').forEach(function (b) {
      b.classList.toggle('active', b === btn);
    });
    syncUi();
  });

  qualitySelect.addEventListener('change', function () {
    state.qualityBps = Number(qualitySelect.value) || 4000000;
    syncUi();
  });

  $('grCountdownTabs').addEventListener('click', function (ev) {
    var btn = ev.target && ev.target.closest ? ev.target.closest('[data-cd]') : null;
    if (!btn || btn.disabled) return;
    state.countdownSec = Number(btn.getAttribute('data-cd')) || 0;
    document.querySelectorAll('#grCountdownTabs [data-cd]').forEach(function (b) {
      b.classList.toggle('active', b === btn);
    });
  });

  /* Keyboard Shortcuts */
  document.addEventListener('keydown', function (ev) {
    if (ev.altKey) return;
    var active = document.activeElement;
    if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.tagName === 'SELECT')) {
      return;
    }
    if ((ev.ctrlKey || ev.metaKey) && ev.code === 'KeyZ') {
      ev.preventDefault();
      undoStroke();
      return;
    }
    if (ev.ctrlKey || ev.metaKey) return;

    if (ev.key === 'Escape' && state.mode === 'countdown') {
      ev.preventDefault();
      cancelCountdown();
      return;
    }
    if (ev.code === 'KeyR') {
      ev.preventDefault();
      if (state.mode === 'recording' || state.mode === 'paused') stopRecording();
      else if (state.mode === 'idle') requestStartRecording();
    } else if (ev.code === 'KeyP') {
      if (state.mode === 'recording' || state.mode === 'paused') {
        ev.preventDefault();
        togglePauseRecording();
      }
    } else if (ev.code === 'KeyD') {
      if (state.mode !== 'review') {
        ev.preventDefault();
        setPenEnabled(!state.penEnabled);
      }
    } else if (ev.code === 'KeyC') {
      if (state.mode !== 'review') {
        ev.preventDefault();
        clearStrokes();
      }
    } else if (ev.code === 'KeyM') {
      ev.preventDefault();
      state.micMuted = !state.micMuted;
      applyAudioGains();
      syncUi();
      toast(state.micMuted ? 'Микрофон выключен (Mute)' : 'Микрофон включён', 'info');
    }
  });

  /* Cleanup on page leave */
  window.addEventListener('pagehide', function () {
    stopBackgroundPumper();
    stopStreamTracks(state.screenStream);
    stopStreamTracks(state.camStream);
    stopStreamTracks(state.micStream);
    state.takes.forEach(function (t) {
      if (t && t.url) URL.revokeObjectURL(t.url);
    });
    if (audio.ctx) {
      try { audio.ctx.close(); } catch (e) {}
    }
  });

  /* ── Boot ── */
  var detected = pickRecorderMime(true);
  if (codecBadge) codecBadge.textContent = detected.label;
  syncUi();
  drawCompositeFrame();
  window.requestAnimationFrame(animationLoop);
})();`;

export function renderStudioRecordPage(options?: StudioRecordPageOptions): string {
  return renderStudioPage({
    activeTool: 'record',
    title: 'GigaStudio Recorder — Запись экрана и веб-камеры',
    subtitle:
      'Mini-OBS и Loom прямо в браузере: захват экрана со звуком, кружочек веб-камеры PiP, стерео-микшер, живой маркер аннотаций и режим Discord <9.5 МБ.',
    publicBaseUrl: options?.publicBaseUrl ?? null,
    extraCss: STUDIO_RECORD_CSS,
    bodyHtml: buildRecordBodyHtml(),
    clientScript: STUDIO_RECORD_CLIENT_SCRIPT,
  });
}
