
import {
  Settings,
  UserRound,
  Building2,
  ShieldCheck,
  Database,
  Globe,
  Wallet,
  Info,
} from 'lucide-react'

export default function SettingsPage({ user }) {
  const role = user?.role === 'optometrist'
    ? 'Optometrist'
    : user?.role === 'front_desk'
      ? 'Front Desk'
      : user?.role || 'Staff'

  return (
    <div className="settings-page">
      <div className="settings-heading">
        <div>
          <span className="settings-eyebrow">
            <Settings size={16} />
            SYSTEM PREFERENCES
          </span>
          <h2>Settings</h2>
          <p>Manage your clinic information and review your account details.</p>
        </div>
      </div>

      <section className="settings-card">
        <div className="settings-card-heading">
          <div className="settings-icon sage">
            <UserRound size={21} />
          </div>
          <div>
            <h3>Account Information</h3>
            <p>Your currently signed-in account</p>
          </div>
        </div>

        <div className="settings-details">
          <div>
            <span>Full Name</span>
            <strong>{user?.full_name || user?.name || 'Not available'}</strong>
          </div>
          <div>
            <span>Username</span>
            <strong>{user?.username || 'Not available'}</strong>
          </div>
          <div>
            <span>Account Role</span>
            <strong>{role}</strong>
          </div>
          <div>
            <span>Account Status</span>
            <strong className="settings-active">Active</strong>
          </div>
        </div>
      </section>

      <section className="settings-card">
        <div className="settings-card-heading">
          <div className="settings-icon gold">
            <Building2 size={21} />
          </div>
          <div>
            <h3>Clinic Information</h3>
            <p>Application identity and clinic details</p>
          </div>
        </div>

        <div className="settings-details">
          <div>
            <span>Clinic Name</span>
            <strong>SalaminLumina</strong>
          </div>
          <div>
            <span>Business Type</span>
            <strong>Optical Clinic</strong>
          </div>
          <div>
            <span>System Name</span>
            <strong>Optical Shop Orders</strong>
          </div>
          <div>
            <span>Application</span>
            <strong>SalaminLumina Management System</strong>
          </div>
        </div>
      </section>

      <section className="settings-card">
        <div className="settings-card-heading">
          <div className="settings-icon blue">
            <Globe size={21} />
          </div>
          <div>
            <h3>Regional Preferences</h3>
            <p>System display conventions</p>
          </div>
        </div>

        <div className="settings-details">
          <div>
            <span>Currency</span>
            <strong>Philippine Peso (PHP ₱)</strong>
          </div>
          <div>
            <span>Locale</span>
            <strong>English (Philippines)</strong>
          </div>
          <div>
            <span>Time Zone</span>
            <strong>Asia/Manila (UTC+8)</strong>
          </div>
        </div>
      </section>

      <section className="settings-card">
        <div className="settings-card-heading">
          <div className="settings-icon purple">
            <ShieldCheck size={21} />
          </div>
          <div>
            <h3>Access and Security</h3>
            <p>Your application access information</p>
          </div>
        </div>

        <div className="settings-security-row">
          <ShieldCheck size={19} />
          <div>
            <strong>Role-based access enabled</strong>
            <p>Your account permissions are controlled by your assigned role.</p>
          </div>
        </div>

        <div className="settings-security-row">
          <Database size={19} />
          <div>
            <strong>Database connection</strong>
            <p>Records are managed through the PHP API and MySQL database.</p>
          </div>
        </div>
      </section>

      <div className="settings-footer">
        <Info size={17} />
        <span>
          SalaminLumina Optical Shop Orders · IT304 Project
        </span>
      </div>
    </div>
  )
}
