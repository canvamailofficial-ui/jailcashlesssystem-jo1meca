import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { Search, Filter, Download } from 'lucide-react'
import { getTransactions } from '@/lib/store'
import type { Transaction } from '@/lib/store'

export const Route = createFileRoute('/transactions')({
  component: TransactionHistory,
})

function formatCurrency(n: number) {
  return `₱${n.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const TYPE_COLORS: Record<string, string> = {
  'cash-in': 'bg-green-100 text-green-700',
  withdrawal: 'bg-red-100 text-red-700',
  purchase: 'bg-blue-100 text-blue-700',
  transfer: 'bg-purple-100 text-purple-700',
}

function TransactionHistory() {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<string>('All')
  const [selected, setSelected] = useState<Transaction | null>(null)
  const [page, setPage] = useState(1)
  const PAGE_SIZE = 20

  useEffect(() => {
    setTransactions(getTransactions())
  }, [])

  const filtered = transactions.filter((t) => {
    const matchSearch =
      t.userName.toLowerCase().includes(search.toLowerCase()) ||
      t.description.toLowerCase().includes(search.toLowerCase())
    const matchType = typeFilter === 'All' || t.type === typeFilter
    return matchSearch && matchType
  })

  const paginated = filtered.slice(0, page * PAGE_SIZE)
  const hasMore = filtered.length > paginated.length

  const totals = {
    cashIn: transactions.filter((t) => t.type === 'cash-in').reduce((s, t) => s + t.amount, 0),
    withdrawals: transactions.filter((t) => t.type === 'withdrawal').reduce((s, t) => s + t.amount, 0),
    purchases: transactions.filter((t) => t.type === 'purchase').reduce((s, t) => s + t.amount, 0),
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--bjmp-navy)' }}>Transaction History</h1>
          <p className="text-sm text-gray-500">All financial transactions in the facility</p>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="stat-card">
          <p className="text-xs text-gray-500 uppercase font-medium">Total Cash-Ins</p>
          <p className="text-xl font-bold text-green-700 mt-1">{formatCurrency(totals.cashIn)}</p>
          <p className="text-xs text-gray-400">{transactions.filter((t) => t.type === 'cash-in').length} transactions</p>
        </div>
        <div className="stat-card">
          <p className="text-xs text-gray-500 uppercase font-medium">Total Withdrawals</p>
          <p className="text-xl font-bold text-red-600 mt-1">{formatCurrency(totals.withdrawals)}</p>
          <p className="text-xs text-gray-400">{transactions.filter((t) => t.type === 'withdrawal').length} transactions</p>
        </div>
        <div className="stat-card">
          <p className="text-xs text-gray-500 uppercase font-medium">Total Purchases</p>
          <p className="text-xl font-bold text-blue-700 mt-1">{formatCurrency(totals.purchases)}</p>
          <p className="text-xs text-gray-400">{transactions.filter((t) => t.type === 'purchase').length} transactions</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bjmp-card p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input className="bjmp-input pl-9" placeholder="Search by name or description..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} />
        </div>
        <select className="bjmp-input sm:w-40" value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPage(1) }}>
          <option value="All">All Types</option>
          <option value="cash-in">Cash In</option>
          <option value="withdrawal">Withdrawal</option>
          <option value="purchase">Purchase</option>
        </select>
      </div>

      {/* Table */}
      <div className="bjmp-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="table-header">
                <th className="text-left px-4 py-3 font-semibold text-xs uppercase tracking-wide">Date/Time</th>
                <th className="text-left px-4 py-3 font-semibold text-xs uppercase tracking-wide">User</th>
                <th className="text-left px-4 py-3 font-semibold text-xs uppercase tracking-wide">Type</th>
                <th className="text-left px-4 py-3 font-semibold text-xs uppercase tracking-wide hidden md:table-cell">Description</th>
                <th className="text-right px-4 py-3 font-semibold text-xs uppercase tracking-wide">Amount</th>
                <th className="text-right px-4 py-3 font-semibold text-xs uppercase tracking-wide hidden sm:table-cell">Balance After</th>
                <th className="text-center px-4 py-3 font-semibold text-xs uppercase tracking-wide">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-10 text-gray-400">No transactions found.</td>
                </tr>
              ) : (
                paginated.map((t) => (
                  <tr key={t.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 text-gray-500 text-xs whitespace-nowrap">{formatDate(t.timestamp)}</td>
                    <td className="px-4 py-3 font-semibold text-gray-900">{t.userName}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-semibold capitalize ${TYPE_COLORS[t.type] ?? 'bg-gray-100 text-gray-700'}`}>
                        {t.type}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-600 text-xs hidden md:table-cell max-w-xs truncate">{t.description}</td>
                    <td className={`px-4 py-3 text-right font-bold ${t.type === 'cash-in' ? 'text-green-600' : 'text-red-600'}`}>
                      {t.type === 'cash-in' ? '+' : '-'}{formatCurrency(t.amount)}
                    </td>
                    <td className="px-4 py-3 text-right text-gray-600 font-medium hidden sm:table-cell">{formatCurrency(t.balanceAfter)}</td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => setSelected(t)}
                        className="text-xs text-blue-600 hover:underline font-medium"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {hasMore && (
          <div className="p-4 text-center border-t">
            <button onClick={() => setPage((p) => p + 1)} className="bjmp-btn-primary text-sm">
              Load More ({filtered.length - paginated.length} remaining)
            </button>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {selected && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold" style={{ color: 'var(--bjmp-navy)' }}>Transaction Details</h2>
              <button onClick={() => setSelected(null)}><span className="text-gray-400 text-xl">×</span></button>
            </div>
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-xs text-gray-500 uppercase font-medium mb-0.5">Transaction ID</p>
                  <p className="font-mono text-xs font-medium break-all">{selected.id}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 uppercase font-medium mb-0.5">Type</p>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-semibold capitalize ${TYPE_COLORS[selected.type] ?? ''}`}>
                    {selected.type}
                  </span>
                </div>
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase font-medium mb-0.5">Account</p>
                <p className="font-semibold">{selected.userName}</p>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <p className="text-xs text-gray-500 uppercase font-medium mb-0.5">Amount</p>
                  <p className="font-bold text-base">{formatCurrency(selected.amount)}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 uppercase font-medium mb-0.5">Before</p>
                  <p className="font-medium">{formatCurrency(selected.balanceBefore)}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 uppercase font-medium mb-0.5">After</p>
                  <p className="font-medium">{formatCurrency(selected.balanceAfter)}</p>
                </div>
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase font-medium mb-0.5">Description</p>
                <p className="text-gray-700">{selected.description}</p>
              </div>
              {selected.items && selected.items.length > 0 && (
                <div>
                  <p className="text-xs text-gray-500 uppercase font-medium mb-1">Items Purchased</p>
                  <div className="rounded-lg overflow-hidden border border-gray-200">
                    <table className="w-full text-xs">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="text-left px-3 py-2 font-medium text-gray-600">Product</th>
                          <th className="text-center px-3 py-2 font-medium text-gray-600">Qty</th>
                          <th className="text-right px-3 py-2 font-medium text-gray-600">Price</th>
                          <th className="text-right px-3 py-2 font-medium text-gray-600">Subtotal</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selected.items.map((item, i) => (
                          <tr key={i} className="border-t border-gray-100">
                            <td className="px-3 py-2">{item.productName}</td>
                            <td className="px-3 py-2 text-center">{item.quantity}</td>
                            <td className="px-3 py-2 text-right">{formatCurrency(item.price)}</td>
                            <td className="px-3 py-2 text-right font-semibold">{formatCurrency(item.price * item.quantity)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
              <div>
                <p className="text-xs text-gray-500 uppercase font-medium mb-0.5">Date/Time</p>
                <p className="text-gray-700">{formatDate(selected.timestamp)}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase font-medium mb-0.5">Processed By</p>
                <p className="text-gray-700">{selected.processedBy}</p>
              </div>
            </div>
            <button className="bjmp-btn-primary w-full mt-4" onClick={() => setSelected(null)}>Close</button>
          </div>
        </div>
      )}
    </div>
  )
}
