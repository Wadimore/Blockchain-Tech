import { Ionicons } from "@expo/vector-icons";
import { useRef, useState } from "react";
import {
  ActivityIndicator, Alert,
  KeyboardAvoidingView, Linking, Modal, Platform,
  ScrollView, StyleSheet,
  Text, TextInput, TouchableOpacity,
  View,
} from "react-native";
import { Colors, Fonts, Radius, Shadow, Spacing } from "../constants/theme";
import { register } from "../services/api";

const FAKULTAS_LIST = [
  "Fakultas Teknik",
  "Fakultas Kedokteran",
  "Fakultas Hukum",
  "Fakultas Ekonomika dan Bisnis",
  "Fakultas Ilmu Sosial dan Ilmu Politik",
  "Fakultas Ilmu Budaya",
  "Fakultas Sains dan Matematika",
  "Fakultas Kesehatan Masyarakat",
  "Fakultas Peternakan dan Pertanian",
  "Fakultas Perikanan dan Ilmu Kelautan",
  "Fakultas Psikologi",
  "Sekolah Vokasi",
];

function InputField({ label, icon, field, placeholder, keyboardType, secureText, showPass, value, onChange, onSubmitEditing, inputRef, returnKeyType }) {
  return (
    <View style={styles.inputGroup}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.inputRow}>
        <Ionicons name={icon} size={17} color={Colors.textMuted} style={styles.inputIcon} />
        <TextInput
          ref={inputRef}
          style={[styles.input, secureText && { flex: 1 }]}
          placeholder={placeholder}
          placeholderTextColor={Colors.textMuted}
          value={value}
          onChangeText={onChange}
          keyboardType={keyboardType || "default"}
          secureTextEntry={secureText && !showPass}
          autoCapitalize={field === "email" || field === "nim" ? "none" : "words"}
          onSubmitEditing={onSubmitEditing}
          returnKeyType={returnKeyType || "next"}
          blurOnSubmit={false}
        />
      </View>
    </View>
  );
}

