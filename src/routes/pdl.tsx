import { createFileRoute, Link } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { Plus, Search, Eye, Trash2, UserPlus, X, Pencil } from 'lucide-react'
import { getUsers, createUser, saveUser, deleteUser, cashIn, withdrawal } from '@/lib/store'
import type { BJMPUser } from '@/lib/store'

export const Route = createFileRoute('/pdl')({
  component: PDLManagement,
})

function formatCurrency(n: number) {
  return `₱${n.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`
}

type ModalType = 'add' | 'edit' | 'cashin' | 'withdraw' | null

function PDLManagement() {
  const [pdls, setPdls] = useState<BJMPUser[]>([])
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState<ModalType>(null)
  const [selected, setSelected] = useState<BJMPUser | null>(null)
  const [amount, setAmount] = useState('')
  const [error, setError] = useState('')

  const [form, setForm] = useState({
    name: '',
    idNumber: '',
    cellBlock: '',
    offense: '',
    age: '',
  })

  function load() {
    setPdls(getUsers().filter((u) => u.role === 'pdl'))
  }

  useEffect(() => { load() }, [])

  const filtered = pdls.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.idNumber.toLowerCase().includes(search.toLowerCase()) ||
      (p.cellBlock ?? '').toLowerCase().includes(search.toLowerCase()),
  )

  function openAdd() {
    setForm({ name: '', idNumber: '', cellBlock: '', offense: '', age: '' })
    setError('')
    setModal('add')
  }

  function openEdit(u: BJMPUser) {
    setSelected(u)
    setForm({
      name: u.name,
      idNumber: u.idNumber,
      cellBlock: u.cellBlock ?? '',
      offense: u.offense ?? '',
      age: u.age?.toString() ?? '',
    })
    setError('')
    setModal('edit')
  }

  function openCashIn(u: BJMPUser) {
    setSelected(u)
    setAmount('')
    setError('')
    setModal('cashin')
  }

  function openWithdraw(u: BJMPUser) {
    setSelected(u)
    setAmount('')
    setError('')
    setModal('withdraw')
  }

  function handleSave() {
    if (!form.name.trim() || !form.idNumber.trim()) {
      setError('Name and ID Number are required.')
      return
    }
    if (modal === 'add') {
      createUser({
        role: 'pdl',
        name: form.name.trim(),
        idNumber: form.idNumber.trim(),
        cellBlock: form.cellBlock.trim() || undefined,
        offense: form.offense.trim() || undefined,
        age: form.age ? parseInt(form.age) : undefined,
        balance: 0,
        isActive: true,
      })
    } else if (modal === 'edit' && selected) {
      saveUser({
        ...selected,
        name: form.name.trim(),
        idNumber: form.idNumber.trim(),
        cellBlock: form.cellBlock.trim() || undefined,
        offense: form.offense.trim() || undefined,
        age: form.age ? parseInt(form.age) : undefined,
      })
    }
    setModal(null)
    load()
  }

  function handleCashIn() {
    const n = parseFloat(amount)
    if (!n || n <= 0) { setError('Enter a valid amount.'); return }
    if (!selected) return
    cashIn(selected.id, n, 'System Administrator')
    setModal(null)
    load()
  }

  function handleWithdraw() {
    const n = parseFloat(amount)
    if (!n || n <= 0) { setError('Enter a valid amount.'); return }
    if (!selected) return
    const result = withdrawal(selected.id, n, 'System Administrator')
    if (!result) { setError('Insufficient balance.'); return }
    setModal(null)
    load()
  }

  function handleDelete(u: BJMPUser) {
    if (confirm(`Delete PDL record for ${u.name}? This cannot be undone.`)) {
      deleteUser(u.id)
      load()
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--bjmp-navy)' }}>
            PDL Management
          </h1>
          <p className="text-sm text-gray-500">Person Deprived of Liberty Records</p>
        </div>
        <button onClick={openAdd} className="bjmp-btn-primary flex items-center gap-2 text-sm">
          <UserPlus className="w-4 h-4" />
          Register PDL
        </button>
      </div>

      {/* Search */}
      <div className="bjmp-card p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            className="bjmp-input pl-9"
            placeholder="Search by name, ID number, or cell block..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Table */}
      <div className="bjmp-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="table-header">
                <th className="text-left px-4 py-3 font-semibold text-xs uppercase tracking-wide">ID Number</th>
                <th className="text-left px-4 py-3 font-semibold text-xs uppercase tracking-wide">Name</th>
                <th className="text-left px-4 py-3 font-semibold text-xs uppercase tracking-wide hidden sm:table-cell">Cell Block</th>
                <th className="text-left px-4 py-3 font-semibold text-xs uppercase tracking-wide hidden md:table-cell">Offense</th>
                <th className="text-right px-4 py-3 font-semibold text-xs uppercase tracking-wide">Balance</th>
                <th className="text-center px-4 py-3 font-semibold text-xs uppercase tracking-wide">Status</th>
                <th className="text-center px-4 py-3 font-semibold text-xs uppercase tracking-wide">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-10 text-gray-400">
                    No PDL records found.
                  </td>
                </tr>
              ) : (
                filtered.map((u) => (
                  <tr key={u.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs font-medium text-gray-700">{u.idNumber}</td>
                    <td className="px-4 py-3 font-semibold text-gray-900">{u.name}</td>
                    <td className="px-4 py-3 text-gray-600 hidden sm:table-cell">{u.cellBlock ?? '—'}</td>
                    <td className="px-4 py-3 text-gray-600 hidden md:table-cell">{u.offense ?? '—'}</td>
                    <td className="px-4 py-3 text-right font-bold" style={{ color: 'var(--bjmp-navy)' }}>
                      {formatCurrency(u.balance)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={u.isActive ? 'bjmp-badge-pdl' : 'bjmp-badge-admin'}>
                        {u.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1.5">
                        <Link
                          to="/wallet/$userId"
                          params={{ userId: u.id }}
                          className="p-1.5 rounded text-blue-600 hover:bg-blue-50"
                          title="View Wallet"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </Link>
                        <button
                          onClick={() => openEdit(u)}
                          className="p-1.5 rounded text-amber-600 hover:bg-amber-50"
                          title="Edit"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => openCashIn(u)}
                          className="p-1.5 rounded text-green-600 hover:bg-green-50 text-xs font-bold"
                          title="Cash In"
                        >
                          +₱
                        </button>
                        <button
                          onClick={() => openWithdraw(u)}
                          className="p-1.5 rounded text-red-600 hover:bg-red-50 text-xs font-bold"
                          title="Withdraw"
                        >
                          -₱
                        </button>
                        <button
                          onClick={() => handleDelete(u)}
                          className="p-1.5 rounded text-red-500 hover:bg-red-50"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {(modal === 'add' || modal === 'edit') && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold" style={{ color: 'var(--bjmp-navy)' }}>
                {modal === 'add' ? 'Register New PDL' : 'Edit PDL Record'}
              </h2>
              <button onClick={() => setModal(null)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            {error && <p className="text-red-500 text-sm mb-3 bg-red-50 p-2 rounded">{error}</p>}
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Full Name *</label>
                <input className="bjmp-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Juan dela Cruz" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">PDL ID Number *</label>
                <input className="bjmp-input" value={form.idNumber} onChange={(e) => setForm({ ...form, idNumber: e.target.value })} placeholder="e.g. PDL-2024-001" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Cell Block</label>
                  <input className="bjmp-input" value={form.cellBlock} onChange={(e) => setForm({ ...form, cellBlock: e.target.value })} placeholder="e.g. Block A" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Age</label>
                  <input className="bjmp-input" type="number" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} placeholder="Age" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Offense</label>
                <input className="bjmp-input" value={form.offense} onChange={(e) => setForm({ ...form, offense: e.target.value })} placeholder="e.g. Drug-related offense" />
              </div>
            </div>
            <div className="flex gap-3 mt-5">
              <button className="bjmp-btn-primary flex-1" onClick={handleSave}>
                {modal === 'add' ? 'Register PDL' : 'Save Changes'}
              </button>
              <button className="flex-1 border border-gray-300 rounded py-2 text-sm font-medium text-gray-600 hover:bg-gray-50" onClick={() => setModal(null)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cash In Modal */}
      {modal === 'cashin' && selected && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-green-700">Cash In — {selected.name}</h2>
              <button onClick={() => setModal(null)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <p className="text-sm text-gray-500 mb-1">Current Balance: <strong>{formatCurrency(selected.balance)}</strong></p>
            {error && <p className="text-red-500 text-sm mb-3 bg-red-50 p-2 rounded">{error}</p>}
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Amount (₱) *</label>
              <input
                className="bjmp-input text-lg font-bold"
                type="number"
                min="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
              />
            </div>
            <div className="flex gap-3 mt-4">
              <button className="flex-1 bg-green-600 hover:bg-green-700 text-white rounded py-2 font-bold text-sm" onClick={handleCashIn}>
                Confirm Cash In
              </button>
              <button className="flex-1 border border-gray-300 rounded py-2 text-sm font-medium text-gray-600" onClick={() => setModal(null)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Withdraw Modal */}
      {modal === 'withdraw' && selected && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-red-700">Withdrawal — {selected.name}</h2>
              <button onClick={() => setModal(null)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <p className="text-sm text-gray-500 mb-1">Current Balance: <strong>{formatCurrency(selected.balance)}</strong></p>
            {error && <p className="text-red-500 text-sm mb-3 bg-red-50 p-2 rounded">{error}</p>}
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Amount (₱) *</label>
              <input
                className="bjmp-input text-lg font-bold"
                type="number"
                min="1"
                max={selected.balance}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
              />
            </div>
            <div className="flex gap-3 mt-4">
              <button className="flex-1 bg-red-600 hover:bg-red-700 text-white rounded py-2 font-bold text-sm" onClick={handleWithdraw}>
                Confirm Withdrawal
              </button>
              <button className="flex-1 border border-gray-300 rounded py-2 text-sm font-medium text-gray-600" onClick={() => setModal(null)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
