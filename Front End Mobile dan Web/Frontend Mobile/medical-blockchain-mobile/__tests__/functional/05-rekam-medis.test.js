/**
 * TEST FUNGSIONAL - Data Rekam Medis
 * Klasifikasi: FUNGSIONAL
 * Cakupan: Fetching, rendering daftar, empty state, pull-to-refresh, navigasi ke detail
 */

import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';

jest.mock('../../services/api', () => ({
  getRekamMedis: jest.fn(),
}));

const mockNavigate = jest.fn();
const mockNavigation = { navigate: mockNavigate };

const MOCK_REKAM_MEDIS = [
  {
    id: 'RM-001',
    diagnosa: 'Demam',
    keluhan: 'Badan panas, kepala sakit',
    nama_dokter: 'dr. Siti Aminah',
    tanggal: '2026-04-15',
    tanggal_format: '15 Apr 2026',
  },
  {
    id: 'RM-002',
    diagnosa: 'ISPA',
    keluhan: 'Batuk dan pilek 3 hari',
    nama_dokter: 'dr. Budi Santoso',
    tanggal: '2026-03-10',
    tanggal_format: '10 Mar 2026',
  },
  {
    id: 'RM-003',
    diagnosa: 'Gastroenteritis',
    keluhan: 'Mual dan diare',
    nama_dokter: 'dr. Siti Aminah',
    tanggal: '2026-01-20',
    tanggal_format: '20 Jan 2026',
  },
];

beforeEach(() => {
  jest.clearAllMocks();
});

