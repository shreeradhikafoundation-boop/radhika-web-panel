"use client";
import React, { useState, useEffect } from 'react';
import { App } from 'antd';
import { signInWithEmailAndPassword, sendPasswordResetEmail } from "firebase/auth";
import { auth, db } from "@/lib/firebase";
import { getDeviceInfo } from '@/lib/commonFun';
import { doc, setDoc } from 'firebase/firestore';

const OTP_TIMEOUT = 60;
const OTP_VALIDITY_DAYS = 7;
const OTP_STORAGE_KEY = 'lastOtpVerification';

const getLastVerification = (email) => {
  try {
    const stored = localStorage.getItem(OTP_STORAGE_KEY);
    if (!stored) return null;
    const data = JSON.parse(stored);
    return data[email] || null;
  } catch { return null; }
};

const setLastVerification = (email) => {
  try {
    const stored = localStorage.getItem(OTP_STORAGE_KEY);
    const data = stored ? JSON.parse(stored) : {};
    data[email] = new Date().toISOString();
    localStorage.setItem(OTP_STORAGE_KEY, JSON.stringify(data));
  } catch {}
};

const needsOTPVerification = (email) => {
  const lastVerified = getLastVerification(email);
  if (!lastVerified) return true;
  const diffDays = (new Date() - new Date(lastVerified)) / (1000 * 60 * 60 * 24);
  return diffDays >= OTP_VALIDITY_DAYS;
};

async function saveSession(userId, sessionToken) {
  const deviceInfo = getDeviceInfo();
  const ipRes = await fetch("https://ipapi.co/json/");
  const locationData = await ipRes.json();
  const session = {
    ip: locationData.ip,
    location: `${locationData.city}, ${locationData.region}, ${locationData.country_name}`,
    pinCode: locationData.postal,
    device: deviceInfo.device,
    os: deviceInfo.os,
    browser: deviceInfo.browser,
    createdAt: new Date().toISOString(),
    lastActive: new Date().toISOString(),
    sessionToken,
  };
  await setDoc(doc(db, "users", userId, "sessions", sessionToken), session);
}

// ── Icons ──────────────────────────────────────────────────────────────────
const IconMail = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
    <rect x="2" y="4" width="20" height="16" rx="2"/>
    <path d="m2 7 10 7 10-7"/>
  </svg>
);

const IconLock = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
    <rect x="3" y="11" width="18" height="11" rx="2"/>
    <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
  </svg>
);

const IconArrow = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M5 12h14M12 5l7 7-7 7"/>
  </svg>
);

const IconCheck = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3">
    <path d="M5 13l4 4L19 7"/>
  </svg>
);

const IconEyeOn = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
    <circle cx="12" cy="12" r="3"/>
  </svg>
);

const IconEyeOff = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/>
    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/>
    <line x1="1" y1="1" x2="23" y2="23"/>
  </svg>
);

const IconInfo = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
    <circle cx="12" cy="12" r="10"/>
    <path d="M12 8v4M12 16h.01"/>
  </svg>
);

const IconSuccess = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2">
    <circle cx="12" cy="12" r="10"/>
    <path d="M8 12l3 3 5-5" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

