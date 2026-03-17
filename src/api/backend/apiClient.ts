import axios, { AxiosInstance } from 'axios';
import auth from '@react-native-firebase/auth';
import ENV from '@/config/env';

const BASE_URL = ENV.API_BASE_URL;

function createClient(): AxiosInstance {
  const client = axios.create({
    baseURL: BASE_URL,
    timeout: 15000,
    headers: { 'Content-Type': 'application/json' },
  });

  // Attach Firebase ID token to every request
  client.interceptors.request.use(async config => {
    const user = auth().currentUser;
    if (user) {
      const token = await user.getIdToken();
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });

  // Global error handling
  client.interceptors.response.use(
    res => res,
    err => {
      if (err.response?.status === 401) {
        auth().signOut();
      }
      return Promise.reject(err);
    },
  );

  return client;
}

export const apiClient = createClient();
