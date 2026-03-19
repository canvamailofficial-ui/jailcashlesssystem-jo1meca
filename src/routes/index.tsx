import { createFileRoute, Link } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import {
  Users,
  ShieldCheck,
  Wallet,
  TrendingUp,
  ArrowDownToLine,
  ShoppingCart,
  History,
  RefreshCw,
} from 'lucide-react'
import { getFacilityStats, getTransactions, getUsers } from '@/lib/store'
import type { Transaction, BJMPUser } from '@/lib/store'

export const Route = createFileRoute('/')({
  component: Dashboard,
})

function formatCurrency(amount: number) {
  return `₱${amount.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleString('en-PH', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function txnBadge(type: Transaction['type']) {
  const map: Record<string, string> = {
    'cash-in': 'bg-green-100 text-green-700',
    withdrawal: 'bg-red-100 text-red-700',
    purchase: 'bg-blue-100 text-blue-700',
    transfer: 'bg-purple-100 text-purple-700',
  }
  return map[type] ?? 'bg-gray-100 text-gray-700'
}

function Dashboard() {
  const [stats, setStats] = useState(getFacilityStats())
  const [recentTxns, setRecentTxns] = useState<Transaction[]>([])
  const [topBalances, setTopBalances] = useState<BJMPUser[]>([])

  function refresh() {
    setStats(getFacilityStats())
    setRecentTxns(getTransactions().slice(0, 8))
    const users = getUsers()
      .filter((u) => u.role === 'pdl')
      .sort((a, b) => b.balance - a.balance)
      .slice(0, 5)
    setTopBalances(users)
  }

  useEffect(() => {
    refresh()
  }, [])

  const statCards = [
    {
      label: 'Total PDLs',
      value: stats.totalPDLs,
      sub: `${stats.activePDLs} active`,
      icon: Users,
      color: 'bg-blue-600',
    },
    {
      label: 'Jail Officers',
      value: stats.totalOfficers,
      sub: 'registered',
      icon: ShieldCheck,
      color: 'bg-emerald-600',
    },
    {
      label: 'Facility Liquidity',
      value: formatCurrency(stats.totalLiquidity),
      sub: 'total digital balance',
      icon: Wallet,
      color: 'bg-amber-500',
    },
    {
      label: "Today's Cash-In",
      value: formatCurrency(stats.todayCashIn),
      sub: 'deposited today',
      icon: ArrowDownToLine,
      color: 'bg-violet-600',
    },
    {
      label: "Today's Sales",
      value: formatCurrency(stats.todayPurchases),
      sub: 'purchases today',
      icon: ShoppingCart,
      color: 'bg-rose-500',
    },
    {
      label: 'Total Transactions',
      value: stats.totalTransactions,
      sub: 'all time',
      icon: TrendingUp,
      color: 'bg-teal-600',
    },
  ]

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--bjmp-navy)' }}>
            Admin Dashboard
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Facility-wide overview and real-time monitoring
          </p>
        </div>
        <button
          onClick={refresh}
          className="bjmp-btn-primary flex items-center gap-2 text-sm"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {statCards.map((card) => (
          <div key={card.label} className="stat-card flex items-center gap-4">
            <div className={`${card.color} p-3 rounded-lg flex-shrink-0`}>
              <card.icon className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-gray-500 uppercase tracking-wide font-medium">
                {card.label}
              </p>
              <p className="text-xl font-bold text-gray-900 truncate">{card.value}</p>
              <p className="text-xs text-gray-400">{card.sub}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Transactions */}
        <div className="lg:col-span-2 bjmp-card p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-gray-800 flex items-center gap-2">
              <History className="w-4 h-4" />
              Recent Transactions
            </h2>
            <Link
              to="/transactions"
              className="text-xs font-medium"
              style={{ color: 'var(--bjmp-navy)' }}
            >
              View All →
            </Link>
          </div>
          {recentTxns.length === 0 ? (
            <p className="text-gray-400 text-sm py-6 text-center">No transactions yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100">
                    <th className="text-left py-2 pr-3 text-xs text-gray-500 font-medium">PDL/User</th>
                    <th className="text-left py-2 pr-3 text-xs text-gray-500 font-medium">Type</th>
                    <th className="text-right py-2 pr-3 text-xs text-gray-500 font-medium">Amount</th>
                    <th className="text-right py-2 text-xs text-gray-500 font-medium">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {recentTxns.map((txn) => (
                    <tr key={txn.id} className="border-b border-gray-50 hover:bg-gray-50">
                      <td className="py-2 pr-3 font-medium text-gray-800 max-w-[140px] truncate">
                        {txn.userName}
                      </td>
                      <td className="py-2 pr-3">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-semibold capitalize ${txnBadge(txn.type)}`}>
                          {txn.type}
                        </span>
                      </td>
                      <td className={`py-2 pr-3 text-right font-semibold ${txn.type === 'cash-in' ? 'text-green-600' : 'text-red-600'}`}>
                        {txn.type === 'cash-in' ? '+' : '-'}{formatCurrency(txn.amount)}
                      </td>
                      <td className="py-2 text-right text-gray-400 text-xs whitespace-nowrap">
                        {formatDate(txn.timestamp)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Top Balances */}
        <div className="bjmp-card p-4">
          <h2 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
            <Wallet className="w-4 h-4" />
            Top PDL Balances
          </h2>
          {topBalances.length === 0 ? (
            <p className="text-gray-400 text-sm py-6 text-center">No PDLs registered.</p>
          ) : (
            <div className="space-y-3">
              {topBalances.map((u, i) => (
                <div key={u.id} className="flex items-center gap-3">
                  <div
                    className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
                    style={{
                      backgroundColor: i === 0 ? 'var(--bjmp-gold)' : 'var(--bjmp-bg)',
                      color: i === 0 ? 'var(--bjmp-navy-dark)' : '#64748b',
                    }}
                  >
                    {i + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate">{u.name}</p>
                    <p className="text-xs text-gray-400">{u.idNumber}</p>
                  </div>
                  <div className="text-sm font-bold text-right" style={{ color: 'var(--bjmp-navy)' }}>
                    {formatCurrency(u.balance)}
                  </div>
                </div>
              ))}
            </div>
          )}
          <Link
            to="/pdl"
            className="block mt-4 text-center text-xs font-medium py-2 rounded-lg border-2"
            style={{ borderColor: 'var(--bjmp-navy)', color: 'var(--bjmp-navy)' }}
          >
            Manage PDLs
          </Link>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bjmp-card p-4">
        <h2 className="font-bold text-gray-800 mb-3">Quick Actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Link to="/pdl" className="flex flex-col items-center gap-2 p-4 rounded-lg hover:bg-gray-50 border border-gray-100 transition-colors text-center">
            <Users className="w-6 h-6 text-blue-600" />
            <span className="text-xs font-medium text-gray-700">Register PDL</span>
          </Link>
          <Link to="/pos" className="flex flex-col items-center gap-2 p-4 rounded-lg hover:bg-gray-50 border border-gray-100 transition-colors text-center">
            <ShoppingCart className="w-6 h-6 text-emerald-600" />
            <span className="text-xs font-medium text-gray-700">Point of Sale</span>
          </Link>
          <Link to="/scanner" className="flex flex-col items-center gap-2 p-4 rounded-lg hover:bg-gray-50 border border-gray-100 transition-colors text-center">
            <History className="w-6 h-6" style={{ color: 'var(--bjmp-gold-dark)' }} />
            <span className="text-xs font-medium text-gray-700">QR Scanner</span>
          </Link>
          <Link to="/products" className="flex flex-col items-center gap-2 p-4 rounded-lg hover:bg-gray-50 border border-gray-100 transition-colors text-center">
            <ShoppingCart className="w-6 h-6 text-violet-600" />
            <span className="text-xs font-medium text-gray-700">Manage Products</span>
          </Link>
        </div>
      </div>
    </div>
  )
}
