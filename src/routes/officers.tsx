import { createFileRoute, Link } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { UserPlus, Search, Eye, Trash2, Pencil, X } from 'lucide-react'
import { getUsers, createUser, saveUser, deleteUser } from '@/lib/store'
import type { BJMPUser } from '@/lib/store'

export const Route = createFileRoute('/officers')({
  component: OfficersManagement,
})

const RANKS = [
  'Inspector',
  'Senior Inspector',
  'Chief Inspector',
  'Superintendent',
  'Senior Superintendent',
  'Chief Superintendent',
  'Director',
  'Jail Officer I',
  'Jail Officer II',
  'Jail Officer III',
  'Senior Jail Officer I',
  'Senior Jail Officer II',
  'Senior Jail Officer III',
  'Senior Jail Officer IV',
]

function OfficersManagement() {
  const [officers, setOfficers] = useState<BJMPUser[]>([])
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<BJMPUser | null>(null)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ name: '', idNumber: '', rank: RANKS[0] })

  function load() {
    setOfficers(getUsers().filter((u) => u.role === 'officer'))
  }

  useEffect(() => { load() }, [])

  const filtered = officers.filter(
    (o) =>
      o.name.toLowerCase().includes(search.toLowerCase()) ||
      o.idNumber.toLowerCase().includes(search.toLowerCase()),
  )

  function openAdd() {
    setEditing(null)
    setForm({ name: '', idNumber: '', rank: RANKS[0] })
    setError('')
    setShowModal(true)
  }

  function openEdit(o: BJMPUser) {
    setEditing(o)
    setForm({ name: o.name, idNumber: o.idNumber, rank: o.rank ?? RANKS[0] })
    setError('')
    setShowModal(true)
  }

  function handleSave() {
    if (!form.name.trim() || !form.idNumber.trim()) {
      setError('Name and ID Number are required.')
      return
    }
    if (editing) {
      saveUser({ ...editing, name: form.name.trim(), idNumber: form.idNumber.trim(), rank: form.rank })
    } else {
      createUser({ role: 'officer', name: form.name.trim(), idNumber: form.idNumber.trim(), rank: form.rank, balance: 0, isActive: true })
    }
    setShowModal(false)
    load()
  }

  function handleDelete(o: BJMPUser) {
    if (confirm(`Remove officer record for ${o.name}?`)) {
      deleteUser(o.id)
      load()
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--bjmp-navy)' }}>Jail Officers</h1>
          <p className="text-sm text-gray-500">Officer profiles and account management</p>
        </div>
        <button onClick={openAdd} className="bjmp-btn-primary flex items-center gap-2 text-sm">
          <UserPlus className="w-4 h-4" />
          Add Officer
        </button>
      </div>

      <div className="bjmp-card p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            className="bjmp-input pl-9"
            placeholder="Search by name or ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="bjmp-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="table-header">
                <th className="text-left px-4 py-3 font-semibold text-xs uppercase tracking-wide">ID Number</th>
                <th className="text-left px-4 py-3 font-semibold text-xs uppercase tracking-wide">Name</th>
                <th className="text-left px-4 py-3 font-semibold text-xs uppercase tracking-wide">Rank</th>
                <th className="text-center px-4 py-3 font-semibold text-xs uppercase tracking-wide">Status</th>
                <th className="text-center px-4 py-3 font-semibold text-xs uppercase tracking-wide">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-10 text-gray-400">No officers found.</td>
                </tr>
              ) : (
                filtered.map((o) => (
                  <tr key={o.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono text-xs font-medium text-gray-700">{o.idNumber}</td>
                    <td className="px-4 py-3 font-semibold text-gray-900">{o.name}</td>
                    <td className="px-4 py-3 text-gray-600">{o.rank ?? '—'}</td>
                    <td className="px-4 py-3 text-center">
                      <span className="bjmp-badge-officer">{o.isActive ? 'Active' : 'Inactive'}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1.5">
                        <Link
                          to="/wallet/$userId"
                          params={{ userId: o.id }}
                          className="p-1.5 rounded text-blue-600 hover:bg-blue-50"
                          title="View Wallet"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </Link>
                        <button onClick={() => openEdit(o)} className="p-1.5 rounded text-amber-600 hover:bg-amber-50" title="Edit">
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => handleDelete(o)} className="p-1.5 rounded text-red-500 hover:bg-red-50" title="Delete">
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

      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold" style={{ color: 'var(--bjmp-navy)' }}>
                {editing ? 'Edit Officer' : 'Add Jail Officer'}
              </h2>
              <button onClick={() => setShowModal(false)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            {error && <p className="text-red-500 text-sm mb-3 bg-red-50 p-2 rounded">{error}</p>}
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Full Name *</label>
                <input className="bjmp-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Insp. Juan Santos" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Badge / ID Number *</label>
                <input className="bjmp-input" value={form.idNumber} onChange={(e) => setForm({ ...form, idNumber: e.target.value })} placeholder="e.g. BJMP-OFF-001" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Rank</label>
                <select className="bjmp-input" value={form.rank} onChange={(e) => setForm({ ...form, rank: e.target.value })}>
                  {RANKS.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
            </div>
            <div className="flex gap-3 mt-5">
              <button className="bjmp-btn-primary flex-1" onClick={handleSave}>
                {editing ? 'Save Changes' : 'Add Officer'}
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
