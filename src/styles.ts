import { css } from 'lit';

/**
 * Card styles. Colors only via Home Assistant theme variables.
 * Logical properties (inline-start/end) keep the layout RTL-ready.
 */
export const styles = css`
  :host {
    --acc-ok: var(--success-color, #43a047);
    --acc-warning: var(--warning-color, #ffa600);
    --acc-critical: var(--error-color, #db4437);
    --acc-on: var(
      --state-switch-on-color,
      var(--state-active-color, var(--primary-color))
    );
    --acc-gap: 8px;
    --acc-radius: var(--ha-card-border-radius, 12px);
  }

  /* tile background like the HA Server Health card, day / night */
  ha-card {
    --acc-tile-bg: #f5f5f5;
    --acc-colored-mix: 82%;
  }
  ha-card.dark {
    --acc-tile-bg: #252525;
    /* darker colored tiles at night */
    --acc-colored-mix: 55%;
  }

  ha-card {
    color: var(--primary-text-color);
    container-type: inline-size;
    padding: 10px 12px 12px;
    display: flex;
    flex-direction: column;
    gap: var(--acc-gap);
  }

  ha-icon,
  ha-state-icon {
    --mdc-icon-size: 18px;
    flex: none;
  }

  /* header */
  .header {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 24px;
  }
  .header-icon.on {
    color: var(--acc-ok);
  }
  .header-icon.off {
    color: var(--acc-critical);
  }
  .title {
    font-weight: 500;
    font-size: 1.05em;
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .version {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 0.8em;
    color: var(--secondary-text-color);
    cursor: pointer;
  }
  .version.has-update {
    color: var(--acc-warning);
    font-weight: 500;
  }
  .version ha-icon {
    --mdc-icon-size: 14px;
  }

  /* device tabs (several AdGuard instances): flat and square */
  .tabs {
    display: flex;
    gap: 0;
    overflow-x: auto;
    scrollbar-width: none;
    border-bottom: 1px solid var(--divider-color);
  }
  .tab {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    flex: 0 1 auto;
    min-width: 0;
    padding: 7px 14px 6px;
    margin-bottom: -1px;
    border: 0;
    border-bottom: 2px solid transparent;
    border-radius: 0;
    background: transparent;
    color: var(--secondary-text-color);
    font: inherit;
    font-size: 0.85em;
    cursor: pointer;
  }
  .tab:hover {
    background: color-mix(in srgb, var(--primary-color) 6%, transparent);
  }
  .tab.active {
    background: var(--acc-tile-bg);
    border-bottom-color: var(--primary-color);
    color: var(--primary-text-color);
    font-weight: 500;
  }
  .tab-label {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .tab-dot {
    flex: none;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--acc-ok);
  }
  .tab-dot.warning {
    background: var(--acc-warning);
  }
  .tab-dot.critical {
    background: var(--acc-critical);
  }

  /* health */
  .health {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 4px 8px;
    border-radius: 8px;
    font-size: 0.85em;
    background: color-mix(in srgb, var(--acc-color) 14%, transparent);
    color: var(--acc-color);
  }
  .health.ok {
    --acc-color: var(--acc-ok);
  }
  .health.warning {
    --acc-color: var(--acc-warning);
  }
  .health.critical {
    --acc-color: var(--acc-critical);
  }
  .health.clickable {
    cursor: pointer;
  }
  .health ha-icon {
    --mdc-icon-size: 16px;
  }
  .health-label {
    font-weight: 500;
  }
  .health-count {
    flex: 1;
    text-align: end;
  }
  .issues {
    list-style: none;
    margin: 0;
    padding: 0;
    font-size: 0.8em;
  }
  .issues li {
    padding: 3px 8px;
    border-inline-start: 3px solid var(--acc-warning);
    margin-block: 2px;
    cursor: pointer;
  }
  .issues li.critical {
    border-inline-start-color: var(--acc-critical);
  }

  /* tiles */
  .tiles {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--acc-gap);
  }
  @container (min-width: 400px) {
    .tiles {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
  }
  .tile {
    position: relative;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 6px 8px;
    border: 1px solid var(--divider-color);
    border-radius: 12px;
    background: var(--acc-tile-bg);
    cursor: pointer;
    min-width: 0;
    --acc-color: var(--primary-color);
  }
  .tile.warning {
    border-color: var(--acc-warning);
  }
  .tile.critical {
    border-color: var(--acc-critical);
  }
  .tile.warning {
    --acc-color: var(--acc-warning);
  }
  .tile.critical {
    --acc-color: var(--acc-critical);
  }
  .tile.warning .tile-value,
  .tile.critical .tile-value {
    color: var(--acc-color);
  }
  /* colored tiles (original adguard-card look) */
  .tile.colored {
    --acc-color: #fff;
    border-color: transparent;
    background: color-mix(
      in srgb,
      var(--tile-color) var(--acc-colored-mix),
      #000
    );
    color: #fff;
  }
  .tile.colored .tile-head {
    color: rgba(255, 255, 255, 0.85);
  }
  .tile.colored.warning,
  .tile.colored.critical {
    --acc-color: #fff;
    box-shadow: inset 0 0 0 2px var(--acc-warning);
  }
  .tile.colored.critical {
    box-shadow: inset 0 0 0 2px var(--acc-critical);
  }
  .tile.colored.warning .tile-value,
  .tile.colored.critical .tile-value {
    color: #fff;
  }
  .tile-head {
    display: flex;
    align-items: center;
    gap: 4px;
    color: var(--secondary-text-color);
    font-size: 0.75em;
  }
  .tile-head ha-icon {
    --mdc-icon-size: 14px;
  }
  .tile-label {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .tile-value {
    font-size: 1.15em;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .unit {
    font-size: 0.75em;
    font-weight: 400;
    margin-inline-start: 1px;
  }
  /* sparkline sits behind the value, so tiles keep their height */
  .spark {
    position: absolute;
    inset-inline: 0;
    bottom: 0;
    width: 100%;
    height: 30%;
    pointer-events: none;
  }
  .tile-head,
  .tile-value {
    position: relative;
    z-index: 1;
  }
  .spark-line {
    fill: none;
    stroke: var(--acc-color);
    stroke-width: 1.5;
    stroke-linejoin: round;
    opacity: 0.7;
  }
  .spark-area {
    fill: var(--acc-color);
    opacity: 0.12;
  }

  /* sections, styled after the HA Server Health card */
  .section {
    border-top: 1px solid var(--divider-color);
  }
  /* only lines between sections, none above the first one */
  .section:not(.section ~ .section) {
    border-top: 0;
  }
  .section-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 9px 2px 7px;
    cursor: pointer;
    user-select: none;
  }
  .section-title,
  .section-side {
    display: flex;
    align-items: center;
    gap: 7px;
  }
  .section-title {
    font-size: 16px;
    font-weight: 500;
    color: var(--primary-text-color);
  }
  .section-title ha-icon {
    --mdc-icon-size: 19px;
    color: var(--primary-color);
  }
  .section-side {
    color: var(--secondary-text-color);
    font-size: 12px;
  }
  .section-body {
    padding: 0 0 8px;
  }

  /* section bodies are indented like a sub menu */
  .tiles,
  .chips,
  .details-list,
  .row-divider {
    margin-inline: var(--acc-indent, 16px);
  }
  .chips {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(96px, 1fr));
    gap: var(--acc-gap);
  }
  .row-divider {
    height: 1px;
    margin-block: var(--acc-gap);
    background: var(--divider-color);
  }

  /* controls: tile look, left aligned like HA tiles */
  .chip {
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: 8px;
    min-width: 0;
    min-height: 32px;
    padding: 4px 10px;
    box-sizing: border-box;
    border: 1px solid var(--divider-color);
    border-radius: 10px;
    background: var(--acc-tile-bg);
    color: var(--primary-text-color);
    font: inherit;
    font-size: 0.8em;
    text-align: start;
    cursor: pointer;
    transition:
      background 0.2s,
      border-color 0.2s;
  }
  /* long labels hyphenate onto a second line instead of being cut */
  .chip-label {
    overflow: hidden;
    line-height: 1.15;
    hyphens: auto;
    overflow-wrap: anywhere;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
  }
  .chip.on ha-state-icon {
    color: var(--acc-on);
  }
  .chip.off {
    color: var(--secondary-text-color);
  }
  .chip.off ha-state-icon {
    color: var(--acc-critical);
  }
  .chip.pause ha-icon {
    color: var(--acc-warning);
  }
  .chip[disabled] {
    opacity: 0.4;
    pointer-events: none;
  }
  /* second row (refresh, admin): tinted with a gradient so it stands apart
     from the pause row and the switches. Override via --acc-extra-tint. */
  .chip.extra {
    --acc-extra-mix: color-mix(
      in srgb,
      var(--acc-extra-tint, var(--primary-color)) 16%,
      var(--acc-tile-bg)
    );
    background: linear-gradient(
      90deg,
      var(--acc-tile-bg),
      var(--acc-extra-mix)
    );
    border-color: color-mix(
      in srgb,
      var(--acc-extra-tint, var(--primary-color)) 35%,
      var(--divider-color)
    );
  }
  .chip.extra ha-icon {
    color: var(--acc-extra-tint, var(--primary-color));
  }
  .chip.extra[disabled] {
    filter: grayscale(1);
  }
  /* two-step confirmation, like the slzb-card restart button */
  .chip.armed {
    background: color-mix(in srgb, var(--acc-critical) 18%, var(--acc-tile-bg));
    border-color: var(--acc-critical);
    color: var(--acc-critical);
    font-weight: 500;
  }
  .chip.armed ha-icon,
  .chip.armed ha-state-icon {
    color: var(--acc-critical);
  }
  .chip.sent {
    background: color-mix(in srgb, var(--acc-ok) 18%, var(--acc-tile-bg));
    border-color: var(--acc-ok);
    color: var(--acc-ok);
  }
  .chip.sent ha-icon,
  .chip.sent ha-state-icon {
    color: var(--acc-ok);
  }

  /* details */
  .details-list {
    display: flex;
    flex-direction: column;
    font-size: 0.85em;
  }
  .detail {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 4px 2px;
    cursor: pointer;
    min-width: 0;
    border-bottom: 1px solid var(--divider-color, rgba(127, 127, 127, 0.15));
  }
  .detail:last-child {
    border-bottom: none;
  }
  .detail ha-state-icon {
    color: var(--secondary-text-color);
  }
  .detail-name {
    flex: 1;
    color: var(--secondary-text-color);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .detail-value {
    font-variant-numeric: tabular-nums;
  }

  .message {
    padding: 8px;
    color: var(--secondary-text-color);
  }
`;
