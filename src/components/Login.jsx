import React, { useState } from 'react';
import { User, Lock, Eye, EyeOff, ShieldAlert, Loader2 } from 'lucide-react';
import { authenticate } from '../services/db';

export default function Login({ onLoginSuccess }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError('請輸入帳號和密碼');
      return;
    }

    setError('');
    setLoading(true);

    // Artificial tiny delay for premium experience (smooth transition)
    setTimeout(() => {
      const res = authenticate(username, password);
      setLoading(false);
      if (res.success) {
        onLoginSuccess(res.user);
      } else {
        setError(res.message);
      }
    }, 600);
  };

  return (
    <div className="login-screen">
      <div className="login-card glass-card animate-fade-in">
        <div className="brand-header">
          <div className="brand-icon-wrapper">
            <User className="text-white" size={26} />
          </div>
          <h1 className="brand-title">系統安全登入</h1>
          <p className="brand-subtitle">對話紀錄查詢與管理系統</p>
        </div>

        {error && (
          <div className="alert-message alert-danger animate-fade-in">
            <ShieldAlert size={18} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label className="input-label" htmlFor="username">帳號 (Username)</label>
            <div className="input-wrapper">
              <User className="input-icon" />
              <input
                id="username"
                type="text"
                className="input-field"
                placeholder="請輸入您的帳號"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                disabled={loading}
              />
            </div>
          </div>

          <div className="input-group">
            <label className="input-label" htmlFor="password">密碼 (Password)</label>
            <div className="input-wrapper">
              <Lock className="input-icon" />
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                className="input-field"
                placeholder="請輸入您的密碼"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                disabled={loading}
              />
              <button
                type="button"
                className="btn-ghost"
                style={{
                  position: 'absolute',
                  right: '12px',
                  padding: '6px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: '8px',
                  color: 'var(--text-muted)'
                }}
                onClick={() => setShowPassword(!showPassword)}
                disabled={loading}
                title={showPassword ? '隱藏密碼' : '顯示密碼'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: '10px', height: '48px' }}
            disabled={loading}
          >
            {loading ? (
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'center' }}>
                <Loader2 className="animate-spin" size={18} />
                <span>安全驗證中...</span>
              </span>
            ) : (
              '驗證帳戶'
            )}
          </button>
        </form>

        {/* Test accounts tips removed */}
      </div>
    </div>
  );
}
