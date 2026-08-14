import { useState, useEffect, useCallback } from 'react'
import { Plus, Warehouse, Edit2, Trash2, X, Check, AlertCircle, MapPin } from 'lucide-react'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import api from '../services/api'
import { useAuth } from '../hooks/useAuth'
import { formatNumber } from '../utils/formatters'

const MOCK = [
  { _id: '1', name: 'Main Warehouse', code: 'WH-001', type: 'warehouse', address: '100 Industrial Park, Chicago, IL', capacity: 10000, usedCapacity: 7200, manager: 'Bob Wilson', phone: '+1-555-1001', isActive: true, productCount: 450 },
  { _id: '2', name: 'West Coast Depot', code: 'WH-002', type: 'warehouse', address: '200 Harbor Blvd, Los Angeles, CA', capacity: 5000, usedCapacity: 2800, manager: 'Alice Chen', phone: '+1-555-1002', isActive: true, productCount: 220 },
  { _id: '3', name: 'East Store', code: 'ST-001', type: 'store', address: '300 Main St, New York, NY', capacity: 2000, usedCapacity: 1600, manager: 'Tom Brown', phone: '+1-555-1003', isActive: true, productCount: 185 },
  { _id: '4', name: 'Cold Storage Unit', code: 'CS-001', type: 'cold_storage', address: '400 Freeze Rd, Dallas, TX', capacity: 1500, usedCapacity: 300, manager: 'Jenny Park', phone: '+1-555-1004', isActive: false, productCount: 42 },
]

