import React, { useState, useEffect } from 'react';
import { Terminal, Send, FileAudio, Code, Copy, Plus, Trash2, Check, AlertCircle } from 'lucide-react';
import { getAllCalledNumbers, formatPhoneNumber } from '../services/db';

export default function ApiSandbox({ currentUser }) {
  const [calledNumbers, setCalledNumbers] = useState([]);
  
  // Form State
  const [logId, setLogId] = useState('LOG-007');
  const [caller, setCaller] = useState('0911222333');
  const [called, setCalled] = useState('0800080090');
  const [category, setCategory] = useState('技術支援');
  const [duration, setDuration] = useState('0m 10s');
  const [messages, setMessages] = useState([
    { sender: 'caller', text: '喂，您好。我這裡是外部系統，正在測試 API 對話與音檔串接。', time: '17:45:02' },
    { sender: 'called', text: '您好，我們已成功收到您的 API 連線請求，音軌與文字均已匯入。', time: '17:45:08' }
  ]);
  const [audioBase64, setAudioBase64] = useState('');
  const [audioFileName, setAudioFileName] = useState('');

  // UI States
  const [copiedTab, setCopiedTab] = useState('');
  const [activeLangTab, setActiveLangTab] = useState('curl'); // 'curl', 'js', 'python'
  const [apiResponse, setApiResponse] = useState(null);
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const nums = getAllCalledNumbers();
    setCalledNumbers(nums);
    if (nums.length > 0 && !nums.includes(called)) {
      setCalled(nums[0]);
    }
  }, []);

  const handleCopyCode = (codeText, lang) => {
    navigator.clipboard.writeText(codeText);
    setCopiedTab(lang);
    setTimeout(() => setCopiedTab(''), 2000);
  };

  const handleAddMessage = () => {
    const lastMsgTime = messages.length > 0 ? messages[messages.length - 1].time : '12:00:00';
    // Generate simple next timestamp (add 5 seconds)
    const timeParts = lastMsgTime.split(':').map(Number);
    let seconds = timeParts[2] + 5;
    let minutes = timeParts[1];
    let hours = timeParts[0];
    if (seconds >= 60) {
      seconds -= 60;
      minutes += 1;
    }
    if (minutes >= 60) {
      minutes -= 60;
      hours += 1;
    }
    const nextTime = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    
    setMessages([...messages, { 
      sender: messages.length % 2 === 0 ? 'caller' : 'called', 
      text: '', 
      time: nextTime 
    }]);
  };

  const handleRemoveMessage = (index) => {
    const updated = messages.filter((_, i) => i !== index);
    setMessages(updated);
  };

  const handleMessageChange = (index, field, value) => {
    const updated = [...messages];
    updated[index][field] = value;
    setMessages(updated);
  };

  const handleAudioFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) {
      setAudioBase64('');
      setAudioFileName('');
      return;
    }

    if (!file.name.endsWith('.wav')) {
      alert('請上傳 .wav 格式的音檔');
      e.target.value = '';
      return;
    }

    setAudioFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      // Get base64 content
      const base64Str = reader.result.split(',')[1];
      setAudioBase64(base64Str);
    };
    reader.readAsDataURL(file);
  };

  const handleSendRequest = async () => {
    setLoading(true);
    setApiResponse(null);
    setSuccessMsg('');
    setErrorMsg('');

    const payload = {
      id: logId.trim(),
      caller: caller.trim(),
      called: called.trim(),
      category,
      date: new Date().toISOString().split('T')[0],
      time: new Date().toTimeString().split(' ')[0],
      duration,
      messages: messages.map(m => ({
        sender: m.sender,
        text: m.text.trim(),
        time: m.time.trim()
      })),
      audioBase64
    };

    try {
      const response = await fetch('/api/upload-log', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });
      
      const resData = await response.json();
      setApiResponse(resData);
      
      if (response.ok && resData.success) {
        setSuccessMsg(`匯入成功！API 對話紀錄 「${payload.id}」 已成功上架。`);
        // Auto-increment ID for next test
        const match = payload.id.match(/\d+$/);
        if (match) {
          const nextNum = parseInt(match[0]) + 1;
          const prefix = payload.id.substring(0, payload.id.length - match[0].length);
          setLogId(`${prefix}${nextNum.toString().padStart(match[0].length, '0')}`);
        } else {
          setLogId(`${payload.id}-New`);
        }
      } else {
        setErrorMsg(resData.message || 'API 串接錯誤');
      }
    } catch (e) {
      setErrorMsg(`連線失敗: ${e.message}。請確認 Vite 開發伺服器正常運行於 3000 埠。`);
    } finally {
      setLoading(false);
    }
  };

  // Generate payload string for documentation display
  const getPayloadJsonString = () => {
    const payload = {
      id: logId,
      caller,
      called,
      category,
      date: new Date().toISOString().split('T')[0],
      time: new Date().toTimeString().split(' ')[0],
      duration,
      messages: messages.map(m => ({
        sender: m.sender,
        text: m.text || '(未輸入)',
        time: m.time
      })),
      audioBase64: audioBase64 ? `${audioBase64.substring(0, 30)}... [Base64 Binary]` : ''
    };
    return JSON.stringify(payload, null, 2);
  };

  const curlCode = `curl -X POST http://localhost:3000/api/upload-log \\
  -H "Content-Type: application/json" \\
  -d '${JSON.stringify({
    id: logId,
    caller: caller,
    called: called,
    category: category,
    duration: duration,
    messages: messages.slice(0, 1),
    audioBase64: "UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACAAQAZGF0YQAAAAA="
  }, null, 2)}'`;

  const jsCode = `const payload = ${JSON.stringify({
  id: logId,
  caller: caller,
  called: called,
  category: category,
  duration: duration,
  messages: messages,
  audioBase64: "[BASE64_WAV_CONTENT]"
}, null, 2)};

fetch('http://localhost:3000/api/upload-log', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify(payload)
})
.then(res => res.json())
.then(data => console.log('Upload Result:', data))
.catch(err => console.error('Upload Error:', err));`;

  const pythonCode = `import requests
import json

url = "http://localhost:3000/api/upload-log"
payload = ${JSON.stringify({
  id: logId,
  caller: caller,
  called: called,
  category: category,
  duration: duration,
  messages: messages,
  audioBase64: "[BASE64_WAV_CONTENT]"
}, null, 2)}

headers = {
  'Content-Type': 'application/json'
}

response = requests.post(url, headers=headers, data=json.dumps(payload))
print("Response:", response.json())`;

  return (
    <div className="user-mgmt-layout animate-fade-in" style={{ paddingBottom: '50px' }}>
      <div>
        <h2 style={{ fontSize: '1.5rem', fontWeight: '700', marginBottom: '4px' }}>外部系統 API 對接 (API Integration Sandbox)</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>模擬並提供外部呼叫中心、錄音系統串接介面。可透過 REST API 發送對話紀錄與音軌，將其匯入至查核系統中。</p>
      </div>

      {successMsg && (
        <div className="alert-message alert-success animate-fade-in" style={{ padding: '10px', fontSize: '0.85rem' }}>
          <Check size={16} />
          <span>{successMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="alert-message alert-danger animate-fade-in" style={{ padding: '10px', fontSize: '0.85rem' }}>
          <AlertCircle size={16} />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Split panel: Left is Interactive Form, Right is Specs and Code Examples */}
      <div className="customer-split-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.4fr) minmax(0, 1.6fr)', gap: '24px', marginTop: '16px' }}>
        
        {/* Left Side: Test Sandbox Console Form */}
        <div className="glass-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: '600', borderBottom: '1px solid var(--border-glass)', paddingBottom: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Terminal size={18} style={{ color: 'var(--color-primary)' }} />
            <span>互動式 API 沙盒測試</span>
          </h3>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="input-group" style={{ marginBottom: 0 }}>
              <label className="input-label" style={{ fontSize: '0.8rem' }}>通聯編號 (Log ID)</label>
              <input
                type="text"
                className="input-field-simple"
                value={logId}
                onChange={(e) => setLogId(e.target.value)}
                required
              />
            </div>
            <div className="input-group" style={{ marginBottom: 0 }}>
              <label className="input-label" style={{ fontSize: '0.8rem' }}>對話分類 (Category)</label>
              <select
                className="input-field-simple"
                style={{ background: '#1d212b', border: '1px solid var(--border-glass)', color: 'white', height: '36px' }}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="帳務諮詢">帳務諮詢</option>
                <option value="技術支援">技術支援</option>
                <option value="產品推廣">產品推廣</option>
                <option value="投訴建議">投訴建議</option>
                <option value="一般通話">一般通話</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="input-group" style={{ marginBottom: 0 }}>
              <label className="input-label" style={{ fontSize: '0.8rem' }}>主叫號碼 (Caller)</label>
              <input
                type="text"
                className="input-field-simple"
                value={caller}
                onChange={(e) => setCaller(e.target.value.replace(/\D/g, ''))}
                required
              />
            </div>
            <div className="input-group" style={{ marginBottom: 0 }}>
              <label className="input-label" style={{ fontSize: '0.8rem' }}>被叫號碼 (Called)</label>
              <select
                className="input-field-simple"
                style={{ background: '#1d212b', border: '1px solid var(--border-glass)', color: 'white', height: '36px' }}
                value={called}
                onChange={(e) => setCalled(e.target.value)}
              >
                {calledNumbers.map(num => (
                  <option key={num} value={num}>{formatPhoneNumber(num)}</option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '12px' }}>
            <div className="input-group" style={{ marginBottom: 0 }}>
              <label className="input-label" style={{ fontSize: '0.8rem' }}>通話時長 (Duration)</label>
              <input
                type="text"
                className="input-field-simple"
                placeholder="例如: 0m 10s"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                required
              />
            </div>
          </div>

          {/* Dynamic Dialogue list editor */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <label className="input-label" style={{ fontSize: '0.8rem', margin: 0 }}>語音對話泡泡內容 (Dialogue Bubbles)</label>
              <button 
                type="button" 
                className="btn btn-secondary" 
                style={{ padding: '2px 8px', fontSize: '0.75rem', height: '24px' }}
                onClick={handleAddMessage}
              >
                <Plus size={12} />
                <span>新增對話</span>
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '180px', overflowY: 'auto', paddingRight: '4px', background: 'rgba(0,0,0,0.15)', padding: '8px', borderRadius: '8px' }}>
              {messages.map((msg, index) => (
                <div key={index} style={{ display: 'flex', gap: '8px', alignItems: 'flex-start', background: 'rgba(255,255,255,0.02)', padding: '6px', borderRadius: '6px', border: '1px solid var(--border-glass)' }}>
                  <select
                    className="input-field-simple"
                    style={{ width: '80px', padding: '2px 4px', fontSize: '0.75rem', height: '28px', background: '#181c25' }}
                    value={msg.sender}
                    onChange={(e) => handleMessageChange(index, 'sender', e.target.value)}
                  >
                    <option value="caller">主叫 A</option>
                    <option value="called">客服 B</option>
                  </select>
                  <input
                    type="text"
                    className="input-field-simple"
                    style={{ flex: 1, padding: '2px 6px', fontSize: '0.8rem', height: '28px' }}
                    placeholder="輸入對話氣泡文字"
                    value={msg.text}
                    onChange={(e) => handleMessageChange(index, 'text', e.target.value)}
                    required
                  />
                  <input
                    type="text"
                    className="input-field-simple"
                    style={{ width: '80px', padding: '2px 4px', fontSize: '0.75rem', height: '28px', fontFamily: 'monospace' }}
                    placeholder="時:分:秒"
                    value={msg.time}
                    onChange={(e) => handleMessageChange(index, 'time', e.target.value)}
                    required
                  />
                  <button 
                    type="button" 
                    className="btn btn-danger" 
                    style={{ padding: '6px', height: '28px', width: '28px' }}
                    onClick={() => handleRemoveMessage(index)}
                    disabled={messages.length <= 1}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Real Audio file selector */}
          <div className="input-group" style={{ marginBottom: 0 }}>
            <label className="input-label" style={{ fontSize: '0.8rem' }}>
              <span>上傳錄音音檔 (Real Recording WAV File)</span>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>僅限 .wav 檔</span>
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <label className="btn btn-secondary" style={{ flex: 1, cursor: 'pointer', height: '36px', padding: '0 12px', fontSize: '0.8rem', gap: '6px', marginBottom: 0 }}>
                <FileAudio size={14} />
                <span>{audioFileName ? audioFileName : '選擇錄音 .wav 檔案'}</span>
                <input
                  type="file"
                  accept=".wav"
                  style={{ display: 'none' }}
                  onChange={handleAudioFileChange}
                />
              </label>
              {audioBase64 && (
                <button 
                  type="button" 
                  className="btn btn-danger btn-ghost" 
                  style={{ padding: '6px' }}
                  onClick={() => { setAudioBase64(''); setAudioFileName(''); }}
                >
                  清除音檔
                </button>
              )}
            </div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.7rem', marginTop: '4px' }}>* 如果不指定音檔，伺服器會自動使用內建的標準模擬通話音頻，供您快速查驗。</p>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            style={{ width: '100%', height: '40px', marginTop: '10px' }}
            onClick={handleSendRequest}
            disabled={loading}
          >
            <Send size={16} />
            <span>{loading ? '發送請求中...' : '測試發送 API'}</span>
          </button>
        </div>

        {/* Right Side: API Documentation & Code Examples */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          {/* API Description */}
          <div className="glass-card" style={{ padding: '20px' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: '600', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Code size={18} style={{ color: 'var(--color-primary)' }} />
              <span>API 規格說明</span>
            </h3>
            
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem', textAlign: 'left', marginTop: '10px' }}>
              <tbody>
                <tr style={{ borderBottom: '1px solid var(--border-glass)' }}>
                  <th style={{ padding: '6px 0', color: 'var(--text-secondary)' }}>請求路徑 (URL)</th>
                  <td style={{ padding: '6px 0', fontFamily: 'monospace', color: '#fff' }}>POST /api/upload-log</td>
                </tr>
                <tr style={{ borderBottom: '1px solid var(--border-glass)' }}>
                  <th style={{ padding: '6px 0', color: 'var(--text-secondary)' }}>Content-Type</th>
                  <td style={{ padding: '6px 0', fontFamily: 'monospace', color: '#fff' }}>application/json</td>
                </tr>
                <tr style={{ borderBottom: '1px solid var(--border-glass)' }}>
                  <th style={{ padding: '6px 0', color: 'var(--text-secondary)' }}>必填參數</th>
                  <td style={{ padding: '6px 0', color: 'var(--text-secondary)' }}>
                    <code style={{ color: '#c084fc' }}>id</code>, 
                    <code style={{ color: '#c084fc' }}>caller</code>, 
                    <code style={{ color: '#c084fc' }}>called</code>, 
                    <code style={{ color: '#c084fc' }}>messages</code>
                  </td>
                </tr>
                <tr>
                  <th style={{ padding: '6px 0', color: 'var(--text-secondary)' }}>選填參數</th>
                  <td style={{ padding: '6px 0', color: 'var(--text-secondary)' }}>
                    <code style={{ color: '#93c5fd' }}>category</code>, 
                    <code style={{ color: '#93c5fd' }}>duration</code>, 
                    <code style={{ color: '#93c5fd' }}>audioBase64</code> (音檔 base64 字串)
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Code Snippets Panel */}
          <div className="glass-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', flex: 1 }}>
            {/* Lang Tabs */}
            <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid var(--border-glass)', paddingBottom: '8px', marginBottom: '12px' }}>
              <button 
                className={`btn btn-secondary ${activeLangTab === 'curl' ? 'btn-primary' : 'btn-ghost'}`} 
                style={{ padding: '4px 10px', fontSize: '0.75rem', height: '26px' }}
                onClick={() => setActiveLangTab('curl')}
              >
                Curl
              </button>
              <button 
                className={`btn btn-secondary ${activeLangTab === 'js' ? 'btn-primary' : 'btn-ghost'}`} 
                style={{ padding: '4px 10px', fontSize: '0.75rem', height: '26px' }}
                onClick={() => setActiveLangTab('js')}
              >
                JavaScript
              </button>
              <button 
                className={`btn btn-secondary ${activeLangTab === 'python' ? 'btn-primary' : 'btn-ghost'}`} 
                style={{ padding: '4px 10px', fontSize: '0.75rem', height: '26px' }}
                onClick={() => setActiveLangTab('python')}
              >
                Python
              </button>
            </div>

            {/* Code Box */}
            <div style={{ position: 'relative', flex: 1, minHeight: '180px', background: 'rgba(0,0,0,0.3)', borderRadius: '8px', padding: '12px', border: '1px solid var(--border-glass)' }}>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ position: 'absolute', top: '8px', right: '8px', padding: '4px 8px', fontSize: '0.7rem', height: '22px', gap: '4px' }}
                onClick={() => {
                  const code = activeLangTab === 'curl' ? curlCode : activeLangTab === 'js' ? jsCode : pythonCode;
                  handleCopyCode(code, activeLangTab);
                }}
              >
                {copiedTab === activeLangTab ? <Check size={10} style={{ color: 'var(--success)' }} /> : <Copy size={10} />}
                <span>{copiedTab === activeLangTab ? '已複製' : '複製'}</span>
              </button>
              
              <pre style={{ margin: 0, overflow: 'auto', fontSize: '0.75rem', color: '#c084fc', fontFamily: 'monospace', maxHeight: '200px', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                {activeLangTab === 'curl' ? curlCode : activeLangTab === 'js' ? jsCode : pythonCode}
              </pre>
            </div>

            {/* Simulated Live Payload JSON */}
            <div style={{ marginTop: '16px' }}>
              <span className="input-label" style={{ fontSize: '0.75rem', marginBottom: '6px' }}>當前發送的 JSON 負載預覽 (Live Payload JSON)</span>
              <pre style={{ background: '#0e0f12', padding: '10px', borderRadius: '8px', border: '1px solid var(--border-glass)', fontSize: '0.7rem', fontFamily: 'monospace', color: 'var(--text-secondary)', maxHeight: '120px', overflowY: 'auto', margin: 0 }}>
                {getPayloadJsonString()}
              </pre>
            </div>
          </div>

          {/* Response Console */}
          {apiResponse && (
            <div className="glass-card animate-fade-in" style={{ padding: '16px', background: apiResponse.success ? 'rgba(16,185,129,0.06)' : 'rgba(239,68,68,0.06)', border: `1px solid ${apiResponse.success ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)'}` }}>
              <span className="input-label" style={{ fontSize: '0.75rem', marginBottom: '6px', color: apiResponse.success ? 'var(--success)' : 'var(--danger)' }}>
                伺服器回應 (HTTP Response): {apiResponse.success ? '200 OK' : 'Error'}
              </span>
              <pre style={{ margin: 0, fontSize: '0.75rem', fontFamily: 'monospace', color: apiResponse.success ? '#34d399' : '#f87171' }}>
                {JSON.stringify(apiResponse, null, 2)}
              </pre>
            </div>
          )}

        </div>

      </div>
    </div>
  );
}
