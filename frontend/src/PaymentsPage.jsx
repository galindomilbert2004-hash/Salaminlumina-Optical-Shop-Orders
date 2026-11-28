
import { useEffect, useMemo, useState } from 'react'
import { api } from './api'
import {
  Wallet,
  Plus,
  Search,
  X,
  CreditCard,
  Banknote,
  Smartphone,
  Receipt,
} from 'lucide-react'

function getRows(result) {
  if (Array.isArray(result)) return result

  return (
    result?.data ||
    result?.payments ||
    result?.orders ||
    result?.patients ||
    []
  )
}

function formatMoney(value) {
  return Number(value || 0).toLocaleString('en-PH', {
    style: 'currency',
    currency: 'PHP',
  })
}

function formatDate(value) {
  if (!value) return '—'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return value

  return date.toLocaleDateString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

function getPatientName(patient) {
  return `${patient?.first_name || ''} ${patient?.last_name || ''}`.trim()
}

export default function PaymentsPage({ user }) {
  const [payments, setPayments] = useState([])
  const [orders, setOrders] = useState([])
  const [patients, setPatients] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const [form, setForm] = useState({
    order_id: '',
    amount: '',
    payment_method: 'cash',
  })

  const canManage = user?.role === 'front_desk'

  async function loadData() {
    setLoading(true)
    setError('')

    try {
      const [paymentResult, orderResult, patientResult] =
        await Promise.all([
          api.get('payments.php'),
          api.get('orders.php'),
          api.get('patients.php'),
        ])

      setPayments(getRows(paymentResult))
      setOrders(getRows(orderResult))
      setPatients(getRows(patientResult))
    } catch (err) {
      setError(err.message || 'Unable to load payment records.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (canManage) {
      loadData()
    } else {
      setLoading(false)
    }
  }, [canManage])

  const patientMap = useMemo(() => {
    const map = {}

    patients.forEach((patient) => {
      map[String(patient.id)] = getPatientName(patient)
    })

    return map
  }, [patients])

  const paidByOrder = useMemo(() => {
    const totals = {}

    payments.forEach((payment) => {
      const orderId = String(payment.order_id)

      totals[orderId] =
        (totals[orderId] || 0) + Number(payment.amount || 0)
    })

    return totals
  }, [payments])

  function getOrderPaid(order) {
    return paidByOrder[String(order.id)] || 0
  }

  function getOrderBalance(order) {
    const total = Number(order.total_amount || 0)
    return Math.max(0, total - getOrderPaid(order))
  }

  const availableOrders = useMemo(() => {
    return orders.filter((order) => {
      return (
        getOrderBalance(order) > 0 &&
        order.status !== 'cancelled'
      )
    })
  }, [orders, paidByOrder])

  const selectedOrder = orders.find(
    (order) => String(order.id) === String(form.order_id)
  )

  const filteredPayments = useMemo(() => {
    const keyword = search.toLowerCase().trim()

    if (!keyword) return payments

    return payments.filter((payment) => {
      const order = orders.find(
        (item) => String(item.id) === String(payment.order_id)
      )

      const patientName = order
        ? patientMap[String(order.patient_id)] || ''
        : ''

      return (
        String(payment.id).includes(keyword) ||
        String(payment.order_id).includes(keyword) ||
        patientName.toLowerCase().includes(keyword) ||
        String(payment.payment_method || '')
          .toLowerCase()
          .includes(keyword)
      )
    })
  }, [payments, orders, patientMap, search])

  const totalCollected = payments.reduce(
    (sum, payment) => sum + Number(payment.amount || 0),
    0
  )

  const totalOutstanding = orders.reduce(
    (sum, order) => sum + getOrderBalance(order),
    0
  )

  function handleChange(event) {
    const { name, value } = event.target

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  function openForm() {
    setForm({
      order_id: '',
      amount: '',
      payment_method: 'cash',
    })

    setError('')
    setMessage('')
    setShowForm(true)
  }

  function closeForm() {
    setShowForm(false)

    setForm({
      order_id: '',
      amount: '',
      payment_method: 'cash',
    })
  }

  async function handleSubmit(event) {
    event.preventDefault()

    setError('')
    setMessage('')

    const order = orders.find(
      (item) => String(item.id) === String(form.order_id)
    )

    if (!order) {
      setError('Please select a valid order.')
      return
    }

    const amount = Number(form.amount)
    const balance = getOrderBalance(order)

    if (!Number.isFinite(amount) || amount <= 0) {
      setError('Enter a valid payment amount.')
      return
    }

    if (amount > balance) {
      setError(
        `Payment exceeds the remaining balance of ${formatMoney(balance)}.`
      )
      return
    }

    setSaving(true)

    try {
      await api.post('payments.php', {
        order_id: Number(form.order_id),
        amount,
        payment_method: form.payment_method,
      })

      setMessage('Payment recorded successfully.')
      closeForm()
      await loadData()
    } catch (err) {
      setError(err.message || 'Unable to record payment.')
    } finally {
      setSaving(false)
    }
  }

  if (!canManage) {
    return (
      <div className="page-content">
        <div className="page-heading">
          <div>
            <span className="page-eyebrow">FINANCIAL MANAGEMENT</span>
            <h1>Payments</h1>
            <p>Manage customer payments and outstanding balances.</p>
          </div>
        </div>

        <section className="content-card payment-empty-card">
          <Wallet size={35} />
          <h2>Access restricted</h2>
          <p>
            Payment management is available to front desk accounts.
          </p>
        </section>
      </div>
    )
  }

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <span className="page-eyebrow">FINANCIAL MANAGEMENT</span>
          <h1>Payments</h1>
          <p>Record customer payments and monitor outstanding balances.</p>
        </div>

        <button className="primary-button" onClick={openForm}>
          <Plus size={18} />
          Record Payment
        </button>
      </div>

      {error && <div className="alert-error">{error}</div>}
      {message && <div className="alert-success">{message}</div>}

      <div className="payment-stats-grid">
        <article className="payment-stat-card">
          <div className="payment-stat-icon">
            <Wallet size={22} />
          </div>
          <span>Total Collected</span>
          <h2>{formatMoney(totalCollected)}</h2>
          <small>Recorded payments</small>
        </article>

        <article className="payment-stat-card">
          <div className="payment-stat-icon">
            <Receipt size={22} />
          </div>
          <span>Outstanding Balance</span>
          <h2>{formatMoney(totalOutstanding)}</h2>
          <small>Remaining customer balances</small>
        </article>

        <article className="payment-stat-card">
          <div className="payment-stat-icon">
            <CreditCard size={22} />
          </div>
          <span>Transactions</span>
          <h2>{payments.length}</h2>
          <small>Total payment records</small>
        </article>
      </div>

      {showForm && (
        <section className="content-card payment-form-card">
          <div className="card-heading">
            <div>
              <h2>Record Customer Payment</h2>
              <p>Enter the payment details below.</p>
            </div>

            <button
              className="icon-button"
              onClick={closeForm}
              type="button"
            >
              <X size={20} />
            </button>
          </div>

          <form className="payment-form" onSubmit={handleSubmit}>
            <label>
              Select Order
              <select
                name="order_id"
                value={form.order_id}
                onChange={handleChange}
                required
              >
                <option value="">Choose an order</option>

                {availableOrders.map((order) => (
                  <option key={order.id} value={order.id}>
                    Order #{order.id} —{' '}
                    {patientMap[String(order.patient_id)] ||
                      `Patient #${order.patient_id}`}
                    {' — '}
                    Balance: {formatMoney(getOrderBalance(order))}
                  </option>
                ))}
              </select>
            </label>

            {selectedOrder && (
              <div className="selected-order-summary">
                <div>
                  <span>Order Total</span>
                  <strong>
                    {formatMoney(selectedOrder.total_amount)}
                  </strong>
                </div>

                <div>
                  <span>Already Paid</span>
                  <strong>
                    {formatMoney(getOrderPaid(selectedOrder))}
                  </strong>
                </div>

                <div>
                  <span>Remaining Balance</span>
                  <strong>
                    {formatMoney(getOrderBalance(selectedOrder))}
                  </strong>
                </div>
              </div>
            )}

            <label>
              Payment Amount (PHP)
              <input
                type="number"
                name="amount"
                value={form.amount}
                onChange={handleChange}
                min="0.01"
                max={
                  selectedOrder
                    ? getOrderBalance(selectedOrder)
                    : undefined
                }
                step="0.01"
                placeholder="Enter payment amount"
                required
              />
            </label>

            <label>
              Payment Method
              <select
                name="payment_method"
                value={form.payment_method}
                onChange={handleChange}
                required
              >
                <option value="cash">Cash</option>
                <option value="gcash">GCash</option>
                <option value="card">Card</option>
              </select>
            </label>

            <div className="form-actions payment-full-width">
              <button
                type="button"
                className="secondary-button"
                onClick={closeForm}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="primary-button"
                disabled={saving}
              >
                {saving ? 'Recording...' : 'Save Payment'}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="content-card payment-list-card">
        <div className="card-heading">
          <div>
            <h2>Payment History</h2>
            <p>{payments.length} transaction(s) recorded</p>
          </div>

          <div className="search-box">
            <Search size={18} />
            <input
              type="search"
              placeholder="Search payments..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="loading-state">Loading payments...</div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table payments-table">
              <thead>
                <tr>
                  <th>Payment ID</th>
                  <th>Order</th>
                  <th>Patient</th>
                  <th>Payment Date</th>
                  <th>Method</th>
                  <th>Amount</th>
                </tr>
              </thead>

              <tbody>
                {filteredPayments.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="empty-state">
                      No payment records found.
                    </td>
                  </tr>
                ) : (
                  filteredPayments.map((payment) => {
                    const order = orders.find(
                      (item) =>
                        String(item.id) === String(payment.order_id)
                    )

                    const method = String(
                      payment.payment_method || ''
                    ).toLowerCase()

                    return (
                      <tr key={payment.id}>
                        <td>
                          <strong>#{payment.id}</strong>
                        </td>

                        <td>Order #{payment.order_id}</td>

                        <td>
                          {order
                            ? patientMap[String(order.patient_id)] ||
                              `Patient #${order.patient_id}`
                            : '—'}
                        </td>

                        <td>{formatDate(payment.payment_date)}</td>

                        <td>
                          <span className="payment-method">
                            {method === 'gcash' ? (
                              <Smartphone size={16} />
                            ) : method === 'card' ? (
                              <CreditCard size={16} />
                            ) : (
                              <Banknote size={16} />
                            )}

                            {method.toUpperCase()}
                          </span>
                        </td>

                        <td>
                          <strong className="payment-amount">
                            {formatMoney(payment.amount)}
                          </strong>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
