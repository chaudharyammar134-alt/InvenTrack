import { useState, useEffect, useCallback } from 'react'
import { Plus, ClipboardList, Edit2, Trash2, X, Check, AlertCircle, Search, Eye, ChevronDown, ChevronUp } from 'lucide-react'
import { useForm, useFieldArray } from 'react-hook-form'
import toast from 'react-hot-toast'
import api from '../services/api'
import { formatCurrency, formatDate, formatNumber, getOrderStatusBadge, ORDER_STATUSES } from '../utils/formatters'
import { useAuth } from '../hooks/useAuth'

const MOCK_PO = [
  { _id: '1', orderNumber: 'PO-2024-001', supplier: { name: 'TechWorld Ltd' }, status: 'approved', totalAmount: 12500, items: [{ product: { name: 'iPhone 15 Case' }, quantity: 200, unitPrice: 8.50, totalPrice: 1700 }], expectedDate: '2024-08-20T00:00:00Z', notes: 'Priority order', createdBy: { name: 'Admin User' }, createdAt: '2024-08-10T10:00:00Z' },
  { _id: '2', orderNumber: 'PO-2024-002', supplier: { name: 'GlobalParts Inc' }, status: 'pending', totalAmount: 8200, items: [], expectedDate: '2024-08-25T00:00:00Z', createdBy: { name: 'Manager' }, createdAt: '2024-08-11T09:00:00Z' },
  { _id: '3', orderNumber: 'PO-2024-003', supplier: { name: 'Swift Supply Co' }, status: 'received', totalAmount: 3400, items: [], createdBy: { name: 'Admin User' }, createdAt: '2024-08-05T08:00:00Z' },
  { _id: '4', orderNumber: 'PO-2024-004', supplier: { name: 'TechWorld Ltd' }, status: 'cancelled', totalAmount: 5100, items: [], createdBy: { name: 'Manager' }, createdAt: '2024-08-01T07:00:00Z' },
]

