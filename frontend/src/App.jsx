
import { useEffect, useState } from 'react'
import {
  Activity, Bell, ChartNoAxesCombined, ChevronDown,
  Eye, Glasses, LayoutDashboard, LogOut, Menu,
  Package, Search, Settings, ShieldCheck, ShoppingBag,
  Users, Wallet, EyeOff
} from 'lucide-react'

import PaymentsPage from './PaymentsPage.jsx'
import { api } from './api.js'

// Defines the sidebar navigation items and their icons.
const navigation = [
  { name: 'Dashboard', icon: LayoutDashboard },
  { name: 'Patients', icon: Users },
  { name: 'Prescriptions', icon: Eye },
  { name: 'Orders', icon: ShoppingBag },
  { name: 'Payments', icon: Wallet },
  { name: 'Reports', icon: ChartNoAxesCombined },
  { name: 'Settings', icon: Settings },
]

// Converts different API response formats into an array of records.
function getRows(result) {
  if (Array.isArray(result)) return result
  if (Array.isArray(result?.data)) return result.data
  if (Array.isArray(result?.patients)) return result.patients
  if (Array.isArray(result?.orders)) return result.orders
  if (Array.isArray(result?.payments)) return result.payments
  if (Array.isArray(result?.prescriptions)) return result.prescriptions
  return []
}

// LOGIN COMPONENT
// Displays the login form and authenticates clinic staff.
function Login({ onLogin }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Sends the username and password to the PHP authentication API.
  async function submit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const result = await api.post('auth.php', { username, password })
      onLogin(result.user)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="login-page">
      <div className="login-glow glow-one" />
      <div className="login-glow glow-two" />

      <div className="login-brand">
        <div className="brand-icon"><Glasses size={30} /></div>
        <div>
          <h1>SalaminLumina</h1>
          <p>SEE CLEARLY. LIVE BEAUTIFULLY.</p>
        </div>
      </div>

      <section className="login-layout">
        <div className="login-intro">
          <span className="eyebrow">YOUR VISION, OUR PASSION</span>
          <h2>Where clarity meets <em>elegance.</em></h2>
          <p>
            A refined space to manage your optical clinic,
            care for your patients, and deliver exceptional vision.
          </p>
          <div className="intro-line">
            <ShieldCheck size={19} />
            <span>Secure clinic management portal</span>
          </div>
        </div>

        <div className="login-card">
          <div className="login-card-heading">
            <span className="small-label">WELCOME BACK</span>
            <h2>Sign in to your account</h2>
            <p>Enter your credentials to access your workspace.</p>
          </div>

          <form onSubmit={submit}>
            <label htmlFor="username">Username</label>
            <div className="login-input">
              <Users size={18} />
              <input
                id="username"
                value={username}
                onChange={e => setUsername(e.target.value)}
                placeholder="Enter your username"
                autoComplete="username"
                required
              />
            </div>

            <label htmlFor="password">Password</label>
            <div className="login-input">
              <ShieldCheck size={18} />
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            {error && <div className="login-error">{error}</div>}

            <button className="login-submit" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign in to workspace'}
              {!loading && <span>→</span>}
            </button>
          </form>

          <div className="login-security">
            <ShieldCheck size={15} />
            Your session is protected and secure
          </div>
        </div>
      </section>

      <footer className="login-footer">
        © {new Date().getFullYear()} SalaminLumina · Optical Clinic Management
      </footer>
    </main>
  )
}

