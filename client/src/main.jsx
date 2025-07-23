import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider, createBrowserRouter, Navigate, useLocation } from 'react-router';

import axios from 'axios';
import Cookies from 'js-cookie';

import Home from '@pages/Home.jsx';
import Authentication from '@pages/Authentication.jsx';
import Property from '@pages/Property.jsx';
import Unit from '@pages/Unit.jsx';
import Contract from '@pages/Contract.jsx';

const router = createBrowserRouter([
  {
    path: '/',
    element: <Home />,
  },
  {
    path: '/authentication',
    element: <Authentication />,
  },
  {
    path: '/properties/:propertyId',
    element: <Property />,
  },
  {
    path: '/properties/:propertyId/units/:unitId',
    element: <Unit />
  },
  {
    path: '/properties/:propertyId/units/:unitId/contracts/:contractId',
    element: <Contract />
  },
]);

axios.defaults.baseURL = import.meta.env.VITE_BACKEND_BASE_URL ?? 'http://localhost:3030';
axios.defaults.withCredentials = true;

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
