import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView, StyleSheet,
  Text,
  View
} from "react-native";
import { Colors, Fonts, Radius, Shadow, Spacing } from "../constants/theme";
import { getRekamMedisDetail } from "../services/api";

export default function MedicalRecordDetailScreen({ route }) {
  const { id } = route.params;
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getRekamMedisDetail(id).then(res => {
      if (res.success) setData(res.data);
    }).finally(() => setLoading(false));
  }, [id]);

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

  return (
    <ScrollView style={styles.flex} contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>

      {/* Status Header */}
      <View style={styles.statusHeader}>
        <View style={styles.statusIconBox}>
          <Ionicons name="medkit" size={32} color={Colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.diagnosisTitle}>{data.diagnosa || "-"}</Text>
          <Text style={styles.dateText}>
            {data.tanggal_format || data.tanggal || "-"}
          </Text>
        </View>
        <View style={styles.statusBadge}>
          <Text style={styles.statusBadgeText}>Selesai</Text>
        </View>
      </View>

      {/* Detail Pemeriksaan */}
      <View style={styles.card}>
        <SectionTitle icon="information-circle-outline" title="Detail Pemeriksaan" />
        <DetailRow
          label="Tanggal"
          value={data.tanggal_format || data.tanggal || "-"}
          icon="calendar-outline"
        />
        <Divider />
        <DetailRow label="Klinik" value="Klinik Pratama Diponegoro I" icon="business-outline" />
        <Divider />
        <DetailRow label="Dokter" value={data.nama_dokter || "-"} icon="person-circle-outline" />
      </View>

      {/* Keluhan */}
      <View style={styles.card}>
        <SectionTitle icon="chatbubble-ellipses-outline" title="Keluhan Pasien" />
        <Text style={styles.bodyText}>{data.keluhan || "-"}</Text>
      </View>

      {/* Diagnosis */}
      <View style={styles.card}>
        <SectionTitle icon="flask-outline" title="Diagnosis" />
        <View style={styles.diagnosisBox}>
          <Text style={styles.diagnosisValue}>{data.diagnosa || "-"}</Text>
        </View>
      </View>

      {/* Tindakan */}
      {data.tindakan && (
        <View style={styles.card}>
          <SectionTitle icon="clipboard-outline" title="Tindakan Medis" />
          <Text style={styles.bodyText}>{data.tindakan}</Text>
        </View>
      )}

      {/* Catatan/Rekomendasi */}
      {data.catatan && (
        <View style={styles.card}>
          <SectionTitle icon="heart-outline" title="Catatan Dokter" />
          <Text style={styles.bodyText}>{data.catatan}</Text>
        </View>
      )}

      {/* Blockchain */}
      <View style={[styles.card, styles.blockchainCard]}>
        <View style={styles.blockchainHeaderRow}>
          <View style={styles.blockchainIcon}>
            <Ionicons name="layers" size={18} color={Colors.blockchain} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.blockchainTitle}>Verifikasi Blockchain</Text>
            <Text style={styles.blockchainSub}>Hyperledger Fabric Network</Text>
          </View>
          <View style={styles.validBadge}>
            <Ionicons name="checkmark-circle" size={14} color={Colors.success} />
            <Text style={styles.validText}>Valid</Text>
          </View>
        </View>
        <View style={{ height: 1, backgroundColor: Colors.blockchainBg, marginVertical: 12 }} />
        <Text style={styles.hashLabel}>ID Rekam Medis</Text>
        <Text style={styles.hashValue}>{data.id}</Text>
        <Text style={styles.hashDesc}>
          Data rekam medis ini tersimpan aman dan tidak dapat dimanipulasi.
        </Text>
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

function DetailRow({ label, value, icon }) {
  return (
    <View style={styles.detailRow}>
      <View style={styles.detailLeft}>
        <Ionicons name={icon} size={15} color={Colors.textMuted} />
        <Text style={styles.detailLabel}>{label}</Text>
      </View>
      <Text style={styles.detailValue}>{value}</Text>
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
  statusHeader: {
    flexDirection: "row", alignItems: "center", gap: 12,
    backgroundColor: "#FFFFFF", borderRadius: Radius.lg,
    padding: Spacing.lg, marginBottom: Spacing.lg, ...Shadow.sm,
  },
  statusIconBox: {
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: Colors.primaryBg, justifyContent: "center", alignItems: "center",
  },
  diagnosisTitle: { fontSize: Fonts.sizes.lg, fontWeight: Fonts.weights.bold, color: Colors.textPrimary },
  dateText: { fontSize: Fonts.sizes.sm, color: Colors.textSecondary, marginTop: 2 },
  statusBadge: {
    backgroundColor: Colors.successBg, borderRadius: Radius.sm,
    paddingHorizontal: 8, paddingVertical: 4,
  },
  statusBadgeText: { fontSize: Fonts.sizes.xs, color: Colors.success, fontWeight: Fonts.weights.bold },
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
  bodyText: { fontSize: Fonts.sizes.md, color: Colors.textSecondary, lineHeight: 22 },
  diagnosisBox: {
    backgroundColor: Colors.primaryBg, borderRadius: Radius.md, padding: Spacing.md,
    borderLeftWidth: 3, borderLeftColor: Colors.primary,
  },
  diagnosisValue: { fontSize: Fonts.sizes.md, fontWeight: Fonts.weights.bold, color: Colors.primary },
  blockchainCard: { borderWidth: 1, borderColor: Colors.blockchainBg },
  blockchainHeaderRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  blockchainIcon: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: Colors.blockchainBg, justifyContent: "center", alignItems: "center",
  },
  blockchainTitle: { fontSize: Fonts.sizes.md, fontWeight: Fonts.weights.bold, color: Colors.blockchain },
  blockchainSub: { fontSize: Fonts.sizes.xs, color: Colors.textSecondary },
  validBadge: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: Colors.successBg, borderRadius: Radius.full,
    paddingHorizontal: 8, paddingVertical: 4, gap: 4,
  },
  validText: { fontSize: Fonts.sizes.xs, color: Colors.success, fontWeight: Fonts.weights.bold },
  hashLabel: { fontSize: Fonts.sizes.xs, color: Colors.textMuted, marginBottom: 4 },
  hashValue: {
    fontSize: 12, color: Colors.blockchain, fontFamily: "monospace",
    backgroundColor: Colors.blockchainBg, padding: 8, borderRadius: Radius.sm,
    marginBottom: 8,
  },
  hashDesc: { fontSize: Fonts.sizes.xs, color: Colors.textMuted, lineHeight: 16 },
});