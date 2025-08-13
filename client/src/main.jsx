import { StrictMode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createRoot } from 'react-dom/client';
import { Outlet, RouterProvider, createBrowserRouter, useRouteError } from 'react-router';

import axios from 'axios';
import Cookies from 'js-cookie';

import Home from '@pages/Home.jsx';
// import Authentication from '@pages/Authentication.jsx';
import Property from '@pages/Property.jsx';
import Unit from '@pages/Unit.jsx';
import Contract from '@pages/Contract.jsx';

import './main.css';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      throwOnError: true,
    },
  }
});

function Error() {
  const error = useRouteError();

  return (
    <div id='global-error' className='error'>
      <h1>{(error.name ?? 'Error').toUpperCase()}</h1>
    </div>
  )
}

function NotFound () {
  return (
    <div className='error'>
      <h1>404 NOT FOUND</h1>
    </div>
  )
}

const router = createBrowserRouter([
  {
    element: <Outlet />,
    children: [
      { index: true, element: <Home /> },
      // { path: 'authentication', element: <Authentication /> },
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
    errorElement: <Error />
  },
  { path: '*', element: <NotFound />, },
]);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>
);

axios.defaults.baseURL = import.meta.env.VITE_BACKEND_BASE_URL ?? 'http://localhost:3030';
axios.interceptors.request.use((config) => {
  const token = Cookies.get('jwt');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  else delete config.headers.Authorization;

  return config;
});
