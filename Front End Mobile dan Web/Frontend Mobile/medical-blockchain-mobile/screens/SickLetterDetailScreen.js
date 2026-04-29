import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Image,
    ScrollView,
    Share,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { Colors, Fonts, Radius, Shadow, Spacing } from "../constants/theme";
import { BASE_URL } from "../services/api";

export default function SickLetterDetailScreen({ route }) {
  const { id } = route.params;
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [qrCode, setQrCode] = useState(null);

  useEffect(() => {
    async function load() {
      try {
        const token = await AsyncStorage.getItem('token');
        const headers = {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          'ngrok-skip-browser-warning': 'true',
        };

        const [detailRes, qrRes] = await Promise.all([
          fetch(`${BASE_URL}/surat-sakit/${id}`, { headers }),
          fetch(`${BASE_URL}/surat-sakit/${id}/qrcode`, { headers }),
        ]);

        const detailData = await detailRes.json();
        const qrData = await qrRes.json();

        if (detailData.success) setData(detailData.data);
        if (qrRes.ok && qrData.data?.qrcode) {
          setQrCode(qrData.data.qrcode);
        }
      } catch {
        // network error — screen shows "Data tidak ditemukan"
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  const handleShare = async () => {
    if (!data) return;
    try {
      await Share.share({
        message: `Surat Keterangan Sakit\nNomor: -\nDiagnosis: ${data.diagnosa}\nBerlaku: ${data.tanggal_mulai} s.d. ${data.tanggal_selesai}\nHash Blockchain: ${data.hash_blockchain}\n\nVerifikasi keaslian di: Klinik Pratama Diponegoro I`,
        title: `SKS - ${data.id}`,
      });
    } catch (e) {
      Alert.alert("Gagal", "Tidak dapat membagikan.");
    }
  };

  const handleDownload = () => {
    Alert.alert(
      "Download PDF",
      "Fitur download PDF akan tersedia saat API backend sudah terhubung. Silakan hubungi admin klinik untuk mendapatkan file PDF.",
      [{ text: "Mengerti" }]
    );
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (!data) {
    return (
      <View style={styles.centered}>
        <Ionicons name="alert-circle-outline" size={48} color={Colors.error} />
        <Text style={styles.errorText}>Data tidak ditemukan</Text>
      </View>
    );
  }

  const isValid = data.blockchain?.valid === true;
  const statusStyle = data.status?.toLowerCase() === "terverifikasi"
    ? { bg: Colors.successBg, text: Colors.success, icon: "checkmark-circle" }
    : { bg: Colors.warningBg, text: Colors.warning, icon: "time" };

  const durasi = data.tanggal_mulai && data.tanggal_selesai
    ? Math.ceil((new Date(data.tanggal_selesai) - new Date(data.tanggal_mulai)) / (1000 * 60 * 60 * 24)) + 1
    : null;

  return (
    <ScrollView style={styles.flex} contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>

      {/* Status Header */}
      <View style={styles.statusCard}>
        <View style={styles.statusTop}>
          <View style={[styles.statusIcon, { backgroundColor: statusStyle.bg }]}>
            <Ionicons name={statusStyle.icon} size={28} color={statusStyle.text} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.nomorSurat}>-</Text>
            <Text style={styles.diagnosisBig}>{data.diagnosa}</Text>
          </View>
          <View style={[styles.statusPill, { backgroundColor: statusStyle.bg }]}>
            <Text style={[styles.statusPillText, { color: statusStyle.text }]}>{data.status}</Text>
          </View>
        </View>

        {/* Duration info */}
        <View style={styles.durationRow}>
          <View style={styles.durationItem}>
            <Text style={styles.durationLabel}>Mulai</Text>
            <Text style={styles.durationValue}>{data.tanggal_mulai}</Text>
          </View>
          <Ionicons name="arrow-forward" size={18} color={Colors.textMuted} />
          <View style={styles.durationItem}>
            <Text style={styles.durationLabel}>Selesai</Text>
            <Text style={styles.durationValue}>{data.tanggal_selesai}</Text>
          </View>
          <View style={[styles.durationPill, { backgroundColor: Colors.primaryBg }]}>
            <Text style={styles.durationPillText}>{durasi != null ? `${durasi} hari` : '-'}</Text>
          </View>
        </View>
      </View>

      {/* QR Code Section */}
      <View style={styles.qrCard}>
        <View style={styles.qrHeader}>
          <Ionicons name="qr-code" size={20} color={Colors.primary} />
          <Text style={styles.qrTitle}>QR Code Verifikasi</Text>
          <Text style={styles.qrSub}>Scan untuk verifikasi keaslian surat</Text>
        </View>

        <View style={styles.qrContainer}>
          {qrCode ? (
            <Image
              source={{ uri: qrCode }}
              style={styles.qrImage}
              resizeMode="contain"
            />
          ) : (
            <Text style={styles.qrInfoText}>QR tidak tersedia</Text>
          )}
          <View style={styles.qrBorder} />
        </View>

        <Text style={styles.qrSub}>Scan untuk verifikasi keaslian surat</Text>

        <View style={styles.qrInfo}>
          <Ionicons name="information-circle-outline" size={14} color={Colors.textMuted} />
          <Text style={styles.qrInfoText}>
            QR Code ini terhubung ke data blockchain. Pihak akademik dapat scan QR ini menggunakan aplikasi verifikasi dosen.
          </Text>
        </View>
      </View>

      {/* Detail Info */}
      <View style={styles.card}>
        <SectionTitle icon="document-text-outline" title="Detail Surat" />
        <DetailRow label="No. Surat" value="-" icon="document-outline" mono />
        <Divider />
        <DetailRow label="Tanggal Terbit" value={data.created_at} icon="calendar-outline" />
        <Divider />
        <DetailRow label="Dokter" value={data.nama_dokter} icon="person-circle-outline" />
        <Divider />
        <DetailRow label="Klinik" value="Klinik Pratama Universitas Diponegoro" icon="business-outline" />
        <Divider />
        <DetailRow label="Berlaku" value={`${data.tanggal_mulai} s.d. ${data.tanggal_selesai}`} icon="time-outline" />
        <Divider />
        <DetailRow label="Durasi Istirahat" value={durasi != null ? `${durasi} hari` : '-'} icon="bed-outline" />
      </View>

      {/* Verifikasi Akademik */}
      {(data.nama_verifikator ?? data.verified_by) && (
        <View style={styles.card}>
          <SectionTitle icon="school-outline" title="Verifikasi Akademik" />
          <View style={styles.verifikasiBox}>
            <Ionicons name="shield-checkmark" size={24} color={Colors.success} />
            <View style={{ flex: 1 }}>
              <Text style={styles.verifikasiLabel}>Diverifikasi oleh</Text>
              <Text style={styles.verifikasiValue}>{data.nama_verifikator ?? data.verified_by}</Text>
              {data.verified_at && (
                <Text style={styles.verifikasiDate}>{data.verified_at}</Text>
              )}
            </View>
          </View>
        </View>
      )}

      {/* Blockchain Verification */}
      <View style={[styles.card, { borderWidth: 1, borderColor: isValid ? Colors.successBg : Colors.warningBg }]}>
        <SectionTitle icon="layers-outline" title="Verifikasi Blockchain" />

        <View style={styles.bcTopRow}>
          <View style={styles.bcNetworkInfo}>
            <Text style={styles.bcNetLabel}>Network</Text>
            <Text style={styles.bcNetValue}>Hyperledger Fabric</Text>
          </View>
          <View style={[styles.bcStatusBadge, { backgroundColor: isValid ? Colors.successBg : Colors.warningBg }]}>
            <Ionicons name={isValid ? "checkmark-circle" : "time"} size={16} color={isValid ? Colors.success : Colors.warning} />
            <Text style={[styles.bcStatusText, { color: isValid ? Colors.success : Colors.warning }]}>
              {data.blockchain?.valid ? 'Valid' : (data.blockchain?.reason || 'Tidak Tersedia')}
            </Text>
          </View>
        </View>

        <View style={styles.hashSection}>
          <Text style={styles.hashLabel}>Transaction Hash</Text>
          <Text style={styles.hashValue}>{data.hash_blockchain}</Text>
        </View>

        <View style={styles.hashSection}>
          <Text style={styles.hashLabel}>Transaction ID</Text>
          <Text style={styles.hashValue}>{data.hash_blockchain}</Text>
        </View>

        {isValid && (
          <View style={styles.bcValidMsg}>
            <Ionicons name="checkmark-circle" size={14} color={Colors.success} />
            <Text style={styles.bcValidText}>
              Data rekam medis tersimpan permanen di blockchain dan tidak dapat dimanipulasi.
            </Text>
          </View>
        )}
      </View>

      {/* Action Buttons */}
      <View style={styles.actionRow}>
        <TouchableOpacity style={styles.downloadBtn} onPress={handleDownload} activeOpacity={0.8}>
          <Ionicons name="download-outline" size={20} color="#FFFFFF" />
          <Text style={styles.downloadBtnText}>Download PDF</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.shareBtn} onPress={handleShare} activeOpacity={0.8}>
          <Ionicons name="share-social-outline" size={20} color={Colors.primary} />
          <Text style={styles.shareBtnText}>Bagikan</Text>
        </TouchableOpacity>
      </View>

      <View style={{ height: 30 }} />
    </ScrollView>
  );
}

function SectionTitle({ icon, title }) {
  return (
    <View style={styles.secTitle}>
      <Ionicons name={icon} size={16} color={Colors.primary} />
      <Text style={styles.secTitleText}>{title}</Text>
    </View>
  );
}

function DetailRow({ label, value, icon, mono }) {
  return (
    <View style={styles.detailRow}>
      <View style={styles.detailLeft}>
        <Ionicons name={icon} size={15} color={Colors.textMuted} />
        <Text style={styles.detailLabel}>{label}</Text>
      </View>
      <Text style={[styles.detailValue, mono && styles.mono]}>{value}</Text>
    </View>
  );
}

function Divider() {
  return <View style={{ height: 1, backgroundColor: Colors.divider, marginVertical: 4 }} />;
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.background },
  centered: { flex: 1, justifyContent: "center", alignItems: "center", gap: 12, backgroundColor: Colors.background },
  errorText: { fontSize: Fonts.sizes.md, color: Colors.error },
  container: { padding: Spacing.xl, paddingBottom: 30 },

  // Status card
  statusCard: {
    backgroundColor: "#FFFFFF", borderRadius: Radius.lg, padding: Spacing.lg,
    marginBottom: Spacing.md, ...Shadow.sm,
  },
  statusTop: { flexDirection: "row", alignItems: "flex-start", gap: 12, marginBottom: Spacing.md },
  statusIcon: {
    width: 56, height: 56, borderRadius: 28,
    justifyContent: "center", alignItems: "center",
  },
  nomorSurat: { fontSize: Fonts.sizes.xs, color: Colors.textMuted, fontFamily: "monospace", marginBottom: 4 },
  diagnosisBig: { fontSize: Fonts.sizes.lg, fontWeight: Fonts.weights.bold, color: Colors.textPrimary },
  statusPill: {
    borderRadius: Radius.full, paddingHorizontal: 10, paddingVertical: 5,
    alignSelf: "flex-start",
  },
  statusPillText: { fontSize: Fonts.sizes.xs, fontWeight: Fonts.weights.bold },
  durationRow: {
    flexDirection: "row", alignItems: "center", gap: 8,
    backgroundColor: Colors.background, borderRadius: Radius.md, padding: Spacing.md,
  },
  durationItem: { flex: 1 },
  durationLabel: { fontSize: 10, color: Colors.textMuted },
  durationValue: { fontSize: Fonts.sizes.sm, fontWeight: Fonts.weights.semiBold, color: Colors.textPrimary },
  durationPill: {
    borderRadius: Radius.full, paddingHorizontal: 10, paddingVertical: 4,
  },
  durationPillText: { fontSize: Fonts.sizes.sm, fontWeight: Fonts.weights.bold, color: Colors.primary },

  // QR Card
  qrCard: {
    backgroundColor: "#FFFFFF", borderRadius: Radius.lg, padding: Spacing.lg,
    marginBottom: Spacing.md, ...Shadow.sm, alignItems: "center",
  },
  qrHeader: { alignItems: "center", marginBottom: Spacing.lg },
  qrTitle: { fontSize: Fonts.sizes.lg, fontWeight: Fonts.weights.bold, color: Colors.textPrimary, marginTop: 6 },
  qrSub: { fontSize: Fonts.sizes.sm, color: Colors.textSecondary, marginTop: 2 },
  qrContainer: { width: 200, height: 200, justifyContent: "center", alignItems: "center", position: "relative" },
  qrImage: { width: 180, height: 180, borderRadius: 8 },
  qrBorder: {
    position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
    borderWidth: 2, borderColor: Colors.primary, borderRadius: 12, opacity: 0.3,
  },
  qrInfo: {
    flexDirection: "row", gap: 6, marginTop: Spacing.lg,
    backgroundColor: Colors.background, borderRadius: Radius.md,
    padding: Spacing.md, alignItems: "flex-start",
  },
  qrInfoText: { flex: 1, fontSize: Fonts.sizes.xs, color: Colors.textMuted, lineHeight: 16 },

  // Cards
  card: {
    backgroundColor: "#FFFFFF", borderRadius: Radius.lg, padding: Spacing.lg,
    marginBottom: Spacing.md, ...Shadow.sm,
  },
  secTitle: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12 },
  secTitleText: { fontSize: Fonts.sizes.md, fontWeight: Fonts.weights.bold, color: Colors.textPrimary },
  detailRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 8 },
  detailLeft: { flexDirection: "row", alignItems: "center", gap: 6, flex: 1 },
  detailLabel: { fontSize: Fonts.sizes.sm, color: Colors.textSecondary },
  detailValue: { fontSize: Fonts.sizes.sm, fontWeight: Fonts.weights.semiBold, color: Colors.textPrimary, flex: 1, textAlign: "right" },
  mono: { fontFamily: "monospace", fontSize: 11 },

  // Verifikasi box
  verifikasiBox: {
    flexDirection: "row", gap: 12, alignItems: "center",
    backgroundColor: Colors.successBg, borderRadius: Radius.md, padding: Spacing.md,
  },
  verifikasiLabel: { fontSize: Fonts.sizes.xs, color: Colors.textSecondary },
  verifikasiValue: { fontSize: Fonts.sizes.md, fontWeight: Fonts.weights.bold, color: Colors.success },
  verifikasiDate: { fontSize: Fonts.sizes.xs, color: Colors.textSecondary, marginTop: 2 },

  // Blockchain
  bcTopRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  bcNetworkInfo: {},
  bcNetLabel: { fontSize: 10, color: Colors.textMuted },
  bcNetValue: { fontSize: Fonts.sizes.sm, fontWeight: Fonts.weights.semiBold, color: Colors.blockchain },
  bcStatusBadge: {
    flexDirection: "row", alignItems: "center", gap: 4,
    borderRadius: Radius.full, paddingHorizontal: 10, paddingVertical: 5,
  },
  bcStatusText: { fontSize: Fonts.sizes.sm, fontWeight: Fonts.weights.bold },
  hashSection: { marginBottom: 10 },
  hashLabel: { fontSize: 11, color: Colors.textMuted, marginBottom: 4 },
  hashValue: {
    fontSize: 11, color: Colors.blockchain, fontFamily: "monospace",
    backgroundColor: Colors.blockchainBg, padding: 8, borderRadius: Radius.sm,
  },
  bcValidMsg: {
    flexDirection: "row", gap: 6, alignItems: "flex-start",
    backgroundColor: Colors.successBg, borderRadius: Radius.md,
    padding: Spacing.md, marginTop: 8,
  },
  bcValidText: { flex: 1, fontSize: Fonts.sizes.xs, color: Colors.success, lineHeight: 16 },

  // Actions
  actionRow: { flexDirection: "row", gap: Spacing.md, marginBottom: Spacing.md },
  downloadBtn: {
    flex: 2, flexDirection: "row", alignItems: "center", justifyContent: "center",
    backgroundColor: Colors.primary, borderRadius: Radius.md, height: 50, gap: 8, ...Shadow.md,
  },
  downloadBtnText: { color: "#FFFFFF", fontSize: Fonts.sizes.md, fontWeight: Fonts.weights.bold },
  shareBtn: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
    backgroundColor: "#FFFFFF", borderRadius: Radius.md, height: 50, gap: 8,
    borderWidth: 1.5, borderColor: Colors.primary,
  },
  shareBtnText: { color: Colors.primary, fontSize: Fonts.sizes.md, fontWeight: Fonts.weights.bold },
});
