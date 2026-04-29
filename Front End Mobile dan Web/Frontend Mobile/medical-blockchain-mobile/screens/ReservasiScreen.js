import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { Colors, Fonts, Radius, Shadow, Spacing } from "../constants/theme";
import { buatReservasi, getReservasi } from "../services/api";

const JENIS_LIST = [
  "Pemeriksaan Umum",
  "Konsultasi Dokter",
  "Pemeriksaan Gigi",
  "Pemeriksaan Mata",
  "Pemeriksaan Laboratorium",
];

const JAM_LIST = [
  "08:00 - 09:00",
  "09:00 - 10:00",
  "10:00 - 11:00",
  "13:00 - 14:00",
  "14:00 - 15:00",
];

const TANGGAL_LIST = generateTanggal();

function generateTanggal() {
  const list = [];
  const days = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
  const months = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
    "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  const fullMonths = ["Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  const today = new Date();

  for (let i = 1; i <= 7; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    if (d.getDay() === 0) continue; // Skip Sunday
    list.push({
      key: d.toISOString().split("T")[0],
      day: days[d.getDay()],
      date: d.getDate(),
      month: months[d.getMonth()],
      display: `${d.getDate()} ${fullMonths[d.getMonth()]} ${d.getFullYear()}`,
    });
  }
  return list;
}

