/**
 * Publication-grade chart engine for the Preprocessing page.
 *
 * - `buildFigure(spec, opts)` turns a data-only chart spec into a fully styled
 *   Plotly figure, either for the on-screen panel (theme-aware) or for export
 *   (journal style: white background, Arial, framed axes, outside ticks).
 * - `exportFigure(spec, opts)` renders that export figure off-screen at 4K UHD
 *   (1280x720 logical px x scale 3 = 3840x2160) or as lossless SVG and downloads it.
 *
 * Colors come from a CVD-validated categorical palette (fixed slot order, never
 * cycled past 8 — extra categories fold into "Other" upstream).
 */
import Plotly from 'plotly.js-dist';

// ---------------------------------------------------------------------------
// Palette & theme tokens
// ---------------------------------------------------------------------------
export const PALETTE = {
  light: ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'],
  dark: ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef', '#eb6263'],
};
const OTHER_COLOR = { light: '#a3a3a3', dark: '#6b6b6b' };

const DIVERGING = {
  light: [[0, '#0f4a96'], [0.25, '#6aabf1'], [0.5, '#efefef'], [0.75, '#f08a8a'], [1, '#a51d1e']],
  dark: [[0, '#1b64be'], [0.25, '#4f87c9'], [0.5, '#383838'], [0.75, '#c75556'], [1, '#e86b6c']],
};

const SCREEN_FONT = "'Inter', 'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
const EXPORT_FONT = 'Arial, Helvetica, sans-serif';

export const EXPORT_WIDTH = 1280;
export const EXPORT_HEIGHT = 720;
export const EXPORT_SCALE = 3; // 3840 x 2160 (4K UHD)

function tokens(mode, dark) {
  if (mode === 'export') {
    return {
      scheme: 'light',
      font: EXPORT_FONT,
      surface: '#ffffff',
      text: '#111111',
      textSecondary: '#4b4b4b',
      grid: '#ececec',
      axisLine: '#1f1f1f',
      size: { title: 24, subtitle: 15, axisTitle: 17, tick: 14, legend: 14, annot: 13, cell: 14 },
      markerSize: 8,
      lineWidth: 2.5,
      framed: true,
    };
  }
  return dark
    ? {
        scheme: 'dark',
        font: SCREEN_FONT,
        surface: '#0e0e10',
        text: '#e8e8ea',
        textSecondary: '#9c9ca3',
        grid: 'rgba(255,255,255,0.07)',
        axisLine: 'rgba(255,255,255,0.28)',
        size: { title: 13, subtitle: 10.5, axisTitle: 11.5, tick: 10, legend: 10.5, annot: 10, cell: 10.5 },
        markerSize: 7,
        lineWidth: 2,
        framed: false,
      }
    : {
        scheme: 'light',
        font: SCREEN_FONT,
        surface: '#fafaf8',
        text: '#1c1c1c',
        textSecondary: '#666666',
        grid: 'rgba(0,0,0,0.07)',
        axisLine: 'rgba(0,0,0,0.35)',
        size: { title: 13, subtitle: 10.5, axisTitle: 11.5, tick: 10, legend: 10.5, annot: 10, cell: 10.5 },
        markerSize: 7,
        lineWidth: 2,
        framed: false,
      };
}

const colorAt = (t, i, name) =>
  name === 'Other' ? OTHER_COLOR[t.scheme] : PALETTE[t.scheme][i % PALETTE[t.scheme].length];

export function hexToRgba(hex, alpha) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

// ---------------------------------------------------------------------------
// Numeric helpers (shared with the view's data preparation)
// ---------------------------------------------------------------------------

/** Strict numeric parse: missing / blank / boolean values are NaN, never 0. */
export function toNum(v) {
  if (v === null || v === undefined || typeof v === 'boolean') return NaN;
  if (typeof v === 'string' && v.trim() === '') return NaN;
  const n = Number(v);
  return Number.isFinite(n) ? n : NaN;
}

