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
import { getRekamMedis } from "../services/api";

export default function MedicalRecordScreen({ navigation }) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const res = await getRekamMedis();
      if (res.success) setData(res.data);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { load(); }, []);

  const DIAGNOSA_ICON = {
    "Demam": "thermometer-outline",
    "DBD": "bug-outline",
    "ISPA": "fitness-outline",
    "Gastroenteritis": "alert-circle-outline",
    "Vertigo": "sync-outline",
  };

  const getIcon = (diagnosa) => {
    if (!diagnosa) return "medkit-outline";
    for (const key of Object.keys(DIAGNOSA_ICON)) {
      if (diagnosa.includes(key)) return DIAGNOSA_ICON[key];
    }
    return "medkit-outline";
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Memuat rekam medis...</Text>
      </View>
    );
  }

  return (
    <View style={styles.flex}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Rekam Medis</Text>
        <Text style={styles.headerSub}>Riwayat pemeriksaan kesehatan Anda</Text>
      </View>

      <View style={styles.blockchainBanner}>
        <Ionicons name="layers" size={14} color={Colors.blockchain} />
        <Text style={styles.blockchainText}>
          Data dilindungi hash SHA-256 di Hyperledger Fabric
        </Text>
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
            <Ionicons name="document-text-outline" size={56} color={Colors.border} />
            <Text style={styles.emptyText}>Belum ada rekam medis.</Text>
          </View>
        )}
        ListHeaderComponent={() => (
          <Text style={styles.totalText}>{data.length} Catatan Pemeriksaan</Text>
        )}
        renderItem={({ item, index }) => (
          <TouchableOpacity
            style={[styles.card, Shadow.sm]}
            onPress={() => navigation.navigate("MedicalRecordDetail", { id: item.id })}
            activeOpacity={0.8}
          >
            <View style={styles.timelineLeft}>
              <View style={[styles.timelineDot, { backgroundColor: index === 0 ? Colors.primary : Colors.border }]}>
                <Ionicons name={getIcon(item.diagnosa)} size={12} color={index === 0 ? "#FFFFFF" : Colors.textMuted} />
              </View>
              {index < data.length - 1 && <View style={styles.timelineLine} />}
            </View>

            <View style={styles.cardContent}>
              <View style={styles.cardHeader}>
                <View style={styles.dateChip}>
                  <Ionicons name="calendar-outline" size={12} color={Colors.primary} />
                  <Text style={styles.dateChipText}>
                    {item.tanggal_format || item.tanggal || "-"}
                  </Text>
                </View>
                {index === 0 && (
                  <View style={styles.latestBadge}>
                    <Text style={styles.latestBadgeText}>Terbaru</Text>
                  </View>
                )}
              </View>

              <Text style={styles.diagnosisText}>{item.diagnosa || "-"}</Text>
              <Text style={styles.keluhanText} numberOfLines={2}>{item.keluhan || "-"}</Text>

              <View style={styles.dokterRow}>
                <Ionicons name="person-circle-outline" size={14} color={Colors.textMuted} />
                <Text style={styles.dokterText}>{item.nama_dokter || "-"}</Text>
              </View>

              <View style={styles.arrowRow}>
                <Text style={styles.detailLink}>Lihat Detail</Text>
                <Ionicons name="chevron-forward" size={14} color={Colors.primary} />
              </View>
            </View>
          </TouchableOpacity>
        )}
      />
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
  blockchainBanner: {
    flexDirection: "row", alignItems: "center", gap: 6,
    backgroundColor: Colors.blockchainBg, paddingHorizontal: Spacing.xl, paddingVertical: 8,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  blockchainText: { fontSize: Fonts.sizes.xs, color: Colors.blockchain, fontWeight: Fonts.weights.medium },
  listContainer: { padding: Spacing.xl },
  totalText: { fontSize: Fonts.sizes.sm, color: Colors.textSecondary, fontWeight: Fonts.weights.medium, marginBottom: Spacing.md },
  card: { flexDirection: "row", marginBottom: Spacing.md },
  timelineLeft: { width: 32, alignItems: "center", paddingTop: 4 },
  timelineDot: { width: 28, height: 28, borderRadius: 14, justifyContent: "center", alignItems: "center" },
  timelineLine: { flex: 1, width: 2, backgroundColor: Colors.border, marginTop: 4 },
  cardContent: {
    flex: 1, marginLeft: 12, backgroundColor: "#FFFFFF",
    borderRadius: Radius.lg, padding: Spacing.lg,
    borderWidth: 1, borderColor: Colors.border,
  },
  cardHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 6 },
  dateChip: {
    flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: Colors.primaryBg, borderRadius: Radius.full,
    paddingHorizontal: 8, paddingVertical: 3,
  },
  dateChipText: { fontSize: Fonts.sizes.xs, color: Colors.primary, fontWeight: Fonts.weights.semiBold },
  latestBadge: { backgroundColor: Colors.secondary, borderRadius: Radius.full, paddingHorizontal: 8, paddingVertical: 2 },
  latestBadgeText: { fontSize: Fonts.sizes.xs, color: "#FFFFFF", fontWeight: Fonts.weights.bold },
  diagnosisText: { fontSize: Fonts.sizes.lg, fontWeight: Fonts.weights.bold, color: Colors.textPrimary, marginBottom: 4 },
  keluhanText: { fontSize: Fonts.sizes.sm, color: Colors.textSecondary, marginBottom: 8, lineHeight: 18 },
  dokterRow: { flexDirection: "row", alignItems: "center", gap: 4, marginBottom: 8 },
  dokterText: { fontSize: Fonts.sizes.sm, color: Colors.textSecondary },
  arrowRow: { flexDirection: "row", alignItems: "center", justifyContent: "flex-end" },
  detailLink: { fontSize: Fonts.sizes.sm, color: Colors.primary, fontWeight: Fonts.weights.semiBold },
  empty: { alignItems: "center", paddingVertical: 60, gap: 12 },
  emptyText: { fontSize: Fonts.sizes.md, color: Colors.textMuted },
});