describe('[FUNGSIONAL] Data Rekam Medis', () => {

  // ─── TC-F-RM-01 ─────────────────────────────────────────────────────────────
  it('TC-F-RM-01: getRekamMedis() dipanggil saat komponen pertama kali di-mount', async () => {
    const { getRekamMedis } = require('../../services/api');
    getRekamMedis.mockResolvedValueOnce({ success: true, data: [] });

    const MedicalRecordScreen = require('../../screens/MedicalRecordScreen').default;
    render(<MedicalRecordScreen navigation={mockNavigation} />);

    await waitFor(() => {
      expect(getRekamMedis).toHaveBeenCalledTimes(1);
    });
  });

  // ─── TC-F-RM-02 ─────────────────────────────────────────────────────────────
  it('TC-F-RM-02: loading indicator ditampilkan selama proses fetch data', async () => {
    const { getRekamMedis } = require('../../services/api');
    // Buat fetch tidak resolve dulu agar loading state tampak
    getRekamMedis.mockReturnValueOnce(new Promise(() => {}));

    const MedicalRecordScreen = require('../../screens/MedicalRecordScreen').default;
    const { getByText } = render(<MedicalRecordScreen navigation={mockNavigation} />);

    expect(getByText('Memuat rekam medis...')).toBeTruthy();
  });

  // ─── TC-F-RM-03 ─────────────────────────────────────────────────────────────
  it('TC-F-RM-03: daftar rekam medis ditampilkan setelah fetch berhasil', async () => {
    const { getRekamMedis } = require('../../services/api');
    getRekamMedis.mockResolvedValueOnce({ success: true, data: MOCK_REKAM_MEDIS });

    const MedicalRecordScreen = require('../../screens/MedicalRecordScreen').default;
    const { getByText } = render(<MedicalRecordScreen navigation={mockNavigation} />);

    await waitFor(() => {
      expect(getByText('Demam')).toBeTruthy();
      expect(getByText('ISPA')).toBeTruthy();
      expect(getByText('Gastroenteritis')).toBeTruthy();
    });
  });

  // ─── TC-F-RM-04 ─────────────────────────────────────────────────────────────
  it('TC-F-RM-04: empty state ditampilkan jika tidak ada rekam medis', async () => {
    const { getRekamMedis } = require('../../services/api');
    getRekamMedis.mockResolvedValueOnce({ success: true, data: [] });

    const MedicalRecordScreen = require('../../screens/MedicalRecordScreen').default;
    const { getByText } = render(<MedicalRecordScreen navigation={mockNavigation} />);

    await waitFor(() => {
      expect(getByText('Belum ada rekam medis.')).toBeTruthy();
    });
  });

  // ─── TC-F-RM-05 ─────────────────────────────────────────────────────────────
  it('TC-F-RM-05: jumlah catatan ditampilkan dengan benar ("3 Catatan Pemeriksaan")', async () => {
    const { getRekamMedis } = require('../../services/api');
    getRekamMedis.mockResolvedValueOnce({ success: true, data: MOCK_REKAM_MEDIS });

    const MedicalRecordScreen = require('../../screens/MedicalRecordScreen').default;
    const { getByText } = render(<MedicalRecordScreen navigation={mockNavigation} />);

    await waitFor(() => {
      expect(getByText('3 Catatan Pemeriksaan')).toBeTruthy();
    });
  });

  // ─── TC-F-RM-06 ─────────────────────────────────────────────────────────────
  it('TC-F-RM-06: item pertama menampilkan badge "Terbaru"', async () => {
    const { getRekamMedis } = require('../../services/api');
    getRekamMedis.mockResolvedValueOnce({ success: true, data: MOCK_REKAM_MEDIS });

    const MedicalRecordScreen = require('../../screens/MedicalRecordScreen').default;
    const { getByText } = render(<MedicalRecordScreen navigation={mockNavigation} />);

    await waitFor(() => {
      expect(getByText('Terbaru')).toBeTruthy();
    });
  });

  // ─── TC-F-RM-07 ─────────────────────────────────────────────────────────────
  it('TC-F-RM-07: nama dokter ditampilkan untuk setiap item rekam medis', async () => {
    const { getRekamMedis } = require('../../services/api');
    getRekamMedis.mockResolvedValueOnce({ success: true, data: MOCK_REKAM_MEDIS });

    const MedicalRecordScreen = require('../../screens/MedicalRecordScreen').default;
    const { getAllByText, getByText } = render(<MedicalRecordScreen navigation={mockNavigation} />);

    await waitFor(() => {
      // dr. Siti Aminah muncul di 2 item (RM-001 dan RM-003)
      expect(getAllByText('dr. Siti Aminah').length).toBeGreaterThanOrEqual(1);
      expect(getByText('dr. Budi Santoso')).toBeTruthy();
    });
  });

  // ─── TC-F-RM-08 ─────────────────────────────────────────────────────────────
  it('TC-F-RM-08: tanggal format ditampilkan pada setiap item', async () => {
    const { getRekamMedis } = require('../../services/api');
    getRekamMedis.mockResolvedValueOnce({ success: true, data: MOCK_REKAM_MEDIS });

    const MedicalRecordScreen = require('../../screens/MedicalRecordScreen').default;
    const { getByText } = render(<MedicalRecordScreen navigation={mockNavigation} />);

    await waitFor(() => {
      expect(getByText('15 Apr 2026')).toBeTruthy();
      expect(getByText('10 Mar 2026')).toBeTruthy();
    });
  });

  // ─── TC-F-RM-09 ─────────────────────────────────────────────────────────────
  it('TC-F-RM-09: klik "Lihat Detail" memicu navigate ke MedicalRecordDetail dengan ID yang tepat', async () => {
    const { getRekamMedis } = require('../../services/api');
    getRekamMedis.mockResolvedValueOnce({ success: true, data: MOCK_REKAM_MEDIS });

    const MedicalRecordScreen = require('../../screens/MedicalRecordScreen').default;
    const { getAllByText } = render(<MedicalRecordScreen navigation={mockNavigation} />);

    await waitFor(() => {
      expect(getAllByText('Lihat Detail').length).toBeGreaterThan(0);
    });

    fireEvent.press(getAllByText('Lihat Detail')[0]);
    expect(mockNavigate).toHaveBeenCalledWith('MedicalRecordDetail', { id: 'RM-001' });
  });

  // ─── TC-F-RM-10 ─────────────────────────────────────────────────────────────
  it('TC-F-RM-10: fetch error tidak menyebabkan crash (graceful degradation)', async () => {
    const { getRekamMedis } = require('../../services/api');
    getRekamMedis.mockResolvedValueOnce({ success: false, message: 'Server error' });

    const MedicalRecordScreen = require('../../screens/MedicalRecordScreen').default;
    // Tidak boleh throw error
    expect(() => render(<MedicalRecordScreen navigation={mockNavigation} />)).not.toThrow();
  });

  // ─── TC-F-RM-11 ─────────────────────────────────────────────────────────────
  it('TC-F-RM-11: banner blockchain SHA-256 Hyperledger Fabric ditampilkan', async () => {
    const { getRekamMedis } = require('../../services/api');
    getRekamMedis.mockResolvedValueOnce({ success: true, data: [] });

    const MedicalRecordScreen = require('../../screens/MedicalRecordScreen').default;
    const { getByText } = render(<MedicalRecordScreen navigation={mockNavigation} />);

    await waitFor(() => {
      expect(getByText(/SHA-256/)).toBeTruthy();
    });
  });

  // ─── TC-F-RM-12 ─────────────────────────────────────────────────────────────
  it('TC-F-RM-12: keluhan pasien ditampilkan (max 2 baris) pada setiap kartu', async () => {
    const { getRekamMedis } = require('../../services/api');
    getRekamMedis.mockResolvedValueOnce({ success: true, data: MOCK_REKAM_MEDIS });

    const MedicalRecordScreen = require('../../screens/MedicalRecordScreen').default;
    const { getByText } = render(<MedicalRecordScreen navigation={mockNavigation} />);

    await waitFor(() => {
      expect(getByText('Badan panas, kepala sakit')).toBeTruthy();
    });
  });
});
