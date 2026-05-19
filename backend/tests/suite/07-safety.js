'use strict';

require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });

const http = require('http');
const https = require('https');
const { execSync } = require('child_process');
const { createSuite, assert, assertEqual, assertIncludes, SkipTest } = require('../helpers/runner');

function requestRaw(method, urlStr, body, extraHeaders = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(urlStr);
    const data = body ? JSON.stringify(body) : null;
    const lib = url.protocol === 'https:' ? https : http;
    const headers = {
      'Content-Type': 'application/json',
      ...extraHeaders,
    };

    if (data) headers['Content-Length'] = Buffer.byteLength(data);

    const req = lib.request(
      {
        hostname: url.hostname,
        port: url.port,
        path: url.pathname + url.search,
        method,
        headers,
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => { raw += chunk; });
        res.on('end', () => {
          let parsedBody;
          try {
            parsedBody = JSON.parse(raw);
          } catch {
            parsedBody = { raw };
          }
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: parsedBody,
          });
        });
      }
    );

    req.on('error', reject);
    req.setTimeout(15000, () => reject(new Error('Request timeout')));
    if (data) req.write(data);
    req.end();
  });
}

module.exports = async function run(ctx) {
  const S = createSuite('G. Pengujian Safety');
  const base = ctx.baseUrl;

  console.log(`\n${'='.repeat(65)}`);
  console.log(S.label);
  console.log('='.repeat(65));

  if (!ctx.serverUp) {
    ['SAF-SS-01', 'SAF-SS-02', 'SAF-SS-03', 'SAF-SS-04'].forEach((code) =>
      S.skip(
        code,
        `(${code})`,
        { fungsi: '-', peran: '-', skenario: '-', harapan: '-' },
        'Server tidak tersedia'
      )
    );
    return S.results;
  }

  await S.test('SAF-SS-01', 'CORS Configuration', {
    fungsi: 'Middleware CORS',
    peran: 'Browser client lintas origin',
    skenario: 'Origin allowlist diterima, origin luar allowlist ditolak',
    harapan: 'Allowed origin mendapat Access-Control-Allow-Origin, disallowed origin ditolak',
  }, async () => {
    const allowedOrigin = 'http://localhost:5173';
    const disallowedOrigin = 'https://evil.example.com';

    const allowed = await requestRaw('GET', `${base}/`, null, { Origin: allowedOrigin });
    assertEqual(allowed.status, 200, `Allowed origin harus 200, got ${allowed.status}`);
    assertEqual(
      allowed.headers['access-control-allow-origin'],
      allowedOrigin,
      `Access-Control-Allow-Origin harus ${allowedOrigin}`
    );
    assertEqual(
      allowed.headers['access-control-allow-credentials'],
      'true',
      'Access-Control-Allow-Credentials harus true'
    );

    const blocked = await requestRaw('GET', `${base}/`, null, { Origin: disallowedOrigin });
    assert(
      blocked.status >= 400,
      `Disallowed origin harus ditolak (>=400), got ${blocked.status}`
    );
    assert(
      !blocked.headers['access-control-allow-origin'],
      'Disallowed origin tidak boleh menerima Access-Control-Allow-Origin'
    );
  });

  await S.test('SAF-SS-02', 'Proteksi Data (HTTP)', {
    fungsi: 'HTTP security headers (Helmet)',
    peran: 'Client umum',
    skenario: 'Akses endpoint root dan cek header keamanan data',
    harapan: 'Header keamanan aktif dan header sensitif tidak diekspos',
  }, async () => {
    const res = await requestRaw('GET', `${base}/`);

    assertEqual(res.status, 200, `GET / harus 200, got ${res.status}`);
    assertEqual(res.headers['x-content-type-options'], 'nosniff', 'x-content-type-options harus nosniff');
    assertEqual(res.headers['x-frame-options'], 'SAMEORIGIN', 'x-frame-options harus SAMEORIGIN');
    assertEqual(res.headers['referrer-policy'], 'no-referrer', 'referrer-policy harus no-referrer');
    assertIncludes(
      String(res.headers['strict-transport-security'] || ''),
      'max-age=',
      'strict-transport-security harus aktif'
    );
    assert(
      !res.headers['x-powered-by'],
      'Header x-powered-by tidak boleh ditampilkan'
    );
  });

  await S.test('SAF-SS-03', 'Vulnerability Scanning', {
    fungsi: 'Dependency vulnerability scan',
    peran: 'DevSecOps/QA',
    skenario: 'Jalankan npm audit untuk dependency produksi',
    harapan: 'Tidak ada vulnerability level critical',
  }, async () => {
    let output;
    try {
      output = execSync('npm audit --omit=dev --json', {
        cwd: require('path').join(__dirname, '../..'),
        stdio: ['ignore', 'pipe', 'pipe'],
        encoding: 'utf8',
      });
    } catch (err) {
      const raw = String(err.stdout || err.stderr || err.message || '');
      if (raw.includes('ENOAUDIT') || raw.includes('requires an internet connection')) {
        throw new SkipTest('npm audit tidak tersedia/offline pada environment ini');
      }
      output = String(err.stdout || '{}');
    }

    let audit;
    try {
      audit = JSON.parse(output);
    } catch {
      throw new Error('Output npm audit tidak valid JSON');
    }

    const critical = Number(audit?.metadata?.vulnerabilities?.critical || 0);
    assertEqual(critical, 0, `Vulnerability critical harus 0, ditemukan ${critical}`);
  });

  await S.test('SAF-SS-04', 'Incident Response', {
    fungsi: 'Global error handler & not-found handler',
    peran: 'Client / attacker',
    skenario: 'Hit endpoint tidak ada dan picu error server via CORS disallowed',
    harapan: 'Respons terstruktur, tanpa stack trace/sensitive details',
  }, async () => {
    const notFound = await requestRaw('GET', `${base}/api/this-endpoint-does-not-exist`);
    assertEqual(notFound.status, 404, `Endpoint tidak ada harus 404, got ${notFound.status}`);
    assertEqual(notFound.body?.success, false, '404 response success harus false');
    assertEqual(
      notFound.body?.message,
      'Endpoint tidak ditemukan',
      `Pesan 404 harus 'Endpoint tidak ditemukan'`
    );

    const serverError = await requestRaw('GET', `${base}/`, null, { Origin: 'https://incident.example.com' });
    assertEqual(serverError.status, 500, `Error handler harus return 500, got ${serverError.status}`);
    assertEqual(serverError.body?.success, false, '500 response success harus false');
    assertEqual(
      serverError.body?.message,
      'Terjadi kesalahan server',
      'Pesan 500 harus generic'
    );
    assert(
      !String(JSON.stringify(serverError.body)).toLowerCase().includes('stack'),
      'Response error tidak boleh membocorkan stack trace'
    );
  });

  return S.results;
};
