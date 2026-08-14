import { useState, useEffect } from 'react'
import {
  Package, DollarSign, AlertTriangle, TrendingUp, ArrowUp, ArrowDown,
  ShoppingCart, Truck, BarChart2, RefreshCw, ArrowUpRight
} from 'lucide-react'
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts'
import api from '../services/api'
import { formatCurrency, formatNumber, timeAgo } from '../utils/formatters'
import { useNavigate } from 'react-router-dom'

const PIE_COLORS = ['#0EA5E9', '#10B981', '#F59E0B', '#8B5CF6', '#EF4444', '#06B6D4']

const CustomTooltip = ({ active, payload, label, prefix = '' }) => {
  if (active && payload?.length) {
    return (
      <div style={{
        background: 'var(--bg-elevated)', border: '1px solid var(--border-default)',
        borderRadius: 8, padding: '10px 14px', fontSize: 13
      }}>
        <p style={{ color: 'var(--text-muted)', marginBottom: 4 }}>{label}</p>
        {payload.map((p, i) => (
          <p key={i} style={{ color: p.color || 'var(--text-primary)', fontWeight: 600 }}>
            {prefix}{typeof p.value === 'number' && prefix === '$'
              ? formatCurrency(p.value).replace('$', '')
              : formatNumber(p.value)}
          </p>
        ))}
      </div>
    )
  }
  return null
}

