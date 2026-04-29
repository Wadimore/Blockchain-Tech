import axios from 'axios';
import { GenerateLetterRequest, LoginRequest, LoginResponse, VerifyLetterRequest } from '@/types';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authService = {
  login: async (data: LoginRequest): Promise<LoginResponse> => {
    const response = await api.post('/auth/login', data);
    return response.data;
  },
};

export const letterService = {
  generateLetter: async (data: GenerateLetterRequest) => {
    const response = await api.post('/letters/generate', data);
    return response.data;
  },

  getLetters: async () => {
    const response = await api.get('/letters');
    return response.data;
  },
};

export const verificationService = {
  verifyLetter: async (data: VerifyLetterRequest) => {
    const response = await api.post('/verify', data);
    return response.data;
  },

  getHistory: async () => {
    const response = await api.get('/verify/history');
    return response.data;
  },
};
