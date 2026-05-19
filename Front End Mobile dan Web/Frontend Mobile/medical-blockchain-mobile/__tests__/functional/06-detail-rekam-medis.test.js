/**
 * TEST FUNGSIONAL - Detail Rekam Medis
 * Klasifikasi: FUNGSIONAL
 * Cakupan: Fetching detail, rendering field, status blockchain, data tidak ditemukan
 */

import React from 'react';
import { render, waitFor } from '@testing-library/react-native';

jest.mock('../../services/api', () => ({
  getRekamMedisDetail: jest.fn(),
}));

const MOCK_DETAIL = {
  id: 'RM-001',
  diagnosa: 'Demam Berdarah Dengue (DBD)',
  keluhan: 'Demam tinggi 3 hari, bintik merah di kulit, lemas',
  nama_dokter: 'dr. Siti Aminah, Sp.PD',
  tanggal: '2026-04-15',
  tanggal_format: '15 April 2026',
  tindakan: 'Infus RL, pemantauan trombosit',
  catatan: 'Istirahat total, banyak minum air putih, kontrol 3 hari lagi',
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe('[FUNGSIONAL] Detail Rekam Medis', () => {

  // ─── TC-F-DRM-01 ────────────────────────────────────────────────────────────
  it('TC-F-DRM-01: getRekamMedisDetail() dipanggil dengan ID dari route.params', async () => {
    const { getRekamMedisDetail } = require('../../services/api');
    getRekamMedisDetail.mockResolvedValueOnce({ success: true, data: MOCK_DETAIL });

    const MedicalRecordDetailScreen = require('../../screens/MedicalRecordDetailScreen').default;
    render(<MedicalRecordDetailScreen route={{ params: { id: 'RM-001' } }} />);

    await waitFor(() => {
      expect(getRekamMedisDetail).toHaveBeenCalledWith('RM-001');
    });
  });

  // ─── TC-F-DRM-02 ────────────────────────────────────────────────────────────
  it('TC-F-DRM-02: loading indicator ditampilkan saat fetch detail berlangsung', () => {
    const { getRekamMedisDetail } = require('../../services/api');
    getRekamMedisDetail.mockReturnValueOnce(new Promise(() => {}));

    const MedicalRecordDetailScreen = require('../../screens/MedicalRecordDetailScreen').default;
    const { UNSAFE_getByType } = render(
      <MedicalRecordDetailScreen route={{ params: { id: 'RM-001' } }} />
    );

    const { ActivityIndicator } = require('react-native');
    expect(UNSAFE_getByType(ActivityIndicator)).toBeTruthy();
  });

  // ─── TC-F-DRM-03 ────────────────────────────────────────────────────────────
  it('TC-F-DRM-03: diagnosa ditampilkan setelah data berhasil di-fetch', async () => {
    const { getRekamMedisDetail } = require('../../services/api');
    getRekamMedisDetail.mockResolvedValueOnce({ success: true, data: MOCK_DETAIL });

    const MedicalRecordDetailScreen = require('../../screens/MedicalRecordDetailScreen').default;
    const { getAllByText } = render(
      <MedicalRecordDetailScreen route={{ params: { id: 'RM-001' } }} />
    );

    await waitFor(() => {
      const els = getAllByText('Demam Berdarah Dengue (DBD)');
      expect(els.length).toBeGreaterThan(0);
    });
  });

  // ─── TC-F-DRM-04 ────────────────────────────────────────────────────────────
  it('TC-F-DRM-04: keluhan pasien ditampilkan di section "Keluhan Pasien"', async () => {
    const { getRekamMedisDetail } = require('../../services/api');
    getRekamMedisDetail.mockResolvedValueOnce({ success: true, data: MOCK_DETAIL });

    const MedicalRecordDetailScreen = require('../../screens/MedicalRecordDetailScreen').default;
    const { getByText } = render(
      <MedicalRecordDetailScreen route={{ params: { id: 'RM-001' } }} />
    );

    await waitFor(() => {
      expect(getByText('Demam tinggi 3 hari, bintik merah di kulit, lemas')).toBeTruthy();
      expect(getByText('Keluhan Pasien')).toBeTruthy();
    });
  });

  // ─── TC-F-DRM-05 ────────────────────────────────────────────────────────────
  it('TC-F-DRM-05: nama dokter ditampilkan di baris "Dokter"', async () => {
    const { getRekamMedisDetail } = require('../../services/api');
    getRekamMedisDetail.mockResolvedValueOnce({ success: true, data: MOCK_DETAIL });

    const MedicalRecordDetailScreen = require('../../screens/MedicalRecordDetailScreen').default;
    const { getByText } = render(
      <MedicalRecordDetailScreen route={{ params: { id: 'RM-001' } }} />
    );

    await waitFor(() => {
      expect(getByText('dr. Siti Aminah, Sp.PD')).toBeTruthy();
      expect(getByText('Dokter')).toBeTruthy();
    });
  });

  // ─── TC-F-DRM-06 ────────────────────────────────────────────────────────────
  it('TC-F-DRM-06: tanggal pemeriksaan ditampilkan dalam format yang terbaca', async () => {
    const { getRekamMedisDetail } = require('../../services/api');
    getRekamMedisDetail.mockResolvedValueOnce({ success: true, data: MOCK_DETAIL });

    const MedicalRecordDetailScreen = require('../../screens/MedicalRecordDetailScreen').default;
    const { getAllByText } = render(
      <MedicalRecordDetailScreen route={{ params: { id: 'RM-001' } }} />
    );

    await waitFor(() => {
      const tanggalEls = getAllByText('15 April 2026');
      expect(tanggalEls.length).toBeGreaterThan(0);
    });
  });

  // ─── TC-F-DRM-07 ────────────────────────────────────────────────────────────
  it('TC-F-DRM-07: section "Tindakan Medis" ditampilkan jika data.tindakan ada', async () => {
    const { getRekamMedisDetail } = require('../../services/api');
    getRekamMedisDetail.mockResolvedValueOnce({ success: true, data: MOCK_DETAIL });

    const MedicalRecordDetailScreen = require('../../screens/MedicalRecordDetailScreen').default;
    const { getByText } = render(
      <MedicalRecordDetailScreen route={{ params: { id: 'RM-001' } }} />
    );

    await waitFor(() => {
      expect(getByText('Tindakan Medis')).toBeTruthy();
      expect(getByText('Infus RL, pemantauan trombosit')).toBeTruthy();
    });
  });

  // ─── TC-F-DRM-08 ────────────────────────────────────────────────────────────
  it('TC-F-DRM-08: section "Catatan Dokter" ditampilkan jika data.catatan ada', async () => {
    const { getRekamMedisDetail } = require('../../services/api');
    getRekamMedisDetail.mockResolvedValueOnce({ success: true, data: MOCK_DETAIL });

    const MedicalRecordDetailScreen = require('../../screens/MedicalRecordDetailScreen').default;
    const { getByText } = render(
      <MedicalRecordDetailScreen route={{ params: { id: 'RM-001' } }} />
    );

    await waitFor(() => {
      expect(getByText('Catatan Dokter')).toBeTruthy();
      expect(getByText('Istirahat total, banyak minum air putih, kontrol 3 hari lagi')).toBeTruthy();
    });
  });

  // ─── TC-F-DRM-09 ────────────────────────────────────────────────────────────
  it('TC-F-DRM-09: section "Verifikasi Blockchain" ditampilkan dengan status Valid', async () => {
    const { getRekamMedisDetail } = require('../../services/api');
    getRekamMedisDetail.mockResolvedValueOnce({ success: true, data: MOCK_DETAIL });

    const MedicalRecordDetailScreen = require('../../screens/MedicalRecordDetailScreen').default;
    const { getByText } = render(
      <MedicalRecordDetailScreen route={{ params: { id: 'RM-001' } }} />
    );

    await waitFor(() => {
      expect(getByText('Verifikasi Blockchain')).toBeTruthy();
      expect(getByText('Valid')).toBeTruthy();
      expect(getByText('Hyperledger Fabric Network')).toBeTruthy();
    });
  });

  // ─── TC-F-DRM-10 ────────────────────────────────────────────────────────────
  it('TC-F-DRM-10: ID rekam medis ditampilkan di section blockchain', async () => {
    const { getRekamMedisDetail } = require('../../services/api');
    getRekamMedisDetail.mockResolvedValueOnce({ success: true, data: MOCK_DETAIL });

    const MedicalRecordDetailScreen = require('../../screens/MedicalRecordDetailScreen').default;
    const { getByText } = render(
      <MedicalRecordDetailScreen route={{ params: { id: 'RM-001' } }} />
    );

    await waitFor(() => {
      expect(getByText('RM-001')).toBeTruthy();
      expect(getByText('ID Rekam Medis')).toBeTruthy();
    });
  });

  // ─── TC-F-DRM-11 ────────────────────────────────────────────────────────────
  it('TC-F-DRM-11: pesan "Data tidak ditemukan" ditampilkan jika success:false', async () => {
    const { getRekamMedisDetail } = require('../../services/api');
    getRekamMedisDetail.mockResolvedValueOnce({ success: false, data: null });

    const MedicalRecordDetailScreen = require('../../screens/MedicalRecordDetailScreen').default;
    const { getByText } = render(
      <MedicalRecordDetailScreen route={{ params: { id: 'RM-TIDAK-ADA' } }} />
    );

    await waitFor(() => {
      expect(getByText('Data tidak ditemukan')).toBeTruthy();
    });
  });

  // ─── TC-F-DRM-12 ────────────────────────────────────────────────────────────
  it('TC-F-DRM-12: badge "Selesai" ditampilkan di header status', async () => {
    const { getRekamMedisDetail } = require('../../services/api');
    getRekamMedisDetail.mockResolvedValueOnce({ success: true, data: MOCK_DETAIL });

    const MedicalRecordDetailScreen = require('../../screens/MedicalRecordDetailScreen').default;
    const { getByText } = render(
      <MedicalRecordDetailScreen route={{ params: { id: 'RM-001' } }} />
    );

    await waitFor(() => {
      expect(getByText('Selesai')).toBeTruthy();
    });
  });
});