export default function RegisterScreen({ navigation }) {
  const [form, setForm] = useState({
    nama: "", nim: "", email: "", telepon: "",
    fakultas: "", jurusan: "", angkatan: "", password: "", konfirmPassword: "",
  });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [registerResult, setRegisterResult] = useState(null);
  const [showFakultasPicker, setShowFakultasPicker] = useState(false);

  const scrollRef = useRef(null);

  // Refs untuk setiap input
  const nimRef = useRef(null);
  const emailRef = useRef(null);
  const teleponRef = useRef(null);
  const jurusanRef = useRef(null);
  const angkatanRef = useRef(null);
  const passwordRef = useRef(null);
  const konfirmRef = useRef(null);

  const set = (key) => (val) => setForm(f => ({ ...f, [key]: val }));

  const scrollToBottom = () => {
    setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 300);
  };

  const handleRegister = async () => {
    const { nama, nim, email, telepon, fakultas, jurusan, password, konfirmPassword } = form;
    if (!nama || !nim || !email || !telepon || !fakultas || !jurusan || !password) {
      Alert.alert("Perhatian", "Semua kolom wajib diisi.");
      return;
    }
    if (password !== konfirmPassword) {
      Alert.alert("Perhatian", "Password dan konfirmasi password tidak sama.");
      return;
    }
    if (password.length < 8) {
      Alert.alert("Perhatian", "Password minimal 8 karakter.");
      return;
    }
    setLoading(true);
    try {
      const res = await register(form);
      if (res.success) {
        setRegisterResult(res);
        setShowSuccess(true);
      } else {
        Alert.alert("Gagal", res.message);
      }
    } catch (e) {
      Alert.alert("Error", "Terjadi kesalahan. Coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  const emailNotSent =
    registerResult?.data?.email_sent === false ||
    registerResult?.message?.toLowerCase?.().includes("email belum dikirim");
  const verificationUrl = registerResult?.data?.verification_url;

  return (
    <>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 64 : 0}
      >
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.infoBox}>
            <Ionicons name="information-circle" size={18} color={Colors.primary} />
            <Text style={styles.infoText}>
              Daftarkan diri Anda sebagai mahasiswa UNDIP untuk mengakses rekam medis dan surat keterangan sakit.
            </Text>
          </View>

          {/* Data Pribadi */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Data Pribadi</Text>
            <InputField
              label="Nama Lengkap *" icon="person-outline" field="nama"
              placeholder="Sesuai KTM" value={form.nama} onChange={set("nama")}
              onSubmitEditing={() => nimRef.current?.focus()}
            />
            <InputField
              label="NIM *" icon="card-outline" field="nim"
              placeholder="Nomor Induk Mahasiswa" keyboardType="numeric"
              value={form.nim} onChange={set("nim")} inputRef={nimRef}
              onSubmitEditing={() => emailRef.current?.focus()}
            />
            <InputField
              label="Email *" icon="mail-outline" field="email"
              placeholder="Email aktif" keyboardType="email-address"
              value={form.email} onChange={set("email")} inputRef={emailRef}
              onSubmitEditing={() => teleponRef.current?.focus()}
            />
            <InputField
              label="No. Telepon / WhatsApp *" icon="call-outline" field="telepon"
              placeholder="08xx-xxxx-xxxx" keyboardType="phone-pad"
              value={form.telepon} onChange={set("telepon")} inputRef={teleponRef}
              onSubmitEditing={() => setShowFakultasPicker(true)}
            />
          </View>

          {/* Data Akademik */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Data Akademik</Text>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Fakultas *</Text>
              <TouchableOpacity
                style={styles.selectRow}
                onPress={() => setShowFakultasPicker(true)}
                activeOpacity={0.8}
              >
                <Ionicons name="school-outline" size={17} color={Colors.textMuted} style={styles.inputIcon} />
                <Text style={[styles.selectText, !form.fakultas && styles.selectPlaceholder]}>
                  {form.fakultas || "Pilih fakultas"}
                </Text>
                <Ionicons name="chevron-down" size={18} color={Colors.textMuted} />
              </TouchableOpacity>
            </View>
            <InputField
              label="Jurusan/Program Studi *" icon="library-outline" field="jurusan"
              placeholder="Contoh: Teknik Komputer"
              value={form.jurusan} onChange={set("jurusan")} inputRef={jurusanRef}
              onSubmitEditing={() => angkatanRef.current?.focus()}
            />
            <InputField
              label="Angkatan *" icon="calendar-outline" field="angkatan"
              placeholder="Contoh: 2022" keyboardType="numeric"
              value={form.angkatan} onChange={set("angkatan")} inputRef={angkatanRef}
              onSubmitEditing={() => {
                passwordRef.current?.focus();
                scrollToBottom();
              }}
            />
          </View>

          {/* Password */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Password</Text>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Password * (min. 8 karakter)</Text>
              <View style={styles.inputRow}>
                <Ionicons name="lock-closed-outline" size={17} color={Colors.textMuted} style={styles.inputIcon} />
                <TextInput
                  ref={passwordRef}
                  style={[styles.input, { flex: 1 }]}
                  placeholder="Buat password"
                  placeholderTextColor={Colors.textMuted}
                  value={form.password}
                  onChangeText={set("password")}
                  secureTextEntry={!showPass}
                  autoCapitalize="none"
                  returnKeyType="next"
                  blurOnSubmit={false}
                  onFocus={scrollToBottom}
                  onSubmitEditing={() => konfirmRef.current?.focus()}
                />
                <TouchableOpacity onPress={() => setShowPass(!showPass)} style={styles.eyeBtn}>
                  <Ionicons name={showPass ? "eye-off-outline" : "eye-outline"} size={18} color={Colors.textMuted} />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Konfirmasi Password *</Text>
              <View style={styles.inputRow}>
                <Ionicons name="lock-closed-outline" size={17} color={Colors.textMuted} style={styles.inputIcon} />
                <TextInput
                  ref={konfirmRef}
                  style={[styles.input, { flex: 1 }]}
                  placeholder="Ulangi password"
                  placeholderTextColor={Colors.textMuted}
                  value={form.konfirmPassword}
                  onChangeText={set("konfirmPassword")}
                  secureTextEntry={!showPass}
                  autoCapitalize="none"
                  returnKeyType="done"
                  onFocus={scrollToBottom}
                  onSubmitEditing={handleRegister}
                />
              </View>
            </View>
          </View>

          {/* Submit */}
          <TouchableOpacity
            style={[styles.registerBtn, loading && styles.btnDisabled]}
            onPress={handleRegister}
            activeOpacity={0.8}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="person-add-outline" size={20} color="#FFFFFF" />
                <Text style={styles.registerBtnText}>Daftar Sekarang</Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backText}>
              Sudah punya akun? <Text style={styles.backLink}>Masuk</Text>
            </Text>
          </TouchableOpacity>

          {/* Extra padding agar tidak tertutup keyboard */}
          <View style={{ height: 120 }} />
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal visible={showFakultasPicker} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.pickerBox}>
            <View style={styles.pickerHeader}>
              <Text style={styles.pickerTitle}>Pilih Fakultas</Text>
              <TouchableOpacity onPress={() => setShowFakultasPicker(false)} style={styles.pickerCloseBtn}>
                <Ionicons name="close" size={22} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.pickerList} showsVerticalScrollIndicator={false}>
              {FAKULTAS_LIST.map((fakultas) => (
                <TouchableOpacity
                  key={fakultas}
                  style={[styles.pickerItem, form.fakultas === fakultas && styles.pickerItemActive]}
                  onPress={() => {
                    set("fakultas")(fakultas);
                    setShowFakultasPicker(false);
                    setTimeout(() => jurusanRef.current?.focus(), 150);
                  }}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.pickerItemText, form.fakultas === fakultas && styles.pickerItemTextActive]}>
                    {fakultas}
                  </Text>
                  {form.fakultas === fakultas && (
                    <Ionicons name="checkmark-circle" size={20} color={Colors.primary} />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Modal Sukses */}
{/* Modal Sukses */}
<Modal visible={showSuccess} transparent animationType="fade">
  <View style={styles.modalOverlay}>
    <View style={styles.modalBox}>
      <View style={styles.successIconCircle}>
        <Ionicons name="mail" size={48} color="#FFFFFF" />
      </View>
      <Text style={styles.successTitle}>{emailNotSent ? "Pendaftaran Berhasil" : "Cek Email Anda!"}</Text>
      <Text style={styles.successSubtitle}>
        {emailNotSent
          ? "Email belum terkirim karena SMTP belum dikonfigurasi. Untuk demo, gunakan link verifikasi dari server."
          : "Link verifikasi telah dikirim ke:"}
      </Text>
      <View style={styles.successInfo}>
        <View style={styles.successInfoRow}>
          <Ionicons name="mail-outline" size={16} color={Colors.primary} />
          <Text style={styles.successInfoValue}>{form.email}</Text>
        </View>
        <View style={styles.successInfoRow}>
          <Ionicons name="card-outline" size={16} color={Colors.primary} />
          <Text style={styles.successInfoLabel}>NIM</Text>
          <Text style={styles.successInfoValue}>{form.nim}</Text>
        </View>
      </View>
      <Text style={{ fontSize: Fonts.sizes.xs, color: Colors.textSecondary, textAlign: "center", marginBottom: Spacing.lg }}>
        {registerResult?.message || "Klik link di email untuk mengaktifkan akun, lalu login."}
      </Text>
      {emailNotSent && verificationUrl ? (
        <TouchableOpacity
          style={styles.demoVerifyBtn}
          onPress={() => Linking.openURL(verificationUrl)}
        >
          <Ionicons name="open-outline" size={19} color={Colors.primary} />
          <Text style={styles.demoVerifyBtnText}>Buka Link Verifikasi Demo</Text>
        </TouchableOpacity>
      ) : null}
      <TouchableOpacity
        style={styles.successBtn}
        onPress={() => { setShowSuccess(false); navigation.replace("Login"); }}
      >
        <Ionicons name="log-in-outline" size={20} color="#FFFFFF" />
        <Text style={styles.successBtnText}>Ke Halaman Login</Text>
      </TouchableOpacity>
    </View>
  </View>
</Modal>
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.background },
  container: { padding: Spacing.xl, paddingBottom: 40 },
  infoBox: {
    flexDirection: "row", backgroundColor: Colors.primaryBg,
    borderRadius: Radius.md, padding: Spacing.md, gap: 8,
    marginBottom: Spacing.xl, alignItems: "flex-start",
  },
  infoText: { flex: 1, fontSize: Fonts.sizes.sm, color: Colors.primary, lineHeight: 18 },
  section: {
    backgroundColor: "#FFFFFF", borderRadius: Radius.lg,
    padding: Spacing.xl, marginBottom: Spacing.lg, ...Shadow.sm,
  },
  sectionTitle: {
    fontSize: Fonts.sizes.md, fontWeight: Fonts.weights.bold,
    color: Colors.primary, marginBottom: Spacing.lg,
    paddingBottom: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.primaryBg,
  },
  inputGroup: { marginBottom: 14 },
  label: { fontSize: Fonts.sizes.sm, fontWeight: Fonts.weights.semiBold, color: Colors.textPrimary, marginBottom: 6 },
  inputRow: {
    flexDirection: "row", alignItems: "center",
    borderWidth: 1.5, borderColor: Colors.border,
    borderRadius: Radius.md, backgroundColor: Colors.background,
    paddingHorizontal: Spacing.md,
  },
  inputIcon: { marginRight: 8 },
  input: { flex: 1, height: 46, fontSize: Fonts.sizes.md, color: Colors.textPrimary },
  selectRow: {
    flexDirection: "row", alignItems: "center",
    borderWidth: 1.5, borderColor: Colors.border,
    borderRadius: Radius.md, backgroundColor: Colors.background,
    paddingHorizontal: Spacing.md, minHeight: 46,
  },
  selectText: { flex: 1, fontSize: Fonts.sizes.md, color: Colors.textPrimary },
  selectPlaceholder: { color: Colors.textMuted },
  eyeBtn: { padding: Spacing.xs },
  registerBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    backgroundColor: Colors.primary, borderRadius: Radius.md,
    height: 52, gap: 8, marginTop: 8, ...Shadow.md,
  },
  btnDisabled: { opacity: 0.7 },
  registerBtnText: { color: "#FFFFFF", fontSize: Fonts.sizes.lg, fontWeight: Fonts.weights.bold },
  backBtn: { marginTop: 16, alignItems: "center", paddingVertical: Spacing.sm },
  backText: { fontSize: Fonts.sizes.md, color: Colors.textSecondary },
  backLink: { color: Colors.primary, fontWeight: Fonts.weights.bold },

  modalOverlay: {
    flex: 1, backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center", alignItems: "center", padding: Spacing.xl,
  },
  modalBox: {
    backgroundColor: "#FFFFFF", borderRadius: Radius.xl,
    padding: Spacing.xxl, alignItems: "center", width: "100%", ...Shadow.lg,
  },
  pickerBox: {
    backgroundColor: "#FFFFFF", borderRadius: Radius.xl,
    width: "100%", maxHeight: "76%", ...Shadow.lg,
  },
  pickerHeader: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: Spacing.xl, paddingVertical: Spacing.lg,
    borderBottomWidth: 1, borderBottomColor: Colors.divider,
  },
  pickerTitle: {
    fontSize: Fonts.sizes.lg, fontWeight: Fonts.weights.bold,
    color: Colors.textPrimary,
  },
  pickerCloseBtn: { padding: Spacing.xs },
  pickerList: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm },
  pickerItem: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingVertical: 13, paddingHorizontal: Spacing.md,
    borderRadius: Radius.md, marginBottom: 4,
  },
  pickerItemActive: { backgroundColor: Colors.primaryBg },
  pickerItemText: { flex: 1, fontSize: Fonts.sizes.md, color: Colors.textPrimary },
  pickerItemTextActive: { color: Colors.primary, fontWeight: Fonts.weights.bold },
  successIconCircle: {
    width: 88, height: 88, borderRadius: 44,
    backgroundColor: Colors.success,
    justifyContent: "center", alignItems: "center",
    marginBottom: Spacing.xl,
  },
  successTitle: {
    fontSize: Fonts.sizes.xl, fontWeight: Fonts.weights.bold,
    color: Colors.textPrimary, marginBottom: Spacing.sm, textAlign: "center",
  },
  successSubtitle: {
    fontSize: Fonts.sizes.sm, color: Colors.textSecondary,
    textAlign: "center", lineHeight: 20, marginBottom: Spacing.xl,
  },
  successInfo: {
    width: "100%", backgroundColor: Colors.background,
    borderRadius: Radius.md, padding: Spacing.lg, marginBottom: Spacing.xl,
  },
  successInfoRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 6 },
  successInfoLabel: { fontSize: Fonts.sizes.sm, color: Colors.textSecondary, width: 50 },
  successInfoValue: { flex: 1, fontSize: Fonts.sizes.sm, fontWeight: Fonts.weights.semiBold, color: Colors.textPrimary },
  successBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    backgroundColor: Colors.primary, borderRadius: Radius.md,
    height: 52, width: "100%", gap: 8, ...Shadow.sm,
  },
  successBtnText: { color: "#FFFFFF", fontSize: Fonts.sizes.md, fontWeight: Fonts.weights.bold },
  demoVerifyBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    borderWidth: 1.5, borderColor: Colors.primary, borderRadius: Radius.md,
    height: 50, width: "100%", gap: 8, marginBottom: Spacing.md,
    backgroundColor: Colors.primaryBg,
  },
  demoVerifyBtnText: { color: Colors.primary, fontSize: Fonts.sizes.sm, fontWeight: Fonts.weights.bold },
});
