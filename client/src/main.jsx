import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider, createBrowserRouter, Navigate, useLocation, Outlet } from 'react-router';
import axios from 'axios';
axios.defaults.withCredentials = true;
import Cookies from 'js-cookie';

import Home from '@pages/Home.jsx';
import Authentication from '@pages/Authentication.jsx';
import Property from '@pages/Property.jsx';
import Unit from '@pages/Unit.jsx';
import Contract from '@pages/Contract.jsx';

const ProtectedRoute = ({ children }) => {
  const jwt = Cookies.get('jwt');
  const location = useLocation();
  if (!jwt) {
    return <Navigate to="/auth" replace state={{ from: location }} />;
  }
  return children;
};

const router = createBrowserRouter([
  {
    path: '/',
    element: <ProtectedRoute><Home /></ProtectedRoute>,
  },
  {
    path: '/auth',
    element: <Authentication />,
  },
  {
    path: '/properties',
    element: <ProtectedRoute><Outlet /></ProtectedRoute>,
    children: [
      {
        path: '',
        element: <Home />,
      },
      {
        path: ':propertyId',
        element: <Property />,
        children: [
          {
            path: 'units/:unitId',
            element: <Unit />,
            children: [
              {
                path: 'contracts/:contractId',
                element: <Contract />,
              },
            ],
          },
        ],
      },
    ],
  },
]);

axios.defaults.baseURL = import.meta.env.VITE_BACKEND_BASE_URL ?? 'https://moratab.up.railway.app';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
