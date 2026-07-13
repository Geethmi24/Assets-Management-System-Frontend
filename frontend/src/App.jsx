import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Landing from './pages/Landing';
import Dashboard from './pages/Dashboard';
import AssetList from './pages/AssetList';
import AddAsset from './pages/AddAsset';
import EditAsset from './pages/EditAsset';
import AssetDetails from './pages/AssetDetails';
import AssetFilter from './pages/AssetFilter';
import Employees from './pages/Employees';
import Maintenance from './pages/Maintenance';
import Reports from './pages/Reports';
import Notifications from './pages/Notifications';
import ExcelImport from './pages/ExcelImport';
import Settings from './pages/Settings';
import Tickets from './pages/Tickets';
import Software from './pages/Software';
import Network from './pages/Network';
import DeviceHistory from './pages/DeviceHistory';
import DeviceCatalog from './pages/DeviceCatalog';
import AssetAssign from './pages/AssetAssign';
import CategoryManagement from './pages/CategoryManagement';
import NotFound from './pages/NotFound';
import ExcelDevices from './pages/ExcelDevices';
import MainLayout from './layouts/MainLayout';
import ProtectedRoute from './components/ProtectedRoute';
import { ExcelProvider } from './context/ExcelContext';
import { DeviceHistoryProvider } from './context/DeviceHistoryContext';
import { CategoriesProvider } from './context/CategoriesContext';
import { AssetProvider } from './context/AssetContext';

const router = createBrowserRouter([
  { path: '/', element: <Landing /> },
  { path: '/dashboard', element: <ProtectedRoute><MainLayout><Dashboard /></MainLayout></ProtectedRoute> },
  { path: '/assets', element: <ProtectedRoute><MainLayout><AssetList /></MainLayout></ProtectedRoute> },
  { path: '/assets/filter', element: <ProtectedRoute><MainLayout><AssetFilter /></MainLayout></ProtectedRoute> },
  { path: '/device-catalog', element: <ProtectedRoute><MainLayout><DeviceCatalog /></MainLayout></ProtectedRoute> },
  { path: '/assets/add', element: <ProtectedRoute><MainLayout><AddAsset /></MainLayout></ProtectedRoute> },
  { path: '/assets/assign', element: <ProtectedRoute><MainLayout><AssetAssign /></MainLayout></ProtectedRoute> },
  { path: '/assets/edit/:id', element: <ProtectedRoute><MainLayout><EditAsset /></MainLayout></ProtectedRoute> },
  { path: '/assets/:id', element: <ProtectedRoute><MainLayout><AssetDetails /></MainLayout></ProtectedRoute> },
  { path: '/tickets', element: <ProtectedRoute><MainLayout><Tickets /></MainLayout></ProtectedRoute> },
  { path: '/software', element: <ProtectedRoute><MainLayout><Software /></MainLayout></ProtectedRoute> },
  { path: '/network', element: <ProtectedRoute><MainLayout><Network /></MainLayout></ProtectedRoute> },
  { path: '/employees', element: <ProtectedRoute><MainLayout><Employees /></MainLayout></ProtectedRoute> },
  { path: '/maintenance', element: <ProtectedRoute><MainLayout><Maintenance /></MainLayout></ProtectedRoute> },
  { path: '/reports', element: <ProtectedRoute><MainLayout><Reports /></MainLayout></ProtectedRoute> },
  { path: '/notifications', element: <ProtectedRoute><MainLayout><Notifications /></MainLayout></ProtectedRoute> },
  { path: '/import', element: <ProtectedRoute><MainLayout><ExcelImport /></MainLayout></ProtectedRoute> },
  { path: '/excel-devices', element: <ProtectedRoute><MainLayout><ExcelDevices /></MainLayout></ProtectedRoute> },
  { path: '/settings', element: <ProtectedRoute><MainLayout><Settings /></MainLayout></ProtectedRoute> },
  { path: '/device-history', element: <ProtectedRoute><MainLayout><DeviceHistory /></MainLayout></ProtectedRoute> },
  { path: '/categories', element: <ProtectedRoute><MainLayout><CategoryManagement /></MainLayout></ProtectedRoute> },
  { path: '*', element: <NotFound /> },
], {
  future: {
    v7_relativeSplatPath: true,
    v7_startTransition: true,
  }
});

function App() {
  return (
    <CategoriesProvider>
      <ExcelProvider>
        <DeviceHistoryProvider>
          <AssetProvider>
            <RouterProvider router={router} />
            <Toaster position="top-right" />
          </AssetProvider>
        </DeviceHistoryProvider>
      </ExcelProvider>
    </CategoriesProvider>
  );
}

export default App;
