import { useEffect, useState, useCallback } from 'react'
import { customerApi } from '../../api/services'
import toast from 'react-hot-toast'
import { Plus, Search, Pencil, Trash2, Users, ChevronLeft, ChevronRight } from 'lucide-react'

const EMPTY = { name: '', email: '', phone: '', address: '', gstNumber: '' }

export default function CustomersPage() {
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState({ number: 0, totalPages: 1, totalElements: 0 })
  const [filters, setFilters] = useState({ search: '', page: 0, size: 10 })
  const [modal, setModal] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)
  const [deleteId, setDeleteId] = useState(null)

  const load = useCallback(() => {
    setLoading(true)
    const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== ''))
    customerApi.getAll(params)
      .then(r => { setCustomers(r.data.content); setPage({ number: r.data.number, totalPages: r.data.totalPages, totalElements: r.data.totalElements }) })
      .catch(() => toast.error('Failed to load customers'))
      .finally(() => setLoading(false))
  }, [filters])

  useEffect(() => { load() }, [load])

  const ff = (k, v) => setFilters(p => ({ ...p, [k]: v, page: 0 }))

  const openCreate = () => { setForm(EMPTY); setModal('create') }
  const openEdit = (c) => { setForm({ name: c.name, email: c.email || '', phone: c.phone || '', address: c.address || '', gstNumber: c.gstNumber || '' }); setModal({ type: 'edit', id: c.id }) }

  const save = async () => {
    if (!form.name) { toast.error('Name is required'); return }
    setSaving(true)
    try {
      if (modal === 'create') { await customerApi.create(form); toast.success('Customer added') }
      else { await customerApi.update(modal.id, form); toast.success('Customer updated') }
      setModal(null); load()
    } catch (e) { toast.error(e.response?.data?.message || 'Save failed') }
    finally { setSaving(false) }
  }

  const del = async () => {
    try { await customerApi.delete(deleteId); toast.success('Customer deleted'); setDeleteId(null); load() }
    catch { toast.error('Delete failed') }
  }

  const f = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }))

  return (
    <div>
      <div className="page-header">
        <div><h2>Customers</h2><p>Manage customer accounts</p></div>
        <button className="btn btn-primary" onClick={openCreate}><Plus size={15} /> Add Customer</button>
      </div>

      <div className="card">
        <div className="card-body" style={{ paddingBottom: 12 }}>
          <div className="filter-bar">
            <div className="search-input" style={{ flex: 1, minWidth: 220 }}>
              <Search size={15} />
              <input className="form-control" placeholder="Search name, email, phone..." value={filters.search} onChange={e => ff('search', e.target.value)} />
            </div>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>GST Number</th><th>Actions</th></tr></thead>
            <tbody>
              {loading && <tr><td colSpan={5} style={{ textAlign: 'center', padding: 40 }}><div className="spinner" style={{ margin: '0 auto' }} /></td></tr>}
              {!loading && customers.length === 0 && <tr><td colSpan={5}><div className="empty-state"><Users size={40} /><p>No customers found</p></div></td></tr>}
              {customers.map(c => (
                <tr key={c.id}>
                  <td><div style={{ fontWeight: 500 }}>{c.name}</div>{c.address && <div style={{ fontSize: 11, color: 'var(--text3)' }}>{c.address}</div>}</td>
                  <td>{c.email || '—'}</td>
                  <td>{c.phone || '—'}</td>
                  <td>{c.gstNumber ? <code style={{ fontSize: 12 }}>{c.gstNumber}</code> : '—'}</td>
                  <td><div style={{ display: 'flex', gap: 6 }}>
                    <button className="btn-icon" onClick={() => openEdit(c)}><Pencil size={13} /></button>
                    <button className="btn-icon" style={{ color: 'var(--danger)' }} onClick={() => setDeleteId(c.id)}><Trash2 size={13} /></button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="pagination">
          <span className="pagination-info">{page.totalElements} customers</span>
          <button className="page-btn" disabled={filters.page === 0} onClick={() => ff('page', filters.page - 1)}><ChevronLeft size={14} /></button>
          {Array.from({ length: page.totalPages }, (_, i) => <button key={i} className={`page-btn ${filters.page === i ? 'active' : ''}`} onClick={() => ff('page', i)}>{i + 1}</button>).slice(0, 5)}
          <button className="page-btn" disabled={filters.page >= page.totalPages - 1} onClick={() => ff('page', filters.page + 1)}><ChevronRight size={14} /></button>
        </div>
      </div>

      {modal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="modal modal-md">
            <div className="modal-header"><h3>{modal === 'create' ? 'Add Customer' : 'Edit Customer'}</h3><button className="btn-icon" onClick={() => setModal(null)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name *</label><input className="form-control" name="name" value={form.name} onChange={f} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Email</label><input className="form-control" name="email" type="email" value={form.email} onChange={f} /></div>
                <div className="form-group"><label className="form-label">Phone</label><input className="form-control" name="phone" value={form.phone} onChange={f} /></div>
              </div>
              <div className="form-group"><label className="form-label">Address</label><textarea className="form-control" name="address" value={form.address} onChange={f} rows={2} /></div>
              <div className="form-group"><label className="form-label">GST Number</label><input className="form-control" name="gstNumber" value={form.gstNumber} onChange={f} placeholder="e.g. 27AABCU9603R1ZX" /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={save} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {deleteId && (
        <div className="modal-overlay"><div className="modal modal-sm">
          <div className="modal-header"><h3>Delete Customer</h3></div>
          <div className="modal-body"><p>Delete this customer? This cannot be undone.</p></div>
          <div className="modal-footer"><button className="btn btn-outline" onClick={() => setDeleteId(null)}>Cancel</button><button className="btn btn-danger" onClick={del}>Delete</button></div>
        </div></div>
      )}
    </div>
  )
}
