import { useState, useEffect } from 'react'
import { BarChart3, Download, TrendingUp, DollarSign, Package, ArrowLeftRight, RefreshCw } from 'lucide-react'
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts'
import api from '../services/api'
import { formatCurrency, formatNumber, formatDate } from '../utils/formatters'
import toast from 'react-hot-toast'

const PIE_COLORS = ['#0EA5E9', '#10B981', '#F59E0B', '#8B5CF6', '#EF4444', '#06B6D4']

const MOCK_REPORT = {
  totalValue: 284750,
  totalProducts: 1284,
  totalMovements: 5421,
  grossProfit: 98200,
  topProducts: [
    { name: 'Wireless Keyboard', sold: 420, revenue: 33597 },
    { name: 'iPhone 15 Case', sold: 380, revenue: 7598 },
    { name: 'USB-C Hub', sold: 310, revenue: 12400 },
    { name: 'HDMI Cable', sold: 290, revenue: 4350 },
    { name: 'Laptop Stand', sold: 215, revenue: 7500 },
  ],
  categoryValue: [
    { name: 'Electronics', value: 142000 }, { name: 'Clothing', value: 68000 },
    { name: 'Food', value: 42000 }, { name: 'Tools', value: 21000 }, { name: 'Other', value: 11750 },
  ],
  monthlyRevenue: [
    { month: 'Mar', revenue: 42000, cost: 28000 }, { month: 'Apr', revenue: 55000, cost: 38000 },
    { month: 'May', revenue: 48000, cost: 32000 }, { month: 'Jun', revenue: 61000, cost: 41000 },
    { month: 'Jul', revenue: 58000, cost: 39000 }, { month: 'Aug', revenue: 72000, cost: 46000 },
  ],
  movementByType: [
    { type: 'Purchase', count: 1840 }, { type: 'Sale', count: 2210 },
    { type: 'Transfer', count: 680 }, { type: 'Return', count: 420 }, { type: 'Adjustment', count: 271 },
  ],
  lowStockProducts: [
    { name: 'USB-C Cable 2m', stockQuantity: 3, minStockLevel: 20, value: 9 },
    { name: 'Wireless Mouse', stockQuantity: 5, minStockLevel: 15, value: 125 },
    { name: 'AA Batteries Pack', stockQuantity: 8, minStockLevel: 50, value: 72 },
    { name: 'Screen Protector', stockQuantity: 0, minStockLevel: 30, value: 0 },
  ]
}

