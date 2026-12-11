const $ = id => document.getElementById(id);

async function loadTickers() {
  const r = await fetch('/api/tickers');
  if (!r.ok) { $('status').textContent = 'Data not available on server.'; return; }
  const d = await r.json();
  $('ticker').innerHTML = d.tickers.map(t => `<option>${t}</option>`).join('');
  $('date').min = d.date_min; $('date').max = d.date_max; $('date').value = d.date_max;
  await loadChart(); await loadHistory();
}

async function loadChart() {
  const t = $('ticker').value;
  const r = await fetch(`/api/history?ticker=${t}`);
  if (!r.ok) return;
  const rows = (await r.json()).rows;
  const x = rows.map(r => r.date);
  Plotly.newPlot('chart', [
    {x, y: rows.map(r => r.close), name: 'Close', type: 'scatter', xaxis: 'x', yaxis: 'y'},
    {x, y: rows.map(r => r.sma5), name: 'SMA5', type: 'scatter', xaxis: 'x', yaxis: 'y'},
    {x, y: rows.map(r => r.sma20), name: 'SMA20', type: 'scatter', xaxis: 'x', yaxis: 'y'},
    {x, y: rows.map(r => r.sma50), name: 'SMA50', type: 'scatter', xaxis: 'x', yaxis: 'y'},
    {x, y: rows.map(r => r.rsi_14), name: 'RSI(14)', type: 'scatter', xaxis: 'x', yaxis: 'y2'},
    {x, y: rows.map(r => r.volume), name: 'Volume', type: 'bar', xaxis: 'x', yaxis: 'y3'},
  ], {height: 650, grid: {rows: 3, columns: 1, pattern: 'independent'},
      yaxis: {domain: [0.55, 1], title: 'Price'},
      yaxis2: {domain: [0.3, 0.5], title: 'RSI'},
      yaxis3: {domain: [0, 0.25], title: 'Volume'}});
}

async function loadHistory() {
  const r = await fetch('/api/predictions?limit=10');
  const rows = (await r.json()).predictions;
  $('history').innerHTML = '<tr><th>Ticker</th><th>Date</th><th>Predicted</th><th>P(High)</th><th>Actual</th></tr>' +
    rows.map(p => `<tr><td>${p.ticker}</td><td>${p.date}</td><td>${p.predicted_class}</td>` +
      `<td>${(100 * p.p_high).toFixed(1)}%</td><td>${p.actual_label ?? '—'}</td></tr>`).join('');
}

async function predict() {
  const t = $('ticker').value, d = $('date').value;
  $('status').textContent = 'Predicting…';
  const r = await fetch(`/api/predict?ticker=${t}&date=${d}`);
  const body = await r.json();
  $('status').textContent = '';
  if (!r.ok) { $('noclean').hidden = false; $('noclean').textContent = body.detail; $('result').hidden = true; return; }
  if (body.prediction === null) {
    $('noclean').hidden = false; $('noclean').textContent = 'Not enough clean history — ' + body.message +
      (body.split ? ` (split: ${body.split})` : '');
    $('result').hidden = true; return;
  }
  $('noclean').hidden = true; $('result').hidden = false;
  const badge = $('badge'); badge.textContent = body.predicted_class;
  badge.className = 'badge ' + body.predicted_class;
  $('actual').textContent = body.actual_label ? `(actual next-5-session label: ${body.actual_label})` : '';
  const sb = $('splitbadge'); sb.textContent = body.split ?? 'unknown';
  sb.className = 'badge split-' + (body.split ?? 'unknown');
  $('splitwarning').textContent = body.split_warning ?? '';
  $('splitwarning').style.fontWeight = body.in_sample ? 'bold' : 'normal';
  Plotly.newPlot('gauge', [{type: 'indicator', mode: 'gauge+number',
    value: body.high_risk_percent, title: {text: 'High-risk probability (%)'},
    gauge: {axis: {range: [0, 100]},
            steps: [{range: [0, 33], color: '#c8e6c9'}, {range: [33, 66], color: '#ffe0b2'},
                    {range: [66, 100], color: '#ffcdd2'}]}}], {height: 300});
  $('probs').innerHTML = '<tr><th>Class</th><th>Probability</th></tr>' +
    Object.entries(body.probabilities).map(([k, v]) =>
      `<tr><td>${k}</td><td>${(100 * v).toFixed(2)}%</td></tr>`).join('');
  $('features').innerHTML = '<tr><th>Feature</th><th>Value</th><th>Training median</th><th>Deviation</th></tr>' +
    body.top_features.map(f => `<tr><td>${f.feature}</td><td>${f.value.toFixed(4)}</td>` +
      `<td>${f.training_median.toFixed(4)}</td><td>${f.deviation_from_training_median.toFixed(4)}</td></tr>`).join('');
  await loadChart(); await loadHistory();
}

$('go').addEventListener('click', predict);
$('ticker').addEventListener('change', loadChart);
loadTickers();
