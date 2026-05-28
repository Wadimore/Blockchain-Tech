/**
 * TEST NON-FUNGSIONAL - Response Time
 * Klasifikasi: NON-FUNGSIONAL
 * Cakupan: waktu muat screen utama, render QR Code SKS,
 *          submit reservasi, dan verifikasi OTP lupa password.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { Alert, Image, TextInput } from 'react-native';

global.fetch = jest.fn();

jest.mock('../../services/api', () => ({
  BASE_URL: 'http://10.0.2.2:3001/api',
  login: jest.fn(),
  getDashboardStats: jest.fn(),
  getProfil: jest.fn(),
  getRekamMedis: jest.fn(),
  getSuratSakit: jest.fn(),
  getReservasi: jest.fn(),
  getDokterReservasi: jest.fn(),
  buatReservasi: jest.fn(),
  requestOTP: jest.fn(),
  verifyOTP: jest.fn(),
  resetPassword: jest.fn(),
}));

jest.mock('../../services/notification', () => ({
  registerForPushNotifications: jest.fn(() => Promise.resolve(null)),
  sendTokenToServer: jest.fn(() => Promise.resolve()),
  sendLocalNotification: jest.fn(() => Promise.resolve()),
}));

const MOCK_API_DELAY_MS = 25;
const RESPONSE_LIMIT_MS = {
  loginLoad: 300,
  dashboardLoad: 1000,
  medicalRecordListLoad: 1000,
  sickLetterListLoad: 1000,
  sickLetterQrRender: 1500,
  reservationSubmit: 1500,
  otpVerification: 1500,
};

const mockNavigation = {
  navigate: jest.fn(),
  replace: jest.fn(),
  goBack: jest.fn(),
};

const responseTimeResults = [];

const now = () => (
  global.performance?.now ? global.performance.now() : Date.now()
);

const delayedValue = (value, delayMs = MOCK_API_DELAY_MS) => (
  new Promise(resolve => setTimeout(() => resolve(value), delayMs))
);

const measureResponseTime = async (label, limitMs, action) => {
  const startedAt = now();
  await action();
  const durationMs = now() - startedAt;

  responseTimeResults.push({ label, durationMs, limitMs });
  expect(durationMs).toBeLessThanOrEqual(limitMs);
};

const firstSelectableReservationDate = () => {
  const today = new Date();
  for (let i = 1; i <= 7; i += 1) {
    const date = new Date(today);
    date.setDate(today.getDate() + i);
    if (date.getDay() !== 0) return String(date.getDate());
  }
  return null;
};

const mockFetchResponse = (body, delayMs = MOCK_API_DELAY_MS, ok = true) => (
  delayedValue({
    ok,
    json: () => Promise.resolve(body),
  }, delayMs)
);

beforeEach(async () => {
  jest.clearAllMocks();
  global.fetch.mockReset();
  await AsyncStorage.clear();
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

afterAll(() => {
  console.log('\n[NON-FUNGSIONAL] Hasil uji response time:');
  responseTimeResults.forEach(({ label, durationMs, limitMs }) => {
    console.log(`- ${label}: ${durationMs.toFixed(2)} ms (batas ${limitMs} ms)`);
  });
});

describe('[NON-FUNGSIONAL] Response Time', () => {
  it('TC-NF-RT-01: Waktu Muat Halaman Login <= 300 ms', async () => {
    const LoginScreen = require('../../screens/LoginScreen').default;

    await measureResponseTime('Waktu Muat Halaman Login', RESPONSE_LIMIT_MS.loginLoad, async () => {
      const { getByText } = render(<LoginScreen navigation={mockNavigation} />);
      expect(getByText('Masuk ke Akun Anda')).toBeTruthy();
      expect(getByText('MedChain UNDIP')).toBeTruthy();
    });
  });

  it('TC-NF-RT-02: Waktu Muat Dashboard Beranda <= 1000 ms', async () => {
    const { getDashboardStats, getProfil } = require('../../services/api');
    getDashboardStats.mockImplementationOnce(() => delayedValue({
      success: true,
      data: {
        total_rekam_medis: 3,
        total_sks: 2,
        sks_terverifikasi: 1,
        sks_pending: 1,
        reservasi_aktif: 1,
        notifikasi_belum_dibaca: 2,
        kunjungan_terakhir: '15 April 2026',
      },
    }));
    getProfil.mockImplementationOnce(() => delayedValue({
      success: true,
      data: {
        name: 'Budi Santoso',
        nim: '21120122140107',
        jurusan: 'Teknik Komputer',
      },
    }));

    const HomeScreen = require('../../screens/HomeScreen').default;

    await measureResponseTime('Waktu Muat Dashboard Beranda', RESPONSE_LIMIT_MS.dashboardLoad, async () => {
      const { getByText } = render(<HomeScreen navigation={mockNavigation} />);
      await waitFor(() => {
        expect(getByText('Menu Utama')).toBeTruthy();
        expect(getByText('Budi Santoso')).toBeTruthy();
      });
    });
  });

  it('TC-NF-RT-03: Waktu Muat Daftar Rekam Medis <= 1000 ms', async () => {
    const { getRekamMedis } = require('../../services/api');
    getRekamMedis.mockImplementationOnce(() => delayedValue({
      success: true,
      data: [
        {
          id: 'RM-001',
          diagnosa: 'Demam',
          keluhan: 'Badan panas',
          nama_dokter: 'dr. Siti Aminah',
          tanggal_format: '15 Apr 2026',
        },
      ],
    }));

    const MedicalRecordScreen = require('../../screens/MedicalRecordScreen').default;

    await measureResponseTime('Waktu Muat Daftar Rekam Medis', RESPONSE_LIMIT_MS.medicalRecordListLoad, async () => {
      const { getByText } = render(<MedicalRecordScreen navigation={mockNavigation} />);
      await waitFor(() => {
        expect(getByText('1 Catatan Pemeriksaan')).toBeTruthy();
        expect(getByText('Demam')).toBeTruthy();
      });
    });
  });

  it('TC-NF-RT-04: Waktu Muat Daftar SKS <= 1000 ms', async () => {
    const { getSuratSakit } = require('../../services/api');
    getSuratSakit.mockImplementationOnce(() => delayedValue({
      success: true,
      data: [
        {
          id: 'SKS-001',
          diagnosa: 'Influenza',
          status: 'terverifikasi',
          tanggal_mulai: '2026-04-15',
          tanggal_selesai: '2026-04-17',
          tanggal_mulai_format: '15 Apr 2026',
          tanggal_selesai_format: '17 Apr 2026',
          nama_dokter: 'dr. Siti Aminah',
        },
      ],
    }));

    const SickLetterScreen = require('../../screens/SickLetterScreen').default;

    await measureResponseTime('Waktu Muat Daftar SKS', RESPONSE_LIMIT_MS.sickLetterListLoad, async () => {
      const { getByText } = render(<SickLetterScreen navigation={mockNavigation} />);
      await waitFor(() => {
        expect(getByText('1 Surat Keterangan Sakit')).toBeTruthy();
        expect(getByText('Influenza')).toBeTruthy();
      });
    });
  });

  it('TC-NF-RT-05: Waktu Render QR Code SKS <= 1500 ms', async () => {
    await AsyncStorage.setItem('token', 'test.token');

    global.fetch
      .mockImplementationOnce(() => mockFetchResponse({
        success: true,
        data: {
          id: 'SKS-001',
          diagnosa: 'Influenza',
          status: 'terverifikasi',
          tanggal_mulai: '2026-04-15',
          tanggal_selesai: '2026-04-17',
          created_at: '2026-04-15',
          nama_dokter: 'dr. Siti Aminah',
          hash_blockchain: '0xabc123',
          blockchain: { valid: true },
        },
      }))
      .mockImplementationOnce(() => mockFetchResponse({
        success: true,
        data: {
          qrcode: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB',
        },
      }));

    const SickLetterDetailScreen = require('../../screens/SickLetterDetailScreen').default;

    await measureResponseTime('Waktu Render QR Code SKS', RESPONSE_LIMIT_MS.sickLetterQrRender, async () => {
      const { getByText, UNSAFE_getByType } = render(
        <SickLetterDetailScreen route={{ params: { id: 'SKS-001' } }} />
      );

      await waitFor(() => {
        expect(getByText('QR Code Verifikasi')).toBeTruthy();
        expect(UNSAFE_getByType(Image).props.source.uri).toContain('data:image/png;base64');
      });
    });
  });

  it('TC-NF-RT-06: Waktu Submit Reservasi <= 1500 ms', async () => {
    const { buatReservasi, getDokterReservasi } = require('../../services/api');
    getDokterReservasi.mockImplementationOnce(() => delayedValue({
      success: true,
      data: [{ id: 1, name: 'dr. Siti Aminah', spesialis: 'Umum' }],
    }));
    buatReservasi.mockImplementationOnce(() => delayedValue({
      success: true,
      data: { nomor_antrian: 'A-001' },
    }));

    const ReservasiScreen = require('../../screens/ReservasiScreen').default;
    const selectedDate = firstSelectableReservationDate();
    const { getByText, getAllByText, getByPlaceholderText } = render(<ReservasiScreen />);

    await waitFor(() => {
      expect(getByText('dr. Siti Aminah')).toBeTruthy();
    });

    fireEvent.press(getByText(selectedDate));
    fireEvent.press(getByText('08:00 - 09:00'));
    fireEvent.press(getByText('Pemeriksaan Umum'));
    fireEvent.changeText(getByPlaceholderText('Ceritakan keluhan Anda secara singkat...'), 'Demam sejak kemarin');

    await measureResponseTime('Waktu Submit Reservasi', RESPONSE_LIMIT_MS.reservationSubmit, async () => {
      const submitButtons = getAllByText('Buat Reservasi');
      fireEvent.press(submitButtons[submitButtons.length - 1]);

      await waitFor(() => {
        expect(Alert.alert).toHaveBeenCalledWith(
          'Reservasi Berhasil!',
          expect.stringContaining('Nomor antrian Anda: A-001'),
          expect.any(Array)
        );
      });
    });
  });

  it('TC-NF-RT-07: Waktu Verifikasi OTP (Lupa Password) <= 1500 ms', async () => {
    const { requestOTP, verifyOTP } = require('../../services/api');
    requestOTP.mockResolvedValueOnce({
      success: true,
      message: 'OTP dikirim',
    });
    verifyOTP.mockImplementationOnce(() => delayedValue({
      success: true,
      data: { reset_token: 'reset-token-123' },
    }));

    const ForgotPasswordScreen = require('../../screens/ForgotPasswordScreen').default;
    const { getByText, getByPlaceholderText, UNSAFE_getAllByType } = render(
      <ForgotPasswordScreen navigation={mockNavigation} />
    );

    fireEvent.changeText(getByPlaceholderText('Email terdaftar'), 'budi@students.undip.ac.id');
    fireEvent.press(getByText('Kirim Kode OTP'));

    await waitFor(() => {
      expect(getByText('Masukkan Kode OTP')).toBeTruthy();
    });

    const otpInputs = UNSAFE_getAllByType(TextInput);
    ['1', '2', '3', '4', '5', '6'].forEach((digit, index) => {
      fireEvent.changeText(otpInputs[index], digit);
    });

    await measureResponseTime('Waktu Verifikasi OTP (Lupa Password)', RESPONSE_LIMIT_MS.otpVerification, async () => {
      fireEvent.press(getByText('Verifikasi OTP'));

      await waitFor(() => {
        expect(getByText('Simpan Password Baru')).toBeTruthy();
        expect(verifyOTP).toHaveBeenCalledWith('budi@students.undip.ac.id', '123456');
      });
    });
  });
});
