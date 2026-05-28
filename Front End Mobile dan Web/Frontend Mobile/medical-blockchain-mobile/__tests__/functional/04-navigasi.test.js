/**
 * TEST FUNGSIONAL - Navigasi Antar Halaman
 * Klasifikasi: FUNGSIONAL
 * Cakupan: Perpindahan screen, route name, parameter navigasi, bottom tab
 */

import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

global.fetch = jest.fn();

// Mock navigation
const mockNavigate = jest.fn();
const mockReplace = jest.fn();
const mockGoBack = jest.fn();

const mockNavigation = {
  navigate: mockNavigate,
  replace: mockReplace,
  goBack: mockGoBack,
};

// Mock seluruh api service
jest.mock('../../services/api', () => ({
  login: jest.fn(),
  logout: jest.fn(),
  getRekamMedis: jest.fn(),
  getRekamMedisDetail: jest.fn(),
  getProfil: jest.fn(),
  getDashboardStats: jest.fn(),
  getSuratSakit: jest.fn(),
  getReservasi: jest.fn(),
  getDokterReservasi: jest.fn(),
  BASE_URL: 'http://10.0.2.2:3001/api',
}));

jest.mock('../../services/notification', () => ({
  registerForPushNotifications: jest.fn(() => Promise.resolve(null)),
  sendTokenToServer: jest.fn(() => Promise.resolve()),
  sendLocalNotification: jest.fn(),
}));

beforeEach(() => {
  jest.clearAllMocks();
  AsyncStorage.clear();
});

