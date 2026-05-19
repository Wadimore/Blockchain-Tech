/**
 * TEST SECURITY - Mobile
 * Klasifikasi: SECURITY
 * Cakupan:
 * 1) Autentikasi JWT
 * 2) Penyimpanan token aman
 * 3) Validasi input SQL injection
 * 4) Validasi input XSS
 * 5) Kontrol akses push token
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

global.fetch = jest.fn();

const BASE_URL_DEFAULT = 'http://10.0.2.2:3001/api';

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  global.fetch.mockReset();
});

describe('[SECURITY] Mobile Security', () => {
  it('TC-SEC-MOB-01: Autentikasi JWT - token valid disimpan dan dikirim pada endpoint terproteksi', async () => {
    const token = 'valid.jwt.token';

    global.fetch
      .mockResolvedValueOnce({
        json: () => Promise.resolve({
          success: true,
          data: {
            token,
            mahasiswa: { nim: '21120122140107', nama: 'Budi' },
          },
        }),
      })
      .mockResolvedValueOnce({
        json: () => Promise.resolve({ success: true, data: [] }),
      });

    const { login, getRekamMedis } = require('../../services/api');

    await login('21120122140107', 'Demo1234!');
    await getRekamMedis();

    const protectedRequestOptions = global.fetch.mock.calls[1][1];
    expect(protectedRequestOptions.headers.Authorization).toBe(`Bearer ${token}`);
  });

  it('TC-SEC-MOB-02: Autentikasi JWT - token invalid tetap ditangani aman (tidak crash)', async () => {
    await AsyncStorage.setItem('token', 'invalid.or.expired.token');

    global.fetch.mockResolvedValueOnce({
      json: () => Promise.resolve({ success: false, message: 'Unauthorized' }),
    });

    const { getProfil } = require('../../services/api');
    const res = await getProfil();

    expect(res.success).toBe(false);
    expect(res.message).toBe('Unauthorized');

    const requestOptions = global.fetch.mock.calls[0][1];
    expect(requestOptions.headers.Authorization).toBe('Bearer invalid.or.expired.token');
  });

  it('TC-SEC-MOB-03: Penyimpanan Token Aman - token tidak ikut terkirim saat endpoint tanpa auth', async () => {
    await AsyncStorage.setItem('token', 'secret.jwt.token');

    global.fetch.mockResolvedValueOnce({
      json: () => Promise.resolve({ success: false, message: 'invalid credentials' }),
    });

    const { login } = require('../../services/api');
    await login('21120122140107', 'wrongpass');

    const options = global.fetch.mock.calls[0][1];
    expect(options.headers.Authorization).toBeUndefined();
    expect(options.body).toContain('21120122140107');
    expect(options.body).not.toContain('secret.jwt.token');
  });

  it('TC-SEC-MOB-04: Validasi Input SQL Injection - payload SQLi diteruskan sebagai data dan respons penolakan ditangani', async () => {
    global.fetch.mockResolvedValueOnce({
      json: () => Promise.resolve({
        success: false,
        message: 'Input tidak valid',
      }),
    });

    const { login } = require('../../services/api');
    const payloadNim = "' OR '1'='1";
    const payloadPassword = "' OR '1'='1";

    const res = await login(payloadNim, payloadPassword);

    const [url, options] = global.fetch.mock.calls[0];
    const body = JSON.parse(options.body);

    expect(url).toBe(`${BASE_URL_DEFAULT}/auth/login`);
    expect(body.nim).toBe(payloadNim);
    expect(body.password).toBe(payloadPassword);
    expect(res.success).toBe(false);
  });

  it('TC-SEC-MOB-05: Validasi Input XSS - payload script diteruskan sebagai string dan ditolak aman', async () => {
    global.fetch.mockResolvedValueOnce({
      json: () => Promise.resolve({
        success: false,
        message: 'Input mengandung karakter berbahaya',
      }),
    });

    const { requestOTP } = require('../../services/api');
    const xssEmail = '"><script>alert(1)</script>@mail.com';
    const res = await requestOTP(xssEmail);

    const [url, options] = global.fetch.mock.calls[0];
    const body = JSON.parse(options.body);

    expect(url).toBe(`${BASE_URL_DEFAULT}/auth/forgot-password`);
    expect(body.email).toBe(xssEmail);
    expect(res.success).toBe(false);
  });

  it('TC-SEC-MOB-06: Kontrol Akses Push Token - endpoint push token wajib menyertakan Authorization header', async () => {
    await AsyncStorage.setItem('token', 'jwt-abc-123');

    global.fetch.mockResolvedValueOnce({
      json: () => Promise.resolve({ success: true }),
    });

    const { savePushToken } = require('../../services/api');

    await savePushToken('ExponentPushToken[test-token]');

    const [url, options] = global.fetch.mock.calls[0];
    const body = JSON.parse(options.body);

    expect(url).toBe(`${BASE_URL_DEFAULT}/push-token`);
    expect(options.method).toBe('POST');
    expect(options.headers.Authorization).toBe('Bearer jwt-abc-123');
    expect(body.token).toBe('ExponentPushToken[test-token]');
  });
});
