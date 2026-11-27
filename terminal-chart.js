(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const canvas = byId('chart');
  const ctx = canvas.getContext('2d');
  const mono = '11px Consolas, monospace';
  const up = '#53d6a1', down = '#fb808a', gold = '#d8b777';
  let phase = 'preview', period = 5, initial = 100, points = [], high, low;
  let hoverX = null;
  let style = 'candle', fills = [], levels = [], finalLiquidation = null;
  const actions = { buy: '买入开多', cover: '买入平空', short: '卖出开空', sell: '卖出平多' };
  const levelColors = { takeProfit: '#54d8a1', stopLoss: '#ffab70', liquidation: '#ff768b' };

  function preview(price) {
    let seed = 1729;
    let drift = 0;
    const sample = [];
    for (let t = 0; t <= 300; t++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      drift += ((seed / 4294967296) - .46) * .65;
      sample.push({t, p: price * (1 + (drift + 2.8 * Math.sin(t / 23) + 1.2 * Math.cos(t / 8)) / 100)});
    }
    return sample;
  }
  function candles() {
    const bars = [];
    for (const point of points) {
      const time = Math.floor(point.t / period) * period;
      let bar = bars[bars.length - 1];
      if (!bar || bar.time !== time) {
        const open = bar ? bar.close : point.p;
        bar = {time, open, high: open, low: open, close: open};
        bars.push(bar);
      }
      bar.close = point.p;
      bar.high = Math.max(bar.high, point.p);
      bar.low = Math.min(bar.low, point.p);
    }
    return bars;
  }
  const clock = t => [Math.floor(t / 60), Math.floor(t % 60)].map(n => String(n).padStart(2, '0')).join(':');
  function draw() {
    if (!ctx || !points.length) return;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (w < 30 || h < 60) return;
    const scale = window.devicePixelRatio || 1;
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.font = mono;
    const line = (x, y, a, b, color) => {
      ctx.strokeStyle = color; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(a, b); ctx.stroke();
    };
    const left = 8, right = w - 54, top = 12, bottom = Math.round(h * .72), mid = Math.round(h * .86);
    const slots = Math.max(6, Math.min(68, Math.floor((right - left) / 7)));
    const all = candles(), bars = all.slice(-slots), dx = (right - left) / slots;
    const guides = finalLiquidation ? [...levels.filter(l => l.type !== 'liquidation'), finalLiquidation] : levels;
    const guidePrices = guides.map(l => l.price);
    const min = Math.min(...bars.map(v => v.low), ...guidePrices), max = Math.max(...bars.map(v => v.high), ...guidePrices);
    const pad = Math.max((max - min) * .13, max * .001);
    const y = n => top + (max + pad - n) / (max - min + 2 * pad) * (bottom - top);
    const x = i => left + (i + .5) * dx;
    const steps = w < 350 ? 2 : 4;
    ctx.fillStyle = '#96a5aa';
    for (let i = 0; i <= 4; i++) {
      const level = min - pad + (max - min + 2 * pad) * i / 4;
      line(left, y(level), right, y(level), '#252d30');
      ctx.fillText(level.toFixed(2), right + 4, y(level) + 3);
    }
    for (let i = 0; i <= steps; i++) {
      const j = Math.floor((slots - 1) * i / steps);
      line(x(j), top, x(j), h - 18, '#20282b');
      ctx.fillText(clock(bars[0].time + j * period), Math.min(right - 29, Math.max(1, x(j) - 14)), h - 4);
    }
    line(left, mid, right, mid, '#313b3c');
    const returns = bars.map(b => b.close / b.open - 1);
    const maxReturn = Math.max(.00001, ...returns.map(Math.abs));
    const width = Math.max(2, Math.floor(dx * .66));
    if (style === 'line') {
      ctx.beginPath();
      bars.forEach((bar, i) => {
        if (i === 0) ctx.moveTo(x(i), y(bar.close));
        else ctx.lineTo(x(i), y(bar.close));
      });
      ctx.strokeStyle = '#93cbff'; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.arc(x(bars.length - 1), y(bars.at(-1).close), 3, 0, 2 * Math.PI);
      ctx.fillStyle = '#93cbff'; ctx.fill();
    }
    bars.forEach((b, i) => {
      const color = b.close >= b.open ? up : down;
      if (style === 'candle') line(x(i), y(b.high), x(i), y(b.low), color);
      ctx.fillStyle = color;
      if (style === 'candle') ctx.fillRect(x(i) - width / 2, Math.min(y(b.open), y(b.close)), width, Math.max(1.6, Math.abs(y(b.open) - y(b.close))));
      ctx.globalAlpha = .6;
      ctx.fillRect(x(i) - width / 2, mid, width, -returns[i] / maxReturn * (h * .085));
      ctx.globalAlpha = 1;
    });
    ctx.beginPath();
    let moving = false;
    bars.forEach((b, i) => {
      const end = all.length - bars.length + i;
      if (end < 4) return;
      const avg = all.slice(end - 4, end + 1).reduce((s, c) => s + c.close, 0) / 5;
      if (moving) ctx.lineTo(x(i), y(avg)); else ctx.moveTo(x(i), y(avg));
      moving = true;
    });
    ctx.strokeStyle = gold; ctx.lineWidth = 1.4; ctx.stroke();
    const last = bars.at(-1);
    ctx.setLineDash([3,4]); line(left, y(last.close), right, y(last.close), '#738766'); ctx.setLineDash([]);
    ctx.fillStyle = '#c7f563';ctx.fillRect(right, y(last.close)-8, 54, 16);
    ctx.fillStyle = '#192114';ctx.fillText(last.close.toFixed(2), right+3, y(last.close)+4);
    // Separate nearby labels while keeping every dashed line at its exact price.
    const sorted = guides.slice().sort((a, b) => b.price - a.price);
    const spacing = Math.min(15, (bottom - top) / Math.max(1, sorted.length));
    let lastLabel = top - spacing;
    sorted.forEach((guide, index) => {
      const color = levelColors[guide.type], anchor = y(guide.price);
      ctx.setLineDash(guide.type === 'liquidation' ? [8, 3, 2, 3] : [4, 4]);
      line(left, anchor, right, anchor, color); ctx.setLineDash([]);
      const labelY = Math.min(bottom - (sorted.length - index - 1) * spacing, Math.max(anchor, lastLabel + spacing));
      lastLabel = labelY;
      const label = guide.label + ' ' + guide.price.toFixed(2);
      ctx.fillStyle = '#151b20';ctx.fillRect(left, labelY - 7, ctx.measureText(label).width + 6, 14);
      ctx.fillStyle = color;ctx.fillText(label, left + 3, labelY + 4);
    });
    const byTime = new Map(bars.map((bar, i) => [bar.time, i]));
    const bucketOf = fill => Math.floor(fill.t / period) * period;
    for (const fill of fills) {
      const i = byTime.get(bucketOf(fill));
      if (i === undefined) continue;
      const buy = fill.action === 'buy' || fill.action === 'cover';
      const cx = x(i), cy = y(fill.price), base = cy + (buy ? 9 : -9);
      ctx.beginPath();ctx.moveTo(cx, cy);ctx.lineTo(cx - 5, base);ctx.lineTo(cx + 5, base);ctx.closePath();
      ctx.fillStyle = buy ? up : down;ctx.fill();ctx.strokeStyle = '#0b1014';ctx.lineWidth = 1;ctx.stroke();
    }
    const selected = hoverX === null ? bars.length - 1 : Math.min(bars.length-1, Math.max(0, Math.floor((hoverX-left)/dx)));
    if (hoverX !== null) {
      ctx.setLineDash([3,4]);line(x(selected), top, x(selected), h-17, '#96a5aa');ctx.setLineDash([]);
    }
    const b = bars[selected];
    const details = fills.filter(fill => bucketOf(fill) === b.time)
      .map(fill => actions[fill.action] + ' ' + fill.quantity + '股 @ ' + fill.price.toFixed(2));
    byId('chart-ohlc').textContent = ['开 '+b.open.toFixed(2),'高 '+b.high.toFixed(2),'低 '+b.low.toFixed(2),'收 '+b.close.toFixed(2), ...details].join('  ');
    byId('chart-ohlc').title = byId('chart-ohlc').textContent;
  }
  function setPhase(value, caption) {
    phase = value;
    document.documentElement.dataset.market = phase;
    byId('chart-mode').textContent = caption;
    hoverX = null;
  }
  function updateTicker(price) {
    const change = (price / initial - 1) * 100;
    const label = byId('market-change');
    label.textContent = (change > 0 ? '+' : '') + change.toFixed(2) + '%';
    label.className = change > 0 ? 'profit' : change < 0 ? 'loss' : '';
    byId('market-high').textContent = high.toFixed(2);
    byId('market-low').textContent = low.toFixed(2);
  }
  globalThis.terminalChart = {
    reset(price) {
      fills = []; levels = []; finalLiquidation = null;
      initial = high = low = price;
      points = preview(price);setPhase('preview','示例预览');updateTicker(price);draw();
    },
    start(price) {
      fills = []; levels = []; finalLiquidation = null;
      initial = high = low = price;
      points = [{t:0,p:price}];setPhase('live','本轮行情');updateTicker(price);draw();
    },
    tick(price, elapsed) {
      points.push({t:elapsed,p:price});
      high = Math.max(high,price);low = Math.min(low,price);updateTicker(price);draw();
    },
    fill(action, quantity, price) {
      if (phase !== 'live' || !quantity) return;
      fills.push({action, quantity, price, t:points.at(-1).t});
      draw();
    },
    levels(active) {
      levels = active;
      draw();
    },
    freezeLiquidation() {
      finalLiquidation = levels.find(level => level.type === 'liquidation') || null;
    },
    finish() { setPhase('ended','本轮收盘');draw(); }
  };
  const styles = document.querySelectorAll('[data-style]');
  for (const button of styles) button.addEventListener('click', () => {
    style = button.dataset.style;
    styles.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    canvas.setAttribute('aria-label', (style === 'line' ? '收盘价折线' : 'K线') + '、成交点和风险价格线');
    draw();
  });
  const controls = document.querySelectorAll('[data-period]');
  for (const button of controls) button.addEventListener('click', () => {
    period = Number(button.dataset.period);
    controls.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    draw();
  });
  canvas.addEventListener('pointermove', event => { hoverX = event.offsetX;draw(); });
  canvas.addEventListener('pointerleave', () => { hoverX = null;draw(); });
  new ResizeObserver(draw).observe(canvas);
})();
