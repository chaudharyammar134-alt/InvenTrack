import { useState, useEffect, useCallback } from 'react'
import { ArrowLeftRight, Plus, Filter, Download, X, Check, AlertCircle, ArrowUp, ArrowDown, Search } from 'lucide-react'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import api from '../services/api'
import { formatDateTime, formatNumber, MOVEMENT_TYPES, timeAgo } from '../utils/formatters'
import { useAuth } from '../hooks/useAuth'

const BADGE_MAP = { purchase: 'badge-success', sale: 'badge-accent', transfer: 'badge-info', return: 'badge-warning', adjustment: 'badge-default', damage: 'badge-danger' }

const MOCK_MOVEMENTS = [
  { _id: '1', product: { name: 'iPhone 15 Case', sku: 'PHN-1234' }, type: 'purchase', quantity: 100, previousQty: 45, newQty: 145, reference: 'PO-2024-001', notes: 'Regular restocking', performedBy: { name: 'Admin User' }, createdAt: new Date(Date.now() - 600000).toISOString() },
  { _id: '2', product: { name: 'Wireless Keyboard', sku: 'KEY-5678' }, type: 'sale', quantity: 5, previousQty: 45, newQty: 40, reference: 'SO-2024-012', performedBy: { name: 'Manager' }, createdAt: new Date(Date.now() - 3600000).toISOString() },
  { _id: '3', product: { name: 'USB-C Hub', sku: 'HUB-9012' }, type: 'transfer', quantity: 20, previousQty: 80, newQty: 60, reference: 'TRF-001', notes: 'Moved to West Coast Depot', performedBy: { name: 'Admin User' }, createdAt: new Date(Date.now() - 7200000).toISOString() },
  { _id: '4', product: { name: 'HDMI Cable 1.5m', sku: 'CAB-6789' }, type: 'adjustment', quantity: 3, previousQty: 223, newQty: 220, reference: 'ADJ-001', notes: 'Physical count correction', performedBy: { name: 'Manager' }, createdAt: new Date(Date.now() - 86400000).toISOString() },
  { _id: '5', product: { name: 'AA Batteries', sku: 'BAT-2345' }, type: 'damage', quantity: 12, previousQty: 200, newQty: 188, notes: 'Damaged in transit', performedBy: { name: 'Staff User' }, createdAt: new Date(Date.now() - 172800000).toISOString() },
  { _id: '6', product: { name: 'Laptop Stand', sku: 'STD-3456' }, type: 'return', quantity: 2, previousQty: 30, newQty: 32, reference: 'RET-001', notes: 'Customer return, good condition', performedBy: { name: 'Manager' }, createdAt: new Date(Date.now() - 259200000).toISOString() },
]

