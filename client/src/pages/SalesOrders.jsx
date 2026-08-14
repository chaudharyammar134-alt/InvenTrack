import { useState, useEffect, useCallback } from 'react'
import { Plus, ShoppingCart, X, Check, AlertCircle, Search, ChevronDown, ChevronUp } from 'lucide-react'
import { useForm, useFieldArray } from 'react-hook-form'
import toast from 'react-hot-toast'
import api from '../services/api'
import { formatCurrency, formatDate, getOrderStatusBadge, ORDER_STATUSES } from '../utils/formatters'
import { useAuth } from '../hooks/useAuth'

const MOCK_SO = [
  { _id: '1', orderNumber: 'SO-2024-001', customer: { name: 'RetailMax Corp', email: 'orders@retailmax.com' }, status: 'fulfilled', totalAmount: 3400, items: [{ product: { name: 'Wireless Keyboard' }, quantity: 10, unitPrice: 79.99, totalPrice: 799.9 }], createdAt: '2024-08-08T10:00:00Z', createdBy: { name: 'Manager' } },
  { _id: '2', orderNumber: 'SO-2024-002', customer: { name: 'QuickStore Ltd', email: 'buy@quickstore.com' }, status: 'processing', totalAmount: 1260, items: [], createdAt: '2024-08-10T09:00:00Z', createdBy: { name: 'Admin User' } },
  { _id: '3', orderNumber: 'SO-2024-003', customer: { name: 'BulkBuyers Inc', email: 'procurement@bulkbuyers.com' }, status: 'pending', totalAmount: 5800, items: [], createdAt: '2024-08-12T08:00:00Z', createdBy: { name: 'Manager' } },
]

