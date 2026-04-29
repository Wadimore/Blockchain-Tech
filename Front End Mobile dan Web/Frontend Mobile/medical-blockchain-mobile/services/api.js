import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const configuredBaseUrl = process.env.EXPO_PUBLIC_API_URL;
const webBaseUrl =
  Platform.OS === 'web' && typeof window !== 'undefined'
    ? `http://${window.location.hostname}:3001/api`
    : null;

export const BASE_URL = webBaseUrl || configuredBaseUrl || 'http://10.0.2.2:3001/api';

const getToken = async () => {
  try {
    return await AsyncStorage.getItem('token');
  } catch {
    return null;
  }
};

const authHeader = async () => {
  const token = await getToken();
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
};

const request = async (method, endpoint, body = null, needAuth = true) => {
  try {
    const headers = needAuth ? await authHeader() : { 'Content-Type': 'application/json' };
    headers['ngrok-skip-browser-warning'] = 'true';
    const options = { method, headers };
    if (body) options.body = JSON.stringify(body);

    const res = await fetch(`${BASE_URL}${endpoint}`, options);
    const data = await res.json();
    return data;
  } catch (err) {
    console.error(`API Error [${method} ${BASE_URL}${endpoint}]:`, err.message);
    return { success: false, message: `Gagal terhubung ke server (${BASE_URL}). Periksa koneksi internet.` };
  }
};

export const login = async (nim, password) => {
  const res = await request('POST', '/auth/login', { nim, password }, false);
  if (res.success && res.data?.token) {
    await AsyncStorage.setItem('token', res.data.token);
    await AsyncStorage.setItem('user', JSON.stringify(res.data.mahasiswa));
  }
  return res;
};

export const register = async (data) => {
  return await request('POST', '/auth/register', data, false);
};

export const logout = async () => {
  const res = await request('POST', '/auth/logout');
  await AsyncStorage.removeItem('token');
  await AsyncStorage.removeItem('user');
  return res;
};

export const getProfil = async () => {
  return await request('GET', '/profil');
};

export const getDashboardStats = async () => {
  return await request('GET', '/dashboard/stats');
};

export const getRekamMedis = async () => {
  return await request('GET', '/rekam-medis');
};

export const getRekamMedisDetail = async (id) => {
  return await request('GET', `/rekam-medis/${id}`);
};

export const getSuratSakit = async () => {
  return await request('GET', '/surat-sakit');
};

export const getSuratSakitDetail = async (id) => {
  return await request('GET', `/surat-sakit/${id}`);
};

export const getReservasi = async () => {
  return await request('GET', '/reservasi');
};

export const buatReservasi = async (data) => {
  return await request('POST', '/reservasi', data);
};

export const batalReservasi = async (id) => {
  return await request('PATCH', `/reservasi/${id}/batalkan`);
};

export const getNotifikasi = async () => {
  return await request('GET', '/notifikasi');
};

export const tandaiDibaca = async (id) => {
  return await request('PUT', `/notifikasi/${id}/baca`);
};

export const savePushToken = async (token) => {
  return await request('POST', '/push-token', { token });
};

export const getMedicalRecords = getRekamMedis;
export const getSickLetters = getSuratSakit;
export const getNotifications = getNotifikasi;

export const requestOTP = async (email) => {
  return await request('POST', '/auth/forgot-password', { email }, false);
};

export const verifyOTP = async (email, otp) => {
  return await request('POST', '/auth/verify-otp', { email, otp }, false);
};

export const resetPassword = async (reset_token, password) => {
  return await request('POST', '/auth/reset-password', { reset_token, password }, false);
};

export const resendVerification = async (identifier) => {
  return await request(
    'POST',
    '/auth/resend-verification',
    { email: identifier, nim: identifier, username: identifier, identifier },
    false
  );
};
