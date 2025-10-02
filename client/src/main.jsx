//- React Ecosystem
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
  Contract,
  Frame,
  Dashboard,
  Payments,
  Property,
  Unit,
  Users,
} from '@pages/index.js';



const router = createBrowserRouter([
  {
    element: <Frame />,
    children: [
      { 
        path: 'dashboard',
        element: <Dashboard /> },
      {
        path: 'properties',
        element: <Dashboard />, // Temporary - will use a properties list page
      },
      {
        path: 'payments',
        element: <Payments />,
      },
      {
        path: 'users',
        element: <Users />,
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