export default function PurchaseOrders() {
  const { user } = useAuth()
  const canEdit = user?.role !== 'staff'
  const [orders, setOrders] = useState([])
  const [suppliers, setSuppliers] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(null)
  const [selected, setSelected] = useState(null)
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
      const res = await api.get('/orders?type=purchase', { params })
      setOrders(res.data.orders || [])
    } catch { setOrders(MOCK_PO) }
    finally { setLoading(false) }
  }, [filterStatus, search])

  useEffect(() => { fetch() }, [fetch])
  useEffect(() => {
    api.get('/suppliers').then(r => setSuppliers(r.data.suppliers || [])).catch(() => {})
    api.get('/products?limit=200').then(r => setProducts(r.data.products || [])).catch(() => {})
  }, [])

  const openAdd = () => { reset({ items: [{ product: '', quantity: 1, unitPrice: 0 }] }); setModal('add') }
  const openView = (o) => { setSelected(o); setModal('view') }

  const calcTotal = () => (watchedItems || []).reduce((sum, item) => sum + (Number(item.quantity || 0) * Number(item.unitPrice || 0)), 0)

  const onSubmit = async (data) => {
    setSubmitting(true)
    try {
      const payload = {
        ...data, type: 'purchase',
        items: data.items.map(item => ({ ...item, quantity: Number(item.quantity), unitPrice: Number(item.unitPrice), totalPrice: Number(item.quantity) * Number(item.unitPrice) }))
      }
      await api.post('/orders', payload)
      toast.success('Purchase order created')
      setModal(null); fetch()
    } catch (err) { toast.error(err.response?.data?.message || 'Failed') }
    finally { setSubmitting(false) }
  }

  const updateStatus = async (id, status) => {
    try {
      await api.patch(`/orders/${id}/status`, { status })
      toast.success(`Order status updated to ${status}`)
      fetch()
    } catch { toast.error('Failed to update status') }
  }

  return (
    <div>
      <div className="page-header">
        <div className="page-header-info">
          <h1>Purchase Orders</h1>
          <p>Manage procurement orders from suppliers with full lifecycle tracking</p>
        </div>
        {canEdit && <button className="btn btn-primary" onClick={openAdd} id="create-po-btn"><Plus size={15} /> Create PO</button>}
      </div>

      <div className="filter-row">
        <div className="table-search" style={{ maxWidth: 280 }}>
          <Search size={14} className="table-search-icon" />
          <input type="text" placeholder="Search PO number, supplier..." value={search} onChange={e => setSearch(e.target.value)} id="po-search" />
        </div>
        <select className="filter-select" value={filterStatus} onChange={e => setFilterStatus(e.target.value)} id="po-status-filter">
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
                <th>PO Number</th>
                <th>Supplier</th>
                <th>Status</th>
                <th>Total Amount</th>
                <th>Expected Date</th>
                <th>Created By</th>
                <th>Date</th>
                {canEdit && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {loading ? Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>{Array.from({ length: canEdit ? 8 : 7 }).map((_, j) => <td key={j}><div className="skeleton" style={{ height: 14, width: '70%', borderRadius: 3 }} /></td>)}</tr>
              )) : orders.length === 0 ? (
                <tr><td colSpan={canEdit ? 8 : 7}><div className="empty-state"><div className="empty-state-icon"><ClipboardList size={28} /></div><h3>No Purchase Orders</h3><p>Create your first purchase order</p></div></td></tr>
              ) : orders.map(order => (
                <>
                  <tr key={order._id} style={{ cursor: 'pointer' }}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <button className="btn btn-ghost btn-sm btn-icon" onClick={() => setExpandedRow(expandedRow === order._id ? null : order._id)}>
                          {expandedRow === order._id ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        </button>
                        <code style={{ color: 'var(--accent)', fontWeight: 600 }}>{order.orderNumber}</code>
                      </div>
                    </td>
                    <td>{order.supplier?.name || '—'}</td>
                    <td><span className={`badge ${getOrderStatusBadge(order.status)}`}><span className="badge-dot" />{order.status}</span></td>
                    <td className="col-primary">{formatCurrency(order.totalAmount)}</td>
                    <td>{formatDate(order.expectedDate)}</td>
                    <td>{order.createdBy?.name || '—'}</td>
                    <td>{formatDate(order.createdAt)}</td>
                    {canEdit && (
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          {order.status === 'pending' && (
                            <button className="btn btn-secondary btn-sm" onClick={() => updateStatus(order._id, 'approved')} id={`approve-${order._id}`}>Approve</button>
                          )}
                          {order.status === 'approved' && (
                            <button className="btn btn-primary btn-sm" onClick={() => updateStatus(order._id, 'received')} id={`receive-${order._id}`}>Receive</button>
                          )}
                          {['pending', 'approved'].includes(order.status) && (
                            <button className="btn btn-ghost btn-sm" style={{ color: 'var(--danger)' }} onClick={() => updateStatus(order._id, 'cancelled')}>Cancel</button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                  {expandedRow === order._id && (
                    <tr key={`${order._id}-expanded`}>
                      <td colSpan={canEdit ? 8 : 7} style={{ padding: 0 }}>
                        <div style={{ background: 'var(--bg-elevated)', padding: '16px 20px', borderTop: '1px solid var(--border-subtle)' }}>
                          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 10 }}>Order Items</div>
                          {order.items?.length > 0 ? (
                            <table style={{ width: '100%', fontSize: 13 }}>
                              <thead><tr style={{ color: 'var(--text-muted)' }}><td style={{ padding: '4px 8px' }}>Product</td><td style={{ padding: '4px 8px' }}>Quantity</td><td style={{ padding: '4px 8px' }}>Unit Price</td><td style={{ padding: '4px 8px' }}>Total</td></tr></thead>
                              <tbody>
                                {order.items.map((item, i) => (
                                  <tr key={i}><td style={{ padding: '4px 8px', color: 'var(--text-primary)', fontWeight: 500 }}>{item.product?.name || 'Unknown'}</td><td style={{ padding: '4px 8px' }}>{item.quantity}</td><td style={{ padding: '4px 8px' }}>{formatCurrency(item.unitPrice)}</td><td style={{ padding: '4px 8px', fontWeight: 600 }}>{formatCurrency(item.totalPrice)}</td></tr>
                                ))}
                              </tbody>
                            </table>
                          ) : <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>No items listed</div>}
                          {order.notes && <div style={{ marginTop: 10, fontSize: 13, color: 'var(--text-muted)' }}><strong>Notes:</strong> {order.notes}</div>}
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

      {/* Create PO Modal */}
      {modal === 'add' && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="modal modal-lg" id="po-form-modal">
            <div className="modal-header">
              <div className="modal-title"><ClipboardList size={18} /> Create Purchase Order</div>
              <button className="modal-close" onClick={() => setModal(null)}><X size={16} /></button>
            </div>
            <form onSubmit={handleSubmit(onSubmit)}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Supplier <span className="required">*</span></label>
                    <select className="form-select" {...register('supplier', { required: 'Required' })}>
                      <option value="">Select Supplier</option>
                      {suppliers.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
                    </select>
                    {errors.supplier && <span className="form-error"><AlertCircle size={12} />{errors.supplier.message}</span>}
                  </div>
                  <div className="form-group">
                    <label className="form-label">Expected Delivery Date</label>
                    <input className="form-input" type="date" {...register('expectedDate')} />
                  </div>
                </div>

                {/* Line Items */}
                <div style={{ marginTop: 4 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                    <label className="form-label" style={{ margin: 0 }}>Order Items <span className="required">*</span></label>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => append({ product: '', quantity: 1, unitPrice: 0 })}>
                      <Plus size={14} /> Add Item
                    </button>
                  </div>
                  {fields.map((field, idx) => (
                    <div key={field.id} style={{ display: 'grid', gridTemplateColumns: '1fr auto auto auto', gap: 8, marginBottom: 8, alignItems: 'end' }}>
                      <div className="form-group" style={{ margin: 0 }}>
                        <select className="form-select" {...register(`items.${idx}.product`, { required: true })} onChange={e => {
                          const p = products.find(p => p._id === e.target.value)
                          if (p) setValue(`items.${idx}.unitPrice`, p.costPrice || p.price || 0)
                        }}>
                          <option value="">Select Product</option>
                          {products.map(p => <option key={p._id} value={p._id}>{p.name}</option>)}
                        </select>
                      </div>
                      <input type="number" min="1" className="form-input" style={{ width: 80 }} {...register(`items.${idx}.quantity`)} placeholder="Qty" />
                      <input type="number" min="0" step="0.01" className="form-input" style={{ width: 100 }} {...register(`items.${idx}.unitPrice`)} placeholder="Price" />
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>
                          {formatCurrency((watchedItems[idx]?.quantity || 0) * (watchedItems[idx]?.unitPrice || 0))}
                        </span>
                        {fields.length > 1 && <button type="button" className="btn btn-ghost btn-sm btn-icon" style={{ color: 'var(--danger)' }} onClick={() => remove(idx)}><X size={14} /></button>}
                      </div>
                    </div>
                  ))}
                  <div style={{ textAlign: 'right', fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', marginTop: 12, padding: '12px 0', borderTop: '1px solid var(--border-subtle)' }}>
                    Total: {formatCurrency(calcTotal())}
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" {...register('notes')} rows={2} placeholder="Additional notes..." />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting} id="submit-po-btn">
                  {submitting ? <div className="spinner" /> : <Check size={15} />} Create Purchase Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
