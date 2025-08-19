//- React Ecosystem
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Outlet, RouterProvider, createBrowserRouter } from 'react-router';

//- Tanstack
import { QueryClientProvider } from '@tanstack/react-query';

//- Globals
import {
  queryClient,
} from '@lib/index.js';

//- Assets & Styles
import './main.css';

import {
  Authentication,
  Contract,
  Home,
  Property,
  Unit,
} from '@pages/index.js';



const router = createBrowserRouter([
  {
    children: [
      { index: true, element: <Home /> },
      { path: 'authentication', element: <Authentication /> },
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
