  import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import {
  LayoutDashboard,
  Package,
  Users,
  ClipboardList,
  Wrench,
  BarChart3,
  Bell,
  Upload,
  Settings,
  Ticket,
  Monitor,
  Network,
  History,
  LogOut,
  Sun,
  Moon,
  Tags,
  Layers,
  Filter,
} from 'lucide-react';

const Sidebar = ({ children }) => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const userRoleRaw = user?.role || '';
  const userRole = String(userRoleRaw).toLowerCase().trim();
  const isAdminRole = userRole.includes('admin') || userRole === 'manager' || userRole === 'technician';

  // TEMP DEBUG: log user role to help diagnose missing sidebar links
  // Remove this after verifying the role value in the running app
  console.debug('Sidebar user:', user, 'userRole:', userRole, 'isAdminRole:', isAdminRole);

  const menuItems = [
    { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/assets', label: 'Assets Devices', icon: Package },
    { path: '/assets/filter', label: 'Asset Filter', icon: Filter },
    { path: '/device-catalog', label: 'Device Catalog', icon: Layers },
     { path: '/employees', label: 'Employees', icon: Users },
    { path: '/assets/assign', label: 'Assets Assign', icon: ClipboardList },
    ...(isAdminRole ? [{ path: '/assets/add', label: 'Add Asset', icon: Package }] : []),
    
    { path: '/maintenance', label: 'Maintenance', icon: Wrench },
    { path: '/reports', label: 'Reports', icon: BarChart3 },
    { path: '/device-history', label: 'Device History', icon: History },
    { path: '/categories', label: 'Category Management', icon: Tags },
    ...(isAdminRole ? [{ path: '/import', label: 'Excel Import', icon: Upload }] : []),
    ...(isAdminRole ? [{ path: '/excel-devices', label: 'Excel Devices', icon: Monitor }] : []),
  ];

  return (
    <div className="flex h-screen overflow-hidden bg-bg-main">
      <div className="flex w-64 flex-col bg-sidebar-dark border-r border-cards-gray">
        <div className="p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold text-primary-accent">Mega Phamer Group of Company Asset Management System</h1>
              <p className="text-sm text-text-secondary mt-1">Spiceworks Style</p>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 px-3 text-sm text-slate-100 transition hover:bg-slate-800"
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-4 py-2 space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex w-full items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                  isActive
                    ? 'bg-primary-accent text-text-main'
                    : 'text-text-secondary hover:bg-cards-gray hover:text-text-main'
                }`}
              >
                <Icon size={18} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto border-t border-cards-gray p-4">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 bg-primary-accent rounded-full flex items-center justify-center text-sm font-semibold text-text-main">
              {user?.fullName?.charAt(0) || 'U'}
            </div>
            <div>
              <p className="text-sm font-medium text-text-main">{user?.fullName || 'User'}</p>
              <p className="text-xs text-text-secondary">{user?.role || 'Role'}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        <main className="p-6">
          {children}
        </main>
      </div>
    </div>
  );
};

export default Sidebar;
