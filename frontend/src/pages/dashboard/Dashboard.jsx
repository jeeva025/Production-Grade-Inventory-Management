import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts'
import { dashboardApi } from '../../api/services'
import { TrendingUp, Package, AlertTriangle, Users, FileText, IndianRupee } from 'lucide-react'

const fmt = (n) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n || 0)

export default function Dashboard() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    dashboardApi.getSummary()
      .then(r => setData(r.data))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="loading-center"><div className="spinner spinner-lg" /></div>
  if (!data) return <div className="alert alert-error">Failed to load dashboard</div>

  const stats = [
    { label: "Today's Sales", value: fmt(data.todaySales), sub: `${data.todayInvoices} invoices today`, icon: <IndianRupee size={20} />, color: '#3b82f6', bg: '#eff6ff' },
    { label: 'Month Sales', value: fmt(data.monthSales), sub: 'Current month', icon: <TrendingUp size={20} />, color: '#22c55e', bg: '#f0fdf4' },
    { label: 'Total Products', value: data.totalProducts, sub: `${data.lowStockCount} low stock`, icon: <Package size={20} />, color: '#f59e0b', bg: '#fffbeb' },
    { label: 'Customers', value: data.totalCustomers, sub: 'Registered customers', icon: <Users size={20} />, color: '#8b5cf6', bg: '#f5f3ff' },
  ]

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Dashboard</h2>
          <p>Welcome back — here's what's happening today</p>
        </div>
        <Link to="/invoices/new" className="btn btn-primary">
          <FileText size={15} /> New Invoice
        </Link>
      </div>

      {data.lowStockCount > 0 && (
        <div className="alert alert-warning" style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}>
          <AlertTriangle size={16} />
          <strong>{data.lowStockCount} products</strong>&nbsp;are below their stock threshold.&nbsp;
          <Link to="/products?filter=low-stock" style={{ color: 'inherit', textDecoration: 'underline' }}>View now</Link>
        </div>
      )}

      <div className="stat-grid">
        {stats.map(s => (
          <div className="stat-card" key={s.label}>
            <div className="stat-icon" style={{ background: s.bg, color: s.color }}>{s.icon}</div>
            <div className="stat-label">{s.label}</div>
            <div className="stat-value">{s.value}</div>
            <div className="stat-sub">{s.sub}</div>
          </div>
        ))}
      </div>

      <div className="grid-2" style={{ marginBottom: 24 }}>
        <div className="card">
          <div className="card-header"><h3>Monthly Sales Trend</h3></div>
          <div className="card-body" style={{ paddingTop: 12 }}>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={data.salesTrend} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `₹${(v/1000).toFixed(0)}k`} />
                <Tooltip formatter={v => fmt(v)} />
                <Bar dataKey="amount" fill="#3b82f6" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Top Selling Products</h3>
            <span style={{ fontSize: 12, color: 'var(--text3)' }}>Last 30 days</span>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {data.topProducts?.length === 0 && (
              <div className="empty-state"><p>No sales data yet</p></div>
            )}
            {data.topProducts?.map((p, i) => (
              <div key={p.productId} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 20px', borderBottom: '1px solid var(--border)' }}>
                <div style={{ width: 28, height: 28, borderRadius: 8, background: 'var(--primary-light)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 13, flexShrink: 0 }}>
                  {i + 1}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.productName}</div>
                  <div style={{ fontSize: 11, color: 'var(--text3)' }}>{p.sku} · {p.quantitySold} units sold</div>
                </div>
                <div style={{ fontWeight: 600, color: 'var(--primary)', fontSize: 13 }}>{fmt(p.revenue)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3>Revenue Overview</h3>
          <div style={{ fontSize: 13, color: 'var(--text2)' }}>Year: {new Date().getFullYear()}</div>
        </div>
        <div className="card-body" style={{ paddingTop: 12 }}>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={data.salesTrend} margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `₹${(v/1000).toFixed(0)}k`} />
              <Tooltip formatter={v => fmt(v)} />
              <Line type="monotone" dataKey="amount" stroke="#3b82f6" strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}
