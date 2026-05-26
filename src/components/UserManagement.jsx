import React, { useState, useEffect } from 'react';
import { UserPlus, Key, RefreshCw, Trash2, X, Check, ShieldAlert, FileText, UserCheck, Edit } from 'lucide-react';
import { 
  addUser, 
  deleteUser, 
  changePassword, 
  reset2FA, 
  verifyPasswordStrength,
  getAuditLogs,
  clearAuditLogs,
  getCustomerClasses,
  formatPhoneNumber,
  updateUserAllowedNumbers
} from '../services/db';

export default function UserManagement({ currentUser }) {
  const [users, setUsers] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [customerClasses, setCustomerClasses] = useState({});
  const [showAddDrawer, setShowAddDrawer] = useState(false);
  const [showPwdModal, setShowPwdModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [editAllowedNumbers, setEditAllowedNumbers] = useState([]);
  const [editError, setEditError] = useState('');
  const [editSuccess, setEditSuccess] = useState('');
  
  // Sorting State
  const [sortField, setSortField] = useState('username');
  const [sortDirection, setSortDirection] = useState('asc');
  
  // Add User Form State
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState(currentUser.role === 'Guest' ? 'CustomerUser' : 'Auditor');
  const [newAllowedNumbers, setNewAllowedNumbers] = useState([]);
  const [addError, setAddError] = useState('');
  const [addSuccess, setAddSuccess] = useState('');

  // Password Modification State
  const [modPassword, setModPassword] = useState('');
  const [modError, setModError] = useState('');
  const [modSuccess, setModSuccess] = useState('');

  // Password Complexity Metrics (Realtime)
  const [addStrength, setAddStrength] = useState({ isValid: false, score: 0, criteria: {}, label: '弱 (Weak)', color: '#ef4444' });
  const [modStrength, setModStrength] = useState({ isValid: false, score: 0, criteria: {}, label: '弱 (Weak)', color: '#ef4444' });

  // Load user data and audit logs from localStorage
  const refreshData = () => {
    let list = JSON.parse(localStorage.getItem('gemini_users')) || [];
    if (currentUser.role === 'Guest') {
      list = list.filter(u => u.createdBy === currentUser.username);
    }
    setUsers(list);
    setAuditLogs(getAuditLogs());
    setCustomerClasses(getCustomerClasses());
  };

  useEffect(() => {
    refreshData();
  }, []);

  // Update password complexity metrics on input change
  useEffect(() => {
    setAddStrength(verifyPasswordStrength(newPassword));
  }, [newPassword]);

  useEffect(() => {
    setModStrength(verifyPasswordStrength(modPassword));
  }, [modPassword]);

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const sortedUsers = [...users].sort((a, b) => {
    let valA = a[sortField];
    let valB = b[sortField];
    
    if (sortField === 'role') {
      const roleOrder = { 'Administrator': 1, 'Auditor': 2, 'Guest': 3 };
      valA = roleOrder[a.role] || 4;
      valB = roleOrder[b.role] || 4;
    } else if (sortField === 'is2FAActive') {
      valA = a.is2FAActive ? 1 : 0;
      valB = b.is2FAActive ? 1 : 0;
    } else if (sortField === 'createdAt') {
      valA = new Date(a.createdAt).getTime();
      valB = new Date(b.createdAt).getTime();
    } else {
      valA = (valA || '').toString().toLowerCase();
      valB = (valB || '').toString().toLowerCase();
    }

    if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
    if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
    return 0;
  });

  const handleClearLogs = () => {
    if (confirm('確定要清除所有系統稽核日誌嗎？此動作將無法復原。')) {
      const newLogs = clearAuditLogs(currentUser.username);
      setAuditLogs(newLogs);
    }
  };

  const handleAddUserSubmit = (e) => {
    e.preventDefault();
    setAddError('');
    setAddSuccess('');

    if (!newUsername.trim()) {
      setAddError('請輸入使用者名稱');
      return;
    }

    if (!newPassword) {
      setAddError('請輸入初始密碼');
      return;
    }

    if (!addStrength.isValid) {
      setAddError('初始密碼強度不足，必須符合所有複雜度條件');
      return;
    }

    const assignedNumbers = newRole === 'Administrator' ? ['*'] : newAllowedNumbers;
    if (newRole !== 'Administrator' && assignedNumbers.length === 0) {
      setAddError('非管理員帳戶必須至少選取一個允許存取的客戶專線');
      return;
    }

    const res = addUser(currentUser.username, newUsername, newPassword, newRole, assignedNumbers);
    if (res.success) {
      setAddSuccess(`使用者 ${newUsername} 新增成功！雙因子密鑰已自動產生。`);
      setNewUsername('');
      setNewPassword('');
      setNewRole(currentUser.role === 'Guest' ? 'CustomerUser' : 'Auditor');
      setNewAllowedNumbers([]);
      refreshData();
      // Keep drawer open for a bit to show success message, then close
      setTimeout(() => {
        setShowAddDrawer(false);
        setAddSuccess('');
      }, 1500);
    } else {
      setAddError(res.message);
    }
  };

  const handlePwdSubmit = (e) => {
    e.preventDefault();
    setModError('');
    setModSuccess('');

    if (!modStrength.isValid) {
      setModError('密碼強度不足，必須符合所有複雜度條件');
      return;
    }

    const res = changePassword(currentUser.username, selectedUser.username, modPassword);
    if (res.success) {
      setModSuccess('密碼修改成功！');
      setModPassword('');
      refreshData();
      setTimeout(() => {
        setShowPwdModal(false);
        setSelectedUser(null);
        setModSuccess('');
      }, 1500);
    } else {
      setModError(res.message);
    }
  };

  const handleEditSubmit = (e) => {
    e.preventDefault();
    setEditError('');
    setEditSuccess('');

    const assignedNumbers = selectedUser.role === 'Administrator' ? ['*'] : editAllowedNumbers;
    if (selectedUser.role !== 'Administrator' && assignedNumbers.length === 0) {
      setEditError('非管理員帳戶必須至少選取一個允許存取的客戶專線');
      return;
    }

    const res = updateUserAllowedNumbers(currentUser.username, selectedUser.username, assignedNumbers);
    if (res.success) {
      setEditSuccess('使用者權限修改成功！');
      refreshData();
      setTimeout(() => {
        setShowEditModal(false);
        setSelectedUser(null);
        setEditSuccess('');
      }, 1500);
    } else {
      setEditError(res.message);
    }
  };

  const handleDeleteClick = (usernameToDelete) => {
    if (confirm(`確定要刪除帳號「${usernameToDelete}」嗎？此操作將永久移除其權限。`)) {
      const res = deleteUser(currentUser.username, usernameToDelete);
      if (res.success) {
        refreshData();
      } else {
        alert(res.message);
      }
    }
  };

  const handleReset2FAClick = (usernameToReset) => {
    if (confirm(`確定要重設「${usernameToReset}」的雙因子認證 (2FA) 嗎？\n重設後，該使用者下次登入時必須重新掃描 QR 碼進行設定。`)) {
      const res = reset2FA(currentUser.username, usernameToReset);
      if (res.success) {
        refreshData();
        alert(`已重設該使用者的 2FA 狀態。\n新安全金鑰為: ${res.newSecret}\n該使用者下次登入時將會重新看到 QR Code。`);
      } else {
        alert(res.message);
      }
    }
  };

  // Password Complexity checklist UI renderer
  const renderComplexityChecklist = (strength) => {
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
          密碼強度：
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
    <div className="user-mgmt-layout animate-fade-in">
      {/* Upper header */}
      <div className="mgmt-header">
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: '700', marginBottom: '4px' }}>帳戶權限與安全性管理</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>新增使用者帳號、指派權限群組、重設雙因子安全鎖及追蹤稽核日誌</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAddDrawer(true)}>
          <UserPlus size={18} />
          <span>新增使用者</span>
        </button>
      </div>

      {/* Main user table */}
      <div className="user-table-container">
        <table className="user-table">
          <thead>
            <tr>
              <th onClick={() => handleSort('username')} style={{ cursor: 'pointer', userSelect: 'none' }} title="按此排序使用者名稱">
                使用者名稱 {sortField === 'username' ? (sortDirection === 'asc' ? ' ▲' : ' ▼') : ''}
              </th>
              <th onClick={() => handleSort('role')} style={{ cursor: 'pointer', userSelect: 'none' }} title="按此排序權限角色">
                權限角色 {sortField === 'role' ? (sortDirection === 'asc' ? ' ▲' : ' ▼') : ''}
              </th>
              <th>指派客戶專線</th>
              <th onClick={() => handleSort('is2FAActive')} style={{ cursor: 'pointer', userSelect: 'none' }} title="按此排序雙因子狀態">
                雙因子 (2FA) 狀態 {sortField === 'is2FAActive' ? (sortDirection === 'asc' ? ' ▲' : ' ▼') : ''}
              </th>
              <th onClick={() => handleSort('createdAt')} style={{ cursor: 'pointer', userSelect: 'none' }} title="按此排序建立日期">
                建立日期 {sortField === 'createdAt' ? (sortDirection === 'asc' ? ' ▲' : ' ▼') : ''}
              </th>
              <th style={{ textAlign: 'center' }}>安全管理控制</th>
            </tr>
          </thead>
          <tbody>
            {sortedUsers.map((u) => (
              <tr key={u.id}>
                <td style={{ fontWeight: '600', color: '#fff' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div className="user-avatar" style={{ width: '28px', height: '28px', fontSize: '0.75rem' }}>
                      {u.username.substring(0, 2).toUpperCase()}
                    </div>
                    <span>{u.username}</span>
                    {u.username === currentUser.username && (
                      <span style={{ fontSize: '0.7rem', padding: '1px 5px', borderRadius: '4px', background: 'rgba(255,255,255,0.06)', color: 'var(--text-muted)' }}>
                        你
                      </span>
                    )}
                  </div>
                </td>
                <td>
                  <span className={`user-role-badge badge-${u.role.toLowerCase()}`}>
                    {u.role === 'Administrator' ? '系統管理員' : u.role === 'Auditor' ? '資安審計員' : u.role === 'Guest' ? '客戶管理者' : '一般使用者'}
                  </span>
                </td>
                 <td style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', maxWidth: '220px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={u.allowedCalledNumbers && u.allowedCalledNumbers.includes('*') ? '全部' : u.allowedCalledNumbers ? u.allowedCalledNumbers.map(n => customerClasses[n] || formatPhoneNumber(n)).join(', ') : '無'}>
                  {u.allowedCalledNumbers && u.allowedCalledNumbers.includes('*') ? (
                    <span style={{ color: '#a78bfa', fontWeight: '500' }}>全部客群</span>
                  ) : (
                    u.allowedCalledNumbers ? u.allowedCalledNumbers.map(n => customerClasses[n] || formatPhoneNumber(n)).join(', ') : '無權限'
                  )}
                </td>
                <td>
                  <span className={`status-badge ${u.is2FAActive ? 'active' : 'pending'}`}>
                    <span style={{
                      width: '6px',
                      height: '6px',
                      borderRadius: '50%',
                      background: u.is2FAActive ? 'var(--success)' : 'var(--warning)',
                      display: 'inline-block'
                    }} />
                    {u.is2FAActive ? '已啟用防護' : '待首次登入綁定'}
                  </span>
                </td>
                <td style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                  {new Date(u.createdAt).toLocaleDateString('zh-TW', {
                    year: 'numeric',
                    month: '2-digit',
                    day: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </td>
                <td>
                  <div className="table-actions" style={{ justifyContent: 'center' }}>
                    <button 
                      className="btn btn-secondary btn-ghost" 
                      style={{ padding: '6px', width: '32px', height: '32px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                      title="修改密碼"
                      onClick={() => {
                        setSelectedUser(u);
                        setShowPwdModal(true);
                      }}
                    >
                      <Key size={14} />
                    </button>
                    <button 
                      className="btn btn-secondary btn-ghost" 
                      style={{ padding: '6px', width: '32px', height: '32px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                      title="編輯使用者權限"
                      onClick={() => {
                        setSelectedUser(u);
                        setEditAllowedNumbers(u.allowedCalledNumbers || []);
                        setShowEditModal(false);
                        setEditError('');
                        setEditSuccess('');
                        setShowEditModal(true);
                      }}
                    >
                      <Edit size={14} />
                    </button>
                    <button 
                      className="btn btn-secondary btn-ghost" 
                      style={{ padding: '6px', width: '32px', height: '32px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: 'var(--warning)' }}
                      title="重設雙因子認證 (2FA)"
                      onClick={() => handleReset2FAClick(u.username)}
                    >
                      <RefreshCw size={14} />
                    </button>
                    <button 
                      className="btn btn-danger" 
                      style={{ padding: '6px', width: '32px', height: '32px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                      disabled={u.username === currentUser.username}
                      title={u.username === currentUser.username ? '不可刪除當前登入帳戶' : '刪除使用者'}
                      onClick={() => handleDeleteClick(u.username)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Audit Logs sub-panel */}
      {currentUser.role !== 'Guest' && (
        <div style={{ marginTop: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <FileText size={18} style={{ color: 'var(--color-primary)' }} />
              <h3 style={{ fontSize: '1.1rem', fontWeight: '600' }}>系統稽核日誌 (Audit Trail)</h3>
            </div>
            {currentUser.role === 'Administrator' && (
              <button 
                type="button" 
                className="btn btn-secondary" 
                style={{ 
                  padding: '4px 12px', 
                  fontSize: '0.75rem', 
                  height: '28px', 
                  color: 'var(--danger)', 
                  borderColor: 'rgba(239, 68, 68, 0.2)',
                  background: 'rgba(239, 68, 68, 0.05)'
                }}
                onClick={handleClearLogs}
              >
                一鍵清除日誌
              </button>
            )}
          </div>
          <div className="audit-logs-list">
            {auditLogs.map((log, index) => (
              <div key={index} className="audit-log-item">
                <div className="audit-log-meta">
                  <span className="audit-log-user">{log.user}</span>
                  <span>
                    {new Date(log.timestamp).toLocaleString('zh-TW', {
                      hour12: false
                    })}
                  </span>
                </div>
                <div>
                  <span className="audit-log-action">{log.action}</span>
                  <span style={{ color: 'var(--text-muted)', margin: '0 8px' }}>|</span>
                  <span className="audit-log-details">{log.details}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add User Slide-in Drawer */}
      {showAddDrawer && (
        <div className="modal-overlay" onClick={() => setShowAddDrawer(false)}>
          <div className="drawer-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ fontSize: '1.25rem', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <UserPlus size={20} style={{ color: 'var(--color-primary)' }} />
                <span>新增使用者</span>
              </h3>
              <button className="btn btn-secondary btn-ghost" style={{ padding: '6px' }} onClick={() => setShowAddDrawer(false)}>
                <X size={20} />
              </button>
            </div>

            <div className="drawer-body">
              {addError && (
                <div className="alert-message alert-danger animate-fade-in" style={{ padding: '10px', fontSize: '0.85rem' }}>
                  <ShieldAlert size={16} />
                  <span>{addError}</span>
                </div>
              )}
              {addSuccess && (
                <div className="alert-message alert-success animate-fade-in" style={{ padding: '10px', fontSize: '0.85rem' }}>
                  <UserCheck size={16} />
                  <span>{addSuccess}</span>
                </div>
              )}

              <form onSubmit={handleAddUserSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                <div className="input-group" style={{ marginBottom: 0 }}>
                  <label className="input-label">使用者名稱 (Username)</label>
                  <input
                    type="text"
                    className="input-field-simple"
                    placeholder="例如: tom_wu"
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    required
                  />
                </div>

                <div className="input-group" style={{ marginBottom: 0 }}>
                  <label className="input-label">權限角色 (Role)</label>
                  <select
                    className="input-field-simple"
                    style={{ background: '#1d212b', border: '1px solid var(--border-glass)', color: 'white' }}
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value)}
                    disabled={currentUser.role === 'Guest'}
                  >
                    {currentUser.role === 'Guest' ? (
                      <option value="CustomerUser">一般使用者 (CustomerUser)</option>
                    ) : (
                      <>
                        <option value="Administrator">系統管理員 (Administrator)</option>
                        <option value="Auditor">資安審計員 (Auditor)</option>
                        <option value="Guest">客戶管理者 (Customer Manager)</option>
                      </>
                    )}
                  </select>
                </div>

                <div className="input-group" style={{ marginBottom: 0 }}>
                  <label className="input-label">設定初始密碼 (Password)</label>
                  <input
                    type="password"
                    className="input-field-simple"
                    placeholder="請輸入符合強度規則之密碼"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                  />
                </div>

                {newRole !== 'Administrator' && (
                  <div className="input-group" style={{ marginBottom: 0 }}>
                    <label className="input-label">指派可存取客戶專線 (Designated Customers)</label>
                    <div style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                      background: 'rgba(0, 0, 0, 0.2)',
                      padding: '12px',
                      borderRadius: '8px',
                      border: '1px solid var(--border-glass)',
                      maxHeight: '140px',
                      overflowY: 'auto'
                    }}>
                      {Object.entries(customerClasses)
                        .filter(([num]) => currentUser.role !== 'Guest' || (currentUser.allowedCalledNumbers || []).includes('*') || (currentUser.allowedCalledNumbers || []).includes(num))
                        .map(([num, name]) => (
                          <label key={num} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', cursor: 'pointer' }}>
                            <input
                              type="checkbox"
                              checked={newAllowedNumbers.includes(num)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setNewAllowedNumbers([...newAllowedNumbers, num]);
                                } else {
                                  setNewAllowedNumbers(newAllowedNumbers.filter(n => n !== num));
                                }
                              }}
                            />
                            <span>{name} ({formatPhoneNumber(num)})</span>
                          </label>
                        ))}
                    </div>
                  </div>
                )}

                {/* Password strength dynamic checklist */}
                {newPassword && renderComplexityChecklist(addStrength)}

                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ width: '100%', marginTop: '15px', height: '44px' }}
                >
                  新增帳戶
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Change Password Modal */}
      {showPwdModal && selectedUser && (
        <div className="modal-overlay" onClick={() => {
          setShowPwdModal(false);
          setSelectedUser(null);
        }}>
          <div className="modal-content glass-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ fontSize: '1.2rem', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Key size={18} style={{ color: 'var(--color-primary)' }} />
                <span>修改 {selectedUser.username} 的密碼</span>
              </h3>
              <button className="btn btn-secondary btn-ghost" style={{ padding: '6px' }} onClick={() => {
                setShowPwdModal(false);
                setSelectedUser(null);
              }}>
                <X size={18} />
              </button>
            </div>

            {modError && (
              <div className="alert-message alert-danger animate-fade-in" style={{ padding: '10px', fontSize: '0.85rem' }}>
                <ShieldAlert size={16} />
                <span>{modError}</span>
              </div>
            )}
            {modSuccess && (
              <div className="alert-message alert-success animate-fade-in" style={{ padding: '10px', fontSize: '0.85rem' }}>
                <Check size={16} />
                <span>{modSuccess}</span>
              </div>
            )}

            <form onSubmit={handlePwdSubmit}>
              <div className="input-group" style={{ marginBottom: '15px' }}>
                <label className="input-label">請輸入新密碼</label>
                <input
                  type="password"
                  className="input-field-simple"
                  placeholder="請輸入符合強度規則之密碼"
                  value={modPassword}
                  onChange={(e) => setModPassword(e.target.value)}
                  required
                  autoFocus
                />
              </div>

              {modPassword && renderComplexityChecklist(modStrength)}

              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={() => {
                    setShowPwdModal(false);
                    setSelectedUser(null);
                  }}
                >
                  取消
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={!modStrength.isValid}
                >
                  確認修改
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {showEditModal && selectedUser && (
        <div className="modal-overlay" onClick={() => {
          setShowEditModal(false);
          setSelectedUser(null);
        }}>
          <div className="modal-content glass-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ fontSize: '1.2rem', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Edit size={18} style={{ color: 'var(--color-primary)' }} />
                <span>編輯 {selectedUser.username} 的存取專線</span>
              </h3>
              <button className="btn btn-secondary btn-ghost" style={{ padding: '6px' }} onClick={() => {
                setShowEditModal(false);
                setSelectedUser(null);
              }}>
                <X size={18} />
              </button>
            </div>

            {editError && (
              <div className="alert-message alert-danger animate-fade-in" style={{ padding: '10px', fontSize: '0.85rem' }}>
                <ShieldAlert size={16} />
                <span>{editError}</span>
              </div>
            )}
            {editSuccess && (
              <div className="alert-message alert-success animate-fade-in" style={{ padding: '10px', fontSize: '0.85rem' }}>
                <Check size={16} />
                <span>{editSuccess}</span>
              </div>
            )}

            <form onSubmit={handleEditSubmit}>
              <div className="input-group" style={{ marginBottom: '15px' }}>
                <label className="input-label">使用者名稱</label>
                <input
                  type="text"
                  className="input-field-simple"
                  value={selectedUser.username}
                  disabled
                  style={{ background: 'rgba(255, 255, 255, 0.05)', color: 'var(--text-secondary)' }}
                />
              </div>

              <div className="input-group" style={{ marginBottom: '15px' }}>
                <label className="input-label">權限角色</label>
                <input
                  type="text"
                  className="input-field-simple"
                  value={selectedUser.role === 'Administrator' ? '系統管理員' : selectedUser.role === 'Auditor' ? '資安審計員' : selectedUser.role === 'Guest' ? '客戶管理者' : '一般使用者'}
                  disabled
                  style={{ background: 'rgba(255, 255, 255, 0.05)', color: 'var(--text-secondary)' }}
                />
              </div>

              {selectedUser.role === 'Administrator' ? (
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '15px' }}>
                  系統管理員預設擁有所有客戶專線的存取權限，無需指派。
                </div>
              ) : (
                <div className="input-group" style={{ marginBottom: '15px' }}>
                  <label className="input-label">指派可存取客戶專線</label>
                  <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                    background: 'rgba(0, 0, 0, 0.2)',
                    padding: '12px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-glass)',
                    maxHeight: '200px',
                    overflowY: 'auto'
                  }}>
                    {Object.entries(customerClasses)
                      .filter(([num]) => currentUser.role !== 'Guest' || (currentUser.allowedCalledNumbers || []).includes('*') || (currentUser.allowedCalledNumbers || []).includes(num))
                      .map(([num, name]) => (
                        <label key={num} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={editAllowedNumbers.includes(num)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setEditAllowedNumbers([...editAllowedNumbers, num]);
                              } else {
                                setEditAllowedNumbers(editAllowedNumbers.filter(n => n !== num));
                              }
                            }}
                          />
                          <span>{name} ({formatPhoneNumber(num)})</span>
                        </label>
                      ))}
                  </div>
                </div>
              )}

              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={() => {
                    setShowEditModal(false);
                    setSelectedUser(null);
                  }}
                >
                  取消
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={selectedUser.role !== 'Administrator' && editAllowedNumbers.length === 0}
                >
                  確認修改
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
