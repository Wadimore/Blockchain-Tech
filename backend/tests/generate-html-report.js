'use strict';

const fs = require('fs');
const path = require('path');

function parseCsv(text) {
  const rows = [];
  let row = [];
  let value = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    const next = text[i + 1];

    if (char === '"') {
      if (inQuotes && next === '"') {
        value += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (char === ',' && !inQuotes) {
      row.push(value);
      value = '';
      continue;
    }

    if ((char === '\n' || char === '\r') && !inQuotes) {
      if (char === '\r' && next === '\n') i += 1;
      row.push(value);
      if (row.some((cell) => cell.length > 0)) rows.push(row);
      row = [];
      value = '';
      continue;
    }

    value += char;
  }

  if (value.length > 0 || row.length > 0) {
    row.push(value);
    if (row.some((cell) => cell.length > 0)) rows.push(row);
  }

  if (!rows.length) return [];
  const headers = rows[0];
  return rows.slice(1).map((cells) => {
    const item = {};
    headers.forEach((header, index) => {
      item[header] = cells[index] || '';
    });
    return item;
  });
}

function groupName(code) {
  if (code.startsWith('CC-')) return 'Smart Contract / Chaincode';
  if (code.startsWith('API-')) return 'API Backend Blockchain';
  if (code.startsWith('PERF-')) return 'Kinerja Blockchain';
  if (code.startsWith('SEC-')) return 'Keamanan';
  if (code.startsWith('INT-')) return 'Integrasi On-Chain vs Off-Chain';
  if (code.startsWith('PUB-')) return 'Verifikasi Publik / QR';
  return 'Lainnya';
}

function summarize(rows) {
  const summary = {
    total: rows.length,
    lulus: rows.filter((row) => row.Status === 'LULUS').length,
    gagal: rows.filter((row) => row.Status === 'GAGAL').length,
    skip: rows.filter((row) => row.Status === 'SKIP').length,
    totalDurasiMs: rows.reduce((sum, row) => sum + Number(row['Durasi (ms)'] || 0), 0),
  };

  summary.passRate = summary.total ? Number(((summary.lulus / summary.total) * 100).toFixed(2)) : 0;
  summary.perKelompok = rows.reduce((acc, row) => {
    const key = groupName(row['Kode Tes'] || '');
    if (!acc[key]) acc[key] = { total: 0, lulus: 0, gagal: 0, skip: 0 };
    acc[key].total += 1;
    const statusKey = String(row.Status || '').toLowerCase();
    if (Object.prototype.hasOwnProperty.call(acc[key], statusKey)) {
      acc[key][statusKey] += 1;
    }
    return acc;
  }, {});

  return summary;
}

function esc(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function safeScriptJson(value) {
  return JSON.stringify(value, null, 2)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

function renderHtml({ sourceFile, rows, summary }) {
  const generatedAt = new Date().toISOString();
  const reportJson = {
    judul: 'Laporan Pengujian Sistem Surat Sakit Blockchain',
    sumberCsv: path.basename(sourceFile),
    generatedAt,
    ringkasan: summary,
    hasil: rows.map((row) => ({
      kode: row['Kode Tes'],
      nama: row.Nama,
      endpoint: row['Fungsi / Endpoint'],
      peran: row.Peran,
      skenario: row.Skenario,
      harapan: row['Hasil yang Diharapkan'],
      hasil: row['Hasil Pengujian'],
      status: row.Status,
      durasiMs: Number(row['Durasi (ms)'] || 0),
    })),
  };

  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Report Pengujian Surat Sakit Blockchain</title>
  <style>
    :root {
      color-scheme: dark;
      --bg: #0d1117;
      --panel: #151b23;
      --panel-2: #0f141b;
      --line: #30363d;
      --text: #e6edf3;
      --muted: #8b949e;
      --ok: #3fb950;
      --bad: #f85149;
      --skip: #d29922;
      --blue: #58a6ff;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: var(--bg);
      color: var(--text);
      font: 14px/1.45 ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    }
    header {
      padding: 24px 28px 18px;
      border-bottom: 1px solid var(--line);
      background: #111820;
    }
    h1 { margin: 0 0 8px; font-size: 22px; letter-spacing: 0; }
    .meta { color: var(--muted); display: flex; gap: 14px; flex-wrap: wrap; }
    main { padding: 22px 28px 32px; max-width: 1440px; margin: 0 auto; }
    .cards { display: grid; grid-template-columns: repeat(5, minmax(120px, 1fr)); gap: 12px; margin-bottom: 18px; }
    .card {
      background: var(--panel);
      border: 1px solid var(--line);
      border-radius: 8px;
      padding: 14px;
    }
    .label { color: var(--muted); font-size: 12px; margin-bottom: 6px; }
    .value { font-size: 24px; font-weight: 700; }
    .ok { color: var(--ok); }
    .bad { color: var(--bad); }
    .skip { color: var(--skip); }
    .toolbar {
      display: flex;
      gap: 10px;
      align-items: center;
      margin: 16px 0;
      flex-wrap: wrap;
    }
    input, select, button {
      background: var(--panel);
      color: var(--text);
      border: 1px solid var(--line);
      border-radius: 6px;
      padding: 9px 10px;
      font: inherit;
    }
    input { min-width: 280px; flex: 1; }
    button { cursor: pointer; }
    button:hover { border-color: var(--blue); }
    .layout { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(380px, 0.8fr); gap: 18px; align-items: start; }
    .panel {
      background: var(--panel-2);
      border: 1px solid var(--line);
      border-radius: 8px;
      overflow: hidden;
    }
    .panel-title {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      padding: 12px 14px;
      border-bottom: 1px solid var(--line);
      background: var(--panel);
      color: var(--muted);
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: .04em;
    }
    table { width: 100%; border-collapse: collapse; }
    th, td { border-bottom: 1px solid var(--line); padding: 10px 12px; text-align: left; vertical-align: top; }
    th { color: var(--muted); font-size: 12px; background: #111820; position: sticky; top: 0; }
    tbody tr { cursor: pointer; }
    tbody tr:hover { background: #182232; }
    .code { color: var(--blue); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; white-space: nowrap; }
    .status {
      display: inline-flex;
      align-items: center;
      border-radius: 999px;
      padding: 2px 8px;
      border: 1px solid currentColor;
      font-size: 12px;
      font-weight: 700;
    }
    .status.LULUS { color: var(--ok); }
    .status.GAGAL { color: var(--bad); }
    .status.SKIP { color: var(--skip); }
    pre {
      margin: 0;
      padding: 14px;
      overflow: auto;
      max-height: 760px;
      background: #0b0f14;
      color: #f0f6fc;
      font: 12px/1.45 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      white-space: pre-wrap;
      word-break: break-word;
    }
    .json-tools {
      display: flex;
      align-items: center;
      gap: 8px;
      color: var(--muted);
      text-transform: none;
      letter-spacing: 0;
      font-size: 12px;
    }
    .json-tools input { min-width: auto; flex: none; }
    .groups {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 10px;
      margin: 0 0 18px;
    }
    .group-row {
      padding: 10px 12px;
      background: var(--panel);
      border: 1px solid var(--line);
      border-radius: 8px;
      display: flex;
      justify-content: space-between;
      gap: 12px;
    }
    .group-row span:first-child { color: var(--muted); }
    @media (max-width: 980px) {
      .cards { grid-template-columns: repeat(2, minmax(120px, 1fr)); }
      .layout { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
  <header>
    <h1>Report Pengujian Surat Sakit Blockchain</h1>
    <div class="meta">
      <span>CSV: ${esc(path.basename(sourceFile))}</span>
      <span>Dibuat: ${esc(generatedAt)}</span>
    </div>
  </header>
  <main>
    <section class="cards">
      <div class="card"><div class="label">Total Tes</div><div class="value">${summary.total}</div></div>
      <div class="card"><div class="label">Lulus</div><div class="value ok">${summary.lulus}</div></div>
      <div class="card"><div class="label">Gagal</div><div class="value bad">${summary.gagal}</div></div>
      <div class="card"><div class="label">Skip</div><div class="value skip">${summary.skip}</div></div>
      <div class="card"><div class="label">Pass Rate</div><div class="value">${summary.passRate}%</div></div>
    </section>

    <section class="groups" id="groups"></section>

    <div class="toolbar">
      <input id="search" type="search" placeholder="Cari kode, nama, endpoint, skenario...">
      <select id="statusFilter">
        <option value="">Semua status</option>
        <option value="LULUS">LULUS</option>
        <option value="GAGAL">GAGAL</option>
        <option value="SKIP">SKIP</option>
      </select>
      <button id="showAllJson" type="button">Tampilkan JSON penuh</button>
    </div>

    <section class="layout">
      <div class="panel">
        <div class="panel-title">Tabel Hasil Pengujian</div>
        <table>
          <thead>
            <tr>
              <th>Kode</th>
              <th>Nama</th>
              <th>Endpoint / Fungsi</th>
              <th>Status</th>
              <th>Durasi</th>
            </tr>
          </thead>
          <tbody id="rows"></tbody>
        </table>
      </div>
      <div class="panel">
        <div class="panel-title">
          <span>Pretty JSON</span>
          <label class="json-tools"><input id="pretty" type="checkbox" checked> Pretty-print</label>
        </div>
        <pre id="json"></pre>
      </div>
    </section>
  </main>

  <script>
    const report = ${safeScriptJson(reportJson)};
    const tbody = document.getElementById('rows');
    const json = document.getElementById('json');
    const search = document.getElementById('search');
    const statusFilter = document.getElementById('statusFilter');
    const pretty = document.getElementById('pretty');
    const groups = document.getElementById('groups');

    let selected = report;

    function setJson(value) {
      selected = value;
      json.textContent = JSON.stringify(value, null, pretty.checked ? 2 : 0);
    }

    function renderGroups() {
      groups.innerHTML = Object.entries(report.ringkasan.perKelompok).map(([name, item]) => (
        '<div class="group-row"><span>' + escapeHtml(name) + '</span><strong>' +
        item.lulus + '/' + item.total + ' lulus</strong></div>'
      )).join('');
    }

    function escapeHtml(value) {
      return String(value).replace(/[&<>"']/g, (char) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;'
      }[char]));
    }

    function filteredRows() {
      const q = search.value.trim().toLowerCase();
      const status = statusFilter.value;
      return report.hasil.filter((row) => {
        const text = Object.values(row).join(' ').toLowerCase();
        return (!q || text.includes(q)) && (!status || row.status === status);
      });
    }

    function renderRows() {
      const rows = filteredRows();
      tbody.innerHTML = rows.map((row, index) => (
        '<tr data-index="' + index + '">' +
        '<td class="code">' + escapeHtml(row.kode) + '</td>' +
        '<td>' + escapeHtml(row.nama) + '</td>' +
        '<td>' + escapeHtml(row.endpoint) + '</td>' +
        '<td><span class="status ' + escapeHtml(row.status) + '">' + escapeHtml(row.status) + '</span></td>' +
        '<td>' + escapeHtml(row.durasiMs) + ' ms</td>' +
        '</tr>'
      )).join('');

      Array.from(tbody.querySelectorAll('tr')).forEach((tr, index) => {
        tr.addEventListener('click', () => setJson(rows[index]));
      });
    }

    search.addEventListener('input', renderRows);
    statusFilter.addEventListener('change', renderRows);
    pretty.addEventListener('change', () => setJson(selected));
    document.getElementById('showAllJson').addEventListener('click', () => setJson(report));

    renderGroups();
    renderRows();
    setJson(report);
  </script>
</body>
</html>`;
}

function main() {
  const input = process.argv[2] || path.join(__dirname, 'test-report-1777051087289.csv');
  const sourceFile = path.resolve(input);
  const outputFile = process.argv[3]
    ? path.resolve(process.argv[3])
    : sourceFile.replace(/\.csv$/i, '.html');

  const csv = fs.readFileSync(sourceFile, 'utf8');
  const rows = parseCsv(csv);
  const summary = summarize(rows);
  const html = renderHtml({ sourceFile, rows, summary });

  fs.writeFileSync(outputFile, html, 'utf8');
  console.log(`HTML report dibuat: ${outputFile}`);
}

main();
