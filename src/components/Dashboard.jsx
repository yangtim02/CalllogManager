import React, { useState, useEffect, useRef } from 'react';
import { Search, RotateCcw, Calendar, Phone, Play, Pause, LogOut, MessageSquare, ShieldCheck, Volume2, UserCheck, Key, PhoneCall, Terminal, Loader2 } from 'lucide-react';
import { searchLogs, getCustomerClasses, formatPhoneNumber } from '../services/db';
import UserManagement from './UserManagement';
import PersonalSettings from './PersonalSettings';
import CustomerManagement from './CustomerManagement';
import ApiSandbox from './ApiSandbox';

export default function Dashboard({ currentUser, onLogout, onReset2FASelf }) {
  const [activeTab, setActiveTab] = useState('query'); // 'query', 'mgmt', 'settings', or 'customers'
  const [customerClasses, setCustomerClasses] = useState({});

  const userAllowed = currentUser.allowedCalledNumbers || ['*'];
  const defaultCalledValue = userAllowed.includes('*') ? '' : (userAllowed.length > 1 ? '' : userAllowed[0]);

  // Search Filters
  const [callerNum, setCallerNum] = useState('');
  const [calledNum, setCalledNum] = useState(defaultCalledValue);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [category, setCategory] = useState('全部');

  // Load customer classes dynamically on tab changes
  useEffect(() => {
    setCustomerClasses(getCustomerClasses());
  }, [activeTab]);
  
  // Search state
  const [logs, setLogs] = useState([]);
  const [selectedLog, setSelectedLog] = useState(null);
  const [loading, setLoading] = useState(false);
  const [keywordHighlight, setKeywordHighlight] = useState('');

  // Audio Playback Simulation State
  const [isPlaying, setIsPlaying] = useState(false);
  const [playProgress, setPlayProgress] = useState(0);
  const [playTime, setPlayTime] = useState('00:00');
  const [waveformHeights, setWaveformHeights] = useState([]);
  
  const timerRef = useRef(null);
  const audioRef = useRef(null);
  const [activeMsgIndex, setActiveMsgIndex] = useState(null);

  const formatTime = (seconds) => {
    if (isNaN(seconds) || seconds === Infinity) return '00:00';
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = Math.floor(seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  // Initial Search
  const triggerSearch = () => {
    setLoading(true);
    // Simulate short premium network delay
    setTimeout(() => {
      const filters = {
        caller: callerNum,
        called: calledNum,
        startDate,
        endDate,
        category
      };
      const results = searchLogs(filters, currentUser);
      setLogs(results);
      setLoading(false);

      // Auto-select first item if list is not empty, otherwise clear selection
      if (results.length > 0) {
        setSelectedLog(results[0]);
      } else {
        setSelectedLog(null);
      }
    }, 450);
  };

  useEffect(() => {
    triggerSearch();
  }, [category]); // Search automatically on category change

  // Generate random heights for waveform
  useEffect(() => {
    const barsCount = 38;
    const heights = [];
    for (let i = 0; i < barsCount; i++) {
      heights.push(Math.floor(Math.random() * 16) + 4); // 4px to 20px
    }
    setWaveformHeights(heights);
  }, [selectedLog]);

  // Handle Play/Pause with real HTML5 Audio element
  const handlePlayPause = () => {
    if (!selectedLog) return;

    if (isPlaying) {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      setIsPlaying(false);
    } else {
      if (!audioRef.current) {
        const audio = new Audio(`/sound/${selectedLog.id}.wav`);
        audioRef.current = audio;

        audio.addEventListener('timeupdate', () => {
          const current = audio.currentTime;
          const duration = audio.duration || 10;
          setPlayProgress((current / duration) * 100);
          setPlayTime(formatTime(current));

          // Alternating speak turn mapping (ringback tone is ~1.5s)
          const ringbackDuration = 1.5;
          const speechTime = current - ringbackDuration;
          if (speechTime < 0) {
            setActiveMsgIndex(null);
          } else {
            const msgCount = selectedLog.messages.length;
            const remaining = duration - ringbackDuration;
            if (remaining > 0) {
              const msgIndex = Math.min(
                msgCount - 1,
                Math.floor((speechTime / remaining) * msgCount)
              );
              setActiveMsgIndex(msgIndex);
            }
          }
        });

        audio.addEventListener('ended', () => {
          setIsPlaying(false);
          setPlayProgress(100);
          setActiveMsgIndex(null);
          audioRef.current = null;
        });

        audio.addEventListener('error', () => {
          console.warn(`WAV audio for ${selectedLog.id} not found. Falling back to LOG-001.wav`);
          audio.src = '/sound/LOG-001.wav';
          audio.load();
          audio.play().catch(e => console.error("Playback fallback failed:", e));
        });
      }

      audioRef.current.play().catch(err => {
        console.error("Audio play failed", err);
        setIsPlaying(false);
      });
      setIsPlaying(true);
    }
  };

  // Reset audio when selected log changes
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setIsPlaying(false);
    setPlayProgress(0);
    setPlayTime('00:00');
    setActiveMsgIndex(null);
  }, [selectedLog]);

  // Clean up audio on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  // Scroll active message bubble into view smoothly
  useEffect(() => {
    if (activeMsgIndex !== null) {
      const el = document.getElementById(`msg-bubble-${activeMsgIndex}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }
  }, [activeMsgIndex]);

  // Sync external logs on component mount
  useEffect(() => {
    fetch('/sound/external_logs.json')
      .then(response => {
        if (response.ok) {
          return response.json();
        }
        throw new Error('No external logs file found');
      })
      .then(externalLogs => {
        if (Array.isArray(externalLogs) && externalLogs.length > 0) {
          const localLogs = JSON.parse(localStorage.getItem("gemini_call_logs")) || [];
          let updated = false;
          externalLogs.forEach(extLog => {
            if (!localLogs.some(log => log.id === extLog.id)) {
              localLogs.push(extLog);
              updated = true;
            }
          });
          if (updated) {
            localStorage.setItem("gemini_call_logs", JSON.stringify(localLogs));
            // Trigger search refresh immediately
            setTimeout(() => {
              const results = searchLogs({
                caller: callerNum,
                called: calledNum,
                startDate,
                endDate,
                category
              }, currentUser);
              setLogs(results);
            }, 100);
          }
        }
      })
      .catch(err => {
        console.log("External logs sync bypassed: " + err.message);
      });
  }, []);

  const handleReset = () => {
    setCallerNum('');
    const defaultCalled = userAllowed.includes('*') ? '' : (userAllowed.length > 1 ? '' : userAllowed[0]);
    setCalledNum(defaultCalled);
    setStartDate('');
    setEndDate('');
    setCategory('全部');
    // Force direct search reload
    setTimeout(() => {
      const results = searchLogs({ caller: '', called: defaultCalled, startDate: '', endDate: '', category: '全部' }, currentUser);
      setLogs(results);
      if (results.length > 0) setSelectedLog(results[0]);
    }, 50);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    triggerSearch();
  };

  // Helper function to highlight text in bubble
  const getHighlightedText = (text, highlight) => {
    if (!highlight.trim()) return text;
    const regex = new RegExp(`(${highlight.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')})`, 'gi');
    const parts = text.split(regex);
    return parts.map((part, index) => 
      regex.test(part) ? <span key={index} className="highlighted-text">{part}</span> : part
    );
  };

  const categories = ['全部', '帳務諮詢', '技術支援', '產品推廣', '投訴建議', '一般通話'];

  return (
    <div className="dashboard-layout">
      {/* Sidebar Navigation */}
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-icon-wrapper" style={{ width: '32px', height: '32px', borderRadius: '8px', margin: 0 }}>
            <MessageSquare size={16} className="text-white" />
          </div>
          <span className="sidebar-brand-title">對話紀錄查核系統</span>
        </div>

        <div className="sidebar-nav">
          <span className="sidebar-menu-title">工作模組</span>
          <div 
            className={`nav-item ${activeTab === 'query' ? 'active' : ''}`}
            onClick={() => setActiveTab('query')}
          >
            <Search size={18} />
            <span>對話紀錄查詢</span>
          </div>

          <div 
            className={`nav-item ${activeTab === 'settings' ? 'active' : ''}`}
            onClick={() => setActiveTab('settings')}
          >
            <Key size={18} />
            <span>個人安全設定</span>
          </div>

          {(currentUser.role === 'Administrator' || currentUser.role === 'Guest') && (
            <div 
              className={`nav-item ${activeTab === 'mgmt' ? 'active' : ''}`}
              onClick={() => setActiveTab('mgmt')}
            >
              <ShieldCheck size={18} />
              <span>帳戶權限管理</span>
            </div>
          )}

          {currentUser.role === 'Administrator' && (
            <>
              <div 
                className={`nav-item ${activeTab === 'customers' ? 'active' : ''}`}
                onClick={() => setActiveTab('customers')}
              >
                <PhoneCall size={18} />
                <span>客戶線路管理</span>
              </div>

              <div 
                className={`nav-item ${activeTab === 'api' ? 'active' : ''}`}
                onClick={() => setActiveTab('api')}
              >
                <Terminal size={18} />
                <span>API 系統對接</span>
              </div>
            </>
          )}
        </div>

        {/* User Card Profile in Sidebar Footer */}
        <div className="sidebar-footer">
          <div className="user-profile-card">
            <div className="user-avatar">
              {currentUser.username.substring(0, 2).toUpperCase()}
            </div>
            <div className="user-info">
              <div className="username-label">{currentUser.username}</div>
              <span className={`user-role-badge badge-${currentUser.role.toLowerCase()}`}>
                {currentUser.role === 'Administrator' ? '管理員' : currentUser.role === 'Auditor' ? '資安審計員' : currentUser.role === 'Guest' ? '客戶管理者' : '一般使用者'}
              </span>
            </div>
          </div>
          
          <button className="btn btn-secondary" style={{ width: '100%' }} onClick={onLogout}>
            <LogOut size={16} />
            <span>登出系統</span>
          </button>
        </div>
      </aside>

      {/* Main Panel Content Area */}
      <main className="dashboard-content">
        {activeTab === 'mgmt' && (currentUser.role === 'Administrator' || currentUser.role === 'Guest') ? (
          <UserManagement currentUser={currentUser} />
        ) : activeTab === 'customers' && currentUser.role === 'Administrator' ? (
          <CustomerManagement currentUser={currentUser} />
        ) : activeTab === 'api' && currentUser.role === 'Administrator' ? (
          <ApiSandbox currentUser={currentUser} />
        ) : activeTab === 'settings' ? (
          <PersonalSettings currentUser={currentUser} onReset2FASelf={onReset2FASelf} />
        ) : (
          <div className={`dashboard-main ${selectedLog ? 'detail-active' : ''}`}>
            {/* Left section: Queries & Filters */}
            <div className="query-section">
              <div className="query-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h2 style={{ fontSize: '1.25rem', fontWeight: '700' }}>對話搜尋過濾器</h2>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                    {currentUser.role === 'Guest' ? '客戶管理模式：限制管理特定客群' : currentUser.role === 'CustomerUser' ? '一般使用者模式：限制存取特定專線' : currentUser.role === 'Auditor' ? '資安審計模式：存取指派客群' : '系統管理模式：支援跨客群全檢索'}
                  </p>
                </div>
                <button 
                  className="btn btn-secondary btn-ghost mobile-only-logout" 
                  style={{ display: 'none', padding: '8px' }} 
                  onClick={onLogout} 
                  title="登出系統"
                >
                  <LogOut size={18} />
                </button>
              </div>

              {/* Filter inputs form */}
              <form onSubmit={handleSearchSubmit} className="query-form-container">
                <div className="input-group" style={{ marginBottom: 0 }}>
                  <label className="input-label" style={{ fontSize: '0.75rem' }}>主叫號碼 (Caller)</label>
                  <div className="input-wrapper">
                    <Phone className="input-icon" style={{ left: '12px', width: '15px' }} />
                    <input
                      type="text"
                      className="input-field"
                      style={{ paddingLeft: '38px', paddingRight: '12px', height: '36px', fontSize: '0.85rem', borderRadius: '8px' }}
                      placeholder="輸入主叫門號關鍵字"
                      value={callerNum}
                      onChange={(e) => setCallerNum(e.target.value)}
                    />
                  </div>
                </div>

                <div className="input-group" style={{ marginBottom: 0 }}>
                  <label className="input-label" style={{ fontSize: '0.75rem' }}>存取客戶 (Customer Line)</label>
                  <select
                    className="input-field-simple"
                    style={{ height: '36px', padding: '0 10px', fontSize: '0.85rem', borderRadius: '8px', background: 'rgba(255,255,255,0.03)', color: 'white' }}
                    value={calledNum}
                    onChange={(e) => setCalledNum(e.target.value)}
                  >
                    {userAllowed.includes('*') ? (
                      <>
                        <option value="">全部客戶專線</option>
                        {Object.entries(customerClasses).map(([num, name]) => (
                          <option key={num} value={num}>{name} ({formatPhoneNumber(num)})</option>
                        ))}
                      </>
                    ) : (
                      <>
                        {userAllowed.length > 1 && <option value="">全部指派客戶專線</option>}
                        {userAllowed.map(num => (
                          <option key={num} value={num}>
                            {customerClasses[num] || formatPhoneNumber(num)} ({formatPhoneNumber(num)})
                          </option>
                        ))}
                      </>
                    )}
                  </select>
                </div>

                <div className="input-group" style={{ marginBottom: 0 }}>
                  <label className="input-label" style={{ fontSize: '0.75rem' }}>對話分類 (Category)</label>
                  <select
                    className="input-field-simple"
                    style={{ height: '36px', padding: '0 10px', fontSize: '0.85rem', borderRadius: '8px', background: 'rgba(255,255,255,0.03)', color: 'white' }}
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  <div className="input-group" style={{ marginBottom: 0 }}>
                    <label className="input-label" style={{ fontSize: '0.75rem' }}>開始日期</label>
                    <input
                      type="date"
                      className="input-field-simple"
                      style={{ height: '36px', fontSize: '0.8rem', borderRadius: '8px', padding: '0 8px' }}
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                    />
                  </div>
                  <div className="input-group" style={{ marginBottom: 0 }}>
                    <label className="input-label" style={{ fontSize: '0.75rem' }}>結束日期</label>
                    <input
                      type="date"
                      className="input-field-simple"
                      style={{ height: '36px', fontSize: '0.8rem', borderRadius: '8px', padding: '0 8px' }}
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
                  <button type="button" className="btn btn-secondary" style={{ flex: 1, height: '36px', padding: 0 }} onClick={handleReset}>
                    <RotateCcw size={14} />
                    <span>重設</span>
                  </button>
                  <button type="submit" className="btn btn-primary" style={{ flex: 1, height: '36px', padding: 0 }}>
                    <Search size={14} />
                    <span>查詢</span>
                  </button>
                </div>
              </form>

              {/* Search results list card container */}
              <div className="query-results-container">
                {loading ? (
                  // Skeleton loader cards for rich micro-interactions
                  [1, 2, 3].map((i) => (
                    <div key={i} className="result-card" style={{ pointerEvents: 'none', opacity: 0.5 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                        <div style={{ width: '60px', height: '16px', borderRadius: '4px', background: 'rgba(255,255,255,0.06)' }} />
                        <div style={{ width: '70px', height: '12px', borderRadius: '4px', background: 'rgba(255,255,255,0.06)' }} />
                      </div>
                      <div style={{ width: '130px', height: '14px', borderRadius: '4px', background: 'rgba(255,255,255,0.06)', marginBottom: '6px' }} />
                      <div style={{ width: '110px', height: '14px', borderRadius: '4px', background: 'rgba(255,255,255,0.06)', marginBottom: '10px' }} />
                      <div style={{ width: '100%', height: '12px', borderRadius: '4px', background: 'rgba(255,255,255,0.04)' }} />
                    </div>
                  ))
                ) : logs.length === 0 ? (
                  <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                    找不到相符的對話紀錄。
                  </div>
                ) : (
                  logs.map((log) => {
                    // Extract snippet from caller's first message or called's first message
                    const firstMsg = log.messages.find(m => m.text && !m.text.includes('[系統')) || log.messages[0];
                    const snippet = firstMsg ? firstMsg.text : '';
                    
                    return (
                      <div 
                        key={log.id} 
                        className={`result-card ${selectedLog?.id === log.id ? 'active' : ''}`}
                        onClick={() => setSelectedLog(log)}
                      >
                        <div className="result-meta">
                          <span className="result-category-badge">{log.category}</span>
                          <span className="result-date">{log.date} {log.time.substring(0, 5)}</span>
                        </div>
                        <div className="result-numbers">
                          <div className="num-row">
                            <span className="num-label">主叫:</span>
                            <span style={{ color: '#fff' }}>{formatPhoneNumber(log.caller)}</span>
                          </div>
                          <div className="num-row">
                            <span className="num-label">被叫:</span>
                            <span style={{ color: '#fff' }}>{formatPhoneNumber(log.called)}</span>
                          </div>
                        </div>
                        <div className="result-snippet">{snippet}</div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Right section: Gemini chat transcript bubble details */}
            <div className="detail-section">
              {loading ? (
                <div className="no-selection-view" style={{ justifyContent: 'center' }}>
                  <Loader2 className="animate-spin" size={36} style={{ color: 'var(--color-primary)', marginBottom: '16px' }} />
                  <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>載入通聯對話紀錄中...</p>
                </div>
              ) : !selectedLog ? (
                <div className="no-selection-view">
                  <div className="brand-icon-wrapper" style={{ width: '48px', height: '48px', borderRadius: '12px', marginBottom: '12px' }}>
                    <MessageSquare size={22} className="text-white" />
                  </div>
                  <p style={{ fontSize: '1rem', color: 'var(--text-secondary)' }}>請選擇一筆對話通聯記錄以檢視內容</p>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', maxWidth: '280px' }}>
                    您可以輸入特定電話門號或選擇通話類型與日期區間，進行多維度的對話文字稽核。
                  </p>
                </div>
              ) : (
                <>
                  {/* Detail Panel Header */}
                  <div className="detail-header">
                    <div className="detail-info-block">
                      <div className="detail-metadata">
                        <div className="detail-numbers">
                          <span>{formatPhoneNumber(selectedLog.caller)}</span>
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: '400' }}>撥往</span>
                          <span>{formatPhoneNumber(selectedLog.called)}</span>
                        </div>
                        <div className="detail-sub-meta">
                          <span className="result-category-badge" style={{ background: 'rgba(139, 92, 246, 0.15)', color: '#c084fc', padding: '2px 10px' }}>
                            {selectedLog.category}
                          </span>
                          <span>通話日期: {selectedLog.date}</span>
                          <span>通話時間: {selectedLog.time}</span>
                          <span>通話長度: {selectedLog.duration}</span>
                        </div>
                      </div>
                    </div>

                    {/* Chat content text search filter */}
                    <div className="search-highlight-input">
                      <Search size={14} style={{ position: 'absolute', left: '10px', color: 'var(--text-muted)' }} />
                      <input
                        type="text"
                        className="search-highlight-field"
                        placeholder="搜尋關鍵字標記..."
                        value={keywordHighlight}
                        onChange={(e) => setKeywordHighlight(e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Audio Player Simulator */}
                  <div className="audio-player-mock">
                    <button 
                      type="button" 
                      className="btn btn-primary"
                      style={{ width: '40px', height: '40px', padding: 0, borderRadius: '50%', flexShrink: 0 }}
                      onClick={handlePlayPause}
                    >
                      {isPlaying ? <Pause size={18} /> : <Play size={18} style={{ transform: 'translateX(1px)' }} />}
                    </button>
                    
                    <div className="waveform-sim">
                      {waveformHeights.map((h, i) => {
                        // Calculate if this bar is completed in the playback progress
                        const percentOfBar = (i / waveformHeights.length) * 100;
                        const isBarActive = playProgress >= percentOfBar;
                        
                        return (
                          <div 
                            key={i} 
                            className={`wave-bar ${isBarActive ? 'active' : ''}`}
                            style={{ 
                              height: isPlaying 
                                ? `${Math.max(4, Math.min(24, isBarActive ? h + Math.floor(Math.sin(playProgress / 2 + i) * 4) : h))  }px`
                                : `${h}px`
                            }}
                          />
                        );
                      })}
                    </div>
                    
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: 'var(--text-secondary)', fontFamily: 'monospace' }}>
                      <Volume2 size={14} style={{ color: 'var(--text-muted)' }} />
                      <span>{playTime}</span>
                      <span style={{ color: 'var(--text-muted)' }}>/</span>
                      <span>{audioRef.current && !isNaN(audioRef.current.duration) ? formatTime(audioRef.current.duration) : selectedLog.duration.split(' ').join('')}</span>
                    </div>
                  </div>

                  {/* Gemini Dialogue transcript bubbles list */}
                  <div className="transcript-window">
                    {selectedLog.messages.map((msg, index) => {
                      const isCaller = msg.sender === 'caller';
                      return (
                        <div 
                          key={index} 
                          id={`msg-bubble-${index}`}
                          className={`msg-wrapper ${isCaller ? 'caller' : 'called'} ${activeMsgIndex === index ? 'active-speech-bubble' : ''}`}
                        >
                          <div className="msg-sender-label">
                            {isCaller ? (
                              <>
                                <span>主叫號碼 ({formatPhoneNumber(selectedLog.caller)})</span>
                                <div style={{ width: '16px', height: '16px', borderRadius: '50%', background: 'rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', justifySelf: 'center', justifyContent: 'center', fontSize: '0.65rem' }}>A</div>
                              </>
                            ) : (
                              <>
                                <div style={{ width: '16px', height: '16px', borderRadius: '50%', background: 'var(--color-primary)', display: 'flex', alignItems: 'center', justifySelf: 'center', justifyContent: 'center', fontSize: '0.65rem', color: 'white' }}>B</div>
                                <span>被叫客服 ({formatPhoneNumber(selectedLog.called)})</span>
                              </>
                            )}
                          </div>
                          <div className="msg-bubble">
                            {getHighlightedText(msg.text, keywordHighlight)}
                          </div>
                          <div className="msg-time">{msg.time}</div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
