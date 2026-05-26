import React, { useState, useEffect } from 'react';
import { Key, ShieldAlert, Check, RefreshCw, X, User } from 'lucide-react';
import { changePasswordSelf, reset2FASelf, verifyPasswordStrength } from '../services/db';

export default function PersonalSettings({ currentUser, onReset2FASelf }) {
  // Password Change State
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwdError, setPwdError] = useState('');
  const [pwdSuccess, setPwdSuccess] = useState('');
  const [oldPwdErrorMsg, setOldPwdErrorMsg] = useState('');
  const [confirmPwdErrorMsg, setConfirmPwdErrorMsg] = useState('');
  const [strength, setStrength] = useState({ isValid: false, score: 0, criteria: {}, label: '弱 (Weak)', color: '#ef4444' });

  // Update password complexity on change
  useEffect(() => {
    setStrength(verifyPasswordStrength(newPassword));
  }, [newPassword]);

  const handlePwdSubmit = (e) => {
    e.preventDefault();
    setPwdError('');
    setPwdSuccess('');
    setOldPwdErrorMsg('');
    setConfirmPwdErrorMsg('');

    if (!oldPassword) {
      setOldPwdErrorMsg('請輸入舊密碼');
      setPwdError('請輸入舊密碼');
      return;
    }

    if (!newPassword) {
      setPwdError('請輸入新密碼');
      return;
    }

    if (!strength.isValid) {
      setPwdError('新密碼強度不足，必須符合所有複雜度條件');
      return;
    }

    if (newPassword !== confirmPassword) {
      setConfirmPwdErrorMsg('兩次輸入的新密碼不相符');
      setPwdError('兩次輸入的新密碼不相符');
      return;
    }

    if (oldPassword === newPassword) {
      setPwdError('新密碼不能與舊密碼相同');
      return;
    }

    const res = changePasswordSelf(currentUser.username, oldPassword, newPassword);
    if (res.success) {
      setPwdSuccess('密碼變更成功！');
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } else {
      if (res.message === '舊密碼輸入錯誤') {
        setOldPwdErrorMsg('舊密碼輸入錯誤，請重新確認');
      }
      setPwdError(res.message);
    }
  };

  const handleReset2FA = () => {
    const message = `警告：確定要重設您自己帳號的雙因子認證 (2FA) 嗎？\n\n系統將會解除您目前的 Authenticator 綁定並登出，隨後引導您前往 QR Code 設定頁面重新掃描綁定。`;
    if (confirm(message)) {
      const res = reset2FASelf(currentUser.username);
      if (res.success) {
        alert('2FA 已重設，系統將立刻引導您進入 2FA 綁定頁面。');
        onReset2FASelf(res.updatedUser);
      } else {
        alert(res.message);
      }
    }
  };

  const renderComplexityChecklist = () => {
    const { criteria } = strength;
    const checklist = [
      { key: 'length', text: '長度至少 8 碼以上' },
      { key: 'upper', text: '包含大寫英文字母 (A-Z)' },
      { key: 'lower', text: '包含小寫英文字母 (a-z)' },
      { key: 'number', text: '包含數字 (0-9)' },
      { key: 'special', text: '包含特殊字元 (例如 !@#$%^&*)' },
    ];

    return (
      <div className="password-check-list">
        <span style={{ fontSize: '0.75rem', fontWeight: '600', color: 'var(--text-secondary)', marginBottom: '4px', display: 'block' }}>
          新密碼強度：
          <span style={{ color: strength.color, fontWeight: '700' }}>
            {strength.label}
          </span>
        </span>
        
        {checklist.map((item) => (
          <div key={item.key} className={`check-item ${criteria[item.key] ? 'valid' : ''}`}>
            <span className="check-icon">
              {criteria[item.key] ? <Check size={12} /> : <X size={12} style={{ color: 'var(--text-muted)' }} />}
            </span>
            <span>{item.text}</span>
          </div>
        ))}

        <div className="strength-meter-bar">
          <div 
            className="strength-meter-fill" 
            style={{ 
              width: `${(strength.score / 5) * 100}%`, 
              backgroundColor: strength.color 
            }} 
          />
        </div>
      </div>
    );
  };

  return (
    <div className="user-mgmt-layout animate-fade-in" style={{ maxWidth: '800px' }}>
      <div>
        <h2 style={{ fontSize: '1.5rem', fontWeight: '700', marginBottom: '4px' }}>個人帳戶安全設定</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>變更登入密碼、自行重設雙因子安全密鑰以重新綁定認證器</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '24px' }}>
        {/* Profile overview */}
        <div className="glass-card" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: '600', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <User size={18} style={{ color: 'var(--color-primary)' }} />
            <span>個人基本資料</span>
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', fontSize: '0.9rem' }}>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>帳號名稱：</span>
              <strong style={{ color: '#fff', fontSize: '1rem' }}>{currentUser.username}</strong>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>帳戶角色：</span>
              <span className={`user-role-badge badge-${currentUser.role.toLowerCase()}`} style={{ fontSize: '0.75rem', padding: '3px 8px' }}>
                {currentUser.role === 'Administrator' ? '系統管理員' : currentUser.role === 'Auditor' ? '資安審計員' : '一般訪客'}
              </span>
            </div>
          </div>
        </div>

        {/* Change Password Panel */}
        <div className="glass-card" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: '600', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Key size={18} style={{ color: 'var(--color-primary)' }} />
            <span>修改密碼</span>
          </h3>

          {pwdError && (
            <div className="alert-message alert-danger animate-fade-in" style={{ padding: '10px', fontSize: '0.85rem' }}>
              <ShieldAlert size={16} />
              <span>{pwdError}</span>
            </div>
          )}
          {pwdSuccess && (
            <div className="alert-message alert-success animate-fade-in" style={{ padding: '10px', fontSize: '0.85rem' }}>
              <Check size={16} />
              <span>{pwdSuccess}</span>
            </div>
          )}

          <form onSubmit={handlePwdSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="input-group" style={{ marginBottom: 0 }}>
              <label className="input-label">請輸入舊密碼</label>
              <input
                type="password"
                className="input-field-simple"
                style={{ borderColor: oldPwdErrorMsg ? 'var(--danger)' : 'var(--border-glass)' }}
                placeholder="目前的登入密碼"
                value={oldPassword}
                onChange={(e) => {
                  setOldPassword(e.target.value);
                  if (oldPwdErrorMsg) setOldPwdErrorMsg('');
                }}
              />
              {oldPwdErrorMsg && (
                <div style={{ color: 'var(--danger)', fontSize: '0.8rem', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <ShieldAlert size={12} />
                  <span>{oldPwdErrorMsg}</span>
                </div>
              )}
            </div>

            <div className="input-group" style={{ marginBottom: 0 }}>
              <label className="input-label">請輸入新密碼</label>
              <input
                type="password"
                className="input-field-simple"
                placeholder="請輸入符合強度規則之密碼"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>

            {/* Password strength dynamic checklist */}
            {newPassword && renderComplexityChecklist()}

            <div className="input-group" style={{ marginBottom: 0 }}>
              <label className="input-label">確認新密碼</label>
              <input
                type="password"
                className="input-field-simple"
                style={{ borderColor: confirmPwdErrorMsg ? 'var(--danger)' : 'var(--border-glass)' }}
                placeholder="再次輸入新密碼以供確認"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (confirmPwdErrorMsg) setConfirmPwdErrorMsg('');
                }}
              />
              {confirmPassword && (
                <div style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '6px', 
                  fontSize: '0.8rem', 
                  marginTop: '6px',
                  color: newPassword === confirmPassword ? 'var(--success)' : 'var(--danger)' 
                }}>
                  {newPassword === confirmPassword ? (
                    <>
                      <Check size={14} className="text-emerald-400" />
                      <span>兩次輸入的新密碼相符</span>
                    </>
                  ) : (
                    <>
                      <X size={14} style={{ color: 'var(--danger)' }} />
                      <span>兩次輸入的新密碼不相符</span>
                    </>
                  )}
                </div>
              )}
              {confirmPwdErrorMsg && (
                <div style={{ color: 'var(--danger)', fontSize: '0.8rem', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <ShieldAlert size={12} />
                  <span>{confirmPwdErrorMsg}</span>
                </div>
              )}
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: 'fit-content', alignSelf: 'flex-start', height: '40px', padding: '0 24px' }}
            >
              更新密碼
            </button>
          </form>
        </div>

        {/* Self-Reset 2FA Panel */}
        <div className="glass-card" style={{ padding: '24px', borderColor: 'rgba(245, 158, 11, 0.2)' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: '600', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--warning)' }}>
            <RefreshCw size={18} />
            <span>重置雙因子認證 (2FA)</span>
          </h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', lineHeight: '1.5', marginBottom: '16px' }}>
            若您更換了手機設備或需要重新綁定身分驗證器（如 Google Authenticator），您可以重置您目前帳號的雙因子金鑰。
            <br />
            <strong style={{ color: 'var(--danger)' }}>注意：重設後，系統會自動登出並立即轉移至 2FA 綁定引導畫面，您需要使用 Authenticator App 掃描新的 QR Code 完成設定後方可重新登入。</strong>
          </p>

          <button
            type="button"
            className="btn"
            style={{
              background: 'rgba(245, 158, 11, 0.12)',
              color: 'var(--warning)',
              border: '1px solid rgba(245, 158, 11, 0.3)',
              padding: '0 20px',
              height: '40px'
            }}
            onClick={handleReset2FA}
          >
            重設雙因子認證
          </button>
        </div>
      </div>
    </div>
  );
}
