'use strict';
window.miniTrend = function miniTrend(series, title, unit) {
  const escape = text => String(text).replace(/[&<>"']/g, ch => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  })[ch]);
  const samples = series.map(p => ({time:Date.parse(p.date), value:p.value}));
  const valid = samples.filter(p => Number.isFinite(p.time) && Number.isFinite(p.value));
  if (valid.length < 2) return '<small>记录不足</small>';
  const times = samples.map(p => p.time).filter(Number.isFinite);
  const begin = Math.min(...times), end = Math.max(...times);
  if (end <= begin) return '<small>记录不足</small>';
  const low = Math.min(...valid.map(p => p.value)), high = Math.max(...valid.map(p => p.value));
  let path = '', connected = false, dots = '';
  for (const p of samples) {
    if (!Number.isFinite(p.time) || !Number.isFinite(p.value)) { connected = false; continue; }
    const x = (3 + 88 * (p.time - begin)/(end - begin)).toFixed(1);
    const y = (high === low ? 14 : 25 - 22 * (p.value - low)/(high - low)).toFixed(1);
    if (!connected) dots += '<circle cx="'+x+'" cy="'+y+'" r="1.1" fill="currentColor"/>';
    path += (connected ? ' L' : ' M') + x + ' ' + y;
    connected = true;
  }
  const format = n => n.toLocaleString('zh-CN',{maximumSignificantDigits:5});
  const label = escape(title+' · '+series[0].date+' 至 '+series.at(-1).date+' · '+valid.length+' 个观测 · '+format(low)+'–'+format(high)+' '+unit);
  return '<svg class="mini-trend" role="img" aria-label="'+label+'" viewBox="0 0 94 28" style="display:inline-block;vertical-align:middle;width:94px;height:28px;color:var(--accent,currentColor)"><title>'+label+'</title>'+dots+'<path d="'+path+'" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
};
