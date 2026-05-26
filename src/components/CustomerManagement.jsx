import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Edit2, X, Check, ShieldAlert, PhoneCall, User, Tag } from 'lucide-react';
import { 
  getCustomers, 
  addCustomer, 
  deleteCustomer, 
  updateCustomerName, 
  getAllCalledNumbers,
  addCalledNumber,
  updateCalledNumber,
  deleteCalledNumber,
  assignNumbersToCustomer,
  formatPhoneNumber
} from '../services/db';

export default function CustomerManagement({ currentUser }) {
  const [customers, setCustomers] = useState([]);
  const [poolNumbers, setPoolNumbers] = useState([]);
  
  // Customers CRUD States
  const [newCustName, setNewCustName] = useState('');
  const [editCustId, setEditCustId] = useState(null);
  const [editCustName, setEditCustName] = useState('');

  // Called Numbers Pool CRUD States
  const [newPoolNumber, setNewPoolNumber] = useState('');
  const [editingNumber, setEditingNumber] = useState(null); // { oldNumber, value }

  // Errors / Success States
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const refreshData = () => {
    setCustomers(getCustomers());
    setPoolNumbers(getAllCalledNumbers());
  };

  useEffect(() => {
    refreshData();
  }, []);

  const showSuccessMsg = (msg) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(''), 3000);
  };

  const showErrorMsg = (msg) => {
    setError(msg);
    setTimeout(() => setError(''), 4000);
  };

  // Customers CRUD Actions
  const handleAddCustomerSubmit = (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!newCustName.trim()) {
      showErrorMsg('請輸入客戶名稱');
      return;
    }

    const res = addCustomer(currentUser.username, newCustName);
    if (res.success) {
      showSuccessMsg(`已成功新增客戶「${newCustName}」`);
      setNewCustName('');
      refreshData();
    } else {
      showErrorMsg(res.message);
    }
  };

  const handleDeleteCustomer = (id, name) => {
    const message = `警告：確定要刪除客戶 「${name}」 嗎？\n\n這只會移除此客戶分類，其原先指派的號碼將保留在號碼池中，但使用者權限將被相應更新。`;
    if (confirm(message)) {
      const res = deleteCustomer(currentUser.username, id);
      if (res.success) {
        showSuccessMsg(`已刪除客戶「${name}」`);
        refreshData();
      } else {
        showErrorMsg(res.message);
      }
    }
  };

  const startEditCustomer = (id, name) => {
    setEditCustId(id);
    setEditCustName(name);
  };

  const handleEditCustomerSubmit = (e, id) => {
    e.preventDefault();
    if (!editCustName.trim()) {
      alert('客戶名稱不能為空');
      return;
    }

    const res = updateCustomerName(currentUser.username, id, editCustName);
    if (res.success) {
      setEditCustId(null);
      setEditCustName('');
      refreshData();
      showSuccessMsg('已更新客戶名稱');
    } else {
      showErrorMsg(res.message);
    }
  };

  // Called Numbers Pool CRUD Actions
  const handleAddPoolNumber = (e) => {
    e.preventDefault();
    setError('');

    if (!newPoolNumber.trim()) {
      showErrorMsg('請輸入電話號碼');
      return;
    }

    const res = addCalledNumber(currentUser.username, newPoolNumber);
    if (res.success) {
      showSuccessMsg(`已成功新增號碼「${newPoolNumber}」到號碼池`);
      setNewPoolNumber('');
      refreshData();
    } else {
      showErrorMsg(res.message);
    }
  };

  const startEditPoolNumber = (num) => {
    setEditingNumber({
      oldNumber: num,
      value: num
    });
  };

  const handleEditPoolNumberSubmit = (e) => {
    e.preventDefault();
    if (!editingNumber.value.trim()) {
      alert('號碼不能為空');
      return;
    }

    const res = updateCalledNumber(currentUser.username, editingNumber.oldNumber, editingNumber.value);
    if (res.success) {
      setEditingNumber(null);
      refreshData();
      showSuccessMsg('已更新電話號碼');
    } else {
      showErrorMsg(res.message);
    }
  };

  const handleDeletePoolNumber = (num) => {
    if (confirm(`警告：確定要從系統中完全刪除號碼 「${formatPhoneNumber(num)}」 嗎？\n這將同時解除所有客戶及使用者與此號碼的關聯！`)) {
      const res = deleteCalledNumber(currentUser.username, num);
      if (res.success) {
        showSuccessMsg(`已刪除號碼「${formatPhoneNumber(num)}」`);
        refreshData();
      } else {
        showErrorMsg(res.message);
      }
    }
  };

  return (
    <div className="user-mgmt-layout animate-fade-in" style={{ paddingBottom: '50px' }}>
      <div>
        <h2 style={{ fontSize: '1.5rem', fontWeight: '700', marginBottom: '4px' }}>客戶線路管理 (Customer & Lines)</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>以客戶為主體進行線路管理。可在左側為客戶勾選多個被叫專線號碼；在右側維護系統的被叫號碼池。</p>
      </div>

      {error && (
        <div className="alert-message alert-danger animate-fade-in" style={{ padding: '10px', fontSize: '0.85rem' }}>
          <ShieldAlert size={16} />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="alert-message alert-success animate-fade-in" style={{ padding: '10px', fontSize: '0.85rem' }}>
          <Check size={16} />
          <span>{success}</span>
        </div>
      )}

      {/* Responsive Grid layout for splitting */}
      <div className="customer-split-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.8fr) minmax(0, 1.2fr)', gap: '24px', marginTop: '16px' }}>
        
        {/* Left Side: Customers Management */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          {/* Add Customer Card */}
          <div className="glass-card" style={{ padding: '20px' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: '600', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <User size={18} style={{ color: 'var(--color-primary)' }} />
              <span>新增客戶名稱</span>
            </h3>
            <form onSubmit={handleAddCustomerSubmit} style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              <input
                type="text"
                className="input-field-simple"
                style={{ flex: 1, height: '40px' }}
                placeholder="輸入客戶公司名稱 (例如: 遠東電信、台北市政府)"
                value={newCustName}
                onChange={(e) => setNewCustName(e.target.value)}
                required
              />
              <button type="submit" className="btn btn-primary" style={{ height: '40px', padding: '0 16px' }}>
                <Plus size={16} />
                <span>新增客戶</span>
              </button>
            </form>
          </div>

          {/* Customers Cards List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {customers.length === 0 ? (
              <div className="glass-card" style={{ padding: '30px', textAlign: 'center', color: 'var(--text-muted)' }}>
                目前無任何客戶，請在上方新增。
              </div>
            ) : (
              customers.map((cust) => (
                <div key={cust.id} className="glass-card animate-fade-in" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  
                  {/* Customer Card Header */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-glass)', paddingBottom: '10px' }}>
                    <div style={{ flex: 1, marginRight: '10px' }}>
                      {editCustId === cust.id ? (
                        <form onSubmit={(e) => handleEditCustomerSubmit(e, cust.id)} style={{ display: 'flex', gap: '6px' }}>
                          <input
                            type="text"
                            className="input-field-simple"
                            style={{ padding: '4px 8px', fontSize: '0.9rem', height: '32px' }}
                            value={editCustName}
                            onChange={(e) => setEditCustName(e.target.value)}
                            required
                            autoFocus
                          />
                          <button type="submit" className="btn btn-primary" style={{ padding: '4px 8px', height: '32px' }}>
                            <Check size={14} />
                          </button>
                          <button type="button" className="btn btn-secondary" style={{ padding: '4px 8px', height: '32px' }} onClick={() => setEditCustId(null)}>
                            <X size={14} />
                          </button>
                        </form>
                      ) : (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <User size={18} style={{ color: 'var(--color-primary)' }} />
                          <strong style={{ fontSize: '1.1rem', color: '#fff' }}>{cust.name}</strong>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>({cust.numbers.length} 個號碼)</span>
                        </div>
                      )}
                    </div>

                    {editCustId !== cust.id && (
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button 
                          className="btn btn-secondary btn-ghost" 
                          style={{ padding: '6px' }}
                          onClick={() => startEditCustomer(cust.id, cust.name)}
                          title="編輯客戶名稱"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button 
                          className="btn btn-danger" 
                          style={{ padding: '6px' }}
                          onClick={() => handleDeleteCustomer(cust.id, cust.name)}
                          title="刪除客戶"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Checkbox Called Numbers selector */}
                  <div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: '600', marginBottom: '8px' }}>
                      指派被叫專線號碼 (從系統號碼池勾選分配)：
                    </div>
                    {poolNumbers.length === 0 ? (
                      <div style={{ padding: '12px', fontSize: '0.85rem', color: 'var(--text-muted)', background: 'rgba(0,0,0,0.1)', borderRadius: '8px', textAlign: 'center' }}>
                        號碼池尚無任何號碼。請在右側的「被叫號碼池」中新增號碼。
                      </div>
                    ) : (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: '8px', background: 'rgba(0,0,0,0.12)', padding: '12px', borderRadius: '8px' }}>
                        {poolNumbers.map((num) => {
                          const assignedCustomer = customers.find(c => c.numbers.includes(num));
                          const isCurrentCustomer = assignedCustomer?.id === cust.id;
                          const isOtherCustomer = assignedCustomer && assignedCustomer.id !== cust.id;

                          return (
                            <label 
                              key={num} 
                              style={{ 
                                display: 'flex', 
                                alignItems: 'center', 
                                gap: '8px', 
                                fontSize: '0.85rem', 
                                cursor: isOtherCustomer ? 'not-allowed' : 'pointer',
                                opacity: isOtherCustomer ? 0.45 : 1,
                                padding: '4px'
                              }}
                            >
                              <input
                                type="checkbox"
                                checked={isCurrentCustomer}
                                disabled={isOtherCustomer}
                                onChange={(e) => {
                                  let updatedNums;
                                  if (e.target.checked) {
                                    updatedNums = [...(cust.numbers || []), num];
                                  } else {
                                    updatedNums = (cust.numbers || []).filter(n => n !== num);
                                  }
                                  const res = assignNumbersToCustomer(currentUser.username, cust.id, updatedNums);
                                  if (res.success) {
                                    refreshData();
                                  } else {
                                    alert(res.message);
                                  }
                                }}
                              />
                              <span style={{ fontFamily: 'monospace', fontWeight: isCurrentCustomer ? 'bold' : 'normal', color: isCurrentCustomer ? 'var(--color-primary)' : '#fff' }}>{formatPhoneNumber(num)}</span>
                              {isOtherCustomer && (
                                <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }} title={`已被客戶 「${assignedCustomer.name}」 佔用`}>
                                  ({assignedCustomer.name.substring(0, 3)}...)
                                </span>
                              )}
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Side: Called Numbers Pool Management */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="glass-card" style={{ padding: '20px', height: 'fit-content' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: '600', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Tag size={18} style={{ color: 'var(--color-primary)' }} />
              <span>被叫號碼池管理</span>
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', marginBottom: '16px' }}>維護系統中所有的實體被叫專線。新增後方可在左側分配給客戶分類。</p>

            {/* Add Number Form */}
            <form onSubmit={handleAddPoolNumber} style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
              <input
                type="text"
                className="input-field-simple"
                style={{ flex: 1, height: '36px', fontSize: '0.85rem' }}
                placeholder="例如: 0800080090"
                value={newPoolNumber}
                onChange={(e) => setNewPoolNumber(e.target.value.replace(/\D/g, ''))}
                required
              />
              <button type="submit" className="btn btn-secondary" style={{ height: '36px', padding: '0 12px', fontSize: '0.8rem' }}>
                <Plus size={14} />
                <span>新增</span>
              </button>
            </form>

            {/* Pool Numbers List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '450px', overflowY: 'auto', paddingRight: '4px' }}>
              {poolNumbers.length === 0 ? (
                <div style={{ padding: '20px', fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center' }}>
                  號碼池目前為空。
                </div>
              ) : (
                poolNumbers.map((num) => {
                  const assignedCustomer = customers.find(c => c.numbers.includes(num));
                  const isEditing = editingNumber && editingNumber.oldNumber === num;

                  return (
                    <div 
                      key={num}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '8px 10px',
                        background: 'rgba(255,255,255,0.02)',
                        borderRadius: '6px',
                        border: '1px solid var(--border-glass)'
                      }}
                    >
                      {isEditing ? (
                        <form 
                          onSubmit={handleEditPoolNumberSubmit}
                          style={{ display: 'flex', gap: '6px', width: '100%' }}
                        >
                          <input
                            type="text"
                            className="input-field-simple"
                            style={{ padding: '2px 6px', fontSize: '0.85rem', flex: 1, height: '28px' }}
                            value={editingNumber.value}
                            onChange={(e) => setEditingNumber({ ...editingNumber, value: e.target.value.replace(/\D/g, '') })}
                            required
                            autoFocus
                          />
                          <button type="submit" className="btn btn-primary" style={{ padding: '2px 6px', height: '28px' }}>
                            <Check size={12} />
                          </button>
                          <button type="button" className="btn btn-secondary" style={{ padding: '2px 6px', height: '28px' }} onClick={() => setEditingNumber(null)}>
                            <X size={12} />
                          </button>
                        </form>
                      ) : (
                        <>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                            <span style={{ fontFamily: 'monospace', fontSize: '0.85rem', color: '#fff', display: 'flex', alignItems: 'center', gap: '4px' }}>
                              <PhoneCall size={10} style={{ color: 'var(--color-primary)' }} />
                              {formatPhoneNumber(num)}
                            </span>
                            <span style={{ fontSize: '0.7rem', color: assignedCustomer ? '#a78bfa' : 'var(--text-muted)' }}>
                              {assignedCustomer ? `歸屬：${assignedCustomer.name}` : '狀態：未分配'}
                            </span>
                          </div>

                          <div style={{ display: 'flex', gap: '4px' }}>
                            <button
                              className="btn btn-secondary btn-ghost"
                              style={{ padding: '4px' }}
                              onClick={() => startEditPoolNumber(num)}
                              title="修改號碼"
                            >
                              <Edit2 size={12} />
                            </button>
                            <button
                              className="btn btn-secondary btn-ghost"
                              style={{ padding: '4px', color: 'var(--danger)' }}
                              onClick={() => handleDeletePoolNumber(num)}
                              title="從系統完全刪除"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
