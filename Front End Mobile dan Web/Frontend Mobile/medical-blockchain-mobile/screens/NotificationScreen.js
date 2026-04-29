import { Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useState } from "react";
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
import { useNotifications } from "../hooks/useNotifications"; // ← tambah
import { getNotifikasi, tandaiDibaca } from "../services/api";
import { clearAllNotifications } from "../services/notification"; // ← tambah

const TIPE_CONFIG = {
  success: {
    icon: "checkmark-circle",
    color: Colors.success,
    bg: Colors.successBg,
    borderColor: Colors.successLight,
  },
  warning: {
    icon: "time",
    color: Colors.warning,
    bg: Colors.warningBg,
    borderColor: Colors.warningLight,
  },
  info: {
    icon: "information-circle",
    color: Colors.info,
    bg: Colors.infoBg,
    borderColor: Colors.primaryLight,
  },
};

export default function NotificationScreen({ navigation }) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const { notification } = useNotifications(navigation); // ← tambah

  const loadData = useCallback(async () => {
    const res = await getNotifikasi();
    if (res.success) setData(res.data);
  }, []);

  useEffect(() => {
    loadData().finally(() => setLoading(false));
  }, []);

  // ← tambah: refresh list saat notifikasi baru masuk
  useEffect(() => {
    if (notification) loadData();
  }, [notification]);

  // ← tambah: bersihkan badge saat buka screen ini
  useEffect(() => {
    clearAllNotifications();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handlePress = async (item) => {
    if (!item.dibaca) {
      await tandaiDibaca(item.id);
      setData(prev => prev.map(n => n.id === item.id ? { ...n, dibaca: true } : n));
    }
    if (item.sks_id) {
      navigation.navigate("SickLetterDetail", { id: item.sks_id });
    }
  };

  const unreadCount = data.filter(n => !n.dibaca).length;

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.flex}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Notifikasi</Text>
          <Text style={styles.headerSub}>
            {unreadCount > 0 ? `${unreadCount} notifikasi belum dibaca` : "Semua notifikasi sudah dibaca"}
          </Text>
        </View>
        {unreadCount > 0 && (
          <View style={styles.unreadBadge}>
            <Text style={styles.unreadBadgeText}>{unreadCount}</Text>
          </View>
        )}
      </View>

      <FlatList
        data={data}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[Colors.primary]} />}
        ListEmptyComponent={() => (
          <View style={styles.emptyState}>
            <Ionicons name="notifications-off-outline" size={56} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>Tidak Ada Notifikasi</Text>
            <Text style={styles.emptySub}>Notifikasi baru akan muncul di sini</Text>
          </View>
        )}
        renderItem={({ item }) => {
          const cfg = TIPE_CONFIG[item.tipe] || TIPE_CONFIG.info;
          return (
            <TouchableOpacity
              style={[styles.card, !item.dibaca && styles.cardUnread]}
              onPress={() => handlePress(item)}
              activeOpacity={0.75}
            >
              <View style={[styles.iconCircle, { backgroundColor: cfg.bg }]}>
                <Ionicons name={cfg.icon} size={22} color={cfg.color} />
              </View>
              <View style={styles.cardContent}>
                <View style={styles.cardTop}>
                  <Text style={[styles.cardTitle, !item.dibaca && styles.cardTitleUnread]}>
                    {item.judul}
                  </Text>
                  {!item.dibaca && <View style={styles.dotUnread} />}
                </View>
                <Text style={styles.cardMessage} numberOfLines={2}>{item.pesan}</Text>
                <View style={styles.cardFooter}>
                  <Ionicons name="time-outline" size={12} color={Colors.textMuted} />
                  <Text style={styles.cardDate}>{item.tanggal_relative || item.tanggal}</Text>
                  {item.sks_id && (
                    <View style={styles.linkPill}>
                      <Text style={styles.linkPillText}>Lihat SKS</Text>
                      <Ionicons name="chevron-forward" size={11} color={Colors.primary} />
                    </View>
                  )}
                </View>
              </View>
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.background },
  centered: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: Colors.background },

  header: {
    backgroundColor: Colors.primary, paddingTop: 52, paddingBottom: Spacing.xl,
    paddingHorizontal: Spacing.xl, flexDirection: "row", alignItems: "center", justifyContent: "space-between",
  },
  headerTitle: { fontSize: Fonts.sizes.xl, fontWeight: Fonts.weights.bold, color: "#FFFFFF" },
  headerSub: { fontSize: Fonts.sizes.sm, color: "rgba(255,255,255,0.75)", marginTop: 2 },
  unreadBadge: {
    backgroundColor: Colors.warning, borderRadius: Radius.full,
    minWidth: 32, height: 32, justifyContent: "center", alignItems: "center", paddingHorizontal: 8,
  },
  unreadBadgeText: { color: "#FFFFFF", fontWeight: Fonts.weights.bold, fontSize: Fonts.sizes.md },

  listContent: { padding: Spacing.xl, gap: Spacing.md, paddingBottom: 30 },

  card: {
    backgroundColor: "#FFFFFF", borderRadius: Radius.lg, padding: Spacing.lg,
    flexDirection: "row", gap: Spacing.md, ...Shadow.sm,
  },
  cardUnread: { borderLeftWidth: 4, borderLeftColor: Colors.primary, backgroundColor: Colors.primaryBg },
  iconCircle: { width: 44, height: 44, borderRadius: 22, justifyContent: "center", alignItems: "center" },
  cardContent: { flex: 1 },
  cardTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 4 },
  cardTitle: { flex: 1, fontSize: Fonts.sizes.md, fontWeight: Fonts.weights.semiBold, color: Colors.textSecondary },
  cardTitleUnread: { color: Colors.textPrimary, fontWeight: Fonts.weights.bold },
  dotUnread: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.primary, marginLeft: 6 },
  cardMessage: { fontSize: Fonts.sizes.sm, color: Colors.textSecondary, lineHeight: 18, marginBottom: 8 },
  cardFooter: { flexDirection: "row", alignItems: "center", gap: 4 },
  cardDate: { fontSize: Fonts.sizes.xs, color: Colors.textMuted, flex: 1 },
  linkPill: {
    flexDirection: "row", alignItems: "center", gap: 2,
    backgroundColor: Colors.primaryBg, borderRadius: Radius.full,
    paddingHorizontal: 8, paddingVertical: 3,
  },
  linkPillText: { fontSize: Fonts.sizes.xs, color: Colors.primary, fontWeight: Fonts.weights.semiBold },

  emptyState: { alignItems: "center", paddingTop: 60, gap: 10 },
  emptyTitle: { fontSize: Fonts.sizes.lg, fontWeight: Fonts.weights.bold, color: Colors.textSecondary },
  emptySub: { fontSize: Fonts.sizes.sm, color: Colors.textMuted },
});