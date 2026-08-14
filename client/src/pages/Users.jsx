import { useState, useEffect, useCallback } from 'react'
import { Plus, Users as UsersIcon, Edit2, Trash2, X, Check, AlertCircle, Search, Shield } from 'lucide-react'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import api from '../services/api'
import { useAuth } from '../hooks/useAuth'
import { formatDateTime, getInitials, ROLES } from '../utils/formatters'

const MOCK_USERS = [
  { _id: '1', name: 'Admin User', email: 'admin@inventrack.com', role: 'admin', isActive: true, lastLogin: new Date(Date.now() - 3600000).toISOString(), createdAt: '2024-01-01T00:00:00Z' },
  { _id: '2', name: 'Inventory Manager', email: 'manager@inventrack.com', role: 'manager', isActive: true, lastLogin: new Date(Date.now() - 7200000).toISOString(), createdAt: '2024-01-05T00:00:00Z' },
  { _id: '3', name: 'Warehouse Staff 1', email: 'staff1@inventrack.com', role: 'staff', isActive: true, lastLogin: new Date(Date.now() - 86400000).toISOString(), createdAt: '2024-02-01T00:00:00Z' },
  { _id: '4', name: 'Warehouse Staff 2', email: 'staff2@inventrack.com', role: 'staff', isActive: false, lastLogin: new Date(Date.now() - 604800000).toISOString(), createdAt: '2024-03-01T00:00:00Z' },
]

const ROLE_BADGE = { admin: 'badge-accent', manager: 'badge-info', staff: 'badge-default' }
const ROLE_LABELS = { admin: 'Administrator', manager: 'Manager', staff: 'Staff' }

