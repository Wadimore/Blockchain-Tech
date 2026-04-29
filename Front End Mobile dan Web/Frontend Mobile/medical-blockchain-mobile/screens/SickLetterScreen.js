import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Colors, Fonts, Radius, Shadow, Spacing } from "../constants/theme";
import { getSuratSakit } from "../services/api";

export default function SickLetterScreen({ navigation }) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const res = await getSuratSakit();
      if (res.success) setData(res.data);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { load(); }, []);

  const getStatusStyle = (status) => {
    switch (status?.toLowerCase()) {
      case "terverifikasi":
        return { bg: Colors.successBg, text: Colors.success, icon: "checkmark-circle", label: "Terverifikasi" };
      case "pending":
        return { bg: Colors.warningBg, text: Colors.warning, icon: "time", label: "Menunggu Verifikasi" };
      case "menunggu_approval_dokter":
        return { bg: Colors.warningBg, text: Colors.warning, icon: "time", label: "Menunggu Dokter" };
      case "ditolak":
        return { bg: Colors.errorBg, text: Colors.error, icon: "close-circle", label: "Ditolak" };
      default:
        return { bg: Colors.infoBg, text: Colors.info, icon: "information-circle", label: status };
    }
  };

  const hitungDurasi = (mulai, selesai) => {
    if (!mulai || !selesai) return "-";
    const diff = new Date(selesai) - new Date(mulai);
    const days = Math.round(diff / (1000 * 60 * 60 * 24)) + 1;
    return `${days} hari`;
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Memuat surat sakit...</Text>
      </View>
    );
  }

  return (
    <View style={styles.flex}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Surat Keterangan Sakit</Text>
        <Text style={styles.headerSub}>SKS digital + verifikasi blockchain</Text>
      </View>

      {/* Legend */}
      <View style={styles.legendRow}>
        <LegendItem color={Colors.success} label="Terverifikasi" />
        <LegendItem color={Colors.warning} label="Menunggu Verifikasi" />
        <LegendItem color={Colors.error} label="Ditolak" />
      </View>

      <FlatList
        data={data}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContainer}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); load(); }}
            colors={[Colors.primary]}
          />
        }
        ListEmptyComponent={() => (
          <View style={styles.empty}>
            <Ionicons name="shield-checkmark-outline" size={56} color={Colors.border} />
            <Text style={styles.emptyText}>Belum ada surat keterangan sakit.</Text>
            <Text style={styles.emptySubText}>Datang ke klinik untuk pemeriksaan.</Text>
          </View>
        )}
        ListHeaderComponent={() => (
          <Text style={styles.totalText}>{data.length} Surat Keterangan Sakit</Text>
        )}
        renderItem={({ item }) => {
          const stl = getStatusStyle(item.status);
          const durasi = hitungDurasi(item.tanggal_mulai, item.tanggal_selesai);
          return (
            <TouchableOpacity
              style={[styles.card, Shadow.sm]}
              onPress={() => navigation.navigate("SickLetterDetail", { id: item.id })}
              activeOpacity={0.8}
            >
              {/* Status bar di kiri */}
              <View style={[styles.leftBar, { backgroundColor: stl.text }]} />

              <View style={styles.cardInner}>
                {/* Header row */}
                <View style={styles.cardTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.diagnosisText}>
                      {item.diagnosa || "-"}
                    </Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: stl.bg }]}>
                    <Ionicons name={stl.icon} size={12} color={stl.text} />
                    <Text style={[styles.statusText, { color: stl.text }]}>{stl.label}</Text>
                  </View>
                </View>

                {/* Meta info */}
                <View style={styles.metaGrid}>
                  <MetaItem
                    icon="calendar-outline"
                    label="Mulai"
                    value={item.tanggal_mulai_format || item.tanggal_mulai || "-"}
                  />
                  <MetaItem
                    icon="calendar-outline"
                    label="Selesai"
                    value={item.tanggal_selesai_format || item.tanggal_selesai || "-"}
                  />
                  <MetaItem
                    icon="time-outline"
                    label="Durasi"
                    value={durasi}
                  />
                  <MetaItem
                    icon="person-circle-outline"
                    label="Dokter"
                    value={item.nama_dokter || "Dokter Klinik"}
                  />
                </View>

                {/* Keterangan */}
                {item.keterangan && (
                  <View style={styles.keteranganRow}>
                    <Ionicons name="document-text-outline" size={12} color={Colors.textMuted} />
                    <Text style={styles.keteranganText} numberOfLines={2}>
                      {item.keterangan}
                    </Text>
                  </View>
                )}

                {/* Verifikasi info */}
                {item.status?.toLowerCase() === "terverifikasi" && (
                  <View style={styles.verifikatorRow}>
                    <Ionicons name="shield-checkmark" size={12} color={Colors.success} />
                    <Text style={styles.verifikatorText}>
                      Telah diverifikasi oleh Klinik Pratama Diponegoro I
                    </Text>
                  </View>
                )}

                {/* Footer */}
                <View style={styles.cardFooter}>
                  <Text style={styles.detailLink}>Lihat Detail</Text>
                  <Ionicons name="chevron-forward" size={14} color={Colors.primary} />
                </View>
              </View>
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
}

