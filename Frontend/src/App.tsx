import { useCallback, useEffect, useState, type FormEvent } from 'react'
import './App.css'

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') || 'http://localhost:8000'

interface Parcel {
  id: number
  tracking_id: string
  sender_name: string
  receiver_name: string
  delivery_address: string
  weight_kg: number
  status: string
  created_at: string
}

interface HealthResponse {
  status: string
  database: 'connected' | 'disconnected'
  detail?: string
}

function App() {
  const [parcels, setParcels] = useState<Parcel[]>([])
  const [dbState, setDbState] = useState<'checking' | 'connected' | 'disconnected'>('checking')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const [senderName, setSenderName] = useState('')
  const [receiverName, setReceiverName] = useState('')
  const [deliveryAddress, setDeliveryAddress] = useState('')
  const [weightKg, setWeightKg] = useState('1.0')

  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const healthRes = await fetch(`${API_BASE_URL}/health`)
      const health: HealthResponse = await healthRes.json()

      if (health.database !== 'connected') {
        setDbState('disconnected')
        setError(health.detail || 'PostgreSQL is not connected. Check Backend/.env and pgAdmin.')
        setParcels([])
        return
      }

      setDbState('connected')

      const parcelsRes = await fetch(`${API_BASE_URL}/parcels`)
      if (!parcelsRes.ok) {
        const body = await parcelsRes.json().catch(() => ({}))
        throw new Error(body.detail || `Failed to load parcels (${parcelsRes.status})`)
      }

      const data: Parcel[] = await parcelsRes.json()
      setParcels(data)
    } catch (err) {
      setDbState('disconnected')
      setError(
        err instanceof Error
          ? err.message
          : 'Could not reach Backend API. Make sure FastAPI is running on port 8000.',
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadData()
  }, [loadData])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setError(null)

    try {
      const response = await fetch(`${API_BASE_URL}/parcels`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sender_name: senderName,
          receiver_name: receiverName,
          delivery_address: deliveryAddress,
          weight_kg: Number(weightKg),
        }),
      })

      if (!response.ok) {
        const body = await response.json().catch(() => ({}))
        throw new Error(body.detail || `Failed to create parcel (${response.status})`)
      }

      setSenderName('')
      setReceiverName('')
      setDeliveryAddress('')
      setWeightKg('1.0')
      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create parcel.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="page">
      <header className="header">
        <div>
          <h1>CourierTrack Lite</h1>
          <p className="subtitle">
            PostgreSQL &rarr; FastAPI &rarr; React connection test (<code>parcels</code> table)
          </p>
        </div>
        <span className={`status-badge ${dbState}`}>
          {dbState === 'checking' && 'Checking database...'}
          {dbState === 'connected' && 'PostgreSQL Connected'}
          {dbState === 'disconnected' && 'PostgreSQL Disconnected'}
        </span>
      </header>

      {error && <div className="error-box">{error}</div>}

      <section className="card">
        <div className="card-header">
          <h2>Add Parcel Entry</h2>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="sender">Sender</label>
              <input
                id="sender"
                type="text"
                placeholder="e.g. City Books"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="receiver">Receiver</label>
              <input
                id="receiver"
                type="text"
                placeholder="e.g. Neha Singh"
                value={receiverName}
                onChange={(e) => setReceiverName(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="address">Delivery Address</label>
              <input
                id="address"
                type="text"
                placeholder="e.g. 45 MG Road, Pune"
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="weight">Weight (kg)</label>
              <input
                id="weight"
                type="number"
                step="0.1"
                min="0.1"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                required
              />
            </div>
          </div>
          <button type="submit" className="btn primary" disabled={submitting}>
            {submitting ? 'Saving...' : 'Add to PostgreSQL'}
          </button>
        </form>
      </section>

      <section className="card">
        <div className="card-header">
          <h2>Parcels Table ({parcels.length})</h2>
          <button type="button" className="btn" onClick={() => void loadData()} disabled={loading}>
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>

        {loading && parcels.length === 0 ? (
          <p className="empty-state">Loading entries from PostgreSQL...</p>
        ) : parcels.length === 0 ? (
          <p className="empty-state">No entries found in the parcels table yet.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Tracking ID</th>
                  <th>Sender</th>
                  <th>Receiver</th>
                  <th>Delivery Address</th>
                  <th>Weight</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {parcels.map((parcel) => (
                  <tr key={parcel.id}>
                    <td className="tracking-code">{parcel.tracking_id}</td>
                    <td>{parcel.sender_name}</td>
                    <td>{parcel.receiver_name}</td>
                    <td>{parcel.delivery_address}</td>
                    <td>{parcel.weight_kg} kg</td>
                    <td>
                      <span className="pill">{parcel.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  )
}

export default App
