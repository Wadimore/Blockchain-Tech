import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator, Alert, Animated, Dimensions, Image,
  Modal, PanResponder, ScrollView, StyleSheet,
  Text, TouchableOpacity, View,
} from "react-native";
import { Colors, Fonts, Radius, Shadow, Spacing } from "../constants/theme";
import { getDashboardStats, getProfil, logout } from "../services/api";

const SCREEN_W = Dimensions.get("window").width;
const CROP_SIZE = SCREEN_W - 80;

export default function ProfileScreen({ navigation }) {
  const [profil, setProfil] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [photoUri, setPhotoUri] = useState(null);
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [cropModal, setCropModal] = useState(false);
  const [rawImage, setRawImage] = useState(null);
  const [imgSize, setImgSize] = useState({ w: CROP_SIZE, h: CROP_SIZE });

  const translateX = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(0)).current;
  const lastPos = useRef({ x: 0, y: 0 });

  useEffect(() => {
    Promise.all([getProfil(), getDashboardStats()]).then(([pRes, sRes]) => {
      if (pRes.success) setProfil(pRes.data);
      if (sRes.success) setStats(sRes.data);
    }).finally(() => setLoading(false));
  }, []);

  const handleLogout = () => {
    Alert.alert("Keluar Aplikasi", "Apakah Anda yakin ingin keluar?", [
      { text: "Batal", style: "cancel" },
      { text: "Keluar", style: "destructive", onPress: async () => { await logout(); navigation.replace("Login"); } },
    ]);
  };

  const getInitials = (nama) => {
    if (!nama) return "?";
    const parts = nama.trim().split(" ");
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return nama[0].toUpperCase();
  };

  const openPicker = async (useCamera) => {
    setShowPhotoModal(false);
    const permFn = useCamera
      ? ImagePicker.requestCameraPermissionsAsync
      : ImagePicker.requestMediaLibraryPermissionsAsync;
    const { status } = await permFn();
    if (status !== "granted") {
      Alert.alert("Izin Diperlukan", "Izinkan akses " + (useCamera ? "kamera" : "galeri"));
      return;
    }
    const launchFn = useCamera ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
    const result = await launchFn({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: false,
      quality: 1,
    });
    if (!result.canceled) {
      const asset = result.assets[0];
      const ratio = asset.width / asset.height;
      // Hitung ukuran gambar agar minimal memenuhi CROP_SIZE
      let w, h;
      if (ratio >= 1) {
        // landscape
        h = CROP_SIZE;
        w = CROP_SIZE * ratio;
      } else {
        // portrait
        w = CROP_SIZE;
        h = CROP_SIZE / ratio;
      }
      setImgSize({ w, h });
      setRawImage(asset.uri);
      // Reset posisi ke tengah
      const initX = -(w - CROP_SIZE) / 2;
      const initY = -(h - CROP_SIZE) / 2;
      translateX.setValue(initX);
      translateY.setValue(initY);
      lastPos.current = { x: initX, y: initY };
      setCropModal(true);
    }
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        translateX.setOffset(lastPos.current.x);
        translateY.setOffset(lastPos.current.y);
        translateX.setValue(0);
        translateY.setValue(0);
      },
      onPanResponderMove: (_, gs) => {
        translateX.setValue(gs.dx);
        translateY.setValue(gs.dy);
      },
      onPanResponderRelease: (_, gs) => {
        const newX = lastPos.current.x + gs.dx;
        const newY = lastPos.current.y + gs.dy;
        // Batasi agar gambar tidak keluar dari kotak crop
        const minX = -(imgSize.w - CROP_SIZE);
        const minY = -(imgSize.h - CROP_SIZE);
        const clampedX = Math.min(0, Math.max(minX, newX));
        const clampedY = Math.min(0, Math.max(minY, newY));
        translateX.flattenOffset();
        translateY.flattenOffset();
        translateX.setValue(clampedX);
        translateY.setValue(clampedY);
        lastPos.current = { x: clampedX, y: clampedY };
      },
    })
  ).current;

  const handleCrop = () => {
    setPhotoUri(rawImage);
    setCropModal(false);
  };

  const removePhoto = () => {
    setShowPhotoModal(false);
    Alert.alert("Hapus Foto", "Hapus foto profil?", [
      { text: "Batal", style: "cancel" },
      { text: "Hapus", style: "destructive", onPress: () => setPhotoUri(null) },
    ]);
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <>
      <ScrollView style={styles.flex} contentContainerStyle={{ paddingBottom: 30 }} showsVerticalScrollIndicator={false}>

        {/* Header + Avatar */}
        <View style={styles.headerCard}>
          <TouchableOpacity style={styles.avatarContainer} onPress={() => setShowPhotoModal(true)} activeOpacity={0.85}>
            {photoUri ? (
              <Image source={{ uri: photoUri }} style={styles.avatarImage} />
            ) : (
              <View style={styles.avatarCircle}>
                <Text style={styles.avatarText}>{getInitials(profil?.name)}</Text>
              </View>
            )}
            <View style={styles.editBadge}>
              <Ionicons name="camera" size={12} color="#FFFFFF" />
            </View>
          </TouchableOpacity>
          <Text style={styles.namaTeks}>{profil?.name || "-"}</Text>
          <Text style={styles.nimTeks}>{profil?.nim || "-"}</Text>
          <View style={styles.unitChip}>
            <Text style={styles.unitChipText}>{profil?.jurusan || "Teknik Komputer"}</Text>
          </View>
        </View>

        {/* Stats Row */}
        {stats && (
          <View style={styles.statsRow}>
            <StatCard icon="document-text-outline" value={stats.total_rekam_medis} label="Rekam Medis" color={Colors.primary} bg={Colors.primaryBg} />
            <StatCard icon="document-outline" value={stats.total_sks} label="Surat Sakit" color={Colors.secondary} bg={Colors.secondaryBg} />
            <StatCard icon="shield-checkmark-outline" value={stats.sks_terverifikasi} label="Terverifikasi" color={Colors.success} bg={Colors.successBg} />
          </View>
        )}

        {/* Data Mahasiswa */}
        <View style={styles.card}>
          <View style={styles.sectionTitle}>
            <Ionicons name="school-outline" size={16} color={Colors.primary} />
            <Text style={styles.sectionTitleText}>Data Mahasiswa</Text>
          </View>
          <InfoRow icon="card-outline" label="NIM" value={profil?.nim} mono />
          <Divider />
          <InfoRow icon="person-outline" label="Nama Lengkap" value={profil?.name} />
          <Divider />
          <InfoRow icon="business-outline" label="Fakultas" value={profil?.fakultas} />
          <Divider />
          <InfoRow icon="school-outline" label="Program Studi" value={profil?.jurusan} />
          <Divider />
          <InfoRow icon="calendar-outline" label="Semester" value={profil?.semester ? `Semester ${profil.semester}` : "-"} />
          <Divider />
          <InfoRow icon="layers-outline" label="Angkatan" value={profil?.angkatan?.toString()} />
        </View>

        {/* Kontak */}
        <View style={styles.card}>
          <View style={styles.sectionTitle}>
            <Ionicons name="call-outline" size={16} color={Colors.primary} />
            <Text style={styles.sectionTitleText}>Kontak</Text>
          </View>
          <InfoRow icon="mail-outline" label="Email" value={profil?.email} />
          <Divider />
          <InfoRow icon="phone-portrait-outline" label="No. Telepon" value={profil?.phone} />
        </View>

        {/* Klinik Info */}
        <View style={styles.card}>
          <View style={styles.sectionTitle}>
            <Ionicons name="medical-outline" size={16} color={Colors.primary} />
            <Text style={styles.sectionTitleText}>Informasi Klinik</Text>
          </View>
          <View style={styles.klinikBox}>
            <Ionicons name="business" size={28} color={Colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={styles.klinikName}>Klinik Pratama Diponegoro I</Text>
              <Text style={styles.klinikDesc}>Jl. Prof. Soedarto SH, Tembalang, Semarang</Text>
              <Text style={styles.klinikDesc}>Universitas Diponegoro</Text>
            </View>
          </View>
        </View>

        {/* App Info */}
        <View style={styles.card}>
          <View style={styles.sectionTitle}>
            <Ionicons name="information-circle-outline" size={16} color={Colors.primary} />
            <Text style={styles.sectionTitleText}>Informasi Aplikasi</Text>
          </View>
          <InfoRow icon="code-slash-outline" label="Versi" value="1.0.0" />
          <Divider />
          <InfoRow icon="layers-outline" label="Teknologi" value="Hyperledger Fabric" />
          <Divider />
          <View style={styles.blockchainInfo}>
            <Ionicons name="lock-closed" size={14} color={Colors.blockchain} />
            <Text style={styles.blockchainInfoText}>
              Data Anda tersimpan aman dan terenkripsi di jaringan blockchain Hyperledger Fabric.
            </Text>
          </View>
        </View>

        {/* Logout */}
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} activeOpacity={0.8}>
          <Ionicons name="log-out-outline" size={22} color={Colors.error} />
          <Text style={styles.logoutText}>Keluar</Text>
        </TouchableOpacity>

        <Text style={styles.versionFooter}>UNDIP MedChain v1.0.0 · Teknik Komputer UNDIP</Text>
      </ScrollView>

      {/* Modal Pilih Foto */}
      <Modal visible={showPhotoModal} transparent animationType="slide" onRequestClose={() => setShowPhotoModal(false)}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setShowPhotoModal(false)}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Foto Profil</Text>
            <TouchableOpacity style={styles.modalOption} onPress={() => openPicker(true)}>
              <View style={[styles.modalOptionIcon, { backgroundColor: Colors.primaryBg }]}>
                <Ionicons name="camera-outline" size={22} color={Colors.primary} />
              </View>
              <Text style={styles.modalOptionText}>Ambil Foto</Text>
              <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.modalOption} onPress={() => openPicker(false)}>
              <View style={[styles.modalOptionIcon, { backgroundColor: Colors.secondaryBg }]}>
                <Ionicons name="image-outline" size={22} color={Colors.secondary} />
              </View>
              <Text style={styles.modalOptionText}>Pilih dari Galeri</Text>
              <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
            </TouchableOpacity>
            {photoUri && (
              <TouchableOpacity style={styles.modalOption} onPress={removePhoto}>
                <View style={[styles.modalOptionIcon, { backgroundColor: Colors.errorBg }]}>
                  <Ionicons name="trash-outline" size={22} color={Colors.error} />
                </View>
                <Text style={[styles.modalOptionText, { color: Colors.error }]}>Hapus Foto</Text>
                <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
              </TouchableOpacity>
            )}
            <TouchableOpacity style={styles.modalCancel} onPress={() => setShowPhotoModal(false)}>
              <Text style={styles.modalCancelText}>Batal</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Modal Crop */}
      <Modal visible={cropModal} animationType="slide" onRequestClose={() => setCropModal(false)}>
        <View style={styles.cropContainer}>
          <View style={styles.cropHeader}>
            <TouchableOpacity onPress={() => setCropModal(false)} style={styles.cropHeaderBtn}>
              <Ionicons name="close" size={26} color="#FFFFFF" />
            </TouchableOpacity>
            <Text style={styles.cropHeaderTitle}>Sesuaikan Foto</Text>
            <TouchableOpacity onPress={handleCrop} style={styles.cropDoneBtn}>
              <Text style={styles.cropDoneText}>Gunakan</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.cropArea}>
            {/* Kotak crop fixed — gambar yang digeser di dalamnya */}
            <View style={styles.cropBoxFixed}>
              <Animated.Image
                source={{ uri: rawImage }}
                style={{
                  width: imgSize.w,
                  height: imgSize.h,
                  transform: [{ translateX }, { translateY }],
                }}
                resizeMode="cover"
                {...panResponder.panHandlers}
              />
              {/* Grid overlay */}
              <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                <View style={styles.gridH1} />
                <View style={styles.gridH2} />
                <View style={styles.gridV1} />
                <View style={styles.gridV2} />
              </View>
              {/* Sudut */}
              <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                <View style={[styles.corner, styles.cornerTL]} />
                <View style={[styles.corner, styles.cornerTR]} />
                <View style={[styles.corner, styles.cornerBL]} />
                <View style={[styles.corner, styles.cornerBR]} />
              </View>
            </View>
          </View>

          <View style={styles.cropFooter}>
            <Ionicons name="hand-left-outline" size={18} color="rgba(255,255,255,0.5)" />
            <Text style={styles.cropHint}>Geser gambar untuk memilih area foto</Text>
          </View>
        </View>
      </Modal>
    </>
  );
}

