import api from './axios'

// Auth
export const authApi = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
}

// Products
export const productApi = {
  getAll: (params) => api.get('/products', { params }),
  getById: (id) => api.get(`/products/${id}`),
  getLowStock: () => api.get('/products/low-stock'),
  create: (data) => api.post('/products', data),
  update: (id, data) => api.put(`/products/${id}`, data),
  updateThreshold: (id, threshold) => api.patch(`/products/${id}/threshold`, { threshold }),
  delete: (id) => api.delete(`/products/${id}`),
}

// Invoices
export const invoiceApi = {
  getAll: (params) => api.get('/invoices', { params }),
  getById: (id) => api.get(`/invoices/${id}`),
  create: (data) => api.post('/invoices', data),
  updateStatus: (id, status) => api.patch(`/invoices/${id}/status`, { status }),
  downloadPdf: (id, invoiceNumber) => api.get(`/invoices/${id}/pdf`, { responseType: 'blob' })
    .then(res => {
      const url = window.URL.createObjectURL(new Blob([res.data]))
      const a = document.createElement('a'); a.href = url
      a.download = `${invoiceNumber}.pdf`; a.click()
      window.URL.revokeObjectURL(url)
    }),
}

// Inventory
export const inventoryApi = {
  stockIn: (data) => api.post('/inventory/stock-in', data),
  adjust: (data) => api.post('/inventory/adjust', data),
  getTransactions: (params) => api.get('/inventory/transactions', { params }),
  getByProduct: (productId, params) => api.get(`/inventory/transactions/${productId}`, { params }),
}

// Suppliers
export const supplierApi = {
  getAll: () => api.get('/suppliers'),
  getById: (id) => api.get(`/suppliers/${id}`),
  create: (data) => api.post('/suppliers', data),
  update: (id, data) => api.put(`/suppliers/${id}`, data),
  delete: (id) => api.delete(`/suppliers/${id}`),
}

// Customers
export const customerApi = {
  getAll: (params) => api.get('/customers', { params }),
  getById: (id) => api.get(`/customers/${id}`),
  create: (data) => api.post('/customers', data),
  update: (id, data) => api.put(`/customers/${id}`, data),
  delete: (id) => api.delete(`/customers/${id}`),
}

// Categories
export const categoryApi = {
  getAll: () => api.get('/categories'),
  create: (data) => api.post('/categories', data),
  update: (id, data) => api.put(`/categories/${id}`, data),
  delete: (id) => api.delete(`/categories/${id}`),
}

// Dashboard
export const dashboardApi = {
  getSummary: () => api.get('/dashboard/summary'),
}

// Reports
export const reportApi = {
  exportInvoices: (params) => api.get('/reports/export/invoices', { params, responseType: 'blob' })
    .then(res => downloadFile(res.data, `invoices-export.csv`)),
  exportInventory: () => api.get('/reports/export/inventory', { responseType: 'blob' })
    .then(res => downloadFile(res.data, `inventory-export.csv`)),
}

function downloadFile(data, filename) {
  const url = window.URL.createObjectURL(new Blob([data]))
  const a = document.createElement('a'); a.href = url
  a.download = filename; a.click()
  window.URL.revokeObjectURL(url)
}
