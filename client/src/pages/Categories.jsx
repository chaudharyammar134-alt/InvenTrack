import { useState, useEffect, useCallback } from 'react'
import { Plus, Tags, Edit2, Trash2, X, Check, AlertCircle, FolderOpen } from 'lucide-react'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import api from '../services/api'
import { useAuth } from '../hooks/useAuth'
import { formatDate, formatNumber } from '../utils/formatters'

const MOCK_CATS = [
  { _id: '1', name: 'Electronics', description: 'Electronic devices and accessories', productCount: 320, color: '#0EA5E9', createdAt: '2024-01-15T10:00:00Z' },
  { _id: '2', name: 'Clothing', description: 'Apparel and fashion items', productCount: 240, color: '#10B981', createdAt: '2024-01-16T10:00:00Z' },
  { _id: '3', name: 'Food & Beverage', description: 'Consumable food and drink products', productCount: 180, color: '#F59E0B', createdAt: '2024-01-17T10:00:00Z' },
  { _id: '4', name: 'Tools & Hardware', description: 'Workshop tools and hardware supplies', productCount: 120, color: '#8B5CF6', createdAt: '2024-01-18T10:00:00Z' },
  { _id: '5', name: 'Furniture', description: 'Home and office furniture', productCount: 85, color: '#EF4444', createdAt: '2024-01-19T10:00:00Z' },
]

const COLORS = ['#0EA5E9', '#10B981', '#F59E0B', '#8B5CF6', '#EF4444', '#06B6D4', '#F97316', '#84CC16', '#EC4899', '#6366F1']

export default function Categories() {
  const { user } = useAuth()
  const canEdit = user?.role !== 'staff'
  const [cats, setCats] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(null)
  const [selected, setSelected] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [pickedColor, setPickedColor] = useState(COLORS[0])

  const { register, handleSubmit, reset, formState: { errors } } = useForm()

  const fetchCats = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get('/categories')
      setCats(res.data.categories || [])
    } catch { setCats(MOCK_CATS) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { fetchCats() }, [fetchCats])

  const openAdd = () => { reset({ name: '', description: '' }); setPickedColor(COLORS[0]); setModal('add') }
  const openEdit = (c) => { setSelected(c); setPickedColor(c.color || COLORS[0]); reset({ name: c.name, description: c.description }); setModal('edit') }
  const openDelete = (c) => { setSelected(c); setModal('delete') }

  const onSubmit = async (data) => {
    setSubmitting(true)
    try {
      const payload = { ...data, color: pickedColor }
      if (modal === 'add') {
        await api.post('/categories', payload)
        toast.success('Category created')
      } else {
        await api.put(`/categories/${selected._id}`, payload)
        toast.success('Category updated')
      }
      setModal(null); fetchCats()
    } catch (err) { toast.error(err.response?.data?.message || 'Failed') }
    finally { setSubmitting(false) }
  }

  const handleDelete = async () => {
    setSubmitting(true)
    try {
      await api.delete(`/categories/${selected._id}`)
      toast.success('Category deleted'); setModal(null); fetchCats()
    } catch { toast.error('Failed to delete') }
    finally { setSubmitting(false) }
  }

  return (
    <div>
      <div className="page-header">
        <div className="page-header-info">
          <h1>Categories</h1>
          <p>Organize products into categories for easier management</p>
        </div>
        {canEdit && (
          <button className="btn btn-primary" onClick={openAdd} id="add-category-btn">
            <Plus size={15} /> Add Category
          </button>
        )}
      </div>

      {loading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20 }}>
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="card"><div className="skeleton" style={{ height: 120 }} /></div>
          ))}
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 20 }}>
          {cats.map(cat => (
            <div key={cat._id} className="card" style={{ transition: 'all 0.2s', cursor: 'default', borderTop: `3px solid ${cat.color || 'var(--accent)'}` }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
                <div style={{ width: 44, height: 44, borderRadius: 10, background: `${cat.color}20`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Tags size={22} style={{ color: cat.color || 'var(--accent)' }} />
                </div>
                {canEdit && (
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button className="btn btn-ghost btn-sm btn-icon" onClick={() => openEdit(cat)} id={`edit-cat-${cat._id}`}><Edit2 size={14} /></button>
                    <button className="btn btn-ghost btn-sm btn-icon" onClick={() => openDelete(cat)} style={{ color: 'var(--danger)' }} id={`delete-cat-${cat._id}`}><Trash2 size={14} /></button>
                  </div>
                )}
              </div>
              <div style={{ fontWeight: 700, fontSize: 16, color: 'var(--text-primary)', marginBottom: 6 }}>{cat.name}</div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16, minHeight: 36 }}>{cat.description || 'No description'}</div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
                  <FolderOpen size={14} color="var(--text-muted)" />
                  <span style={{ color: 'var(--text-muted)' }}>Products:</span>
                  <strong style={{ color: 'var(--text-primary)' }}>{formatNumber(cat.productCount || 0)}</strong>
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-disabled)' }}>{formatDate(cat.createdAt)}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      {(modal === 'add' || modal === 'edit') && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="modal modal-sm" id="category-form-modal">
            <div className="modal-header">
              <div className="modal-title"><Tags size={18} />{modal === 'add' ? 'New Category' : 'Edit Category'}</div>
              <button className="modal-close" onClick={() => setModal(null)}><X size={16} /></button>
            </div>
            <form onSubmit={handleSubmit(onSubmit)}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Category Name <span className="required">*</span></label>
                  <input className="form-input" {...register('name', { required: 'Name required' })} placeholder="e.g., Electronics" />
                  {errors.name && <span className="form-error"><AlertCircle size={12} />{errors.name.message}</span>}
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" {...register('description')} placeholder="Brief description..." rows={3} />
                </div>
                <div className="form-group">
                  <label className="form-label">Color</label>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {COLORS.map(col => (
                      <div key={col} onClick={() => setPickedColor(col)} style={{
                        width: 28, height: 28, borderRadius: '50%', background: col, cursor: 'pointer',
                        border: pickedColor === col ? '3px solid white' : '3px solid transparent',
                        boxShadow: pickedColor === col ? `0 0 0 2px ${col}` : 'none',
                        transition: 'all 0.15s'
                      }} />
                    ))}
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting} id="save-category-btn">
                  {submitting ? <div className="spinner" /> : <Check size={15} />}
                  {modal === 'add' ? 'Create' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modal === 'delete' && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="modal modal-sm">
            <div className="modal-header">
              <div className="modal-title" style={{ color: 'var(--danger)' }}><Trash2 size={18} /> Delete Category</div>
              <button className="modal-close" onClick={() => setModal(null)}><X size={16} /></button>
            </div>
            <div className="modal-body">
              <p>Delete <strong style={{ color: 'var(--text-primary)' }}>{selected?.name}</strong>? Products in this category will be uncategorized.</p>
            </div>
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