// ── Sub-components ─────────────────────────────────────────────────────────
const StepIndicator = ({ step }) => {
  const steps = ['Email', 'OTP', 'Password'];
  return (
    <div style={{ display: 'flex', alignItems: 'center', marginBottom: 28 }}>
      {steps.map((label, i) => {
        const n = i + 1;
        const isDone = n < step;
        const isActive = n === step;
        return (
          <React.Fragment key={n}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{
                width: 28, height: 28, borderRadius: '50%',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 12, fontWeight: 600, flexShrink: 0,
                border: isDone ? '1.5px solid #22c55e' : isActive ? '1.5px solid #1B1464' : '1.5px solid #d1d5db',
                background: isDone ? '#22c55e' : isActive ? '#1B1464' : '#fff',
                color: isDone || isActive ? '#fff' : '#9ca3af',
                transition: 'all 0.3s',
              }}>
                {isDone ? <IconCheck /> : n}
              </div>
              <span style={{
                fontSize: 11,
                color: isActive ? '#1B1464' : '#9ca3af',
                fontWeight: isActive ? 600 : 400,
                whiteSpace: 'nowrap',
              }}>{label}</span>
            </div>
            {i < steps.length - 1 && (
              <div style={{
                flex: 1,
                height: 1.5,
                background: n < step ? '#22c55e' : '#e5e7eb',
                margin: '0 8px',
                transition: 'background 0.3s',
              }} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};

const SuccessBar = ({ msg }) => (
  msg ? (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 8,
      background: 'rgba(34,197,94,0.08)',
      border: '1px solid rgba(34,197,94,0.25)',
      borderRadius: 10,
      padding: '10px 14px',
      fontSize: 13, color: '#16a34a',
      marginBottom: 16,
    }}>
      <IconSuccess /> {msg}
    </div>
  ) : null
);

const FieldInput = ({ label, type = 'text', placeholder, value, onChange, error, icon, rightSlot }) => (
  <div style={{ marginBottom: 18 }}>
    <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#111827', marginBottom: 7 }}>
      {label}
    </label>
    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
      <span style={{ position: 'absolute', left: 14, color: '#9ca3af', display: 'flex', alignItems: 'center', pointerEvents: 'none' }}>
        {icon}
      </span>
      <input
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        style={{
          width: '100%',
          height: 46,
          padding: rightSlot ? '0 44px 0 42px' : '0 14px 0 42px',
          border: error ? '1px solid #ef4444' : '1px solid #e5e7eb',
          borderRadius: 10,
          fontSize: 14,
          color: '#111827',
          background: '#fff',
          outline: 'none',
          fontFamily: 'inherit',
          transition: 'border-color 0.2s, box-shadow 0.2s',
        }}
        onFocus={e => { e.target.style.borderColor = '#1B1464'; e.target.style.boxShadow = '0 0 0 3px rgba(27,20,100,0.08)'; }}
        onBlur={e => { e.target.style.borderColor = error ? '#ef4444' : '#e5e7eb'; e.target.style.boxShadow = 'none'; }}
      />
      {rightSlot && (
        <span style={{ position: 'absolute', right: 12, display: 'flex', alignItems: 'center' }}>
          {rightSlot}
        </span>
      )}
    </div>
    {error && <p style={{ fontSize: 12, color: '#ef4444', marginTop: 5 }}>{error}</p>}
  </div>
);

const PrimaryBtn = ({ children, onClick, loading, disabled }) => (
  <button
    onClick={onClick}
    disabled={loading || disabled}
    style={{
      width: '100%', height: 48,
      background: loading || disabled ? '#6b7280' : '#1B1464',
      border: 'none', borderRadius: 10,
      color: '#fff', fontSize: 15, fontWeight: 600,
      fontFamily: 'inherit', cursor: loading || disabled ? 'not-allowed' : 'pointer',
      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
      transition: 'background 0.2s, transform 0.1s',
      marginTop: 4,
    }}
    onMouseEnter={e => { if (!loading && !disabled) e.currentTarget.style.background = '#2a1f9e'; }}
    onMouseLeave={e => { if (!loading && !disabled) e.currentTarget.style.background = '#1B1464'; }}
    onMouseDown={e => { e.currentTarget.style.transform = 'scale(0.99)'; }}
    onMouseUp={e => { e.currentTarget.style.transform = 'scale(1)'; }}
  >
    {loading ? 'Please wait...' : children}
  </button>
);

const TextBtn = ({ children, onClick, disabled }) => (
  <button
    onClick={onClick}
    disabled={disabled}
    style={{
      background: 'none', border: 'none',
      color: disabled ? '#d1d5db' : '#1B1464',
      fontSize: 12.5, fontWeight: 500,
      fontFamily: 'inherit', cursor: disabled ? 'not-allowed' : 'pointer',
      padding: 0,
    }}
    onMouseEnter={e => { if (!disabled) e.currentTarget.style.textDecoration = 'underline'; }}
    onMouseLeave={e => { e.currentTarget.style.textDecoration = 'none'; }}
  >
    {children}
  </button>
);

// ── Main Page ──────────────────────────────────────────────────────────────
const LoginPage = () => {
  const { message } = App.useApp();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [canResend, setCanResend] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errors, setErrors] = useState({});

  function generateSessionToken() {
    return 'sess_' + crypto.randomUUID();
  }

  const showSuccess = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 3500);
  };

  useEffect(() => {
    if (countdown > 0) {
      const t = setInterval(() => setCountdown(p => p - 1), 1000);
      return () => clearInterval(t);
    } else if (countdown === 0 && step === 2) {
      setCanResend(true);
    }
  }, [countdown, step]);

  const handleEmailStep = async () => {
    if (!email || !/^[^@]+@[^@]+\.[^@]+$/.test(email)) {
      setErrors({ email: 'Please enter a valid email address' }); return;
    }
    setErrors({});
    setLoading(true);
    try {
      const res = await fetch('/api/user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'checkEmail', email }),
      });
      const data = await res.json();
      if (!data.exists) { setErrors({ email: 'This email is not registered.' }); setLoading(false); return; }

      if (needsOTPVerification(email)) {
        const otpRes = await fetch('/api/opt-send-verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'send', email }),
        });
        if (otpRes.ok) {
          showSuccess('OTP sent to your email!');
          setStep(2); setCountdown(OTP_TIMEOUT); setCanResend(false);
        } else {
          const d = await otpRes.json();
          setErrors({ email: d.error || 'Failed to send OTP.' });
        }
      } else {
        setStep(3);
        showSuccess('Please enter your password.');
      }
    } catch { setErrors({ email: 'An error occurred. Please try again.' }); }
    setLoading(false);
  };

  const handleOtpStep = async () => {
    if (!otp || otp.length !== 6) { setErrors({ otp: 'Please enter the 6-digit OTP' }); return; }
    setErrors({});
    setLoading(true);
    try {
      const res = await fetch('/api/opt-send-verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'verify', email, otp }),
      });
      if (res.ok) {
        setLastVerification(email);
        showSuccess('OTP verified successfully!');
        setStep(3);
      } else { setErrors({ otp: 'Invalid or expired OTP.' }); }
    } catch { setErrors({ otp: 'An error occurred during verification.' }); }
    setLoading(false);
  };

  const handlePasswordStep = async () => {
    if (!password || password.length < 6) { setErrors({ password: 'Password must be at least 6 characters' }); return; }
    setErrors({});
    setLoading(true);
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      let sessionToken = localStorage.getItem('session_token');
      if (!sessionToken) { sessionToken = generateSessionToken(); localStorage.setItem('session_token', sessionToken); }
      await saveSession(user.uid, sessionToken);
      showSuccess('Login successful! Redirecting...');
      setTimeout(() => { window.location.href = '/'; }, 1000);
    } catch (err) { setErrors({ password: err.message || 'Login failed. Please try again.' }); }
    setLoading(false);
  };

  const handleForgotPassword = async () => {
    if (!email) { setStep(1); return; }
    try {
      await sendPasswordResetEmail(auth, email);
      showSuccess('Password reset link sent to your email!');
    } catch (err) { message.error(err.message || 'Failed to send reset link.'); }
  };

  const handleResendOTP = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/opt-send-verify', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'send', email }),
      });
      if (res.ok) { showSuccess('New OTP sent!'); setCountdown(OTP_TIMEOUT); setCanResend(false); }
      else { const d = await res.json(); message.error(d.error || 'Failed to resend OTP.'); }
    } catch { message.error('An error occurred.'); }
    setLoading(false);
  };

  const stepTitles = ['Welcome back', 'Verify your email', 'Enter your password'];
  const stepSubs   = ['Sign in to your account to continue', `We sent a code to ${email}`, `Almost there — ${email}`];

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700&display=swap');
        .lp-root * { box-sizing: border-box; margin: 0; padding: 0; }
        .lp-root { font-family: 'Plus Jakarta Sans', -apple-system, sans-serif; }
        .lp-root input { font-family: 'Plus Jakarta Sans', -apple-system, sans-serif !important; }
        @media (max-width: 768px) {
          .lp-left  { display: none !important; }
          .lp-right { width: 100% !important; }
        }
      `}</style>

      <div className="lp-root" style={{ display: 'flex', minHeight: '100vh' }}>

        {/* ── LEFT BRAND PANEL ── */}
        <div className="lp-left" style={{
          width: '42%', background: '#1B1464',
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center',
          padding: '48px 40px', position: 'relative', overflow: 'hidden',
        }}>
          <div style={{ position:'absolute', top:-80, right:-80, width:280, height:280, borderRadius:'50%', background:'rgba(255,255,255,0.03)' }} />
          <div style={{ position:'absolute', bottom:-60, left:-60, width:220, height:220, borderRadius:'50%', background:'rgba(255,255,255,0.025)' }} />
          <div style={{ position:'absolute', top:'30%', left:-40, width:140, height:140, borderRadius:'50%', background:'rgba(255,165,0,0.04)' }} />

          {/* Logos row */}
          <div style={{ display:'flex', alignItems:'center', gap:20, marginBottom:28, zIndex:1 }}>
            {['/Images/radhaKrishnaImg.png', '/Images/radika_log.png'].map((src, i) => (
              <React.Fragment key={i}>
                {i === 1 && <div style={{ width:1, height:60, background:'rgba(255,255,255,0.15)' }} />}
                <div style={{
                  width:72, height:72, borderRadius:'50%',
                  border:'1.5px solid rgba(255,255,255,0.2)',
                  background:'rgba(255,255,255,0.08)',
                  overflow:'hidden', flexShrink:0,
                  display:'flex', alignItems:'center', justifyContent:'center',
                  fontSize: 28,
                }}>
                  <img
                    src={src} alt=""
                    style={{ width:'100%', height:'100%', objectFit:'cover', borderRadius:'50%' }}
                    onError={e => { e.target.style.display='none'; e.target.parentElement.textContent = i===0 ? '🌸' : '🪷'; }}
                  />
                </div>
              </React.Fragment>
            ))}
          </div>

          {/* Trust content */}
          <div style={{ zIndex:1, textAlign:'center' }}>
            <p style={{ fontSize:11, color:'rgba(255,255,255,0.4)', letterSpacing:0.8, lineHeight:1.9, marginBottom:12 }}>
              ॥ श्री गणेशाय नमः ॥ &nbsp;·&nbsp; ॥ श्री साँवलाजी भगवान नमः ॥
            </p>
            <h1 style={{ fontSize:22, fontWeight:700, color:'#fff', lineHeight:1.35, marginBottom:6 }}>
              श्री राधिका सेवा<br />फाउन्डेशन
            </h1>
            <p style={{ fontSize:13, color:'rgba(255,255,255,0.55)', marginBottom:18 }}>
              अहमदाबाद - गुजरात
            </p>
            <div style={{ width:48, height:2, background:'rgba(255,165,0,0.7)', borderRadius:2, margin:'0 auto 18px' }} />
            <p style={{ fontSize:11.5, color:'rgba(255,255,255,0.35)', lineHeight:1.75, maxWidth:240, margin:'0 auto 10px' }}>
              हेड ऑफिस :- C-3, रविराज अपार्टमेन्ट,<br />
              वृंदावन सोसायटी के पास, ओढव,<br />
              अहमदाबाद - गुजरात
            </p>
            <p style={{ fontSize:12, color:'rgba(255,200,80,0.65)', letterSpacing:0.4 }}>
              📞 9408371119 / 8460878021
            </p>
          </div>
        </div>

        {/* ── RIGHT FORM PANEL ── */}
        <div className="lp-right" style={{
          flex:1, display:'flex', alignItems:'center', justifyContent:'center',
          padding:'40px 32px', background:'#fff',
        }}>
          <div style={{ width:'100%', maxWidth:380 }}>

            <h2 style={{ fontSize:26, fontWeight:700, color:'#111827', marginBottom:6 }}>
              {stepTitles[step - 1]}
            </h2>
            <p style={{ fontSize:14, color:'#6b7280', marginBottom:28 }}>
              {stepSubs[step - 1]}
            </p>

            <StepIndicator step={step} />
            <SuccessBar msg={successMsg} />

            {/* STEP 1: Email */}
            {step === 1 && (
              <>
                <FieldInput
                  label="Email address"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  error={errors.email}
                  icon={<IconMail />}
                />
                <PrimaryBtn onClick={handleEmailStep} loading={loading}>
                  Continue &nbsp;<IconArrow />
                </PrimaryBtn>
              </>
            )}

            {/* STEP 2: OTP */}
            {step === 2 && (
              <>
                <div style={{ display:'flex', alignItems:'center', gap:6, fontSize:12, color:'#6b7280', marginBottom:16 }}>
                  <IconInfo />
                  <span>OTP sent to <strong style={{ color:'#111827' }}>{email}</strong></span>
                  <span style={{
                    display:'inline-flex', alignItems:'center', justifyContent:'center',
                    background: countdown > 0 ? 'rgba(27,20,100,0.07)' : 'rgba(239,68,68,0.08)',
                    color: countdown > 0 ? '#1B1464' : '#ef4444',
                    borderRadius:20, padding:'2px 10px',
                    fontSize:12, fontWeight:600, minWidth:44,
                  }}>
                    {countdown > 0 ? `${countdown}s` : 'Expired'}
                  </span>
                </div>
                <FieldInput
                  label="6-digit OTP"
                  type="text"
                  placeholder="• • • • • •"
                  value={otp}
                  onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  error={errors.otp}
                  icon={<IconLock />}
                />
                <PrimaryBtn onClick={handleOtpStep} loading={loading}>
                  Verify OTP
                </PrimaryBtn>
                <div style={{ display:'flex', justifyContent:'space-between', marginTop:14 }}>
                  <TextBtn onClick={handleResendOTP} disabled={!canResend}>Resend OTP</TextBtn>
                  <TextBtn onClick={() => { setStep(1); setOtp(''); setErrors({}); }}>← Change email</TextBtn>
                </div>
              </>
            )}

            {/* STEP 3: Password */}
            {step === 3 && (
              <>
                <FieldInput
                  label="Password"
                  type={showPw ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  error={errors.password}
                  icon={<IconLock />}
                  rightSlot={
                    <button
                      type="button"
                      onClick={() => setShowPw(p => !p)}
                      style={{ background:'none', border:'none', cursor:'pointer', color:'#9ca3af', display:'flex', alignItems:'center', padding:4 }}
                    >
                      {showPw ? <IconEyeOff /> : <IconEyeOn />}
                    </button>
                  }
                />
                <PrimaryBtn onClick={handlePasswordStep} loading={loading}>
                  Sign In
                </PrimaryBtn>
                <div style={{ display:'flex', justifyContent:'space-between', marginTop:14 }}>
                  <TextBtn onClick={handleForgotPassword}>Forgot password?</TextBtn>
                  <TextBtn onClick={() => { setStep(1); setPassword(''); setErrors({}); }}>← Change email</TextBtn>
                </div>
              </>
            )}

          </div>
        </div>

      </div>
    </>
  );
};

export default LoginPage;