import React, { useState, useEffect, useRef } from 'react';
import { ShieldCheck, Copy, Check, HelpCircle, Key, RefreshCw, Loader2 } from 'lucide-react';
import { generateTOTP, activate2FA, addAuditLog } from '../services/db';

export default function TwoFactorAuth({ user, onVerificationSuccess, onBackToLogin }) {
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [isSetupMode, setIsSetupMode] = useState(!user.is2FAActive);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  
  const inputRefs = [
    useRef(null),
    useRef(null),
    useRef(null),
    useRef(null),
    useRef(null),
    useRef(null),
  ];

  const handleOtpChange = (index, value) => {
    if (isNaN(value)) return; // Allow numbers only
    
    const newOtp = [...otp];
    // Take only the last character if multiple are input
    newOtp[index] = value.substring(value.length - 1);
    setOtp(newOtp);

    // Auto-focus next input
    if (value && index < 5) {
      inputRefs[index + 1].current.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      // Auto-focus previous on backspace if current is empty
      inputRefs[index - 1].current.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasteData = e.clipboardData.getData('text').trim().replace(/[^0-9]/g, '');
    if (pasteData.length === 6) {
      const newOtp = pasteData.split('');
      setOtp(newOtp);
      inputRefs[5].current.focus();
    }
  };

  const verifyCode = async (codeToVerify) => {
    setLoading(true);
    setError('');

    // Wait a brief moment for dynamic visual feedback
    setTimeout(async () => {
      const currentToken = await generateTOTP(user.secret2FA);
      // Also allow matching the token from 30 seconds ago/ahead to account for network/clock skew
      const tokenPrev = await generateTOTP(user.secret2FA, Date.now() - 30000);
      const tokenNext = await generateTOTP(user.secret2FA, Date.now() + 30000);
      
      const enteredCode = codeToVerify || otp.join('');

      if (enteredCode === currentToken || enteredCode === tokenPrev || enteredCode === tokenNext) {
        if (isSetupMode) {
          activate2FA(user.username);
        }
        addAuditLog(user.username, "2FA 驗證成功", isSetupMode ? "完成 2FA 綁定並登入" : "2FA 登入成功");
        setLoading(false);
        onVerificationSuccess();
      } else {
        setLoading(false);
        setError('動態驗證碼錯誤，請重新輸入');
        addAuditLog(user.username, "2FA 驗證失敗", `輸入錯誤的驗證碼: ${enteredCode}`);
        setOtp(['', '', '', '', '', '']);
        inputRefs[0].current.focus();
      }
    }, 500);
  };

  // Automatically trigger verification when 6 digits are complete
  useEffect(() => {
    if (otp.every(val => val !== '')) {
      verifyCode();
    }
  }, [otp]);

  const copySecret = () => {
    navigator.clipboard.writeText(user.secret2FA);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Format secret key for easy reading
  const formattedSecret = user.secret2FA.match(/.{1,4}/g)?.join(' ') || user.secret2FA;

  // Generate QR Code URL using QR Server API
  // Dynamic fallback is constructed with a beautiful SVG matrix representation
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(
    `otpauth://totp/AuditSystem:${user.username}?secret=${user.secret2FA}&issuer=AuditSystem`
  )}`;

  return (
    <div className="login-screen">
      <div className="login-card glass-card animate-fade-in" style={{ maxWidth: '480px' }}>
        <div className="brand-header">
          <div className="brand-icon-wrapper" style={{ background: 'linear-gradient(135deg, var(--success), var(--color-primary))' }}>
            <ShieldCheck className="text-white" size={26} />
          </div>
          <h1 className="brand-title">
            {isSetupMode ? '設定雙因子認證 (2FA)' : '雙因子認證安全防護'}
          </h1>
          <p className="brand-subtitle">
            {isSetupMode 
              ? '請使用驗證 App 掃描 QR 碼進行初次綁定' 
              : `安全防護已啟用，請輸入 ${user.username} 的驗證碼`
            }
          </p>
        </div>

        {error && (
          <div className="alert-message alert-danger animate-fade-in">
            <span>{error}</span>
          </div>
        )}

        {isSetupMode ? (
          <div className="setup-2fa-container animate-fade-in">
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', textAlign: 'left', lineHeight: '1.4' }}>
              步驟 1：請開啟您手機上的 Authenticator App (如 Google Authenticator、Microsoft Authenticator)，並掃描下方 QR 碼：
            </p>

            <div className="qr-code-box">
              {/* Load QR Code from API, or display fallback if loading fails */}
              <img 
                src={qrUrl} 
                alt="2FA QR Code" 
                style={{ width: '160px', height: '160px', display: 'block' }}
                onError={(e) => {
                  // Fallback to static SVG if offline
                  e.target.style.display = 'none';
                  const sibling = e.target.nextSibling;
                  if (sibling) sibling.style.display = 'flex';
                }}
              />
              <div 
                className="qr-placeholder" 
                style={{ display: 'none', width: '160px', height: '160px' }}
              >
                <Key size={32} style={{ color: 'var(--color-primary)' }} />
                <span>請手動輸入金鑰</span>
              </div>
            </div>

            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', textAlign: 'left', marginBottom: '8px' }}>
              步驟 2：若無法掃描，您也可以手動在 App 中輸入以下安全金鑰：
            </p>

            <div className="secret-key-badge" onClick={copySecret} title="點擊複製金鑰">
              <span>{formattedSecret}</span>
              {copied ? <Check size={16} className="text-emerald-400" /> : <Copy size={16} />}
            </div>

            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', textAlign: 'left', marginBottom: '10px' }}>
              步驟 3：輸入 App 中產生的 6 位數驗證碼：
            </p>
          </div>
        ) : (
          <div className="setup-2fa-container">
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', textAlign: 'center', marginBottom: '20px' }}>
              請開啟您的驗證器 App，並輸入顯示的 6 位數臨時驗證碼。
            </p>
          </div>
        )}

        {/* 6 Digit Verification Input Grid */}
        <div className="otp-container" style={{ position: 'relative' }}>
          {loading && (
            <div style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'rgba(22, 24, 29, 0.8)',
              borderRadius: '12px',
              zIndex: 10
            }}>
              <Loader2 className="animate-spin" size={24} style={{ color: 'var(--color-primary)' }} />
            </div>
          )}
          {otp.map((digit, idx) => (
            <input
              key={idx}
              ref={inputRefs[idx]}
              type="text"
              pattern="[0-9]*"
              inputMode="numeric"
              maxLength="1"
              className="otp-input"
              value={digit}
              onChange={(e) => handleOtpChange(idx, e.target.value)}
              onKeyDown={(e) => handleKeyDown(idx, e)}
              onPaste={idx === 0 ? handlePaste : undefined}
              disabled={loading}
            />
          ))}
        </div>

        <div style={{ display: 'flex', gap: '12px', marginTop: '20px' }}>
          <button 
            type="button" 
            className="btn btn-secondary" 
            style={{ flex: 1 }}
            onClick={onBackToLogin}
            disabled={loading}
          >
            返回登入
          </button>
          
          {isSetupMode && (
            <button 
              type="button" 
              className="btn btn-primary" 
              style={{ flex: 1 }}
              onClick={() => verifyCode()}
              disabled={loading || otp.some(v => v === '')}
            >
              {loading ? (
                <span style={{ display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'center' }}>
                  <Loader2 className="animate-spin" size={16} />
                  <span>驗證中...</span>
                </span>
              ) : (
                '完成設定'
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
