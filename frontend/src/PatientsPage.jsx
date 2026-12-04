
import { useEffect, useState } from 'react'
import { Search } from 'lucide-react'
import { api } from './api.js'

// Converts different API response formats into an array of patient records.
function getRows(result) {
  if (Array.isArray(result)) return result
  if (Array.isArray(result?.data)) return result.data
  if (Array.isArray(result?.patients)) return result.patients
  return []
}

// PATIENT MANAGEMENT COMPONENT
// Allows staff to view patient records and front desk staff to manage them.
export default function PatientsPage({ user }) {
  const [patients, setPatients] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)

  // Pagination settings.
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 20

  // Default values used when adding a new patient.
  const emptyForm = {
    first_name: '',
    last_name: '',
    date_of_birth: '',
    sex: '',
    phone: '',
    address: '',
  }

  const [form, setForm] = useState(emptyForm)

  // Checks whether the logged-in user has permission to manage patients.
  const canManage = user?.role === 'front_desk'

  // Retrieves patient records from the PHP API.
  async function loadPatients() {
    setLoading(true)
    setError('')

    try {
      const result = await api.get('patients.php')
      setPatients(getRows(result))
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // Automatically loads patient records when the page opens.
  useEffect(() => {
    loadPatients()
  }, [])

  // Updates the patient form whenever an input field changes.
  function updateField(e) {
    const { name, value } = e.target
    setForm(previous => ({ ...previous, [name]: value }))
  }

  // Opens a blank form for registering a new patient.
  function openAddForm() {
    setEditingId(null)
    setForm({ ...emptyForm })
    setMessage('')
    setError('')
    setShowForm(true)
  }

  // Loads an existing patient's information into the form for editing.
  function openEditForm(patient) {
    setEditingId(patient.id)
    setForm({
      first_name: patient.first_name || '',
      last_name: patient.last_name || '',
      date_of_birth: patient.date_of_birth || '',
      sex: patient.sex || '',
      phone: patient.phone || '',
      address: patient.address || '',
    })
    setMessage('')
    setError('')
    setShowForm(true)
  }

  // Saves a new patient or updates an existing patient.
  async function submitPatient(e) {
    e.preventDefault()
    setError('')
    setMessage('')
    setSaving(true)

    try {
      if (editingId !== null) {
        await api.put('patients.php', {
          ...form,
          id: editingId,
        })
        setMessage('Patient updated successfully.')
      } else {
        await api.post('patients.php', form)
        setMessage('Patient added successfully.')
      }

      setShowForm(false)
      setForm({ ...emptyForm })
      setEditingId(null)
      setCurrentPage(1)
      await loadPatients()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  // Asks for confirmation before deleting a patient record.
  async function deletePatient(patient) {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${patient.first_name} ${patient.last_name}? This action cannot be undone.`
    )

    if (!confirmed) return

    setError('')
    setMessage('')
    setDeletingId(patient.id)

    try {
      await api.del('patients.php', { id: patient.id })
      setMessage('Patient deleted successfully.')
      await loadPatients()
    } catch (err) {
      setError(err.message)
    } finally {
      setDeletingId(null)
    }
  }

  // Filters patient records by name or phone number.
  const filteredPatients = patients.filter(patient => {
    const keyword = searchTerm.toLowerCase().trim()

    const fullName =
      `${patient.first_name || ''} ${patient.last_name || ''}`.toLowerCase()

    return (
      fullName.includes(keyword) ||
      String(patient.phone || '').toLowerCase().includes(keyword)
    )
  })

  // Calculates the number of pages and records for the current page.
  const totalPages = Math.max(
    1,
    Math.ceil(filteredPatients.length / pageSize)
  )

  const paginatedPatients = filteredPatients.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  )

  // Keeps the current page valid when records are removed or filtered.
  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages)
    }
  }, [currentPage, totalPages])

  return (
    <div className="patients-page">
      <div className="welcome-row">
        <div>
          <span className="small-label">PATIENT RECORDS</span>
          <h1>Patients Management</h1>
          <p>Manage and view your optical clinic patient records.</p>
        </div>

        {canManage && (
          <button
            className="login-submit patient-add-button"
            onClick={openAddForm}
          >
            + Add Patient
          </button>
        )}
      </div>

      {message && <div className="patient-success">{message}</div>}
      {error && <div className="dashboard-error">{error}</div>}

      {showForm && canManage && (
        <section className="content-card glass-card patient-form-card">
          <div className="section-heading">
            <div>
              <span className="small-label">
                {editingId !== null ? 'UPDATE RECORD' : 'NEW RECORD'}
              </span>
              <h2>
                {editingId !== null ? 'Edit Patient' : 'Add New Patient'}
              </h2>
            </div>
          </div>

          <form onSubmit={submitPatient} className="patient-form">
            <label>
              First Name *
              <input
                name="first_name"
                value={form.first_name}
                onChange={updateField}
                required
              />
            </label>

            <label>
              Last Name *
              <input
                name="last_name"
                value={form.last_name}
                onChange={updateField}
                required
              />
            </label>

            <label>
              Date of Birth
              <input
                type="date"
                name="date_of_birth"
                value={form.date_of_birth}
                onChange={updateField}
              />
            </label>

            <label>
              Sex
              <select name="sex" value={form.sex} onChange={updateField}>
                <option value="">Select sex</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </label>

            <label>
              Phone Number
              <input
                name="phone"
                value={form.phone}
                onChange={updateField}
                placeholder="09XXXXXXXXX"
              />
            </label>

            <label>
              Address
              <input
                name="address"
                value={form.address}
                onChange={updateField}
                placeholder="Patient address"
              />
            </label>

            <div className="patient-form-actions">
              <button
                type="submit"
                className="login-submit"
                disabled={saving}
              >
                {saving
                  ? 'Saving...'
                  : editingId !== null
                    ? 'Save Changes'
                    : 'Save Patient'}
              </button>

              <button
                type="button"
                className="back-button"
                onClick={() => setShowForm(false)}
                disabled={saving}
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="content-card glass-card patient-list-card">
        <div className="section-heading">
          <div>
            <span className="small-label">CLINIC DATABASE</span>
            <h2>Registered Patients</h2>
          </div>

          <span className="live-indicator">
            {patients.length} patient(s)
          </span>
        </div>

        <div className="patients-search">
          <Search size={18} />
          <input
            value={searchTerm}
            onChange={e => {
              setSearchTerm(e.target.value)
              setCurrentPage(1)
            }}
            placeholder="Search by patient name or phone..."
          />
        </div>

        {loading ? (
          <p>Loading patient records...</p>
        ) : filteredPatients.length === 0 ? (
          <p className="patient-empty">
            {searchTerm
              ? 'No matching patients found.'
              : 'No patient records available yet.'}
          </p>
        ) : (
          <>
            <div className="patients-table-wrap">
              <table className="patients-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Patient Name</th>
                    <th>Date of Birth</th>
                    <th>Sex</th>
                    <th>Phone</th>
                    {canManage && <th>Action</th>}
                  </tr>
                </thead>

                <tbody>
                  {paginatedPatients.map(patient => (
                    <tr key={patient.id}>
                      <td>{patient.id}</td>
                      <td>
                        <strong>
                          {patient.first_name} {patient.last_name}
                        </strong>
                      </td>
                      <td>{patient.date_of_birth || '—'}</td>
                      <td>{patient.sex || '—'}</td>
                      <td>{patient.phone || '—'}</td>

                      {canManage && (
                        <td>
                          <div className="patient-actions">
                            <button
                              className="patient-edit-button"
                              onClick={() => openEditForm(patient)}
                            >
                              Edit
                            </button>

                            <button
                              className="patient-delete-button"
                              onClick={() => deletePatient(patient)}
                              disabled={deletingId === patient.id}
                            >
                              {deletingId === patient.id
                                ? 'Deleting...'
                                : 'Delete'}
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {filteredPatients.length > pageSize && (
              <div className="patients-pagination">
                <button
                  type="button"
                  onClick={() =>
                    setCurrentPage(previous => Math.max(1, previous - 1))
                  }
                  disabled={currentPage === 1}
                >
                  Previous
                </button>

                <span>
                  Page {currentPage} of {totalPages}
                  {' · '}
                  {filteredPatients.length} patients
                </span>

                <button
                  type="button"
                  onClick={() =>
                    setCurrentPage(previous =>
                      Math.min(totalPages, previous + 1)
                    )
                  }
                  disabled={currentPage === totalPages}
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  )
}
