/**
 * TEST FUNGSIONAL - Auth JWT
 * Klasifikasi: FUNGSIONAL
 * Cakupan: Login, logout, penyimpanan token JWT, validasi header Authorization
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

// Mock fetch global
global.fetch = jest.fn();

// Mock AsyncStorage sudah di jest.setup.js, tapi kita clear per test

jest.mock('../../services/notification', () => ({
  registerForPushNotifications: jest.fn(() => Promise.resolve(null)),
  sendTokenToServer: jest.fn(() => Promise.resolve()),
}));

// Import SETELAH mock supaya env variable bisa di-intercept
const BASE_URL_DEFAULT = 'http://10.0.2.2:3001/api';

beforeEach(() => {
  jest.clearAllMocks();
  AsyncStorage.clear();
  global.fetch.mockReset();
});

describe('[FUNGSIONAL] Auth JWT', () => {

  // ─── TC-F-AUTH-01 ───────────────────────────────────────────────────────────
  it('TC-F-AUTH-01: login() menyimpan token ke AsyncStorage saat berhasil', async () => {
    const fakeToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.payload.signature';
    global.fetch.mockResolvedValueOnce({
      json: () => Promise.resolve({
        success: true,
        data: {
          token: fakeToken,
          mahasiswa: { nim: '21120122140107', nama: 'Test User' },
        },
      }),
    });

    const { login } = require('../../services/api');
    await login('21120122140107', 'Demo1234!');

    const storedToken = await AsyncStorage.getItem('token');
    expect(storedToken).toBe(fakeToken);
  });

  // ─── TC-F-AUTH-02 ───────────────────────────────────────────────────────────
  it('TC-F-AUTH-02: login() menyimpan data mahasiswa ke AsyncStorage saat berhasil', async () => {
    const fakeMahasiswa = { nim: '21120122140107', nama: 'Test User', email: 'test@undip.ac.id' };
    global.fetch.mockResolvedValueOnce({
      json: () => Promise.resolve({
        success: true,
        data: { token: 'fake.jwt.token', mahasiswa: fakeMahasiswa },
      }),
    });

    const { login } = require('../../services/api');
    await login('21120122140107', 'Demo1234!');

    const storedUser = await AsyncStorage.getItem('user');
    expect(JSON.parse(storedUser)).toEqual(fakeMahasiswa);
  });

  // ─── TC-F-AUTH-03 ───────────────────────────────────────────────────────────
  it('TC-F-AUTH-03: login() TIDAK menyimpan token saat login gagal', async () => {
    global.fetch.mockResolvedValueOnce({
      json: () => Promise.resolve({
        success: false,
        message: 'NIM atau password salah',
      }),
    });

    const { login } = require('../../services/api');
    await login('00000000000000', 'wrongpassword');

    const storedToken = await AsyncStorage.getItem('token');
    expect(storedToken).toBeNull();
  });

  // ─── TC-F-AUTH-04 ───────────────────────────────────────────────────────────
  it('TC-F-AUTH-04: login() mengirim request POST ke endpoint /auth/login', async () => {
    global.fetch.mockResolvedValueOnce({
      json: () => Promise.resolve({ success: false, message: 'Gagal' }),
    });

    const { login } = require('../../services/api');
    await login('21120122140107', 'Demo1234!');

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/auth/login'),
      expect.objectContaining({ method: 'POST' })
    );
  });

  // ─── TC-F-AUTH-05 ───────────────────────────────────────────────────────────
  it('TC-F-AUTH-05: login() mengirim NIM dan password dalam request body', async () => {
    global.fetch.mockResolvedValueOnce({
      json: () => Promise.resolve({ success: false }),
    });

    const { login } = require('../../services/api');
    await login('21120122140107', 'Demo1234!');

    const callOptions = global.fetch.mock.calls[0][1];
    const body = JSON.parse(callOptions.body);
    expect(body.nim).toBe('21120122140107');
    expect(body.password).toBe('Demo1234!');
  });

  // ─── TC-F-AUTH-06 ───────────────────────────────────────────────────────────
  it('TC-F-AUTH-06: logout() menghapus token dari AsyncStorage', async () => {
    await AsyncStorage.setItem('token', 'existing.jwt.token');

    global.fetch.mockResolvedValueOnce({
      json: () => Promise.resolve({ success: true }),
    });

    const { logout } = require('../../services/api');
    await logout();

    const storedToken = await AsyncStorage.getItem('token');
    expect(storedToken).toBeNull();
  });

  // ─── TC-F-AUTH-07 ───────────────────────────────────────────────────────────
  it('TC-F-AUTH-07: logout() menghapus data user dari AsyncStorage', async () => {
    await AsyncStorage.setItem('user', JSON.stringify({ nim: '21120122140107' }));

    global.fetch.mockResolvedValueOnce({
      json: () => Promise.resolve({ success: true }),
    });

    const { logout } = require('../../services/api');
    await logout();

    const storedUser = await AsyncStorage.getItem('user');
    expect(storedUser).toBeNull();
  });

  // ─── TC-F-AUTH-08 ───────────────────────────────────────────────────────────
  it('TC-F-AUTH-08: request berautentikasi menyertakan header Authorization Bearer', async () => {
    await AsyncStorage.setItem('token', 'valid.jwt.token');

    global.fetch.mockResolvedValueOnce({
      json: () => Promise.resolve({ success: true, data: [] }),
    });

    const { getRekamMedis } = require('../../services/api');
    await getRekamMedis();

    const callOptions = global.fetch.mock.calls[0][1];
    expect(callOptions.headers['Authorization']).toBe('Bearer valid.jwt.token');
  });

  // ─── TC-F-AUTH-09 ───────────────────────────────────────────────────────────
  it('TC-F-AUTH-09: request tanpa auth TIDAK menyertakan token dari AsyncStorage', async () => {
    await AsyncStorage.setItem('token', 'should-not-be-sent');

    global.fetch.mockResolvedValueOnce({
      json: () => Promise.resolve({ success: false }),
    });

    const { login } = require('../../services/api');
    await login('21120122140107', 'Demo1234!');

    // Endpoint login menggunakan needAuth=false, jadi token tidak diambil dari storage
    const callOptions = global.fetch.mock.calls[0][1];
    // Header Authorization tidak ada atau undefined (bukan Bearer)
    expect(callOptions.headers['Authorization']).toBeUndefined();
  });

  // ─── TC-F-AUTH-10 ───────────────────────────────────────────────────────────
  it('TC-F-AUTH-10: login() mengembalikan objek response lengkap dari server', async () => {
    global.fetch.mockResolvedValueOnce({
      json: () => Promise.resolve({
        success: true,
        message: 'Login berhasil',
        data: { token: 'jwt.token', mahasiswa: { nim: '21120122140107' } },
      }),
    });

    const { login } = require('../../services/api');
    const result = await login('21120122140107', 'Demo1234!');

    expect(result.success).toBe(true);
    expect(result.message).toBe('Login berhasil');
    expect(result.data.token).toBeDefined();
  });

  // ─── TC-F-AUTH-11 ───────────────────────────────────────────────────────────
  it('TC-F-AUTH-11: login() mengembalikan success:false saat server error jaringan', async () => {
    global.fetch.mockRejectedValueOnce(new Error('Network request failed'));

    const { login } = require('../../services/api');
    const result = await login('21120122140107', 'Demo1234!');

    expect(result.success).toBe(false);
    expect(result.message).toContain('Gagal terhubung ke server');
  });

  // ─── TC-F-AUTH-12 ───────────────────────────────────────────────────────────
  it('TC-F-AUTH-12: Header ngrok-skip-browser-warning selalu dikirim di setiap request', async () => {
    global.fetch.mockResolvedValueOnce({
      json: () => Promise.resolve({ success: false }),
    });

    const { login } = require('../../services/api');
    await login('21120122140107', 'Demo1234!');

    const callOptions = global.fetch.mock.calls[0][1];
    expect(callOptions.headers['ngrok-skip-browser-warning']).toBe('true');
  });
});
