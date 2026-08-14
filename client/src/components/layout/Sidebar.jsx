import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, Package, Tags, Truck, Warehouse,
  ArrowLeftRight, ShoppingCart, BarChart3, Users, Settings,
  ChevronLeft, ChevronRight, ClipboardList, TrendingDown,
  Box
} from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'

const NAV = [
  {
    section: 'Overview',
    items: [
      { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    ]
  },
  {
    section: 'Inventory',
    items: [
      { to: '/products', icon: Package, label: 'Products' },
      { to: '/categories', icon: Tags, label: 'Categories' },
      { to: '/warehouses', icon: Warehouse, label: 'Warehouses' },
      { to: '/movements', icon: ArrowLeftRight, label: 'Stock Movements' },
    ]
  },
  {
    section: 'Procurement',
    items: [
      { to: '/suppliers', icon: Truck, label: 'Suppliers' },
      { to: '/orders/purchase', icon: ClipboardList, label: 'Purchase Orders' },
      { to: '/orders/sales', icon: ShoppingCart, label: 'Sales Orders' },
    ]
  },
  {
    section: 'Analytics',
    items: [
      { to: '/reports', icon: BarChart3, label: 'Reports' },
    ]
  },
  {
    section: 'Administration',
    items: [
      { to: '/users', icon: Users, label: 'User Management' },
      { to: '/settings', icon: Settings, label: 'Settings' },
    ]
  },
]

export default function Sidebar({ collapsed, onToggle, lowStockCount }) {
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'

  return (
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">
          <Box size={20} color="white" strokeWidth={2.5} />
        </div>
        <span className="sidebar-logo-text">InvenTrack</span>
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav">
        {NAV.map(section => {
          // Hide admin sections for non-admins
          if (section.section === 'Administration' && !isAdmin) return null
          return (
            <div key={section.section}>
              <div className="nav-section-label">{section.section}</div>
              {section.items.map(item => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                  title={collapsed ? item.label : undefined}
                >
                  <item.icon className="nav-icon" size={18} />
                  <span className="nav-label">{item.label}</span>
                  {item.to === '/products' && lowStockCount > 0 && (
                    <span className="nav-badge">{lowStockCount}</span>
                  )}
                </NavLink>
              ))}
            </div>
          )
        })}
      </nav>

      {/* Collapse Toggle */}
      <div className="sidebar-footer">
        <button className="sidebar-toggle" onClick={onToggle}>
          {collapsed ? <ChevronRight size={16} /> : <><ChevronLeft size={16} /><span className="nav-label">Collapse</span></>}
        </button>
      </div>
    </aside>
  )
}