export function fmtNum(v, digits = 3) {
  if (v === null || v === undefined || Number.isNaN(v)) return '–';
  const abs = Math.abs(v);
  if (abs !== 0 && (abs >= 1e6 || abs < 1e-3)) return v.toExponential(2);
  if (Number.isInteger(v)) return v.toLocaleString('en-US');
  return Number(v.toPrecision(Math.max(digits, Math.ceil(Math.log10(abs + 1)) + 2))).toLocaleString('en-US', {
    maximumFractionDigits: 4,
  });
}

export const fmtInt = v => Number(v || 0).toLocaleString('en-US');

export function mean(arr) {
  return arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : NaN;
}

export function stdDev(arr, m = mean(arr)) {
  return arr.length ? Math.sqrt(arr.reduce((a, b) => a + (b - m) ** 2, 0) / arr.length) : NaN;
}

export function quantile(sorted, p) {
  if (!sorted.length) return NaN;
  const pos = (sorted.length - 1) * p;
  const base = Math.floor(pos);
  const rest = pos - base;
  return sorted[base + 1] !== undefined ? sorted[base] + rest * (sorted[base + 1] - sorted[base]) : sorted[base];
}

/** Deterministic stride sample, keeps compute bounded on large datasets. */
function strideSample(arr, max) {
  if (arr.length <= max) return arr;
  const step = arr.length / max;
  const out = new Array(max);
  for (let i = 0; i < max; i++) out[i] = arr[Math.floor(i * step)];
  return out;
}

/** Gaussian KDE with Silverman's rule-of-thumb bandwidth. */
export function kde(values, points = 160) {
  const vals = strideSample(values, 5000);
  const n = vals.length;
  if (n < 2) return null;
  const sorted = [...vals].sort((a, b) => a - b);
  const sd = stdDev(sorted);
  const iqr = quantile(sorted, 0.75) - quantile(sorted, 0.25);
  let h = 0.9 * Math.min(sd, iqr > 0 ? iqr / 1.34 : sd) * Math.pow(n, -0.2);
  if (!(h > 0)) h = sd > 0 ? sd * 0.5 : 1;
  const lo = sorted[0] - 3 * h;
  const hi = sorted[n - 1] + 3 * h;
  const step = (hi - lo) / (points - 1);
  const norm = 1 / (n * h * Math.sqrt(2 * Math.PI));
  const xs = new Array(points);
  const ys = new Array(points);
  for (let i = 0; i < points; i++) {
    const x = lo + i * step;
    let s = 0;
    for (let j = 0; j < n; j++) {
      const u = (x - sorted[j]) / h;
      if (u > -6 && u < 6) s += Math.exp(-0.5 * u * u);
    }
    xs[i] = x;
    ys[i] = s * norm;
  }
  return { x: xs, y: ys };
}

/** Ordinary least squares fit. */
export function linearFit(xs, ys) {
  const n = xs.length;
  if (n < 3) return null;
  const mx = mean(xs);
  const my = mean(ys);
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - mx;
    const dy = ys[i] - my;
    sxy += dx * dy;
    sxx += dx * dx;
    syy += dy * dy;
  }
  if (sxx === 0 || syy === 0) return null;
  const slope = sxy / sxx;
  return { slope, intercept: my - slope * mx, r: sxy / Math.sqrt(sxx * syy), n };
}

/** Pearson r on pairwise-complete observations. */
export function pearson(rows, a, b) {
  const xs = [];
  const ys = [];
  for (const r of rows) {
    const x = toNum(r[a]);
    const y = toNum(r[b]);
    if (!Number.isNaN(x) && !Number.isNaN(y)) {
      xs.push(x);
      ys.push(y);
    }
  }
  const fit = linearFit(xs, ys);
  return { r: fit ? fit.r : (a === b && xs.length ? 1 : 0), n: xs.length };
}

// ---------------------------------------------------------------------------
// Figure builder
// ---------------------------------------------------------------------------

