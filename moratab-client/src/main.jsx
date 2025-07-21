import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider, createBrowserRouter } from 'react-router';
import axios from 'axios';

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
    path: '/auth',
    element: <Authentication />,
  },
  {
    path: '/property',
    element: <Property />,
  },
  {
    path: '/unit',
    element: <Unit />,
  },
  {
    path: '/contract',
    element: <Contract />,
  },
]);

axios.defaults.baseURL = 'http://localhost:3030';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
