import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { getAll, put, STORES } from "../engines/db";

const NAV = [
  { key: 'dashboard',        label: '📊 Dashboard' },
  { key: 'upload',           label: '📤 Upload Files' },
  { key: 'cleaning',         label: '🧹 Data Cleaning' },
  { key: 'mapping',          label: '🔗 Register Mapping' },
  { key: 'cross-comparison', label: '🔍 Cross Comparison' },
  { key: 'analytics',        label: '📈 Analytics' },
];

export default function Layout({ children, currentPage, onNavigate }) {
  const { user, logout } = useAuth();
  const [sidebarOpen,  setSidebarOpen]  = useState(true);
  const [showProfile,  setShowProfile]  = useState(false);
  const [profileForm,  setProfileForm]  = useState({ fullName: '', currentPassword: '', newPassword: '', confirm: '' });
  const [profileMsg,   setProfileMsg]   = useState('');
  const [saving,       setSaving]       = useState(false);

  function openProfile() {
    setProfileForm({ fullName: '', currentPassword: '', newPassword: '', confirm: '' });
    setProfileMsg('');
    setShowProfile(true);
  }

  async function handleProfileSave() {
    if (profileForm.newPassword && profileForm.newPassword !== profileForm.confirm) {
      setProfileMsg('❌ New passwords do not match.'); return;
    }
    setSaving(true);
    try {
      const users = await getAll(STORES.USERS);
      const u = users.find(u => u.id === user.id);
      if (profileForm.currentPassword && u.passwordHash !== btoa(profileForm.currentPassword)) {
        setProfileMsg('❌ Current password is incorrect.'); setSaving(false); return;
      }
      const updated = { ...u };
      if (profileForm.fullName.trim()) updated.fullName     = profileForm.fullName.trim();
      if (profileForm.newPassword)     updated.passwordHash = btoa(profileForm.newPassword);
      await put(STORES.USERS, updated);
      setProfileMsg('✅ Saved successfully.');
    } catch {
      setProfileMsg('❌ Save failed. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', background: '#f5f7f5' }}>

      {/* ── Sidebar ── */}
      <aside style={{ width: sidebarOpen ? 220 : 56, background: 'linear-gradient(180deg,#0f3d1e 0%,#1a5c2e 100%)', display: 'flex', flexDirection: 'column', flexShrink: 0, transition: 'width 0.25s ease', overflow: 'hidden' }}>

        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '18px 14px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
          <div style={{ width: 32, height: 32, background: 'rgba(255,255,255,0.15)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, flexShrink: 0 }}>🌿</div>
          {sidebarOpen && (
            <div>
              <div style={{ color: '#fff', fontWeight: 900, fontSize: 15, lineHeight: 1.2 }}>EIA-TRACK</div>
              <div style={{ color: '#86efac', fontSize: 10 }}>EMA Zimbabwe</div>
            </div>
          )}
        </div>

        {/* Nav items */}
        <nav style={{ flex: 1, padding: '12px 8px', display: 'flex', flexDirection: 'column', gap: 3 }}>
          {NAV.map(item => (
            <button
              key={item.key}
              onClick={() => onNavigate(item.key)}
              title={!sidebarOpen ? item.label.replace(/^[^\s]+\s/, '') : ''}
              style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: sidebarOpen ? '9px 12px' : '9px 0',
                justifyContent: sidebarOpen ? 'flex-start' : 'center',
                background: currentPage === item.key ? 'rgba(255,255,255,0.2)' : 'transparent',
                color: currentPage === item.key ? '#fff' : '#bbf7d0',
                border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 13,
                fontWeight: currentPage === item.key ? 600 : 400,
                width: '100%', fontFamily: 'inherit', transition: 'all 0.15s',
                textAlign: 'left', whiteSpace: 'nowrap',
              }}
            >
              <span style={{ fontSize: 16 }}>{item.label.split(' ')[0]}</span>
              {sidebarOpen && <span>{item.label.split(' ').slice(1).join(' ')}</span>}
            </button>
          ))}
        </nav>

        {/* User panel */}
        <div style={{ borderTop: '1px solid rgba(255,255,255,0.1)', padding: 12 }}>
          {sidebarOpen
            ? <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 30, height: 30, background: 'rgba(255,255,255,0.15)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, flexShrink: 0 }}>👤</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ color: '#fff', fontSize: 12, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.fullName}</div>
                  <div style={{ color: '#86efac', fontSize: 10, textTransform: 'capitalize' }}>{user?.role}</div>
                </div>
                <button onClick={openProfile} title="Edit profile" style={{ background: 'none', border: 'none', color: '#86efac', cursor: 'pointer', fontSize: 14, padding: 2 }}>🖊</button>
                <button onClick={logout}      title="Sign out"     style={{ background: 'none', border: 'none', color: '#86efac', cursor: 'pointer', fontSize: 16, padding: 2 }}>⎋</button>
              </div>
            : <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                <button onClick={openProfile} title="Edit profile" style={{ background: 'none', border: 'none', color: '#86efac', cursor: 'pointer', fontSize: 14, padding: 4 }}>🖊</button>
                <button onClick={logout}      title="Sign out"     style={{ background: 'none', border: 'none', color: '#86efac', cursor: 'pointer', fontSize: 18, padding: 4 }}>⎋</button>
              </div>
          }
        </div>
      </aside>

      {/* ── Main ── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>

        {/* Topbar */}
        <header style={{ background: '#fff', borderBottom: '1px solid #e5e7eb', padding: '10px 20px', display: 'flex', alignItems: 'center', gap: 12, boxShadow: '0 1px 3px rgba(0,0,0,0.04)', flexShrink: 0 }}>
          <button onClick={() => setSidebarOpen(p => !p)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, color: '#6b7280', padding: 4, borderRadius: 6 }}>
            {sidebarOpen ? '✕' : '☰'}
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#9ca3af' }}>
            <span>EIA-TRACK</span>
            <span>›</span>
            <span style={{ color: '#111827', fontWeight: 600 }}>{NAV.find(n => n.key === currentPage)?.label.split(' ').slice(1).join(' ') || 'Home'}</span>
          </div>
          <div style={{ flex: 1 }} />
          <button
            onClick={openProfile}
            style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#f9fafb', border: 'none', borderRadius: 8, padding: '6px 12px', fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' }}
          >
            <span>👤</span>
            <span style={{ fontWeight: 500, color: '#374151' }}>{user?.fullName}</span>
          </button>
        </header>

        {/* Page content */}
        <main style={{ flex: 1, overflowY: 'auto' }} className="scrollbar-thin">
          {children}
        </main>
      </div>

      {/* ── Edit Profile Modal ── */}
      {showProfile && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          {/* Backdrop */}
          <div
            style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)' }}
            onClick={() => setShowProfile(false)}
          />
          {/* Modal card */}
          <div style={{ position: 'relative', background: '#fff', borderRadius: 16, boxShadow: '0 25px 60px rgba(0,0,0,0.25)', width: '100%', maxWidth: 420, padding: 28 }}>
            <div style={{ fontWeight: 800, fontSize: 16, color: '#111827', marginBottom: 4 }}>Edit Profile</div>
            <div style={{ fontSize: 12, color: '#9ca3af', marginBottom: 22 }}>Update your display name or password</div>

            {[
              { label: 'Full Name',        field: 'fullName',        type: 'text',     placeholder: user?.fullName    },
              { label: 'Current Password', field: 'currentPassword', type: 'password', placeholder: 'Required to change password' },
              { label: 'New Password',     field: 'newPassword',     type: 'password', placeholder: 'Leave blank to keep current' },
              { label: 'Confirm Password', field: 'confirm',         type: 'password', placeholder: 'Repeat new password' },
            ].map(({ label, field, type, placeholder }) => (
              <div key={field} style={{ marginBottom: 14 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 4 }}>{label}</label>
                <input
                  type={type}
                  placeholder={placeholder}
                  value={profileForm[field]}
                  onChange={e => setProfileForm(p => ({ ...p, [field]: e.target.value }))}
                  style={{ width: '100%', border: '1px solid #d1d5db', borderRadius: 8, padding: '8px 12px', fontSize: 13, fontFamily: 'inherit', outline: 'none', boxSizing: 'border-box' }}
                />
              </div>
            ))}

            {profileMsg && (
              <div style={{ fontSize: 12, marginBottom: 16, padding: '8px 12px', borderRadius: 8, background: profileMsg.startsWith('✅') ? '#f0fdf4' : '#fef2f2', color: profileMsg.startsWith('✅') ? '#16a34a' : '#dc2626' }}>
                {profileMsg}
              </div>
            )}

            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button
                onClick={() => setShowProfile(false)}
                style={{ padding: '8px 18px', borderRadius: 8, border: '1px solid #d1d5db', background: '#fff', cursor: 'pointer', fontSize: 13, fontFamily: 'inherit', fontWeight: 500 }}
              >
                Cancel
              </button>
              <button
                onClick={handleProfileSave}
                disabled={saving}
                style={{ padding: '8px 18px', borderRadius: 8, border: 'none', background: saving ? '#6b9e7f' : '#1a5c2e', color: '#fff', cursor: saving ? 'not-allowed' : 'pointer', fontSize: 13, fontWeight: 600, fontFamily: 'inherit' }}
              >
                {saving ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}