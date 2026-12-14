import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import toast from 'react-hot-toast'
import {
  LayoutDashboard, Package, FileText, Layers, Users,
  Truck, BarChart2, LogOut, Bell, ChevronRight
} from 'lucide-react'

const navItems = [
  { section: 'Main', items: [
    { to: '/dashboard', icon: <LayoutDashboard size={16} />, label: 'Dashboard' },
  ]},
  { section: 'Inventory', items: [
    { to: '/products', icon: <Package size={16} />, label: 'Products' },
    { to: '/inventory', icon: <Layers size={16} />, label: 'Stock Ledger' },
    { to: '/suppliers', icon: <Truck size={16} />, label: 'Suppliers' },
  ]},
  { section: 'Sales', items: [
    { to: '/invoices', icon: <FileText size={16} />, label: 'Invoices' },
    { to: '/customers', icon: <Users size={16} />, label: 'Customers' },
  ]},
  { section: 'Analytics', items: [
    { to: '/reports', icon: <BarChart2 size={16} />, label: 'Reports' },
  ]},
]

export default function Layout() {
  const { user, logout, isAdmin } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    toast.success('Logged out')
    navigate('/login')
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <h1>InventoryPro</h1>
          <p>Management System</p>
        </div>

        <nav className="sidebar-nav">
          {navItems.map(group => (
            <div className="nav-section" key={group.section}>
              <div className="nav-section-title">{group.section}</div>
              {group.items.map(item => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
                >
                  {item.icon}
                  {item.label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="user-card">
            <div className="user-avatar">{user?.name?.[0]?.toUpperCase()}</div>
            <div className="user-info">
              <div className="user-name">{user?.name}</div>
              <div className="user-role">{user?.role?.toLowerCase()}</div>
            </div>
          </div>
          <button className="logout-btn" onClick={handleLogout}>
            <LogOut size={14} /> Sign Out
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div style={{ fontSize: 13, color: 'var(--text2)' }}>
            {isAdmin ? '🔑 Admin Access' : '👤 Staff Access'}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 13, color: 'var(--text2)' }}>
              Welcome, <strong>{user?.name}</strong>
            </span>
          </div>
        </header>
        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
