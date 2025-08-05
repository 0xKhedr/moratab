import { StrictMode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createRoot } from 'react-dom/client';
import { RouterProvider, createBrowserRouter } from 'react-router';

import axios from 'axios';
import Cookies from 'js-cookie';

import Home from '@pages/Home.jsx';
import Authentication from '@pages/Authentication.jsx';
import Property from '@pages/Property.jsx';
import Unit from '@pages/Unit.jsx';
import Contract from '@pages/Contract.jsx';

import './main.css';

const queryClient = new QueryClient();

const router = createBrowserRouter([
  {
    path: '/',
    element: <Protected><Home /></Protected>,
  },
  {
    path: '/authentication',
    element: <Authentication />,
  },
  {
    path: '/properties/:propertyId',
    element: <Protected><Property /></Protected>,
  },
  {
    path: '/properties/:propertyId/units/:unitId',
    element: <Protected><Unit /></Protected>
  },
  {
    path: '/properties/:propertyId/units/:unitId/contracts/:contractId',
    element: <Protected><Contract /></Protected>
  },
]);

axios.defaults.baseURL = import.meta.env.VITE_BACKEND_BASE_URL ?? 'http://localhost:3030';
axios.interceptors.request.use((config) => {
  const token = Cookies.get('jwt');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  else delete config.headers.Authorization;
  return config;
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
