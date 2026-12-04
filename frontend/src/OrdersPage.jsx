
import { useEffect, useMemo, useState } from 'react'
import {
  ShoppingBag,
  Plus,
  Search,
  X,
  Edit,
 Trash2,
} from 'lucide-react'

import { api } from './api'

function getRows(result) {
  if (Array.isArray(result)) return result

  return (
    result?.data ||
    result?.orders ||
    result?.patients ||
    result?.prescriptions ||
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

const emptyForm = {
  patient_id: '',
  prescription_id: '',
  frame_description: '',
  lens_type: '',
  order_date: '',
  due_date: '',
  total_amount: '',
}

const orderStatuses = [
  'pending',
  'processing',
  'ready_for_pickup',
  'completed',
  'cancelled',
]

function formatStatus(status) {
  return String(status || '')
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

export default function OrdersPage({ user }) {
  const [orders, setOrders] = useState([])
  const [patients, setPatients] = useState([])
  const [prescriptions, setPrescriptions] = useState([])

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [search, setSearch] = useState('')
  const [selectedStatus, setSelectedStatus] = useState('all')
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 20
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)

  const [form, setForm] = useState(emptyForm)

  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const canManage = user?.role === 'front_desk'

  async function loadData() {
    setLoading(true)
    setError('')

    try {
      const [
        orderResult,
        patientResult,
        prescriptionResult,
      ] = await Promise.all([
        api.get('orders.php'),
        api.get('patients.php'),
        api.get('prescriptions.php'),
      ])

      setOrders(getRows(orderResult))
      setPatients(getRows(patientResult))
      setPrescriptions(getRows(prescriptionResult))
    } catch (err) {
      setError(err.message || 'Unable to load orders.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const patientMap = useMemo(() => {
    const map = {}

    patients.forEach((patient) => {
      map[String(patient.id)] = getPatientName(patient)
    })

    return map
  }, [patients])

  const prescriptionMap = useMemo(() => {
    const map = {}

    prescriptions.forEach((prescription) => {
      map[String(prescription.id)] = prescription
    })

    return map
  }, [prescriptions])

  const filteredOrders = useMemo(() => {
  const keyword = search.toLowerCase().trim()

  return orders.filter((order) => {
    const patientName =
      patientMap[String(order.patient_id)] || ''

    const status = formatStatus(order.status).toLowerCase()

    const matchesSearch =
      String(order.id).includes(keyword) ||
      patientName.toLowerCase().includes(keyword) ||
      status.includes(keyword) ||
      String(order.frame_description || '')
        .toLowerCase()
        .includes(keyword) ||
      String(order.lens_type || '')
        .toLowerCase()
        .includes(keyword)

    const matchesStatus =
      selectedStatus === 'all' ||
      order.status === selectedStatus

    return matchesSearch && matchesStatus
  })
}, [orders, patientMap, search, selectedStatus])
const totalPages = Math.max(
  1,
  Math.ceil(filteredOrders.length / pageSize)
)

const paginatedOrders = filteredOrders.slice(
  (currentPage - 1) * pageSize,
  currentPage * pageSize
)

  const availablePrescriptions = prescriptions.filter(
    (prescription) =>
      String(prescription.patient_id) === String(form.patient_id)
  )

  const selectedPrescription = prescriptionMap[
    String(form.prescription_id)
  ]

  function getPaid(order) {
    return Number(order.amount_paid || 0)
  }

  function getBalance(order) {
    return Math.max(
      0,
      Number(order.balance_due ?? (
        Number(order.total_amount || 0) - getPaid(order)
      ))
    )
  }

  function handleChange(event) {
    const { name, value } = event.target

    setForm((previous) => ({
      ...previous,
      [name]: value,
      ...(name === 'patient_id'
        ? { prescription_id: '' }
        : {}),
    }))
  }

  function openCreateForm() {
    setEditingId(null)
    setForm({ ...emptyForm })
    setError('')
    setMessage('')
    setShowForm(true)
  }

  function openEditForm(order) {
    setEditingId(order.id)

    setForm({
      patient_id: String(order.patient_id || ''),
      prescription_id: String(order.prescription_id || ''),
      frame_description: order.frame_description || '',
      lens_type: order.lens_type || '',
      order_date: order.order_date || '',
      due_date: order.due_date || '',
      total_amount: order.total_amount || '',
      status: order.status || 'pending',
    })

    setError('')
    setMessage('')
    setShowForm(true)
  }

  async function handleDelete(order) {
    const confirmed = window.confirm(
      `Are you sure you want to delete Order #${order.id}?`
    )

    if (!confirmed) return

    setError('')
    setMessage('')

    try {
      await api.del('orders.php', {
        id: Number(order.id),
      })

      setMessage(`Order #${order.id} deleted successfully.`)
      await loadData()
    } catch (err) {
      setError(err.message || 'Unable to delete order.')
    }
  }

  function closeForm() {
    setShowForm(false)
    setEditingId(null)
    setForm({ ...emptyForm })
  }

  async function handleSubmit(event) {
    event.preventDefault()

    setError('')
    setMessage('')

    if (editingId !== null) {
      if (!form.status) {
        setError('Please select an order status.')
        return
      }
    } else {
      if (!form.patient_id || !form.prescription_id) {
        setError('Please select a patient and prescription.')
        return
      }

      if (!form.order_date) {
        setError('Please select an order date.')
        return
      }

      if (
        !Number.isFinite(Number(form.total_amount)) ||
        Number(form.total_amount) <= 0
      ) {
        setError('Enter a valid order amount greater than zero.')
        return
      }
    }

    setSaving(true)

    try {
      if (editingId !== null) {
        await api.put('orders.php', {
          id: Number(editingId),
          status: form.status,
          due_date: form.due_date || null,
        })

        setMessage('Order updated successfully.')
      } else {
        await api.post('orders.php', {
          patient_id: Number(form.patient_id),
          prescription_id: Number(form.prescription_id),
          frame_description: form.frame_description.trim(),
          lens_type: form.lens_type.trim(),
          order_date: form.order_date,
          due_date: form.due_date || null,
          total_amount: Number(form.total_amount),
        })

        setMessage('Order created successfully.')
      }

      closeForm()
      await loadData()
    } catch (err) {
      setError(err.message || 'Unable to save order.')
    } finally {
      setSaving(false)
    }
  }

  const totalOrders = orders.length

  const pendingOrders = orders.filter(
    (order) => order.status === 'pending'
  ).length

  const readyOrders = orders.filter(
    (order) => order.status === 'ready_for_pickup'
  ).length

  const totalOutstanding = orders.reduce(
    (sum, order) => sum + getBalance(order),
    0
  )

  return (
    <div className="page-content orders-page">
      <div className="page-heading">
        <div>
          <span className="page-eyebrow">ORDER MANAGEMENT</span>
          <h1>Orders</h1>
          <p>
            Track eyeglass orders, fulfillment status, and balances.
          </p>
        </div>

        {canManage && (
          <button
            className="primary-button"
            onClick={openCreateForm}
          >
            <Plus size={18} />
            Create Order
          </button>
        )}
      </div>

      {error && <div className="alert-error">{error}</div>}
      {message && <div className="alert-success">{message}</div>}

      {!canManage && (
        <p className="orders-hint">
          You can view order records. Only front desk accounts can
          create and update orders.
        </p>
      )}

      <div className="orders-stats-grid">
        <article className="orders-stat-card">
          <ShoppingBag size={22} />
          <span>Total Orders</span>
          <strong>{totalOrders}</strong>
        </article>

        <article className="orders-stat-card">
          <ShoppingBag size={22} />
          <span>Pending Orders</span>
          <strong>{pendingOrders}</strong>
        </article>

        <article className="orders-stat-card">
          <ShoppingBag size={22} />
          <span>Ready for Pickup</span>
          <strong>{readyOrders}</strong>
        </article>

        <article className="orders-stat-card">
          <ShoppingBag size={22} />
          <span>Outstanding Balance</span>
          <strong>{formatMoney(totalOutstanding)}</strong>
        </article>
      </div>

      {showForm && canManage && (
        <section className="content-card orders-form-card">
          <div className="card-heading">
            <div>
              <h2>
                {editingId !== null ? 'Update Order' : 'Create New Order'}
              </h2>
              <p>
                {editingId !== null
                  ? 'Update the order status and due date.'
                  : "Enter the customer's eyeglass order details."}
              </p>
            </div>

            <button
              type="button"
              className="icon-button"
              onClick={closeForm}
            >
              <X size={20} />
            </button>
          </div>

          <form className="orders-form" onSubmit={handleSubmit}>
            {editingId === null ? (
              <>
                <label>
                  Patient
                  <select
                    name="patient_id"
                    value={form.patient_id}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select a patient</option>

                    {patients.map((patient) => (
                      <option key={patient.id} value={patient.id}>
                        {getPatientName(patient)}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Prescription
                  <select
                    name="prescription_id"
                    value={form.prescription_id}
                    onChange={handleChange}
                    required
                    disabled={!form.patient_id}
                  >
                    <option value="">
                      {form.patient_id
                        ? 'Select a prescription'
                        : 'Select a patient first'}
                    </option>

                    {availablePrescriptions.map((prescription) => (
                      <option
                        key={prescription.id}
                        value={prescription.id}
                      >
                        Prescription #{prescription.id} —{' '}
                        {formatDate(prescription.prescription_date)}
                      </option>
                    ))}
                  </select>
                </label>

                {form.patient_id &&
                  availablePrescriptions.length === 0 && (
                    <p className="orders-hint orders-full-width">
                      This patient has no available prescription.
                      Create a prescription first.
                    </p>
                  )}

                {selectedPrescription && (
                  <div className="orders-prescription-summary orders-full-width">
                    <strong>
                      Selected Prescription #{selectedPrescription.id}
                    </strong>

                    <span>
                      Right Eye: {selectedPrescription.right_sphere} /{' '}
                      {selectedPrescription.right_cylinder}
                    </span>

                    <span>
                      Left Eye: {selectedPrescription.left_sphere} /{' '}
                      {selectedPrescription.left_cylinder}
                    </span>
                  </div>
                )}

                <label>
                  Frame Description
                  <input
                    type="text"
                    name="frame_description"
                    value={form.frame_description}
                    onChange={handleChange}
                    placeholder="Enter frame description"
                    required
                  />
                </label>

                <label>
                  Lens Type
                  <input
                    type="text"
                    name="lens_type"
                    value={form.lens_type}
                    onChange={handleChange}
                    placeholder="Enter lens type"
                    required
                  />
                </label>

                <label>
                  Order Date
                  <input
                    type="date"
                    name="order_date"
                    value={form.order_date}
                    onChange={handleChange}
                    required
                  />
                </label>

                <label>
                  Due Date
                  <input
                    type="date"
                    name="due_date"
                    value={form.due_date}
                    onChange={handleChange}
                  />
                </label>

                <label className="orders-full-width">
                  Total Amount (PHP)
                  <input
                    type="number"
                    name="total_amount"
                    min="0.01"
                    step="0.01"
                    value={form.total_amount}
                    onChange={handleChange}
                    placeholder="Enter total order amount"
                    required
                  />
                </label>
              </>
            ) : (
              <>
                <div className="orders-edit-summary orders-full-width">
                  <strong>Order #{editingId}</strong>
                  <span>
                    {patientMap[String(form.patient_id)] ||
                      `Patient #${form.patient_id}`}
                  </span>
                  <span>
                    {form.frame_description} — {form.lens_type}
                  </span>
                  <span>
                    Total: {formatMoney(form.total_amount)}
                  </span>
                </div>

                <label>
                  Order Status
                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                    required
                  >
                    {orderStatuses.map((status) => (
                      <option key={status} value={status}>
                        {formatStatus(status)}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Due Date
                  <input
                    type="date"
                    name="due_date"
                    value={form.due_date}
                    onChange={handleChange}
                  />
                </label>

                <p className="orders-hint orders-full-width">
                  The backend allows updating only the order status
                  and due date for existing orders.
                </p>
              </>
            )}

            <div className="form-actions orders-full-width">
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
                {saving
                  ? 'Saving...'
                  : editingId !== null
                    ? 'Update Order'
                    : 'Save Order'}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="content-card orders-list-card">
        <div className="card-heading">
          <div>
            <h2>Order Records</h2>
            <p>{orders.length} order(s) recorded</p>
          </div>

         <div className="orders-filters">
  <select
    value={selectedStatus}
    onChange={(event) => {
  setSelectedStatus(event.target.value)
  setCurrentPage(1)
}}
  >
    <option value="all">All Statuses</option>
    <option value="pending">Pending</option>
    <option value="processing">Processing</option>
    <option value="ready_for_pickup">Ready for Pickup</option>
    <option value="completed">Completed</option>
    <option value="cancelled">Cancelled</option>
  </select>

  <div className="search-box">
    <Search size={18} />
    <input
      type="search"
      placeholder="Search orders..."
      value={search}
      onChange={(event) => {
  setSearch(event.target.value)
  setCurrentPage(1)
}}
    />
   </div>
 </div>
</div>

        {loading ? (
          <div className="loading-state">Loading orders...</div>
        ) : (
          <div className="patients-table-wrap">
            <table className="patients-table orders-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Patient</th>
                  <th>Frame</th>
                  <th>Lens</th>
                  <th>Order Date</th>
                  <th>Due Date</th>
                  <th>Status</th>
                  <th>Total</th>
                  <th>Paid</th>
                  <th>Balance</th>
                  {canManage && <th>Action</th>}
                </tr>
              </thead>

              <tbody>
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td
                      colSpan={canManage ? 11 : 10}
                      className="patient-empty"
                    >
                      No order records found.
                    </td>
                  </tr>
                ) : (
                  paginatedOrders.map((order) => (
                    <tr key={order.id}>
                      <td>
                        <strong>#{order.id}</strong>
                      </td>

                      <td>
                        {patientMap[String(order.patient_id)] ||
                          `Patient #${order.patient_id}`}
                      </td>

                      <td>{order.frame_description}</td>
                      <td>{order.lens_type}</td>
                      <td>{formatDate(order.order_date)}</td>
                      <td>{formatDate(order.due_date)}</td>

                      <td>
                        <span
                          className={`order-status status-${order.status}`}
                        >
                          {formatStatus(order.status)}
                        </span>
                      </td>

                      <td>{formatMoney(order.total_amount)}</td>
                      <td>{formatMoney(getPaid(order))}</td>
                      <td>
                        <strong>{formatMoney(getBalance(order))}</strong>
                      </td>

                      {canManage && (
                        <td>
                          <button
                            type="button"
                            className="patient-edit-button"
                            onClick={() => openEditForm(order)}
                            title="Update order"
                          >
                            <Edit size={15} />
                          </button>
                          <button
                            type="button"
                            className="patient-delete-button"
                            onClick={() => handleDelete(order)}
                            title="Delete order"
                          >
                            <Trash2 size={15} />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
                    </div>
        )}

        {!loading && filteredOrders.length > 0 && (
          <div className="orders-pagination">
            <span>
              Showing{' '}
              {(currentPage - 1) * pageSize + 1}–{Math.min(
                currentPage * pageSize,
                filteredOrders.length
              )}{' '}
              of {filteredOrders.length} orders
            </span>

            <div>
              <button
                type="button"
                className="secondary-button"
                onClick={() =>
                  setCurrentPage((page) => Math.max(1, page - 1))
                }
                disabled={currentPage === 1}
              >
                Previous
              </button>

              <span>
                Page {currentPage} of {totalPages}
              </span>

              <button
                type="button"
                className="secondary-button"
                onClick={() =>
                  setCurrentPage((page) =>
                    Math.min(totalPages, page + 1)
                  )
                }
                disabled={currentPage === totalPages}
              >
                Next
              </button>
            </div>
                    </div>
        )}
      </section>
    </div>
  )
}
