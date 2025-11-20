//- React Ecosystem
import { createRoot } from 'react-dom/client';
import { Outlet, RouterProvider, createBrowserRouter, Navigate } from 'react-router';

//- Tanstack
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

//- Assets & Styles
import './main.css';

import {
  Auth,
  Contract,
  Frame,
  Dashboard,
  Notifications,
  Payments,
  Property,
  Statistics,
  Unit,
} from '@pages/index.js';

import ProtectedRoute from './components/ProtectedRoute.jsx';



const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      throwOnError: true,
    },
  }
});

const router = createBrowserRouter([
  {
    path: '/auth',
    element: <Auth />,
  },
  {
    element: (
      <ProtectedRoute>
        <Frame />
      </ProtectedRoute>
    ),
    children: [
      { 
        path: '/',
        element: <Navigate to="/dashboard" replace />,
      },
      { 
        path: 'dashboard',
        element: <Dashboard />,
      },
      { 
        path: 'notifications',
        element: <Notifications />,
      },
      {
        path: 'payments',
        element: <Payments />,
      },
      {
        path: 'statistics',
        element: <Statistics />,
      },
      {
        path: 'properties/:propertyId',
        element: <Outlet />,
        children: [
          { index: true, element: <Property />, },
          {
            path: 'units/:unitId',
            element: <Outlet />,
            children: [
              { index: true, element: <Unit />, },
              { path: 'contracts/:contractId', element: <Contract /> },
            ],
          },
        ],
      },
    ],
    errorElement: null,
  },
]);



//- Root
createRoot(document.getElementById('root')).render(
  <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
  </QueryClientProvider>
);