export default function Warehouses() {
  const { user } = useAuth()
  const canEdit = user?.role !== 'staff'
  const [warehouses, setWarehouses] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(null)
  const [selected, setSelected] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const { register, handleSubmit, reset, formState: { errors } } = useForm()

  const fetch = useCallback(async () => {
    setLoading(true)
    try { const r = await api.get('/warehouses'); setWarehouses(r.data.warehouses || []) }
    catch { setWarehouses(MOCK) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { fetch() }, [fetch])

  const openAdd = () => { reset({}); setModal('add') }
  const openEdit = (w) => { setSelected(w); reset({ name: w.name, code: w.code, type: w.type, address: w.address, capacity: w.capacity, manager: w.manager, phone: w.phone }); setModal('edit') }
  const openDelete = (w) => { setSelected(w); setModal('delete') }

  const onSubmit = async (data) => {
    setSubmitting(true)
    try {
      if (modal === 'add') { await api.post('/warehouses', data); toast.success('Warehouse created') }
      else { await api.put(`/warehouses/${selected._id}`, data); toast.success('Warehouse updated') }
      setModal(null); fetch()
    } catch (err) { toast.error(err.response?.data?.message || 'Failed') }
    finally { setSubmitting(false) }
  }

  const handleDelete = async () => {
    setSubmitting(true)
    try { await api.delete(`/warehouses/${selected._id}`); toast.success('Deleted'); setModal(null); fetch() }
    catch { toast.error('Failed to delete') }
    finally { setSubmitting(false) }
  }

  const getTypeLabel = (t) => ({ warehouse: 'Warehouse', store: 'Store', cold_storage: 'Cold Storage', distribution: 'Distribution Center' }[t] || t)

  return (
    <div>
      <div className="page-header">
        <div className="page-header-info">
          <h1>Warehouses & Locations</h1>
          <p>Manage storage locations, capacities, and assignments</p>
        </div>
        {canEdit && <button className="btn btn-primary" onClick={openAdd} id="add-warehouse-btn"><Plus size={15} /> Add Location</button>}
      </div>

      {loading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 20 }}>
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="card"><div className="skeleton" style={{ height: 180 }} /></div>)}
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 20 }}>
          {warehouses.map(w => {
            const pct = w.capacity ? Math.round((w.usedCapacity / w.capacity) * 100) : 0
            return (
              <div key={w._id} className="card" style={{ opacity: w.isActive ? 1 : 0.6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                      <div style={{ padding: '3px 8px', background: 'var(--accent-subtle)', borderRadius: 4, fontSize: 11, color: 'var(--accent)', fontWeight: 600 }}>
                        {w.code}
                      </div>
                      <span className={`badge ${w.isActive ? 'badge-success' : 'badge-default'}`} style={{ fontSize: 10 }}>
                        {w.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    <div style={{ fontWeight: 700, fontSize: 17, color: 'var(--text-primary)' }}>{w.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{getTypeLabel(w.type)}</div>
                  </div>
                  {canEdit && (
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn btn-ghost btn-sm btn-icon" onClick={() => openEdit(w)} id={`edit-wh-${w._id}`}><Edit2 size={14} /></button>
                      <button className="btn btn-ghost btn-sm btn-icon" onClick={() => openDelete(w)} style={{ color: 'var(--danger)' }} id={`delete-wh-${w._id}`}><Trash2 size={14} /></button>
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 16, fontSize: 13, color: 'var(--text-muted)' }}>
                  <MapPin size={13} />
                  <span className="truncate">{w.address}</span>
                </div>

                {/* Capacity Bar */}
                <div style={{ marginBottom: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>
                    <span>Capacity Used</span>
                    <span style={{ color: pct > 80 ? 'var(--danger)' : pct > 60 ? 'var(--warning)' : 'var(--success)', fontWeight: 600 }}>{pct}%</span>
                  </div>
                  <div className="stock-bar" style={{ height: 8 }}>
                    <div className={`stock-bar-fill ${pct > 80 ? 'critical' : pct > 60 ? 'low' : 'ok'}`} style={{ width: `${pct}%` }} />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-disabled)', marginTop: 4 }}>
                    <span>{formatNumber(w.usedCapacity || 0)} used</span>
                    <span>{formatNumber(w.capacity || 0)} total</span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 16, fontSize: 13, borderTop: '1px solid var(--border-subtle)', paddingTop: 12 }}>
                  <div><span style={{ color: 'var(--text-muted)' }}>Products: </span><strong style={{ color: 'var(--text-primary)' }}>{w.productCount || 0}</strong></div>
                  <div><span style={{ color: 'var(--text-muted)' }}>Manager: </span><strong style={{ color: 'var(--text-primary)' }}>{w.manager || '—'}</strong></div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Modal */}
      {(modal === 'add' || modal === 'edit') && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="modal" id="warehouse-form-modal">
            <div className="modal-header">
              <div className="modal-title"><Warehouse size={18} />{modal === 'add' ? 'Add Location' : 'Edit Location'}</div>
              <button className="modal-close" onClick={() => setModal(null)}><X size={16} /></button>
            </div>
            <form onSubmit={handleSubmit(onSubmit)}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Name <span className="required">*</span></label>
                    <input className="form-input" {...register('name', { required: 'Required' })} placeholder="e.g., Main Warehouse" />
                    {errors.name && <span className="form-error"><AlertCircle size={12} />{errors.name.message}</span>}
                  </div>
                  <div className="form-group">
                    <label className="form-label">Location Code <span className="required">*</span></label>
                    <input className="form-input" {...register('code', { required: 'Required' })} placeholder="e.g., WH-001" />
                    {errors.code && <span className="form-error"><AlertCircle size={12} />{errors.code.message}</span>}
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Type</label>
                    <select className="form-select" {...register('type')}>
                      <option value="warehouse">Warehouse</option>
                      <option value="store">Store</option>
                      <option value="cold_storage">Cold Storage</option>
                      <option value="distribution">Distribution Center</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Total Capacity (units)</label>
                    <input className="form-input" type="number" min="0" {...register('capacity')} placeholder="10000" />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <textarea className="form-textarea" {...register('address')} rows={2} placeholder="Full address..." />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Manager Name</label>
                    <input className="form-input" {...register('manager')} placeholder="Warehouse manager" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input className="form-input" {...register('phone')} placeholder="+1-555-0000" />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting} id="save-warehouse-btn">
                  {submitting ? <div className="spinner" /> : <Check size={15} />} {modal === 'add' ? 'Create' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modal === 'delete' && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="modal modal-sm">
            <div className="modal-header"><div className="modal-title" style={{ color: 'var(--danger)' }}><Trash2 size={18} /> Delete Location</div><button className="modal-close" onClick={() => setModal(null)}><X size={16} /></button></div>
            <div className="modal-body"><p>Delete <strong style={{ color: 'var(--text-primary)' }}>{selected?.name}</strong>?</p></div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button><button className="btn btn-danger" onClick={handleDelete} disabled={submitting}><Trash2 size={14} /> Delete</button></div>
          </div>
        </div>
      )}
    </div>
  )
}
