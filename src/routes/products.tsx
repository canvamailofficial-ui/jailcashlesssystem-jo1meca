import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { Plus, Search, Pencil, Trash2, X, Package } from 'lucide-react'
import { getProducts, createProduct, saveProduct, deleteProduct } from '@/lib/store'
import type { Product } from '@/lib/store'

export const Route = createFileRoute('/products')({
  component: ProductInventory,
})

const CATEGORIES = ['Food', 'Beverage', 'Hygiene', 'Supplies', 'Clothing', 'Medicine', 'Other']

function formatCurrency(n: number) {
  return `₱${n.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`
}

function ProductInventory() {
  const [products, setProducts] = useState<Product[]>([])
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    name: '',
    category: 'Food',
    price: '',
    stock: '',
    description: '',
  })

  function load() { setProducts(getProducts()) }
  useEffect(() => { load() }, [])

  const allCategories = ['All', ...CATEGORIES]
  const filtered = products.filter((p) => {
    const matchSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.category.toLowerCase().includes(search.toLowerCase())
    const matchCat = category === 'All' || p.category === category
    return matchSearch && matchCat
  })

  function openAdd() {
    setEditing(null)
    setForm({ name: '', category: 'Food', price: '', stock: '', description: '' })
    setError('')
    setShowModal(true)
  }

  function openEdit(p: Product) {
    setEditing(p)
    setForm({
      name: p.name,
      category: p.category,
      price: p.price.toString(),
      stock: p.stock.toString(),
      description: p.description ?? '',
    })
    setError('')
    setShowModal(true)
  }

  function handleSave() {
    if (!form.name.trim()) { setError('Product name is required.'); return }
    const price = parseFloat(form.price)
    const stock = parseInt(form.stock)
    if (isNaN(price) || price < 0) { setError('Enter a valid price.'); return }
    if (isNaN(stock) || stock < 0) { setError('Enter a valid stock quantity.'); return }

    if (editing) {
      saveProduct({ ...editing, name: form.name.trim(), category: form.category, price, stock, description: form.description.trim() || undefined })
    } else {
      createProduct({ name: form.name.trim(), category: form.category, price, stock, description: form.description.trim() || undefined, isActive: true })
    }
    setShowModal(false)
    load()
  }

  function handleDelete(p: Product) {
    if (confirm(`Delete "${p.name}"? This cannot be undone.`)) {
      deleteProduct(p.id)
      load()
    }
  }

  function adjustStock(p: Product, delta: number) {
    const newStock = Math.max(0, p.stock + delta)
    saveProduct({ ...p, stock: newStock })
    load()
  }

  const totalValue = filtered.reduce((sum, p) => sum + p.price * p.stock, 0)

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--bjmp-navy)' }}>Product Inventory</h1>
          <p className="text-sm text-gray-500">Manage goods available at the jail canteen</p>
        </div>
        <button onClick={openAdd} className="bjmp-btn-primary flex items-center gap-2 text-sm">
          <Plus className="w-4 h-4" />
          Add Product
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="stat-card">
          <p className="text-xs text-gray-500 uppercase tracking-wide font-medium">Total Products</p>
          <p className="text-2xl font-bold mt-1" style={{ color: 'var(--bjmp-navy)' }}>{products.length}</p>
        </div>
        <div className="stat-card">
          <p className="text-xs text-gray-500 uppercase tracking-wide font-medium">Low Stock Items</p>
          <p className="text-2xl font-bold mt-1 text-amber-600">{products.filter((p) => p.stock < 10).length}</p>
        </div>
        <div className="stat-card">
          <p className="text-xs text-gray-500 uppercase tracking-wide font-medium">Inventory Value</p>
          <p className="text-2xl font-bold mt-1 text-green-700">{formatCurrency(products.reduce((s, p) => s + p.price * p.stock, 0))}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bjmp-card p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input className="bjmp-input pl-9" placeholder="Search products..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="bjmp-input sm:w-40" value={category} onChange={(e) => setCategory(e.target.value)}>
            {allCategories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filtered.length === 0 ? (
          <div className="col-span-full text-center py-10 text-gray-400 bjmp-card p-8">
            <Package className="w-10 h-10 mx-auto mb-2 text-gray-300" />
            No products found.
          </div>
        ) : (
          filtered.map((p) => (
            <div key={p.id} className="bjmp-card p-4 flex flex-col">
              <div className="flex items-start justify-between mb-2">
                <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-blue-100 text-blue-700">{p.category}</span>
                <div className="flex gap-1">
                  <button onClick={() => openEdit(p)} className="p-1 rounded text-amber-600 hover:bg-amber-50">
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => handleDelete(p)} className="p-1 rounded text-red-500 hover:bg-red-50">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <h3 className="font-bold text-gray-900 mb-1">{p.name}</h3>
              {p.description && <p className="text-xs text-gray-500 mb-2">{p.description}</p>}
              <div className="mt-auto">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xl font-bold" style={{ color: 'var(--bjmp-navy)' }}>{formatCurrency(p.price)}</span>
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${p.stock < 10 ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                    {p.stock} in stock
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => adjustStock(p, -1)}
                    className="w-7 h-7 rounded border border-gray-300 text-gray-600 hover:bg-gray-100 font-bold text-sm flex items-center justify-center"
                    disabled={p.stock === 0}
                  >
                    −
                  </button>
                  <span className="flex-1 text-center text-sm font-medium">{p.stock}</span>
                  <button
                    onClick={() => adjustStock(p, 1)}
                    className="w-7 h-7 rounded border border-gray-300 text-gray-600 hover:bg-gray-100 font-bold text-sm flex items-center justify-center"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold" style={{ color: 'var(--bjmp-navy)' }}>
                {editing ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button onClick={() => setShowModal(false)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            {error && <p className="text-red-500 text-sm mb-3 bg-red-50 p-2 rounded">{error}</p>}
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Product Name *</label>
                <input className="bjmp-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Rice (1kg)" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Category</label>
                  <select className="bjmp-input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Price (₱) *</label>
                  <input className="bjmp-input" type="number" min="0" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="0.00" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Initial Stock *</label>
                <input className="bjmp-input" type="number" min="0" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} placeholder="0" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Description</label>
                <input className="bjmp-input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Optional description" />
              </div>
            </div>
            <div className="flex gap-3 mt-5">
              <button className="bjmp-btn-primary flex-1" onClick={handleSave}>
                {editing ? 'Save Changes' : 'Add Product'}
              </button>
              <button className="flex-1 border border-gray-300 rounded py-2 text-sm font-medium text-gray-600" onClick={() => setShowModal(false)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
