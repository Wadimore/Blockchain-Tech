/**
 * TEST FUNGSIONAL - AsyncStorage
 * Klasifikasi: FUNGSIONAL
 * Cakupan: Penyimpanan, pembacaan, penghapusan data lokal dengan AsyncStorage
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
});

describe('[FUNGSIONAL] AsyncStorage', () => {

  // ─── TC-F-AS-01 ─────────────────────────────────────────────────────────────
  it('TC-F-AS-01: menyimpan string token ke AsyncStorage', async () => {
    await AsyncStorage.setItem('token', 'jwt.token.test');
    const result = await AsyncStorage.getItem('token');
    expect(result).toBe('jwt.token.test');
  });

  // ─── TC-F-AS-02 ─────────────────────────────────────────────────────────────
  it('TC-F-AS-02: mengembalikan null untuk key yang tidak ada', async () => {
    const result = await AsyncStorage.getItem('key-tidak-ada');
    expect(result).toBeNull();
  });

  // ─── TC-F-AS-03 ─────────────────────────────────────────────────────────────
  it('TC-F-AS-03: menyimpan dan membaca objek user sebagai JSON string', async () => {
    const user = { nim: '21120122140107', nama: 'Budi', email: 'budi@students.undip.ac.id' };
    await AsyncStorage.setItem('user', JSON.stringify(user));

    const raw = await AsyncStorage.getItem('user');
    const parsed = JSON.parse(raw);

    expect(parsed.nim).toBe('21120122140107');
    expect(parsed.nama).toBe('Budi');
    expect(parsed.email).toBe('budi@students.undip.ac.id');
  });

  // ─── TC-F-AS-04 ─────────────────────────────────────────────────────────────
  it('TC-F-AS-04: removeItem menghapus token sehingga getItem mengembalikan null', async () => {
    await AsyncStorage.setItem('token', 'token-yang-akan-dihapus');
    await AsyncStorage.removeItem('token');

    const result = await AsyncStorage.getItem('token');
    expect(result).toBeNull();
  });

  // ─── TC-F-AS-05 ─────────────────────────────────────────────────────────────
  it('TC-F-AS-05: setItem menimpa nilai lama dengan nilai baru', async () => {
    await AsyncStorage.setItem('token', 'token-lama');
    await AsyncStorage.setItem('token', 'token-baru');

    const result = await AsyncStorage.getItem('token');
    expect(result).toBe('token-baru');
  });

  // ─── TC-F-AS-06 ─────────────────────────────────────────────────────────────
  it('TC-F-AS-06: clear() menghapus semua data tersimpan', async () => {
    await AsyncStorage.setItem('token', 'jwt.token');
    await AsyncStorage.setItem('user', JSON.stringify({ nim: '123' }));

    await AsyncStorage.clear();

    expect(await AsyncStorage.getItem('token')).toBeNull();
    expect(await AsyncStorage.getItem('user')).toBeNull();
  });

  // ─── TC-F-AS-07 ─────────────────────────────────────────────────────────────
  it('TC-F-AS-07: menyimpan token dan user secara bersamaan (multi-set)', async () => {
    await AsyncStorage.multiSet([
      ['token', 'jwt.multi.token'],
      ['user', JSON.stringify({ nim: '21120122140107' })],
    ]);

    const token = await AsyncStorage.getItem('token');
    const user = JSON.parse(await AsyncStorage.getItem('user'));

    expect(token).toBe('jwt.multi.token');
    expect(user.nim).toBe('21120122140107');
  });

  // ─── TC-F-AS-08 ─────────────────────────────────────────────────────────────
  it('TC-F-AS-08: multiRemove menghapus token dan user sekaligus (simulasi logout)', async () => {
    await AsyncStorage.setItem('token', 'jwt.token');
    await AsyncStorage.setItem('user', JSON.stringify({ nim: '21120122140107' }));

    await AsyncStorage.multiRemove(['token', 'user']);

    expect(await AsyncStorage.getItem('token')).toBeNull();
    expect(await AsyncStorage.getItem('user')).toBeNull();
  });

  // ─── TC-F-AS-09 ─────────────────────────────────────────────────────────────
  it('TC-F-AS-09: getAllKeys mengembalikan semua key yang tersimpan', async () => {
    await AsyncStorage.setItem('token', 'jwt.token');
    await AsyncStorage.setItem('user', JSON.stringify({ nim: '123' }));

    const keys = await AsyncStorage.getAllKeys();
    expect(keys).toContain('token');
    expect(keys).toContain('user');
  });

  // ─── TC-F-AS-10 ─────────────────────────────────────────────────────────────
  it('TC-F-AS-10: fungsi login() di api.js menyimpan token ke AsyncStorage', async () => {
    global.fetch = jest.fn().mockResolvedValueOnce({
      json: () => Promise.resolve({
        success: true,
        data: {
          token: 'eyJ.token.dari.server',
          mahasiswa: { nim: '21120122140107' },
        },
      }),
    });

    const { login } = require('../../services/api');
    await login('21120122140107', 'Demo1234!');

    expect(await AsyncStorage.getItem('token')).toBe('eyJ.token.dari.server');
  });

  // ─── TC-F-AS-11 ─────────────────────────────────────────────────────────────
  it('TC-F-AS-11: fungsi logout() di api.js menghapus token dan user dari AsyncStorage', async () => {
    await AsyncStorage.setItem('token', 'existing.token');
    await AsyncStorage.setItem('user', JSON.stringify({ nim: '21120122140107' }));

    global.fetch = jest.fn().mockResolvedValueOnce({
      json: () => Promise.resolve({ success: true }),
    });

    const { logout } = require('../../services/api');
    await logout();

    expect(await AsyncStorage.getItem('token')).toBeNull();
    expect(await AsyncStorage.getItem('user')).toBeNull();
  });

  // ─── TC-F-AS-12 ─────────────────────────────────────────────────────────────
  it('TC-F-AS-12: token tersimpan persisten dan bisa dibaca pada request berikutnya', async () => {
    // Simulasikan: login → token tersimpan → request berikutnya pakai token
    await AsyncStorage.setItem('token', 'persisted.token');

    global.fetch = jest.fn().mockResolvedValueOnce({
      json: () => Promise.resolve({ success: true, data: [] }),
    });

    const { getRekamMedis } = require('../../services/api');
    await getRekamMedis();

    const callHeaders = global.fetch.mock.calls[0][1].headers;
    expect(callHeaders['Authorization']).toBe('Bearer persisted.token');
  });
});
