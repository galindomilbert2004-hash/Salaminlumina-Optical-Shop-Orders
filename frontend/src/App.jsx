
import { useEffect, useState } from 'react'
import {
  Activity, Bell, ChartNoAxesCombined, ChevronDown,
  Eye, Glasses, LayoutDashboard, LogOut, Menu,
  Package, Search, Settings, ShieldCheck, ShoppingBag,
  Users, Wallet, EyeOff, Info
} from 'lucide-react'

import PaymentsPage from './PaymentsPage.jsx'
import PrescriptionsPage from './PrescriptionsPage.jsx'
import OrdersPage from './OrdersPage.jsx'
import PatientRecordsPage from './PatientsPage.jsx'
import ReportsPage from './ReportsPage.jsx'
import SettingsPage from './SettingsPage.jsx'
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


<div className="demo-accounts-info">
  <div className="demo-accounts-heading">
    <div className="demo-accounts-title">
      <Info size={17} />
      <h4>Demo Accounts</h4>
    </div>
    <span>For testing</span>
  </div>

  <div className="demo-account-item">
    <strong>Optometrist</strong>
    <p>Username: optometrist1</p>
    <p>Password: admin123</p>
  </div>

  <div className="demo-account-divider"></div>

  <div className="demo-account-item">
    <strong>Front Desk</strong>
    <p>Username: frontdesk1</p>
    <p>Password: tester123</p>
  </div>