export default function SalesOrders() {
  const { user } = useAuth()
  const canEdit = user?.role !== 'staff'
  const [orders, setOrders] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [filterStatus, setFilterStatus] = useState('')
  const [search, setSearch] = useState('')
  const [expandedRow, setExpandedRow] = useState(null)

  const { register, handleSubmit, reset, control, watch, setValue, formState: { errors } } = useForm({
    defaultValues: { items: [{ product: '', quantity: 1, unitPrice: 0 }] }
  })
  const { fields, append, remove } = useFieldArray({ control, name: 'items' })
  const watchedItems = watch('items')

  const fetch = useCallback(async () => {
    setLoading(true)
    try {
      const params = {}
      if (filterStatus) params.status = filterStatus
      if (search) params.q = search
      const res = await api.get('/orders?type=sale', { params })
      setOrders(res.data.orders || [])
    } catch { setOrders(MOCK_SO) }
    finally { setLoading(false) }
  }, [filterStatus, search])

  useEffect(() => { fetch() }, [fetch])
  useEffect(() => { api.get('/products?limit=200').then(r => setProducts(r.data.products || [])).catch(() => {}) }, [])

  const calcTotal = () => (watchedItems || []).reduce((sum, item) => sum + (Number(item.quantity || 0) * Number(item.unitPrice || 0)), 0)

  const onSubmit = async (data) => {
    setSubmitting(true)
    try {
      const payload = {
        ...data, type: 'sale',
        items: data.items.map(item => ({ ...item, quantity: Number(item.quantity), unitPrice: Number(item.unitPrice), totalPrice: Number(item.quantity) * Number(item.unitPrice) }))
      }
      await api.post('/orders', payload)
      toast.success('Sales order created')
      setModal(null); fetch()
    } catch (err) { toast.error(err.response?.data?.message || 'Failed') }
    finally { setSubmitting(false) }
  }

  const updateStatus = async (id, status) => {
    try { await api.patch(`/orders/${id}/status`, { status }); toast.success('Status updated'); fetch() }
    catch { toast.error('Failed to update status') }
  }

  return (
    <div>
      <div className="page-header">
        <div className="page-header-info">
          <h1>Sales Orders</h1>
          <p>Manage customer orders, fulfillment, and shipping</p>
        </div>
        {canEdit && <button className="btn btn-primary" onClick={() => { reset({ items: [{ product: '', quantity: 1, unitPrice: 0 }] }); setModal('add') }} id="create-so-btn"><Plus size={15} /> Create SO</button>}
      </div>

      <div className="filter-row">
        <div className="table-search" style={{ maxWidth: 280 }}>
          <Search size={14} className="table-search-icon" />
          <input type="text" placeholder="Search SO number, customer..." value={search} onChange={e => setSearch(e.target.value)} id="so-search" />
        </div>
        <select className="filter-select" value={filterStatus} onChange={e => setFilterStatus(e.target.value)} id="so-status-filter">
          <option value="">All Status</option>
          {ORDER_STATUSES.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
        </select>
        {(search || filterStatus) && <button className="btn btn-ghost btn-sm" onClick={() => { setSearch(''); setFilterStatus('') }}><X size={14} /> Clear</button>}
      </div>

      <div className="table-wrapper">
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>SO Number</th>
                <th>Customer</th>
                <th>Status</th>
                <th>Total Amount</th>
                <th>Created By</th>
                <th>Date</th>
                {canEdit && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {loading ? Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>{Array.from({ length: canEdit ? 7 : 6 }).map((_, j) => <td key={j}><div className="skeleton" style={{ height: 14, width: '70%', borderRadius: 3 }} /></td>)}</tr>
              )) : orders.length === 0 ? (
                <tr><td colSpan={canEdit ? 7 : 6}><div className="empty-state"><div className="empty-state-icon"><ShoppingCart size={28} /></div><h3>No Sales Orders</h3><p>Create your first sales order</p></div></td></tr>
              ) : orders.map(order => (
                <>
                  <tr key={order._id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <button className="btn btn-ghost btn-sm btn-icon" onClick={() => setExpandedRow(expandedRow === order._id ? null : order._id)}>
                          {expandedRow === order._id ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        </button>
                        <code style={{ color: 'var(--accent)', fontWeight: 600 }}>{order.orderNumber}</code>
                      </div>
                    </td>
                    <td>
                      <div className="col-primary">{order.customer?.name || '—'}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{order.customer?.email}</div>
                    </td>
                    <td><span className={`badge ${getOrderStatusBadge(order.status)}`}><span className="badge-dot" />{order.status}</span></td>
                    <td className="col-primary">{formatCurrency(order.totalAmount)}</td>
                    <td>{order.createdBy?.name || '—'}</td>
                    <td>{formatDate(order.createdAt)}</td>
                    {canEdit && (
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          {order.status === 'pending' && <button className="btn btn-secondary btn-sm" onClick={() => updateStatus(order._id, 'processing')} id={`process-${order._id}`}>Process</button>}
                          {order.status === 'processing' && <button className="btn btn-primary btn-sm" onClick={() => updateStatus(order._id, 'fulfilled')} id={`fulfill-${order._id}`}>Fulfill</button>}
                          {['pending', 'processing'].includes(order.status) && <button className="btn btn-ghost btn-sm" style={{ color: 'var(--danger)' }} onClick={() => updateStatus(order._id, 'cancelled')}>Cancel</button>}
                        </div>
                      </td>
                    )}
                  </tr>
                  {expandedRow === order._id && (
                    <tr key={`${order._id}-exp`}>
                      <td colSpan={canEdit ? 7 : 6} style={{ padding: 0 }}>
                        <div style={{ background: 'var(--bg-elevated)', padding: '16px 20px', borderTop: '1px solid var(--border-subtle)' }}>
                          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 10 }}>Order Items</div>
                          {order.items?.length > 0 ? (
                            <table style={{ width: '100%', fontSize: 13 }}>
                              <thead><tr style={{ color: 'var(--text-muted)' }}><td style={{ padding: '4px 8px' }}>Product</td><td style={{ padding: '4px 8px' }}>Qty</td><td style={{ padding: '4px 8px' }}>Unit Price</td><td style={{ padding: '4px 8px' }}>Total</td></tr></thead>
                              <tbody>{order.items.map((it, i) => <tr key={i}><td style={{ padding: '4px 8px', color: 'var(--text-primary)', fontWeight: 500 }}>{it.product?.name}</td><td style={{ padding: '4px 8px' }}>{it.quantity}</td><td style={{ padding: '4px 8px' }}>{formatCurrency(it.unitPrice)}</td><td style={{ padding: '4px 8px', fontWeight: 600 }}>{formatCurrency(it.totalPrice)}</td></tr>)}</tbody>
                            </table>
                          ) : <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>No items listed</span>}
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modal === 'add' && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="modal modal-lg" id="so-form-modal">
            <div className="modal-header">
              <div className="modal-title"><ShoppingCart size={18} /> Create Sales Order</div>
              <button className="modal-close" onClick={() => setModal(null)}><X size={16} /></button>
            </div>
            <form onSubmit={handleSubmit(onSubmit)}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Customer Name <span className="required">*</span></label>
                    <input className="form-input" {...register('customer.name', { required: 'Required' })} placeholder="Customer or company name" />
                    {errors.customer?.name && <span className="form-error"><AlertCircle size={12} />{errors.customer.name.message}</span>}
                  </div>
                  <div className="form-group">
                    <label className="form-label">Customer Email</label>
                    <input className="form-input" type="email" {...register('customer.email')} placeholder="customer@email.com" />
                  </div>
                </div>

                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                    <label className="form-label" style={{ margin: 0 }}>Order Items <span className="required">*</span></label>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => append({ product: '', quantity: 1, unitPrice: 0 })}><Plus size={14} /> Add Item</button>
                  </div>
                  {fields.map((field, idx) => (
                    <div key={field.id} style={{ display: 'grid', gridTemplateColumns: '1fr auto auto auto', gap: 8, marginBottom: 8, alignItems: 'end' }}>
                      <select className="form-select" {...register(`items.${idx}.product`, { required: true })} onChange={e => {
                        const p = products.find(p => p._id === e.target.value)
                        if (p) setValue(`items.${idx}.unitPrice`, p.price || 0)
                      }}>
                        <option value="">Select Product</option>
                        {products.map(p => <option key={p._id} value={p._id}>{p.name} (Avail: {p.stockQuantity})</option>)}
                      </select>
                      <input type="number" min="1" className="form-input" style={{ width: 80 }} {...register(`items.${idx}.quantity`)} placeholder="Qty" />
                      <input type="number" min="0" step="0.01" className="form-input" style={{ width: 100 }} {...register(`items.${idx}.unitPrice`)} placeholder="Price" />
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>{formatCurrency((watchedItems[idx]?.quantity || 0) * (watchedItems[idx]?.unitPrice || 0))}</span>
                        {fields.length > 1 && <button type="button" className="btn btn-ghost btn-sm btn-icon" style={{ color: 'var(--danger)' }} onClick={() => remove(idx)}><X size={14} /></button>}
                      </div>
                    </div>
                  ))}
                  <div style={{ textAlign: 'right', fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', padding: '12px 0', borderTop: '1px solid var(--border-subtle)', marginTop: 8 }}>
                    Total: {formatCurrency(calcTotal())}
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" {...register('notes')} rows={2} placeholder="Delivery notes, special instructions..." />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting} id="submit-so-btn">
                  {submitting ? <div className="spinner" /> : <Check size={15} />} Create Sales Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
