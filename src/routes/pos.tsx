import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { Search, Plus, Minus, Trash2, ShoppingCart, CheckCircle, X, ScanLine } from 'lucide-react'
import { getProducts, getUsers, purchaseItems } from '@/lib/store'
import type { Product, BJMPUser, TransactionItem } from '@/lib/store'

export const Route = createFileRoute('/pos')({
  component: PointOfSale,
})

function formatCurrency(n: number) {
  return `₱${n.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`
}

interface CartItem extends TransactionItem {
  maxStock: number
}

function PointOfSale() {
  const [products, setProducts] = useState<Product[]>([])
  const [pdls, setPdls] = useState<BJMPUser[]>([])
  const [cart, setCart] = useState<CartItem[]>([])
  const [selectedUser, setSelectedUser] = useState<BJMPUser | null>(null)
  const [search, setSearch] = useState('')
  const [userSearch, setUserSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [lastTxn, setLastTxn] = useState<{ name: string; amount: number; balance: number } | null>(null)

  function load() {
    setProducts(getProducts().filter((p) => p.isActive && p.stock > 0))
    setPdls(getUsers().filter((u) => u.role === 'pdl' && u.isActive))
  }

  useEffect(() => { load() }, [])

  const categories = ['All', ...Array.from(new Set(products.map((p) => p.category)))]
  const filteredProducts = products.filter((p) => {
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase())
    const matchCat = category === 'All' || p.category === category
    return matchSearch && matchCat
  })

  const filteredPDLs = pdls.filter((u) =>
    u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
    u.idNumber.toLowerCase().includes(userSearch.toLowerCase()),
  )

  const total = cart.reduce((sum, i) => sum + i.price * i.quantity, 0)

  function addToCart(product: Product) {
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id)
      if (existing) {
        if (existing.quantity >= existing.maxStock) return prev
        return prev.map((i) =>
          i.productId === product.id ? { ...i, quantity: i.quantity + 1 } : i,
        )
      }
      return [
        ...prev,
        {
          productId: product.id,
          productName: product.name,
          quantity: 1,
          price: product.price,
          maxStock: product.stock,
        },
      ]
    })
  }

  function updateQty(productId: string, qty: number) {
    if (qty <= 0) {
      setCart((prev) => prev.filter((i) => i.productId !== productId))
    } else {
      setCart((prev) =>
        prev.map((i) =>
          i.productId === productId
            ? { ...i, quantity: Math.min(qty, i.maxStock) }
            : i,
        ),
      )
    }
  }

  function handleCheckout() {
    setError('')
    if (!selectedUser) { setError('Please select a PDL account.'); return }
    if (cart.length === 0) { setError('Cart is empty.'); return }
    if (selectedUser.balance < total) {
      setError(`Insufficient balance. Current balance: ${formatCurrency(selectedUser.balance)}`)
      return
    }
    const result = purchaseItems(selectedUser.id, cart, 'System Administrator')
    if (!result) { setError('Transaction failed. Please try again.'); return }

    setLastTxn({ name: selectedUser.name, amount: total, balance: result.balanceAfter })
    setCart([])
    setSelectedUser(null)
    setSuccess(true)
    load()
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: 'var(--bjmp-navy)' }}>Point of Sale</h1>
        <p className="text-sm text-gray-500">Process purchases for PDLs</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left: Product Catalog */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bjmp-card p-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input className="bjmp-input pl-9" placeholder="Search products..." value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
              <select className="bjmp-input sm:w-36" value={category} onChange={(e) => setCategory(e.target.value)}>
                {categories.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {filteredProducts.map((p) => {
              const inCart = cart.find((i) => i.productId === p.id)
              return (
                <button
                  key={p.id}
                  onClick={() => addToCart(p)}
                  className={`bjmp-card p-3 text-left hover:shadow-md transition-all cursor-pointer ${inCart ? 'ring-2' : ''}`}
                  style={inCart ? { ringColor: 'var(--bjmp-navy)' } : {}}
                >
                  <div className="text-xs text-gray-400 mb-1">{p.category}</div>
                  <div className="font-semibold text-gray-900 text-sm mb-1 leading-tight">{p.name}</div>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm" style={{ color: 'var(--bjmp-navy)' }}>{formatCurrency(p.price)}</span>
                    <span className={`text-xs ${p.stock < 5 ? 'text-red-500' : 'text-gray-400'}`}>
                      {p.stock} left
                    </span>
                  </div>
                  {inCart && (
                    <div className="mt-1 text-xs font-bold text-center py-0.5 rounded" style={{ backgroundColor: 'var(--bjmp-gold)', color: 'var(--bjmp-navy-dark)' }}>
                      ×{inCart.quantity} in cart
                    </div>
                  )}
                </button>
              )
            })}
          </div>
        </div>

        {/* Right: Cart + Checkout */}
        <div className="space-y-4">
          {/* Select PDL */}
          <div className="bjmp-card p-4">
            <h3 className="font-bold text-sm mb-2" style={{ color: 'var(--bjmp-navy)' }}>
              Select PDL Account
            </h3>
            {selectedUser ? (
              <div className="flex items-center justify-between p-2 rounded-lg" style={{ backgroundColor: 'var(--bjmp-bg)' }}>
                <div>
                  <p className="font-semibold text-sm">{selectedUser.name}</p>
                  <p className="text-xs text-gray-500">{selectedUser.idNumber}</p>
                  <p className="text-sm font-bold" style={{ color: 'var(--bjmp-navy)' }}>
                    Balance: {formatCurrency(selectedUser.balance)}
                  </p>
                </div>
                <button onClick={() => setSelectedUser(null)} className="text-gray-400 hover:text-red-500">
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div>
                <div className="relative mb-2">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                  <input className="bjmp-input pl-8 text-sm" placeholder="Search PDL..." value={userSearch} onChange={(e) => setUserSearch(e.target.value)} />
                </div>
                <div className="max-h-40 overflow-y-auto space-y-1">
                  {filteredPDLs.slice(0, 10).map((u) => (
                    <button
                      key={u.id}
                      onClick={() => { setSelectedUser(u); setUserSearch('') }}
                      className="w-full text-left p-2 hover:bg-blue-50 rounded text-sm"
                    >
                      <span className="font-medium">{u.name}</span>
                      <span className="text-gray-400 text-xs ml-2">{u.idNumber}</span>
                      <span className="float-right font-bold text-xs" style={{ color: 'var(--bjmp-navy)' }}>
                        {formatCurrency(u.balance)}
                      </span>
                    </button>
                  ))}
                  {filteredPDLs.length === 0 && <p className="text-gray-400 text-xs text-center py-2">No PDLs found</p>}
                </div>
              </div>
            )}
          </div>

          {/* Cart */}
          <div className="bjmp-card p-4">
            <h3 className="font-bold text-sm mb-3 flex items-center gap-2" style={{ color: 'var(--bjmp-navy)' }}>
              <ShoppingCart className="w-4 h-4" />
              Cart ({cart.length} items)
            </h3>
            {cart.length === 0 ? (
              <p className="text-gray-400 text-sm text-center py-4">Add items from the catalog</p>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto mb-3">
                {cart.map((item) => (
                  <div key={item.productId} className="flex items-center gap-2 text-sm">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{item.productName}</p>
                      <p className="text-xs text-gray-500">{formatCurrency(item.price)} each</p>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <button onClick={() => updateQty(item.productId, item.quantity - 1)} className="w-5 h-5 rounded border text-gray-500 hover:bg-gray-100 flex items-center justify-center text-xs">−</button>
                      <span className="w-5 text-center font-bold">{item.quantity}</span>
                      <button onClick={() => updateQty(item.productId, item.quantity + 1)} className="w-5 h-5 rounded border text-gray-500 hover:bg-gray-100 flex items-center justify-center text-xs" disabled={item.quantity >= item.maxStock}>+</button>
                      <button onClick={() => updateQty(item.productId, 0)} className="w-5 h-5 rounded text-red-400 hover:bg-red-50 flex items-center justify-center">
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                    <span className="font-bold text-xs w-14 text-right">{formatCurrency(item.price * item.quantity)}</span>
                  </div>
                ))}
              </div>
            )}
            <div className="border-t pt-3">
              <div className="flex justify-between items-center mb-1">
                <span className="font-semibold text-sm">Total</span>
                <span className="font-bold text-lg" style={{ color: 'var(--bjmp-navy)' }}>{formatCurrency(total)}</span>
              </div>
              {selectedUser && (
                <div className="flex justify-between items-center text-xs text-gray-500 mb-3">
                  <span>Balance after</span>
                  <span className={`font-semibold ${selectedUser.balance - total < 0 ? 'text-red-600' : 'text-green-600'}`}>
                    {formatCurrency(Math.max(0, selectedUser.balance - total))}
                  </span>
                </div>
              )}
              {error && <p className="text-red-500 text-xs mb-2 bg-red-50 p-2 rounded">{error}</p>}
              <button
                onClick={handleCheckout}
                className="bjmp-btn-gold w-full text-sm font-bold py-3"
                disabled={cart.length === 0 || !selectedUser}
              >
                Process Payment
              </button>
              <button
                onClick={() => setCart([])}
                className="w-full mt-2 text-xs text-gray-500 hover:text-red-500 py-1"
              >
                Clear Cart
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Success Modal */}
      {success && lastTxn && (
        <div className="modal-overlay">
          <div className="modal-content text-center">
            <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-3" />
            <h2 className="text-xl font-bold text-gray-900 mb-1">Payment Successful!</h2>
            <p className="text-gray-600 mb-4">Transaction completed for <strong>{lastTxn.name}</strong></p>
            <div className="rounded-lg p-4 mb-4" style={{ backgroundColor: 'var(--bjmp-bg)' }}>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-gray-500">Amount Paid</span>
                <span className="font-bold text-red-600">{formatCurrency(lastTxn.amount)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Remaining Balance</span>
                <span className="font-bold text-green-600">{formatCurrency(lastTxn.balance)}</span>
              </div>
            </div>
            <button
              className="bjmp-btn-primary w-full"
              onClick={() => { setSuccess(false); setLastTxn(null) }}
            >
              New Transaction
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
