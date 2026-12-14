import { useEffect, useState } from 'react'
import { supplierApi } from '../../api/services'
import { useAuth } from '../../context/AuthContext'
import toast from 'react-hot-toast'
import { Plus, Pencil, Trash2, Truck } from 'lucide-react'

const EMPTY = { name: '', contactEmail: '', phone: '', address: '' }

export default function SuppliersPage() {
  const { isAdmin } = useAuth()
  const [suppliers, setSuppliers] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)
  const [deleteId, setDeleteId] = useState(null)

  const load = () => {
    setLoading(true)
    supplierApi.getAll().then(r => setSuppliers(r.data)).catch(() => toast.error('Failed')).finally(() => setLoading(false))
  }
  useEffect(load, [])

  const openCreate = () => { setForm(EMPTY); setModal('create') }
  const openEdit = s => { setForm({ name: s.name, contactEmail: s.contactEmail || '', phone: s.phone || '', address: s.address || '' }); setModal({ type: 'edit', id: s.id }) }

  const save = async () => {
    if (!form.name) { toast.error('Name required'); return }
    setSaving(true)
    try {
      if (modal === 'create') { await supplierApi.create(form); toast.success('Supplier added') }
      else { await supplierApi.update(modal.id, form); toast.success('Updated') }
      setModal(null); load()
    } catch (e) { toast.error(e.response?.data?.message || 'Save failed') }
    finally { setSaving(false) }
  }

  const del = async () => {
    try { await supplierApi.delete(deleteId); toast.success('Deleted'); setDeleteId(null); load() }
    catch { toast.error('Delete failed') }
  }

  const f = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }))

  return (
    <div>
      <div className="page-header">
        <div><h2>Suppliers</h2><p>Manage your supplier network</p></div>
        {isAdmin && <button className="btn btn-primary" onClick={openCreate}><Plus size={15} /> Add Supplier</button>}
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Address</th><th>Status</th>{isAdmin && <th>Actions</th>}</tr></thead>
            <tbody>
              {loading && <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40 }}><div className="spinner" style={{ margin: '0 auto' }} /></td></tr>}
              {!loading && suppliers.length === 0 && <tr><td colSpan={6}><div className="empty-state"><Truck size={40} /><p>No suppliers</p></div></td></tr>}
              {suppliers.map(s => (
                <tr key={s.id}>
                  <td style={{ fontWeight: 500 }}>{s.name}</td>
                  <td>{s.contactEmail || '—'}</td>
                  <td>{s.phone || '—'}</td>
                  <td style={{ color: 'var(--text2)', fontSize: 13 }}>{s.address || '—'}</td>
                  <td><span className={`badge ${s.active ? 'badge-green' : 'badge-gray'}`}>{s.active ? 'Active' : 'Inactive'}</span></td>
                  {isAdmin && <td><div style={{ display: 'flex', gap: 6 }}>
                    <button className="btn-icon" onClick={() => openEdit(s)}><Pencil size={13} /></button>
                    <button className="btn-icon" style={{ color: 'var(--danger)' }} onClick={() => setDeleteId(s.id)}><Trash2 size={13} /></button>
                  </div></td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="modal modal-md">
            <div className="modal-header"><h3>{modal === 'create' ? 'Add Supplier' : 'Edit Supplier'}</h3><button className="btn-icon" onClick={() => setModal(null)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name *</label><input className="form-control" name="name" value={form.name} onChange={f} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Contact Email</label><input className="form-control" name="contactEmail" type="email" value={form.contactEmail} onChange={f} /></div>
                <div className="form-group"><label className="form-label">Phone</label><input className="form-control" name="phone" value={form.phone} onChange={f} /></div>
              </div>
              <div className="form-group"><label className="form-label">Address</label><textarea className="form-control" name="address" value={form.address} onChange={f} rows={2} /></div>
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
          <div className="modal-header"><h3>Delete Supplier</h3></div>
          <div className="modal-body"><p>Deactivate this supplier?</p></div>
          <div className="modal-footer"><button className="btn btn-outline" onClick={() => setDeleteId(null)}>Cancel</button><button className="btn btn-danger" onClick={del}>Delete</button></div>
        </div></div>
      )}
    </div>
  )
}
