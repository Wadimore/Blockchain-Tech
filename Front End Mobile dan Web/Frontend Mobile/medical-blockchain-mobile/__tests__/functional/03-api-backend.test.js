/**
 * TEST FUNGSIONAL - Koneksi API Backend
 * Klasifikasi: FUNGSIONAL
 * Cakupan: Koneksi ke endpoint backend, format request, handling response dan error
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

global.fetch = jest.fn();

beforeEach(async () => {
  jest.clearAllMocks();
  global.fetch.mockReset();
  await AsyncStorage.clear();
});

describe('[FUNGSIONAL] Koneksi API Backend', () => {

  // ─── TC-F-API-01 ────────────────────────────────────────────────────────────
  it('TC-F-API-01: BASE_URL default ke http://10.0.2.2:3001/api di Android', () => {
    jest.resetModules();
    jest.mock('react-native', () => ({
      Platform: { OS: 'android', select: jest.fn() },
    }));

    const { BASE_URL } = require('../../services/api');
    // Jika EXPO_PUBLIC_API_URL tidak di-set di test env, fallback ke 10.0.2.2
    expect(BASE_URL).toMatch(/3001\/api/);
  });

  // ─── TC-F-API-02 ────────────────────────────────────────────────────────────
  it('TC-F-API-02: login() mengirim Content-Type: application/json', async () => {
    global.fetch.mockResolvedValueOnce({
      json: () => Promise.resolve({ success: false }),
    });

    const { login } = require('../../services/api');
    await login('21120122140107', 'Demo1234!');

    const headers = global.fetch.mock.calls[0][1].headers;
    expect(headers['Content-Type']).toBe('application/json');
  });

  // ─── TC-F-API-03 ────────────────────────────────────────────────────────────
  it('TC-F-API-03: getRekamMedis() mengirim request GET ke /rekam-medis', async () => {
    await AsyncStorage.setItem('token', 'test.token');
    global.fetch.mockResolvedValueOnce({
      json: () => Promise.resolve({ success: true, data: [] }),
    });

    const { getRekamMedis } = require('../../services/api');
    await getRekamMedis();

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/rekam-medis'),
      expect.objectContaining({ method: 'GET' })
    );
  });

  // ─── TC-F-API-04 ────────────────────────────────────────────────────────────
  it('TC-F-API-04: getRekamMedisDetail(id) mengirim GET ke /rekam-medis/:id', async () => {
    await AsyncStorage.setItem('token', 'test.token');
    global.fetch.mockResolvedValueOnce({
      json: () => Promise.resolve({ success: true, data: {} }),
    });

    const { getRekamMedisDetail } = require('../../services/api');
    await getRekamMedisDetail('RM-001');

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/rekam-medis/RM-001'),
      expect.objectContaining({ method: 'GET' })
    );
  });

  // ─── TC-F-API-05 ────────────────────────────────────────────────────────────
  it('TC-F-API-05: getSuratSakit() mengirim GET ke /surat-sakit', async () => {
    await AsyncStorage.setItem('token', 'test.token');
    global.fetch.mockResolvedValueOnce({
      json: () => Promise.resolve({ success: true, data: [] }),
    });

    const { getSuratSakit } = require('../../services/api');
    await getSuratSakit();

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/surat-sakit'),
      expect.objectContaining({ method: 'GET' })
    );
  });

  // ─── TC-F-API-06 ────────────────────────────────────────────────────────────
  it('TC-F-API-06: getReservasi() mengirim GET ke /reservasi', async () => {
    await AsyncStorage.setItem('token', 'test.token');
    global.fetch.mockResolvedValueOnce({
      json: () => Promise.resolve({ success: true, data: [] }),
    });

    const { getReservasi } = require('../../services/api');
    await getReservasi();

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/reservasi'),
      expect.objectContaining({ method: 'GET' })
    );
  });

  it('TC-F-API-06B: getDokterReservasi() mengirim GET ke /reservasi/dokter-list', async () => {
    await AsyncStorage.setItem('token', 'test.token');
    global.fetch.mockResolvedValueOnce({
      json: () => Promise.resolve({ success: true, data: [] }),
    });

    const { getDokterReservasi } = require('../../services/api');
    await getDokterReservasi();

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/reservasi/dokter-list'),
      expect.objectContaining({ method: 'GET' })
    );
  });

  // ─── TC-F-API-07 ────────────────────────────────────────────────────────────
  it('TC-F-API-07: buatReservasi() mengirim POST ke /reservasi dengan body data', async () => {
    await AsyncStorage.setItem('token', 'test.token');
    global.fetch.mockResolvedValueOnce({
      json: () => Promise.resolve({ success: true }),
    });

    const reservasiData = { tanggal: '2026-05-01', keterangan: 'Demam' };
    const { buatReservasi } = require('../../services/api');
    await buatReservasi(reservasiData);

    const call = global.fetch.mock.calls[0];
    expect(call[0]).toContain('/reservasi');
    expect(call[1].method).toBe('POST');
    const body = JSON.parse(call[1].body);
    expect(body.tanggal).toBe('2026-05-01');
  });

  // ─── TC-F-API-08 ────────────────────────────────────────────────────────────
  it('TC-F-API-08: getNotifikasi() mengirim GET ke /notifikasi', async () => {
    await AsyncStorage.setItem('token', 'test.token');
    global.fetch.mockResolvedValueOnce({
      json: () => Promise.resolve({ success: true, data: [] }),
    });

    const { getNotifikasi } = require('../../services/api');
    await getNotifikasi();

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/notifikasi'),
      expect.objectContaining({ method: 'GET' })
    );
  });

  // ─── TC-F-API-09 ────────────────────────────────────────────────────────────
  it('TC-F-API-09: network error mengembalikan success:false dan pesan gagal', async () => {
    global.fetch.mockRejectedValueOnce(new Error('Network request failed'));

    const { getRekamMedis } = require('../../services/api');
    const result = await getRekamMedis();

    expect(result.success).toBe(false);
    expect(result.message).toContain('Gagal terhubung ke server');
  });

  // ─── TC-F-API-10 ────────────────────────────────────────────────────────────
  it('TC-F-API-10: response success:true dikembalikan langsung ke pemanggil', async () => {
    await AsyncStorage.setItem('token', 'test.token');
    const mockData = [{ id: 'RM-001', diagnosa: 'Demam' }];
    global.fetch.mockResolvedValueOnce({
      json: () => Promise.resolve({ success: true, data: mockData }),
    });

    const { getRekamMedis } = require('../../services/api');
    const result = await getRekamMedis();

    expect(result.success).toBe(true);
    expect(result.data).toEqual(mockData);
  });

  // ─── TC-F-API-11 ────────────────────────────────────────────────────────────
  it('TC-F-API-11: requestOTP() mengirim POST ke /auth/forgot-password', async () => {
    global.fetch.mockResolvedValueOnce({
      json: () => Promise.resolve({ success: true, message: 'OTP dikirim' }),
    });

    const { requestOTP } = require('../../services/api');
    await requestOTP('budi@students.undip.ac.id');

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/auth/forgot-password'),
      expect.objectContaining({ method: 'POST' })
    );
  });

  // ─── TC-F-API-12 ────────────────────────────────────────────────────────────
  it('TC-F-API-12: resetPassword() mengirim POST ke /auth/reset-password', async () => {
    global.fetch.mockResolvedValueOnce({
      json: () => Promise.resolve({ success: true }),
    });

    const { resetPassword } = require('../../services/api');
    await resetPassword('reset-token-123', 'NewPassword1!');

    const call = global.fetch.mock.calls[0];
    expect(call[0]).toContain('/auth/reset-password');
    expect(call[1].method).toBe('POST');
  });

  // ─── TC-F-API-13 ────────────────────────────────────────────────────────────
  it('TC-F-API-13: batalReservasi() mengirim PATCH ke /reservasi/:id/batalkan', async () => {
    await AsyncStorage.setItem('token', 'test.token');
    global.fetch.mockResolvedValueOnce({
      json: () => Promise.resolve({ success: true }),
    });

    const { batalReservasi } = require('../../services/api');
    await batalReservasi('RSV-001');

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/reservasi/RSV-001/batalkan'),
      expect.objectContaining({ method: 'PATCH' })
    );
  });
});