// PATIENT MANAGEMENT COMPONENT
// Allows staff to view patient records and front desk staff to manage them.
function PatientsPage({ user }) {
  const [patients, setPatients] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)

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

  // Saves a new patient or updates an existing patient in the database.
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
    const fullName =
      `${patient.first_name || ''} ${patient.last_name || ''}`.toLowerCase()

    return (
      fullName.includes(searchTerm.toLowerCase()) ||
      String(patient.phone || '').toLowerCase().includes(searchTerm.toLowerCase())
    )
  })

  return (
    <div className="patients-page">
      <div className="welcome-row">
        <div>
          <span className="small-label">PATIENT RECORDS</span>
          <h1>Patients Management</h1>
          <p>Manage and view your optical clinic patient records.</p>
        </div>

        {canManage && (
          <button className="login-submit patient-add-button" onClick={openAddForm}>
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
              <h2>{editingId !== null ? 'Edit Patient' : 'Add New Patient'}</h2>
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
              <button type="submit" className="login-submit" disabled={saving}>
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
            onChange={e => setSearchTerm(e.target.value)}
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
                {filteredPatients.map(patient => (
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
                            {deletingId === patient.id ? 'Deleting...' : 'Delete'}
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

// MAIN DASHBOARD COMPONENT
// Displays the sidebar, top navigation, dashboard statistics and selected pages.
function Dashboard({ user, onLogout }) {
  const [activePage, setActivePage] = useState('Dashboard')
  const [stats, setStats] = useState({
    patients: 0,
    prescriptions: 0,
    orders: 0,
    payments: 0,
  })
  const [menuOpen, setMenuOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [notice, setNotice] = useState('')

  // Loads record counts from the different PHP API endpoints.
  useEffect(() => {
    let active = true

    async function loadStats() {
      const endpoints = [
        ['patients', 'patients.php'],
        ['prescriptions', 'prescriptions.php'],
        ['orders', 'orders.php'],
        ['payments', 'payments.php'],
      ]

      const results = await Promise.allSettled(
        endpoints.map(([, endpoint]) => api.get(endpoint))
      )

      if (!active) return

      const next = {
        patients: 0,
        prescriptions: 0,
        orders: 0,
        payments: 0,
      }

      results.forEach((result, index) => {
        if (result.status === 'fulfilled') {
          const key = endpoints[index][0]
          next[key] = getRows(result.value).length
        }
      })

      setStats(next)
    }

    loadStats()
    return () => { active = false }
  }, [])

  // Ends the current PHP session and returns the user to the login page.
  async function logout() {
    try {
      await api.del('auth.php')
      onLogout()
    } catch (err) {
      setNotice(err.message)
    }
  }

  // Defines the information displayed in the dashboard statistic cards.
  const cards = [
    {
      label: 'Total Patients',
      value: stats.patients,
      icon: Users,
      color: 'green',
      detail: 'Registered patient records',
    },
    {
      label: 'Prescriptions',
      value: stats.prescriptions,
      icon: Eye,
      color: 'gold',
      detail: 'Prescription records',
    },
    {
      label: 'Active Orders',
      value: stats.orders,
      icon: Package,
      color: 'blue',
      detail: 'Total order records',
    },
    {
      label: 'Payment Records',
      value: stats.payments,
      icon: Wallet,
      color: 'purple',
      detail: 'Recorded transactions',
    },
  ]

  return (
    <main className="dashboard-shell">
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-icon"><Glasses size={25} /></div>
          <div>
            <h2>SalaminLumina</h2>
            <span>OPTICAL CLINIC</span>
          </div>
        </div>

        <div className="sidebar-caption">WORKSPACE</div>

        <nav className="sidebar-nav">
          {navigation.map(item => {
            const Icon = item.icon
            return (
              <button
                key={item.name}
                className={`nav-link ${activePage === item.name ? 'active' : ''}`}
                onClick={() => {
                  setActivePage(item.name)
                  setMenuOpen(false)
                }}
              >
                <Icon size={19} />
                <span>{item.name}</span>
                {activePage === item.name && <span className="nav-indicator" />}
              </button>
            )
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-support">
            <Activity size={20} />
            <div>
              <strong>Clinic workspace</strong>
              <span>Management portal</span>
            </div>
          </div>

          <button className="logout-link" onClick={logout}>
            <LogOut size={18} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <section className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label="Toggle menu"
            >
              <Menu size={22} />
            </button>
            <div>
              <span className="breadcrumb">Workspace /</span>
              <strong>{activePage}</strong>
            </div>
          </div>

          <div className="topbar-right">
            <div className="search-box">
              <Search size={17} />
              <input
                placeholder="Search workspace..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>

            <button className="icon-button" aria-label="Notifications">
              <Bell size={19} />
              <i />
            </button>

            <div className="profile-menu">
              <div className="avatar">
                {(user?.full_name || 'U').charAt(0).toUpperCase()}
              </div>
              <div className="profile-info">
                <strong>{user?.full_name || user?.username}</strong>
                <span>{user?.role || 'Staff'}</span>
              </div>
              <ChevronDown size={16} />
            </div>
          </div>
        </header>

        <div className="page-content">
          {notice && <div className="dashboard-error">{notice}</div>}

          {activePage === 'Dashboard' ? (
            <>
              <div className="welcome-row">
                <div>
                  <span className="small-label">YOUR CLINIC AT A GLANCE</span>
                  <h1>Good day, {user?.full_name || 'Welcome'}.</h1>
                  <p>Here's what's happening at your optical clinic today.</p>
                </div>
                <div className="date-chip">
                  <Activity size={17} />
                  Clinic overview
                </div>
              </div>

              <div className="stats-grid">
                {cards.map(card => {
                  const Icon = card.icon
                  return (
                    <article className="stat-card glass-card" key={card.label}>
                      <div className={`stat-icon ${card.color}`}>
                        <Icon size={21} />
                      </div>
                      <span className="stat-label">{card.label}</span>
                      <strong className="stat-value">
                        {card.value.toLocaleString()}
                      </strong>
                      <span className="stat-detail">{card.detail}</span>
                    </article>
                  )
                })}
              </div>

              <div className="dashboard-grid">
                <section className="content-card glass-card overview-card">
                  <div className="section-heading">
                    <div>
                      <span className="small-label">YOUR OPERATIONS</span>
                      <h2>Clinic overview</h2>
                    </div>
                    <span className="live-indicator">System overview</span>
                  </div>

                  <div className="overview-list">
                    {[
                      ['Patients', stats.patients, Users],
                      ['Prescriptions', stats.prescriptions, Eye],
                      ['Orders', stats.orders, Package],
                      ['Payments', stats.payments, Wallet],
                    ].map(([label, value, Icon]) => (
                      <div className="overview-item" key={label}>
                        <div className="overview-icon"><Icon size={19} /></div>
                        <span>{label}</span>
                        <strong>{value.toLocaleString()}</strong>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="content-card glass-card welcome-card">
                  <div className="welcome-art">
                    <Glasses size={65} strokeWidth={1.2} />
                  </div>
                  <span className="small-label">SALAMINLUMINA</span>
                  <h2>See life in a clearer light.</h2>
                  <p>
                    Keep your patients, prescriptions, orders and
                    payments organized in one beautiful workspace.
                  </p>
                  <div className="welcome-decoration">VISION · CARE · CLARITY</div>
                </section>
              </div>

              <section className="content-card glass-card quick-actions">
                <div className="section-heading">
                  <div>
                    <span className="small-label">GET STARTED</span>
                    <h2>Quick access</h2>
                  </div>
                </div>
                <div className="quick-grid">
                  {navigation.slice(1, 5).map(item => {
                    const Icon = item.icon
                    return (
                      <button
                        key={item.name}
                        className="quick-action"
                        onClick={() => setActivePage(item.name)}
                      >
                        <Icon size={21} />
                        <span>{item.name}</span>
                        <span className="quick-arrow">→</span>
                      </button>
                    )
                  })}
                </div>
              </section>
            </>
          ) : activePage === 'Patients' ? (
            <PatientsPage user={user} />
          ) : activePage === 'Payments' ? (
            <PaymentsPage user={user} />
          ) : (
            <section className="content-card glass-card page-placeholder">
              <div className="stat-icon green">
                {(() => {
                  const Icon = navigation.find(n => n.name === activePage)?.icon || LayoutDashboard
                  return <Icon size={25} />
                })()}
              </div>
              <span className="small-label">SALAMINLUMINA WORKSPACE</span>
              <h1>{activePage}</h1>
              <p>
                Your {activePage.toLowerCase()} workspace is ready for
                development. We'll connect this section to its PHP API next.
              </p>
              <button className="back-button" onClick={() => setActivePage('Dashboard')}>
                Back to dashboard
              </button>
            </section>
          )}
        </div>
      </section>
    </main>
  )
}

// ROOT APPLICATION COMPONENT
// Checks the user's existing login session and displays Login or Dashboard.
export default function App() {
  const [user, setUser] = useState(null)
  const [checking, setChecking] = useState(true)

  // Checks the PHP session when the application first loads.
  useEffect(() => {
    let active = true

    api.get('auth.php')
      .then(result => {
        if (active && result.logged_in) setUser(result.user)
      })
      .catch(() => {})
      .finally(() => {
        if (active) setChecking(false)
      })

    return () => { active = false }
  }, [])

  // Displays a loading screen while the session is being checked.
  if (checking) {
    return (
      <div className="loading-screen">
        <Glasses size={38} />
        <h2>SalaminLumina</h2>
        <p>Preparing your workspace...</p>
      </div>
    )
  }

  // Displays the dashboard for logged-in users and login for guests.
  return user
    ? <Dashboard user={user} onLogout={() => setUser(null)} />
    : <Login onLogin={setUser} />
}
