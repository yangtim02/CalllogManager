// Base32 Decoder for TOTP
function base32ToBytes(base32) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let clean = base32.replace(/=+$/, '').toUpperCase().replace(/\s/g, '');
  let length = clean.length;
  let buffer = new Uint8Array(Math.floor((length * 5) / 8));
  let bits = 0;
  let value = 0;
  let index = 0;

  for (let i = 0; i < length; i++) {
    let val = alphabet.indexOf(clean[i]);
    if (val === -1) continue;
    value = (value << 5) | val;
    bits += 5;
    if (bits >= 8) {
      buffer[index++] = (value >>> (bits - 8)) & 255;
      bits -= 8;
    }
  }
  return buffer;
}

// Generate Standard TOTP Token (6-digit) using Web Crypto API (HMAC-SHA1)
export async function generateTOTP(secret, time = Date.now()) {
  try {
    const keyBytes = base32ToBytes(secret);
    const epoch = Math.floor(time / 1000);
    const counter = Math.floor(epoch / 30);
    
    // Convert counter to 8-byte buffer
    const counterBytes = new Uint8Array(8);
    let temp = counter;
    for (let i = 7; i >= 0; i--) {
      counterBytes[i] = temp & 0xff;
      temp = temp >>> 8;
    }

    // Import key
    const cryptoKey = await window.crypto.subtle.importKey(
      'raw',
      keyBytes,
      { name: 'HMAC', hash: { name: 'SHA-1' } },
      false,
      ['sign']
    );

    // Sign
    const signature = await window.crypto.subtle.sign(
      'HMAC',
      cryptoKey,
      counterBytes
    );

    const hmac = new Uint8Array(signature);
    const offset = hmac[hmac.length - 1] & 0x0f;
    const binary =
      ((hmac[offset] & 0x7f) << 24) |
      ((hmac[offset + 1] & 0xff) << 16) |
      ((hmac[offset + 2] & 0xff) << 8) |
      (hmac[offset + 3] & 0xff);

    const code = binary % 1000000;
    return code.toString().padStart(6, '0');
  } catch (err) {
    console.error("TOTP Generation Error:", err);
    return "000000";
  }
}

// Helper to generate a random 16-character Base32 string for new users
export function generateRandomSecret() {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let secret = '';
  for (let i = 0; i < 16; i++) {
    secret += alphabet.charAt(Math.floor(Math.random() * alphabet.length));
  }
  return secret;
}

