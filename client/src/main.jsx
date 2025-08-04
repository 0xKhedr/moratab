import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider, createBrowserRouter, Navigate, useLocation } from 'react-router';

import axios from 'axios';
import Cookies from 'js-cookie';

import Home from '@/pages/Home.jsx';
import Test from '@/pages/Test.jsx';
import Authentication from '@/pages/Authentication.jsx';
import Property from '@/pages/Property.jsx';
import Unit from '@/pages/Unit.jsx';
import Contract from '@/pages/Contract.jsx';

import './main.css';

function Protected({ children }) {
  return Cookies.get('jwt') ? children : <Navigate to='/authentication' replace state={{ from: useLocation() }} />;
}

const router = createBrowserRouter([
  {
    path: '/',
    element: <Protected><Home /></Protected>,
  },
  {
    path: '/test',
    element: <Test />,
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
    element: <Protected><Unit /></Protected>,
  },
  {
    path: '/properties/:propertyId/units/:unitId/contracts/:contractId',
    element: <Protected><Contract /></Protected>,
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
    <RouterProvider router={router} />
  </StrictMode>,
);
