import { Ionicons } from "@expo/vector-icons";
import { useRef, useState } from "react";
import {
    ActivityIndicator, Alert, KeyboardAvoidingView,
    Platform, ScrollView, StyleSheet,
    Text, TextInput, TouchableOpacity, View,
} from "react-native";
import { Colors, Fonts, Radius, Shadow, Spacing } from "../constants/theme";
import { requestOTP, resetPassword, verifyOTP } from "../services/api";

export default function ForgotPasswordScreen({ navigation }) {
  const [step, setStep] = useState(1); // 1=email, 2=otp, 3=password baru
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [resetToken, setResetToken] = useState("");
  const [password, setPassword] = useState("");
  const [konfirm, setKonfirm] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const otpRefs = useRef([...Array(6)].map(() => null));

 const handleRequestOTP = async () => {
  if (!email.trim()) {
    Alert.alert("Perhatian", "Email wajib diisi.");
    return;
  }
  setLoading(true);
  try {
    const res = await requestOTP(email.trim());
    if (res.success) {
      setStep(2);
      Alert.alert("Berhasil", "Kode OTP telah dikirim ke email Anda.");
    } else {
      Alert.alert("Gagal", res.message);
    }
  } catch {
    Alert.alert("Error", "Terjadi kesalahan. Coba lagi.");
  } finally {
    setLoading(false);
  }
};

  const handleVerifyOTP = async () => {
    const otpString = otp.join("");
    if (otpString.length < 6) {
      Alert.alert("Perhatian", "Masukkan 6 digit kode OTP.");
      return;
    }
    setLoading(true);
    try {
      const res = await verifyOTP(email, otpString);
      if (res.success) {
        setResetToken(res.data.reset_token);
        setStep(3);
      } else {
        Alert.alert("Gagal", res.message);
      }
    } catch {
      Alert.alert("Error", "Terjadi kesalahan. Coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!password || !konfirm) {
      Alert.alert("Perhatian", "Semua kolom wajib diisi.");
      return;
    }
    if (password !== konfirm) {
      Alert.alert("Perhatian", "Password tidak sama.");
      return;
    }
    if (password.length < 8) {
      Alert.alert("Perhatian", "Password minimal 8 karakter.");
      return;
    }
    setLoading(true);
    try {
      const res = await resetPassword(resetToken, password);
      if (res.success) {
        Alert.alert("Berhasil!", "Password berhasil direset. Silakan login.", [
          { text: "Login", onPress: () => navigation.replace("Login") },
        ]);
      } else {
        Alert.alert("Gagal", res.message);
      }
    } catch {
      Alert.alert("Error", "Terjadi kesalahan. Coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (text, index) => {
    const newOtp = [...otp];
    newOtp[index] = text;
    setOtp(newOtp);
    if (text && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyPress = (e, index) => {
    if (e.nativeEvent.key === "Backspace" && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => step === 1 ? navigation.goBack() : setStep(step - 1)} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <View style={styles.headerIcon}>
            <Ionicons name="lock-open-outline" size={40} color="#FFFFFF" />
          </View>
          <Text style={styles.headerTitle}>Lupa Password</Text>
          <Text style={styles.headerSub}>
            {step === 1 && "Masukkan email terdaftar Anda"}
            {step === 2 && "Masukkan kode OTP yang dikirim ke email"}
            {step === 3 && "Buat password baru Anda"}
          </Text>
        </View>

        {/* Step indicator */}
        <View style={styles.stepRow}>
          {[1, 2, 3].map(s => (
            <View key={s} style={styles.stepItem}>
              <View style={[styles.stepDot, step >= s && styles.stepDotActive]}>
                {step > s
                  ? <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                  : <Text style={[styles.stepNum, step >= s && styles.stepNumActive]}>{s}</Text>
                }
              </View>
              {s < 3 && <View style={[styles.stepLine, step > s && styles.stepLineActive]} />}
            </View>
          ))}
        </View>

        {/* Step 1 — Email */}
        {step === 1 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Verifikasi Email</Text>
            <Text style={styles.cardSub}>Kami akan mengirim kode OTP ke email Anda.</Text>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Email</Text>
              <View style={styles.inputRow}>
                <Ionicons name="mail-outline" size={18} color={Colors.textMuted} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Email terdaftar"
                  placeholderTextColor={Colors.textMuted}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>
            </View>
            <TouchableOpacity style={[styles.btn, loading && styles.btnDisabled]} onPress={handleRequestOTP} disabled={loading}>
              {loading ? <ActivityIndicator color="#FFFFFF" /> : (
                <>
                  <Ionicons name="send-outline" size={18} color="#FFFFFF" />
                  <Text style={styles.btnText}>Kirim Kode OTP</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        )}

        {/* Step 2 — OTP */}
        {step === 2 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Masukkan Kode OTP</Text>
            <Text style={styles.cardSub}>Kode dikirim ke <Text style={{ color: Colors.primary, fontWeight: "700" }}>{email}</Text></Text>
            <View style={styles.otpRow}>
              {otp.map((digit, index) => (
                <TextInput
                  key={index}
                  ref={ref => otpRefs.current[index] = ref}
                  style={[styles.otpInput, digit && styles.otpInputFilled]}
                  value={digit}
                  onChangeText={(text) => handleOtpChange(text.slice(-1), index)}
                  onKeyPress={(e) => handleOtpKeyPress(e, index)}
                  keyboardType="numeric"
                  maxLength={1}
                  textAlign="center"
                />
              ))}
            </View>
            <TouchableOpacity style={styles.resendBtn} onPress={handleRequestOTP}>
              <Text style={styles.resendText}>Kirim ulang kode</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.btn, loading && styles.btnDisabled]} onPress={handleVerifyOTP} disabled={loading}>
              {loading ? <ActivityIndicator color="#FFFFFF" /> : (
                <>
                  <Ionicons name="checkmark-circle-outline" size={18} color="#FFFFFF" />
                  <Text style={styles.btnText}>Verifikasi OTP</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        )}

        {/* Step 3 — Password Baru */}
        {step === 3 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Password Baru</Text>
            <Text style={styles.cardSub}>Buat password baru yang kuat.</Text>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Password Baru</Text>
              <View style={styles.inputRow}>
                <Ionicons name="lock-closed-outline" size={18} color={Colors.textMuted} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  placeholder="Min. 8 karakter"
                  placeholderTextColor={Colors.textMuted}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPass}
                  autoCapitalize="none"
                />
                <TouchableOpacity onPress={() => setShowPass(!showPass)} style={styles.eyeBtn}>
                  <Ionicons name={showPass ? "eye-off-outline" : "eye-outline"} size={18} color={Colors.textMuted} />
                </TouchableOpacity>
              </View>
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Konfirmasi Password</Text>
              <View style={styles.inputRow}>
                <Ionicons name="lock-closed-outline" size={18} color={Colors.textMuted} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  placeholder="Ulangi password baru"
                  placeholderTextColor={Colors.textMuted}
                  value={konfirm}
                  onChangeText={setKonfirm}
                  secureTextEntry={!showPass}
                  autoCapitalize="none"
                />
              </View>
            </View>
            <TouchableOpacity style={[styles.btn, loading && styles.btnDisabled]} onPress={handleResetPassword} disabled={loading}>
              {loading ? <ActivityIndicator color="#FFFFFF" /> : (
                <>
                  <Ionicons name="save-outline" size={18} color="#FFFFFF" />
                  <Text style={styles.btnText}>Simpan Password Baru</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.primary },
  container: { flexGrow: 1, paddingBottom: 40 },
  header: {
    paddingTop: 52, paddingHorizontal: Spacing.xl, paddingBottom: Spacing.xxl,
    alignItems: "center",
  },
  backBtn: { position: "absolute", top: 52, left: Spacing.xl, padding: 8 },
  headerIcon: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: "rgba(255,255,255,0.2)", borderWidth: 2,
    borderColor: "rgba(255,255,255,0.4)",
    justifyContent: "center", alignItems: "center", marginBottom: 16,
  },
  headerTitle: { fontSize: Fonts.sizes.xxl, fontWeight: Fonts.weights.bold, color: "#FFFFFF" },
  headerSub: { fontSize: Fonts.sizes.sm, color: "rgba(255,255,255,0.8)", marginTop: 4, textAlign: "center" },

  stepRow: { flexDirection: "row", justifyContent: "center", alignItems: "center", marginBottom: Spacing.xl, paddingHorizontal: Spacing.xl },
  stepItem: { flexDirection: "row", alignItems: "center" },
  stepDot: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.3)", borderWidth: 2,
    borderColor: "rgba(255,255,255,0.5)",
    justifyContent: "center", alignItems: "center",
  },
  stepDotActive: { backgroundColor: "#FFFFFF", borderColor: "#FFFFFF" },
  stepNum: { fontSize: Fonts.sizes.sm, color: "rgba(255,255,255,0.7)", fontWeight: Fonts.weights.bold },
  stepNumActive: { color: Colors.primary },
  stepLine: { width: 40, height: 2, backgroundColor: "rgba(255,255,255,0.3)" },
  stepLineActive: { backgroundColor: "#FFFFFF" },

  card: {
    backgroundColor: "#FFFFFF", borderRadius: Radius.xl,
    padding: Spacing.xxl, marginHorizontal: Spacing.xl, ...Shadow.lg,
  },
  cardTitle: { fontSize: Fonts.sizes.xl, fontWeight: Fonts.weights.bold, color: Colors.textPrimary, marginBottom: 4 },
  cardSub: { fontSize: Fonts.sizes.sm, color: Colors.textSecondary, marginBottom: 24 },

  inputGroup: { marginBottom: 16 },
  label: { fontSize: Fonts.sizes.sm, fontWeight: Fonts.weights.semiBold, color: Colors.textPrimary, marginBottom: 6 },
  inputRow: {
    flexDirection: "row", alignItems: "center",
    borderWidth: 1.5, borderColor: Colors.border,
    borderRadius: Radius.md, backgroundColor: Colors.background,
    paddingHorizontal: Spacing.md,
  },
  inputIcon: { marginRight: 8 },
  input: { flex: 1, height: 48, fontSize: Fonts.sizes.md, color: Colors.textPrimary },
  eyeBtn: { padding: Spacing.xs },

  otpRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 16 },
  otpInput: {
    width: 44, height: 52, borderWidth: 2, borderColor: Colors.border,
    borderRadius: Radius.md, fontSize: Fonts.sizes.xl,
    fontWeight: Fonts.weights.bold, color: Colors.textPrimary,
    backgroundColor: Colors.background, textAlign: "center",
  },
  otpInputFilled: { borderColor: Colors.primary, backgroundColor: Colors.primaryBg },
  resendBtn: { alignItems: "center", marginBottom: 16 },
  resendText: { fontSize: Fonts.sizes.sm, color: Colors.primary, fontWeight: Fonts.weights.semiBold },

  btn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    backgroundColor: Colors.primary, borderRadius: Radius.md,
    height: 52, gap: 8, ...Shadow.sm,
  },
  btnDisabled: { opacity: 0.7 },
  btnText: { color: "#FFFFFF", fontSize: Fonts.sizes.lg, fontWeight: Fonts.weights.bold },
});