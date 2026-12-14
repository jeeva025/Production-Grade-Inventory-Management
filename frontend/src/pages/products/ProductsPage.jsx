import { useEffect, useState, useCallback } from 'react'
import { productApi, categoryApi, supplierApi } from '../../api/services'
import { useAuth } from '../../context/AuthContext'
import toast from 'react-hot-toast'
import { Plus, Search, Pencil, Trash2, AlertTriangle, ChevronLeft, ChevronRight } from 'lucide-react'

const EMPTY = { sku: '', name: '', description: '', categoryId: '', supplierId: '', unitPrice: '', costPrice: '', stockQuantity: 0, lowStockThreshold: 10, unit: 'pcs' }

export default function ProductsPage() {
  const { isAdmin } = useAuth()
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [suppliers, setSuppliers] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState({ number: 0, totalPages: 1, totalElements: 0 })
  const [filters, setFilters] = useState({ search: '', categoryId: '', supplierId: '', page: 0, size: 10 })
  const [modal, setModal] = useState(null) // null | 'create' | 'edit'
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)
  const [deleteId, setDeleteId] = useState(null)

  const load = useCallback(() => {
    setLoading(true)
    const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== ''))
    productApi.getAll(params)
      .then(r => { setProducts(r.data.content); setPage({ number: r.data.number, totalPages: r.data.totalPages, totalElements: r.data.totalElements }) })
      .catch(() => toast.error('Failed to load products'))
      .finally(() => setLoading(false))
  }, [filters])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    categoryApi.getAll().then(r => setCategories(r.data)).catch(() => {})
    supplierApi.getAll().then(r => setSuppliers(r.data)).catch(() => {})
  }, [])

  const openCreate = () => { setForm(EMPTY); setModal('create') }
  const openEdit = (p) => {
    setForm({ sku: p.sku, name: p.name, description: p.description || '', categoryId: p.categoryId || '', supplierId: p.supplierId || '', unitPrice: p.unitPrice, costPrice: p.costPrice || '', stockQuantity: p.stockQuantity, lowStockThreshold: p.lowStockThreshold, unit: p.unit })
    setModal({ type: 'edit', id: p.id })
  }

  const save = async () => {
    setSaving(true)
    try {
      const payload = { ...form, categoryId: form.categoryId || null, supplierId: form.supplierId || null }
      if (modal === 'create') { await productApi.create(payload); toast.success('Product created') }
      else { await productApi.update(modal.id, payload); toast.success('Product updated') }
      setModal(null); load()
    } catch (e) {
      toast.error(e.response?.data?.message || 'Save failed')
    } finally { setSaving(false) }
  }

  const del = async () => {
    try { await productApi.delete(deleteId); toast.success('Product deleted'); setDeleteId(null); load() }
    catch (e) { toast.error(e.response?.data?.message || 'Delete failed') }
  }

  const f = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }))
  const ff = (k, v) => setFilters(p => ({ ...p, [k]: v, page: 0 }))

  return (
    <div>
      <div>
        <div><h2>Products</h2><p>Manage your product catalog</p></div>
        {isAdmin && <button className="btn btn-primary" onClick={openCreate}><Plus size={15} /> Add Product</button>}
      </div>

      <div className="card">
        <div className="card-body" style={{ paddingBottom: 12 }}>
          <div className="filter-bar">
            <div className="search-input" style={{ flex: 1, minWidth: 200 }}>
              <Search size={15} />
              <input className="form-control" placeholder="Search name or SKU..." value={filters.search}
                onChange={e => ff('search', e.target.value)} />
            </div>
            <select className="form-control" style={{ width: 160 }} value={filters.categoryId} onChange={e => ff('categoryId', e.target.value)}>
              <option value="">All Categories</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select className="form-control" style={{ width: 160 }} value={filters.supplierId} onChange={e => ff('supplierId', e.target.value)}>
              <option value="">All Suppliers</option>
              {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>SKU</th><th>Name</th><th>Category</th><th>Supplier</th>
                <th>Unit Price</th><th>Stock</th><th>Status</th>
                {isAdmin && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={8} style={{ textAlign: 'center', padding: 40 }}><div className="spinner" style={{ margin: '0 auto' }} /></td></tr>}
              {!loading && products.length === 0 && (
                <tr><td colSpan={8}><div className="empty-state"><Package size={40} /><p>No products found</p></div></td></tr>
              )}
              {products.map(p => (
                <tr key={p.id} className={p.lowStock ? 'low-stock-row' : ''}>
                  <td><code style={{ fontSize: 12 }}>{p.sku}</code></td>
                  <td>
                    <div style={{ fontWeight: 500 }}>{p.name}</div>
                    {p.lowStock && <div style={{ fontSize: 11, color: 'var(--warning)', display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}><AlertTriangle size={11} /> Low stock</div>}
                  </td>
                  <td>{p.categoryName || '—'}</td>
                  <td>{p.supplierName || '—'}</td>
                  <td style={{ fontWeight: 600 }}>₹{Number(p.unitPrice).toLocaleString('en-IN')}</td>
                  <td>
                    <span className={`badge ${p.stockQuantity === 0 ? 'badge-red' : p.lowStock ? 'badge-yellow' : 'badge-green'}`}>
                      {p.stockQuantity} {p.unit}
                    </span>
                  </td>
                  <td><span className={`badge ${p.active ? 'badge-green' : 'badge-gray'}`}>{p.active ? 'Active' : 'Inactive'}</span></td>
                  {isAdmin && (
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn-icon" onClick={() => openEdit(p)}><Pencil size={13} /></button>
                        <button className="btn-icon" style={{ color: 'var(--danger)', borderColor: 'var(--danger)' }} onClick={() => setDeleteId(p.id)}><Trash2 size={13} /></button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="pagination">
          <span className="pagination-info">{page.totalElements} products</span>
          <button className="page-btn" disabled={filters.page === 0} onClick={() => ff('page', filters.page - 1)}><ChevronLeft size={14} /></button>
          {Array.from({ length: page.totalPages }, (_, i) => (
            <button key={i} className={`page-btn ${filters.page === i ? 'active' : ''}`} onClick={() => ff('page', i)}>{i + 1}</button>
          )).slice(Math.max(0, filters.page - 2), filters.page + 3)}
          <button className="page-btn" disabled={filters.page >= page.totalPages - 1} onClick={() => ff('page', filters.page + 1)}><ChevronRight size={14} /></button>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {modal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="modal modal-lg">
            <div className="modal-header">
              <h3>{modal === 'create' ? 'Add Product' : 'Edit Product'}</h3>
              <button className="btn-icon" onClick={() => setModal(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">SKU *</label>
                  <input className="form-control" name="sku" value={form.sku} onChange={f} placeholder="e.g. ELEC-001" />
                </div>
                <div className="form-group">
                  <label className="form-label">Product Name *</label>
                  <input className="form-control" name="name" value={form.name} onChange={f} placeholder="Product name" />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-control" name="description" value={form.description} onChange={f} rows={2} placeholder="Optional description" />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select className="form-control" name="categoryId" value={form.categoryId} onChange={f}>
                    <option value="">Select category</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Supplier</label>
                  <select className="form-control" name="supplierId" value={form.supplierId} onChange={f}>
                    <option value="">Select supplier</option>
                    {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row-3">
                <div className="form-group">
                  <label className="form-label">Unit Price (₹) *</label>
                  <input className="form-control" type="number" name="unitPrice" value={form.unitPrice} onChange={f} min="0" step="0.01" />
                </div>
                <div className="form-group">
                  <label className="form-label">Cost Price (₹)</label>
                  <input className="form-control" type="number" name="costPrice" value={form.costPrice} onChange={f} min="0" step="0.01" />
                </div>
                <div className="form-group">
                  <label className="form-label">Unit</label>
                  <input className="form-control" name="unit" value={form.unit} onChange={f} placeholder="pcs, kg, box..." />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Opening Stock</label>
                  <input className="form-control" type="number" name="stockQuantity" value={form.stockQuantity} onChange={f} min="0" disabled={modal?.type === 'edit'} />
                  {modal?.type === 'edit' && <span style={{ fontSize: 11, color: 'var(--text3)' }}>Use Stock Ledger to adjust</span>}
                </div>
                <div className="form-group">
                  <label className="form-label">Low Stock Threshold</label>
                  <input className="form-control" type="number" name="lowStockThreshold" value={form.lowStockThreshold} onChange={f} min="0" />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={save} disabled={saving}>{saving ? 'Saving...' : 'Save Product'}</button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirm */}
      {deleteId && (
        <div className="modal-overlay">
          <div className="modal modal-sm">
            <div className="modal-header"><h3>Delete Product</h3></div>
            <div className="modal-body"><p>Are you sure? This will deactivate the product.</p></div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setDeleteId(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={del}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
