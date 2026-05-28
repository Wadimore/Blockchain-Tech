import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Modal,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { Colors, Fonts, Radius, Shadow, Spacing } from "../constants/theme";
import { batalReservasi, buatReservasi, getDokterReservasi, getReservasi } from "../services/api";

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
const CANCELABLE_STATUS = ["aktif", "disetujui"];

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

function normalizeStatus(status) {
  return String(status || "").trim().toLowerCase();
}

function getStatusMeta(status) {
  const normalized = normalizeStatus(status);
  if (normalized === "aktif" || normalized === "menunggu") {
    return { label: "Menunggu", bg: Colors.warningBg, color: Colors.warning };
  }
  if (normalized === "disetujui" || normalized === "terkonfirmasi") {
    return { label: "Terkonfirmasi", bg: Colors.successBg, color: Colors.success };
  }
  if (normalized === "dibatalkan") {
    return { label: "Dibatalkan", bg: Colors.errorBg, color: Colors.error };
  }
  if (normalized === "selesai") {
    return { label: "Selesai", bg: Colors.primaryBg, color: Colors.primary };
  }
  if (normalized === "ditolak") {
    return { label: "Ditolak", bg: Colors.errorBg, color: Colors.error };
  }
  return { label: status || "-", bg: Colors.background, color: Colors.textSecondary };
}

function canCancelReservasi(status) {
  return CANCELABLE_STATUS.includes(normalizeStatus(status));
}

