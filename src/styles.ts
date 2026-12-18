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

  ha-card {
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
    border-radius: 8px;
    background: var(--secondary-background-color, rgba(127, 127, 127, 0.1));
    cursor: pointer;
    min-width: 0;
    --acc-color: var(--primary-color);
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
    background: color-mix(in srgb, var(--tile-color) 72%, #000);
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

  /* sections */
  .section-head {
    display: flex;
    align-items: center;
    gap: 4px;
    cursor: pointer;
    font-size: 0.85em;
    color: var(--secondary-text-color);
    user-select: none;
  }
  .section-title {
    font-weight: 500;
  }
  .summary {
    margin-inline-start: auto;
  }

  /* switch chips */
  /* section bodies are indented like a sub menu */
  .chips,
  .details-list {
    margin: 6px var(--acc-indent, 16px) 0;
  }
  .chips {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(96px, 1fr));
    gap: var(--acc-gap);
  }
  .chip {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-width: 0;
    min-height: 32px;
    padding: 4px 8px;
    border-radius: 8px;
    font-size: 0.8em;
    cursor: pointer;
    background: var(--secondary-background-color, rgba(127, 127, 127, 0.1));
    color: var(--secondary-text-color);
    transition: background 0.2s;
  }
  /* long labels hyphenate onto a second line instead of being cut */
  .chip-label {
    overflow: hidden;
    text-align: center;
    line-height: 1.15;
    hyphens: auto;
    overflow-wrap: anywhere;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
  }
  .chip.on {
    background: color-mix(in srgb, var(--acc-on) 18%, transparent);
    color: var(--primary-text-color);
  }
  .chip.on ha-state-icon {
    color: var(--acc-on);
  }
  .chip.off ha-state-icon {
    color: var(--acc-critical);
  }
  .chip.confirming {
    background: color-mix(in srgb, var(--acc-critical) 22%, transparent);
    color: var(--acc-critical);
    font-weight: 500;
  }

  /* details */
  .details-list {
    display: flex;
    flex-direction: column;
    font-size: 0.85em;
  }
  .detail {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    padding: 4px 2px;
    cursor: pointer;
    min-width: 0;
    border-bottom: 1px solid var(--divider-color, rgba(127, 127, 127, 0.15));
  }
  .detail:last-child {
    border-bottom: none;
  }
  .detail-name {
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
