import { esc, formatMoney } from './format.js';

/**
 * Lightweight, crisp inline SVG cashflow bar chart (Revenue vs Expenses).
 */
export function renderCashflowChart(series, currency = 'USD') {
  const width = 560;
  const height = 210;
  const padL = 56;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;

  const maxVal = Math.max(100, ...series.flatMap((d) => [d.revenue, d.expenses]));
  const stepCount = 4;
  const niceMax = Math.ceil(maxVal / 100) * 100;

  let gridLines = '';
  for (let i = 0; i <= stepCount; i++) {
    const val = (niceMax / stepCount) * i;
    const y = padT + chartH - (val / niceMax) * chartH;
    const label = val >= 1000 ? `${(val / 1000).toFixed(val % 1000 === 0 ? 0 : 1)}k` : Math.round(val);
    gridLines += `
      <line x1="${padL}" y1="${y}" x2="${width - padR}" y2="${y}" stroke="var(--bc-border)" stroke-dasharray="${i === 0 ? '0' : '3 3'}" />
      <text x="${padL - 8}" y="${y + 4}" text-anchor="end" fill="var(--bc-text-muted)" font-size="11">${esc(label)}</text>
    `;
  }

  const slotW = chartW / Math.max(1, series.length);
  const barW = Math.min(22, Math.max(10, slotW * 0.28));

  const bars = series
    .map((d, idx) => {
      const cx = padL + idx * slotW + slotW / 2;
      const revH = Math.max(d.revenue > 0 ? 3 : 0, (d.revenue / niceMax) * chartH);
      const expH = Math.max(d.expenses > 0 ? 3 : 0, (d.expenses / niceMax) * chartH);
      const revY = padT + chartH - revH;
      const expY = padT + chartH - expH;
      return `
        <g class="bc-chart-group">
          <rect x="${cx - barW - 2}" y="${revY}" width="${barW}" height="${revH}" rx="4" fill="#059669">
            <title>${esc(d.label)} Collected: ${esc(formatMoney(d.revenue, currency))}</title>
          </rect>
          <rect x="${cx + 2}" y="${expY}" width="${barW}" height="${expH}" rx="4" fill="#cbd5e1">
            <title>${esc(d.label)} Expenses: ${esc(formatMoney(d.expenses, currency))}</title>
          </rect>
          <text x="${cx}" y="${height - 10}" text-anchor="middle" fill="var(--bc-text-muted)" font-size="11">${esc(d.label)}</text>
        </g>`;
    })
    .join('');

  return `
    <div class="bc-chart-wrap">
      <svg viewBox="0 0 ${width} ${height}" class="bc-svg-chart" role="img" aria-label="6-month revenue vs expenses chart">
        ${gridLines}
        ${bars}
      </svg>
      <div class="bc-chart-legend">
        <span><i class="bc-dot" style="background:#059669"></i> Revenue</span>
        <span><i class="bc-dot" style="background:#cbd5e1"></i> Expenses</span>
      </div>
    </div>`;
}

/**
 * Clean donut chart for invoice status distribution.
 */
export function renderStatusDonut(segments) {
  const total = segments.reduce((s, seg) => s + seg.count, 0);
  const size = 148;
  const r = 52;
  const circ = 2 * Math.PI * r;
  let offset = 0;

  const circles =
    total === 0
      ? `<circle cx="74" cy="74" r="${r}" fill="none" stroke="var(--bc-border)" stroke-width="16" />`
      : segments
          .filter((seg) => seg.count > 0)
          .map((seg) => {
            const frac = seg.count / total;
            const dash = frac * circ;
            const el = `<circle cx="74" cy="74" r="${r}" fill="none" stroke="${seg.color}" stroke-width="16" stroke-dasharray="${dash.toFixed(2)} ${circ.toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 74 74)"><title>${esc(seg.label)}: ${seg.count}</title></circle>`;
            offset += dash;
            return el;
          })
          .join('');

  const legend = segments
    .map(
      (seg) => `
      <div class="bc-donut-row">
        <span class="bc-donut-label"><i class="bc-dot" style="background:${seg.color}"></i>${esc(seg.label)}</span>
        <strong>${seg.count}</strong>
      </div>`,
    )
    .join('');

  return `
    <div class="bc-donut-wrap">
      <div class="bc-donut-svg-box">
        <svg viewBox="0 0 ${size} ${size}" width="148" height="148" role="img" aria-label="Invoice status breakdown">
          ${circles}
          <text x="74" y="71" text-anchor="middle" fill="var(--bc-text)" font-size="22" font-weight="700">${total}</text>
          <text x="74" y="88" text-anchor="middle" fill="var(--bc-text-muted)" font-size="11">Invoices</text>
        </svg>
      </div>
      <div class="bc-donut-legend">${legend}</div>
    </div>`;
}
