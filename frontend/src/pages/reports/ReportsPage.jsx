import { useEffect, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts'
import { reportApi, dashboardApi, productApi } from '../../api/services'
import toast from 'react-hot-toast'
import { Download, BarChart2, AlertTriangle } from 'lucide-react'

const COLORS = ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4']
const fmt = n => `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`

export default function ReportsPage() {
  const [dashboard, setDashboard] = useState(null)
  const [lowStock, setLowStock] = useState([])
  const [dateRange, setDateRange] = useState({ from: '', to: '' })
  const [exporting, setExporting] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      dashboardApi.getSummary(),
      productApi.getLowStock()
    ]).then(([d, ls]) => {
      setDashboard(d.data)
      setLowStock(ls.data)
    }).catch(() => toast.error('Failed to load report data'))
    .finally(() => setLoading(false))
  }, [])

  const exportInvoices = async () => {
    setExporting('invoices')
    try {
      await reportApi.exportInvoices({ from: dateRange.from || undefined, to: dateRange.to || undefined })
      toast.success('Invoices exported')
    } catch { toast.error('Export failed') }
    finally { setExporting(null) }
  }

  const exportInventory = async () => {
    setExporting('inventory')
    try {
      await reportApi.exportInventory()
      toast.success('Inventory exported')
    } catch { toast.error('Export failed') }
    finally { setExporting(null) }
  }

  if (loading) return <div className="loading-center"><div className="spinner spinner-lg" /></div>

  const topProductsChart = dashboard?.topProducts?.map(p => ({ name: p.productName.length > 16 ? p.productName.slice(0,16)+'…' : p.productName, revenue: Number(p.revenue), qty: Number(p.quantitySold) })) || []

  return (
    <div>
      <div className="page-header">
        <div><h2>Reports</h2><p>Analytics and data exports</p></div>
      </div>

      {/* Export controls */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header"><h3>CSV Export</h3></div>
        <div className="card-body">
          <div style={{ display: 'flex', gap: 16, alignItems: 'flex-end', flexWrap: 'wrap' }}>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">From Date</label>
              <input className="form-control" type="date" value={dateRange.from} onChange={e => setDateRange(p => ({ ...p, from: e.target.value }))} style={{ width: 160 }} />
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">To Date</label>
              <input className="form-control" type="date" value={dateRange.to} onChange={e => setDateRange(p => ({ ...p, to: e.target.value }))} style={{ width: 160 }} />
            </div>
            <button className="btn btn-primary" onClick={exportInvoices} disabled={exporting === 'invoices'}>
              <Download size={14} /> {exporting === 'invoices' ? 'Exporting...' : 'Export Invoices'}
            </button>
            <button className="btn btn-outline" onClick={exportInventory} disabled={exporting === 'inventory'}>
              <Download size={14} /> {exporting === 'inventory' ? 'Exporting...' : 'Export Inventory'}
            </button>
          </div>
        </div>
      </div>

      {/* Summary stats */}
      <div className="stat-grid" style={{ marginBottom: 20 }}>
        {[
          { label: "Today's Revenue", value: fmt(dashboard?.todaySales) },
          { label: 'Month Revenue', value: fmt(dashboard?.monthSales) },
          { label: 'Year Revenue', value: fmt(dashboard?.yearSales) },
          { label: 'Low Stock Items', value: dashboard?.lowStockCount || 0 },
        ].map(s => (
          <div className="stat-card" key={s.label}>
            <div className="stat-label">{s.label}</div>
            <div className="stat-value">{s.value}</div>
          </div>
        ))}
      </div>

      <div className="grid-2" style={{ marginBottom: 20 }}>
        {/* Monthly trend */}
        <div className="card">
          <div className="card-header"><h3>Monthly Revenue ({new Date().getFullYear()})</h3></div>
          <div className="card-body" style={{ paddingTop: 8 }}>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={dashboard?.salesTrend || []} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `₹${(v/1000).toFixed(0)}k`} />
                <Tooltip formatter={v => fmt(v)} />
                <Bar dataKey="amount" fill="#3b82f6" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top products pie */}
        <div className="card">
          <div className="card-header"><h3>Top Products by Revenue</h3><span style={{ fontSize: 12, color: 'var(--text3)' }}>Last 30 days</span></div>
          <div className="card-body">
            {topProductsChart.length === 0
              ? <div className="empty-state"><BarChart2 size={36} /><p>No sales data yet</p></div>
              : <ResponsiveContainer width="100%" height={240}>
                  <PieChart>
                    <Pie data={topProductsChart} dataKey="revenue" nameKey="name" cx="50%" cy="50%" outerRadius={90} label={({ name, percent }) => `${name} ${(percent*100).toFixed(0)}%`} labelLine={false} fontSize={11}>
                      {topProductsChart.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={v => fmt(v)} />
                  </PieChart>
                </ResponsiveContainer>
            }
          </div>
        </div>
      </div>

      {/* Low stock table */}
      {lowStock.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <AlertTriangle size={16} style={{ color: 'var(--warning)' }} /> Low Stock Alert ({lowStock.length} items)
            </h3>
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>SKU</th><th>Product</th><th>Category</th><th>Current Stock</th><th>Threshold</th><th>Shortage</th></tr></thead>
              <tbody>
                {lowStock.map(p => (
                  <tr key={p.id} className="low-stock-row">
                    <td><code style={{ fontSize: 12 }}>{p.sku}</code></td>
                    <td style={{ fontWeight: 500 }}>{p.name}</td>
                    <td>{p.categoryName || '—'}</td>
                    <td><span className={`badge ${p.stockQuantity === 0 ? 'badge-red' : 'badge-yellow'}`}>{p.stockQuantity} {p.unit}</span></td>
                    <td>{p.lowStockThreshold} {p.unit}</td>
                    <td style={{ color: 'var(--danger)', fontWeight: 600 }}>-{Math.max(0, p.lowStockThreshold - p.stockQuantity)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
