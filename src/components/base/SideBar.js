import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  FiGrid,
  FiUsers,
  FiUser,
  FiBell,
  FiCreditCard,
  FiSettings,
  FiLogOut,
} from 'react-icons/fi';
import { useAuth } from '@/lib/AuthProvider';
import { signOut } from 'firebase/auth';
import { auth } from '@/lib/firebase';

const SideBar = ({ collapsed }) => {
  const pathname = usePathname();
  const { user } = useAuth();

  const navItems = [
    { icon: FiGrid,       label: 'Dashboard', link: '/',            desc: 'Overview & analytics' },
    { icon: FiUsers,      label: 'Members',   link: '/members',     desc: 'Manage members',      badge: null },
    { icon: FiUser,       label: 'Agents',    link: '/agents',      desc: 'Agent management' },
    { icon: FiBell,       label: 'Yojna',     link: '/yojna',       desc: 'Schemes & programs' },
    { icon: FiCreditCard, label: 'Payments',  link: '/transactions', desc: 'Payment history' },
  ];

  const systemItems = [
    { icon: FiSettings, label: 'Settings', link: '/setting', desc: 'App configuration' },
  ];

  const isActive = (path) => {
    if (path === '/') return pathname === '/';
    return pathname.startsWith(path);
  };

  const userInitial = user?.username
    ? user.username.charAt(0).toUpperCase()
    : user?.email
    ? user.email.charAt(0).toUpperCase()
    : 'U';

  const handleLogout = async () => {
    try { await signOut(auth); } catch {}
  };

  const NavLink = ({ item }) => {
    const active = isActive(item.link);
    const Icon = item.icon;
    return (
      <Link
        href={item.link}
        title={collapsed ? item.label : undefined}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: collapsed ? 0 : 12,
          padding: collapsed ? '10px' : '10px 12px',
          borderRadius: 10,
          marginBottom: 2,
          textDecoration: 'none',
          position: 'relative',
          justifyContent: collapsed ? 'center' : 'flex-start',
          background: active ? 'rgba(99,102,241,0.15)' : 'transparent',
          transition: 'background 0.18s ease',
        }}
        className={`sb-nav-link ${active ? 'sb-active' : ''}`}
      >
        {/* Active indicator bar */}
        {active && (
          <span style={{
            position: 'absolute', left: 0, top: '20%',
            height: '60%', width: 3,
            background: '#6366f1',
            borderRadius: '0 3px 3px 0',
          }} />
        )}

        {/* Icon box */}
        <span style={{
          width: 34, height: 34, borderRadius: 9, flexShrink: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: active ? 'rgba(99,102,241,0.22)' : 'rgba(255,255,255,0.05)',
          color: active ? '#818cf8' : '#64748b',
          transition: 'all 0.18s',
        }} className="sb-icon-box">
          <Icon size={15} />
        </span>

        {/* Label + desc */}
        {!collapsed && (
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{
              display: 'block', fontSize: 13.5,
              fontWeight: active ? 600 : 500,
              color: active ? '#e2e8f0' : '#94a3b8',
              lineHeight: 1.3,
              transition: 'color 0.18s',
            }} className="sb-label">
              {item.label}
            </span>
            <span style={{ display: 'block', fontSize: 11, color: active ? '#6366f1' : '#475569', marginTop: 1 }}>
              {item.desc}
            </span>
          </span>
        )}

        {/* Badge */}
        {item.badge && !collapsed && (
          <span style={{
            background: 'rgba(99,102,241,0.2)', color: '#818cf8',
            fontSize: 10, fontWeight: 700,
            padding: '2px 7px', borderRadius: 20,
          }}>
            {item.badge}
          </span>
        )}
      </Link>
    );
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');

        .sb-wrap {
          font-family: 'Plus Jakarta Sans', -apple-system, sans-serif;
          background: #0f172a;
          display: flex;
          flex-direction: column;
          height: 100vh;
          position: relative;
          overflow: hidden;
          border-right: 1px solid rgba(255,255,255,0.06);
          transition: width 0.3s cubic-bezier(0.4,0,0.2,1);
          z-index: 20;
          flex-shrink: 0;
        }

        .sb-wrap::before {
          content: '';
          position: absolute;
          top: -70px; right: -70px;
          width: 200px; height: 200px;
          border-radius: 50%;
          background: rgba(99,102,241,0.06);
          pointer-events: none;
        }

        .sb-wrap::after {
          content: '';
          position: absolute;
          bottom: -50px; left: -50px;
          width: 150px; height: 150px;
          border-radius: 50%;
          background: rgba(99,102,241,0.04);
          pointer-events: none;
        }

        .sb-nav-link:hover {
          background: rgba(255,255,255,0.06) !important;
        }

        .sb-nav-link:hover .sb-icon-box {
          background: rgba(255,255,255,0.09) !important;
          color: #cbd5e1 !important;
        }

        .sb-nav-link:hover .sb-label {
          color: #e2e8f0 !important;
        }

        .sb-nav-area {
          flex: 1;
          overflow-y: auto;
          scrollbar-width: none;
          -ms-overflow-style: none;
        }

        .sb-nav-area::-webkit-scrollbar { display: none; }

        .sb-logout-btn {
          display: flex;
          align-items: center;
          gap: 8px;
          background: none;
          border: none;
          cursor: pointer;
          color: #475569;
          font-family: 'Plus Jakarta Sans', sans-serif;
          font-size: 12px;
          padding: 6px 8px;
          border-radius: 7px;
          transition: color 0.18s, background 0.18s;
          margin-top: 8px;
          width: 100%;
          justify-content: center;
        }

        .sb-logout-btn:hover {
          color: #f87171;
          background: rgba(248,113,113,0.08);
        }
      `}</style>

      <aside
        className="sb-wrap"
        style={{ width: collapsed ? 72 : 260 }}
      >
        {/* ── Logo ── */}
        <div style={{
          padding: collapsed ? '18px 14px' : '18px 20px',
          borderBottom: '1px solid rgba(255,255,255,0.06)',
          display: 'flex', alignItems: 'center',
          gap: collapsed ? 0 : 12,
          justifyContent: collapsed ? 'center' : 'flex-start',
          minHeight: 72,
        }}>
          <div style={{
            width: 40, height: 40, borderRadius: 12, flexShrink: 0,
            background: 'linear-gradient(135deg,#6366f1,#4f46e5)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#fff', fontSize: 14, fontWeight: 700,
            letterSpacing: -0.5,
          }}>
            RS
          </div>
          {!collapsed && (
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, color: '#f1f5f9', lineHeight: 1.2 }}>
                Trust Manager
              </div>
              <div style={{ fontSize: 11, color: '#475569', marginTop: 2 }}>Admin Panel</div>
            </div>
          )}
        </div>

        {/* ── Navigation ── */}
        <nav className="sb-nav-area" style={{ padding: collapsed ? '12px 10px' : '14px 12px' }}>

          {/* Main Menu */}
          {!collapsed && (
            <div style={{ fontSize: 10, fontWeight: 600, color: '#334155', letterSpacing: '1.2px', textTransform: 'uppercase', padding: '0 8px', marginBottom: 8 }}>
              Main Menu
            </div>
          )}

          {navItems.map((item) => (
            <NavLink key={item.link} item={item} />
          ))}

          {/* Divider */}
          <div style={{ height: 1, background: 'rgba(255,255,255,0.05)', margin: collapsed ? '12px 4px' : '14px 8px' }} />

          {/* System */}
          {!collapsed && (
            <div style={{ fontSize: 10, fontWeight: 600, color: '#334155', letterSpacing: '1.2px', textTransform: 'uppercase', padding: '0 8px', marginBottom: 8 }}>
              System
            </div>
          )}

          {systemItems.map((item) => (
            <NavLink key={item.link} item={item} />
          ))}
        </nav>

        {/* ── User Footer ── */}
        <div style={{
          padding: collapsed ? '12px 10px' : '14px 12px',
          borderTop: '1px solid rgba(255,255,255,0.06)',
        }}>
          <div style={{
            display: 'flex', alignItems: 'center',
            gap: collapsed ? 0 : 10,
            padding: '10px',
            borderRadius: 11,
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.06)',
            justifyContent: collapsed ? 'center' : 'flex-start',
          }}>
            {/* Avatar */}
            <div style={{
              width: 34, height: 34, borderRadius: '50%', flexShrink: 0,
              background: 'linear-gradient(135deg,#6366f1,#8b5cf6)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: '#fff', fontSize: 13, fontWeight: 700,
            }}>
              {userInitial}
            </div>

            {!collapsed && user && (
              <div style={{ flex: 1, minWidth: 0, overflow: 'hidden' }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: '#e2e8f0', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {user.username || 'Admin'}
                </div>
                <div style={{ fontSize: 11, color: '#475569', marginTop: 2, display: 'flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#22c55e', display: 'inline-block', flexShrink: 0 }} />
                  {user.email || 'admin@radhika.com'}
                </div>
              </div>
            )}
          </div>

          {/* Logout */}
          <button className="sb-logout-btn" onClick={handleLogout} title={collapsed ? 'Logout' : undefined}>
            <FiLogOut size={14} />
            {!collapsed && <span>Sign out</span>}
          </button>
        </div>
      </aside>
    </>
  );
};

export default SideBar;