export default function Reports() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('overview')
  const [exporting, setExporting] = useState(false)

  const fetchStats = async () => {
    setLoading(true)
    try {
      const res = await api.get('/reports/full')
      setStats(res.data)
    } catch { setStats(MOCK_REPORT) }
    finally { setLoading(false) }
  }

  useEffect(() => { fetchStats() }, [])

  const exportReport = async (format) => {
    setExporting(true)
    try {
      const res = await api.get(`/reports/export?format=${format}`, { responseType: 'blob' })
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url; a.download = `inventory-report.${format}`; a.click()
      URL.revokeObjectURL(url)
      toast.success(`Report exported as ${format.toUpperCase()}`)
    } catch { toast.error('Export failed') }
    finally { setExporting(false) }
  }

  if (loading) return <div className="loading-overlay"><div className="spinner spinner-lg" /></div>

  const s = stats || MOCK_REPORT

  return (
    <div>
      <div className="page-header">
        <div className="page-header-info">
          <h1>Reports & Analytics</h1>
          <p>Deep insights into inventory performance, valuation, and trends</p>
        </div>
        <div className="page-header-actions">
          <button className="btn btn-secondary" onClick={() => exportReport('csv')} disabled={exporting} id="export-csv-btn">
            <Download size={15} /> Export CSV
          </button>
          <button className="btn btn-secondary" onClick={() => exportReport('pdf')} disabled={exporting} id="export-pdf-btn">
            <Download size={15} /> Export PDF
          </button>
          <button className="btn btn-ghost btn-icon" onClick={fetchStats} title="Refresh"><RefreshCw size={15} /></button>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs" style={{ marginBottom: 24 }}>
        {['overview', 'revenue', 'stock', 'movements'].map(tab => (
          <button key={tab} className={`tab ${activeTab === tab ? 'active' : ''}`} onClick={() => setActiveTab(tab)} id={`tab-${tab}`}>
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <div>
          {/* KPI Summary */}
          <div className="kpi-grid" style={{ marginBottom: 24 }}>
            <div className="kpi-card">
              <div className="kpi-header"><div className="kpi-icon accent"><DollarSign size={22} /></div></div>
              <div className="kpi-value">{formatCurrency(s.totalValue)}</div>
              <div className="kpi-label">Total Inventory Value</div>
            </div>
            <div className="kpi-card success">
              <div className="kpi-header"><div className="kpi-icon success"><TrendingUp size={22} /></div></div>
              <div className="kpi-value">{formatCurrency(s.grossProfit)}</div>
              <div className="kpi-label">Gross Profit (Period)</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-header"><div className="kpi-icon info"><Package size={22} /></div></div>
              <div className="kpi-value">{formatNumber(s.totalProducts)}</div>
              <div className="kpi-label">Total SKUs</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-header"><div className="kpi-icon warning"><ArrowLeftRight size={22} /></div></div>
              <div className="kpi-value">{formatNumber(s.totalMovements)}</div>
              <div className="kpi-label">Total Movements</div>
            </div>
          </div>

          <div className="charts-grid">
            <div className="card">
              <div className="card-title" style={{ marginBottom: 16 }}><TrendingUp size={16} /> Top Products by Revenue</div>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={s.topProducts} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" horizontal={false} />
                  <XAxis type="number" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} tickLine={false} axisLine={false} tickFormatter={v => `$${v/1000}k`} />
                  <YAxis type="category" dataKey="name" tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} tickLine={false} axisLine={false} width={120} />
                  <Tooltip formatter={(val) => [formatCurrency(val), 'Revenue']} contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 8 }} />
                  <Bar dataKey="revenue" fill="var(--accent)" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="card">
              <div className="card-title" style={{ marginBottom: 16 }}><Package size={16} /> Stock Value by Category</div>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie data={s.categoryValue} cx="50%" cy="45%" innerRadius={60} outerRadius={90} paddingAngle={3} dataKey="value">
                    {s.categoryValue.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(val) => [formatCurrency(val)]} contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 8 }} />
                  <Legend wrapperStyle={{ fontSize: 12, color: 'var(--text-secondary)' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'revenue' && (
        <div>
          <div className="card" style={{ marginBottom: 20 }}>
            <div className="card-title" style={{ marginBottom: 16 }}><TrendingUp size={16} /> Revenue vs Cost (6 Months)</div>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={s.monthlyRevenue}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                <XAxis dataKey="month" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 12 }} tickLine={false} axisLine={false} tickFormatter={v => `$${v/1000}k`} />
                <Tooltip formatter={(val) => [formatCurrency(val)]} contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 8 }} />
                <Legend wrapperStyle={{ fontSize: 13, color: 'var(--text-secondary)' }} />
                <Bar dataKey="revenue" fill="var(--success)" radius={[4, 4, 0, 0]} name="Revenue" />
                <Bar dataKey="cost" fill="var(--accent)" radius={[4, 4, 0, 0]} name="Cost" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="table-wrapper">
            <div className="table-toolbar">
              <div className="card-title"><BarChart3 size={16} /> Revenue Breakdown by Product</div>
            </div>
            <table className="data-table">
              <thead><tr><th>Product</th><th>Units Sold</th><th>Revenue</th><th>Avg Price</th></tr></thead>
              <tbody>
                {s.topProducts.map((p, i) => (
                  <tr key={i}>
                    <td className="col-primary">{p.name}</td>
                    <td>{formatNumber(p.sold)}</td>
                    <td className="col-primary">{formatCurrency(p.revenue)}</td>
                    <td>{formatCurrency(p.revenue / p.sold)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'stock' && (
        <div>
          <div className="alert-banner warning">
            <Package size={20} color="var(--warning)" className="alert-banner-icon" />
            <div className="alert-banner-body">
              <h4 style={{ color: 'var(--warning)' }}>Low Stock Items Requiring Attention</h4>
              <p>{s.lowStockProducts?.length} products are below minimum stock threshold</p>
            </div>
          </div>

          <div className="table-wrapper">
            <table className="data-table">
              <thead><tr><th>Product</th><th>Current Stock</th><th>Min Level</th><th>Stock Value</th><th>Action</th></tr></thead>
              <tbody>
                {s.lowStockProducts?.map((p, i) => (
                  <tr key={i}>
                    <td className="col-primary">{p.name}</td>
                    <td>
                      <span className={`badge ${p.stockQuantity === 0 ? 'badge-danger' : 'badge-warning'}`}>
                        {p.stockQuantity === 0 ? 'Out of Stock' : `${p.stockQuantity} units`}
                      </span>
                    </td>
                    <td>{p.minStockLevel}</td>
                    <td>{formatCurrency(p.value)}</td>
                    <td><button className="btn btn-secondary btn-sm">Create PO</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'movements' && (
        <div>
          <div className="charts-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
            <div className="card">
              <div className="card-title" style={{ marginBottom: 16 }}><ArrowLeftRight size={16} /> Movements by Type</div>
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie data={s.movementByType} cx="50%" cy="45%" innerRadius={65} outerRadius={100} paddingAngle={3} dataKey="count">
                    {s.movementByType.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(val) => [formatNumber(val), 'Movements']} contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 8 }} />
                  <Legend wrapperStyle={{ fontSize: 12, color: 'var(--text-secondary)' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="card">
              <div className="card-title" style={{ marginBottom: 16 }}>Movement Volume by Type</div>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={s.movementByType}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                  <XAxis dataKey="type" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 12 }} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 8 }} />
                  <Bar dataKey="count" fill="var(--accent)" radius={[4, 4, 0, 0]} name="Count" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
