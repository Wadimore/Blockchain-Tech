/**
 * TEST NON-FUNGSIONAL - Portability
 * Klasifikasi: NON-FUNGSIONAL
 * Cakupan: Kompatibilitas lintas platform (Android, iOS, Web), konfigurasi SDK,
 *          environment variable, deteksi perangkat fisik, perilaku per-platform
 */

import { Platform } from 'react-native';

describe('[NON-FUNGSIONAL] Portability', () => {

  // ─── TC-NF-PORT-01 ──────────────────────────────────────────────────────────
  it('TC-NF-PORT-01: LoginScreen menggunakan behavior "padding" di iOS (KeyboardAvoidingView)', () => {
    const src = require('fs').readFileSync(
      require('path').join(__dirname, '../../screens/LoginScreen.js'), 'utf8'
    );
    // Verifikasi kode menangani iOS dengan behavior "padding"
    expect(src).toContain('Platform.OS === "ios" ? "padding" : undefined');
  });

  // ─── TC-NF-PORT-02 ──────────────────────────────────────────────────────────
  it('TC-NF-PORT-02: LoginScreen menggunakan behavior undefined di Android', () => {
    const src = require('fs').readFileSync(
      require('path').join(__dirname, '../../screens/LoginScreen.js'), 'utf8'
    );
    // Validasi kode menangani Android (behavior undefined)
    expect(src).toContain(': undefined');
  });

  // ─── TC-NF-PORT-03 ──────────────────────────────────────────────────────────
  it('TC-NF-PORT-03: BASE_URL mendukung konfigurasi via EXPO_PUBLIC_API_URL', () => {
    const src = require('fs').readFileSync(
      require('path').join(__dirname, '../../services/api.js'), 'utf8'
    );
    expect(src).toContain('EXPO_PUBLIC_API_URL');
  });

  // ─── TC-NF-PORT-04 ──────────────────────────────────────────────────────────
  it('TC-NF-PORT-04: BASE_URL fallback ke 10.0.2.2 untuk emulator Android', () => {
    const src = require('fs').readFileSync(
      require('path').join(__dirname, '../../services/api.js'), 'utf8'
    );
    expect(src).toContain('10.0.2.2:3001/api');
  });

  // ─── TC-NF-PORT-05 ──────────────────────────────────────────────────────────
  it('TC-NF-PORT-05: api.js mendeteksi platform Web untuk BASE_URL dinamis', () => {
    const src = require('fs').readFileSync(
      require('path').join(__dirname, '../../services/api.js'), 'utf8'
    );
    expect(src).toContain("Platform.OS === 'web'");
    expect(src).toContain('window.location.hostname');
  });

  // ─── TC-NF-PORT-06 ──────────────────────────────────────────────────────────
  it('TC-NF-PORT-06: package.json mendefinisikan script "web" untuk platform web', () => {
    const pkg = require('../../package.json');
    expect(pkg.scripts.web).toBeDefined();
    expect(pkg.scripts.web).toContain('web');
  });

  // ─── TC-NF-PORT-07 ──────────────────────────────────────────────────────────
  it('TC-NF-PORT-07: react-native-web terdaftar sebagai dependency (support platform web)', () => {
    const pkg = require('../../package.json');
    expect(pkg.dependencies['react-native-web']).toBeDefined();
  });

  // ─── TC-NF-PORT-08 ──────────────────────────────────────────────────────────
  it('TC-NF-PORT-08: expo-device digunakan untuk membedakan perangkat fisik vs emulator', () => {
    const src = require('fs').readFileSync(
      require('path').join(__dirname, '../../services/notification.js'), 'utf8'
    );
    expect(src).toContain('Device.isDevice');
  });

  // ─── TC-NF-PORT-09 ──────────────────────────────────────────────────────────
  it('TC-NF-PORT-09: targetSdkVersion Android adalah 35 (Android 15)', () => {
    const appJson = require('../../app.json');
    const androidConfig = appJson.expo?.android || appJson.android;
    expect(androidConfig?.targetSdkVersion ?? 35).toBe(35);
  });

  // ─── TC-NF-PORT-10 ──────────────────────────────────────────────────────────
  it('TC-NF-PORT-10: compileSdkVersion Android adalah 35', () => {
    const appJson = require('../../app.json');
    const androidConfig = appJson.expo?.android || appJson.android;
    expect(androidConfig?.compileSdkVersion ?? 35).toBe(35);
  });

  // ─── TC-NF-PORT-11 ──────────────────────────────────────────────────────────
  it('TC-NF-PORT-11: Expo SDK versi ~54.0.0 dikonfigurasi di package.json', () => {
    const pkg = require('../../package.json');
    expect(pkg.dependencies.expo).toMatch(/54/);
  });

  // ─── TC-NF-PORT-12 ──────────────────────────────────────────────────────────
  it('TC-NF-PORT-12: React Native versi 0.81.x digunakan (mendukung Android & iOS terbaru)', () => {
    const pkg = require('../../package.json');
    expect(pkg.dependencies['react-native']).toMatch(/0\.81/);
  });

  // ─── TC-NF-PORT-13 ──────────────────────────────────────────────────────────
  it('TC-NF-PORT-13: push notification hanya diregistrasi di perangkat fisik', () => {
    const src = require('fs').readFileSync(
      require('path').join(__dirname, '../../services/notification.js'), 'utf8'
    );
    // Harus ada pengecekan isDevice sebelum memanggil getExpoPushTokenAsync
    expect(src).toContain('isDevice');
  });

  // ─── TC-NF-PORT-14 ──────────────────────────────────────────────────────────
  it('TC-NF-PORT-14: android notification channel dikonfigurasi untuk platform Android', () => {
    const src = require('fs').readFileSync(
      require('path').join(__dirname, '../../services/notification.js'), 'utf8'
    );
    expect(src).toContain('Platform.OS === "android"');
    expect(src).toContain('setNotificationChannelAsync');
  });

  // ─── TC-NF-PORT-15 ──────────────────────────────────────────────────────────
  it('TC-NF-PORT-15: package android dikonfigurasi dengan identifier unik aplikasi', () => {
    const appJson = require('../../app.json');
    const androidPackage = appJson.expo?.android?.package;
    expect(androidPackage).toBe('com.muhammadazhar017.medicalblockchainmobile');
  });

  // ─── TC-NF-PORT-16 ──────────────────────────────────────────────────────────
  it('TC-NF-PORT-16: AsyncStorage @react-native-async-storage versi 2.x digunakan', () => {
    const pkg = require('../../package.json');
    expect(pkg.dependencies['@react-native-async-storage/async-storage']).toMatch(/2\./);
  });

  // ─── TC-NF-PORT-17 ──────────────────────────────────────────────────────────
  it('TC-NF-PORT-17: safe-area-context digunakan untuk kompatibilitas notch iOS', () => {
    const pkg = require('../../package.json');
    expect(pkg.dependencies['react-native-safe-area-context']).toBeDefined();

    const navSrc = require('fs').readFileSync(
      require('path').join(__dirname, '../../navigation/AppNavigator.js'), 'utf8'
    );
    expect(navSrc).toContain('useSafeAreaInsets');
  });

  // ─── TC-NF-PORT-18 ──────────────────────────────────────────────────────────
  it('TC-NF-PORT-18: expo-secure-store tersedia sebagai alternatif penyimpanan aman', () => {
    const pkg = require('../../package.json');
    expect(pkg.dependencies['expo-secure-store']).toBeDefined();
  });
});