function LegendItem({ color, label }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
      <Text style={{ fontSize: Fonts.sizes.xs, color: Colors.textSecondary }}>{label}</Text>
    </View>
  );
}

function MetaItem({ icon, label, value }) {
  return (
    <View style={styles.metaItem}>
      <Ionicons name={icon} size={13} color={Colors.textMuted} />
      <View>
        <Text style={styles.metaLabel}>{label}</Text>
        <Text style={styles.metaValue} numberOfLines={1}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.background },
  centered: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: Colors.background },
  loadingText: { marginTop: 12, color: Colors.textSecondary },

  header: {
    backgroundColor: Colors.primary, paddingTop: 52, paddingBottom: 16,
    paddingHorizontal: Spacing.xl,
  },
  headerTitle: { fontSize: Fonts.sizes.xl, fontWeight: Fonts.weights.bold, color: "#FFFFFF" },
  headerSub: { fontSize: Fonts.sizes.sm, color: "rgba(255,255,255,0.8)", marginTop: 2 },

  legendRow: {
    flexDirection: "row", gap: 16, paddingHorizontal: Spacing.xl, paddingVertical: 10,
    backgroundColor: "#FFFFFF", borderBottomWidth: 1, borderBottomColor: Colors.border,
  },

  listContainer: { padding: Spacing.xl },
  totalText: { fontSize: Fonts.sizes.sm, color: Colors.textSecondary, marginBottom: Spacing.md },

  card: {
    flexDirection: "row", backgroundColor: "#FFFFFF",
    borderRadius: Radius.lg, overflow: "hidden", marginBottom: Spacing.md,
  },
  leftBar: { width: 4 },
  cardInner: { flex: 1, padding: Spacing.lg },

  cardTop: { flexDirection: "row", alignItems: "flex-start", marginBottom: Spacing.sm },
  diagnosisText: { fontSize: Fonts.sizes.md, fontWeight: Fonts.weights.bold, color: Colors.textPrimary },

  statusBadge: {
    flexDirection: "row", alignItems: "center", gap: 4,
    borderRadius: Radius.full, paddingHorizontal: 8, paddingVertical: 4, marginLeft: 8,
  },
  statusText: { fontSize: Fonts.sizes.xs, fontWeight: Fonts.weights.bold },

  metaGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 8 },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 4, minWidth: "45%" },
  metaLabel: { fontSize: 10, color: Colors.textMuted },
  metaValue: { fontSize: Fonts.sizes.xs, color: Colors.textPrimary, fontWeight: Fonts.weights.medium },

  keteranganRow: {
    flexDirection: "row", alignItems: "flex-start", gap: 4,
    backgroundColor: Colors.background, borderRadius: Radius.sm,
    paddingHorizontal: 8, paddingVertical: 4, marginBottom: 6,
  },
  keteranganText: { fontSize: Fonts.sizes.xs, color: Colors.textSecondary, flex: 1 },

  verifikatorRow: {
    flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: Colors.successBg, borderRadius: Radius.sm,
    paddingHorizontal: 8, paddingVertical: 4, marginBottom: 6,
  },
  verifikatorText: { fontSize: Fonts.sizes.xs, color: Colors.success, flex: 1 },

  cardFooter: { flexDirection: "row", alignItems: "center", justifyContent: "flex-end" },
  detailLink: { fontSize: Fonts.sizes.sm, color: Colors.primary, fontWeight: Fonts.weights.semiBold },

  empty: { alignItems: "center", paddingVertical: 60, gap: 8 },
  emptyText: { fontSize: Fonts.sizes.md, color: Colors.textMuted },
  emptySubText: { fontSize: Fonts.sizes.sm, color: Colors.textMuted },
});