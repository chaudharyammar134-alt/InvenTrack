import { useState, useEffect, useCallback } from 'react'
import { Plus, Truck, Edit2, Trash2, X, Check, AlertCircle, Search, Mail, Phone, Globe } from 'lucide-react'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import api from '../services/api'
import { useAuth } from '../hooks/useAuth'
import { formatDate } from '../utils/formatters'

const MOCK = [
  { _id: '1', name: 'TechWorld Ltd', contactPerson: 'John Smith', email: 'john@techworld.com', phone: '+1-555-0101', website: 'https://techworld.com', address: '123 Tech Park, Silicon Valley, CA', paymentTerms: 'Net 30', productCount: 284, rating: 5, isActive: true, createdAt: '2024-01-10T00:00:00Z' },
  { _id: '2', name: 'GlobalParts Inc', contactPerson: 'Sarah Lee', email: 'sarah@globalparts.com', phone: '+1-555-0202', address: '456 Industrial Dr, Detroit, MI', paymentTerms: 'Net 15', productCount: 156, rating: 4, isActive: true, createdAt: '2024-01-12T00:00:00Z' },
  { _id: '3', name: 'Swift Supply Co', contactPerson: 'Mike Chen', email: 'mike@swiftsupply.com', phone: '+1-555-0303', address: '789 Commerce Blvd, Austin, TX', paymentTerms: 'Net 45', productCount: 89, rating: 4, isActive: true, createdAt: '2024-01-14T00:00:00Z' },
  { _id: '4', name: 'EcoMaterials Corp', contactPerson: 'Lisa Park', email: 'lisa@ecomaterials.com', phone: '+1-555-0404', address: '321 Green Way, Portland, OR', paymentTerms: 'Prepaid', productCount: 42, rating: 3, isActive: false, createdAt: '2024-02-01T00:00:00Z' },
]

const STARS = (n) => '★'.repeat(n) + '☆'.repeat(5 - n)

