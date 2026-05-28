import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Colors, Fonts, Radius, Shadow, Spacing } from "../constants/theme";
import { getDashboardStats, getProfil } from "../services/api";
import { sendLocalNotification } from "../services/notification";

export default function HomeScreen({ navigation }) {
  const [stats, setStats] = useState(null);
  const [profil, setProfil] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const [statsRes, profilRes] = await Promise.all([getDashboardStats(), getProfil()]);
      if (statsRes.success) setStats(statsRes.data);
      if (profilRes.success) setProfil(profilRes.data);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { load(); }, []);
  const onRefresh = () => { setRefreshing(true); load(); };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Memuat dashboard...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[Colors.primary]} />}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.headerBg}>
        <View style={styles.headerContent}>
          <View style={styles.headerTop}>
            <View />
            <TouchableOpacity
              onPress={() => navigation.navigate("NotificationScreen")}
              style={styles.notifBtn}
              activeOpacity={0.8}
            >
              <Ionicons name="notifications-outline" size={24} color="#FFFFFF" />
              {stats?.notifikasi_belum_dibaca > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{stats.notifikasi_belum_dibaca}</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>

          <Text style={styles.greeting}>Selamat Datang</Text>
          <Text style={styles.userName} numberOfLines={1}>
            {profil?.name ?? "---"}
          </Text>
          <View style={styles.nimRow}>
            <Text style={styles.nimText}>{profil?.nim ?? "---"}</Text>
            <Text style={styles.nimText}>{profil?.jurusan ?? "---"}</Text>
          </View>
        </View>
      </View>

      {/* Quick Actions */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Menu Utama</Text>
        <View style={styles.menuGrid}>
          <MenuBtn
            icon="calendar-outline" color={Colors.primaryLight}
            label="Buat Reservasi" onPress={() => navigation.navigate("Reservasi")}
          />
          <MenuBtn
            icon="document-text-outline" color={Colors.secondary}
            label="Rekam Medis" onPress={() => navigation.navigate("RekamMedis")}
          />
          <MenuBtn
            icon="shield-checkmark-outline" color={Colors.primary}
            label="Surat Sakit" onPress={() => navigation.navigate("SuratSakit")}
          />
          <MenuBtn
            icon="notifications-outline" color={Colors.warning}
            label="Notifikasi" onPress={() => navigation.navigate("NotificationScreen")}
          />
          <MenuBtn
            icon="time-outline" color={Colors.warning}
            label="Pending SKS" onPress={() => navigation.navigate("SuratSakit")}
          />
          <MenuBtn
            icon="checkmark-circle-outline" color={Colors.success}
            label="Terverifikasi" onPress={() => navigation.navigate("SuratSakit")}
          />
          <MenuBtn
            icon="medkit-outline" color={Colors.error}
            label="Kunjungan" onPress={() => navigation.navigate("RekamMedis")}
          />
          <MenuBtn
            icon="person-outline" color={Colors.textMuted}
            label="Profil" onPress={() => navigation.navigate("Profil")}
          />
        </View>
      </View>

      {/* Info Kunjungan */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Informasi Terkini</Text>
        <View style={styles.infoCard}>
          <InfoRow icon="medkit-outline" color={Colors.error}
            label="Kunjungan Terakhir" value={stats?.kunjungan_terakhir ?? "-"} />
          <InfoDivider />
          <InfoRow icon="calendar-outline" color={Colors.primary}
            label="Reservasi Aktif" value={`${stats?.reservasi_aktif ?? 0} jadwal`} />
          <InfoDivider />
          <InfoRow icon="notifications-outline" color={Colors.warning}
            label="Notifikasi Baru" value={`${stats?.notifikasi_belum_dibaca ?? 0} pesan`} />
        </View>
      </View>

      {/* Test Notifikasi */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Test Notifikasi</Text>
        <TouchableOpacity
          style={styles.testNotifBtn}
          activeOpacity={0.8}
          onPress={() => sendLocalNotification({
            title: "Test Notifikasi ✅",
            body: "Notifikasi lokal berhasil dikirim!",
            data: { screen: "NotificationScreen" },
          })}
        >
          <Ionicons name="notifications" size={20} color="#FFFFFF" />
          <Text style={styles.testNotifText}>Kirim Notifikasi Test</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.testNotifBtn, { backgroundColor: Colors.secondary, marginTop: Spacing.sm }]}
          activeOpacity={0.8}
          onPress={() => sendLocalNotification({
            title: "Surat Sakit Diverifikasi ✅",
            body: "Surat sakit kamu telah diverifikasi oleh klinik.",
            data: { screen: "SuratSakit" },
          })}
        >
          <Ionicons name="shield-checkmark" size={20} color="#FFFFFF" />
          <Text style={styles.testNotifText}>Test Notif Surat Sakit</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.testNotifBtn, { backgroundColor: Colors.warning, marginTop: Spacing.sm }]}
          activeOpacity={0.8}
          onPress={() => sendLocalNotification({
            title: "Reservasi Berhasil 📅",
            body: "Reservasi kamu dijadwalkan besok pukul 09.00 WIB.",
            data: { screen: "Reservasi" },
          })}
        >
          <Ionicons name="calendar" size={20} color="#FFFFFF" />
          <Text style={styles.testNotifText}>Test Notif Reservasi</Text>
        </TouchableOpacity>
      </View>

      <View style={{ height: 16 }} />
    </ScrollView>
  );
}