function StatCard({ icon, value, label, color, bg }) {
  return (
    <View style={[styles.statCard, { backgroundColor: bg }]}>
      <Ionicons name={icon} size={20} color={color} style={{ marginBottom: 4 }} />
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function InfoRow({ icon, label, value, mono }) {
  return (
    <View style={styles.infoRow}>
      <View style={styles.infoLeft}>
        <Ionicons name={icon} size={15} color={Colors.textMuted} />
        <Text style={styles.infoLabel}>{label}</Text>
      </View>
      <Text style={[styles.infoValue, mono && styles.mono]}>{value || "-"}</Text>
    </View>
  );
}

function Divider() {
  return <View style={{ height: 1, backgroundColor: Colors.divider, marginVertical: 4 }} />;
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.background },
  centered: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: Colors.background },

  headerCard: {
    backgroundColor: Colors.primary, paddingTop: 52, paddingBottom: Spacing.xxl,
    alignItems: "center", paddingHorizontal: Spacing.xl,
  },
  avatarContainer: { position: "relative", marginBottom: Spacing.md },
  avatarCircle: {
    width: 88, height: 88, borderRadius: 44,
    backgroundColor: "rgba(255,255,255,0.25)",
    justifyContent: "center", alignItems: "center",
    borderWidth: 3, borderColor: "rgba(255,255,255,0.5)",
  },
  avatarImage: { width: 88, height: 88, borderRadius: 44, borderWidth: 3, borderColor: "rgba(255,255,255,0.5)" },
  avatarText: { fontSize: Fonts.sizes.xxxl, fontWeight: Fonts.weights.bold, color: "#FFFFFF" },
  editBadge: {
    position: "absolute", bottom: 0, right: 0,
    width: 26, height: 26, borderRadius: 13,
    backgroundColor: Colors.primaryLight,
    justifyContent: "center", alignItems: "center",
    borderWidth: 2, borderColor: "#FFFFFF",
  },
  namaTeks: { fontSize: Fonts.sizes.xl, fontWeight: Fonts.weights.bold, color: "#FFFFFF", marginBottom: 4 },
  nimTeks: { fontSize: Fonts.sizes.sm, color: "rgba(255,255,255,0.8)", marginBottom: 10 },
  unitChip: {
    backgroundColor: "rgba(255,255,255,0.2)", borderRadius: Radius.full,
    paddingHorizontal: Spacing.md, paddingVertical: 5,
  },
  unitChipText: { color: "#FFFFFF", fontSize: Fonts.sizes.sm, fontWeight: Fonts.weights.semiBold },

  statsRow: {
    flexDirection: "row", gap: Spacing.md, paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl, paddingBottom: Spacing.sm,
  },
  statCard: { flex: 1, borderRadius: Radius.lg, padding: Spacing.md, alignItems: "center" },
  statValue: { fontSize: Fonts.sizes.xl, fontWeight: Fonts.weights.bold },
  statLabel: { fontSize: Fonts.sizes.xs, color: Colors.textSecondary, textAlign: "center", marginTop: 2 },

  card: {
    backgroundColor: "#FFFFFF", borderRadius: Radius.lg, padding: Spacing.lg,
    marginHorizontal: Spacing.xl, marginTop: Spacing.md, ...Shadow.sm,
  },
  sectionTitle: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12 },
  sectionTitleText: { fontSize: Fonts.sizes.md, fontWeight: Fonts.weights.bold, color: Colors.textPrimary },
  infoRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 8 },
  infoLeft: { flexDirection: "row", alignItems: "center", gap: 6, flex: 1 },
  infoLabel: { fontSize: Fonts.sizes.sm, color: Colors.textSecondary },
  infoValue: { fontSize: Fonts.sizes.sm, fontWeight: Fonts.weights.semiBold, color: Colors.textPrimary, flex: 1, textAlign: "right" },
  mono: { fontFamily: "monospace" },

  klinikBox: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  klinikName: { fontSize: Fonts.sizes.md, fontWeight: Fonts.weights.bold, color: Colors.textPrimary, marginBottom: 2 },
  klinikDesc: { fontSize: Fonts.sizes.sm, color: Colors.textSecondary, lineHeight: 18 },

  blockchainInfo: {
    flexDirection: "row", gap: 6, backgroundColor: Colors.blockchainBg,
    borderRadius: Radius.md, padding: Spacing.md, marginTop: 8, alignItems: "flex-start",
  },
  blockchainInfoText: { flex: 1, fontSize: Fonts.sizes.xs, color: Colors.blockchain, lineHeight: 16 },

  logoutBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: Spacing.sm, marginHorizontal: Spacing.xl, marginTop: Spacing.xl,
    backgroundColor: Colors.errorBg, borderRadius: Radius.lg, height: 52,
    borderWidth: 1, borderColor: Colors.error,
  },
  logoutText: { fontSize: Fonts.sizes.md, fontWeight: Fonts.weights.bold, color: Colors.error },
  versionFooter: {
    textAlign: "center", marginTop: Spacing.xl, marginBottom: 8,
    fontSize: Fonts.sizes.xs, color: Colors.textMuted,
  },

  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  modalSheet: {
    backgroundColor: "#FFFFFF", borderTopLeftRadius: 24, borderTopRightRadius: 24,
    paddingHorizontal: Spacing.xl, paddingBottom: 36, paddingTop: 12,
  },
  modalHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: Colors.border, alignSelf: "center", marginBottom: 16 },
  modalTitle: { fontSize: Fonts.sizes.lg, fontWeight: Fonts.weights.bold, color: Colors.textPrimary, marginBottom: 16 },
  modalOption: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: Colors.divider },
  modalOptionIcon: { width: 42, height: 42, borderRadius: 21, justifyContent: "center", alignItems: "center" },
  modalOptionText: { flex: 1, fontSize: Fonts.sizes.md, fontWeight: Fonts.weights.medium, color: Colors.textPrimary },
  modalCancel: { marginTop: 16, height: 50, borderRadius: Radius.lg, backgroundColor: Colors.background, justifyContent: "center", alignItems: "center" },
  modalCancelText: { fontSize: Fonts.sizes.md, fontWeight: Fonts.weights.semiBold, color: Colors.textSecondary },

  cropContainer: { flex: 1, backgroundColor: "#111111" },
  cropHeader: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: Spacing.xl, paddingTop: 52, paddingBottom: Spacing.lg,
    backgroundColor: "#000000",
  },
  cropHeaderBtn: { padding: 8 },
  cropHeaderTitle: { fontSize: Fonts.sizes.lg, fontWeight: Fonts.weights.bold, color: "#FFFFFF" },
  cropDoneBtn: {
    backgroundColor: Colors.primary, borderRadius: Radius.md,
    paddingHorizontal: Spacing.md, paddingVertical: 8,
  },
  cropDoneText: { fontSize: Fonts.sizes.sm, fontWeight: Fonts.weights.bold, color: "#FFFFFF" },
  cropArea: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#111111" },
  cropBoxFixed: {
    width: CROP_SIZE, height: CROP_SIZE,
    overflow: "hidden",
    borderWidth: 2, borderColor: "#FFFFFF",
  },
  corner: { position: "absolute", width: 22, height: 22, borderColor: "#FFFFFF" },
  cornerTL: { top: -1, left: -1, borderTopWidth: 4, borderLeftWidth: 4 },
  cornerTR: { top: -1, right: -1, borderTopWidth: 4, borderRightWidth: 4 },
  cornerBL: { bottom: -1, left: -1, borderBottomWidth: 4, borderLeftWidth: 4 },
  cornerBR: { bottom: -1, right: -1, borderBottomWidth: 4, borderRightWidth: 4 },
  gridH1: { position: "absolute", top: "33%", left: 0, right: 0, height: 1, backgroundColor: "rgba(255,255,255,0.3)" },
  gridH2: { position: "absolute", top: "66%", left: 0, right: 0, height: 1, backgroundColor: "rgba(255,255,255,0.3)" },
  gridV1: { position: "absolute", left: "33%", top: 0, bottom: 0, width: 1, backgroundColor: "rgba(255,255,255,0.3)" },
  gridV2: { position: "absolute", left: "66%", top: 0, bottom: 0, width: 1, backgroundColor: "rgba(255,255,255,0.3)" },
  cropFooter: { flexDirection: "row", gap: 8, paddingVertical: Spacing.xl, alignItems: "center", justifyContent: "center", backgroundColor: "#000000" },
  cropHint: { fontSize: Fonts.sizes.sm, color: "rgba(255,255,255,0.5)" },
});