export default function ReservasiScreen() {
  const [tab, setTab] = useState("buat"); // "buat" | "riwayat"
  const [reservasiList, setReservasiList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Form state
  const [selectedTanggal, setSelectedTanggal] = useState(null);
  const [selectedJam, setSelectedJam] = useState(null);
  const [selectedJenis, setSelectedJenis] = useState(null);
  const [catatan, setCatatan] = useState("");

  const loadReservasi = async () => {
    setLoading(true);
    try {
      const res = await getReservasi();
      if (res.success) setReservasiList(res.data);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (tab === "riwayat") loadReservasi();
  }, [tab]);

  const handleBuat = async () => {
    if (!selectedTanggal || !selectedJam || !selectedJenis) {
      Alert.alert("Perhatian", "Pilih tanggal, jam, dan jenis pemeriksaan.");
      return;
    }
    setSubmitting(true);
    try {
      const tgl = TANGGAL_LIST.find(t => t.key === selectedTanggal);
      const res = await buatReservasi({
        tanggal: selectedTanggal,
        jam: selectedJam,
        keluhan: catatan,
      });
      if (res.success) {
        Alert.alert(
          "Reservasi Berhasil!",
          `Nomor antrian Anda: ${res.data.nomor_antrian}\nTanggal: ${tgl?.display ?? selectedTanggal}\nJam: ${selectedJam}`,
          [{ text: "Lihat Riwayat", onPress: () => { setTab("riwayat"); loadReservasi(); } },
           { text: "OK" }]
        );
        setSelectedTanggal(null);
        setSelectedJam(null);
        setSelectedJenis(null);
        setCatatan("");
      } else {
        Alert.alert("Gagal", res.message || "Reservasi gagal dibuat. Coba lagi.");
      }
    } catch {
      Alert.alert("Gagal", "Tidak dapat terhubung ke server. Periksa koneksi internet.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.flex}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Reservasi Pengobatan</Text>
        <Text style={styles.headerSub}>Klinik Pratama Diponegoro I</Text>
      </View>

      {/* Tabs */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tab, tab === "buat" && styles.tabActive]}
          onPress={() => setTab("buat")}
        >
          <Ionicons name="add-circle-outline" size={16} color={tab === "buat" ? Colors.primary : Colors.textMuted} />
          <Text style={[styles.tabText, tab === "buat" && styles.tabTextActive]}>Buat Reservasi</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, tab === "riwayat" && styles.tabActive]}
          onPress={() => setTab("riwayat")}
        >
          <Ionicons name="list-outline" size={16} color={tab === "riwayat" ? Colors.primary : Colors.textMuted} />
          <Text style={[styles.tabText, tab === "riwayat" && styles.tabTextActive]}>Riwayat</Text>
        </TouchableOpacity>
      </View>

      {tab === "buat" ? (
        <ScrollView contentContainerStyle={styles.formContainer} showsVerticalScrollIndicator={false}>
          {/* Pilih Tanggal */}
          <SectionLabel icon="calendar-outline" title="Pilih Tanggal" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.hScroll}>
            {TANGGAL_LIST.map(t => (
              <TouchableOpacity
                key={t.key}
                style={[styles.dateCard, selectedTanggal === t.key && styles.dateCardActive]}
                onPress={() => setSelectedTanggal(t.key)}
              >
                <Text style={[styles.dateDay, selectedTanggal === t.key && styles.dateTextActive]}>{t.day}</Text>
                <Text style={[styles.dateNum, selectedTanggal === t.key && styles.dateTextActive]}>{t.date}</Text>
                <Text style={[styles.dateMon, selectedTanggal === t.key && styles.dateTextActive]}>{t.month}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Pilih Jam */}
          <SectionLabel icon="time-outline" title="Pilih Waktu" />
          <View style={styles.chipGrid}>
            {JAM_LIST.map(j => (
              <TouchableOpacity
                key={j}
                style={[styles.chip, selectedJam === j && styles.chipActive]}
                onPress={() => setSelectedJam(j)}
              >
                <Text style={[styles.chipText, selectedJam === j && styles.chipTextActive]}>{j}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Pilih Jenis */}
          <SectionLabel icon="medkit-outline" title="Jenis Pemeriksaan" />
          <View style={styles.jenisList}>
            {JENIS_LIST.map(j => (
              <TouchableOpacity
                key={j}
                style={[styles.jenisItem, selectedJenis === j && styles.jenisItemActive]}
                onPress={() => setSelectedJenis(j)}
              >
                <Ionicons
                  name={selectedJenis === j ? "radio-button-on" : "radio-button-off"}
                  size={20}
                  color={selectedJenis === j ? Colors.primary : Colors.textMuted}
                />
                <Text style={[styles.jenisText, selectedJenis === j && styles.jenisTextActive]}>{j}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Catatan */}
          <SectionLabel icon="create-outline" title="Catatan Keluhan (opsional)" />
          <TextInput
            style={styles.textArea}
            placeholder="Ceritakan keluhan Anda secara singkat..."
            placeholderTextColor={Colors.textMuted}
            value={catatan}
            onChangeText={setCatatan}
            multiline
            numberOfLines={3}
          />

          {/* Info Dokter */}
          <View style={styles.dokterInfo}>
            <Ionicons name="person-circle-outline" size={18} color={Colors.primary} />
            <Text style={styles.dokterText}>Dokter: <Text style={{ fontWeight: '700' }}>dr. Budi Santoso, Sp.PD</Text></Text>
          </View>

          {/* Submit */}
          <TouchableOpacity
            style={[styles.submitBtn, submitting && styles.btnDisabled]}
            onPress={handleBuat}
            disabled={submitting}
            activeOpacity={0.8}
          >
            {submitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="calendar-outline" size={20} color="#FFFFFF" />
                <Text style={styles.submitBtnText}>Buat Reservasi</Text>
              </>
            )}
          </TouchableOpacity>

          <View style={{ height: 30 }} />
        </ScrollView>
      ) : (
        <ScrollView
          contentContainerStyle={styles.riwayatContainer}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadReservasi(); }} colors={[Colors.primary]} />}
        >
          {loading ? (
            <ActivityIndicator size="large" color={Colors.primary} style={{ marginTop: 40 }} />
          ) : reservasiList.length === 0 ? (
            <EmptyState icon="calendar-outline" message="Belum ada reservasi." />
          ) : (
            reservasiList.map(r => <ReservasiCard key={r.id} item={r} />)
          )}
        </ScrollView>
      )}
    </View>
  );
}

function SectionLabel({ icon, title }) {
  return (
    <View style={styles.sectionLabel}>
      <Ionicons name={icon} size={16} color={Colors.primary} />
      <Text style={styles.sectionLabelText}>{title}</Text>
    </View>
  );
}

function ReservasiCard({ item }) {
  const isConfirmed = item.status === "Terkonfirmasi";
  return (
    <View style={[styles.rCard, Shadow.sm]}>
      <View style={styles.rCardHeader}>
        <View style={styles.antrianBox}>
          <Text style={styles.antrianLabel}>Antrian</Text>
          <Text style={styles.antrianNum}>{item.nomor_antrian}</Text>
        </View>
        <View style={{ flex: 1, paddingLeft: 12 }}>
          <Text style={styles.rJenis}>{item.jenis}</Text>
          <Text style={styles.rDokter}>{item.nama_dokter}</Text>
        </View>
        <View style={[styles.rStatus, { backgroundColor: isConfirmed ? Colors.successBg : Colors.warningBg }]}>
          <Text style={[styles.rStatusText, { color: isConfirmed ? Colors.success : Colors.warning }]}>
            {item.status}
          </Text>
        </View>
      </View>
      <View style={styles.rCardFooter}>
        <Ionicons name="calendar-outline" size={13} color={Colors.textMuted} />
        <Text style={styles.rMeta}>{item.tanggal_display}</Text>
        <Text style={styles.rDot}>•</Text>
        <Ionicons name="time-outline" size={13} color={Colors.textMuted} />
        <Text style={styles.rMeta}>{item.jam}</Text>
        <Text style={styles.rDot}>•</Text>
        <Text style={styles.rMeta}>{item.klinik ?? 'Klinik Pratama Diponegoro I'}</Text>
      </View>
      {item.catatan && item.catatan !== '-' && (
        <Text style={styles.rCatatan}>Catatan: {item.catatan}</Text>
      )}
    </View>
  );
}

function EmptyState({ icon, message }) {
  return (
    <View style={styles.empty}>
      <Ionicons name={icon} size={56} color={Colors.border} />
      <Text style={styles.emptyText}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.background },
  header: {
    backgroundColor: Colors.primary, paddingTop: 52, paddingBottom: 16,
    paddingHorizontal: Spacing.xl,
  },
  headerTitle: { fontSize: Fonts.sizes.xl, fontWeight: Fonts.weights.bold, color: "#FFFFFF" },
  headerSub: { fontSize: Fonts.sizes.sm, color: "rgba(255,255,255,0.8)", marginTop: 2 },

  tabBar: {
    flexDirection: "row", backgroundColor: "#FFFFFF",
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  tab: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
    paddingVertical: 13, gap: 6, borderBottomWidth: 2, borderBottomColor: "transparent",
  },
  tabActive: { borderBottomColor: Colors.primary },
  tabText: { fontSize: Fonts.sizes.sm, color: Colors.textMuted, fontWeight: Fonts.weights.medium },
  tabTextActive: { color: Colors.primary, fontWeight: Fonts.weights.bold },

  formContainer: { padding: Spacing.xl },
  sectionLabel: {
    flexDirection: "row", alignItems: "center", gap: 6,
    marginBottom: Spacing.sm, marginTop: Spacing.md,
  },
  sectionLabelText: {
    fontSize: Fonts.sizes.md, fontWeight: Fonts.weights.semiBold,
    color: Colors.textPrimary,
  },

  hScroll: { marginBottom: Spacing.sm },
  dateCard: {
    width: 64, alignItems: "center", paddingVertical: 12, paddingHorizontal: 8,
    borderRadius: Radius.lg, backgroundColor: "#FFFFFF", marginRight: 8,
    borderWidth: 1.5, borderColor: Colors.border, ...Shadow.sm,
  },
  dateCardActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  dateDay: { fontSize: Fonts.sizes.xs, color: Colors.textSecondary, fontWeight: Fonts.weights.medium },
  dateNum: { fontSize: Fonts.sizes.xxl, fontWeight: Fonts.weights.bold, color: Colors.textPrimary, marginVertical: 2 },
  dateMon: { fontSize: Fonts.sizes.xs, color: Colors.textSecondary },
  dateTextActive: { color: "#FFFFFF" },

  chipGrid: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.sm, marginBottom: Spacing.xs },
  chip: {
    paddingVertical: 8, paddingHorizontal: 14,
    borderRadius: Radius.full, backgroundColor: "#FFFFFF",
    borderWidth: 1.5, borderColor: Colors.border,
  },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { fontSize: Fonts.sizes.sm, color: Colors.textSecondary, fontWeight: Fonts.weights.medium },
  chipTextActive: { color: "#FFFFFF", fontWeight: Fonts.weights.bold },

  jenisList: {
    backgroundColor: "#FFFFFF", borderRadius: Radius.lg, overflow: "hidden",
    borderWidth: 1, borderColor: Colors.border, marginBottom: Spacing.sm,
  },
  jenisItem: {
    flexDirection: "row", alignItems: "center", gap: 12,
    paddingVertical: 14, paddingHorizontal: Spacing.lg,
    borderBottomWidth: 1, borderBottomColor: Colors.divider,
  },
  jenisItemActive: { backgroundColor: Colors.primaryBg },
  jenisText: { fontSize: Fonts.sizes.md, color: Colors.textSecondary },
  jenisTextActive: { color: Colors.primary, fontWeight: Fonts.weights.semiBold },

  textArea: {
    backgroundColor: "#FFFFFF", borderRadius: Radius.md, borderWidth: 1.5,
    borderColor: Colors.border, padding: Spacing.md, fontSize: Fonts.sizes.md,
    color: Colors.textPrimary, textAlignVertical: "top", marginBottom: Spacing.md,
    minHeight: 80,
  },
  dokterInfo: {
    flexDirection: "row", alignItems: "center", gap: 8,
    backgroundColor: Colors.primaryBg, borderRadius: Radius.md,
    paddingHorizontal: Spacing.md, paddingVertical: 10, marginBottom: Spacing.xl,
  },
  dokterText: { fontSize: Fonts.sizes.sm, color: Colors.primary },

  submitBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    backgroundColor: Colors.primary, borderRadius: Radius.md, height: 52, gap: 8,
    ...Shadow.md,
  },
  btnDisabled: { opacity: 0.7 },
  submitBtnText: { color: "#FFFFFF", fontSize: Fonts.sizes.lg, fontWeight: Fonts.weights.bold },

  riwayatContainer: { padding: Spacing.xl },
  rCard: {
    backgroundColor: "#FFFFFF", borderRadius: Radius.lg, padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  rCardHeader: { flexDirection: "row", alignItems: "center", marginBottom: Spacing.sm },
  antrianBox: {
    backgroundColor: Colors.primary, borderRadius: Radius.md, paddingHorizontal: 12,
    paddingVertical: 8, alignItems: "center", minWidth: 64,
  },
  antrianLabel: { fontSize: 9, color: "rgba(255,255,255,0.8)", fontWeight: Fonts.weights.semiBold },
  antrianNum: { fontSize: Fonts.sizes.xl, fontWeight: Fonts.weights.bold, color: "#FFFFFF" },
  rJenis: { fontSize: Fonts.sizes.md, fontWeight: Fonts.weights.bold, color: Colors.textPrimary },
  rDokter: { fontSize: Fonts.sizes.sm, color: Colors.textSecondary, marginTop: 2 },
  rStatus: { borderRadius: Radius.sm, paddingHorizontal: 8, paddingVertical: 4 },
  rStatusText: { fontSize: Fonts.sizes.xs, fontWeight: Fonts.weights.bold },
  rCardFooter: { flexDirection: "row", alignItems: "center", gap: 4, flexWrap: "wrap" },
  rMeta: { fontSize: Fonts.sizes.xs, color: Colors.textSecondary },
  rDot: { color: Colors.textMuted, fontSize: Fonts.sizes.xs },
  rCatatan: {
    fontSize: Fonts.sizes.xs, color: Colors.textSecondary, fontStyle: "italic",
    marginTop: 6, paddingTop: 6, borderTopWidth: 1, borderTopColor: Colors.divider,
  },

  empty: { alignItems: "center", paddingVertical: 60, gap: 12 },
  emptyText: { fontSize: Fonts.sizes.md, color: Colors.textMuted },
});
