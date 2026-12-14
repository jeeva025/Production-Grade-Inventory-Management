import { useEffect, useState, useCallback } from 'react'
import { inventoryApi, productApi } from '../../api/services'
import { useAuth } from '../../context/AuthContext'
import toast from 'react-hot-toast'
import { ArrowUpCircle, ArrowDownCircle, SlidersHorizontal, ChevronLeft, ChevronRight, Layers } from 'lucide-react'

const TX_BADGE = { STOCK_IN: 'badge-green', STOCK_OUT: 'badge-red', ADJUSTMENT: 'badge-blue', RETURN: 'badge-yellow' }
const TX_ICON = { STOCK_IN: <ArrowUpCircle size={14} />, STOCK_OUT: <ArrowDownCircle size={14} />, ADJUSTMENT: <SlidersHorizontal size={14} />, RETURN: <ArrowUpCircle size={14} /> }

export default function InventoryPage() {
  const { isAdmin } = useAuth()
  const [txs, setTxs] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState({ number: 0, totalPages: 1, totalElements: 0 })
  const [filters, setFilters] = useState({ productId: '', type: '', page: 0, size: 20 })
  const [modal, setModal] = useState(null)
  const [form, setForm] = useState({ productId: '', quantity: 1, type: 'STOCK_IN', notes: '' })
  const [saving, setSaving] = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== ''))
    inventoryApi.getTransactions(params)
      .then(r => { setTxs(r.data.content); setPage({ number: r.data.number, totalPages: r.data.totalPages, totalElements: r.data.totalElements }) })
      .catch(() => toast.error('Failed to load transactions'))
      .finally(() => setLoading(false))
  }, [filters])

  useEffect(() => { load() }, [load])
  useEffect(() => { productApi.getAll({ size: 200 }).then(r => setProducts(r.data.content)).catch(() => {}) }, [])

  const ff = (k, v) => setFilters(p => ({ ...p, [k]: v, page: 0 }))

  const submit = async () => {
    if (!form.productId || !form.quantity) { toast.error('Fill all required fields'); return }
    setSaving(true)
    try {
      const fn = form.type === 'STOCK_IN' ? inventoryApi.stockIn : inventoryApi.adjust
      await fn({ productId: Number(form.productId), quantity: Number(form.quantity), type: form.type, notes: form.notes })
      toast.success('Stock updated')
      setModal(null)
      setForm({ productId: '', quantity: 1, type: 'STOCK_IN', notes: '' })
      load()
    } catch (e) { toast.error(e.response?.data?.message || 'Failed to update stock') }
    finally { setSaving(false) }
  }

  return (
    <div>
      <div className="page-header">
        <div><h2>Stock Ledger</h2><p>Every stock movement — immutable audit trail</p></div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-primary" onClick={() => setModal('stock-in')}><ArrowUpCircle size={15} /> Stock In</button>
          {isAdmin && <button className="btn btn-outline" onClick={() => setModal('adjust')}><SlidersHorizontal size={15} /> Adjust</button>}
        </div>
      </div>

      <div className="card">
        <div className="card-body" style={{ paddingBottom: 12 }}>
          <div className="filter-bar">
            <select className="form-control" style={{ width: 200 }} value={filters.productId} onChange={e => ff('productId', e.target.value)}>
              <option value="">All Products</option>
              {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <select className="form-control" style={{ width: 160 }} value={filters.type} onChange={e => ff('type', e.target.value)}>
              <option value="">All Types</option>
              <option value="STOCK_IN">Stock In</option>
              <option value="STOCK_OUT">Stock Out</option>
              <option value="ADJUSTMENT">Adjustment</option>
              <option value="RETURN">Return</option>
            </select>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date & Time</th><th>Product</th><th>Type</th>
                <th>Change</th><th>Before</th><th>After</th>
                <th>Reference</th><th>Notes</th><th>By</th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={9} style={{ textAlign: 'center', padding: 40 }}><div className="spinner" style={{ margin: '0 auto' }} /></td></tr>}
              {!loading && txs.length === 0 && (
                <tr><td colSpan={9}><div className="empty-state"><Layers size={40} /><p>No transactions yet</p></div></td></tr>
              )}
              {txs.map(t => (
                <tr key={t.id}>
                  <td style={{ fontSize: 12, color: 'var(--text2)', whiteSpace: 'nowrap' }}>
                    {new Date(t.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                  </td>
                  <td>
                    <div style={{ fontWeight: 500 }}>{t.productName}</div>
                    <div style={{ fontSize: 11, color: 'var(--text3)' }}>{t.productSku}</div>
                  </td>
                  <td>
                    <span className={`badge ${TX_BADGE[t.transactionType]}`} style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}>
                      {TX_ICON[t.transactionType]} {t.transactionType.replace('_', ' ')}
                    </span>
                  </td>
                  <td>
                    <span style={{ fontWeight: 700, color: t.quantityChange > 0 ? 'var(--success)' : 'var(--danger)' }}>
                      {t.quantityChange > 0 ? '+' : ''}{t.quantityChange}
                    </span>
                  </td>
                  <td style={{ color: 'var(--text2)' }}>{t.stockBefore}</td>
                  <td style={{ fontWeight: 600 }}>{t.stockAfter}</td>
                  <td style={{ fontSize: 12 }}>
                    {t.referenceId ? <span className="badge badge-gray">{t.referenceType} #{t.referenceId}</span> : '—'}
                  </td>
                  <td style={{ fontSize: 12, color: 'var(--text2)', maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.notes || '—'}</td>
                  <td style={{ fontSize: 12 }}>{t.createdByName}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="pagination">
          <span className="pagination-info">{page.totalElements} transactions</span>
          <button className="page-btn" disabled={filters.page === 0} onClick={() => ff('page', filters.page - 1)}><ChevronLeft size={14} /></button>
          {Array.from({ length: Math.min(page.totalPages, 5) }, (_, i) => (
            <button key={i} className={`page-btn ${filters.page === i ? 'active' : ''}`} onClick={() => ff('page', i)}>{i + 1}</button>
          ))}
          <button className="page-btn" disabled={filters.page >= page.totalPages - 1} onClick={() => ff('page', filters.page + 1)}><ChevronRight size={14} /></button>
        </div>
      </div>

      {modal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="modal modal-sm">
            <div className="modal-header">
              <h3>{modal === 'stock-in' ? 'Add Stock' : 'Adjust Stock'}</h3>
              <button className="btn-icon" onClick={() => setModal(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Product *</label>
                <select className="form-control" value={form.productId} onChange={e => setForm(f => ({ ...f, productId: e.target.value }))}>
                  <option value="">Select product...</option>
                  {products.map(p => <option key={p.id} value={p.id}>{p.name} (Stock: {p.stockQuantity})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Quantity *</label>
                <input className="form-control" type="number" min="1" value={form.quantity} onChange={e => setForm(f => ({ ...f, quantity: e.target.value }))} />
              </div>
              {modal === 'adjust' && (
                <div className="form-group">
                  <label className="form-label">Type</label>
                  <select className="form-control" value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}>
                    <option value="STOCK_IN">Stock In (Add)</option>
                    <option value="ADJUSTMENT">Adjustment</option>
                    <option value="RETURN">Return</option>
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-control" rows={2} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Reason for adjustment..." />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={submit} disabled={saving}>{saving ? 'Saving...' : 'Confirm'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
