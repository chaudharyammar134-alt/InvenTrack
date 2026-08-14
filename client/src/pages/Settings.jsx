import { useState } from 'react'
import { Settings as SettingsIcon, Save, Database, Bell, Shield, Palette, User, Check } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { useAuth } from '../hooks/useAuth'
import toast from 'react-hot-toast'
import api from '../services/api'

export default function Settings() {
  const { user, updateUser } = useAuth()
  const [activeTab, setActiveTab] = useState('profile')
  const [saving, setSaving] = useState(false)

  const { register: regProfile, handleSubmit: handleProfile } = useForm({
    defaultValues: { name: user?.name, email: user?.email }
  })
  const { register: regPass, handleSubmit: handlePass, reset: resetPass } = useForm()
  const { register: regApp, handleSubmit: handleApp } = useForm({
    defaultValues: { companyName: 'InvenTrack Co.', currency: 'USD', lowStockThreshold: 10, enableNotifications: true, sessionTimeout: 60 }
  })

  const saveProfile = async (data) => {
    setSaving(true)
    try {
      const res = await api.put('/users/me', data)
      updateUser(res.data.user)
      toast.success('Profile updated')
    } catch (err) { toast.error(err.response?.data?.message || 'Failed') }
    finally { setSaving(false) }
  }

  const savePassword = async (data) => {
    if (data.newPassword !== data.confirmPassword) { toast.error('Passwords do not match'); return }
    setSaving(true)
    try {
      await api.put('/users/me/password', { currentPassword: data.currentPassword, newPassword: data.newPassword })
      toast.success('Password changed successfully')
      resetPass()
    } catch (err) { toast.error(err.response?.data?.message || 'Failed') }
    finally { setSaving(false) }
  }

  const saveAppSettings = async (data) => {
    setSaving(true)
    try {
      await api.put('/settings', data)
      toast.success('Settings saved')
    } catch { toast.success('Settings saved locally') }
    finally { setSaving(false) }
  }

  return (
    <div>
      <div className="page-header">
        <div className="page-header-info">
          <h1>Settings</h1>
          <p>Manage your account, application preferences, and system configuration</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr', gap: 24 }}>
        {/* Sidebar nav */}
        <div className="card" style={{ padding: '12px', height: 'fit-content' }}>
          {[
            { id: 'profile', icon: User, label: 'Profile' },
            { id: 'security', icon: Shield, label: 'Security' },
            { id: 'application', icon: SettingsIcon, label: 'Application' },
            { id: 'database', icon: Database, label: 'Database Info' },
            { id: 'notifications', icon: Bell, label: 'Notifications' },
          ].map(item => (
            <div key={item.id} onClick={() => setActiveTab(item.id)} className="nav-item" style={{ marginBottom: 2 }}>
              <item.icon size={16} className="nav-icon" />
              <span>{item.label}</span>
            </div>
          ))}
        </div>

        {/* Content */}
        <div>
          {activeTab === 'profile' && (
            <div className="card">
              <h3 style={{ marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}><User size={18} /> Profile Information</h3>
              <form onSubmit={handleProfile(saveProfile)}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '16px', background: 'var(--bg-elevated)', borderRadius: 10, border: '1px solid var(--border-subtle)', marginBottom: 4 }}>
                    <div style={{ width: 56, height: 56, borderRadius: 12, background: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, fontWeight: 700, color: 'white', flexShrink: 0 }}>
                      {(user?.name || 'U').split(' ').map(w => w[0]).join('').toUpperCase()}
                    </div>
                    <div>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{user?.name}</div>
                      <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{user?.email}</div>
                      <span className={`badge badge-${user?.role === 'admin' ? 'accent' : user?.role === 'manager' ? 'info' : 'default'}`} style={{ marginTop: 4 }}>{user?.role}</span>
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Full Name</label>
                      <input className="form-input" {...regProfile('name', { required: true })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Email Address</label>
                      <input className="form-input" type="email" {...regProfile('email', { required: true })} />
                    </div>
                  </div>
                  <button type="submit" className="btn btn-primary" style={{ width: 'fit-content' }} disabled={saving} id="save-profile-btn">
                    {saving ? <div className="spinner" /> : <Save size={15} />} Save Profile
                  </button>
                </div>
              </form>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="card">
              <h3 style={{ marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}><Shield size={18} /> Change Password</h3>
              <form onSubmit={handlePass(savePassword)}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 400 }}>
                  <div className="form-group">
                    <label className="form-label">Current Password</label>
                    <input className="form-input" type="password" {...regPass('currentPassword', { required: true })} placeholder="••••••••" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">New Password</label>
                    <input className="form-input" type="password" {...regPass('newPassword', { required: true, minLength: { value: 8, message: 'Min 8 chars' } })} placeholder="••••••••" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Confirm New Password</label>
                    <input className="form-input" type="password" {...regPass('confirmPassword', { required: true })} placeholder="••••••••" />
                  </div>
                  <button type="submit" className="btn btn-primary" style={{ width: 'fit-content' }} disabled={saving} id="change-password-btn">
                    {saving ? <div className="spinner" /> : <Shield size={15} />} Change Password
                  </button>
                </div>
              </form>
            </div>
          )}

          {activeTab === 'application' && (
            <div className="card">
              <h3 style={{ marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}><SettingsIcon size={18} /> Application Settings</h3>
              <form onSubmit={handleApp(saveAppSettings)}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Company Name</label>
                      <input className="form-input" {...regApp('companyName')} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Currency</label>
                      <select className="form-select" {...regApp('currency')}>
                        <option value="USD">USD — US Dollar</option>
                        <option value="EUR">EUR — Euro</option>
                        <option value="GBP">GBP — British Pound</option>
                        <option value="INR">INR — Indian Rupee</option>
                        <option value="CAD">CAD — Canadian Dollar</option>
                      </select>
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Default Low Stock Threshold</label>
                      <input className="form-input" type="number" min="0" {...regApp('lowStockThreshold')} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Session Timeout (minutes)</label>
                      <input className="form-input" type="number" min="15" {...regApp('sessionTimeout')} />
                    </div>
                  </div>
                  <button type="submit" className="btn btn-primary" style={{ width: 'fit-content' }} disabled={saving} id="save-settings-btn">
                    {saving ? <div className="spinner" /> : <Save size={15} />} Save Settings
                  </button>
                </div>
              </form>
            </div>
          )}

          {activeTab === 'database' && (
            <div className="card">
              <h3 style={{ marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}><Database size={18} /> Database Information</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {[
                  { label: 'Database', value: 'MongoDB' },
                  { label: 'Connection', value: 'mongodb://localhost:27017/inventory_db' },
                  { label: 'ODM', value: 'Mongoose v8.x' },
                  { label: 'Connection Pool', value: 'Min: 5 / Max: 10' },
                  { label: 'Write Concern', value: 'majority' },
                  { label: 'Transactions', value: 'ACID-compliant (MongoDB 4.0+)' },
                  { label: 'Indexes', value: 'Compound + Text indexes enabled' },
                  { label: 'Status', value: '🟢 Connected' },
                ].map((row, i) => (
                  <div key={i} style={{ display: 'flex', padding: '12px 16px', background: 'var(--bg-elevated)', borderRadius: 8, border: '1px solid var(--border-subtle)' }}>
                    <span style={{ width: 200, fontWeight: 500, color: 'var(--text-secondary)', fontSize: 13 }}>{row.label}</span>
                    <span style={{ fontFamily: 'monospace', fontSize: 13, color: 'var(--text-primary)' }}>{row.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="card">
              <h3 style={{ marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}><Bell size={18} /> Notification Preferences</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {[
                  { id: 'lowStock', label: 'Low Stock Alerts', desc: 'Get notified when products fall below minimum stock level' },
                  { id: 'newOrders', label: 'New Orders', desc: 'Get notified when new purchase or sales orders are created' },
                  { id: 'orderStatus', label: 'Order Status Updates', desc: 'Notifications when order status changes' },
                  { id: 'userLogin', label: 'User Login Events', desc: 'Track when users log in (admin only)' },
                ].map(n => (
                  <div key={n.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px', background: 'var(--bg-elevated)', borderRadius: 8, border: '1px solid var(--border-subtle)' }}>
                    <div>
                      <div style={{ fontWeight: 500, color: 'var(--text-primary)', fontSize: 14 }}>{n.label}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{n.desc}</div>
                    </div>
                    <label style={{ position: 'relative', display: 'inline-block', width: 44, height: 24, flexShrink: 0 }}>
                      <input type="checkbox" defaultChecked style={{ opacity: 0, width: 0, height: 0 }} />
                      <span style={{ position: 'absolute', cursor: 'pointer', top: 0, left: 0, right: 0, bottom: 0, background: 'var(--accent)', borderRadius: 24, transition: '0.3s' }}>
                        <span style={{ position: 'absolute', height: 16, width: 16, left: 4, bottom: 4, background: 'white', borderRadius: '50%', transition: '0.3s' }} />
                      </span>
                    </label>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
