import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { invoiceApi, customerApi, productApi } from '../../api/services'
import toast from 'react-hot-toast'
import { Plus, Trash2, ArrowLeft } from 'lucide-react'

const emptyLine = () => ({ productId: '', quantity: 1, unitPrice: '', discountPercent: 0 })

export default function CreateInvoicePage() {
  const navigate = useNavigate()
  const [customers, setCustomers] = useState([])
  const [products, setProducts] = useState([])
  const [form, setForm] = useState({ customerId: '', taxRate: 18, discountAmount: 0, dueDate: '', notes: '' })
  const [lines, setLines] = useState([emptyLine()])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    customerApi.getAll({ size: 100 }).then(r => setCustomers(r.data.content || r.data)).catch(() => {})
    productApi.getAll({ size: 200 }).then(r => setProducts(r.data.content || r.data)).catch(() => {})
  }, [])

  const setLine = (i, k, v) => setLines(prev => prev.map((l, idx) => idx === i ? { ...l, [k]: v } : l))

  const onProductChange = (i, productId) => {
    const p = products.find(p => String(p.id) === String(productId))
    setLine(i, 'productId', productId)
    if (p) setLine(i, 'unitPrice', p.unitPrice)
  }

  const addLine = () => setLines(p => [...p, emptyLine()])
  const removeLine = i => setLines(p => p.filter((_, idx) => idx !== i))

  const calcLine = l => {
    const qty = Number(l.quantity) || 0
    const up = Number(l.unitPrice) || 0
    const disc = Number(l.discountPercent) || 0
    return qty * up * (1 - disc / 100)
  }

  const subtotal = lines.reduce((s, l) => s + calcLine(l), 0)
  const afterDiscount = subtotal - (Number(form.discountAmount) || 0)
  const tax = afterDiscount * (Number(form.taxRate) / 100)
  const total = afterDiscount + tax

  const submit = async () => {
    setError('')
    if (!form.customerId) { setError('Please select a customer'); return }
    if (lines.some(l => !l.productId || !l.quantity || !l.unitPrice)) { setError('Fill all line item fields'); return }

    setSaving(true)
    try {
      await invoiceApi.create({
        customerId: Number(form.customerId),
        taxRate: Number(form.taxRate),
        discountAmount: Number(form.discountAmount) || 0,
        dueDate: form.dueDate || null,
        notes: form.notes || null,
        lineItems: lines.map(l => ({
          productId: Number(l.productId),
          quantity: Number(l.quantity),
          unitPrice: Number(l.unitPrice),
          discountPercent: Number(l.discountPercent) || 0,
        }))
      })
      toast.success('Invoice created successfully!')
      navigate('/invoices')
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to create invoice')
    } finally { setSaving(false) }
  }

  const fmt = n => `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="btn-icon" onClick={() => navigate('/invoices')}><ArrowLeft size={16} /></button>
          <div><h2>Create Invoice</h2><p>Fill in customer, products and amounts</p></div>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="grid-2" style={{ alignItems: 'flex-start' }}>
        <div>
          {/* Invoice details */}
          <div className="card" style={{ marginBottom: 16 }}>
            <div className="card-header"><h3>Invoice Details</h3></div>
            <div className="card-body">
              <div className="form-group">
                <label className="form-label">Customer *</label>
                <select className="form-control" value={form.customerId} onChange={e => setForm(f => ({ ...f, customerId: e.target.value }))}>
                  <option value="">Select customer...</option>
                  {customers.map(c => <option key={c.id} value={c.id}>{c.name} {c.email ? `(${c.email})` : ''}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">GST Rate (%)</label>
                  <input className="form-control" type="number" value={form.taxRate} onChange={e => setForm(f => ({ ...f, taxRate: e.target.value }))} min="0" max="100" step="0.5" />
                </div>
                <div className="form-group">
                  <label className="form-label">Invoice Discount (₹)</label>
                  <input className="form-control" type="number" value={form.discountAmount} onChange={e => setForm(f => ({ ...f, discountAmount: e.target.value }))} min="0" />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input className="form-control" type="date" value={form.dueDate} onChange={e => setForm(f => ({ ...f, dueDate: e.target.value }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-control" rows={2} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Optional notes..." />
              </div>
            </div>
          </div>
        </div>

        {/* Summary */}
        <div className="card" style={{ position: 'sticky', top: 72 }}>
          <div className="card-header"><h3>Summary</h3></div>
          <div className="card-body">
            {[['Subtotal', fmt(subtotal)], ['Discount', `-${fmt(Number(form.discountAmount)||0)}`], [`GST (${form.taxRate}%)`, fmt(tax)]].map(([l, v]) => (
              <div key={l} style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px solid var(--border)', fontSize: 13 }}>
                <span style={{ color: 'var(--text2)' }}>{l}</span><span>{v}</span>
              </div>
            ))}
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', fontWeight: 700, fontSize: 20 }}>
              <span>Total</span><span style={{ color: 'var(--primary)' }}>{fmt(total)}</span>
            </div>
            <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '11px' }} onClick={submit} disabled={saving}>
              {saving ? 'Creating...' : 'Create Invoice'}
            </button>
            <button className="btn btn-outline" style={{ width: '100%', justifyContent: 'center', marginTop: 8 }} onClick={() => navigate('/invoices')}>
              Cancel
            </button>
          </div>
        </div>
      </div>

      {/* Line items */}
      <div className="card" style={{ marginTop: 0 }}>
        <div className="card-header">
          <h3>Line Items</h3>
          <button className="btn btn-outline btn-sm" onClick={addLine}><Plus size={13} /> Add Item</button>
        </div>
        <div className="card-body" style={{ padding: 0 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: 'var(--surface2)', borderBottom: '1px solid var(--border)' }}>
                <th style={{ padding: '10px 16px', fontSize: 12, textAlign: 'left' }}>Product</th>
                <th style={{ padding: '10px 12px', fontSize: 12, width: 80 }}>Qty</th>
                <th style={{ padding: '10px 12px', fontSize: 12, width: 130 }}>Unit Price (₹)</th>
                <th style={{ padding: '10px 12px', fontSize: 12, width: 100 }}>Disc %</th>
                <th style={{ padding: '10px 12px', fontSize: 12, width: 130, textAlign: 'right' }}>Line Total</th>
                <th style={{ width: 44 }}></th>
              </tr>
            </thead>
            <tbody>
              {lines.map((l, i) => {
                const selectedProd = products.find(p => String(p.id) === String(l.productId))
                return (
                  <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '8px 16px' }}>
                      <select className="form-control" value={l.productId} onChange={e => onProductChange(i, e.target.value)}>
                        <option value="">Select product...</option>
                        {products.map(p => (
                          <option key={p.id} value={p.id}>
                            {p.name} — Stock: {p.stockQuantity}
                          </option>
                        ))}
                      </select>
                      {selectedProd && <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 3 }}>SKU: {selectedProd.sku} · Available: {selectedProd.stockQuantity} {selectedProd.unit}</div>}
                    </td>
                    <td style={{ padding: '8px 12px' }}>
                      <input className="form-control" type="number" min="1" value={l.quantity}
                        onChange={e => setLine(i, 'quantity', e.target.value)}
                        max={selectedProd?.stockQuantity}
                        style={{ textAlign: 'center' }} />
                    </td>
                    <td style={{ padding: '8px 12px' }}>
                      <input className="form-control" type="number" min="0" step="0.01" value={l.unitPrice}
                        onChange={e => setLine(i, 'unitPrice', e.target.value)} />
                    </td>
                    <td style={{ padding: '8px 12px' }}>
                      <input className="form-control" type="number" min="0" max="100" value={l.discountPercent}
                        onChange={e => setLine(i, 'discountPercent', e.target.value)}
                        style={{ textAlign: 'center' }} />
                    </td>
                    <td style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 600 }}>
                      {fmt(calcLine(l))}
                    </td>
                    <td style={{ padding: '8px 8px' }}>
                      {lines.length > 1 && (
                        <button className="btn-icon" style={{ color: 'var(--danger)' }} onClick={() => removeLine(i)}><Trash2 size={13} /></button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