export default function Users() {
  const { user: me } = useAuth()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(null)
  const [selected, setSelected] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [search, setSearch] = useState('')

  const { register, handleSubmit, reset, formState: { errors } } = useForm()

  const fetch = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get('/users', { params: search ? { q: search } : {} })
      setUsers(res.data.users || [])
    } catch { setUsers(MOCK_USERS) }
    finally { setLoading(false) }
  }, [search])

  useEffect(() => { fetch() }, [fetch])

  const openAdd = () => { reset({}); setModal('add') }
  const openEdit = (u) => { setSelected(u); reset({ name: u.name, email: u.email, role: u.role, isActive: u.isActive }); setModal('edit') }
  const openDelete = (u) => { setSelected(u); setModal('delete') }

  const onSubmit = async (data) => {
    setSubmitting(true)
    try {
      if (modal === 'add') { await api.post('/users', data); toast.success('User created') }
      else { await api.put(`/users/${selected._id}`, data); toast.success('User updated') }
      setModal(null); fetch()
    } catch (err) { toast.error(err.response?.data?.message || 'Failed') }
    finally { setSubmitting(false) }
  }

  const handleDelete = async () => {
    if (selected._id === me?._id) { toast.error("Can't delete your own account"); return }
    setSubmitting(true)
    try { await api.delete(`/users/${selected._id}`); toast.success('User deleted'); setModal(null); fetch() }
    catch { toast.error('Failed to delete') }
    finally { setSubmitting(false) }
  }

  const filtered = users.filter(u => !search || u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase()))

  return (
    <div>
      <div className="page-header">
        <div className="page-header-info">
          <h1>User Management</h1>
          <p>Manage user accounts, roles, and access permissions</p>
        </div>
        <button className="btn btn-primary" onClick={openAdd} id="add-user-btn"><Plus size={15} /> Add User</button>
      </div>

      {/* Role explanation */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
        {Object.entries(ROLE_LABELS).map(([role, label]) => (
          <div key={role} className="summary-chip">
            <Shield size={14} color={role === 'admin' ? 'var(--accent)' : role === 'manager' ? 'var(--info)' : 'var(--text-muted)'} />
            <span className={`badge ${ROLE_BADGE[role]}`}>{label}</span>
            <span style={{ color: 'var(--text-muted)' }}>—</span>
            <span style={{ fontSize: 12 }}>
              {role === 'admin' && 'Full access'}
              {role === 'manager' && 'Can create/edit, no user management'}
              {role === 'staff' && 'View-only, can record movements'}
            </span>
          </div>
        ))}
      </div>

      {/* Search */}
      <div className="filter-row">
        <div className="table-search" style={{ maxWidth: 300 }}>
          <Search size={14} className="table-search-icon" />
          <input type="text" placeholder="Search by name or email..." value={search} onChange={e => setSearch(e.target.value)} id="user-search" />
        </div>
      </div>

      <div className="table-wrapper">
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Last Login</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? Array.from({ length: 4 }).map((_, i) => (
                <tr key={i}>{Array.from({ length: 7 }).map((_, j) => <td key={j}><div className="skeleton" style={{ height: 14, width: '70%', borderRadius: 3 }} /></td>)}</tr>
              )) : filtered.length === 0 ? (
                <tr><td colSpan={7}><div className="empty-state"><div className="empty-state-icon"><UsersIcon size={28} /></div><h3>No Users</h3></div></td></tr>
              ) : filtered.map(u => (
                <tr key={u._id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{
                        width: 36, height: 36, borderRadius: 8, background: u._id === me?._id ? 'var(--accent)' : 'var(--bg-elevated)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 13, fontWeight: 700, color: u._id === me?._id ? 'white' : 'var(--text-secondary)',
                        border: '1px solid var(--border-default)', flexShrink: 0
                      }}>
                        {getInitials(u.name)}
                      </div>
                      <div>
                        <div className="col-primary">{u.name} {u._id === me?._id && <span style={{ fontSize: 10, color: 'var(--accent)', marginLeft: 4 }}>(you)</span>}</div>
                      </div>
                    </div>
                  </td>
                  <td>{u.email}</td>
                  <td><span className={`badge ${ROLE_BADGE[u.role]}`}><Shield size={11} />{ROLE_LABELS[u.role] || u.role}</span></td>
                  <td><span className={`badge ${u.isActive ? 'badge-success' : 'badge-danger'}`}><span className="badge-dot" />{u.isActive ? 'Active' : 'Inactive'}</span></td>
                  <td>{formatDateTime(u.lastLogin)}</td>
                  <td>{formatDateTime(u.createdAt)}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn btn-ghost btn-sm btn-icon" onClick={() => openEdit(u)} id={`edit-user-${u._id}`}><Edit2 size={14} /></button>
                      <button className="btn btn-ghost btn-sm btn-icon" onClick={() => openDelete(u)} style={{ color: 'var(--danger)' }} disabled={u._id === me?._id} id={`delete-user-${u._id}`}><Trash2 size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {(modal === 'add' || modal === 'edit') && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="modal modal-sm" id="user-form-modal">
            <div className="modal-header">
              <div className="modal-title"><UsersIcon size={18} />{modal === 'add' ? 'Add User' : 'Edit User'}</div>
              <button className="modal-close" onClick={() => setModal(null)}><X size={16} /></button>
            </div>
            <form onSubmit={handleSubmit(onSubmit)}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Full Name <span className="required">*</span></label>
                  <input className="form-input" {...register('name', { required: 'Required' })} placeholder="John Smith" />
                  {errors.name && <span className="form-error"><AlertCircle size={12} />{errors.name.message}</span>}
                </div>
                <div className="form-group">
                  <label className="form-label">Email Address <span className="required">*</span></label>
                  <input className="form-input" type="email" {...register('email', { required: 'Required' })} placeholder="john@company.com" />
                  {errors.email && <span className="form-error"><AlertCircle size={12} />{errors.email.message}</span>}
                </div>
                {modal === 'add' && (
                  <div className="form-group">
                    <label className="form-label">Password <span className="required">*</span></label>
                    <input className="form-input" type="password" {...register('password', { required: 'Required', minLength: { value: 8, message: 'Min 8 chars' } })} placeholder="••••••••" />
                    {errors.password && <span className="form-error"><AlertCircle size={12} />{errors.password.message}</span>}
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">Role <span className="required">*</span></label>
                  <select className="form-select" {...register('role', { required: 'Required' })}>
                    <option value="">Select Role</option>
                    <option value="admin">Administrator</option>
                    <option value="manager">Manager</option>
                    <option value="staff">Staff</option>
                  </select>
                  {errors.role && <span className="form-error"><AlertCircle size={12} />{errors.role.message}</span>}
                </div>
                {modal === 'edit' && (
                  <div className="form-group">
                    <label className="form-label">Account Status</label>
                    <select className="form-select" {...register('isActive')}>
                      <option value="true">Active</option>
                      <option value="false">Inactive</option>
                    </select>
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting} id="save-user-btn">
                  {submitting ? <div className="spinner" /> : <Check size={15} />} {modal === 'add' ? 'Create User' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modal === 'delete' && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="modal modal-sm">
            <div className="modal-header"><div className="modal-title" style={{ color: 'var(--danger)' }}><Trash2 size={18} /> Delete User</div><button className="modal-close" onClick={() => setModal(null)}><X size={16} /></button></div>
            <div className="modal-body"><p>Delete <strong style={{ color: 'var(--text-primary)' }}>{selected?.name}</strong>? They will lose all access.</p></div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button><button className="btn btn-danger" onClick={handleDelete} disabled={submitting}><Trash2 size={14} /> Delete</button></div>
          </div>
        </div>
      )}
    </div>
  )
}