function MenuBtn({ icon, color, label, onPress }) {
  return (
    <TouchableOpacity style={styles.menuBtn} onPress={onPress} activeOpacity={0.86}>
      <View style={[styles.menuIcon, { backgroundColor: color + '12' }]}>
        <Ionicons name={icon} size={28} color={color} />
      </View>
      <Text style={styles.menuLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

function InfoRow({ icon, color, label, value }) {
  return (
    <View style={styles.infoRow}>
      <View style={[styles.infoIcon, { backgroundColor: color + '18' }]}>
        <Ionicons name={icon} size={16} color={color} />
      </View>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

function InfoDivider() {
  return <View style={{ height: 1, backgroundColor: Colors.divider, marginVertical: 4 }} />;
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.background },
  container: { paddingBottom: 24 },
  centered: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: Colors.background },
  loadingText: { marginTop: 12, color: Colors.textSecondary, fontSize: Fonts.sizes.md },

  // Header
  headerBg: { backgroundColor: Colors.background, paddingHorizontal: 15, paddingBottom: 18 },
  headerContent: {
    minHeight: 167,
    backgroundColor: Colors.primary,
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
    paddingTop: 22,
    paddingHorizontal: 22,
    paddingBottom: 18,
  },
  headerTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  notifBtn: { position: "relative", padding: 4, alignSelf: "flex-end" },
  badge: {
    position: "absolute", top: 0, right: 0,
    backgroundColor: Colors.error, minWidth: 17, height: 17,
    borderRadius: 9, justifyContent: "center", alignItems: "center",
    paddingHorizontal: 4,
    borderWidth: 1.5, borderColor: Colors.primary,
  },
  badgeText: { fontSize: 9, color: "#FFFFFF", fontWeight: "700" },
  greeting: { fontSize: 25, color: "#FFFFFF", fontWeight: Fonts.weights.bold, marginTop: 4 },
  userName: { fontSize: Fonts.sizes.lg, fontWeight: Fonts.weights.regular, color: "#FFFFFF", marginTop: 18 },
  nimRow: { marginTop: 2 },
  nimText: { fontSize: Fonts.sizes.md, color: "rgba(255,255,255,0.92)", lineHeight: 18 },

  // Section
  section: { paddingHorizontal: Spacing.xl, marginTop: Spacing.xl },
  sectionTitle: {
    fontSize: Fonts.sizes.md, fontWeight: Fonts.weights.bold,
    color: Colors.textPrimary, marginBottom: Spacing.md,
  },

  // Menu
  menuGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 20,
  },
  menuBtn: {
    width: "22.5%",
    minHeight: 94,
    alignItems: "center",
  },
  menuIcon: {
    width: 58, height: 58, borderRadius: 29,
    justifyContent: "center", alignItems: "center",
  },
  menuLabel: {
    fontSize: Fonts.sizes.xs,
    fontWeight: Fonts.weights.semiBold,
    color: Colors.textPrimary,
    textAlign: "center",
    lineHeight: 14,
    marginTop: 9,
  },

  // Info card
  infoCard: {
    backgroundColor: "#FFFFFF", borderRadius: Radius.lg,
    padding: Spacing.md, ...Shadow.sm,
  },
  infoRow: { flexDirection: "row", alignItems: "center", paddingVertical: Spacing.sm, gap: 10 },
  infoIcon: {
    width: 32, height: 32, borderRadius: 16,
    justifyContent: "center", alignItems: "center",
  },
  infoLabel: { flex: 1, fontSize: Fonts.sizes.sm, color: Colors.textSecondary },
  infoValue: { fontSize: Fonts.sizes.sm, fontWeight: Fonts.weights.semiBold, color: Colors.textPrimary },

  // Test Notifikasi
  testNotifBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: Spacing.sm, backgroundColor: Colors.primary,
    borderRadius: Radius.lg, height: 50, ...Shadow.sm,
  },
  testNotifText: {
    color: "#FFFFFF", fontSize: Fonts.sizes.md, fontWeight: Fonts.weights.bold,
  },
});