</div>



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

  const [workspaceData, setWorkspaceData] = useState({
    patients: [],
    prescriptions: [],
    orders: [],
    payments: [],
  })

  const [showNotifications, setShowNotifications] = useState(false)
  const [showProfile, setShowProfile] = useState(false)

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
            const data = {
        patients: [],
        prescriptions: [],
        orders: [],
        payments: [],
      }

      results.forEach((result, index) => {
        if (result.status === 'fulfilled') {
          const key = endpoints[index][0]
          data[key] = getRows(result.value)
        }
      })

      setWorkspaceData(data)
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
  const searchTerm = search.trim().toLowerCase()

  const patientNames = Object.fromEntries(
    workspaceData.patients.map(patient => [
      Number(patient.id),
      `${patient.first_name || ''} ${patient.last_name || ''}`.trim()
    ])
  )

  const searchResults = searchTerm ? [
    ...workspaceData.patients
      .filter(patient =>
        `${patient.first_name} ${patient.last_name} ${patient.phone || ''}`
          .toLowerCase().includes(searchTerm)
      )
      .map(patient => ({
        type: 'Patient',
        title: `${patient.first_name} ${patient.last_name}`,
        detail: patient.phone || 'Patient record',
        page: 'Patients',
      })),

    ...workspaceData.prescriptions
      .filter(item =>
        `${item.id} ${patientNames[Number(item.patient_id)] || ''}`
          .toLowerCase().includes(searchTerm)
      )
      .map(item => ({
        type: 'Prescription',
        title: `Prescription #${item.id}`,
        detail: patientNames[Number(item.patient_id)] || 'Patient record',
        page: 'Prescriptions',
      })),

    ...workspaceData.orders
      .filter(item =>
        `${item.id} ${item.status || ''} ${item.frame_description || ''} ${patientNames[Number(item.patient_id)] || ''}`
          .toLowerCase().includes(searchTerm)
      )
      .map(item => ({
        type: 'Order',
        title: `Order #${item.id}`,
        detail: `${patientNames[Number(item.patient_id)] || 'Patient'} · ${item.status || 'Pending'}`,
        page: 'Orders',
      })),

    ...workspaceData.payments
      .filter(item =>
        `${item.id} ${item.order_id} ${item.payment_method || ''} ${item.payment_date || ''}`
          .toLowerCase().includes(searchTerm)
      )
      .map(item => ({
        type: 'Payment',
        title: `Payment #${item.id}`,
        detail: `Order #${item.order_id} · ₱${Number(item.amount || 0).toLocaleString()}`,
        page: 'Payments',
      })),
  ].slice(0, 12) : []

  const notifications = [
    ...workspaceData.orders
      .filter(order =>
        String(order.status || '').toLowerCase() === 'ready_for_pickup'
      )
      .map(order => ({
        id: `ready-${order.id}`,
        title: `Order #${order.id} is ready for pickup`,
        detail: patientNames[Number(order.patient_id)] || 'Patient',
      })),

    ...workspaceData.orders
      .filter(order => Number(order.balance_due) > 0)
      .map(order => ({
        id: `balance-${order.id}`,
        title: `Outstanding balance: ₱${Number(order.balance_due).toLocaleString()}`,
        detail: `Order #${order.id} · ${patientNames[Number(order.patient_id)] || 'Patient'}`,
      })),
  ]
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
            <div className="search-wrapper">
              <div className="search-box">
                <Search size={17} />
                <input
                  placeholder="Search patients, orders, payments..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
                {search && (
                  <button
                    className="search-clear"
                    onClick={() => setSearch('')}
                    aria-label="Clear search"
                  >
                    ×
                  </button>
                )}
              </div>

              {searchTerm && (
                <div className="workspace-search-results">
                  <div className="dropdown-heading">
                    Search results ({searchResults.length})
                  </div>

                  {searchResults.length ? searchResults.map((item, index) => (
                    <button
                      className="workspace-result"
                      key={`${item.type}-${index}`}
                      onClick={() => {
                        setActivePage(item.page)
                        setSearch('')
                      }}
                    >
                      <span className="result-type">{item.type}</span>
                      <strong>{item.title}</strong>
                      <small>{item.detail}</small>
                    </button>
                  )) : (
                    <p className="dropdown-empty">No matching records found.</p>
                  )}
                </div>
              )}
            </div>

            <div className="notification-wrapper">
              <button
                className="icon-button"
                aria-label="Notifications"
                onClick={() => {
                  setShowNotifications(!showNotifications)
                  setShowProfile(false)
                }}
              >
                <Bell size={19} />
                {notifications.length > 0 && <i />}
              </button>

              {showNotifications && (
                <div className="topbar-dropdown notification-dropdown">
                  <div className="dropdown-heading">
                    Notifications ({notifications.length})
                  </div>

                  {notifications.length ? notifications.map(item => (
                    <button
                      className="notification-item"
                      key={item.id}
                      onClick={() => {
                        setActivePage('Orders')
                        setShowNotifications(false)
                      }}
                    >
                      <strong>{item.title}</strong>
                      <small>{item.detail}</small>
                    </button>
                  )) : (
                    <p className="dropdown-empty">You're all caught up.</p>
                  )}
                </div>
              )}
            </div>

            <div className="profile-wrapper">
              <button
                className="profile-menu"
                onClick={() => {
                  setShowProfile(!showProfile)
                  setShowNotifications(false)
                }}
                aria-label="Open profile menu"
                aria-expanded={showProfile}
              >
                <div className="avatar">
                  {(user?.full_name || 'U').charAt(0).toUpperCase()}
                </div>
                <div className="profile-info">
                  <strong>{user?.full_name || user?.username}</strong>
                  <span>{user?.role === 'front_desk' ? 'Front Desk' : 'Optometrist'}</span>
                </div>
                <ChevronDown size={16} />
              </button>

              {showProfile && (
                <div className="topbar-dropdown profile-dropdown">
                  <div className="profile-dropdown-details">
                    <strong>{user?.full_name}</strong>
                    <small>@{user?.username}</small>
                    <small>{user?.role === 'front_desk' ? 'Front Desk' : 'Optometrist'}</small>
                  </div>
                  <button
                    className="dropdown-logout"
                    onClick={logout}
                  >
                    <LogOut size={16} />
                    Sign out
                  </button>
                </div>
              )}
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
            <PatientRecordsPage user={user} />
          ) : activePage === 'Prescriptions' ? (
            <PrescriptionsPage user={user} />
          ) : activePage === 'Orders' ? (
            <OrdersPage user={user} />
          ) : activePage === 'Payments' ? (
            <PaymentsPage user={user} />
          ) : activePage === 'Reports' ? (
            <ReportsPage user={user} />
          ) : activePage === 'Settings' ? (
            <SettingsPage user={user} />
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