export default function Movements() {
  const { user } = useAuth()
  const canEdit = user?.role !== 'staff'
  const [movements, setMovements] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [filterType, setFilterType] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const LIMIT = 15

  const { register, handleSubmit, reset, watch, formState: { errors } } = useForm()

  const fetch = useCallback(async () => {
    setLoading(true)
    try {
      const params = { page, limit: LIMIT }
      if (filterType) params.type = filterType
      if (search) params.q = search
      const res = await api.get('/movements', { params })
      setMovements(res.data.movements || [])
      setTotal(res.data.total || 0)
    } catch { setMovements(MOCK_MOVEMENTS); setTotal(MOCK_MOVEMENTS.length) }
    finally { setLoading(false) }
  }, [page, filterType, search])

  useEffect(() => { fetch() }, [fetch])
  useEffect(() => { api.get('/products?limit=200').then(r => setProducts(r.data.products || [])).catch(() => {}) }, [])

  const onSubmit = async (data) => {
    setSubmitting(true)
    try {
      await api.post('/movements', { ...data, quantity: Number(data.quantity) })
      toast.success('Stock movement recorded')
      setModal(null); reset(); fetch()
    } catch (err) { toast.error(err.response?.data?.message || 'Failed') }
    finally { setSubmitting(false) }
  }

  const isInbound = (type) => ['purchase', 'return'].includes(type)

  return (
    <div>
      <div className="page-header">
        <div className="page-header-info">
          <h1>Stock Movements</h1>
          <p>Complete audit trail of all inventory in/out/adjustment transactions</p>
        </div>
        {canEdit && (
          <button className="btn btn-primary" onClick={() => { reset(); setModal('add') }} id="add-movement-btn">
            <Plus size={15} /> Record Movement
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="filter-row">
        <div className="table-search" style={{ maxWidth: 280 }}>
          <Search size={14} className="table-search-icon" />
          <input type="text" placeholder="Search product, reference..." value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} id="movement-search" />
        </div>
        <select className="filter-select" value={filterType} onChange={e => { setFilterType(e.target.value); setPage(1) }} id="movement-type-filter">
          <option value="">All Types</option>
          {MOVEMENT_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
        {(search || filterType) && <button className="btn btn-ghost btn-sm" onClick={() => { setSearch(''); setFilterType('') }}><X size={14} /> Clear</button>}
      </div>

      <div className="table-wrapper">
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Date & Time</th>
                <th>Product</th>
                <th>Type</th>
                <th>Quantity</th>
                <th>Before → After</th>
                <th>Reference</th>
                <th>Performed By</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {loading ? Array.from({ length: 8 }).map((_, i) => (
                <tr key={i}>{Array.from({ length: 8 }).map((_, j) => <td key={j}><div className="skeleton" style={{ height: 14, width: '70%', borderRadius: 3 }} /></td>)}</tr>
              )) : movements.length === 0 ? (
                <tr><td colSpan={8}><div className="empty-state"><div className="empty-state-icon"><ArrowLeftRight size={28} /></div><h3>No Movements</h3><p>Stock movements will appear here</p></div></td></tr>
              ) : movements.map(m => {
                const inbound = isInbound(m.type)
                return (
                  <tr key={m._id}>
                    <td>
                      <div style={{ fontSize: 13, color: 'var(--text-primary)' }}>{formatDateTime(m.createdAt)}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{timeAgo(m.createdAt)}</div>
                    </td>
                    <td>
                      <div className="col-primary">{m.product?.name || '—'}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{m.product?.sku}</div>
                    </td>
                    <td><span className={`badge ${BADGE_MAP[m.type] || 'badge-default'}`}>{MOVEMENT_TYPES.find(t => t.value === m.type)?.label || m.type}</span></td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontWeight: 600, color: inbound ? 'var(--success)' : 'var(--danger)' }}>
                        {inbound ? <ArrowUp size={14} /> : <ArrowDown size={14} />}
                        {formatNumber(m.quantity)}
                      </div>
                    </td>
                    <td style={{ fontFamily: 'monospace', fontSize: 13 }}>
                      <span style={{ color: 'var(--text-muted)' }}>{formatNumber(m.previousQty)}</span>
                      <span style={{ color: 'var(--text-disabled)', margin: '0 6px' }}>→</span>
                      <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{formatNumber(m.newQty)}</span>
                    </td>
                    <td>{m.reference ? <code style={{ fontSize: 11, color: 'var(--accent)', background: 'var(--accent-subtle)', padding: '2px 6px', borderRadius: 4 }}>{m.reference}</code> : '—'}</td>
                    <td>{m.performedBy?.name || '—'}</td>
                    <td style={{ maxWidth: 200 }}><span className="truncate" style={{ display: 'block', color: 'var(--text-muted)', fontSize: 13 }}>{m.notes || '—'}</span></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <div className="pagination">
          <div className="pagination-info">
            {formatNumber(Math.min((page - 1) * LIMIT + 1, total))}–{formatNumber(Math.min(page * LIMIT, total))} of {formatNumber(total)} movements
          </div>
          <div className="pagination-controls">
            <button className="page-btn" disabled={page === 1} onClick={() => setPage(p => p - 1)}>‹</button>
            <button className="page-btn active">{page}</button>
            <button className="page-btn" disabled={page * LIMIT >= total} onClick={() => setPage(p => p + 1)}>›</button>
          </div>
        </div>
      </div>

      {/* Record Movement Modal */}
      {modal === 'add' && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="modal" id="movement-form-modal">
            <div className="modal-header">
              <div className="modal-title"><ArrowLeftRight size={18} /> Record Stock Movement</div>
              <button className="modal-close" onClick={() => setModal(null)}><X size={16} /></button>
            </div>
            <form onSubmit={handleSubmit(onSubmit)}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Product <span className="required">*</span></label>
                  <select className="form-select" {...register('product', { required: 'Select a product' })}>
                    <option value="">Select Product</option>
                    {products.map(p => <option key={p._id} value={p._id}>{p.name} (Stock: {p.stockQuantity})</option>)}
                  </select>
                  {errors.product && <span className="form-error"><AlertCircle size={12} />{errors.product.message}</span>}
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Movement Type <span className="required">*</span></label>
                    <select className="form-select" {...register('type', { required: 'Required' })}>
                      <option value="">Select Type</option>
                      {MOVEMENT_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                    </select>
                    {errors.type && <span className="form-error"><AlertCircle size={12} />{errors.type.message}</span>}
                  </div>
                  <div className="form-group">
                    <label className="form-label">Quantity <span className="required">*</span></label>
                    <input className="form-input" type="number" min="1" {...register('quantity', { required: 'Required', min: { value: 1, message: 'Min 1' } })} placeholder="0" />
                    {errors.quantity && <span className="form-error"><AlertCircle size={12} />{errors.quantity.message}</span>}
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Reference (PO/SO number)</label>
                  <input className="form-input" {...register('reference')} placeholder="e.g., PO-2024-001" />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" {...register('notes')} rows={3} placeholder="Reason for this movement..." />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting} id="save-movement-btn">
                  {submitting ? <div className="spinner" /> : <Check size={15} />} Record Movement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
