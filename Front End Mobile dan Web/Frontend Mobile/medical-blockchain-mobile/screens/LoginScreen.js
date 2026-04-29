import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import {
  ActivityIndicator, Alert,
  KeyboardAvoidingView, Platform,
  ScrollView,
  StyleSheet,
  Text, TextInput, TouchableOpacity,
  View,
} from "react-native";
import { Colors, Fonts, Radius, Shadow, Spacing } from "../constants/theme";
import { BASE_URL, login } from "../services/api";
import { registerForPushNotifications, sendTokenToServer } from "../services/notification";

export default function LoginScreen({ navigation }) {
  const [nim, setNim] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleLogin = async () => {
    setErrorMsg("");

    if (!nim.trim() || !password.trim()) {
      setErrorMsg("NIM dan password tidak boleh kosong.");
      Alert.alert("Perhatian", "NIM dan password tidak boleh kosong.");
      return;
    }
    setLoading(true);
    try {
      const res = await login(nim.trim(), password);
      if (res.success) {
        try {
          const pushToken = await registerForPushNotifications();
          if (pushToken) {
            console.log("Push Token:", pushToken);
            await sendTokenToServer(pushToken, BASE_URL, res.data?.token);
          }
        } catch (notifErr) {
          console.warn("Gagal register push token:", notifErr);
        }
        navigation.replace("Main");
    } else {
  const message = res.message || "Login gagal. Periksa NIM dan password.";
  setErrorMsg(message);
  if (message.includes("belum diverifikasi")) {
    Alert.alert(
      "Email Belum Diverifikasi",
      "Cek inbox email Anda dan klik link verifikasi.\n\nTidak menerima email?",
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Kirim Ulang",
          onPress: async () => {
            const { resendVerification } = require("../services/api");
            const r = await resendVerification(nim.trim());
            Alert.alert("Info", r.message);
          }
        }
      ]
    );
  } else {
    Alert.alert("Login Gagal", message);
  }
}
    } catch (e) {
      setErrorMsg("Terjadi kesalahan. Coba lagi.");
      Alert.alert("Error", "Terjadi kesalahan. Coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.logoBox}>
            <Ionicons name="shield-checkmark" size={48} color="#FFFFFF" />
          </View>
          <Text style={styles.appName}>MedChain UNDIP</Text>
          <Text style={styles.appSubtitle}>Rekam Medis & Verifikasi Surat Sakit</Text>
          <Text style={styles.clinicName}>Klinik Pratama Diponegoro I</Text>
        </View>

        {/* Form Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Masuk ke Akun Anda</Text>
          <Text style={styles.cardSubtitle}>Gunakan NIM dan password terdaftar</Text>

          {/* NIM */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>NIM</Text>
            <View style={styles.inputRow}>
              <Ionicons name="card-outline" size={18} color={Colors.textMuted} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Masukkan NIM Anda"
                placeholderTextColor={Colors.textMuted}
                value={nim}
                onChangeText={setNim}
                keyboardType="numeric"
                autoCapitalize="none"
                returnKeyType="next"
              />
            </View>
          </View>

          {/* Password */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Password</Text>
            <View style={styles.inputRow}>
              <Ionicons name="lock-closed-outline" size={18} color={Colors.textMuted} style={styles.inputIcon} />
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder="Masukkan password"
                placeholderTextColor={Colors.textMuted}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPass}
                returnKeyType="done"
                onSubmitEditing={handleLogin}
              />
              <TouchableOpacity onPress={() => setShowPass(!showPass)} style={styles.eyeBtn}>
                <Ionicons
                  name={showPass ? "eye-off-outline" : "eye-outline"}
                  size={18} color={Colors.textMuted}
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* ← Tombol Lupa Password */}
          <TouchableOpacity
            onPress={() => navigation.navigate("ForgotPassword")}
            style={styles.forgotBtn}
          >
            <Text style={styles.forgotText}>Lupa Password?</Text>
          </TouchableOpacity>

          {errorMsg ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle-outline" size={16} color={Colors.error} />
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          ) : null}

          {/* Login Button */}
          <TouchableOpacity
            style={[styles.loginBtn, loading && styles.loginBtnDisabled]}
            onPress={handleLogin}
            activeOpacity={0.8}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="log-in-outline" size={20} color="#FFFFFF" />
                <Text style={styles.loginBtnText}>Masuk</Text>
              </>
            )}
          </TouchableOpacity>

          {/* Hint untuk demo */}
          <View style={styles.hintBox}>
            <Ionicons name="information-circle-outline" size={14} color={Colors.primary} />
            <Text style={styles.hintText}>Demo: NIM 21120122140107 | Pass: Demo1234!</Text>
          </View>
        </View>

        {/* Register Link */}
        <TouchableOpacity
          style={styles.registerBtn}
          onPress={() => navigation.navigate("Register")}
          activeOpacity={0.7}
        >
          <Text style={styles.registerText}>
            Belum punya akun?{" "}
            <Text style={styles.registerLink}>Daftar Sekarang</Text>
          </Text>
        </TouchableOpacity>

        {/* Footer */}
        <Text style={styles.footer}>
          Departemen Teknik Komputer{"\n"}Universitas Diponegoro
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.primary },
  container: {
    flexGrow: 1,
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.xl,
    paddingTop: 60,
    paddingBottom: 30,
    alignItems: "center",
  },
  header: { alignItems: "center", marginBottom: 32 },
  logoBox: {
    width: 88, height: 88, borderRadius: 44,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center", alignItems: "center",
    marginBottom: 16, borderWidth: 2,
    borderColor: "rgba(255,255,255,0.4)",
  },
  appName: {
    fontSize: Fonts.sizes.xxl, fontWeight: Fonts.weights.bold,
    color: "#FFFFFF", letterSpacing: 0.5,
  },
  appSubtitle: {
    fontSize: Fonts.sizes.sm, color: "rgba(255,255,255,0.85)",
    marginTop: 4, textAlign: "center",
  },
  clinicName: {
    fontSize: Fonts.sizes.xs, color: "rgba(255,255,255,0.7)",
    marginTop: 6, textAlign: "center",
  },
  card: {
    width: "100%", backgroundColor: "#FFFFFF",
    borderRadius: Radius.xl, padding: Spacing.xxl, ...Shadow.lg,
  },
  cardTitle: {
    fontSize: Fonts.sizes.xl, fontWeight: Fonts.weights.bold,
    color: Colors.textPrimary, marginBottom: 4,
  },
  cardSubtitle: {
    fontSize: Fonts.sizes.sm, color: Colors.textSecondary, marginBottom: 24,
  },
  inputGroup: { marginBottom: 16 },
  label: {
    fontSize: Fonts.sizes.sm, fontWeight: Fonts.weights.semiBold,
    color: Colors.textPrimary, marginBottom: 6,
  },
  inputRow: {
    flexDirection: "row", alignItems: "center",
    borderWidth: 1.5, borderColor: Colors.border,
    borderRadius: Radius.md, backgroundColor: Colors.background,
    paddingHorizontal: Spacing.md,
  },
  inputIcon: { marginRight: 8 },
  input: { flex: 1, height: 48, fontSize: Fonts.sizes.md, color: Colors.textPrimary },
  eyeBtn: { padding: Spacing.xs },

  // ← Style baru untuk lupa password
  forgotBtn: { alignSelf: "flex-end", marginTop: -8, marginBottom: 12 },
  forgotText: {
    fontSize: Fonts.sizes.sm, color: Colors.primary,
    fontWeight: Fonts.weights.semiBold,
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
    backgroundColor: "#FEF2F2",
    borderColor: "#FECACA",
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    marginBottom: 12,
  },
  errorText: {
    flex: 1,
    color: Colors.error,
    fontSize: Fonts.sizes.sm,
    lineHeight: 18,
  },

  loginBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    backgroundColor: Colors.primary, borderRadius: Radius.md,
    height: 52, gap: 8, marginTop: 8, ...Shadow.sm,
  },
  loginBtnDisabled: { opacity: 0.7 },
  loginBtnText: {
    color: "#FFFFFF", fontSize: Fonts.sizes.lg, fontWeight: Fonts.weights.bold,
  },
  hintBox: {
    flexDirection: "row", alignItems: "center", marginTop: 12,
    backgroundColor: Colors.primaryBg, borderRadius: Radius.sm,
    padding: Spacing.sm, gap: 6,
  },
  hintText: { fontSize: Fonts.sizes.xs, color: Colors.primary, flex: 1 },
  registerBtn: { marginTop: 20, paddingVertical: Spacing.sm },
  registerText: { fontSize: Fonts.sizes.md, color: "rgba(255,255,255,0.85)" },
  registerLink: {
    color: "#FFFFFF", fontWeight: Fonts.weights.bold,
    textDecorationLine: "underline",
  },
  footer: {
    marginTop: 24, fontSize: Fonts.sizes.xs,
    color: "rgba(255,255,255,0.6)", textAlign: "center", lineHeight: 18,
  },
});