function axis(t, title, extra = {}) {
  return {
    title: title ? { text: title, font: { size: t.size.axisTitle, color: t.text }, standoff: t.framed ? 14 : 8 } : undefined,
    tickfont: { size: t.size.tick, color: t.textSecondary },
    gridcolor: t.grid,
    gridwidth: 1,
    zeroline: false,
    showline: true,
    linecolor: t.axisLine,
    linewidth: t.framed ? 1.4 : 1,
    mirror: t.framed ? true : false,
    ticks: 'outside',
    ticklen: t.framed ? 6 : 4,
    tickwidth: t.framed ? 1.2 : 1,
    tickcolor: t.axisLine,
    automargin: true,
    separatethousands: true,
    ...extra,
  };
}

function legend(t, mode, orientation) {
  const vertical = orientation === 'v' || (orientation !== 'h' && mode === 'export');
  return vertical
    ? {
        orientation: 'v', x: 1.02, xanchor: 'left', y: 1, yanchor: 'top',
        font: { size: t.size.legend, color: t.text },
        bgcolor: 'rgba(0,0,0,0)', borderwidth: 0, itemsizing: 'constant',
        title: undefined,
      }
    : {
        orientation: 'h', x: 0.5, xanchor: 'center', y: -0.2, yanchor: 'top',
        font: { size: t.size.legend, color: t.text },
        bgcolor: 'rgba(0,0,0,0)', itemsizing: 'constant',
      };
}

function refLine(t, x, color, dash) {
  return {
    type: 'line', xref: 'x', yref: 'paper', x0: x, x1: x, y0: 0, y1: 1,
    line: { color, width: t.framed ? 2.2 : 1.6, dash },
    layer: 'above',
  };
}

/**
 * @param {object} spec  data-only chart description (see ProcessView getRealChartData)
 * @param {object} opts  { mode: 'screen' | 'export', dark: boolean, transparent: boolean }
 */
