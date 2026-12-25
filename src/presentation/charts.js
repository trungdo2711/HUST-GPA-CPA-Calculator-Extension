// Layer: Presentation — SVG Line Chart Renderer & Interactive Tooltips

(function (root) {
  'use strict';

  function niceStep(range) {
    const rawStep = range / 5;
    const steps = [0.1, 0.2, 0.25, 0.5, 1];
    for (const s of steps) {
      if (rawStep <= s) return s;
    }
    return 1;
  }

  function escapeXml(value) {
    return String(value === undefined || value === null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function buildLineChartSvg(title, labels, values, color, chartId, pointLabels, darkMode, staticLabels) {
    const width = 640;
    const height = 250;
    const padL = 46;
    const padR = 20;
    const padT = 16;
    const padB = 46;
    const chartW = width - padL - padR;
    const chartH = height - padT - padB;

    const bands = darkMode
      ? [
          { min: 3.6, max: Infinity, label: 'Xuất sắc', fill: null, textColor: '#ce93d8' },
          { min: 3.2, max: 3.6, label: 'Giỏi', fill: 'rgba(76,175,80,0.28)', textColor: '#81c784' },
          { min: 2.5, max: 3.2, label: 'Khá', fill: 'rgba(255,193,7,0.28)', textColor: '#ffd54f' },
          { min: 2.0, max: 2.5, label: 'Trung bình', fill: 'rgba(255,112,67,0.26)', textColor: '#ffab91' },
          { min: -Infinity, max: 2.0, label: 'Yếu', fill: 'rgba(239,83,80,0.26)', textColor: '#ef9a9a' },
        ]
      : [
          { min: 3.6, max: Infinity, label: 'Xuất sắc', fill: null, textColor: '#8e24aa' },
          { min: 3.2, max: 3.6, label: 'Giỏi', fill: 'rgba(67,160,71,0.18)', textColor: '#2e7d32' },
          { min: 2.5, max: 3.2, label: 'Khá', fill: 'rgba(251,192,45,0.28)', textColor: '#8d6200' },
          { min: 2.0, max: 2.5, label: 'Trung bình', fill: 'rgba(239,108,0,0.18)', textColor: '#c05e00' },
          { min: -Infinity, max: 2.0, label: 'Yếu', fill: 'rgba(211,47,47,0.16)', textColor: '#b71c1c' },
        ];

    const axisColor = darkMode ? '#8a8b90' : '#222';
    const gridColor = darkMode ? '#45464a' : '#dde3ea';
    const textColor = darkMode ? '#cfcfcf' : '#444';

    const validValues = values.length > 0 ? values : [0];
    let dataMin = Math.min(...validValues);
    let dataMax = Math.max(...validValues);
    if (dataMin === dataMax) {
      dataMin -= 0.5;
      dataMax += 0.5;
    }
    const padding = Math.max((dataMax - dataMin) * 0.15, 0.1);
    let minY = Math.max(0, dataMin - padding);
    let maxY = Math.min(4, dataMax + padding);
    if (maxY - minY < 0.5) {
      const mid = (maxY + minY) / 2;
      minY = Math.max(0, mid - 0.25);
      maxY = Math.min(4, mid + 0.25);
    }
    const step = niceStep(maxY - minY);
    minY = Math.max(0, Math.floor(minY / step) * step);
    maxY = Math.min(4, Math.ceil(maxY / step) * step);

    const ticks = [];
    for (let t = minY; t <= maxY + 1e-9; t += step) {
      ticks.push(Math.round(t * 100) / 100);
    }

    const yToPixel = (v) => padT + chartH - ((v - minY) / (maxY - minY)) * chartH;
    const n = labels.length;
    const stepX = n > 1 ? chartW / (n - 1) : 0;

    const points = values.map((v, i) => {
      const x = padL + (n > 1 ? i * stepX : chartW / 2);
      const clampedV = Math.max(minY, Math.min(maxY, v));
      return { x, y: yToPixel(clampedV), v };
    });

    const bandRects = bands
      .map((band) => {
        const bandMin = Math.max(band.min, minY);
        const bandMax = Math.min(band.max, maxY);
        if (bandMax <= bandMin) return '';
        const yTop = yToPixel(bandMax);
        const yBottom = yToPixel(bandMin);
        const rect = band.fill
          ? `<rect x="${padL}" y="${yTop}" width="${chartW}" height="${yBottom - yTop}" fill="${band.fill}"/>`
          : '';
        const label =
          yBottom - yTop >= 14
            ? `<text x="${padL + chartW - 4}" y="${yTop + 12}" font-size="10" font-weight="600" fill="${band.textColor}" text-anchor="end">${band.label}</text>`
            : '';
        return rect + label;
      })
      .join('');

    const gridLines = ticks
      .map((t) => {
        const y = yToPixel(t);
        return `<line x1="${padL}" y1="${y}" x2="${padL + chartW}" y2="${y}" stroke="${gridColor}" stroke-dasharray="4 3" stroke-width="1"/>
                <text x="${padL - 8}" y="${y + 4}" font-size="12" fill="${textColor}" text-anchor="end">${t.toFixed(2)}</text>`;
      })
      .join('');

    const xLabels = labels
      .map((lb, i) => {
        const x = points[i].x;
        return `<text x="${x}" y="${padT + chartH + 20}" font-size="12" fill="${textColor}" text-anchor="end" transform="rotate(-30 ${x} ${padT + chartH + 20})">${escapeXml(lb)}</text>`;
      })
      .join('');

    const polyline = points.map((p) => `${p.x},${p.y}`).join(' ');

    const dots = points
      .map((p, i) => {
        const valueText = p.v.toFixed(2);
        const tooltipWidth = Math.max(40, valueText.length * 7 + 16);
        const tooltipAboveY = p.y - 30;
        const tooltipY = tooltipAboveY < padT ? p.y + 14 : tooltipAboveY;
        let tooltipX = p.x - tooltipWidth / 2;
        if (tooltipX < 0) tooltipX = 0;
        if (tooltipX + tooltipWidth > width) tooltipX = width - tooltipWidth;
        const pointId = `${chartId}-pt-${i}`;
        const labelDisplay = staticLabels ? 'block' : 'none';
        return `
          <g>
            <line id="vline-${pointId}" class="hgm-chart-vline" x1="${p.x}" y1="${p.y}" x2="${p.x}" y2="${padT + chartH}" stroke="${color}" stroke-width="2.5" style="display:none;" pointer-events="none"></line>
            <circle class="hgm-chart-point" data-tooltip="tooltip-${pointId}" data-vline="vline-${pointId}" cx="${p.x}" cy="${p.y}" r="5.5" fill="${color}" style="cursor:pointer;"></circle>
            <g id="tooltip-${pointId}" class="hgm-chart-tooltip" style="display:${labelDisplay};" pointer-events="none">
              <rect x="${tooltipX}" y="${tooltipY}" width="${tooltipWidth}" height="20" rx="4" fill="${color}"></rect>
              <text x="${tooltipX + tooltipWidth / 2}" y="${tooltipY + 14}" font-size="11" fill="#fff" text-anchor="middle">${valueText}</text>
            </g>
          </g>`;
      })
      .join('');

    return `<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg" class="hgm-chart-svg">
      ${bandRects}
      <rect x="${padL}" y="${padT}" width="${chartW}" height="${chartH}" fill="none" stroke="${axisColor}" stroke-width="1"/>
      ${gridLines}
      ${xLabels}
      <polyline points="${polyline}" fill="none" stroke="${color}" stroke-width="2.5"/>
      ${dots}
    </svg>`;
  }

  function renderChartCard(title, labels, values, color, chartId, pointLabels, darkMode, staticLabels) {
    const svg = buildLineChartSvg(title, labels, values, color, chartId, pointLabels, darkMode, staticLabels);
    return `
      <div class="hgm-chart-card">
        <div class="hgm-chart-title">${escapeXml(title)}</div>
        ${svg}
      </div>`;
  }

  function attachChartTooltips(container) {
    const scope = container || document;
    scope.querySelectorAll('.hgm-chart-point').forEach((point) => {
      const tooltipId = point.getAttribute('data-tooltip');
      const vlineId = point.getAttribute('data-vline');
      const tooltip = tooltipId ? document.getElementById(tooltipId) : null;
      const vline = vlineId ? document.getElementById(vlineId) : null;
      if (!tooltip && !vline) return;
      point.addEventListener('mouseenter', () => {
        if (tooltip) tooltip.style.display = 'block';
        if (vline) vline.style.display = 'block';
      });
      point.addEventListener('mouseleave', () => {
        if (tooltip) tooltip.style.display = 'none';
        if (vline) vline.style.display = 'none';
      });
    });
  }

  root.__hustGpa.presentation = root.__hustGpa.presentation || {};
  root.__hustGpa.presentation.charts = Object.freeze({
    niceStep,
    buildLineChartSvg,
    renderChartCard,
    attachChartTooltips,
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