// Password Complexity Checker
export function verifyPasswordStrength(password) {
  const criteria = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[`!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?~]/.test(password),
  };

  const score = Object.values(criteria).filter(Boolean).length;
  const isValid = score === 5; // Must meet all 5 criteria

  let label = "弱 (Weak)";
  let color = "#ef4444"; // Red
  if (score === 5) {
    label = "強 (Strong)";
    color = "#10b981"; // Green
  } else if (score >= 3) {
    label = "中 (Medium)";
    color = "#f59e0b"; // Amber
  }

  return {
    isValid,
    score,
    criteria,
    label,
    color
  };
}

// Seed Customers List (One Customer -> Multiple Called Numbers)
const seedCustomers = [
  {
    id: "CUST-001",
    name: "遠東電信",
    numbers: ["0800080090", "0905999888"]
  },
  {
    id: "CUST-002",
    name: "台北科技大學",
    numbers: ["0227712171", "0987654321"]
  },
  {
    id: "CUST-003",
    name: "台北市政府",
    numbers: ["0223914567"]
  },
  {
    id: "CUST-004",
    name: "VIP專屬服務",
    numbers: ["0912345678"]
  }
];

// Seed Call Logs Data
const seedCallLogs = [
  {
    id: "LOG-001",
    caller: "0912345678",
    called: "0800080090",
    date: "2026-05-24",
    time: "10:15:30",
    duration: "2m 15s",
    category: "帳務諮詢",
    status: "已接通",
    messages: [
      { sender: "caller", text: "喂，你好。我想查詢一下我這個月的行動電話帳單金額，好像比平常高了一點。", time: "10:15:32" },
      { sender: "called", text: "您好，很高興為您服務。為了保護您的個人隱私，請先提供您的身分證字號與門號登記姓名以供核對。", time: "10:15:45" },
      { sender: "caller", text: "好的，身分證字號是 A123456789，姓名是陳大同。", time: "10:15:58" },
      { sender: "called", text: "好的，陳先生，資料核對正確。為您查詢到本期帳單金額為新台幣 1,280 元，費用較高是因為您上個月有撥打國際電話以及加值服務的費用。", time: "10:16:15" },
      { sender: "caller", text: "啊！對了，我上週有打給在日本的朋友，那我知道了，謝謝你的說明。", time: "10:17:22" },
      { sender: "called", text: "不客氣，請問還有其他需要協助的地方嗎？", time: "10:17:35" },
      { sender: "caller", text: "沒有了，謝謝，再見。", time: "10:17:40" },
      { sender: "called", text: "謝謝您的來電，祝您順心，再見。", time: "10:17:45" }
    ]
  },
  {
    id: "LOG-002",
    caller: "0987654321",
    called: "0227712171",
    date: "2026-05-24",
    time: "14:20:10",
    duration: "4m 05s",
    category: "技術支援",
    status: "已接通",
    messages: [
      { sender: "caller", text: "你好，我的網路從今天早上開始就一直斷線，路由器上面的紅燈一直閃，該怎麼辦？", time: "14:20:15" },
      { sender: "called", text: "您好，請不用擔心。首先請協助確認光纖數據機（Modem）上的 ALARM 訊號燈是否亮紅燈？", time: "14:20:35" },
      { sender: "caller", text: "對，就是那個 ALARM 的燈在亮紅色的光，平常都是綠色的。", time: "14:21:00" },
      { sender: "called", text: "明白。ALARM 亮紅燈代表光纖訊號中斷。請您嘗試將光纖機後方的黑色電源線拔掉，等待 10 秒鐘後再重新插上，看看是否能重新讀取訊號。", time: "14:22:10" },
      { sender: "caller", text: "好，我現在拔掉... 好了，我插回去了。現在所有燈都熄滅，然後慢慢在閃爍了。", time: "14:22:10" },
      { sender: "called", text: "是的，重啟需要大約 2 分鐘。請觀察 PON 燈是否變回綠色常亮，且 ALARM 燈熄滅。", time: "14:22:30" },
      { sender: "caller", text: "喔！看到了！PON 燈現在變成綠色亮著了，紅色的 ALARM 燈也熄滅了！我開電腦網頁試試... 可以上網了！太感謝了！", time: "14:23:45" },
      { sender: "called", text: "太好了！通常是機房連線暫時不穩，重啟設備即可修復。若之後頻繁發生，我們會派工程師到府檢測。", time: "14:24:05" },
      { sender: "caller", text: "好的，非常感謝你的熱心幫忙，拜拜。", time: "14:24:12" }
    ]
  },
  {
    id: "LOG-003",
    caller: "0933111222",
    called: "0800080090",
    date: "2026-05-23",
    time: "09:30:15",
    duration: "1m 40s",
    category: "產品推廣",
    status: "已接通",
    messages: [
      { sender: "called", text: "您好，這裡是中華電訊VIP會員中心。我們目前正針對優質老客戶提供專屬的 5G 升級優惠方案，每個月只要加 99 元就能享有無限流量...", time: "09:30:20" },
      { sender: "caller", text: "喔，不用了，我平常用量很小，4G 吃到飽就很夠用了，謝謝。", time: "09:30:45" },
      { sender: "called", text: "理解您的考量。不過此方案還額外贈送 1,000 元的超商禮券以及影音平台免費三個月體驗，您可以參考看看喔。", time: "09:31:05" },
      { sender: "caller", text: "真的不用，我對這些沒興趣，請幫我註記以後不要再打推銷電話了，謝謝。", time: "09:31:35" },
      { sender: "called", text: "好的，十分抱歉打擾您。我這邊會立刻為您的門號進行註記。祝您今天有個愉快的一天！", time: "09:31:48" },
      { sender: "caller", text: "好的，拜拜。", time: "09:31:52" }
    ]
  },
  {
    id: "LOG-004",
    caller: "0223914567",
    called: "0912345678",
    date: "2026-05-22",
    time: "16:45:00",
    duration: "3m 10s",
    category: "投訴建議",
    status: "已接通",
    messages: [
      { sender: "caller", text: "您好，我是台北市大安區的居民。我想要投訴你們在信義路三段附近的基地台訊號，這兩週變得非常差，在家裡講電話都聽不到聲音！", time: "16:45:10" },
      { sender: "called", text: "先生您好，十分抱歉給您帶來困擾。請問您的具體地址以及訊號差的頻率大約是如何呢？", time: "16:45:30" },
      { sender: "caller", text: "就在信義路三段 150 號周圍。幾乎是整天都只有一格訊號，有時候直接顯示『無服務』，上網更是卡到動不了！", time: "16:45:55" },
      { sender: "called", text: "了解。我們系統顯示該區域日前有基地台配合大樓外牆修繕暫時調整了天線角度。我會立即將您的情況呈報給網規工程部門，安排人員至現場進行電波量測與訊號優化。", time: "16:46:25" },
      { sender: "caller", text: "請你們一定要盡快處理，因為這樣已經影響到我的工作了，很多人打電話找我都漏掉！", time: "16:46:50" },
      { sender: "called", text: "非常理解您的心情。工程部門派工後通常會在 3 個工作天內完成量測並回報改善進度，屆時我們會主動致電跟您回報，這樣可以嗎？", time: "16:47:20" },
      { sender: "caller", text: "好，那我等你們的通知，希望別拖太久。謝謝。", time: "16:47:55" },
      { sender: "called", text: "謝謝您的反應，我們會加緊處理。祝您生活愉快！", time: "16:48:10" }
    ]
  },
  {
    id: "LOG-005",
    caller: "0912345678",
    called: "0987654321",
    date: "2026-05-21",
    time: "11:00:22",
    duration: "0m 45s",
    category: "一般通話",
    status: "無人接聽",
    messages: [
      { sender: "caller", text: "[系統語音] 您撥的號碼目前無人接聽，請稍後再撥，或按井字鍵轉接語音信箱...", time: "11:00:45" }
    ]
  },
  {
    id: "LOG-006",
    caller: "0905999888",
    called: "0227712171",
    date: "2026-05-20",
    time: "15:40:12",
    duration: "5m 20s",
    category: "帳務諮詢",
    status: "已接通",
    messages: [
      { sender: "caller", text: "您好，我收到一張簡訊催繳通知，說我有一筆過期未繳的費用，但我明明已經設定自動扣款了啊？", time: "15:40:20" },
      { sender: "called", text: "您好，讓我為您確認。請提供簡訊內提及的帳單門號以及您的證件號碼。", time: "15:40:40" },
      { sender: "caller", text: "門號是 0905-999-888，身分證字號是 H224466880。", time: "15:41:00" },
      { sender: "called", text: "好的，系統查詢顯示，您的帳單確實在 5 月 15 日進行了自動扣款，但由於扣款銀行回報『餘額不足』，因此導致扣款失敗。系統隨後自動發出了催繳簡訊。", time: "15:41:40" },
      { sender: "caller", text: "啊... 原來如此！我那本存摺最近確實沒有補錢進去。那我現在可以直接去超商繳嗎？還是有其他補繳方式？", time: "15:42:15" },
      { sender: "called", text: "可以的，您可以使用我們先前發送簡訊裡的『超商繳費條碼』連結，直接在手機上顯示條碼讓超商人員掃描繳費；或者您需要我將條碼以簡訊重新發送給您嗎？", time: "15:42:45" },
      { sender: "caller", text: "那請你重新發一次簡訊給我好了，我現在就去超商繳掉，免得被停話。", time: "15:43:20" },
      { sender: "called", text: "好的，簡訊已成功發送至您的門號。您繳費後約 1 小時系統即會入帳，自動扣款也會在下一期繼續正常執行。", time: "15:44:10" },
      { sender: "caller", text: "太好了，謝謝你，真的很親切！", time: "15:44:50" },
      { sender: "called", text: "謝謝您的讚美，這是我應該做的。祝您順心！", time: "15:45:32" }
    ]
  }
];

// Seed Users Database
const seedUsers = [
  {
    id: "USR-001",
    username: "admin",
    passwordHash: "Admin@123456", // In mock env, we compare directly
    role: "Administrator",
    secret2FA: "JBSWY3DPEHPK3PXP", // "hello2fa" in Base32 (standard secret)
    is2FAActive: false, // forces setup on first login (or simulated display)
    allowedCalledNumbers: ["*"], // All customers
    createdBy: "system",
    createdAt: "2026-05-01T00:00:00.000Z"
  },
  {
    id: "USR-002",
    username: "auditor",
    passwordHash: "Auditor@123456",
    role: "Auditor",
    secret2FA: "KVKVE43VONYXE2S2",
    is2FAActive: false,
    allowedCalledNumbers: ["0800080090", "0227712171", "0987654321"],
    createdBy: "admin",
    createdAt: "2026-05-10T12:00:00.000Z"
  },
  {
    id: "USR-003",
    username: "guest",
    passwordHash: "Guest@123456",
    role: "Guest",
    secret2FA: "IDXF233SMV4GS4ZA",
    is2FAActive: false,
    allowedCalledNumbers: ["0800080090"], // Only Telecom line
    createdBy: "admin",
    createdAt: "2026-05-15T08:30:00.000Z"
  },
  {
    id: "USR-004",
    username: "user1",
    passwordHash: "User@123456",
    role: "CustomerUser",
    secret2FA: "IDXF233SMV4GS4ZA",
    is2FAActive: false,
    allowedCalledNumbers: ["0800080090"],
    createdBy: "guest",
    createdAt: "2026-05-20T08:30:00.000Z"
  }
];

// Initialize Database State
function initDB() {
  // 0. Migration / Sanitization Sweep on existing localStorage keys to guarantee digit-only formatting
  try {
    let storedCalledNums = localStorage.getItem("gemini_called_numbers");
    if (storedCalledNums) {
      let nums = JSON.parse(storedCalledNums);
      let clean = nums.map(n => n.replace(/\D/g, ''));
      localStorage.setItem("gemini_called_numbers", JSON.stringify(clean));
    }

    let storedCust = localStorage.getItem("gemini_customers");
    if (storedCust) {
      let custs = JSON.parse(storedCust);
      custs.forEach(c => {
        if (c.numbers) {
          c.numbers = c.numbers.map(n => n.replace(/\D/g, ''));
        }
      });
      localStorage.setItem("gemini_customers", JSON.stringify(custs));
    }

    let storedUsers = localStorage.getItem("gemini_users");
    if (storedUsers) {
      let users = JSON.parse(storedUsers);
      users.forEach(u => {
        if (u.allowedCalledNumbers) {
          u.allowedCalledNumbers = u.allowedCalledNumbers.map(n => n === '*' ? '*' : n.replace(/\D/g, ''));
        }
        if (!u.createdBy) {
          if (u.username.toLowerCase() === 'admin') {
            u.createdBy = 'system';
          } else {
            u.createdBy = 'admin';
          }
        }
      });
      localStorage.setItem("gemini_users", JSON.stringify(users));
    }

    let storedLogs = localStorage.getItem("gemini_call_logs");
    if (storedLogs) {
      let logs = JSON.parse(storedLogs);
      logs.forEach(log => {
        if (log.caller) log.caller = log.caller.replace(/\D/g, '');
        if (log.called) log.called = log.called.replace(/\D/g, '');
      });
      localStorage.setItem("gemini_call_logs", JSON.stringify(logs));
    }
  } catch (e) {
    console.error("Migration sweep error:", e);
  }

  // 1. Initialize from seed databases if not present
  if (!localStorage.getItem("gemini_called_numbers")) {
    const allNums = [];
    seedCustomers.forEach(c => {
      c.numbers.forEach(num => {
        const cleaned = num.replace(/\D/g, '');
        if (!allNums.includes(cleaned)) allNums.push(cleaned);
      });
    });
    localStorage.setItem("gemini_called_numbers", JSON.stringify(allNums));
  }
  if (!localStorage.getItem("gemini_customers")) {
    localStorage.setItem("gemini_customers", JSON.stringify(seedCustomers));
  }
  let storedUsers = localStorage.getItem("gemini_users");
  if (!storedUsers) {
    localStorage.setItem("gemini_users", JSON.stringify(seedUsers));
  } else {
    // Backfill allowedCalledNumbers for existing users in localStorage
    try {
      let users = JSON.parse(storedUsers);
      let updated = false;
      users = users.map(u => {
        if (!u.allowedCalledNumbers) {
          updated = true;
          if (u.username.toLowerCase() === 'admin') {
            u.allowedCalledNumbers = ['*'];
          } else if (u.username.toLowerCase() === 'auditor') {
            u.allowedCalledNumbers = ["0800080090", "0227712171", "0987654321"];
          } else if (u.username.toLowerCase() === 'guest') {
            u.allowedCalledNumbers = ["0800080090"];
          } else {
            u.allowedCalledNumbers = ['*'];
          }
        }
        return u;
      });
      if (updated) {
        localStorage.setItem("gemini_users", JSON.stringify(users));
      }
    } catch (e) {
      console.error("Failed to parse/update stored users:", e);
      localStorage.setItem("gemini_users", JSON.stringify(seedUsers));
    }
  }
  if (!localStorage.getItem("gemini_call_logs")) {
    localStorage.setItem("gemini_call_logs", JSON.stringify(seedCallLogs));
  }
  if (!localStorage.getItem("gemini_audit_logs")) {
    localStorage.setItem("gemini_audit_logs", JSON.stringify([
      { timestamp: new Date().toISOString(), action: "系統初始化", user: "SYSTEM", details: "載入初始資料庫配置與帳戶" }
    ]));
  }
}

// Get Data from Local Storage
function getUsers() {
  initDB();
  return JSON.parse(localStorage.getItem("gemini_users"));
}

function saveUsers(users) {
  localStorage.setItem("gemini_users", JSON.stringify(users));
}

function getCallLogs() {
  initDB();
  return JSON.parse(localStorage.getItem("gemini_call_logs"));
}

export function getAuditLogs() {
  initDB();
  return JSON.parse(localStorage.getItem("gemini_audit_logs"));
}

export function addAuditLog(user, action, details) {
  const logs = getAuditLogs();
  logs.unshift({
    timestamp: new Date().toISOString(),
    user,
    action,
    details
  });
  localStorage.setItem("gemini_audit_logs", JSON.stringify(logs.slice(0, 200))); // Cap at 200 items
}

export function clearAuditLogs(adminUser) {
  const cleanLogs = [
    { timestamp: new Date().toISOString(), action: "清除日誌", user: adminUser, details: "使用者手動清除所有系統稽核日誌" }
  ];
  localStorage.setItem("gemini_audit_logs", JSON.stringify(cleanLogs));
  return cleanLogs;
}

// Auth API Functions
export function authenticate(username, password) {
  const users = getUsers();
  const user = users.find(u => u.username.toLowerCase() === username.toLowerCase().trim());
  
  if (!user) {
    addAuditLog(username, "登入失敗", "使用者不存在");
    return { success: false, message: "帳號或密碼錯誤" };
  }

  if (user.passwordHash !== password) {
    addAuditLog(username, "登入失敗", "密碼錯誤");
    return { success: false, message: "帳號或密碼錯誤" };
  }

  return { 
    success: true, 
    user: {
      username: user.username,
      role: user.role,
      is2FAActive: user.is2FAActive,
      secret2FA: user.secret2FA,
      allowedCalledNumbers: user.allowedCalledNumbers || ['*']
    }
  };
}

// User Profile Actions (Requires Admin or Customer Manager Role Checking)
export function addUser(adminUser, newUsername, password, role, allowedCalledNumbers = ['*']) {
  const users = getUsers();
  const creator = users.find(u => u.username === adminUser);
  if (!creator) {
    return { success: false, message: "權限不足，找不到操作帳戶" };
  }

  const isAdmin = creator.role === "Administrator";
  const isManager = creator.role === "Guest"; // Guest is Customer Manager

  if (!isAdmin && !isManager) {
    return { success: false, message: "權限不足，僅系統管理員或客戶管理者可以新增使用者" };
  }

  if (isManager && role !== "CustomerUser") {
    return { success: false, message: "權限不足，客戶管理者僅能建立「一般使用者」帳戶" };
  }

  const usernameClean = newUsername.trim().toLowerCase();
  if (!usernameClean) {
    return { success: false, message: "使用者名稱不能為空" };
  }

  if (users.some(u => u.username.toLowerCase() === usernameClean)) {
    return { success: false, message: `使用者名稱「${newUsername}」已存在` };
  }

  // Password Complexity Verification
  const strength = verifyPasswordStrength(password);
  if (!strength.isValid) {
    return { success: false, message: "密碼強度不足，必須符合所有複雜度條件" };
  }

  if (isManager) {
    // Validate that the assigned numbers are a subset of the manager's allowed numbers
    const managerNums = creator.allowedCalledNumbers || [];
    const invalidNums = allowedCalledNumbers.filter(num => !managerNums.includes(num));
    if (invalidNums.length > 0) {
      return { success: false, message: "權限不足，您不能指派您沒有權限的客戶專線" };
    }
  }

  const newUser = {
    id: `USR-${Date.now()}`,
    username: newUsername.trim(),
    passwordHash: password,
    role: role,
    secret2FA: generateRandomSecret(),
    is2FAActive: false,
    allowedCalledNumbers: allowedCalledNumbers,
    createdBy: adminUser,
    createdAt: new Date().toISOString()
  };

  users.push(newUser);
  saveUsers(users);
  
  addAuditLog(adminUser, "新增使用者", `新增使用者 ${newUsername}，角色：${role}`);
  return { success: true, user: newUser };
}

export function deleteUser(adminUser, usernameToDelete) {
  const users = getUsers();
  const creator = users.find(u => u.username === adminUser);
  if (!creator) {
    return { success: false, message: "權限不足" };
  }

  const isAdmin = creator.role === "Administrator";
  const isManager = creator.role === "Guest";

  if (!isAdmin && !isManager) {
    return { success: false, message: "權限不足，僅系統管理員或客戶管理者可以刪除使用者" };
  }

  if (adminUser.toLowerCase() === usernameToDelete.toLowerCase()) {
    return { success: false, message: "不可刪除當前登入的管理者帳號" };
  }

  const index = users.findIndex(u => u.username.toLowerCase() === usernameToDelete.toLowerCase());
  if (index === -1) {
    return { success: false, message: "找不到該使用者" };
  }

  const deletedUser = users[index];
  
  // Manager constraint: can only delete their own sub-users
  if (isManager && deletedUser.createdBy !== adminUser) {
    return { success: false, message: "權限不足，您只能刪除您自己建立的使用者" };
  }

  users.splice(index, 1);
  saveUsers(users);

  addAuditLog(adminUser, "刪除使用者", `刪除使用者 ${deletedUser.username}`);
  return { success: true };
}

export function changePassword(adminUser, usernameToModify, newPassword) {
  const users = getUsers();
  const creator = users.find(u => u.username === adminUser);
  if (!creator) {
    return { success: false, message: "權限不足" };
  }

  const isAdmin = creator.role === "Administrator";
  const isManager = creator.role === "Guest";
  const isSelf = adminUser.toLowerCase() === usernameToModify.toLowerCase();

  const user = users.find(u => u.username.toLowerCase() === usernameToModify.toLowerCase());
  if (!user) {
    return { success: false, message: "找不到該使用者" };
  }

  // Manager constraint: can only change password of self or their own sub-users
  if (!isAdmin && !isSelf && (!isManager || user.createdBy !== adminUser)) {
    return { success: false, message: "權限不足，您只能修改自己或您建立的使用者的密碼" };
  }

  // Password Complexity Verification
  const strength = verifyPasswordStrength(newPassword);
  if (!strength.isValid) {
    return { success: false, message: "新密碼強度不足，必須符合所有複雜度條件" };
  }

  user.passwordHash = newPassword;
  saveUsers(users);

  addAuditLog(adminUser, "修改密碼", `修改使用者 ${user.username} 的密碼`);
  return { success: true };
}

export function reset2FA(adminUser, usernameToReset) {
  const users = getUsers();
  const creator = users.find(u => u.username === adminUser);
  if (!creator) {
    return { success: false, message: "權限不足" };
  }

  const isAdmin = creator.role === "Administrator";
  const isManager = creator.role === "Guest";

  if (!isAdmin && !isManager) {
    return { success: false, message: "權限不足，僅系統管理員或客戶管理者可以重設 2FA" };
  }

  const user = users.find(u => u.username.toLowerCase() === usernameToReset.toLowerCase());
  if (!user) {
    return { success: false, message: "找不到該使用者" };
  }

  // Manager constraint: can only reset 2FA of their own sub-users
  if (isManager && user.createdBy !== adminUser) {
    return { success: false, message: "權限不足，您只能重設您自己建立的使用者的 2FA" };
  }

  user.is2FAActive = false;
  user.secret2FA = generateRandomSecret(); // Generate a new secret key
  saveUsers(users);

  addAuditLog(adminUser, "重設 2FA", `重設使用者 ${user.username} 的 2FA 密鑰與啟用狀態`);
  return { success: true, newSecret: user.secret2FA };
}

export function activate2FA(username) {
  const users = getUsers();
  const user = users.find(u => u.username.toLowerCase() === username.toLowerCase());
  if (!user) return { success: false, message: "使用者不存在" };

  user.is2FAActive = true;
  saveUsers(users);
  
  addAuditLog(username, "啟用 2FA", "完成雙因子認證設定與啟用");
  return { success: true };
}

export function updateUserAllowedNumbers(adminUser, usernameToModify, allowedCalledNumbers) {
  const users = getUsers();
  const creator = users.find(u => u.username === adminUser);
  if (!creator) {
    return { success: false, message: "權限不足" };
  }

  const isAdmin = creator.role === "Administrator";
  const isManager = creator.role === "Guest";

  if (!isAdmin && !isManager) {
    return { success: false, message: "權限不足，僅系統管理員或客戶管理者可以修改使用者權限" };
  }

  const user = users.find(u => u.username.toLowerCase() === usernameToModify.toLowerCase());
  if (!user) {
    return { success: false, message: "找不到該使用者" };
  }

  // Manager constraint: can only modify their own sub-users
  if (isManager && user.createdBy !== adminUser) {
    return { success: false, message: "權限不足，您只能修改您自己建立的使用者" };
  }

  if (isManager) {
    // Validate that the assigned numbers are a subset of the manager's allowed numbers
    const managerNums = creator.allowedCalledNumbers || [];
    const invalidNums = allowedCalledNumbers.filter(num => !managerNums.includes(num));
    if (invalidNums.length > 0) {
      return { success: false, message: "權限不足，您不能指派您沒有權限的客戶專線" };
    }
  }

  // If modifying an Administrator, we always set to ['*']
  if (user.role === "Administrator") {
    user.allowedCalledNumbers = ['*'];
  } else {
    user.allowedCalledNumbers = allowedCalledNumbers;
  }

  saveUsers(users);

  addAuditLog(adminUser, "修改權限", `修改使用者 ${user.username} 的允許存取客戶專線`);
  return { success: true };
}

// User Profile Actions (Self Managed)
export function changePasswordSelf(username, oldPassword, newPassword) {
  const users = getUsers();
  const user = users.find(u => u.username.toLowerCase() === username.toLowerCase().trim());
  
  if (!user) {
    return { success: false, message: "找不到該使用者" };
  }

  if (user.passwordHash !== oldPassword) {
    addAuditLog(username, "變更密碼失敗", "舊密碼輸入錯誤");
    return { success: false, message: "舊密碼輸入錯誤" };
  }

  // Password Complexity Verification
  const strength = verifyPasswordStrength(newPassword);
  if (!strength.isValid) {
    return { success: false, message: "新密碼強度不足，必須符合所有複雜度條件" };
  }

  user.passwordHash = newPassword;
  saveUsers(users);

  addAuditLog(username, "變更密碼", "使用者自行變更密碼");
  return { success: true };
}

export function reset2FASelf(username) {
  const users = getUsers();
  const user = users.find(u => u.username.toLowerCase() === username.toLowerCase().trim());
  
  if (!user) {
    return { success: false, message: "找不到該使用者" };
  }

  user.is2FAActive = false;
  user.secret2FA = generateRandomSecret(); // Generate a new secret key
  saveUsers(users);

  addAuditLog(username, "重設 2FA", "使用者自行重設 2FA 狀態");
  return { 
    success: true, 
    updatedUser: {
      username: user.username,
      role: user.role,
      is2FAActive: user.is2FAActive,
      secret2FA: user.secret2FA,
      allowedCalledNumbers: user.allowedCalledNumbers || ['*']
    } 
  };
}

// Log Query Functions (Role-Based Access Control)
export function searchLogs(filters, currentUser) {
  const logs = getCallLogs();
  const users = getUsers();
  const user = users.find(u => u.username.toLowerCase() === currentUser.username.toLowerCase());
  
  if (!user) {
    return [];
  }

  const { caller, called, startDate, endDate, category } = filters;
  const userAllowed = user.allowedCalledNumbers || ['*'];
  
  // Apply filtering logic
  return logs.filter(log => {
    // 1. Designated called numbers restriction (Customer Classification search filter)
    if (!userAllowed.includes('*')) {
      if (!userAllowed.includes(log.called)) {
        return false;
      }
    }

    // 2. Caller number filter
    if (caller && !log.caller.replace(/[^0-9]/g, '').includes(caller.replace(/[^0-9]/g, ''))) {
      return false;
    }

    // 3. Called number filter
    if (called && !log.called.replace(/[^0-9]/g, '').includes(called.replace(/[^0-9]/g, ''))) {
      return false;
    }

    // 4. Category filter
    if (category && category !== "全部" && log.category !== category) {
      return false;
    }

    // 5. Date filter
    if (startDate) {
      if (log.date < startDate) return false;
    }
    if (endDate) {
      if (log.date > endDate) return false;
    }

    return true;
  });
}

// Customer & Lines Management API Functions
export function getCustomers() {
  initDB();
  return JSON.parse(localStorage.getItem("gemini_customers")) || [];
}

export function saveCustomers(list) {
  localStorage.setItem("gemini_customers", JSON.stringify(list));
}

export function getCustomerClasses() {
  const customers = getCustomers();
  const classes = {};
  customers.forEach(c => {
    c.numbers.forEach(num => {
      classes[num] = c.name;
    });
  });
  return classes;
}

export function addCustomer(adminUser, name) {
  const users = getUsers();
  const admin = users.find(u => u.username === adminUser && u.role === "Administrator");
  if (!admin) {
    return { success: false, message: "權限不足，僅系統管理員可以管理客戶" };
  }

  const nameClean = name.trim();
  if (!nameClean) {
    return { success: false, message: "客戶名稱不能為空" };
  }

  const list = getCustomers();
  if (list.some(c => c.name.toLowerCase() === nameClean.toLowerCase())) {
    return { success: false, message: `客戶「${nameClean}」已存在` };
  }

  const newCust = {
    id: `CUST-${Date.now()}`,
    name: nameClean,
    numbers: []
  };

  list.push(newCust);
  saveCustomers(list);

  addAuditLog(adminUser, "新增客戶公司", `新增客戶公司「${nameClean}」`);
  return { success: true };
}

export function updateCustomerName(adminUser, id, newName) {
  const users = getUsers();
  const admin = users.find(u => u.username === adminUser && u.role === "Administrator");
  if (!admin) {
    return { success: false, message: "權限不足，僅系統管理員可以管理客戶" };
  }

  const nameClean = newName.trim();
  if (!nameClean) {
    return { success: false, message: "客戶名稱不能為空" };
  }

  const list = getCustomers();
  const cust = list.find(c => c.id === id);
  if (!cust) {
    return { success: false, message: "找不到該客戶" };
  }

  if (list.some(c => c.id !== id && c.name.toLowerCase() === nameClean.toLowerCase())) {
    return { success: false, message: `客戶名稱「${nameClean}」已存在` };
  }

  const oldName = cust.name;
  cust.name = nameClean;
  saveCustomers(list);

  addAuditLog(adminUser, "更新客戶公司名稱", `將客戶 ${oldName} 的名稱更新為 ${nameClean}`);
  return { success: true };
}

export function deleteCustomer(adminUser, id) {
  const users = getUsers();
  const admin = users.find(u => u.username === adminUser && u.role === "Administrator");
  if (!admin) {
    return { success: false, message: "權限不足，僅系統管理員可以管理客戶" };
  }

  const list = getCustomers();
  const index = list.findIndex(c => c.id === id);
  if (index === -1) {
    return { success: false, message: "找不到該客戶" };
  }

  const cust = list[index];
  const numbersToRemove = cust.numbers;
  list.splice(index, 1);
  saveCustomers(list);

  // Clean up allowedCalledNumbers for all users who had access to these deleted numbers
  let usersList = getUsers();
  let updated = false;
  usersList = usersList.map(u => {
    if (u.allowedCalledNumbers) {
      const filtered = u.allowedCalledNumbers.filter(num => !numbersToRemove.includes(num));
      if (filtered.length !== u.allowedCalledNumbers.length) {
        u.allowedCalledNumbers = filtered;
        updated = true;
      }
    }
    return u;
  });
  if (updated) {
    saveUsers(usersList);
  }

  addAuditLog(adminUser, "刪除客戶公司", `刪除客戶公司「${cust.name}」與其所有相關線路號碼`);
  return { success: true };
}

// Called Numbers Pool API
export function getAllCalledNumbers() {
  initDB();
  return JSON.parse(localStorage.getItem("gemini_called_numbers")) || [];
}

function saveCalledNumbers(list) {
  localStorage.setItem("gemini_called_numbers", JSON.stringify(list));
}

export function addCalledNumber(adminUser, number) {
  const users = getUsers();
  const admin = users.find(u => u.username === adminUser && u.role === "Administrator");
  if (!admin) {
    return { success: false, message: "權限不足，僅系統管理員可以管理號碼池" };
  }

  const numClean = number.replace(/\D/g, '');
  if (!numClean) {
    return { success: false, message: "電話號碼不能為空，且必須包含數字" };
  }

  const phoneRegex = /^[0-9]+$/;
  if (!phoneRegex.test(numClean)) {
    return { success: false, message: "號碼格式不正確，僅限數字" };
  }

  const list = getAllCalledNumbers();
  if (list.includes(numClean)) {
    return { success: false, message: `號碼池已存在號碼 「${numClean}」` };
  }

  list.push(numClean);
  saveCalledNumbers(list);

  addAuditLog(adminUser, "新增號碼池號碼", `在號碼池中新增號碼 ${numClean}`);
  return { success: true };
}

export function updateCalledNumber(adminUser, oldNumber, newNumber) {
  const users = getUsers();
  const admin = users.find(u => u.username === adminUser && u.role === "Administrator");
  if (!admin) {
    return { success: false, message: "權限不足，僅系統管理員可以管理號碼池" };
  }

  const oldNumClean = oldNumber.replace(/\D/g, '');
  const newNumClean = newNumber.replace(/\D/g, '');
  if (!newNumClean) {
    return { success: false, message: "電話號碼不能為空，且必須包含數字" };
  }

  const phoneRegex = /^[0-9]+$/;
  if (!phoneRegex.test(newNumClean)) {
    return { success: false, message: "號碼格式不正確，僅限數字" };
  }

  const list = getAllCalledNumbers();
  if (newNumClean !== oldNumClean && list.includes(newNumClean)) {
    return { success: false, message: `號碼池已存在號碼 「${newNumClean}」` };
  }

  // 1. Update in pool list
  const updatedList = list.map(n => n === oldNumClean ? newNumClean : n);
  saveCalledNumbers(updatedList);

  // 2. Update in customers
  const customers = getCustomers();
  const updatedCustomers = customers.map(c => {
    c.numbers = c.numbers.map(n => n === oldNumClean ? newNumClean : n);
    return c;
  });
  saveCustomers(updatedCustomers);

  // 3. Update in users allowedCalledNumbers
  let usersList = getUsers();
  let usersUpdated = false;
  usersList = usersList.map(u => {
    if (u.allowedCalledNumbers && u.allowedCalledNumbers.includes(oldNumClean)) {
      u.allowedCalledNumbers = u.allowedCalledNumbers.map(n => n === oldNumClean ? newNumClean : n);
      usersUpdated = true;
    }
    return u;
  });
  if (usersUpdated) {
    saveUsers(usersList);
  }

  // 4. Update in call logs
  let logs = getCallLogs();
  let logsUpdated = false;
  logs = logs.map(log => {
    if (log.called === oldNumClean) {
      log.called = newNumClean;
      logsUpdated = true;
    }
    return log;
  });
  if (logsUpdated) {
    localStorage.setItem("gemini_call_logs", JSON.stringify(logs));
  }

  addAuditLog(adminUser, "修改號碼池號碼", `將號碼 ${oldNumClean} 修改為 ${newNumClean}`);
  return { success: true };
}

export function deleteCalledNumber(adminUser, number) {
  const users = getUsers();
  const admin = users.find(u => u.username === adminUser && u.role === "Administrator");
  if (!admin) {
    return { success: false, message: "權限不足，僅系統管理員可以管理號碼池" };
  }

  const numClean = number.replace(/\D/g, '');
  // 1. Remove from pool
  const list = getAllCalledNumbers();
  const updatedList = list.filter(n => n.replace(/\D/g, '') !== numClean);
  saveCalledNumbers(updatedList);

  // 2. Remove from customers
  const customers = getCustomers();
  const updatedCustomers = customers.map(c => {
    c.numbers = c.numbers.filter(n => n.replace(/\D/g, '') !== numClean);
    return c;
  });
  saveCustomers(updatedCustomers);

  // 3. Remove from users allowedCalledNumbers
  let usersList = getUsers();
  let usersUpdated = false;
  usersList = usersList.map(u => {
    if (u.allowedCalledNumbers) {
      const filtered = u.allowedCalledNumbers.filter(n => n === '*' ? '*' : n.replace(/\D/g, '') !== numClean);
      if (filtered.length !== u.allowedCalledNumbers.length) {
        u.allowedCalledNumbers = filtered;
        usersUpdated = true;
      }
    }
    return u;
  });
  if (usersUpdated) {
    saveUsers(usersList);
  }

  addAuditLog(adminUser, "刪除號碼池號碼", `從號碼池中刪除號碼 ${numClean}`);
  return { success: true };
}

export function assignNumbersToCustomer(adminUser, customerId, numbers) {
  const users = getUsers();
  const admin = users.find(u => u.username === adminUser && u.role === "Administrator");
  if (!admin) {
    return { success: false, message: "權限不足，僅系統管理員可以分配被叫號碼" };
  }

  const list = getCustomers();
  const cust = list.find(c => c.id === customerId);
  if (!cust) {
    return { success: false, message: "找不到該客戶" };
  }

  const cleanNumbers = numbers.map(n => n.replace(/\D/g, ''));
  const oldNumbers = (cust.numbers || []).map(n => n.replace(/\D/g, ''));
  cust.numbers = cleanNumbers;
  saveCustomers(list);

  // Determine removed numbers to clean up user permissions
  const removedNumbers = oldNumbers.filter(n => !cleanNumbers.includes(n));
  if (removedNumbers.length > 0) {
    let usersList = getUsers();
    let usersUpdated = false;
    usersList = usersList.map(u => {
      if (u.allowedCalledNumbers) {
        const filtered = u.allowedCalledNumbers.filter(num => !removedNumbers.includes(num));
        if (filtered.length !== u.allowedCalledNumbers.length) {
          u.allowedCalledNumbers = filtered;
          usersUpdated = true;
        }
      }
      return u;
    });
    if (usersUpdated) {
      saveUsers(usersList);
    }
  }

  addAuditLog(adminUser, "更新客戶分配號碼", `更新客戶 「${cust.name}」 的號碼分配為 [${cleanNumbers.join(', ')}]`);
  return { success: true };
}

export function formatPhoneNumber(num) {
  if (!num) return '';
  const clean = num.replace(/\D/g, '');
  if (clean.startsWith('0800') && clean.length === 10) {
    return `${clean.substring(0, 4)}-${clean.substring(4, 7)}-${clean.substring(7)}`;
  }
  if (clean.startsWith('09') && clean.length === 10) {
    return `${clean.substring(0, 4)}-${clean.substring(4, 7)}-${clean.substring(7)}`;
  }
  if (clean.length === 10) {
    return `${clean.substring(0, 2)}-${clean.substring(2, 6)}-${clean.substring(6)}`;
  }
  if (clean.length === 9) {
    return `${clean.substring(0, 2)}-${clean.substring(2, 5)}-${clean.substring(5)}`;
  }
  return num;
}

// Initialize database right away
initDB();
