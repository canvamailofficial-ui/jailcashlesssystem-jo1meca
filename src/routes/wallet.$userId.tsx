import { createFileRoute, Link } from '@tanstack/react-router'
import { useState, useEffect, useRef } from 'react'
import { ArrowLeft, ArrowDownToLine, ArrowUpFromLine, QrCode, X } from 'lucide-react'
import { getUserById, getUserTransactions, cashIn, withdrawal } from '@/lib/store'
import type { BJMPUser, Transaction } from '@/lib/store'

export const Route = createFileRoute('/wallet/$userId')({
  component: WalletPage,
})

function formatCurrency(n: number) {
  return `₱${n.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleString('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const TYPE_COLORS: Record<string, string> = {
  'cash-in': 'text-green-600',
  withdrawal: 'text-red-600',
  purchase: 'text-red-600',
  transfer: 'text-purple-600',
}

function QRCodeDisplay({ userId, userName }: { userId: string; userName: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [generated, setGenerated] = useState(false)

  useEffect(() => {
    const data = JSON.stringify({ type: 'bjmp-wallet', userId, userName })
    import('qrcode').then((QRCode) => {
      QRCode.toCanvas(canvasRef.current, data, {
        width: 220,
        margin: 2,
        color: { dark: '#0d2b54', light: '#ffffff' },
      }, (err) => {
        if (!err) setGenerated(true)
      })
    })
  }, [userId, userName])

  return (
    <div className="flex flex-col items-center">
      <canvas
        ref={canvasRef}
        className={`rounded-lg shadow ${generated ? '' : 'opacity-0'}`}
        style={{ maxWidth: '100%' }}
      />
      {!generated && (
        <div className="w-[220px] h-[220px] bg-gray-100 rounded-lg animate-pulse flex items-center justify-center">
          <QrCode className="w-10 h-10 text-gray-300" />
        </div>
      )}
    </div>
  )
}

type ModalType = 'cashin' | 'withdraw' | null

function WalletPage() {
  const { userId } = Route.useParams()
  const [user, setUser] = useState<BJMPUser | null>(null)
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [modal, setModal] = useState<ModalType>(null)
  const [amount, setAmount] = useState('')
  const [error, setError] = useState('')
  const [showQR, setShowQR] = useState(false)

  function load() {
    const u = getUserById(userId)
    setUser(u ?? null)
    setTransactions(getUserTransactions(userId))
  }

  useEffect(() => { load() }, [userId])

  function handleCashIn() {
    const n = parseFloat(amount)
    if (!n || n <= 0) { setError('Enter a valid amount.'); return }
    cashIn(userId, n, 'System Administrator')
    setModal(null)
    setAmount('')
    load()
  }

  function handleWithdraw() {
    const n = parseFloat(amount)
    if (!n || n <= 0) { setError('Enter a valid amount.'); return }
    if (!user || user.balance < n) { setError('Insufficient balance.'); return }
    withdrawal(userId, n, 'System Administrator')
    setModal(null)
    setAmount('')
    load()
  }

  if (!user) {
    return (
      <div className="text-center py-20">
        <p className="text-gray-400">User not found.</p>
        <Link to="/" className="bjmp-btn-primary inline-block mt-4 text-sm">Back to Dashboard</Link>
      </div>
    )
  }

  const roleBadge: Record<string, string> = {
    pdl: 'bjmp-badge-pdl',
    officer: 'bjmp-badge-officer',
    admin: 'bjmp-badge-admin',
  }

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      {/* Back Button */}
      <Link
        to={user.role === 'officer' ? '/officers' : '/pdl'}
        className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to {user.role === 'officer' ? 'Officers' : 'PDL Management'}
      </Link>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Profile Card */}
        <div className="bjmp-card p-6 flex flex-col items-center text-center">
          <div
            className="w-20 h-20 rounded-full flex items-center justify-center text-2xl font-bold mb-3"
            style={{ backgroundColor: 'var(--bjmp-navy)', color: 'var(--bjmp-gold)' }}
          >
            {user.name.charAt(0).toUpperCase()}
          </div>
          <h2 className="font-bold text-lg text-gray-900 leading-tight">{user.name}</h2>
          <p className="text-sm text-gray-500 font-mono mb-2">{user.idNumber}</p>
          <span className={roleBadge[user.role] ?? 'bjmp-badge-admin'}>
            {user.role.toUpperCase()}
          </span>

          {user.cellBlock && (
            <div className="mt-3 text-sm text-gray-600">
              <span className="font-medium">Cell Block:</span> {user.cellBlock}
            </div>
          )}
          {user.offense && (
            <div className="mt-1 text-xs text-gray-500">Offense: {user.offense}</div>
          )}
          {user.rank && (
            <div className="mt-1 text-sm text-gray-600">Rank: {user.rank}</div>
          )}

          {/* Balance */}
          <div className="mt-4 w-full rounded-xl p-4" style={{ background: 'linear-gradient(135deg, var(--bjmp-navy-dark), var(--bjmp-navy))' }}>
            <p className="text-xs text-gray-300 uppercase tracking-wider mb-1">Digital Wallet Balance</p>
            <p className="text-3xl font-bold" style={{ color: 'var(--bjmp-gold)' }}>
              {formatCurrency(user.balance)}
            </p>
          </div>

          {/* Actions */}
          <div className="grid grid-cols-2 gap-2 mt-4 w-full">
            <button
              onClick={() => { setModal('cashin'); setAmount(''); setError('') }}
              className="flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-bold text-white bg-green-600 hover:bg-green-700"
            >
              <ArrowDownToLine className="w-4 h-4" />
              Cash In
            </button>
            <button
              onClick={() => { setModal('withdraw'); setAmount(''); setError('') }}
              className="flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-bold text-white bg-red-600 hover:bg-red-700"
            >
              <ArrowUpFromLine className="w-4 h-4" />
              Withdraw
            </button>
          </div>

          <button
            onClick={() => setShowQR(true)}
            className="bjmp-btn-primary w-full mt-2 flex items-center justify-center gap-2 text-sm"
          >
            <QrCode className="w-4 h-4" />
            Show QR Code
          </button>
        </div>

        {/* Transaction History */}
        <div className="md:col-span-2 bjmp-card p-4">
          <h3 className="font-bold text-gray-800 mb-3">Transaction History</h3>
          {transactions.length === 0 ? (
            <p className="text-gray-400 text-sm text-center py-10">No transactions yet.</p>
          ) : (
            <div className="space-y-2 max-h-[500px] overflow-y-auto">
              {transactions.map((t) => (
                <div key={t.id} className="flex items-start gap-3 p-3 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors">
                  <div
                    className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${t.type === 'cash-in' ? 'bg-green-500' : 'bg-red-500'}`}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 capitalize">{t.type}</p>
                    <p className="text-xs text-gray-500 truncate">{t.description}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{formatDate(t.timestamp)}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className={`font-bold text-sm ${TYPE_COLORS[t.type] ?? 'text-gray-700'}`}>
                      {t.type === 'cash-in' ? '+' : '-'}{formatCurrency(t.amount)}
                    </p>
                    <p className="text-xs text-gray-400">{formatCurrency(t.balanceAfter)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* QR Code Modal */}
      {showQR && (
        <div className="modal-overlay">
          <div className="modal-content text-center">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold" style={{ color: 'var(--bjmp-navy)' }}>Digital Wallet QR Code</h2>
              <button onClick={() => setShowQR(false)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <p className="text-sm text-gray-600 mb-4">
              Scan this QR code to access <strong>{user.name}</strong>'s wallet
            </p>
            <div className="flex justify-center mb-4">
              <QRCodeDisplay userId={user.id} userName={user.name} />
            </div>
            <div className="rounded-lg p-3 mb-4" style={{ backgroundColor: 'var(--bjmp-bg)' }}>
              <p className="text-xs text-gray-500 font-mono break-all">{user.idNumber}</p>
              <p className="text-lg font-bold mt-1" style={{ color: 'var(--bjmp-navy)' }}>{formatCurrency(user.balance)}</p>
            </div>
            <button className="bjmp-btn-primary w-full" onClick={() => setShowQR(false)}>Close</button>
          </div>
        </div>
      )}

      {/* Cash In Modal */}
      {modal === 'cashin' && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-green-700">Cash In — {user.name}</h2>
              <button onClick={() => setModal(null)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <p className="text-sm text-gray-500 mb-3">Current Balance: <strong>{formatCurrency(user.balance)}</strong></p>
            {error && <p className="text-red-500 text-sm mb-3 bg-red-50 p-2 rounded">{error}</p>}
            <label className="block text-xs font-semibold text-gray-600 mb-1">Amount (₱)</label>
            <input className="bjmp-input text-lg font-bold" type="number" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" />
            <div className="flex gap-3 mt-4">
              <button className="flex-1 bg-green-600 hover:bg-green-700 text-white rounded py-2 font-bold text-sm" onClick={handleCashIn}>Confirm Cash In</button>
              <button className="flex-1 border border-gray-300 rounded py-2 text-sm text-gray-600" onClick={() => setModal(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Withdraw Modal */}
      {modal === 'withdraw' && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-red-700">Withdrawal — {user.name}</h2>
              <button onClick={() => setModal(null)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <p className="text-sm text-gray-500 mb-3">Current Balance: <strong>{formatCurrency(user.balance)}</strong></p>
            {error && <p className="text-red-500 text-sm mb-3 bg-red-50 p-2 rounded">{error}</p>}
            <label className="block text-xs font-semibold text-gray-600 mb-1">Amount (₱)</label>
            <input className="bjmp-input text-lg font-bold" type="number" min="1" max={user.balance} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" />
            <div className="flex gap-3 mt-4">
              <button className="flex-1 bg-red-600 hover:bg-red-700 text-white rounded py-2 font-bold text-sm" onClick={handleWithdraw}>Confirm Withdrawal</button>
              <button className="flex-1 border border-gray-300 rounded py-2 text-sm text-gray-600" onClick={() => setModal(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