export function buildFigure(spec, { mode = 'screen', dark = true, transparent = false } = {}) {
  const t = tokens(mode, dark);
  const exp = mode === 'export';
  const bg = exp && !transparent ? '#ffffff' : 'rgba(0,0,0,0)';
  const ring = exp ? '#ffffff' : t.surface;

  const layout = {
    paper_bgcolor: bg,
    plot_bgcolor: bg,
    font: { family: t.font, color: t.text, size: t.size.tick },
    title: spec.title
      ? {
          text: `<b>${spec.title}</b>`,
          font: { size: t.size.title, color: t.text },
          subtitle: spec.subtitle ? { text: spec.subtitle, font: { size: t.size.subtitle, color: t.textSecondary } } : undefined,
          x: exp ? 0.02 : 0.01, xanchor: 'left', xref: 'container',
          y: exp ? 0.965 : 0.975, yanchor: 'top', yref: 'container',
        }
      : undefined,
    margin: exp ? { t: 105, r: 40, b: 80, l: 90, pad: 0 } : { t: spec.title ? 58 : 20, r: 18, b: 44, l: 56, pad: 0 },
    autosize: !exp,
    showlegend: false,
    hovermode: 'closest',
    hoverlabel: {
      bgcolor: dark && !exp ? '#1b1b1f' : '#ffffff',
      bordercolor: dark && !exp ? '#3a3a40' : '#d4d4d4',
      font: { family: t.font, color: t.text, size: 11 },
      align: 'left',
    },
    xaxis: axis(t, spec.xLabel),
    yaxis: axis(t, spec.yLabel),
    shapes: [],
    annotations: [],
    bargap: 0.06,
  };

  let data = [];

  switch (spec.type) {
    // ----------------------------------------------------------------- PIE
    case 'pie': {
      const total = spec.values.reduce((a, b) => a + b, 0);
      const colors = spec.labels.map((l, i) => colorAt(t, i, l));
      data = [{
        type: 'pie',
        labels: spec.labels,
        values: spec.values,
        hole: 0.56,
        sort: false,
        direction: 'clockwise',
        rotation: 0,
        marker: { colors, line: { color: ring, width: exp ? 3 : 2 } },
        texttemplate: spec.values.map(v => (total && v / total >= 0.035 ? '<b>%{percent:.1%}</b>' : '')),
        textposition: 'inside',
        insidetextorientation: 'horizontal',
        insidetextfont: { family: t.font, size: exp ? 15 : 10.5, color: '#ffffff' },
        hovertemplate: `<b>%{label}</b><br>${spec.valueLabel}: %{value:,}<br>Share: %{percent:.2%}<extra></extra>`,
        domain: { x: [0, 0.58], y: [0, 1] },
        // Legend carries the exact share next to each category (identity never by color alone)
        customdata: spec.labels,
      }];
      data[0].labels = spec.labels.map((l, i) => `${l}  ·  ${total ? ((spec.values[i] / total) * 100).toFixed(1) : 0}%`);
      data[0].hovertemplate = `<b>%{customdata}</b><br>${spec.valueLabel}: %{value:,}<br>Share: %{percent:.2%}<extra></extra>`;
      layout.showlegend = true;
      layout.legend = { ...legend(t, mode, 'v'), x: 0.62, y: 0.5, yanchor: 'middle', tracegroupgap: 4 };
      layout.annotations.push({
        text: `<span style="font-size:${exp ? 14 : 9.5}px;color:${t.textSecondary}">${spec.centerLabel}</span><br><b>${fmtNum(total)}</b>`,
        x: 0.29, y: 0.5, xref: 'paper', yref: 'paper', xanchor: 'center', yanchor: 'middle',
        showarrow: false, font: { size: exp ? 28 : 15, color: t.text },
      });
      layout.margin = exp ? { t: 110, r: 40, b: 40, l: 40 } : { t: spec.title ? 60 : 14, r: 10, b: 12, l: 10 };
      break;
    }

    // ----------------------------------------------------- BOX & VIOLIN
    case 'box':
    case 'violin': {
      const isBox = spec.type === 'box';
      const grouped = spec.grouped;
      data = spec.series.map((s, i) => {
        const c = colorAt(t, i, s.name);
        const base = {
          type: spec.type,
          name: s.name,
          y: s.y,
          x: grouped ? s.x : undefined,
          legendgroup: s.name,
          line: { color: c, width: t.framed ? 1.8 : 1.5 },
          fillcolor: hexToRgba(c, isBox ? 0.32 : 0.38),
          marker: {
            color: c, size: exp ? 5 : 4, opacity: 0.7,
            line: { color: ring, width: 0.6 },
            outliercolor: c,
          },
          hoveron: isBox ? 'boxes+points' : 'violins+points+kde',
        };
        if (isBox) {
          Object.assign(base, { boxmean: true, boxpoints: 'outliers', whiskerwidth: 0.6, jitter: 0.25, pointpos: 0 });
        } else {
          Object.assign(base, {
            points: false, spanmode: 'hard', scalemode: 'width', width: grouped ? undefined : 0.8,
            box: { visible: true, width: 0.18, fillcolor: exp ? '#ffffff' : t.surface, line: { color: t.text, width: 1 } },
            meanline: { visible: true, color: t.text, width: 1.4 },
          });
        }
        return base;
      });
      if (grouped) {
        layout[isBox ? 'boxmode' : 'violinmode'] = 'group';
        layout[isBox ? 'boxgap' : 'violingap'] = 0.25;
        layout[isBox ? 'boxgroupgap' : 'violingroupgap'] = 0.12;
        layout.showlegend = true;
        layout.legend = { ...legend(t, mode), title: spec.legendTitle ? { text: `<b>${spec.legendTitle}</b>`, font: { size: t.size.legend } } : undefined };
      }
      layout.xaxis = axis(t, spec.xLabel, {
        showgrid: false, type: 'category',
        ...(spec.xOrder ? { categoryorder: 'array', categoryarray: spec.xOrder } : {}),
      });
      layout.yaxis = axis(t, spec.yLabel);
      if (!exp && spec.series.length > 4 && !grouped) layout.xaxis.tickangle = -25;
      break;
    }

    // ---------------------------------------------------------- SCATTER
    case 'scatter': {
      const multi = spec.series.length > 1;
      data = spec.series.map((s, i) => {
        const c = multi ? colorAt(t, i, s.name) : PALETTE[t.scheme][0];
        const size = s.size
          ? s.size.map(v => (exp ? v * 1.15 : v))
          : t.markerSize;
        return {
          type: 'scatter',
          mode: 'markers',
          name: s.name,
          x: s.x,
          y: s.y,
          customdata: s.sizeRaw,
          marker: { color: c, size, opacity: s.size ? 0.6 : 0.78, line: { color: ring, width: exp ? 0.9 : 0.6 }, sizemode: 'diameter' },
          hovertemplate:
            `${multi ? '<b>%{fullData.name}</b><br>' : ''}${spec.xLabel}: %{x:,}<br>${spec.yLabel}: %{y:,}` +
            (s.sizeRaw ? `<br>${spec.sizeLabel}: %{customdata:,}` : '') + '<extra></extra>',
        };
      });
      if (spec.fit) {
        const { slope, intercept, r, n } = spec.fit;
        const xs = [spec.xMin, spec.xMax];
        data.push({
          type: 'scatter', mode: 'lines', name: 'OLS fit', x: xs, y: xs.map(x => slope * x + intercept),
          line: { color: t.text, width: t.framed ? 2 : 1.5, dash: 'dash' }, hoverinfo: 'skip', showlegend: false,
        });
        const sign = intercept < 0 ? '−' : '+';
        layout.annotations.push({
          xref: 'paper', yref: 'paper', x: 0.015, y: 0.985, xanchor: 'left', yanchor: 'top', showarrow: false, align: 'left',
          text: `y = ${fmtNum(slope)}x ${sign} ${fmtNum(Math.abs(intercept))}<br>r = ${r.toFixed(3)} · R² = ${(r * r).toFixed(3)} · n = ${fmtInt(n)}`,
          font: { size: t.size.annot, color: t.text },
          bgcolor: exp ? 'rgba(255,255,255,0.9)' : hexToRgba(t.surface, 0.8),
          bordercolor: t.grid, borderwidth: 1, borderpad: exp ? 6 : 4,
        });
      }
      if (multi) {
        layout.showlegend = true;
        layout.legend = { ...legend(t, mode), title: spec.legendTitle ? { text: `<b>${spec.legendTitle}</b>`, font: { size: t.size.legend } } : undefined };
      }
      break;
    }

    // ------------------------------------------------------------- LINE
    case 'line': {
      const multi = spec.series.length > 1;
      data = spec.series.map((s, i) => {
        const c = colorAt(t, i, s.name);
        const showMarkers = s.x.length <= 120;
        return {
          type: 'scatter',
          mode: showMarkers ? 'lines+markers' : 'lines',
          name: s.name,
          x: s.x,
          y: s.y,
          line: { color: c, width: t.lineWidth, shape: 'linear' },
          marker: { color: c, size: exp ? 7 : 5.5, line: { color: ring, width: 1.5 } },
          fill: !multi && !exp ? 'tozeroy' : undefined,
          fillcolor: !multi && !exp ? hexToRgba(c, 0.08) : undefined,
          hovertemplate: `${multi ? '<b>%{fullData.name}</b><br>' : ''}${spec.xLabel}: %{x}<br>${spec.yLabel}: %{y:,}<extra></extra>`,
        };
      });
      layout.hovermode = 'x unified';
      layout.xaxis = axis(t, spec.xLabel, { showspikes: true, spikemode: 'across', spikethickness: 1, spikecolor: t.axisLine, spikedash: 'dot' });
      if (multi) {
        layout.showlegend = true;
        layout.legend = { ...legend(t, mode), title: spec.legendTitle ? { text: `<b>${spec.legendTitle}</b>`, font: { size: t.size.legend } } : undefined };
      }
      break;
    }

    // -------------------------------------------------------- HISTOGRAM
    case 'histogram': {
      const multi = spec.series.length > 1;
      if (spec.categorical) {
        data = spec.series.map((s, i) => {
          const c = colorAt(t, i, s.name);
          return {
            type: 'bar', name: s.name, x: s.x, y: s.y,
            marker: { color: c, line: { color: ring, width: 1 }, cornerradius: exp ? 3 : 2 },
            hovertemplate: `${multi ? '<b>%{fullData.name}</b><br>' : ''}%{x}<br>Count: %{y:,}<extra></extra>`,
          };
        });
        layout.barmode = 'group';
        layout.bargap = 0.18;
        layout.bargroupgap = 0.06;
        layout.xaxis = axis(t, spec.xLabel, { showgrid: false, type: 'category', tickangle: spec.series[0].x.length > 6 ? -35 : 0 });
      } else {
        data = spec.series.map((s, i) => {
          const c = colorAt(t, i, s.name);
          return {
            type: 'histogram', name: s.name, x: s.x,
            opacity: multi ? 0.58 : 0.92,
            marker: { color: c, line: { color: multi ? c : ring, width: multi ? 1.2 : 1 } },
            hovertemplate: `${multi ? '<b>%{fullData.name}</b><br>' : ''}${spec.xLabel}: %{x}<br>Count: %{y:,}<extra></extra>`,
          };
        });
        layout.barmode = multi ? 'overlay' : undefined;
        layout.bargap = 0.03;
        layout.xaxis = axis(t, spec.xLabel, { showgrid: false });
        if (spec.stats) {
          const medianColor = PALETTE[t.scheme][1];
          layout.shapes.push(refLine(t, spec.stats.mean, t.text, 'dash'), refLine(t, spec.stats.median, medianColor, 'dot'));
          layout.annotations.push({
            xref: 'paper', yref: 'paper', x: 0.985, y: 0.97, xanchor: 'right', yanchor: 'top', showarrow: false, align: 'left',
            text: `<span style="color:${t.text}"><b>– – –</b></span>  Mean = ${fmtNum(spec.stats.mean)}<br>` +
                  `<span style="color:${medianColor}"><b>· · · ·</b></span>  Median = ${fmtNum(spec.stats.median)}`,
            font: { size: t.size.annot, color: t.text },
            bgcolor: exp ? 'rgba(255,255,255,0.92)' : hexToRgba(t.surface, 0.85),
            bordercolor: t.grid, borderwidth: 1, borderpad: exp ? 6 : 4,
          });
        }
      }
      layout.yaxis = axis(t, 'Frequency', { rangemode: 'tozero' });
      if (multi) {
        layout.showlegend = true;
        layout.legend = { ...legend(t, mode), title: spec.legendTitle ? { text: `<b>${spec.legendTitle}</b>`, font: { size: t.size.legend } } : undefined };
      }
      break;
    }

    // --------------------------------------------------------- DISTPLOT
    case 'distplot': {
      spec.series.forEach((s, i) => {
        const c = colorAt(t, i, s.name);
        data.push({
          type: 'histogram', name: s.name, x: s.x, histnorm: 'probability density', legendgroup: s.name,
          opacity: spec.series.length > 1 ? 0.35 : 0.45,
          marker: { color: c, line: { color: ring, width: 0.6 } },
          hovertemplate: `<b>${s.name}</b><br>Value: %{x}<br>Density: %{y:.4f}<extra></extra>`,
          showlegend: false,
        });
        if (s.kde) {
          data.push({
            type: 'scatter', mode: 'lines', name: s.name, x: s.kde.x, y: s.kde.y, legendgroup: s.name,
            line: { color: c, width: t.lineWidth + 0.5, shape: 'spline', smoothing: 0.6 },
            hovertemplate: `<b>${s.name}</b> (KDE)<br>Value: %{x:.3f}<br>Density: %{y:.4f}<extra></extra>`,
          });
        }
        // rug
        data.push({
          type: 'scatter', mode: 'markers', x: s.rug, y: s.rug.map(() => -(i + 1)), yaxis: 'y2', legendgroup: s.name,
          marker: { symbol: 'line-ns-open', color: c, size: exp ? 10 : 8, line: { width: 1 }, opacity: 0.55 },
          hoverinfo: 'skip', showlegend: false,
        });
      });
      layout.barmode = 'overlay';
      layout.bargap = 0.02;
      layout.showlegend = true;
      layout.legend = legend(t, mode);
      layout.xaxis = axis(t, spec.xLabel || 'Value', { showgrid: false, anchor: 'y2', mirror: false });
      layout.yaxis = axis(t, 'Density', { domain: [0.14, 1], rangemode: 'tozero', mirror: false });
      layout.yaxis2 = {
        domain: [0, 0.1], showticklabels: false, showgrid: false, zeroline: false, ticks: '',
        showline: false, range: [-(spec.series.length + 0.5), -0.5],
      };
      break;
    }

    // ---------------------------------------------------------- HEATMAP
    case 'heatmap': {
      const k = spec.labels.length;
      const cellText = spec.z.map(row => row.map(v => v.toFixed(2)));
      const cellSize = exp ? (k > 8 ? 12 : t.size.cell + 1) : (k > 7 ? 9 : t.size.cell);
      data = [{
        type: 'heatmap',
        z: spec.z,
        x: spec.labels,
        y: spec.labels,
        customdata: spec.n,
        zmin: -1, zmax: 1, zmid: 0,
        colorscale: DIVERGING[t.scheme],
        xgap: exp ? 3 : 2, ygap: exp ? 3 : 2,
        hovertemplate: '<b>%{y}</b> × <b>%{x}</b><br>Pearson r = %{z:.3f}<br>n = %{customdata:,}<extra></extra>',
        colorbar: {
          title: { text: 'Pearson <i>r</i>', side: 'right', font: { size: t.size.axisTitle, color: t.text } },
          tickvals: [-1, -0.5, 0, 0.5, 1],
          tickfont: { size: t.size.tick, color: t.textSecondary },
          thickness: exp ? 18 : 10, len: 0.9, outlinewidth: 0,
          ticks: 'outside', ticklen: 4, tickcolor: t.axisLine,
        },
      }];
      spec.z.forEach((row, i) => row.forEach((v, j) => {
        const strong = Math.abs(v) >= 0.55;
        layout.annotations.push({
          x: spec.labels[j], y: spec.labels[i], xref: 'x', yref: 'y', showarrow: false,
          text: i === j ? `<b>${cellText[i][j]}</b>` : cellText[i][j],
          font: { size: cellSize, color: t.scheme === 'dark' ? (strong ? '#ffffff' : '#e5e5e5') : (strong ? '#ffffff' : '#1c1c1c') },
        });
      }));
      layout.xaxis = axis(t, '', { showgrid: false, showline: false, ticks: '', tickangle: k > 4 ? -40 : 0, type: 'category', constrain: 'domain' });
      layout.yaxis = axis(t, '', { showgrid: false, showline: false, ticks: '', autorange: 'reversed', type: 'category', scaleanchor: 'x', constrain: 'domain' });
      layout.plot_bgcolor = bg;
      break;
    }

    // ---------------------------------------------------------- Z-SCORE
    case 'zscore': {
      const c = PALETTE[t.scheme][0];
      const alert = PALETTE[t.scheme][7];
      const zr = Math.max(4, Math.ceil(Math.max(Math.abs(spec.zMin), Math.abs(spec.zMax)) + 0.5));
      const nx = [];
      const ny = [];
      for (let i = 0; i <= 240; i++) {
        const x = -zr + (2 * zr * i) / 240;
        nx.push(x);
        ny.push(Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI));
      }
      data = [
        {
          type: 'histogram', name: 'Observed z', x: spec.z, histnorm: 'probability density',
          marker: { color: hexToRgba(c, 0.85), line: { color: ring, width: 0.8 } },
          hovertemplate: 'z: %{x}<br>Density: %{y:.4f}<extra></extra>',
        },
        {
          type: 'scatter', mode: 'lines', name: 'Standard normal N(0, 1)', x: nx, y: ny,
          line: { color: t.text, width: t.lineWidth, dash: 'solid' },
          hovertemplate: 'z: %{x:.2f}<br>φ(z): %{y:.4f}<extra></extra>',
        },
      ];
      layout.bargap = 0.02;
      layout.xaxis = axis(t, `z-score of ${spec.column}`, { showgrid: false, range: [-zr, zr], dtick: zr > 8 ? 2 : 1 });
      layout.yaxis = axis(t, 'Probability density', { rangemode: 'tozero' });
      // shaded |z| > 3 tails
      [[-zr, -3], [3, zr]].forEach(([x0, x1]) => layout.shapes.push({
        type: 'rect', xref: 'x', yref: 'paper', x0, x1, y0: 0, y1: 1,
        fillcolor: hexToRgba(alert, exp ? 0.08 : 0.1), line: { width: 0 }, layer: 'below',
      }));
      [-3, -2, 2, 3].forEach(x => layout.shapes.push({
        type: 'line', xref: 'x', yref: 'paper', x0: x, x1: x, y0: 0, y1: 1,
        line: { color: Math.abs(x) === 3 ? alert : t.textSecondary, width: t.framed ? 1.6 : 1.2, dash: Math.abs(x) === 3 ? 'dash' : 'dot' },
      }));
      layout.annotations.push(
        { x: 3, y: 1, xref: 'x', yref: 'paper', yanchor: 'bottom', xanchor: 'left', showarrow: false, text: '|z| = 3', font: { size: t.size.annot, color: alert } },
        { x: 2, y: 1, xref: 'x', yref: 'paper', yanchor: 'bottom', xanchor: 'right', showarrow: false, text: '|z| = 2', font: { size: t.size.annot, color: t.textSecondary } },
        {
          xref: 'paper', yref: 'paper', x: 0.015, y: 0.97, xanchor: 'left', yanchor: 'top', showarrow: false, align: 'left',
          text: `μ = ${fmtNum(spec.mean)} · σ = ${fmtNum(spec.std)}<br>|z| > 3: <b>${fmtInt(spec.outliers3)}</b> (${spec.pct3.toFixed(2)}%) · |z| > 2: ${fmtInt(spec.outliers2)} (${spec.pct2.toFixed(2)}%)`,
          font: { size: t.size.annot, color: t.text },
          bgcolor: exp ? 'rgba(255,255,255,0.9)' : hexToRgba(t.surface, 0.8),
          bordercolor: t.grid, borderwidth: 1, borderpad: exp ? 6 : 4,
        },
      );
      layout.margin.t += exp ? 14 : 10;
      layout.showlegend = true;
      layout.legend = exp ? { ...legend(t, mode, 'v'), x: 0.985, xanchor: 'right', y: 0.97, bgcolor: 'rgba(255,255,255,0.9)' } : legend(t, mode);
      break;
    }

    default:
      break;
  }

  return { data, layout };
}