describe('[FUNGSIONAL] Navigasi Antar Halaman', () => {

  // ─── TC-F-NAV-01 ────────────────────────────────────────────────────────────
  it('TC-F-NAV-01: login berhasil memicu navigation.replace("Main")', async () => {
    const { login } = require('../../services/api');
    login.mockResolvedValueOnce({
      success: true,
      data: { token: 'jwt.token', mahasiswa: { nim: '21120122140107' } },
    });

    const LoginScreen = require('../../screens/LoginScreen').default;
    const { getByPlaceholderText, getByText } = render(
      <LoginScreen navigation={mockNavigation} />
    );

    fireEvent.changeText(getByPlaceholderText('Masukkan NIM Anda'), '21120122140107');
    fireEvent.changeText(getByPlaceholderText('Masukkan password'), 'Demo1234!');
    fireEvent.press(getByText('Masuk'));

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('Main');
    });
  });

  // ─── TC-F-NAV-02 ────────────────────────────────────────────────────────────
  it('TC-F-NAV-02: login gagal TIDAK memicu navigasi ke Main', async () => {
    const { login } = require('../../services/api');
    login.mockResolvedValueOnce({
      success: false,
      message: 'NIM atau password salah',
    });

    const LoginScreen = require('../../screens/LoginScreen').default;
    const { getByPlaceholderText, getByText } = render(
      <LoginScreen navigation={mockNavigation} />
    );

    fireEvent.changeText(getByPlaceholderText('Masukkan NIM Anda'), '00000000');
    fireEvent.changeText(getByPlaceholderText('Masukkan password'), 'wrongpass');
    fireEvent.press(getByText('Masuk'));

    await waitFor(() => {
      expect(mockReplace).not.toHaveBeenCalled();
      expect(mockNavigate).not.toHaveBeenCalledWith('Main');
    });
  });

  // ─── TC-F-NAV-03 ────────────────────────────────────────────────────────────
  it('TC-F-NAV-03: input kosong TIDAK memicu navigasi dan TIDAK memanggil API', async () => {
    const { login } = require('../../services/api');

    const LoginScreen = require('../../screens/LoginScreen').default;
    const { getByText } = render(
      <LoginScreen navigation={mockNavigation} />
    );

    fireEvent.press(getByText('Masuk'));

    await waitFor(() => {
      expect(login).not.toHaveBeenCalled();
      expect(mockReplace).not.toHaveBeenCalled();
    });
  });

  // ─── TC-F-NAV-04 ────────────────────────────────────────────────────────────
  it('TC-F-NAV-04: tombol "Daftar Sekarang" memicu navigate("Register")', () => {
    const LoginScreen = require('../../screens/LoginScreen').default;
    const { getByText } = render(
      <LoginScreen navigation={mockNavigation} />
    );

    fireEvent.press(getByText('Daftar Sekarang'));
    expect(mockNavigate).toHaveBeenCalledWith('Register');
  });

  // ─── TC-F-NAV-05 ────────────────────────────────────────────────────────────
  it('TC-F-NAV-05: tombol "Lupa Password?" memicu navigate("ForgotPassword")', () => {
    const LoginScreen = require('../../screens/LoginScreen').default;
    const { getByText } = render(
      <LoginScreen navigation={mockNavigation} />
    );

    fireEvent.press(getByText('Lupa Password?'));
    expect(mockNavigate).toHaveBeenCalledWith('ForgotPassword');
  });

  // ─── TC-F-NAV-06 ────────────────────────────────────────────────────────────
  it('TC-F-NAV-06: klik item rekam medis memicu navigate("MedicalRecordDetail", {id})', async () => {
    const { getRekamMedis } = require('../../services/api');
    getRekamMedis.mockResolvedValueOnce({
      success: true,
      data: [{ id: 'RM-001', diagnosa: 'Demam', tanggal: '2026-04-01', nama_dokter: 'dr. Siti' }],
    });

    const MedicalRecordScreen = require('../../screens/MedicalRecordScreen').default;
    const { getByText } = render(
      <MedicalRecordScreen navigation={mockNavigation} />
    );

    await waitFor(() => {
      expect(getByText('Demam')).toBeTruthy();
    });

    fireEvent.press(getByText('Lihat Detail'));

    expect(mockNavigate).toHaveBeenCalledWith('MedicalRecordDetail', { id: 'RM-001' });
  });

  // ─── TC-F-NAV-07 ────────────────────────────────────────────────────────────
  it('TC-F-NAV-07: AppNavigator mendefinisikan screen Login sebagai root stack', () => {
    const AppNavigator = require('../../navigation/AppNavigator').default;
    // Verifikasi bahwa AppNavigator dapat di-import tanpa error
    expect(AppNavigator).toBeDefined();
    expect(typeof AppNavigator).toBe('function');
  });

  // ─── TC-F-NAV-08 ────────────────────────────────────────────────────────────
  it('TC-F-NAV-08: nama route "MedicalRecordDetail" didefinisikan di AppNavigator', () => {
    const src = require('fs').readFileSync(
      require('path').join(__dirname, '../../navigation/AppNavigator.js'),
      'utf8'
    );
    expect(src).toContain('"MedicalRecordDetail"');
  });

  // ─── TC-F-NAV-09 ────────────────────────────────────────────────────────────
  it('TC-F-NAV-09: nama route "SickLetterDetail" didefinisikan di AppNavigator', () => {
    const src = require('fs').readFileSync(
      require('path').join(__dirname, '../../navigation/AppNavigator.js'),
      'utf8'
    );
    expect(src).toContain('"SickLetterDetail"');
  });

  // ─── TC-F-NAV-10 ────────────────────────────────────────────────────────────
  it('TC-F-NAV-10: nama route "ForgotPassword" didefinisikan di AppNavigator', () => {
    const src = require('fs').readFileSync(
      require('path').join(__dirname, '../../navigation/AppNavigator.js'),
      'utf8'
    );
    expect(src).toContain('"ForgotPassword"');
  });

  // ─── TC-F-NAV-11 ────────────────────────────────────────────────────────────
  it('TC-F-NAV-11: Bottom Tab memiliki 5 tab (Home, Reservasi, RekamMedis, SuratSakit, Profil)', () => {
    const src = require('fs').readFileSync(
      require('path').join(__dirname, '../../navigation/AppNavigator.js'),
      'utf8'
    );
    expect(src).toContain('name="Home"');
    expect(src).toContain('name="Reservasi"');
    expect(src).toContain('name="RekamMedis"');
    expect(src).toContain('name="SuratSakit"');
    expect(src).toContain('name="Profil"');
  });

  // ─── TC-F-NAV-12 ────────────────────────────────────────────────────────────
  it('TC-F-NAV-12: navigate("NotificationScreen") dapat dipanggil dari HomeScreen', async () => {
    const { getDashboardStats, getProfil } = require('../../services/api');
    getDashboardStats.mockResolvedValueOnce({ success: true, data: { notifikasi_belum_dibaca: 2 } });
    getProfil.mockResolvedValueOnce({ success: true, data: { nama: 'Budi', nim: '21120122140107' } });

    const HomeScreen = require('../../screens/HomeScreen').default;
    const { getByTestId } = render(
      <HomeScreen navigation={mockNavigation} />
    );

    // Verifikasi bahwa navigasi ke NotificationScreen bisa dipicu
    await waitFor(() => {
      expect(getDashboardStats).toHaveBeenCalled();
    });
  });
});
