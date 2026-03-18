"use client";
import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from "@/lib/AuthProvider";
import TopBar from './TopBar';
import SideBar from './SideBar';
import { db } from '@/lib/firebase';
import { collection, doc, getDocs, orderBy, query } from 'firebase/firestore';
import { setAgentList, setgetAgentDataChange, setPrograms, setSelectedProgram } from '@/redux/slices/commonSlice';
import { useDispatch, useSelector } from 'react-redux';

export default function CustomDashboardLayout({ children }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const dispatch = useDispatch();
  const agentStatusChnaged = useSelector((state) => state.data.getAgentDataChange);
  const memberStatusChnaged = useSelector((state) => state.data.setgetMemberDataChange);

  const withoutLayout = ["/auth/login"];

  const getAgentData = async () => {
    try {
      const programsCollection = collection(db, "users", user.uid, 'agents');
      const programsQuery = query(programsCollection, orderBy('createdAt', 'desc'));
      const querySnapshot = await getDocs(programsQuery);
      const agentList = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      dispatch(setAgentList(agentList));
      dispatch(setgetAgentDataChange(false));
    } catch (error) {
      console.error("Error fetching agent data:", error);
    }
  };

  const getProgramData = async () => {
    try {
      const programsCollection = collection(db, "users", user.uid, "programs");
      const programsQuery = query(programsCollection, orderBy('createdAt', 'desc'));
      const querySnapshot = await getDocs(programsQuery);
      const programs = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      dispatch(setPrograms(programs));
      dispatch(setSelectedProgram(programs[0] || null));
    } catch (error) {
      console.error("Error fetching programs data:", error);
    }
  };

  useEffect(() => {
    if (!loading && !user && !withoutLayout.includes(pathname)) {
      router.replace("/auth/login");
    }
    if (user) {
      getProgramData();
      getAgentData();
    }
  }, [user, loading, pathname, router, agentStatusChnaged, memberStatusChnaged]);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (showNotifications || showUserMenu) {
        if (
          !e.target.closest('.notification-trigger') &&
          !e.target.closest('.user-menu-trigger') &&
          !e.target.closest('.notification-content') &&
          !e.target.closest('.user-menu-content')
        ) {
          setShowNotifications(false);
          setShowUserMenu(false);
        }
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [showNotifications, showUserMenu]);

  // ── Beautiful Loading Screen ──────────────────────────────────────────────
  if (loading) {
    return (
      <>
        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700&display=swap');
          @keyframes rs-spin {
            to { transform: rotate(360deg); }
          }
          @keyframes rs-pulse {
            0%, 100% { opacity: 0.2; transform: scale(0.75); }
            50%       { opacity: 1;   transform: scale(1); }
          }
          @keyframes rs-fadeup {
            from { opacity: 0; transform: translateY(16px); }
            to   { opacity: 1; transform: translateY(0); }
          }
          @keyframes rs-shimmer {
            0%   { left: -100%; }
            100% { left: 160%; }
          }
          @keyframes rs-bar {
            0%   { left: -40%; width: 40%; }
            50%  { left: 30%;  width: 50%; }
            100% { left: 110%; width: 40%; }
          }
          .rs-load-root {
            min-height: 100vh; width: 100%;
            display: flex; align-items: center; justify-content: center;
            background: #f8f9fb;
            font-family: 'Plus Jakarta Sans', -apple-system, sans-serif;
          }
          .rs-card {
            background: #ffffff;
            border-radius: 24px;
            border: 1px solid #e5e7eb;
            padding: 52px 44px 44px;
            text-align: center;
            width: 300px;
            animation: rs-fadeup 0.5s cubic-bezier(0.16,1,0.3,1) both;
          }
          .rs-logo {
            width: 72px; height: 72px; border-radius: 50%;
            background: #1B1464;
            display: flex; align-items: center; justify-content: center;
            margin: 0 auto 28px;
            position: relative; overflow: hidden;
          }
          .rs-logo::after {
            content: '';
            position: absolute; top: 0; left: -100%;
            width: 55%; height: 100%;
            background: rgba(255,255,255,0.12);
            transform: skewX(-18deg);
            animation: rs-shimmer 2.2s ease infinite;
          }
          .rs-logo-text {
            color: #fff; font-size: 22px; font-weight: 700;
            letter-spacing: -0.5px;
          }
          .rs-ring {
            width: 52px; height: 52px;
            border-radius: 50%;
            border: 3px solid #e5e7eb;
            border-top-color: #1B1464;
            border-right-color: #1B1464;
            animation: rs-spin 0.9s linear infinite;
            margin: 0 auto 22px;
          }
          .rs-title {
            font-size: 15px; font-weight: 700;
            color: #111827; margin-bottom: 5px;
          }
          .rs-sub {
            font-size: 12px; color: #9ca3af;
            margin-bottom: 22px; line-height: 1.5;
          }
          .rs-dots {
            display: flex; gap: 7px; justify-content: center;
            margin-bottom: 20px;
          }
          .rs-dot {
            width: 7px; height: 7px; border-radius: 50%;
            background: #1B1464;
            animation: rs-pulse 1.3s ease infinite;
          }
          .rs-dot:nth-child(2) { animation-delay: 0.2s; }
          .rs-dot:nth-child(3) { animation-delay: 0.4s; }
          .rs-bar-wrap {
            height: 3px; background: #f3f4f6;
            border-radius: 99px; overflow: hidden;
            position: relative;
          }
          .rs-bar-fill {
            position: absolute; top: 0; height: 100%;
            background: #1B1464; border-radius: 99px;
            animation: rs-bar 1.8s ease-in-out infinite;
          }
        `}</style>
        <div className="rs-load-root">
          <div className="rs-card">
            <div className="rs-logo">
              <span className="rs-logo-text">RS</span>
            </div>
            <div className="rs-ring" />
            <div className="rs-title">Loading your dashboard</div>
            <div className="rs-sub">श्री राधिका सेवा फाउन्डेशन</div>
            <div className="rs-dots">
              <div className="rs-dot" />
              <div className="rs-dot" />
              <div className="rs-dot" />
            </div>
            <div className="rs-bar-wrap">
              <div className="rs-bar-fill" />
            </div>
          </div>
        </div>
      </>
    );
  }

  if (withoutLayout.includes(pathname)) {
    return children;
  }

  if (!user) {
    return null;
  }

  return (
    <div className="flex h-screen bg-gray-50">
      <SideBar collapsed={sidebarCollapsed} />
      <div className="flex-1 flex flex-col overflow-hidden">
        <TopBar
          sidebarCollapsed={sidebarCollapsed}
          toggleSidebar={() => setSidebarCollapsed(!sidebarCollapsed)}
          showNotifications={showNotifications}
          toggleNotifications={() => {
            setShowNotifications(!showNotifications);
            if (showUserMenu) setShowUserMenu(false);
          }}
          showUserMenu={showUserMenu}
          toggleUserMenu={() => {
            setShowUserMenu(!showUserMenu);
            if (showNotifications) setShowNotifications(false);
          }}
        />
        <main className="flex-1 overflow-auto p-6">
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}