export default function ReservasiScreen() {
  const [tab, setTab] = useState("buat"); // "buat" | "riwayat"
  const [reservasiList, setReservasiList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [cancellingId, setCancellingId] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [dokterList, setDokterList] = useState([]);
  const [dokterLoading, setDokterLoading] = useState(false);
  const [showDokterPicker, setShowDokterPicker] = useState(false);

  // Form state
  const [selectedTanggal, setSelectedTanggal] = useState(null);
  const [selectedJam, setSelectedJam] = useState(null);
  const [selectedJenis, setSelectedJenis] = useState(null);
  const [selectedDokter, setSelectedDokter] = useState(null);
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

  const loadDokter = async () => {
    setDokterLoading(true);
    try {
      const res = await getDokterReservasi();
      if (res.success) {
        const list = Array.isArray(res.data) ? res.data : [];
        setDokterList(list);
        setSelectedDokter((current) => current || list[0] || null);
      }
    } finally {
      setDokterLoading(false);
    }
  };

  useEffect(() => {
    loadDokter();
  }, []);

  useEffect(() => {
    if (tab === "riwayat") loadReservasi();
  }, [tab]);

  const handleBuat = async () => {
    if (!selectedTanggal || !selectedJam || !selectedJenis || !selectedDokter) {
      Alert.alert("Perhatian", "Pilih tanggal, jam, jenis pemeriksaan, dan dokter.");
      return;
    }
    setSubmitting(true);
    try {
      const tgl = TANGGAL_LIST.find(t => t.key === selectedTanggal);
      const res = await buatReservasi({
        tanggal: selectedTanggal,
        jam: selectedJam,
        keluhan: catatan,
        jenis_pemeriksaan: selectedJenis,
        dokter_id: selectedDokter.id,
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
        setSelectedDokter(dokterList[0] || null);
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

  const openDokterPicker = () => {
    if (!dokterList.length && !dokterLoading) loadDokter();
    setShowDokterPicker(true);
  };

  const handleCancelReservasi = (item) => {
    setCancelTarget(item);
  };

  const confirmCancelReservasi = async () => {
    if (!cancelTarget?.id) return;

    const id = cancelTarget.id;
    setCancellingId(id);
    try {
      const res = await batalReservasi(id);
      if (res.success) {
        setReservasiList((prev) => prev.map((r) => (
          r.id === id ? { ...r, status: "dibatalkan" } : r
        )));
        setCancelTarget(null);
        Alert.alert("Berhasil", res.message || "Reservasi berhasil dibatalkan.");
      } else {
        Alert.alert("Gagal", res.message || "Reservasi tidak dapat dibatalkan.");
      }
    } catch {
      Alert.alert("Gagal", "Tidak dapat terhubung ke server. Periksa koneksi internet.");
    } finally {
      setCancellingId(null);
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

          {/* Pilih Dokter */}
          <SectionLabel icon="person-circle-outline" title="Pilih Dokter" />
          <TouchableOpacity
            style={styles.dokterSelect}
            onPress={openDokterPicker}
            activeOpacity={0.8}
          >
            <View style={styles.dokterAvatar}>
              <Ionicons name="medical-outline" size={22} color={Colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.dokterSelectName}>
                {selectedDokter?.name || "Pilih dokter klinik"}
              </Text>
              <Text style={styles.dokterSelectMeta}>
                {selectedDokter?.spesialis || "Daftar dokter dari klinik"}
              </Text>
            </View>
            {dokterLoading ? (
              <ActivityIndicator size="small" color={Colors.primary} />
            ) : (
              <Ionicons name="chevron-down" size={20} color={Colors.textMuted} />
            )}
          </TouchableOpacity>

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
            reservasiList.map(r => (
              <ReservasiCard
                key={r.id}
                item={r}
                cancelling={cancellingId === r.id}
                onCancel={() => handleCancelReservasi(r)}
              />
            ))
          )}
        </ScrollView>
      )}

      <Modal visible={!!cancelTarget} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.confirmBox}>
            <View style={styles.confirmIcon}>
              <Ionicons name="alert-circle-outline" size={34} color={Colors.error} />
            </View>
            <Text style={styles.confirmTitle}>Batalkan Reservasi?</Text>
            <Text style={styles.confirmText}>
              Reservasi antrian {cancelTarget?.nomor_antrian ?? "-"} pada {cancelTarget?.tanggal_display ?? cancelTarget?.tanggal ?? "-"} pukul {cancelTarget?.jam ?? "-"} akan dibatalkan.
            </Text>
            <View style={styles.confirmActions}>
              <TouchableOpacity
                style={styles.keepBtn}
                onPress={() => setCancelTarget(null)}
                disabled={!!cancellingId}
                activeOpacity={0.8}
              >
                <Text style={styles.keepBtnText}>Tidak</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.confirmCancelBtn, !!cancellingId && styles.btnDisabled]}
                onPress={confirmCancelReservasi}
                disabled={!!cancellingId}
                activeOpacity={0.8}
              >
                {cancellingId ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.confirmCancelText}>Batalkan</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={showDokterPicker} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.pickerBox}>
            <View style={styles.pickerHeader}>
              <View>
                <Text style={styles.pickerTitle}>Pilih Dokter</Text>
                <Text style={styles.pickerSubtitle}>Reservasi akan dikirim ke dokter pilihan Anda.</Text>
              </View>
              <TouchableOpacity
                style={styles.closePickerBtn}
                onPress={() => setShowDokterPicker(false)}
                activeOpacity={0.8}
              >
                <Ionicons name="close" size={20} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {dokterLoading ? (
              <ActivityIndicator color={Colors.primary} style={{ marginVertical: Spacing.xl }} />
            ) : dokterList.length === 0 ? (
              <View style={styles.pickerEmpty}>
                <Ionicons name="person-circle-outline" size={42} color={Colors.border} />
                <Text style={styles.pickerEmptyText}>Daftar dokter belum tersedia.</Text>
                <TouchableOpacity style={styles.retryPickerBtn} onPress={loadDokter} activeOpacity={0.8}>
                  <Ionicons name="refresh" size={16} color="#FFFFFF" />
                  <Text style={styles.retryPickerText}>Muat Ulang</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <ScrollView style={styles.pickerList} showsVerticalScrollIndicator={false}>
                {dokterList.map((dokter) => {
                  const active = selectedDokter?.id === dokter.id;
                  return (
                    <TouchableOpacity
                      key={dokter.id}
                      style={[styles.dokterOption, active && styles.dokterOptionActive]}
                      onPress={() => {
                        setSelectedDokter(dokter);
                        setShowDokterPicker(false);
                      }}
                      activeOpacity={0.8}
                    >
                      <View style={[styles.dokterOptionIcon, active && styles.dokterOptionIconActive]}>
                        <Ionicons
                          name={active ? "checkmark-circle" : "person-circle-outline"}
                          size={22}
                          color={active ? "#FFFFFF" : Colors.primary}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.dokterOptionName, active && styles.dokterOptionNameActive]}>
                          {dokter.name}
                        </Text>
                        <Text style={styles.dokterOptionMeta}>
                          {dokter.spesialis || "Dokter Klinik"}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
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

function ReservasiCard({ item, cancelling, onCancel }) {
  const statusMeta = getStatusMeta(item.status);
  const showCancel = item.id && canCancelReservasi(item.status);
  return (
    <View style={[styles.rCard, Shadow.sm]}>
      <View style={styles.rCardHeader}>
        <View style={styles.antrianBox}>
          <Text style={styles.antrianLabel}>Antrian</Text>
          <Text style={styles.antrianNum}>{item.nomor_antrian}</Text>
        </View>
        <View style={{ flex: 1, paddingLeft: 12 }}>
          <Text style={styles.rJenis}>{item.jenis || item.tipe || "Reservasi Klinik"}</Text>
          <Text style={styles.rDokter}>{item.nama_dokter || "Dokter Klinik"}</Text>
        </View>
        <View style={[styles.rStatus, { backgroundColor: statusMeta.bg }]}>
          <Text style={[styles.rStatusText, { color: statusMeta.color }]}>
            {statusMeta.label}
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
      {item.keluhan && item.keluhan !== '-' && (
        <Text style={styles.rCatatan}>Keluhan: {item.keluhan}</Text>
      )}
      {showCancel && (
        <TouchableOpacity
          style={[styles.cancelBtn, cancelling && styles.btnDisabled]}
          onPress={onCancel}
          disabled={cancelling}
          activeOpacity={0.8}
        >
          {cancelling ? (
            <ActivityIndicator size="small" color={Colors.error} />
          ) : (
            <>
              <Ionicons name="close-circle-outline" size={17} color={Colors.error} />
              <Text style={styles.cancelBtnText}>Batalkan Reservasi</Text>
            </>
          )}
        </TouchableOpacity>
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
  dokterSelect: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    backgroundColor: "#FFFFFF",
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.border,
    padding: Spacing.md,
    marginBottom: Spacing.xl,
    ...Shadow.sm,
  },
  dokterAvatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: Colors.primaryBg,
    justifyContent: "center",
    alignItems: "center",
  },
  dokterSelectName: {
    fontSize: Fonts.sizes.md,
    fontWeight: Fonts.weights.bold,
    color: Colors.textPrimary,
  },
  dokterSelectMeta: {
    fontSize: Fonts.sizes.xs,
    color: Colors.textSecondary,
    marginTop: 2,
  },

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
  cancelBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 6, borderWidth: 1.5, borderColor: Colors.error,
    borderRadius: Radius.md, minHeight: 40, marginTop: Spacing.md,
    backgroundColor: Colors.errorBg,
  },
  cancelBtnText: {
    fontSize: Fonts.sizes.sm, fontWeight: Fonts.weights.bold,
    color: Colors.error,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    alignItems: "center",
    padding: Spacing.xl,
  },
  confirmBox: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: Radius.xl,
    padding: Spacing.xxl,
    alignItems: "center",
    ...Shadow.lg,
  },
  confirmIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.errorBg,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  confirmTitle: {
    fontSize: Fonts.sizes.xl,
    fontWeight: Fonts.weights.bold,
    color: Colors.textPrimary,
    marginBottom: Spacing.sm,
    textAlign: "center",
  },
  confirmText: {
    fontSize: Fonts.sizes.sm,
    color: Colors.textSecondary,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: Spacing.xl,
  },
  confirmActions: { flexDirection: "row", gap: Spacing.sm, width: "100%" },
  keepBtn: {
    flex: 1,
    height: 46,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
  },
  keepBtnText: {
    fontSize: Fonts.sizes.md,
    fontWeight: Fonts.weights.bold,
    color: Colors.textSecondary,
  },
  confirmCancelBtn: {
    flex: 1,
    height: 46,
    borderRadius: Radius.md,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: Colors.error,
  },
  confirmCancelText: {
    fontSize: Fonts.sizes.md,
    fontWeight: Fonts.weights.bold,
    color: "#FFFFFF",
  },
  pickerBox: {
    width: "100%",
    maxHeight: "78%",
    backgroundColor: "#FFFFFF",
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    ...Shadow.lg,
  },
  pickerHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  pickerTitle: {
    fontSize: Fonts.sizes.lg,
    fontWeight: Fonts.weights.bold,
    color: Colors.textPrimary,
  },
  pickerSubtitle: {
    fontSize: Fonts.sizes.xs,
    color: Colors.textSecondary,
    marginTop: 2,
    maxWidth: 240,
  },
  closePickerBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.background,
    justifyContent: "center",
    alignItems: "center",
  },
  dokterOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    backgroundColor: "#FFFFFF",
  },
  pickerList: { maxHeight: 360 },
  dokterOptionActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryBg,
  },
  dokterOptionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primaryBg,
    justifyContent: "center",
    alignItems: "center",
  },
  dokterOptionIconActive: {
    backgroundColor: Colors.primary,
  },
  dokterOptionName: {
    fontSize: Fonts.sizes.md,
    fontWeight: Fonts.weights.semiBold,
    color: Colors.textPrimary,
  },
  dokterOptionNameActive: { color: Colors.primary },
  dokterOptionMeta: {
    fontSize: Fonts.sizes.xs,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  pickerEmpty: { alignItems: "center", paddingVertical: Spacing.xl, gap: Spacing.sm },
  pickerEmptyText: { fontSize: Fonts.sizes.sm, color: Colors.textMuted },
  retryPickerBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 9,
    marginTop: Spacing.xs,
  },
  retryPickerText: {
    fontSize: Fonts.sizes.sm,
    fontWeight: Fonts.weights.bold,
    color: "#FFFFFF",
  },

  empty: { alignItems: "center", paddingVertical: 60, gap: 12 },
  emptyText: { fontSize: Fonts.sizes.md, color: Colors.textMuted },
});
