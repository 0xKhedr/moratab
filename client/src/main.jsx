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
  // Authentication,
  Contract,
  Frame,
  Home,
  Property,
  Unit,
} from '@pages/index.js';



const router = createBrowserRouter([
  {
    element: <Frame />,
    children: [
      { index: true, element: <Home /> },
      {
        path: 'properties',
        element: <Home />, // Temporary - will use a properties list page
      },
      {
        path: 'payments',
        element: <Home />, // Temporary - will use a payments page
      },
      {
        path: 'calendar',
        element: <Home />, // Temporary - will use a calendar page
      },
      {
        path: 'analytics',
        element: <Home />, // Temporary - will use an analytics page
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
