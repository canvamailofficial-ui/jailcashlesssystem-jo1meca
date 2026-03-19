import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState, useEffect, useRef, useCallback } from 'react'
import { Camera, CameraOff, CheckCircle, XCircle, ScanLine, ArrowRight } from 'lucide-react'
import { getUserById, cashIn, withdrawal } from '@/lib/store'
import type { BJMPUser } from '@/lib/store'

export const Route = createFileRoute('/scanner')({
  component: QRScanner,
})

function formatCurrency(n: number) {
  return `₱${n.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`
}

interface QRData {
  type: string
  userId: string
  userName: string
}

type ScanMode = 'idle' | 'scanning' | 'found' | 'error'

function QRScanner() {
  const navigate = useNavigate()
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const rafRef = useRef<number>(0)
  const [mode, setMode] = useState<ScanMode>('idle')
  const [error, setError] = useState('')
  const [scannedUser, setScannedUser] = useState<BJMPUser | null>(null)
  const [action, setAction] = useState<'cashin' | 'withdraw' | 'view' | null>(null)
  const [amount, setAmount] = useState('')
  const [txnError, setTxnError] = useState('')
  const [txnSuccess, setTxnSuccess] = useState('')
  const [cameraFacing, setCameraFacing] = useState<'environment' | 'user'>('environment')

  const stopCamera = useCallback(() => {
    cancelAnimationFrame(rafRef.current)
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    if (videoRef.current) videoRef.current.srcObject = null
    setMode('idle')
  }, [])

  const scan = useCallback(() => {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas || video.readyState !== video.HAVE_ENOUGH_DATA) {
      rafRef.current = requestAnimationFrame(scan)
      return
    }
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) { rafRef.current = requestAnimationFrame(scan); return }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)

    import('jsqr').then(({ default: jsQR }) => {
      const code = jsQR(imageData.data, imageData.width, imageData.height)
      if (code) {
        try {
          const data: QRData = JSON.parse(code.data)
          if (data.type === 'bjmp-wallet' && data.userId) {
            const user = getUserById(data.userId)
            if (user) {
              stopCamera()
              setScannedUser(user)
              setMode('found')
              return
            }
          }
        } catch {
          // Not valid JSON, continue scanning
        }
      }
      rafRef.current = requestAnimationFrame(scan)
    })
  }, [stopCamera])

  const startCamera = useCallback(async () => {
    setError('')
    setScannedUser(null)
    setMode('scanning')
    setTxnError('')
    setTxnSuccess('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: cameraFacing },
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        videoRef.current.play()
        rafRef.current = requestAnimationFrame(scan)
      }
    } catch (e) {
      setMode('error')
      setError('Camera access denied. Please allow camera permission and try again.')
    }
  }, [cameraFacing, scan])

  useEffect(() => {
    return () => { stopCamera() }
  }, [stopCamera])

  function handleCashIn() {
    const n = parseFloat(amount)
    if (!scannedUser) return
    if (!n || n <= 0) { setTxnError('Enter a valid amount.'); return }
    cashIn(scannedUser.id, n, 'System Administrator')
    const updated = getUserById(scannedUser.id)
    setScannedUser(updated ?? scannedUser)
    setTxnSuccess(`Successfully added ${formatCurrency(n)} to ${scannedUser.name}'s wallet.`)
    setTxnError('')
    setAmount('')
    setAction(null)
  }

  function handleWithdraw() {
    const n = parseFloat(amount)
    if (!scannedUser) return
    if (!n || n <= 0) { setTxnError('Enter a valid amount.'); return }
    if (scannedUser.balance < n) { setTxnError('Insufficient balance.'); return }
    withdrawal(scannedUser.id, n, 'System Administrator')
    const updated = getUserById(scannedUser.id)
    setScannedUser(updated ?? scannedUser)
    setTxnSuccess(`Successfully withdrew ${formatCurrency(n)} from ${scannedUser.name}'s wallet.`)
    setTxnError('')
    setAmount('')
    setAction(null)
  }

  return (
    <div className="space-y-5 max-w-2xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: 'var(--bjmp-navy)' }}>QR Code Scanner</h1>
        <p className="text-sm text-gray-500">Scan a PDL or officer's QR code to process transactions</p>
      </div>

      {/* Camera View */}
      <div className="bjmp-card overflow-hidden">
        <div className="relative bg-black" style={{ minHeight: '280px' }}>
          <video
            ref={videoRef}
            className={`w-full object-cover ${mode === 'scanning' ? 'block' : 'hidden'}`}
            style={{ maxHeight: '360px' }}
            playsInline
            muted
          />
          <canvas ref={canvasRef} className="hidden" />

          {mode !== 'scanning' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6">
              {mode === 'idle' && (
                <>
                  <ScanLine className="w-16 h-16 text-gray-600 mb-4" />
                  <p className="text-gray-400 text-center mb-2">Camera is off</p>
                  <p className="text-gray-500 text-xs text-center">Click "Start Scanning" to activate camera</p>
                </>
              )}
              {mode === 'found' && (
                <>
                  <CheckCircle className="w-16 h-16 text-green-500 mb-4" />
                  <p className="text-green-400 font-bold text-lg">QR Code Detected!</p>
                </>
              )}
              {mode === 'error' && (
                <>
                  <XCircle className="w-16 h-16 text-red-500 mb-4" />
                  <p className="text-red-400 text-center">{error}</p>
                </>
              )}
            </div>
          )}

          {/* Scanner overlay */}
          {mode === 'scanning' && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="relative w-52 h-52">
                <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-yellow-400 rounded-tl" />
                <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-yellow-400 rounded-tr" />
                <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-yellow-400 rounded-bl" />
                <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-yellow-400 rounded-br" />
                <div
                  className="absolute left-0 right-0 h-0.5 bg-yellow-400 animate-bounce"
                  style={{ top: '50%', boxShadow: '0 0 8px rgba(234,179,8,0.8)' }}
                />
              </div>
              <p className="absolute bottom-4 text-white text-sm bg-black/50 px-3 py-1 rounded-full">
                Align QR code within the frame
              </p>
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="p-4 flex gap-3 items-center">
          {mode !== 'scanning' ? (
            <button onClick={startCamera} className="bjmp-btn-gold flex items-center gap-2 flex-1 justify-center">
              <Camera className="w-4 h-4" />
              Start Scanning
            </button>
          ) : (
            <button onClick={stopCamera} className="flex-1 bg-red-600 hover:bg-red-700 text-white py-2 px-4 rounded flex items-center gap-2 justify-center font-bold text-sm">
              <CameraOff className="w-4 h-4" />
              Stop Camera
            </button>
          )}
          <button
            onClick={() => {
              const next = cameraFacing === 'environment' ? 'user' : 'environment'
              setCameraFacing(next)
              if (mode === 'scanning') { stopCamera(); setTimeout(startCamera, 300) }
            }}
            className="bjmp-btn-primary text-sm px-3"
            title="Flip Camera"
          >
            ⟳
          </button>
        </div>
      </div>

      {/* Scanned User Info */}
      {scannedUser && (
        <div className="bjmp-card p-5">
          <div className="flex items-center gap-4 mb-4">
            <div
              className="w-14 h-14 rounded-full flex items-center justify-center text-xl font-bold flex-shrink-0"
              style={{ backgroundColor: 'var(--bjmp-navy)', color: 'var(--bjmp-gold)' }}
            >
              {scannedUser.name.charAt(0)}
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-gray-900 text-lg">{scannedUser.name}</h3>
              <p className="text-sm text-gray-500">{scannedUser.idNumber}</p>
              <div className="flex items-center gap-2 mt-0.5">
                <span className={scannedUser.role === 'pdl' ? 'bjmp-badge-pdl' : 'bjmp-badge-officer'}>
                  {scannedUser.role.toUpperCase()}
                </span>
                {scannedUser.cellBlock && (
                  <span className="text-xs text-gray-500">{scannedUser.cellBlock}</span>
                )}
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-500">Balance</p>
              <p className="text-2xl font-bold" style={{ color: 'var(--bjmp-navy)' }}>
                {formatCurrency(scannedUser.balance)}
              </p>
            </div>
          </div>

          {txnSuccess && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-4">
              <p className="text-green-700 text-sm font-medium">{txnSuccess}</p>
              <p className="text-green-600 text-xs mt-1">New Balance: <strong>{formatCurrency(scannedUser.balance)}</strong></p>
            </div>
          )}

          {/* Action Buttons */}
          {!action && (
            <div className="grid grid-cols-3 gap-3">
              <button
                onClick={() => { setAction('cashin'); setAmount(''); setTxnError(''); setTxnSuccess('') }}
                className="flex flex-col items-center gap-1.5 p-3 rounded-lg bg-green-50 hover:bg-green-100 text-green-700 border border-green-200"
              >
                <span className="text-lg font-bold">+₱</span>
                <span className="text-xs font-semibold">Cash In</span>
              </button>
              <button
                onClick={() => { setAction('withdraw'); setAmount(''); setTxnError(''); setTxnSuccess('') }}
                className="flex flex-col items-center gap-1.5 p-3 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200"
              >
                <span className="text-lg font-bold">-₱</span>
                <span className="text-xs font-semibold">Withdraw</span>
              </button>
              <button
                onClick={() => navigate({ to: '/wallet/$userId', params: { userId: scannedUser.id } })}
                className="flex flex-col items-center gap-1.5 p-3 rounded-lg hover:bg-gray-100 border border-gray-200 text-gray-700"
              >
                <ArrowRight className="w-5 h-5" />
                <span className="text-xs font-semibold">View Wallet</span>
              </button>
            </div>
          )}

          {/* Cash In Form */}
          {action === 'cashin' && (
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Cash-In Amount (₱)</label>
              <input
                className="bjmp-input text-lg font-bold mb-2"
                type="number"
                min="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                autoFocus
              />
              {txnError && <p className="text-red-500 text-xs mb-2">{txnError}</p>}
              <div className="flex gap-2">
                <button className="flex-1 bg-green-600 hover:bg-green-700 text-white rounded py-2 font-bold text-sm" onClick={handleCashIn}>
                  Confirm Cash In
                </button>
                <button className="flex-1 border border-gray-300 rounded py-2 text-sm text-gray-600" onClick={() => setAction(null)}>
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Withdraw Form */}
          {action === 'withdraw' && (
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Withdrawal Amount (₱)</label>
              <input
                className="bjmp-input text-lg font-bold mb-2"
                type="number"
                min="1"
                max={scannedUser.balance}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                autoFocus
              />
              {txnError && <p className="text-red-500 text-xs mb-2">{txnError}</p>}
              <div className="flex gap-2">
                <button className="flex-1 bg-red-600 hover:bg-red-700 text-white rounded py-2 font-bold text-sm" onClick={handleWithdraw}>
                  Confirm Withdrawal
                </button>
                <button className="flex-1 border border-gray-300 rounded py-2 text-sm text-gray-600" onClick={() => setAction(null)}>
                  Cancel
                </button>
              </div>
            </div>
          )}

          <button
            onClick={() => { setScannedUser(null); setMode('idle'); setTxnSuccess('') }}
            className="mt-3 w-full text-center text-sm text-gray-400 hover:text-gray-600 py-1"
          >
            Scan another QR code
          </button>
        </div>
      )}

      {/* Instructions */}
      {!scannedUser && (
        <div className="bjmp-card p-4">
          <h3 className="font-bold text-sm mb-3" style={{ color: 'var(--bjmp-navy)' }}>How to use</h3>
          <ol className="space-y-2 text-sm text-gray-600">
            <li className="flex items-start gap-2">
              <span className="w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 text-white" style={{ backgroundColor: 'var(--bjmp-navy)' }}>1</span>
              Click <strong>"Start Scanning"</strong> to activate your device camera.
            </li>
            <li className="flex items-start gap-2">
              <span className="w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 text-white" style={{ backgroundColor: 'var(--bjmp-navy)' }}>2</span>
              Point the camera at the PDL or officer's <strong>QR code</strong> (found in their wallet page).
            </li>
            <li className="flex items-start gap-2">
              <span className="w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 text-white" style={{ backgroundColor: 'var(--bjmp-navy)' }}>3</span>
              Once detected, choose to <strong>Cash In</strong>, <strong>Withdraw</strong>, or <strong>View Wallet</strong>.
            </li>
          </ol>
        </div>
      )}
    </div>
  )
}