// ---------------------------------------------------------------------------
// Export
// ---------------------------------------------------------------------------

export const EXPORT_OPTIONS = [
  { id: 'png', label: 'PNG · 4K UHD', hint: '3840 × 2160 px, white background', icon: 'image-outline' },
  { id: 'png-transparent', label: 'PNG · 4K Transparent', hint: '3840 × 2160 px, no background', icon: 'layers-outline' },
  { id: 'svg', label: 'SVG · Vector', hint: 'Lossless, scales to any size', icon: 'shapes-outline' },
  { id: 'jpeg', label: 'JPEG · 4K UHD', hint: '3840 × 2160 px, smaller file', icon: 'images-outline' },
];

const slug = s => String(s || '').replace(/[^a-z0-9]+/gi, '_').replace(/^_+|_+$/g, '').slice(0, 60);

export async function exportFigure(spec, { option = 'png', filename = 'chart' } = {}) {
  const transparent = option === 'png-transparent';
  const format = option === 'svg' ? 'svg' : option === 'jpeg' ? 'jpeg' : 'png';
  const { data, layout } = buildFigure(spec, { mode: 'export', transparent });
  layout.width = EXPORT_WIDTH;
  layout.height = EXPORT_HEIGHT;

  const url = await Plotly.toImage(
    { data, layout, config: { staticPlot: true } },
    { format, width: EXPORT_WIDTH, height: EXPORT_HEIGHT, scale: format === 'svg' ? 1 : EXPORT_SCALE },
  );

  const a = document.createElement('a');
  a.href = url;
  a.download = `${slug(filename) || 'chart'}${format === 'svg' ? '' : '_4K'}.${format === 'jpeg' ? 'jpg' : format}`;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
