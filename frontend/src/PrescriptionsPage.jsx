
import { useEffect, useMemo, useState } from 'react'
import {
  Eye,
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
    result?.prescriptions ||
    result?.patients ||
    []
  )
}

function getPatientName(patient) {
  return `${patient?.first_name || ''} ${patient?.last_name || ''}`.trim()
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

const emptyForm = {
  patient_id: '',
  right_sphere: '',
  right_cylinder: '',
  right_axis: '',
  left_sphere: '',
  left_cylinder: '',
  left_axis: '',
  pd: '',
  prescription_date: '',
  notes: '',
}

export default function PrescriptionsPage({ user }) {
  const [prescriptions, setPrescriptions] = useState([])
  const [patients, setPatients] = useState([])

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)

  const [search, setSearch] = useState('')
  const [selectedPatientId, setSelectedPatientId] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)

  const [form, setForm] = useState(emptyForm)

  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const canManage = user?.role === 'optometrist'

  async function loadData() {
    setLoading(true)
    setError('')

    try {
      const [prescriptionResult, patientResult] =
        await Promise.all([
          api.get('prescriptions.php'),
          api.get('patients.php'),
        ])

      setPrescriptions(getRows(prescriptionResult))
      setPatients(getRows(patientResult))
    } catch (err) {
      setError(err.message || 'Unable to load prescriptions.')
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

  const filteredPrescriptions = useMemo(() => {
  const keyword = search.toLowerCase().trim()

  return prescriptions.filter((prescription) => {
    const patientName =
      patientMap[String(prescription.patient_id)] || ''

    const matchesPatient =
      !selectedPatientId ||
      String(prescription.patient_id) === selectedPatientId

    const matchesSearch =
      !keyword ||
      String(prescription.id).includes(keyword) ||
      String(prescription.patient_id).includes(keyword) ||
      patientName.toLowerCase().includes(keyword) ||
      String(prescription.prescription_date || '')
        .toLowerCase()
        .includes(keyword)

    return matchesPatient && matchesSearch
  })
}, [prescriptions, patientMap, search, selectedPatientId])

  function handleChange(event) {
    const { name, value } = event.target

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  function openCreateForm() {
    setEditingId(null)
    setForm({ ...emptyForm })
    setError('')
    setMessage('')
    setShowForm(true)
  }

  function openEditForm(prescription) {
    setEditingId(prescription.id)

    setForm({
      patient_id: String(prescription.patient_id || ''),
      right_sphere: prescription.right_sphere ?? '',
      right_cylinder: prescription.right_cylinder ?? '',
      right_axis: prescription.right_axis ?? '',
      left_sphere: prescription.left_sphere ?? '',
      left_cylinder: prescription.left_cylinder ?? '',
      left_axis: prescription.left_axis ?? '',
      pd: prescription.pd ?? '',
      prescription_date: prescription.prescription_date || '',
      notes: prescription.notes || '',
    })

    setError('')
    setMessage('')
    setShowForm(true)
  }

  function closeForm() {
    setShowForm(false)
    setEditingId(null)
    setForm({ ...emptyForm })
  }

  function optionalNumber(value) {
    return value === '' ? null : Number(value)
  }

  async function handleSubmit(event) {
    event.preventDefault()

    setError('')
    setMessage('')

    if (!form.patient_id) {
      setError('Please select a patient.')
      return
    }

    if (!form.prescription_date) {
      setError('Please select a prescription date.')
      return
    }

    const requiredNumbers = [
      form.right_sphere,
      form.right_cylinder,
      form.left_sphere,
      form.left_cylinder,
    ]

    if (requiredNumbers.some((value) => value === '' || !Number.isFinite(Number(value)))) {
      setError('Please enter valid sphere and cylinder values for both eyes.')
      return
    }

    const payload = {
      patient_id: Number(form.patient_id),

      right_sphere: Number(form.right_sphere),
      right_cylinder: Number(form.right_cylinder),
      right_axis: optionalNumber(form.right_axis),

      left_sphere: Number(form.left_sphere),
      left_cylinder: Number(form.left_cylinder),
      left_axis: optionalNumber(form.left_axis),

      pd: optionalNumber(form.pd),

      prescription_date: form.prescription_date,
      notes: form.notes.trim(),
    }

    setSaving(true)

    try {
      if (editingId !== null) {
        await api.put('prescriptions.php', {
          id: Number(editingId),
          ...payload,
        })

        setMessage('Prescription updated successfully.')
      } else {
        await api.post('prescriptions.php', payload)

        setMessage('Prescription created successfully.')
      }

      closeForm()
      await loadData()
    } catch (err) {
      setError(err.message || 'Unable to save prescription.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(prescription) {
    const confirmed = window.confirm(
      `Delete prescription #${prescription.id}?`
    )

    if (!confirmed) return

    setError('')
    setMessage('')
    setDeletingId(prescription.id)

    try {
      await api.del('prescriptions.php', {
        id: Number(prescription.id),
      })

      setMessage('Prescription deleted successfully.')
      await loadData()
    } catch (err) {
      setError(err.message || 'Unable to delete prescription.')
    } finally {
      setDeletingId(null)
    }
  }

  function getEyeValues(prescription, side) {
    return [
      prescription[`${side}_sphere`] ?? '—',
      prescription[`${side}_cylinder`] ?? '—',
      prescription[`${side}_axis`] ?? '—',
    ].join(' / ')
  }

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <span className="page-eyebrow">CLINICAL MANAGEMENT</span>
          <h1>Prescriptions</h1>
          <p>
            Manage patient eye prescriptions and optical measurements.
          </p>
        </div>

        {canManage && (
          <button
            className="primary-button"
            onClick={openCreateForm}
          >
            <Plus size={18} />
            Add Prescription
          </button>
        )}
      </div>

      {error && <div className="alert-error">{error}</div>}
      {message && <div className="alert-success">{message}</div>}

      {!canManage && (
        <p className="prescription-hint">
          You can view prescription records. Only optometrists can
          create, edit, or delete prescriptions.
        </p>
      )}

      {showForm && canManage && (
        <section className="content-card prescription-form-card">
          <div className="card-heading">
            <div>
              <h2>
                {editingId !== null
                  ? 'Edit Prescription'
                  : 'New Prescription'}
              </h2>
              <p>Enter the patient's prescription information.</p>
            </div>

            <button
              type="button"
              className="icon-button"
              onClick={closeForm}
            >
              <X size={20} />
            </button>
          </div>

          <form
            className="prescription-form"
            onSubmit={handleSubmit}
          >
            <label className="prescription-full-width">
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

            <div className="prescription-eye-grid prescription-full-width">
              <div className="prescription-eye-card">
                <h3>Right Eye (OD)</h3>

                <label>
                  Sphere
                  <input
                    type="number"
                    name="right_sphere"
                    step="0.01"
                    value={form.right_sphere}
                    onChange={handleChange}
                    placeholder="Example: -1.25"
                    required
                  />
                </label>

                <label>
                  Cylinder
                  <input
                    type="number"
                    name="right_cylinder"
                    step="0.01"
                    value={form.right_cylinder}
                    onChange={handleChange}
                    placeholder="Example: -0.50"
                    required
                  />
                </label>

                <label>
                  Axis
                  <input
                    type="number"
                    name="right_axis"
                    min="0"
                    max="180"
                    value={form.right_axis}
                    onChange={handleChange}
                    placeholder="0–180"
                  />
                </label>
              </div>

              <div className="prescription-eye-card">
                <h3>Left Eye (OS)</h3>

                <label>
                  Sphere
                  <input
                    type="number"
                    name="left_sphere"
                    step="0.01"
                    value={form.left_sphere}
                    onChange={handleChange}
                    placeholder="Example: -1.00"
                    required
                  />
                </label>

                <label>
                  Cylinder
                  <input
                    type="number"
                    name="left_cylinder"
                    step="0.01"
                    value={form.left_cylinder}
                    onChange={handleChange}
                    placeholder="Example: -0.25"
                    required
                  />
                </label>

                <label>
                  Axis
                  <input
                    type="number"
                    name="left_axis"
                    min="0"
                    max="180"
                    value={form.left_axis}
                    onChange={handleChange}
                    placeholder="0–180"
                  />
                </label>
              </div>
            </div>

            <div className="prescription-extra-grid prescription-full-width">
              <label>
                Pupillary Distance (PD)
                <input
                  type="number"
                  name="pd"
                  step="0.01"
                  value={form.pd}
                  onChange={handleChange}
                  placeholder="Optional"
                />
              </label>

              <label>
                Prescription Date
                <input
                  type="date"
                  name="prescription_date"
                  value={form.prescription_date}
                  onChange={handleChange}
                  required
                />
              </label>
            </div>

            <label className="prescription-full-width">
              Notes
              <textarea
                name="notes"
                rows="3"
                value={form.notes}
                onChange={handleChange}
                placeholder="Additional prescription notes..."
              />
            </label>

            <div className="form-actions prescription-full-width">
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
                    ? 'Update Prescription'
                    : 'Save Prescription'}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="content-card prescription-list-card">
        <div className="card-heading">
          <div>
            <h2>Prescription Records</h2>
            <p>
              {prescriptions.length} prescription(s) recorded
            </p>
          </div>

                    <div className="prescription-filters">
            <select
              value={selectedPatientId}
              onChange={(event) => setSelectedPatientId(event.target.value)}
            >
              <option value="">All Patients</option>

              {patients.map((patient) => (
                <option key={patient.id} value={patient.id}>
                  {getPatientName(patient)}
                </option>
              ))}
            </select>

            <div className="search-box">
              <Search size={18} />
              <input
                type="search"
                placeholder="Search prescriptions..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="loading-state">
            Loading prescriptions...
          </div>
        ) : (
          <div className="patients-table-wrap">
            <table className="patients-table prescriptions-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Patient</th>
                  <th>Right Eye (SPH / CYL / AXIS)</th>
                  <th>Left Eye (SPH / CYL / AXIS)</th>
                  <th>PD</th>
                  <th>Date</th>
                  {canManage && <th>Actions</th>}
                </tr>
              </thead>

              <tbody>
                {filteredPrescriptions.length === 0 ? (
                  <tr>
                    <td
                      colSpan={canManage ? 7 : 6}
                      className="patient-empty"
                    >
                      No prescription records found.
                    </td>
                  </tr>
                ) : (
                  filteredPrescriptions.map((prescription) => (
                    <tr key={prescription.id}>
                      <td>
                        <strong>#{prescription.id}</strong>
                      </td>

                      <td>
                        {patientMap[String(prescription.patient_id)] ||
                          `Patient #${prescription.patient_id}`}
                      </td>

                      <td>
                        <span className="prescription-value">
                          {getEyeValues(prescription, 'right')}
                        </span>
                      </td>

                      <td>
                        <span className="prescription-value">
                          {getEyeValues(prescription, 'left')}
                        </span>
                      </td>

                      <td>{prescription.pd ?? '—'}</td>

                      <td>
                        {formatDate(prescription.prescription_date)}
                      </td>

                      {canManage && (
                        <td>
                          <div className="patient-actions">
                            <button
                              type="button"
                              className="patient-edit-button"
                              onClick={() => openEditForm(prescription)}
                              title="Edit prescription"
                            >
                              <Edit size={15} />
                            </button>

                            <button
                              type="button"
                              className="patient-delete-button"
                              onClick={() => handleDelete(prescription)}
                              disabled={deletingId === prescription.id}
                              title="Delete prescription"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
