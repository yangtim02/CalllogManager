import React, { useState, useEffect } from 'react';
import Login from './components/Login';
import TwoFactorAuth from './components/TwoFactorAuth';
import Dashboard from './components/Dashboard';
import { addAuditLog } from './services/db';
import { Loader2 } from 'lucide-react';

export default function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [tempUser, setTempUser] = useState(null); // User that passed credentials, waiting for 2FA
  const [loading, setLoading] = useState(true);

  // Restore session from sessionStorage on mount
  useEffect(() => {
    try {
      const savedUser = sessionStorage.getItem('gemini_current_user');
      if (savedUser) {
        setCurrentUser(JSON.parse(savedUser));
      }
    } catch (e) {
      console.error('Error restoring session:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleLoginSuccess = (user) => {
    setTempUser(user);
  };

  const handle2FAVerificationSuccess = () => {
    if (tempUser) {
      setCurrentUser(tempUser);
      sessionStorage.setItem('gemini_current_user', JSON.stringify(tempUser));
      addAuditLog(tempUser.username, '登入成功', '使用者成功登入系統（已通過雙因子認證）');
      setTempUser(null);
    }
  };

  const handleLogout = () => {
    if (currentUser) {
      addAuditLog(currentUser.username, '登出成功', '使用者主動登出系統');
      setCurrentUser(null);
      sessionStorage.removeItem('gemini_current_user');
    }
  };

  const handleReset2FASelf = (updatedUser) => {
    sessionStorage.removeItem('gemini_current_user');
    setTempUser(updatedUser);
    setCurrentUser(null);
  };

  const handleBackToLogin = () => {
    setTempUser(null);
  };

  if (loading) {
    return (
      <div className="app-container" style={{ justifyContent: 'center', alignItems: 'center' }}>
        <Loader2 className="animate-spin" size={32} style={{ color: 'var(--color-primary)' }} />
      </div>
    );
  }

  return (
    <div className="app-container">
      {/* Decorative ambient glowing backgrounds */}
      <div className="glow-orb orb-1"></div>
      <div className="glow-orb orb-2"></div>

      {currentUser ? (
        // Logged In Dashboard
        <Dashboard currentUser={currentUser} onLogout={handleLogout} onReset2FASelf={handleReset2FASelf} />
      ) : tempUser ? (
        // Waiting for 2FA Verification
        <TwoFactorAuth 
          user={tempUser} 
          onVerificationSuccess={handle2FAVerificationSuccess} 
          onBackToLogin={handleBackToLogin}
        />
      ) : (
        // Login Page
        <Login onLoginSuccess={handleLoginSuccess} />
      )}
    </div>
  );
}
