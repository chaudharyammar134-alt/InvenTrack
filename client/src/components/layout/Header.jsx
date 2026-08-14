import { useState, useRef, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Search, Bell, User, LogOut, Settings, ChevronDown } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { getInitials } from '../../utils/formatters'

const PAGE_TITLES = {
  '/dashboard': 'Dashboard',
  '/products': 'Products',
  '/categories': 'Categories',
  '/suppliers': 'Suppliers',
  '/warehouses': 'Warehouses',
  '/movements': 'Stock Movements',
  '/orders/purchase': 'Purchase Orders',
  '/orders/sales': 'Sales Orders',
  '/reports': 'Reports & Analytics',
  '/users': 'User Management',
  '/settings': 'Settings',
}

export default function Header({ notifications = [] }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchVal, setSearchVal] = useState('')
  const menuRef = useRef(null)

  const pageTitle = PAGE_TITLES[location.pathname] || 'InvenTrack'

  // Close dropdown when clicking outside
  useEffect(() => {
    function handler(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  return (
    <header className="header">
      <div className="header-left">
        <div>
          <div className="header-title">{pageTitle}</div>
        </div>
      </div>

      <div className="header-right">
        {/* Global Search */}
        <div className="header-search">
          <Search className="search-icon" />
          <input
            type="text"
            placeholder="Search products, orders..."
            value={searchVal}
            onChange={e => setSearchVal(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && searchVal.trim()) {
                navigate(`/products?q=${encodeURIComponent(searchVal.trim())}`)
                setSearchVal('')
              }
            }}
            id="global-search"
          />
        </div>

        {/* Notifications */}
        <button className="icon-btn" title="Notifications">
          <Bell size={18} />
          {notifications.length > 0 && <span className="notif-dot" />}
        </button>

        {/* User Menu */}
        <div className="dropdown-wrap" ref={menuRef}>
          <div
            className="user-avatar"
            onClick={() => setMenuOpen(o => !o)}
            title={user?.name}
            role="button"
            id="user-menu-btn"
          >
            {getInitials(user?.name)}
          </div>

          {menuOpen && (
            <div className="dropdown-menu">
              <div style={{ padding: '8px 12px 12px', borderBottom: '1px solid var(--border-subtle)' }}>
                <div style={{ fontWeight: 600, fontSize: '14px', color: 'var(--text-primary)' }}>{user?.name}</div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: 2 }}>{user?.email}</div>
                <div style={{ marginTop: 6 }}>
                  <span className={`badge badge-${user?.role === 'admin' ? 'accent' : user?.role === 'manager' ? 'info' : 'default'}`}>
                    {user?.role?.charAt(0).toUpperCase() + user?.role?.slice(1)}
                  </span>
                </div>
              </div>
              <div className="dropdown-item" onClick={() => { navigate('/settings'); setMenuOpen(false) }}>
                <Settings size={15} /> Profile & Settings
              </div>
              <div className="dropdown-divider" />
              <div className="dropdown-item danger" onClick={() => { logout(); navigate('/login') }}>
                <LogOut size={15} /> Sign Out
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