export default function Dashboard() {
  const navigate = useNavigate()
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const fetchStats = async () => {
    try {
      const res = await api.get('/reports/dashboard')
      setStats(res.data)
    } catch {
      // Use mock data when backend not ready
      setStats(MOCK_STATS)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => { fetchStats() }, [])

  const refresh = () => {
    setRefreshing(true)
    fetchStats()
  }

  if (loading) return (
    <div className="loading-overlay">
      <div className="spinner spinner-lg" />
    </div>
  )

  const s = stats || MOCK_STATS

  return (
    <div>
      {/* Page Header */}
      <div className="page-header">
        <div className="page-header-info">
          <h1>Dashboard</h1>
          <p>Real-time overview of your inventory operations</p>
        </div>
        <div className="page-header-actions">
          <button className="btn btn-secondary" onClick={refresh} disabled={refreshing} id="refresh-dashboard">
            <RefreshCw size={15} className={refreshing ? 'spin-anim' : ''} />
            Refresh
          </button>
          <button className="btn btn-primary" onClick={() => navigate('/products')} id="view-all-products">
            <Package size={15} /> View Products
          </button>
        </div>
      </div>

      {/* Low Stock Alert */}
      {s.lowStockCount > 0 && (
        <div className="alert-banner warning" style={{ cursor: 'pointer' }} onClick={() => navigate('/products?filter=lowstock')}>
          <AlertTriangle size={20} color="var(--warning)" className="alert-banner-icon" />
          <div className="alert-banner-body">
            <h4 style={{ color: 'var(--warning)' }}>Low Stock Alert</h4>
            <p>{s.lowStockCount} product{s.lowStockCount !== 1 ? 's' : ''} are below minimum stock level. Click to review.</p>
          </div>
          <ArrowUpRight size={16} color="var(--warning)" style={{ marginLeft: 'auto', flexShrink: 0 }} />
        </div>
      )}

      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-header">
            <div className="kpi-icon accent"><Package size={22} /></div>
            <div className="kpi-trend up"><ArrowUp size={12} />{s.productGrowth || 0}%</div>
          </div>
          <div className="kpi-value">{formatNumber(s.totalProducts)}</div>
          <div className="kpi-label">Total Products</div>
        </div>

        <div className="kpi-card success">
          <div className="kpi-header">
            <div className="kpi-icon success"><DollarSign size={22} /></div>
            <div className="kpi-trend up"><ArrowUp size={12} />{s.valueGrowth || 0}%</div>
          </div>
          <div className="kpi-value">{formatCurrency(s.totalStockValue)}</div>
          <div className="kpi-label">Total Stock Value</div>
        </div>

        <div className="kpi-card warning">
          <div className="kpi-header">
            <div className="kpi-icon warning"><AlertTriangle size={22} /></div>
            <div className="kpi-trend down"><ArrowDown size={12} />{s.lowStockChange || 0}</div>
          </div>
          <div className="kpi-value">{formatNumber(s.lowStockCount)}</div>
          <div className="kpi-label">Low Stock Items</div>
        </div>

        <div className="kpi-card info">
          <div className="kpi-header">
            <div className="kpi-icon info"><ShoppingCart size={22} /></div>
            <div className="kpi-trend up"><ArrowUp size={12} />{s.orderGrowth || 0}%</div>
          </div>
          <div className="kpi-value">{formatNumber(s.pendingOrders)}</div>
          <div className="kpi-label">Pending Orders</div>
        </div>
      </div>

      {/* Charts Row 1 */}
      <div className="charts-grid">
        {/* Stock Movement Line Chart */}
        <div className="card">
          <div className="card-header">
            <div className="card-title"><BarChart2 size={18} /> Stock Movement (30 days)</div>
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={s.movementChart || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
              <XAxis dataKey="date" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 12 }} tickLine={false} axisLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: 13, color: 'var(--text-secondary)' }} />
              <Line type="monotone" dataKey="in" stroke="var(--success)" strokeWidth={2} dot={false} name="Stock In" />
              <Line type="monotone" dataKey="out" stroke="var(--accent)" strokeWidth={2} dot={false} name="Stock Out" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Category Distribution Pie */}
        <div className="card">
          <div className="card-header">
            <div className="card-title"><Package size={18} /> By Category</div>
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie
                data={s.categoryChart || []}
                cx="50%"
                cy="45%"
                innerRadius={70}
                outerRadius={100}
                paddingAngle={3}
                dataKey="value"
              >
                {(s.categoryChart || []).map((_, i) => (
                  <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(val) => [formatNumber(val), 'Products']} contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 8 }} />
              <Legend wrapperStyle={{ fontSize: 12, color: 'var(--text-secondary)' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="charts-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
        {/* Monthly Revenue Bar */}
        <div className="card">
          <div className="card-header">
            <div className="card-title"><TrendingUp size={18} /> Monthly Sales Value</div>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={s.monthlyChart || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
              <XAxis dataKey="month" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 12 }} tickLine={false} axisLine={false} />
              <Tooltip content={<CustomTooltip prefix="$" />} />
              <Bar dataKey="value" fill="var(--accent)" radius={[4, 4, 0, 0]} name="Value" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Recent Activity */}
        <div className="card">
          <div className="card-header">
            <div className="card-title"><RefreshCw size={18} /> Recent Activity</div>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/movements')}>View All</button>
          </div>
          <div className="activity-list">
            {(s.recentActivity || []).slice(0, 6).map((act, i) => (
              <div key={i} className="activity-item">
                <div className="activity-dot" style={{ background: act.color || 'var(--accent)' }} />
                <div className="activity-content">
                  <div className="activity-title">{act.title}</div>
                  <div className="activity-time">{timeAgo(act.createdAt)}</div>
                </div>
                <span className={`badge badge-${act.type === 'in' ? 'success' : 'accent'}`}>
                  {act.type === 'in' ? '+' : '-'}{act.quantity}
                </span>
              </div>
            ))}
            {(!s.recentActivity || s.recentActivity.length === 0) && (
              <div className="empty-state" style={{ padding: '32px 0' }}>
                <p>No recent activity</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20, marginTop: 0 }}>
        <div className="card">
          <div className="card-title" style={{ marginBottom: 16 }}><Truck size={16} /> Top Suppliers</div>
          {(s.topSuppliers || []).map((sup, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border-subtle)' }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}>{sup.name}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{sup.products} products</div>
              </div>
              <span className="badge badge-success">{formatCurrency(sup.value)}</span>
            </div>
          ))}
        </div>

        <div className="card">
          <div className="card-title" style={{ marginBottom: 16 }}><AlertTriangle size={16} /> Low Stock Items</div>
          {(s.lowStockItems || []).slice(0, 5).map((item, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border-subtle)', cursor: 'pointer' }} onClick={() => navigate('/products')}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}>{item.name}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Min: {item.minStock}</div>
              </div>
              <span className={`badge ${item.stockQuantity === 0 ? 'badge-danger' : 'badge-warning'}`}>
                {item.stockQuantity} left
              </span>
            </div>
          ))}
        </div>

        <div className="card">
          <div className="card-title" style={{ marginBottom: 16 }}><ShoppingCart size={16} /> Pending Orders</div>
          {(s.pendingOrdersList || []).slice(0, 5).map((ord, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border-subtle)' }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}>{ord.orderNumber}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{timeAgo(ord.createdAt)}</div>
              </div>
              <span className="badge badge-warning">{formatCurrency(ord.totalAmount)}</span>
            </div>
          ))}
        </div>
      </div>

      <style>{`.spin-anim { animation: spin 0.8s linear infinite; }`}</style>
    </div>
  )
}