export default function Suppliers() {
  const { user } = useAuth()
  const canEdit = user?.role !== 'staff'
  const [suppliers, setSuppliers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState(null)
  const [selected, setSelected] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const { register, handleSubmit, reset, formState: { errors } } = useForm()

  const fetchSuppliers = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get('/suppliers', { params: search ? { q: search } : {} })
      setSuppliers(res.data.suppliers || [])
    } catch { setSuppliers(MOCK) }
    finally { setLoading(false) }
  }, [search])

  useEffect(() => { fetchSuppliers() }, [fetchSuppliers])

  const openAdd = () => { reset({}); setModal('add') }
  const openEdit = (s) => { setSelected(s); reset({ name: s.name, contactPerson: s.contactPerson, email: s.email, phone: s.phone, website: s.website, address: s.address, paymentTerms: s.paymentTerms, notes: s.notes, rating: s.rating }); setModal('edit') }
  const openDelete = (s) => { setSelected(s); setModal('delete') }

  const onSubmit = async (data) => {
    setSubmitting(true)
    try {
      if (modal === 'add') { await api.post('/suppliers', data); toast.success('Supplier added') }
      else { await api.put(`/suppliers/${selected._id}`, data); toast.success('Supplier updated') }
      setModal(null); fetchSuppliers()
    } catch (err) { toast.error(err.response?.data?.message || 'Failed') }
    finally { setSubmitting(false) }
  }

  const handleDelete = async () => {
    setSubmitting(true)
    try { await api.delete(`/suppliers/${selected._id}`); toast.success('Supplier deleted'); setModal(null); fetchSuppliers() }
    catch { toast.error('Failed to delete') }
    finally { setSubmitting(false) }
  }

  const filtered = suppliers.filter(s => !search || s.name.toLowerCase().includes(search.toLowerCase()) || s.email?.toLowerCase().includes(search.toLowerCase()))

  return (
    <div>
      <div className="page-header">
        <div className="page-header-info">
          <h1>Suppliers</h1>
          <p>Manage vendor relationships, contacts, and payment terms</p>
        </div>
        {canEdit && <button className="btn btn-primary" onClick={openAdd} id="add-supplier-btn"><Plus size={15} /> Add Supplier</button>}
      </div>

      {/* Search */}
      <div className="filter-row">
        <div className="table-search" style={{ maxWidth: 300 }}>
          <Search size={14} className="table-search-icon" />
          <input type="text" placeholder="Search suppliers..." value={search} onChange={e => setSearch(e.target.value)} id="supplier-search" />
        </div>
      </div>

      <div className="table-wrapper">
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Supplier Name</th>
                <th>Contact Person</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Payment Terms</th>
                <th>Products</th>
                <th>Rating</th>
                <th>Status</th>
                {canEdit && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {loading ? Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>{Array.from({ length: canEdit ? 9 : 8 }).map((_, j) => <td key={j}><div className="skeleton" style={{ height: 14, width: '80%', borderRadius: 3 }} /></td>)}</tr>
              )) : filtered.length === 0 ? (
                <tr><td colSpan={canEdit ? 9 : 8}>
                  <div className="empty-state"><div className="empty-state-icon"><Truck size={28} /></div><h3>No Suppliers</h3><p>Add your first supplier to get started</p></div>
                </td></tr>
              ) : filtered.map(sup => (
                <tr key={sup._id}>
                  <td>
                    <div className="col-primary">{sup.name}</div>
                    {sup.website && <div style={{ fontSize: 11, color: 'var(--accent)' }}>{sup.website}</div>}
                  </td>
                  <td>{sup.contactPerson || '—'}</td>
                  <td>{sup.email ? <a href={`mailto:${sup.email}`} style={{ color: 'var(--accent)', fontSize: 13 }}>{sup.email}</a> : '—'}</td>
                  <td>{sup.phone || '—'}</td>
                  <td>{sup.paymentTerms || '—'}</td>
                  <td><strong style={{ color: 'var(--text-primary)' }}>{sup.productCount || 0}</strong></td>
                  <td><span style={{ color: '#F59E0B', letterSpacing: -1 }}>{STARS(sup.rating || 0)}</span></td>
                  <td><span className={`badge ${sup.isActive ? 'badge-success' : 'badge-default'}`}><span className="badge-dot" />{sup.isActive ? 'Active' : 'Inactive'}</span></td>
                  {canEdit && (
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-ghost btn-sm btn-icon" onClick={() => openEdit(sup)} id={`edit-sup-${sup._id}`}><Edit2 size={14} /></button>
                        <button className="btn btn-ghost btn-sm btn-icon" onClick={() => openDelete(sup)} style={{ color: 'var(--danger)' }} id={`delete-sup-${sup._id}`}><Trash2 size={14} /></button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {(modal === 'add' || modal === 'edit') && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="modal modal-lg" id="supplier-form-modal">
            <div className="modal-header">
              <div className="modal-title"><Truck size={18} />{modal === 'add' ? 'Add Supplier' : 'Edit Supplier'}</div>
              <button className="modal-close" onClick={() => setModal(null)}><X size={16} /></button>
            </div>
            <form onSubmit={handleSubmit(onSubmit)}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Company Name <span className="required">*</span></label>
                    <input className="form-input" {...register('name', { required: 'Required' })} placeholder="e.g., TechWorld Ltd" />
                    {errors.name && <span className="form-error"><AlertCircle size={12} />{errors.name.message}</span>}
                  </div>
                  <div className="form-group">
                    <label className="form-label">Contact Person</label>
                    <input className="form-input" {...register('contactPerson')} placeholder="Primary contact name" />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input className="form-input" type="email" {...register('email')} placeholder="contact@company.com" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input className="form-input" {...register('phone')} placeholder="+1-555-0000" />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Website</label>
                    <input className="form-input" {...register('website')} placeholder="https://supplier.com" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Payment Terms</label>
                    <select className="form-select" {...register('paymentTerms')}>
                      <option value="">Select Terms</option>
                      <option>Net 15</option><option>Net 30</option><option>Net 45</option><option>Net 60</option>
                      <option>Prepaid</option><option>COD</option>
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <textarea className="form-textarea" {...register('address')} placeholder="Full address..." rows={2} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Rating (1–5)</label>
                    <input className="form-input" type="number" min="1" max="5" {...register('rating')} placeholder="5" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Notes</label>
                    <input className="form-input" {...register('notes')} placeholder="Internal notes..." />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting} id="save-supplier-btn">
                  {submitting ? <div className="spinner" /> : <Check size={15} />} {modal === 'add' ? 'Add Supplier' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modal === 'delete' && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="modal modal-sm">
            <div className="modal-header"><div className="modal-title" style={{ color: 'var(--danger)' }}><Trash2 size={18} /> Delete Supplier</div><button className="modal-close" onClick={() => setModal(null)}><X size={16} /></button></div>
            <div className="modal-body"><p>Delete <strong style={{ color: 'var(--text-primary)' }}>{selected?.name}</strong>? This cannot be undone.</p></div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleDelete} disabled={submitting}><Trash2 size={14} /> Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
