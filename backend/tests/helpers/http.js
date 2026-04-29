'use strict';

const http  = require('http');
const https = require('https');

function request(method, urlStr, body, token) {
  return new Promise((resolve, reject) => {
    const url     = new URL(urlStr);
    const data    = body ? JSON.stringify(body) : null;
    const lib     = url.protocol === 'https:' ? https : http;
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    if (data)  headers['Content-Length'] = Buffer.byteLength(data);

    const req = lib.request(
      { hostname: url.hostname, port: url.port, path: url.pathname + url.search, method, headers },
      (res) => {
        let raw = '';
        res.on('data', c => (raw += c));
        res.on('end', () => {
          let parsed;
          try { parsed = JSON.parse(raw); } catch { parsed = { raw }; }
          resolve({ status: res.statusCode, body: parsed });
        });
      }
    );
    req.on('error', reject);
    req.setTimeout(15000, () => reject(new Error('Request timeout')));
    if (data) req.write(data);
    req.end();
  });
}

async function login(username, password, baseUrl) {
  const res = await request('POST', `${baseUrl}/api/web/auth/login`, { username, password });
  const token = res.body.token || res.body.data?.token;
  if (!token) throw new Error(`Login gagal (${res.status}): ${JSON.stringify(res.body).slice(0, 100)}`);
  return token;
}

const get    = (path, token, base) => request('GET',    `${base}${path}`,  null,  token);
const post   = (path, body, token, base) => request('POST',  `${base}${path}`,  body,  token);
const patch  = (path, body, token, base) => request('PATCH', `${base}${path}`,  body,  token);
const del    = (path, token, base) => request('DELETE', `${base}${path}`,  null,  token);

async function checkServer(baseUrl) {
  try {
    await request('GET', `${baseUrl}/`, null, null);
    return true;
  } catch {
    return false;
  }
}

module.exports = { login, get, post, patch, del, checkServer };