// Mock data for display before backend is connected
const MOCK_STATS = {
  totalProducts: 1284,
  totalStockValue: 284750,
  lowStockCount: 12,
  pendingOrders: 8,
  productGrowth: 4.2,
  valueGrowth: 7.1,
  orderGrowth: 12.5,
  lowStockChange: 3,
  movementChart: [
    { date: 'Aug 1', in: 45, out: 30 }, { date: 'Aug 3', in: 60, out: 45 },
    { date: 'Aug 5', in: 30, out: 55 }, { date: 'Aug 7', in: 80, out: 40 },
    { date: 'Aug 9', in: 55, out: 65 }, { date: 'Aug 11', in: 70, out: 30 },
    { date: 'Aug 13', in: 90, out: 50 }, { date: 'Aug 15', in: 40, out: 70 },
  ],
  categoryChart: [
    { name: 'Electronics', value: 320 }, { name: 'Clothing', value: 240 },
    { name: 'Food', value: 180 }, { name: 'Tools', value: 120 },
    { name: 'Other', value: 80 },
  ],
  monthlyChart: [
    { month: 'Mar', value: 42000 }, { month: 'Apr', value: 55000 },
    { month: 'May', value: 48000 }, { month: 'Jun', value: 61000 },
    { month: 'Jul', value: 58000 }, { month: 'Aug', value: 72000 },
  ],
  recentActivity: [
    { title: 'iPhone 15 Case — Stock In', quantity: 50, type: 'in', color: 'var(--success)', createdAt: new Date(Date.now() - 600000).toISOString() },
    { title: 'Wireless Keyboard — Sold', quantity: 10, type: 'out', color: 'var(--accent)', createdAt: new Date(Date.now() - 1800000).toISOString() },
    { title: 'USB-C Hub — Stock In', quantity: 25, type: 'in', color: 'var(--success)', createdAt: new Date(Date.now() - 3600000).toISOString() },
    { title: 'Laptop Stand — Adjusted', quantity: 5, type: 'out', color: 'var(--warning)', createdAt: new Date(Date.now() - 7200000).toISOString() },
    { title: 'HDMI Cable — Purchased', quantity: 100, type: 'in', color: 'var(--success)', createdAt: new Date(Date.now() - 14400000).toISOString() },
  ],
  topSuppliers: [
    { name: 'TechWorld Ltd', products: 284, value: 95000 },
    { name: 'GlobalParts Inc', products: 156, value: 72000 },
    { name: 'Swift Supply Co', products: 89, value: 45000 },
  ],
  lowStockItems: [
    { name: 'USB-C Cable 2m', stockQuantity: 3, minStock: 20 },
    { name: 'Wireless Mouse', stockQuantity: 5, minStock: 15 },
    { name: 'AA Batteries Pack', stockQuantity: 8, minStock: 50 },
    { name: 'Screen Protector', stockQuantity: 0, minStock: 30 },
    { name: 'Phone Stand', stockQuantity: 2, minStock: 10 },
  ],
  pendingOrdersList: [
    { orderNumber: 'PO-2024-001', totalAmount: 12500, createdAt: new Date(Date.now() - 86400000).toISOString() },
    { orderNumber: 'PO-2024-002', totalAmount: 8200, createdAt: new Date(Date.now() - 172800000).toISOString() },
    { orderNumber: 'SO-2024-015', totalAmount: 3400, createdAt: new Date(Date.now() - 259200000).toISOString() },
  ]
}
