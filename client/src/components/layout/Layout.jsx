import { useState, useEffect } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import Header from './Header'
import api from '../../services/api'

export default function Layout() {
  const [collapsed, setCollapsed] = useState(false)
  const [lowStockCount, setLowStockCount] = useState(0)

  useEffect(() => {
    api.get('/products?lowStock=true&limit=1')
      .then(res => setLowStockCount(res.data.lowStockTotal || 0))
      .catch(() => {})
  }, [])

  return (
    <div className="app-layout">
      <Sidebar
        collapsed={collapsed}
        onToggle={() => setCollapsed(c => !c)}
        lowStockCount={lowStockCount}
      />
      <div className={`main-content ${collapsed ? 'sidebar-collapsed' : ''}`}>
        <Header />
        <div className="page-wrapper">
          <Outlet />
        </div>
      </div>
    </div>
  )
}
