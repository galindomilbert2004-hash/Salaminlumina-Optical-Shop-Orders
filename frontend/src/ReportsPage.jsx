
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ChartNoAxesCombined,
  Wallet,
  ShoppingBag,
  Clock,
  CheckCircle,
  RefreshCw,
  Search,
  TrendingUp,
  Receipt,
} from 'lucide-react'
import { api } from './api'

function getRows(result) {
  if (Array.isArray(result)) return result

  return (
    result?.data ||
    result?.orders ||
    result?.payments ||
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

function getStatusLabel(status) {
  return (status || 'unknown')
    .replaceAll('_', ' ')
    .replace(/\b\w/g, letter => letter.toUpperCase())
}

export default function ReportsPage({ user }) {
  const [orders, setOrders] = useState([])
  const [payments, setPayments] = useState([])
  const [patients, setPatients] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  const loadReports = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const [orderResult, paymentResult, patientResult] =
        await Promise.all([
          api.get('orders.php'),
          api.get('payments.php'),
          api.get('patients.php'),
        ])

      setOrders(getRows(orderResult))
      setPayments(getRows(paymentResult))
      setPatients(getRows(patientResult))
    } catch (err) {
      setError(err.message || 'Unable to load reports.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadReports()
  }, [loadReports])

  const patientMap = useMemo(() => {
    return Object.fromEntries(
      patients.map(patient => [
        Number(patient.id),
        getPatientName(patient) || `Patient #${patient.id}`,
      ])
    )
  }, [patients])

  const totals = useMemo(() => {
    return {
      sales: orders.reduce(
        (sum, order) => sum + Number(order.total_amount || 0),
        0
      ),
      collected: payments.reduce(
        (sum, payment) => sum + Number(payment.amount || 0),
        0
      ),
      balance: orders.reduce(
        (sum, order) => sum + Number(order.balance_due || 0),
        0
      ),
      orderCount: orders.length,
      paymentCount: payments.length,
      ready: orders.filter(
        order => order.status === 'ready_for_pickup'
      ).length,
      completed: orders.filter(
        order => order.status === 'completed'
      ).length,
    }
  }, [orders, payments])

  const statusCounts = useMemo(() => {
    const statuses = [
      'pending',
      'processing',
      'ready_for_pickup',
      'completed',
      'cancelled',
    ]

    return statuses.map(status => ({
      status,
      count: orders.filter(order => order.status === status).length,
    }))
  }, [orders])

  const filteredOrders = useMemo(() => {
    const term = search.trim().toLowerCase()

    return orders.filter(order => {
      const patientName =
        patientMap[Number(order.patient_id)] || ''

      const matchesSearch =
        !term ||
        String(order.id).includes(term) ||
        patientName.toLowerCase().includes(term) ||
        (order.frame_description || '').toLowerCase().includes(term)

      const matchesStatus =
        statusFilter === 'all' ||
        order.status === statusFilter

      return matchesSearch && matchesStatus
    })
  }, [orders, patientMap, search, statusFilter])

  const recentPayments = payments.slice(0, 10)

  return (
    <div className="reports-page">
      <div className="reports-heading">
        <div>
          <div className="reports-eyebrow">
            <ChartNoAxesCombined size={16} />
            BUSINESS OVERVIEW
          </div>

          <h2>Reports & Analytics</h2>

          <p>
            Review your optical shop's sales, payments, and order performance.
          </p>
        </div>

        <button
          type="button"
          className="reports-refresh"
          onClick={loadReports}
          disabled={loading}
        >
          <RefreshCw size={16} />
          {loading ? 'Refreshing...' : 'Refresh Reports'}
        </button>
      </div>

      {error && (
        <div className="reports-error">
          {error}
        </div>
      )}

      <div className="reports-summary-grid">
        <article className="reports-stat-card">
          <div className="reports-stat-icon blue">
            <TrendingUp size={21} />
          </div>
          <span>Total Order Value</span>
          <strong>{formatMoney(totals.sales)}</strong>
          <small>Value of all recorded orders</small>
        </article>

        <article className="reports-stat-card">
          <div className="reports-stat-icon green">
            <Wallet size={21} />
          </div>
          <span>Payments Collected</span>
          <strong>{formatMoney(totals.collected)}</strong>
          <small>{totals.paymentCount} payment transactions</small>
        </article>

        <article className="reports-stat-card">
          <div className="reports-stat-icon purple">
            <Clock size={21} />
          </div>
          <span>Outstanding Balance</span>
          <strong>{formatMoney(totals.balance)}</strong>
          <small>Remaining unpaid order balances</small>
        </article>

        <article className="reports-stat-card">
          <div className="reports-stat-icon gold">
            <ShoppingBag size={21} />
          </div>
          <span>Total Orders</span>
          <strong>{totals.orderCount}</strong>
          <small>All recorded eyeglass orders</small>
        </article>
      </div>

      <div className="reports-content-grid">
        <section className="reports-panel">
          <div className="reports-panel-heading">
            <div>
              <h3>Order Status Summary</h3>
              <p>Current distribution of eyeglass orders</p>
            </div>
            <ShoppingBag size={20} />
          </div>

          <div className="reports-status-list">
            {statusCounts.map(item => (
              <div className="reports-status-row" key={item.status}>
                <span>{getStatusLabel(item.status)}</span>
                <strong>{item.count}</strong>
              </div>
            ))}
          </div>

          <div className="reports-highlight">
            <CheckCircle size={19} />
            <div>
              <strong>{totals.ready} Ready for Pickup</strong>
              <small>Orders waiting for customer collection</small>
            </div>
          </div>
        </section>

        <section className="reports-panel">
          <div className="reports-panel-heading">
            <div>
              <h3>Payment Overview</h3>
              <p>Recorded financial activity</p>
            </div>
            <Receipt size={20} />
          </div>

          <div className="reports-payment-detail">
            <span>Total collected</span>
            <strong className="reports-money-green">
              {formatMoney(totals.collected)}
            </strong>
          </div>

          <div className="reports-payment-detail">
            <span>Outstanding balances</span>
            <strong>{formatMoney(totals.balance)}</strong>
          </div>

          <div className="reports-payment-detail">
            <span>Completed orders</span>
            <strong>{totals.completed}</strong>
          </div>

          <div className="reports-payment-detail">
            <span>Payment transactions</span>
            <strong>{totals.paymentCount}</strong>
          </div>
        </section>
      </div>

      <section className="reports-panel reports-table-panel">
        <div className="reports-panel-heading">
          <div>
            <h3>Order Report</h3>
            <p>Search and review all recorded orders</p>
          </div>
          <ShoppingBag size={20} />
        </div>

        <div className="reports-filters">
          <div className="reports-search">
            <Search size={17} />
            <input
              type="text"
              placeholder="Search order or patient..."
              value={search}
              onChange={event => setSearch(event.target.value)}
            />
          </div>

          <select
            value={statusFilter}
            onChange={event => setStatusFilter(event.target.value)}
          >
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="processing">Processing</option>
            <option value="ready_for_pickup">Ready for Pickup</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        <div className="reports-table-wrap">
          <table className="reports-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Patient</th>
                <th>Order Date</th>
                <th>Status</th>
                <th>Total</th>
                <th>Paid</th>
                <th>Balance</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7">Loading report data...</td>
                </tr>
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan="7">No matching orders found.</td>
                </tr>
              ) : (
                filteredOrders.map(order => (
                  <tr key={order.id}>
                    <td>#{order.id}</td>
                    <td>
                      {patientMap[Number(order.patient_id)] ||
                        `Patient #${order.patient_id}`}
                    </td>
                    <td>{formatDate(order.order_date)}</td>
                    <td>
                      <span className={`reports-status-badge ${order.status}`}>
                        {getStatusLabel(order.status)}
                      </span>
                    </td>
                    <td>{formatMoney(order.total_amount)}</td>
                    <td>{formatMoney(order.amount_paid)}</td>
                    <td>{formatMoney(order.balance_due)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="reports-table-footer">
          Showing {filteredOrders.length} of {orders.length} orders
        </div>
      </section>

      <section className="reports-panel reports-table-panel">
        <div className="reports-panel-heading">
          <div>
            <h3>Recent Payments</h3>
            <p>Latest recorded payment transactions</p>
          </div>
          <Wallet size={20} />
        </div>

        <div className="reports-table-wrap">
          <table className="reports-table">
            <thead>
              <tr>
                <th>Payment ID</th>
                <th>Order ID</th>
                <th>Patient</th>
                <th>Date</th>
                <th>Method</th>
                <th>Amount</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6">Loading payments...</td>
                </tr>
              ) : recentPayments.length === 0 ? (
                <tr>
                  <td colSpan="6">No payment transactions found.</td>
                </tr>
              ) : (
                recentPayments.map(payment => {
                  const order = orders.find(
                    item => Number(item.id) === Number(payment.order_id)
                  )

                  return (
                    <tr key={payment.id}>
                      <td>#{payment.id}</td>
                      <td>#{payment.order_id}</td>
                      <td>
                        {patientMap[Number(order?.patient_id)] ||
                          `Order #${payment.order_id}`}
                      </td>
                      <td>{formatDate(payment.payment_date)}</td>
                      <td>{getStatusLabel(payment.payment_method)}</td>
                      <td>{formatMoney(payment.amount)}</td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="reports-table-footer">
          Showing up to 10 recent payment transactions
        </div>
      </section>
    </div>
  )
}
