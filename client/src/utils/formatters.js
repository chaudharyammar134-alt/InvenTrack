import { format, formatDistanceToNow, parseISO } from 'date-fns'

export const formatCurrency = (amount, currency = 'USD') =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount || 0)

export const formatNumber = (n) =>
  new Intl.NumberFormat('en-US').format(n || 0)

export const formatDate = (date) => {
  if (!date) return '—'
  try { return format(parseISO(date), 'MMM dd, yyyy') }
  catch { return date }
}

export const formatDateTime = (date) => {
  if (!date) return '—'
  try { return format(parseISO(date), 'MMM dd, yyyy HH:mm') }
  catch { return date }
}

export const timeAgo = (date) => {
  if (!date) return '—'
  try { return formatDistanceToNow(parseISO(date), { addSuffix: true }) }
  catch { return date }
}

export const getStockStatus = (qty, minStock) => {
  if (qty <= 0) return 'out'
  if (qty <= minStock) return 'critical'
  if (qty <= minStock * 1.5) return 'low'
  return 'ok'
}

export const getStockBadge = (qty, minStock) => {
  const status = getStockStatus(qty, minStock)
  switch (status) {
    case 'out': return { class: 'badge-danger', text: 'Out of Stock' }
    case 'critical': return { class: 'badge-danger', text: 'Critical' }
    case 'low': return { class: 'badge-warning', text: 'Low Stock' }
    default: return { class: 'badge-success', text: 'In Stock' }
  }
}

export const getOrderStatusBadge = (status) => {
  const map = {
    pending: 'badge-warning',
    approved: 'badge-accent',
    processing: 'badge-info',
    received: 'badge-success',
    fulfilled: 'badge-success',
    cancelled: 'badge-danger',
    partial: 'badge-warning',
  }
  return map[status] || 'badge-default'
}

export const generateSKU = (name, category) => {
  const n = (name || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3)
  const c = (category || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2)
  const rand = Math.floor(Math.random() * 9000) + 1000
  return `${n}${c}-${rand}`
}

export const getInitials = (name) =>
  (name || 'U').split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)

export const ROLES = { ADMIN: 'admin', MANAGER: 'manager', STAFF: 'staff' }

export const MOVEMENT_TYPES = [
  { value: 'purchase', label: 'Purchase', color: 'success' },
  { value: 'sale', label: 'Sale', color: 'accent' },
  { value: 'transfer', label: 'Transfer', color: 'info' },
  { value: 'return', label: 'Return', color: 'warning' },
  { value: 'adjustment', label: 'Adjustment', color: 'default' },
  { value: 'damage', label: 'Damage/Loss', color: 'danger' },
]

export const ORDER_STATUSES = ['pending', 'approved', 'processing', 'received', 'fulfilled', 'cancelled', 'partial']

export const UNITS = ['pcs', 'kg', 'g', 'ltr', 'ml', 'box', 'pack', 'set', 'pair', 'dozen', 'roll', 'sheet', 'bag']
