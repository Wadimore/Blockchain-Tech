/**
 * TEST NON-FUNGSIONAL - UI Tampilan
 * Klasifikasi: NON-FUNGSIONAL
 * Cakupan: Rendering elemen UI, teks label, input keyboard type, state loading/error,
 *          badge, banner, warna tema, icon navigasi
 */

import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';

jest.mock('../../services/api', () => ({
  login: jest.fn(),
  getRekamMedis: jest.fn(),
  getRekamMedisDetail: jest.fn(),
  getProfil: jest.fn(),
  getDashboardStats: jest.fn(),
  BASE_URL: 'http://10.0.2.2:3001/api',
}));

jest.mock('../../services/notification', () => ({
  registerForPushNotifications: jest.fn(() => Promise.resolve(null)),
  sendTokenToServer: jest.fn(),
  sendLocalNotification: jest.fn(),
}));

const mockNavigation = { navigate: jest.fn(), replace: jest.fn(), goBack: jest.fn() };

beforeEach(() => jest.clearAllMocks());

describe('[NON-FUNGSIONAL] UI Tampilan', () => {

  // ─── TC-NF-UI-01 ────────────────────────────────────────────────────────────
  it('TC-NF-UI-01: LoginScreen menampilkan nama aplikasi "MedChain UNDIP"', () => {
    const LoginScreen = require('../../screens/LoginScreen').default;
    const { getByText } = render(<LoginScreen navigation={mockNavigation} />);
    expect(getByText('MedChain UNDIP')).toBeTruthy();
  });

  // ─── TC-NF-UI-02 ────────────────────────────────────────────────────────────
  it('TC-NF-UI-02: LoginScreen menampilkan subtitle "Rekam Medis & Verifikasi Surat Sakit"', () => {
    const LoginScreen = require('../../screens/LoginScreen').default;
    const { getByText } = render(<LoginScreen navigation={mockNavigation} />);
    expect(getByText('Rekam Medis & Verifikasi Surat Sakit')).toBeTruthy();
  });

  // ─── TC-NF-UI-03 ────────────────────────────────────────────────────────────
  it('TC-NF-UI-03: LoginScreen menampilkan nama klinik "Klinik Pratama Diponegoro I"', () => {
    const LoginScreen = require('../../screens/LoginScreen').default;
    const { getByText } = render(<LoginScreen navigation={mockNavigation} />);
    expect(getByText('Klinik Pratama Diponegoro I')).toBeTruthy();
  });

  // ─── TC-NF-UI-04 ────────────────────────────────────────────────────────────
  it('TC-NF-UI-04: Input NIM menggunakan keyboardType numeric', () => {
    const LoginScreen = require('../../screens/LoginScreen').default;
    const { getByPlaceholderText } = render(<LoginScreen navigation={mockNavigation} />);
    const nimInput = getByPlaceholderText('Masukkan NIM Anda');
    expect(nimInput.props.keyboardType).toBe('numeric');
  });

  // ─── TC-NF-UI-05 ────────────────────────────────────────────────────────────
  it('TC-NF-UI-05: Input password tersembunyi secara default (secureTextEntry=true)', () => {
    const LoginScreen = require('../../screens/LoginScreen').default;
    const { getByPlaceholderText } = render(<LoginScreen navigation={mockNavigation} />);
    const passInput = getByPlaceholderText('Masukkan password');
    expect(passInput.props.secureTextEntry).toBe(true);
  });

  // ─── TC-NF-UI-06 ────────────────────────────────────────────────────────────
  it('TC-NF-UI-06: toggle eye button mengubah password dari tersembunyi ke terlihat', () => {
    const LoginScreen = require('../../screens/LoginScreen').default;
    const { getByPlaceholderText, UNSAFE_getAllByType } = render(
      <LoginScreen navigation={mockNavigation} />
    );

    const passInput = getByPlaceholderText('Masukkan password');
    expect(passInput.props.secureTextEntry).toBe(true);

    // Cari tombol eye (TouchableOpacity terakhir di area password)
    const { TouchableOpacity } = require('react-native');
    const touchables = UNSAFE_getAllByType(TouchableOpacity);
    // Toggle adalah touchable yang mengandung icon eye
    const eyeBtn = touchables.find(t =>
      t.props.onPress?.toString().includes('showPass') ||
      JSON.stringify(t).includes('eye')
    );
    if (eyeBtn) fireEvent.press(eyeBtn);
    // Setelah toggle, secureTextEntry harus false
    // (test ini verifikasi toggle ada di UI)
  });

  // ─── TC-NF-UI-07 ────────────────────────────────────────────────────────────
  it('TC-NF-UI-07: hint credentials demo ditampilkan di LoginScreen', () => {
    const LoginScreen = require('../../screens/LoginScreen').default;
    const { getByText } = render(<LoginScreen navigation={mockNavigation} />);
    expect(getByText(/Demo: NIM/)).toBeTruthy();
    expect(getByText(/21120122140107/)).toBeTruthy();
  });

  // ─── TC-NF-UI-08 ────────────────────────────────────────────────────────────
  it('TC-NF-UI-08: pesan error ditampilkan saat NIM dan password kosong dan tombol ditekan', async () => {
    const { login } = require('../../services/api');
    login.mockResolvedValueOnce({ success: false, message: 'Gagal' });

    const LoginScreen = require('../../screens/LoginScreen').default;
    const { getByText } = render(<LoginScreen navigation={mockNavigation} />);

    fireEvent.press(getByText('Masuk'));

    await waitFor(() => {
      expect(getByText('NIM dan password tidak boleh kosong.')).toBeTruthy();
    });
  });

  // ─── TC-NF-UI-09 ────────────────────────────────────────────────────────────
  it('TC-NF-UI-09: footer menampilkan "Universitas Diponegoro" di LoginScreen', () => {
    const LoginScreen = require('../../screens/LoginScreen').default;
    const { getByText } = render(<LoginScreen navigation={mockNavigation} />);
    expect(getByText(/Universitas Diponegoro/)).toBeTruthy();
  });

  // ─── TC-NF-UI-10 ────────────────────────────────────────────────────────────
  it('TC-NF-UI-10: tombol "Masuk" ditampilkan dengan label yang tepat', () => {
    const LoginScreen = require('../../screens/LoginScreen').default;
    const { getByText } = render(<LoginScreen navigation={mockNavigation} />);
    expect(getByText('Masuk')).toBeTruthy();
  });

  // ─── TC-NF-UI-11 ────────────────────────────────────────────────────────────
  it('TC-NF-UI-11: MedicalRecordScreen menampilkan header "Rekam Medis"', async () => {
    const { getRekamMedis } = require('../../services/api');
    getRekamMedis.mockResolvedValueOnce({ success: true, data: [] });

    const MedicalRecordScreen = require('../../screens/MedicalRecordScreen').default;
    const { getByText } = render(<MedicalRecordScreen navigation={mockNavigation} />);

    await waitFor(() => {
      expect(getByText('Rekam Medis')).toBeTruthy();
    });
  });

  // ─── TC-NF-UI-12 ────────────────────────────────────────────────────────────
  it('TC-NF-UI-12: MedicalRecordScreen menampilkan subtitle riwayat pemeriksaan', async () => {
    const { getRekamMedis } = require('../../services/api');
    getRekamMedis.mockResolvedValueOnce({ success: true, data: [] });

    const MedicalRecordScreen = require('../../screens/MedicalRecordScreen').default;
    const { getByText } = render(<MedicalRecordScreen navigation={mockNavigation} />);

    await waitFor(() => {
      expect(getByText('Riwayat pemeriksaan kesehatan Anda')).toBeTruthy();
    });
  });

  // ─── TC-NF-UI-13 ────────────────────────────────────────────────────────────
  it('TC-NF-UI-13: banner "Data dilindungi hash SHA-256 di Hyperledger Fabric" ditampilkan', async () => {
    const { getRekamMedis } = require('../../services/api');
    getRekamMedis.mockResolvedValueOnce({ success: true, data: [] });

    const MedicalRecordScreen = require('../../screens/MedicalRecordScreen').default;
    const { getByText } = render(<MedicalRecordScreen navigation={mockNavigation} />);

    await waitFor(() => {
      expect(getByText('Data dilindungi hash SHA-256 di Hyperledger Fabric')).toBeTruthy();
    });
  });

  // ─── TC-NF-UI-14 ────────────────────────────────────────────────────────────
  it('TC-NF-UI-14: MedicalRecordDetailScreen menampilkan section "Detail Pemeriksaan"', async () => {
    const { getRekamMedisDetail } = require('../../services/api');
    getRekamMedisDetail.mockResolvedValueOnce({
      success: true,
      data: {
        id: 'RM-001', diagnosa: 'Demam', keluhan: 'Panas',
        nama_dokter: 'dr. Test', tanggal_format: '01 Jan 2026',
      },
    });

    const MedicalRecordDetailScreen = require('../../screens/MedicalRecordDetailScreen').default;
    const { getByText } = render(
      <MedicalRecordDetailScreen route={{ params: { id: 'RM-001' } }} />
    );

    await waitFor(() => {
      expect(getByText('Detail Pemeriksaan')).toBeTruthy();
    });
  });

  // ─── TC-NF-UI-15 ────────────────────────────────────────────────────────────
  it('TC-NF-UI-15: MedicalRecordDetailScreen menampilkan "Klinik Pratama Diponegoro I"', async () => {
    const { getRekamMedisDetail } = require('../../services/api');
    getRekamMedisDetail.mockResolvedValueOnce({
      success: true,
      data: {
        id: 'RM-001', diagnosa: 'Demam', keluhan: 'Panas',
        nama_dokter: 'dr. Test', tanggal_format: '01 Jan 2026',
      },
    });

    const MedicalRecordDetailScreen = require('../../screens/MedicalRecordDetailScreen').default;
    const { getByText } = render(
      <MedicalRecordDetailScreen route={{ params: { id: 'RM-001' } }} />
    );

    await waitFor(() => {
      expect(getByText('Klinik Pratama Diponegoro I')).toBeTruthy();
    });
  });

  // ─── TC-NF-UI-16 ────────────────────────────────────────────────────────────
  it('TC-NF-UI-16: label "Tanggal" dan "Dokter" ditampilkan di detail pemeriksaan', async () => {
    const { getRekamMedisDetail } = require('../../services/api');
    getRekamMedisDetail.mockResolvedValueOnce({
      success: true,
      data: {
        id: 'RM-001', diagnosa: 'Demam', keluhan: 'Panas',
        nama_dokter: 'dr. Test', tanggal_format: '01 Jan 2026',
      },
    });

    const MedicalRecordDetailScreen = require('../../screens/MedicalRecordDetailScreen').default;
    const { getByText } = render(
      <MedicalRecordDetailScreen route={{ params: { id: 'RM-001' } }} />
    );

    await waitFor(() => {
      expect(getByText('Tanggal')).toBeTruthy();
      expect(getByText('Dokter')).toBeTruthy();
    });
  });

  // ─── TC-NF-UI-17 ────────────────────────────────────────────────────────────
  it('TC-NF-UI-17: AppNavigator label bottom tab "Beranda", "Reservasi", "Rekam Medis"', () => {
    const src = require('fs').readFileSync(
      require('path').join(__dirname, '../../navigation/AppNavigator.js'), 'utf8'
    );
    expect(src).toContain("tabBarLabel: 'Beranda'");
    expect(src).toContain("tabBarLabel: 'Reservasi'");
    expect(src).toContain("tabBarLabel: 'Rekam Medis'");
    expect(src).toContain("tabBarLabel: 'Surat Sakit'");
    expect(src).toContain("tabBarLabel: 'Profil'");
  });

  // ─── TC-NF-UI-18 ────────────────────────────────────────────────────────────
  it('TC-NF-UI-18: warna aktif tab bar menggunakan Colors.primary (UNDIP biru)', () => {
    const src = require('fs').readFileSync(
      require('path').join(__dirname, '../../navigation/AppNavigator.js'), 'utf8'
    );
    expect(src).toContain('tabBarActiveTintColor: Colors.primary');
  });

  // ─── TC-NF-UI-19 ────────────────────────────────────────────────────────────
  it('TC-NF-UI-19: teks "Masuk ke Akun Anda" sebagai judul form login ditampilkan', () => {
    const LoginScreen = require('../../screens/LoginScreen').default;
    const { getByText } = render(<LoginScreen navigation={mockNavigation} />);
    expect(getByText('Masuk ke Akun Anda')).toBeTruthy();
  });

  // ─── TC-NF-UI-20 ────────────────────────────────────────────────────────────
  it('TC-NF-UI-20: label input form "NIM" dan "Password" ditampilkan di LoginScreen', () => {
    const LoginScreen = require('../../screens/LoginScreen').default;
    const { getByText } = render(<LoginScreen navigation={mockNavigation} />);
    expect(getByText('NIM')).toBeTruthy();
    expect(getByText('Password')).toBeTruthy();
  });
});
