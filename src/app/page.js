"use client";
import { useAuth } from "@/lib/AuthProvider";
import { App } from "antd";
import { useSelector } from "react-redux";
import ClosingCom from "@/components/screen/home/ClosingCom";
import { useState, useEffect } from "react";
import { getData } from "@/lib/services/firebaseService";

// ── Stat Card ─────────────────────────────────────────────────────────────
const StatCard = ({ icon, label, value, desc, iconBg, iconColor }) => (
  <div style={{
    background: '#fff',
    borderRadius: 14,
    border: '1px solid #e2e8f0',
    padding: '18px 20px',
    display: 'flex',
    alignItems: 'center',
    gap: 14,
    transition: 'box-shadow 0.2s',
  }}
    onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 4px 20px rgba(0,0,0,0.07)'; }}
    onMouseLeave={e => { e.currentTarget.style.boxShadow = 'none'; }}
  >
    <div style={{
      width: 46, height: 46, borderRadius: 12, flexShrink: 0,
      background: iconBg,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none"
        stroke={iconColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {icon}
      </svg>
    </div>
    <div>
      <div style={{ fontSize: 12, fontWeight: 500, color: '#94a3b8', marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 26, fontWeight: 700, color: '#0f172a', lineHeight: 1 }}>{value}</div>
      <div style={{ fontSize: 11, color: '#cbd5e1', marginTop: 4 }}>{desc}</div>
    </div>
  </div>
);

// ── Page ──────────────────────────────────────────────────────────────────
export default function Home() {
  const { user, loading } = useAuth();
  const { message } = App.useApp();
  const selectedProgram = useSelector((state) => state.data.selectedProgram);
  const agentList = useSelector((state) => state.data.agentsList);

  const [closingCount, setClosingCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  const getClosingCount = async () => {
    setIsLoading(true);
    if (!user || !selectedProgram) { setIsLoading(false); return; }
    try {
      const memberData = await getData(
        `/users/${user.uid}/programs/${selectedProgram?.id}/members`,
        [
          { field: 'active_flag', operator: '==', value: true },
          { field: 'delete_flag', operator: '==', value: false },
          { field: 'marriage_flag', operator: '==', value: true },
          { field: 'status', operator: 'in', value: ['closed', 'accepted'] },
        ]
      );
      setClosingCount(memberData?.length || 0);
    } catch {
      message.error('Failed to fetch data');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (selectedProgram) getClosingCount();
  }, [selectedProgram]);

  if (loading) return null; // handled by layout loader

  const activeMemberCount = selectedProgram?.memberCount || 0;
  const inactiveMemberCount = selectedProgram?.inactivemembercount || 0;
  const totalMembers = activeMemberCount + inactiveMemberCount;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');
        .home-root { font-family: 'Plus Jakarta Sans', -apple-system, sans-serif; }
        .stat-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 14px;
          margin-bottom: 20px;
        }
        @media (max-width: 900px) { .stat-grid { grid-template-columns: 1fr 1fr; } }
        @media (max-width: 560px) { .stat-grid { grid-template-columns: 1fr; } }
      `}</style>

      <div className="home-root">
        {/* ── Stat Cards ── */}
        <div className="stat-grid">
          <StatCard
            label="Total Members"
            value={totalMembers}
            desc={`Active: ${activeMemberCount} · Inactive: ${inactiveMemberCount}`}
            iconBg="#f0f4ff"
            iconColor="#6366f1"
            icon={<><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></>}
          />
          <StatCard
            label="Closing Members"
            value={closingCount}
            desc="Closed & accepted cases"
            iconBg="#f0fdf4"
            iconColor="#22c55e"
            icon={<><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></>}
          />
          <StatCard
            label="Total Agents"
            value={agentList?.length || 0}
            desc="Active agents"
            iconBg="#fff7ed"
            iconColor="#f97316"
            icon={<><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></>}
          />
        </div>

        {/* ── Closing Table ── */}
        <ClosingCom
          selectedProgram={selectedProgram}
          user={user}
          closingCount={closingCount}
          isLoading={isLoading}
          onRefresh={getClosingCount}
        />
      </div>
    </>
  );
}