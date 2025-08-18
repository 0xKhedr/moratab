import axios from 'axios';
import Cookies from 'js-cookie';
import { QueryClient } from '@tanstack/react-query';



const BACKEND_BASE_URL = import.meta.env.VITE_BACKEND_BASE_URL ?? 'http://localhost:3030';

export const server = axios.create({
    baseURL: BACKEND_BASE_URL, 
});
server.interceptors.request.use((config) => {
  const token = Cookies.get('jwt');
  if (token) config.headers.Authorization = `Bearer ${token}`;

  return config;
});


export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      throwOnError: true,
    },
  }
});
