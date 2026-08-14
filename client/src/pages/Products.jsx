import { useState, useEffect, useCallback } from 'react'
import { Plus, Search, Filter, Download, Upload, Edit2, Trash2,
         Package, AlertCircle, RefreshCw, X, Check } from 'lucide-react'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import api from '../services/api'
import {
  formatCurrency, formatNumber, formatDate, getStockBadge,
  generateSKU, UNITS
} from '../utils/formatters'
import { useAuth } from '../hooks/useAuth'
import { useSearchParams } from 'react-router-dom'

export default function Products() {
  const { user } = useAuth()
  const [searchParams] = useSearchParams()
  const canEdit = user?.role !== 'staff'

  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [suppliers, setSuppliers] = useState([])
  const [warehouses, setWarehouses] = useState([])
  const [loading, setLoading] = useState(true)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState(searchParams.get('q') || '')
  const [filterCat, setFilterCat] = useState('')
  const [filterStatus, setFilterStatus] = useState(searchParams.get('filter') === 'lowstock' ? 'lowstock' : '')
  const [sortBy, setSortBy] = useState('createdAt')
  const [sortDir, setSortDir] = useState(-1)
  const [modal, setModal] = useState(null) // null | 'add' | 'edit' | 'delete' | 'view'
  const [selected, setSelected] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const LIMIT = 15

  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm()

  const fetchProducts = useCallback(async () => {
    setLoading(true)
    try {
      const params = { page, limit: LIMIT, sortBy, sortDir }
      if (search) params.q = search
      if (filterCat) params.category = filterCat
      if (filterStatus === 'lowstock') params.lowStock = true
      if (filterStatus === 'out') params.outOfStock = true

      const res = await api.get('/products', { params })
      setProducts(res.data.products || [])
      setTotal(res.data.total || 0)
    } catch {
      // Use mock data
      setProducts(MOCK_PRODUCTS)
      setTotal(MOCK_PRODUCTS.length)
    } finally {
      setLoading(false)
    }
  }, [page, search, filterCat, filterStatus, sortBy, sortDir])

  useEffect(() => {
    api.get('/categories').then(r => setCategories(r.data.categories || [])).catch(() => setCategories(MOCK_CATS))
    api.get('/suppliers').then(r => setSuppliers(r.data.suppliers || [])).catch(() => {})
    api.get('/warehouses').then(r => setWarehouses(r.data.warehouses || [])).catch(() => {})
  }, [])

  useEffect(() => { fetchProducts() }, [fetchProducts])

  const openAdd = () => {
    reset({ unit: 'pcs', minStockLevel: 10, maxStockLevel: 1000 })
    setModal('add')
  }

  const openEdit = (prod) => {
    setSelected(prod)
    reset({
      name: prod.name, sku: prod.sku, description: prod.description,
      category: prod.category?._id || prod.category,
      supplier: prod.supplier?._id || prod.supplier,
      unit: prod.unit, price: prod.price, costPrice: prod.costPrice,
      stockQuantity: prod.stockQuantity, minStockLevel: prod.minStockLevel,
      maxStockLevel: prod.maxStockLevel,
      location: prod.location?._id || prod.location,
      barcode: prod.barcode, tags: prod.tags?.join(', '),
    })
    setModal('edit')
  }

  const openDelete = (prod) => { setSelected(prod); setModal('delete') }

  const onSubmit = async (data) => {
    setSubmitting(true)
    try {
      const payload = {
        ...data,
        tags: data.tags ? data.tags.split(',').map(t => t.trim()).filter(Boolean) : [],
        price: Number(data.price), costPrice: Number(data.costPrice),
        stockQuantity: Number(data.stockQuantity),
        minStockLevel: Number(data.minStockLevel),
        maxStockLevel: Number(data.maxStockLevel),
      }
      if (modal === 'add') {
        await api.post('/products', payload)
        toast.success('Product added successfully')
      } else {
        await api.put(`/products/${selected._id}`, payload)
        toast.success('Product updated')
      }
      setModal(null)
      fetchProducts()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save product')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async () => {
    setSubmitting(true)
    try {
      await api.delete(`/products/${selected._id}`)
      toast.success('Product deleted')
      setModal(null)
      fetchProducts()
    } catch {
      toast.error('Failed to delete product')
    } finally {
      setSubmitting(false)
    }
  }

  const totalPages = Math.ceil(total / LIMIT)

  const handleSort = (col) => {
    if (sortBy === col) setSortDir(d => d === 1 ? -1 : 1)
    else { setSortBy(col); setSortDir(1) }
  }

  const exportCSV = async () => {
    try {
      const res = await api.get('/products/export', { responseType: 'blob' })
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url; a.download = 'products.csv'; a.click()
      URL.revokeObjectURL(url)
      toast.success('Products exported')
    } catch { toast.error('Export failed') }
  }

  const skuName = watch('name')
  const autoSKU = () => {
    const cat = categories.find(c => c._id === watch('category'))
    setValue('sku', generateSKU(skuName, cat?.name))
  }

  return (
    <div>
      {/* Page Header */}
      <div className="page-header">
        <div className="page-header-info">
          <h1>Products</h1>
          <p>Manage your entire product catalog, stock levels, and pricing</p>
        </div>
        {canEdit && (
          <div className="page-header-actions">
            <button className="btn btn-secondary" onClick={exportCSV} id="export-products">
              <Download size={15} /> Export CSV
            </button>
            <button className="btn btn-primary" onClick={openAdd} id="add-product-btn">
              <Plus size={15} /> Add Product
            </button>
          </div>
        )}
      </div>

      {/* Summary Row */}
      <div className="summary-row">
        <div className="summary-chip"><Package size={15} /> Total: <strong>{formatNumber(total)}</strong> products</div>
        {filterStatus === 'lowstock' && <div className="summary-chip" style={{ borderColor: 'var(--warning)', color: 'var(--warning)' }}>Showing low stock items</div>}
      </div>

      {/* Table */}
      <div className="table-wrapper">
        <div className="table-toolbar">
          <div className="table-toolbar-left">
            <div className="table-search">
              <Search size={14} className="table-search-icon" />
              <input
                type="text"
                placeholder="Search by name, SKU, barcode..."
                value={search}
                onChange={e => { setSearch(e.target.value); setPage(1) }}
                id="product-search"
              />
            </div>
            <select className="filter-select" value={filterCat} onChange={e => { setFilterCat(e.target.value); setPage(1) }} id="category-filter">
              <option value="">All Categories</option>
              {categories.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
            <select className="filter-select" value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setPage(1) }} id="status-filter">
              <option value="">All Status</option>
              <option value="lowstock">Low Stock</option>
              <option value="out">Out of Stock</option>
            </select>
            {(search || filterCat || filterStatus) && (
              <button className="btn btn-ghost btn-sm" onClick={() => { setSearch(''); setFilterCat(''); setFilterStatus(''); setPage(1) }}>
                <X size={14} /> Clear
              </button>
            )}
          </div>
          <div className="table-toolbar-right">
            <button className="btn btn-secondary btn-sm" onClick={fetchProducts} id="refresh-products">
              <RefreshCw size={14} />
            </button>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th onClick={() => handleSort('name')}>Product Name {sortBy === 'name' ? (sortDir === 1 ? '↑' : '↓') : ''}</th>
                <th>SKU</th>
                <th>Category</th>
                <th onClick={() => handleSort('stockQuantity')}>Stock {sortBy === 'stockQuantity' ? (sortDir === 1 ? '↑' : '↓') : ''}</th>
                <th>Unit</th>
                <th onClick={() => handleSort('price')}>Sell Price {sortBy === 'price' ? (sortDir === 1 ? '↑' : '↓') : ''}</th>
                <th>Cost Price</th>
                <th>Status</th>
                <th>Supplier</th>
                {canEdit && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: canEdit ? 10 : 9 }).map((_, j) => (
                      <td key={j}><div className="skeleton" style={{ height: 16, width: '80%', borderRadius: 4 }} /></td>
                    ))}
                  </tr>
                ))
              ) : products.length === 0 ? (
                <tr><td colSpan={canEdit ? 10 : 9}>
                  <div className="empty-state">
                    <div className="empty-state-icon"><Package size={28} /></div>
                    <h3>No Products Found</h3>
                    <p>{search ? 'Try a different search term' : 'Start by adding your first product'}</p>
                    {canEdit && <button className="btn btn-primary btn-sm" onClick={openAdd}><Plus size={14} /> Add Product</button>}
                  </div>
                </td></tr>
              ) : products.map(prod => {
                const stockBadge = getStockBadge(prod.stockQuantity, prod.minStockLevel)
                const pct = Math.min(100, Math.round((prod.stockQuantity / (prod.maxStockLevel || 100)) * 100))
                return (
                  <tr key={prod._id}>
                    <td>
                      <div className="col-primary">{prod.name}</div>
                      {prod.barcode && <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{prod.barcode}</div>}
                    </td>
                    <td><code style={{ fontSize: 12, color: 'var(--accent)', background: 'var(--accent-subtle)', padding: '2px 6px', borderRadius: 4 }}>{prod.sku}</code></td>
                    <td>{prod.category?.name || '—'}</td>
                    <td>
                      <div className="stock-bar-wrap">
                        <div className="stock-bar" style={{ width: 60 }}>
                          <div className={`stock-bar-fill ${pct > 50 ? 'ok' : pct > 20 ? 'low' : 'critical'}`} style={{ width: `${pct}%` }} />
                        </div>
                        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{formatNumber(prod.stockQuantity)}</span>
                      </div>
                    </td>
                    <td>{prod.unit}</td>
                    <td className="col-primary">{formatCurrency(prod.price)}</td>
                    <td>{formatCurrency(prod.costPrice)}</td>
                    <td><span className={`badge ${stockBadge.class}`}><span className="badge-dot" />{stockBadge.text}</span></td>
                    <td>{prod.supplier?.name || '—'}</td>
                    {canEdit && (
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button className="btn btn-ghost btn-sm btn-icon" onClick={() => openEdit(prod)} title="Edit" id={`edit-product-${prod._id}`}>
                            <Edit2 size={14} />
                          </button>
                          <button className="btn btn-ghost btn-sm btn-icon" onClick={() => openDelete(prod)} title="Delete" style={{ color: 'var(--danger)' }} id={`delete-product-${prod._id}`}>
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="pagination">
          <div className="pagination-info">
            Showing {Math.min((page - 1) * LIMIT + 1, total)}–{Math.min(page * LIMIT, total)} of {formatNumber(total)} products
          </div>
          <div className="pagination-controls">
            <button className="page-btn" disabled={page === 1} onClick={() => setPage(1)}>«</button>
            <button className="page-btn" disabled={page === 1} onClick={() => setPage(p => p - 1)}>‹</button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const p = Math.max(1, Math.min(page - 2 + i, totalPages - 4 + i))
              return <button key={p} className={`page-btn ${page === p ? 'active' : ''}`} onClick={() => setPage(p)}>{p}</button>
            })}
            <button className="page-btn" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>›</button>
            <button className="page-btn" disabled={page >= totalPages} onClick={() => setPage(totalPages)}>»</button>
          </div>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {(modal === 'add' || modal === 'edit') && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="modal modal-lg" id="product-form-modal">
            <div className="modal-header">
              <div className="modal-title"><Package size={18} />{modal === 'add' ? 'Add New Product' : 'Edit Product'}</div>
              <button className="modal-close" onClick={() => setModal(null)}><X size={16} /></button>
            </div>
            <form onSubmit={handleSubmit(onSubmit)}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Product Name <span className="required">*</span></label>
                    <input className="form-input" {...register('name', { required: 'Name is required' })} placeholder="e.g., iPhone 15 Case" />
                    {errors.name && <span className="form-error"><AlertCircle size={12} />{errors.name.message}</span>}
                  </div>
                  <div className="form-group">
                    <label className="form-label">SKU <span className="required">*</span></label>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <input className="form-input" {...register('sku', { required: 'SKU is required' })} placeholder="e.g., PHN-0001" style={{ flex: 1 }} />
                      <button type="button" className="btn btn-secondary btn-sm" onClick={autoSKU} title="Auto-generate SKU">Gen</button>
                    </div>
                    {errors.sku && <span className="form-error"><AlertCircle size={12} />{errors.sku.message}</span>}
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Category</label>
                    <select className="form-select" {...register('category')}>
                      <option value="">Select Category</option>
                      {categories.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Supplier</label>
                    <select className="form-select" {...register('supplier')}>
                      <option value="">Select Supplier</option>
                      {suppliers.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
                    </select>
                  </div>
                </div>

                <div className="form-row-3">
                  <div className="form-group">
                    <label className="form-label">Selling Price <span className="required">*</span></label>
                    <input className="form-input" type="number" step="0.01" min="0" {...register('price', { required: 'Price required', min: 0 })} placeholder="0.00" />
                    {errors.price && <span className="form-error"><AlertCircle size={12} />{errors.price.message}</span>}
                  </div>
                  <div className="form-group">
                    <label className="form-label">Cost Price</label>
                    <input className="form-input" type="number" step="0.01" min="0" {...register('costPrice')} placeholder="0.00" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Unit</label>
                    <select className="form-select" {...register('unit')}>
                      {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                    </select>
                  </div>
                </div>

                <div className="form-row-3">
                  <div className="form-group">
                    <label className="form-label">Current Stock <span className="required">*</span></label>
                    <input className="form-input" type="number" min="0" {...register('stockQuantity', { required: 'Required', min: 0 })} />
                    {errors.stockQuantity && <span className="form-error"><AlertCircle size={12} />{errors.stockQuantity.message}</span>}
                  </div>
                  <div className="form-group">
                    <label className="form-label">Min Stock Level</label>
                    <input className="form-input" type="number" min="0" {...register('minStockLevel')} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Max Stock Level</label>
                    <input className="form-input" type="number" min="0" {...register('maxStockLevel')} />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Warehouse / Location</label>
                    <select className="form-select" {...register('location')}>
                      <option value="">Select Location</option>
                      {warehouses.map(w => <option key={w._id} value={w._id}>{w.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Barcode</label>
                    <input className="form-input" {...register('barcode')} placeholder="e.g., 8901234567890" />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" {...register('description')} placeholder="Product description..." rows={3} />
                </div>

                <div className="form-group">
                  <label className="form-label">Tags <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(comma separated)</span></label>
                  <input className="form-input" {...register('tags')} placeholder="e.g., electronics, mobile, accessories" />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting} id="save-product-btn">
                  {submitting ? <><div className="spinner" />Saving...</> : <><Check size={15} />{modal === 'add' ? 'Add Product' : 'Save Changes'}</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {modal === 'delete' && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="modal modal-sm" id="delete-product-modal">
            <div className="modal-header">
              <div className="modal-title" style={{ color: 'var(--danger)' }}><Trash2 size={18} /> Delete Product</div>
              <button className="modal-close" onClick={() => setModal(null)}><X size={16} /></button>
            </div>
            <div className="modal-body">
              <p style={{ color: 'var(--text-secondary)' }}>
                Are you sure you want to delete <strong style={{ color: 'var(--text-primary)' }}>{selected?.name}</strong>?
                This action cannot be undone.
              </p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleDelete} disabled={submitting} id="confirm-delete-btn">
                {submitting ? <div className="spinner" /> : <Trash2 size={14} />} Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

const MOCK_CATS = [
  { _id: '1', name: 'Electronics' }, { _id: '2', name: 'Clothing' },
  { _id: '3', name: 'Food & Beverage' }, { _id: '4', name: 'Tools' },
]

const MOCK_PRODUCTS = [
  { _id: '1', name: 'iPhone 15 Case', sku: 'PHN-1234', category: { name: 'Electronics' }, stockQuantity: 145, minStockLevel: 20, maxStockLevel: 500, unit: 'pcs', price: 19.99, costPrice: 8.50, supplier: { name: 'TechWorld Ltd' }, barcode: '8901234567890' },
  { _id: '2', name: 'Wireless Keyboard', sku: 'KEY-5678', category: { name: 'Electronics' }, stockQuantity: 8, minStockLevel: 15, maxStockLevel: 100, unit: 'pcs', price: 79.99, costPrice: 42.00, supplier: { name: 'GlobalParts Inc' } },
  { _id: '3', name: 'USB-C Cable 2m', sku: 'CAB-3456', category: { name: 'Electronics' }, stockQuantity: 3, minStockLevel: 20, maxStockLevel: 200, unit: 'pcs', price: 12.99, costPrice: 4.20, supplier: { name: 'Swift Supply Co' } },
  { _id: '4', name: 'Office Chair Cushion', sku: 'FUR-7890', category: { name: 'Tools' }, stockQuantity: 56, minStockLevel: 10, maxStockLevel: 100, unit: 'pcs', price: 34.99, costPrice: 18.00, supplier: { name: 'HomeComfort Ltd' } },
  { _id: '5', name: 'AA Batteries 8-pack', sku: 'BAT-2345', category: { name: 'Electronics' }, stockQuantity: 0, minStockLevel: 50, maxStockLevel: 500, unit: 'pack', price: 8.99, costPrice: 3.50, supplier: { name: 'PowerCells Inc' } },
  { _id: '6', name: 'HDMI Cable 1.5m', sku: 'CAB-6789', category: { name: 'Electronics' }, stockQuantity: 220, minStockLevel: 30, maxStockLevel: 300, unit: 'pcs', price: 14.99, costPrice: 5.80, supplier: { name: 'TechWorld Ltd' } },
]
