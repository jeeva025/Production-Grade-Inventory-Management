import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { invoiceApi } from '../../api/services'
import { useAuth } from '../../context/AuthContext'
import toast from 'react-hot-toast'
import { Plus, Search, Download, Eye, ChevronLeft, ChevronRight, FileText } from 'lucide-react'

const STATUS_BADGE = { PENDING: 'badge-yellow', PAID: 'badge-green', CANCELLED: 'badge-red' }
const fmt = n => `₹${Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`

export default function InvoicesPage() {
  const { isAdmin } = useAuth()
  const [invoices, setInvoices] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState({ number: 0, totalPages: 1, totalElements: 0 })
  const [filters, setFilters] = useState({ status: '', from: '', to: '', page: 0, size: 10 })
  const [selected, setSelected] = useState(null)
  const [downloading, setDownloading] = useState(null)

  const load = useCallback(() => {
    setLoading(true)
    const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== ''))
    invoiceApi.getAll(params)
      .then(r => { setInvoices(r.data.content); setPage({ number: r.data.number, totalPages: r.data.totalPages, totalElements: r.data.totalElements }) })
      .catch(() => toast.error('Failed to load invoices'))
      .finally(() => setLoading(false))
  }, [filters])

  useEffect(() => { load() }, [load])

  const ff = (k, v) => setFilters(p => ({ ...p, [k]: v, page: 0 }))

  const viewInvoice = async (id) => {
    try {
      const r = await invoiceApi.getById(id)
      setSelected(r.data)
    } catch { toast.error('Failed to load invoice') }
  }

  const updateStatus = async (id, status) => {
    try {
      await invoiceApi.updateStatus(id, status)
      toast.success(`Invoice marked as ${status.toLowerCase()}`)
      load()
      if (selected?.id === id) setSelected(s => ({ ...s, status }))
    } catch (e) { toast.error(e.response?.data?.message || 'Failed to update status') }
  }

  const downloadPdf = async (inv) => {
    setDownloading(inv.id)
    try { await invoiceApi.downloadPdf(inv.id, inv.invoiceNumber); toast.success('PDF downloaded') }
    catch { toast.error('PDF generation failed') }
    finally { setDownloading(null) }
  }

  return (
    <div>
      <div className="page-header">
        <div><h2>Invoices</h2><p>Sales history and billing</p></div>
        <Link to="/invoices/new" className="btn btn-primary"><Plus size={15} /> New Invoice</Link>
      </div>

      <div className="card">
        <div className="card-body" style={{ paddingBottom: 12 }}>
          <div className="filter-bar">
            <select className="form-control" style={{ width: 140 }} value={filters.status} onChange={e => ff('status', e.target.value)}>
              <option value="">All Status</option>
              <option value="PENDING">Pending</option>
              <option value="PAID">Paid</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 13, color: 'var(--text2)' }}>From</span>
              <input className="form-control" type="date" value={filters.from} onChange={e => ff('from', e.target.value)} style={{ width: 150 }} />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 13, color: 'var(--text2)' }}>To</span>
              <input className="form-control" type="date" value={filters.to} onChange={e => ff('to', e.target.value)} style={{ width: 150 }} />
            </div>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Invoice #</th><th>Customer</th><th>Date</th>
                <th>Items</th><th>Total</th><th>Status</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={7} style={{ textAlign: 'center', padding: 40 }}><div className="spinner" style={{ margin: '0 auto' }} /></td></tr>}
              {!loading && invoices.length === 0 && (
                <tr><td colSpan={7}><div className="empty-state"><FileText size={40} /><p>No invoices found</p></div></td></tr>
              )}
              {invoices.map(inv => (
                <tr key={inv.id}>
                  <td><strong style={{ fontFamily: 'monospace' }}>{inv.invoiceNumber}</strong></td>
                  <td>
                    <div style={{ fontWeight: 500 }}>{inv.customerName}</div>
                    <div style={{ fontSize: 11, color: 'var(--text3)' }}>{inv.customerEmail}</div>
                  </td>
                  <td>{inv.invoiceDate}</td>
                  <td>{inv.lineItems?.length || 0} items</td>
                  <td style={{ fontWeight: 600 }}>{fmt(inv.totalAmount)}</td>
                  <td><span className={`badge ${STATUS_BADGE[inv.status]}`}>{inv.status}</span></td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn-icon" title="View" onClick={() => viewInvoice(inv.id)}><Eye size={13} /></button>
                      <button className="btn-icon" title="Download PDF" onClick={() => downloadPdf(inv)} disabled={downloading === inv.id}>
                        {downloading === inv.id ? <div className="spinner" style={{ width: 13, height: 13 }} /> : <Download size={13} />}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="pagination">
          <span className="pagination-info">{page.totalElements} invoices</span>
          <button className="page-btn" disabled={filters.page === 0} onClick={() => ff('page', filters.page - 1)}><ChevronLeft size={14} /></button>
          {Array.from({ length: page.totalPages }, (_, i) => (
            <button key={i} className={`page-btn ${filters.page === i ? 'active' : ''}`} onClick={() => ff('page', i)}>{i + 1}</button>
          )).slice(Math.max(0, filters.page - 2), filters.page + 3)}
          <button className="page-btn" disabled={filters.page >= page.totalPages - 1} onClick={() => ff('page', filters.page + 1)}><ChevronRight size={14} /></button>
        </div>
      </div>

      {/* Invoice detail modal */}
      {selected && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setSelected(null)}>
          <div className="modal modal-lg">
            <div className="modal-header">
              <h3>{selected.invoiceNumber}</h3>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <span className={`badge ${STATUS_BADGE[selected.status]}`}>{selected.status}</span>
                <button className="btn-icon" onClick={() => setSelected(null)}>✕</button>
              </div>
            </div>
            <div className="modal-body">
              <div className="form-row" style={{ marginBottom: 20 }}>
                <div>
                  <div style={{ fontSize: 12, color: 'var(--text3)', marginBottom: 4 }}>CUSTOMER</div>
                  <div style={{ fontWeight: 600 }}>{selected.customerName}</div>
                  <div style={{ fontSize: 13, color: 'var(--text2)' }}>{selected.customerEmail}</div>
                  {selected.customerGstNumber && <div style={{ fontSize: 12, color: 'var(--text3)' }}>GST: {selected.customerGstNumber}</div>}
                </div>
                <div>
                  <div style={{ fontSize: 12, color: 'var(--text3)', marginBottom: 4 }}>DETAILS</div>
                  <div style={{ fontSize: 13 }}>Date: <strong>{selected.invoiceDate}</strong></div>
                  {selected.dueDate && <div style={{ fontSize: 13 }}>Due: <strong>{selected.dueDate}</strong></div>}
                  <div style={{ fontSize: 13 }}>By: <strong>{selected.createdByName}</strong></div>
                </div>
              </div>

              <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 16 }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--border)', background: 'var(--surface2)' }}>
                    <th style={{ padding: '8px 12px', textAlign: 'left', fontSize: 12 }}>Product</th>
                    <th style={{ padding: '8px 12px', textAlign: 'right', fontSize: 12 }}>Qty</th>
                    <th style={{ padding: '8px 12px', textAlign: 'right', fontSize: 12 }}>Unit Price</th>
                    <th style={{ padding: '8px 12px', textAlign: 'right', fontSize: 12 }}>Discount</th>
                    <th style={{ padding: '8px 12px', textAlign: 'right', fontSize: 12 }}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {selected.lineItems?.map(li => (
                    <tr key={li.id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '10px 12px' }}>
                        <div style={{ fontWeight: 500 }}>{li.productName}</div>
                        <div style={{ fontSize: 11, color: 'var(--text3)' }}>{li.productSku}</div>
                      </td>
                      <td style={{ padding: '10px 12px', textAlign: 'right' }}>{li.quantity}</td>
                      <td style={{ padding: '10px 12px', textAlign: 'right' }}>₹{Number(li.unitPrice).toLocaleString('en-IN')}</td>
                      <td style={{ padding: '10px 12px', textAlign: 'right' }}>{li.discountPercent}%</td>
                      <td style={{ padding: '10px 12px', textAlign: 'right', fontWeight: 600 }}>₹{Number(li.lineTotal).toLocaleString('en-IN')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <div style={{ width: 260 }}>
                  {[['Subtotal', selected.subtotal], ['Discount', `-₹${Number(selected.discountAmount).toLocaleString('en-IN')}`], [`GST (${selected.taxRate}%)`, selected.taxAmount]].map(([l, v]) => (
                    <div key={l} style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', fontSize: 13, borderBottom: '1px solid var(--border)' }}>
                      <span style={{ color: 'var(--text2)' }}>{l}</span>
                      <span>{typeof v === 'string' ? v : `₹${Number(v).toLocaleString('en-IN')}`}</span>
                    </div>
                  ))}
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', fontWeight: 700, fontSize: 16, borderTop: '2px solid var(--border)', marginTop: 4 }}>
                    <span>Total</span>
                    <span style={{ color: 'var(--primary)' }}>{fmt(selected.totalAmount)}</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              {isAdmin && selected.status === 'PENDING' && (
                <>
                  <button className="btn btn-success" onClick={() => updateStatus(selected.id, 'PAID')}>Mark as Paid</button>
                  <button className="btn btn-danger" onClick={() => updateStatus(selected.id, 'CANCELLED')}>Cancel Invoice</button>
                </>
              )}
              <button className="btn btn-outline" onClick={() => downloadPdf(selected)}><Download size={14} /> Download PDF</button>
              <button className="btn btn-outline" onClick={() => setSelected(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
