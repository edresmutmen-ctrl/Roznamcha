import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { getFirestore, collection, query, where, onSnapshot, addDoc, serverTimestamp, doc, updateDoc } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

// ==========================================
// 1. دلته د خپل پخواني Firebase کوډونه واچوئ
// ==========================================
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};

let auth, db, provider;
const isFirebaseConfigured = firebaseConfig.apiKey !== "YOUR_API_KEY";

if (isFirebaseConfigured) {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
  provider = new GoogleAuthProvider();
}

// Initial Books matching your screenshots
let booksData = [
  { id: '1', name: 'شمالی سره یورو€', membersCount: 2, updatedText: 'Updated 16 hours ago', balance: 80872, totalIn: 4074965, totalOut: 3994093 },
  { id: '2', name: 'افغانی.', membersCount: 2, updatedText: 'Updated 18 hours ago', balance: 1011262, totalIn: 1200000, totalOut: 188738 },
  { id: '3', name: 'Gulab €', membersCount: 1, updatedText: 'Updated 18 hours ago', balance: -41032.50, totalIn: 10000, totalOut: 51032.50 },
  { id: '4', name: 'یورو€', membersCount: 2, updatedText: 'Updated 18 hours ago', balance: 56770, totalIn: 60000, totalOut: 3230 },
  { id: '5', name: 'دالر$', membersCount: 2, updatedText: 'Updated 18 hours ago', balance: 6400, totalIn: 10000, totalOut: 3600 },
  { id: '6', name: 'حاجی', membersCount: 1, updatedText: 'Updated on Dec 24 2026', balance: 1059304, totalIn: 1059304, totalOut: 0 }
];

// Transactions matching your exact screenshot (image_EN9Qrg.png)
let transactionsData = {
  '1': [
    { id: 't1', type: 'out', amount: 251, balanceAfter: 80872, remark: 'کمیشن €41950', mode: 'Cash', time: '6:03 pm', date: '28 December 2026', by: 'You' },
    { id: 't2', type: 'in', amount: 41950, balanceAfter: 81123, remark: '', mode: 'Cash', time: '6:03 pm', date: '28 December 2026', by: 'You' }
  ]
};

let currentBook = null;
let currentEntryType = 'in';
let filterType = 'all';
let dateFilter = '';

function formatNumber(num) {
  return Number(num).toLocaleString('en-US', {
    minimumFractionDigits: num % 1 !== 0 ? 2 : 0,
    maximumFractionDigits: 2
  });
}

// ==========================================
// RENDER BOOKS LIST (HOME)
// ==========================================
function renderBooks(list) {
  const container = document.getElementById('bookList');
  container.innerHTML = '';
  list.forEach(book => {
    const isNegative = book.balance < 0;
    const iconHtml = book.membersCount > 1
      ? '<i class="fa-solid fa-user-group"></i>'
      : '<i class="fa-solid fa-book"></i>';
    const metaText = book.membersCount > 1
      ? `${book.membersCount} Members . ${book.updatedText}`
      : book.updatedText;

    const li = document.createElement('li');
    li.className = 'book-item';
    li.innerHTML = `
      <div class="book-left" onclick="openBookDetails('${book.id}')">
        <div class="book-icon">${iconHtml}</div>
        <div class="book-details">
          <h4>${book.name}</h4>
          <div class="book-meta">${metaText}</div>
        </div>
      </div>
      <div class="book-right">
        <span class="balance ${isNegative ? 'negative' : 'positive'}">${formatNumber(book.balance)}</span>
        <button class="more-btn" onclick="shareBookPrompt('${book.id}', '${book.name}')"><i class="fa-solid fa-ellipsis-vertical"></i></button>
      </div>
    `;
    container.appendChild(li);
  });
}

renderBooks(booksData);

// ==========================================
// INSIDE BOOK DETAIL VIEW (image_EN9Qrg.png)
// ==========================================
window.openBookDetails = function(bookId) {
  currentBook = booksData.find(b => b.id === bookId);
  if (!currentBook) return;

  document.getElementById('mainHomeView').style.display = 'none';
  document.getElementById('bookDetailView').style.display = 'block';

  document.getElementById('detailBookTitle').innerText = currentBook.name;
  updateBookSummaryUI();
  renderTransactions();
};

window.closeBookDetails = function() {
  document.getElementById('bookDetailView').style.display = 'none';
  document.getElementById('mainHomeView').style.display = 'block';
  renderBooks(booksData);
};

function updateBookSummaryUI() {
  if (!currentBook) return;
  document.getElementById('detailNetBalance').innerText = formatNumber(currentBook.balance);
  document.getElementById('detailTotalIn').innerText = formatNumber(currentBook.totalIn || 0);
  document.getElementById('detailTotalOut').innerText = formatNumber(currentBook.totalOut || 0);
}

function renderTransactions() {
  if (!currentBook) return;
  const listEl = document.getElementById('transactionsList');
  const searchTerm = (document.getElementById('txSearchInput').value || '').toLowerCase();
  const txs = transactionsData[currentBook.id] || [];

  const filtered = txs.filter(t => {
    const matchesSearch = (t.remark || '').toLowerCase().includes(searchTerm) || String(t.amount).includes(searchTerm);
    const matchesType = filterType === 'all' || t.type === filterType;
    const matchesDate = !dateFilter || (t.date || '').toLowerCase().includes(dateFilter.toLowerCase());
    return matchesSearch && matchesType && matchesDate;
  });

  document.getElementById('entriesCountText').innerText = `Showing ${filtered.length} entries`;
  listEl.innerHTML = '';

  filtered.forEach(tx => {
    const card = document.createElement('div');
    card.className = 'tx-item-card';
    card.innerHTML = `
      <div class="tx-main-row">
        <div>
          <span class="tx-mode-pill">${tx.mode || 'Cash'}</span>
          ${tx.remark ? `<div class="tx-remark-text">${tx.remark}</div>` : ''}
        </div>
        <div class="tx-right-col">
          <div class="tx-amount-val ${tx.type}">${formatNumber(tx.amount)}</div>
          <div class="tx-balance-after">Balance: ${formatNumber(tx.balanceAfter)}</div>
        </div>
      </div>
      <div class="tx-bottom-meta">
        <span class="author">Entry by ${tx.by || 'You'}</span> at ${tx.time}
      </div>
    `;
    listEl.appendChild(card);
  });
}

window.filterTransactions = function() {
  renderTransactions();
};

window.toggleEntryTypeFilter = function() {
  if (filterType === 'all') {
    filterType = 'in';
    document.getElementById('entryTypeLabel').innerText = 'Cash In (+)';
  } else if (filterType === 'in') {
    filterType = 'out';
    document.getElementById('entryTypeLabel').innerText = 'Cash Out (-)';
  } else {
    filterType = 'all';
    document.getElementById('entryTypeLabel').innerText = 'Entry Type';
  }
  renderTransactions();
};

window.filterByDatePrompt = function() {
  const val = prompt("نیټه ولیکئ (مثلاً: 28 December 2026) یا د ټولو لپاره تش پرېږدئ:");
  dateFilter = val || '';
  document.getElementById('dateFilterLabel').innerText = dateFilter ? dateFilter : 'Select Date';
  renderTransactions();
};

window.openEntryModal = function(type) {
  currentEntryType = type;
  const modal = document.getElementById('entryModal');
  const title = document.getElementById('entryModalTitle');
  const saveBtn = document.getElementById('saveEntryBtn');

  if (type === 'in') {
    title.innerText = '+ Cash In (جمع)';
    title.style.color = '#147a43';
    saveBtn.style.background = '#147a43';
  } else {
    title.innerText = '- Cash Out (خرڅ)';
    title.style.color = '#c53030';
    saveBtn.style.background = '#c53030';
  }
  document.getElementById('entryAmount').value = '';
  document.getElementById('entryRemark').value = '';
  modal.style.display = 'flex';
};

window.closeEntryModal = function() {
  document.getElementById('entryModal').style.display = 'none';
};

window.saveTransaction = async function() {
  const amt = parseFloat(document.getElementById('entryAmount').value);
  const remark = document.getElementById('entryRemark').value.trim();
  const mode = document.getElementById('entryMode').value;

  if (!amt || amt <= 0) {
    alert("مهرباني وکړئ سم مبلغ ولیکئ.");
    return;
  }

  if (currentEntryType === 'in') {
    currentBook.balance += amt;
    currentBook.totalIn = (currentBook.totalIn || 0) + amt;
  } else {
    currentBook.balance -= amt;
    currentBook.totalOut = (currentBook.totalOut || 0) + amt;
  }

  if (!transactionsData[currentBook.id]) {
    transactionsData[currentBook.id] = [];
  }

  const now = new Date();
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }).toLowerCase();
  const dateStr = now.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

  transactionsData[currentBook.id].unshift({
    id: Date.now().toString(),
    type: currentEntryType,
    amount: amt,
    balanceAfter: currentBook.balance,
    remark: remark,
    mode: mode,
    time: timeStr,
    date: dateStr,
    by: 'You'
  });

  currentBook.updatedText = 'Updated just now';
  document.getElementById('currentDateDivider').innerText = dateStr;
  updateBookSummaryUI();
  renderTransactions();
  closeEntryModal();

  if (isFirebaseConfigured && auth.currentUser) {
    try {
      await updateDoc(doc(db, "books", currentBook.id), {
        balance: currentBook.balance,
        totalIn: currentBook.totalIn,
        totalOut: currentBook.totalOut,
        entries: transactionsData[currentBook.id],
        updatedAt: serverTimestamp()
      });
    } catch (e) {
      console.error(e);
    }
  }
};

window.shareCurrentBook = function() {
  if (!currentBook) return;
  shareBookPrompt(currentBook.id, currentBook.name);
};

window.showCoachInsight = function() {
  if (!currentBook) return;
  alert(`AI Coach (${currentBook.name}):
ټول جمع: ${formatNumber(currentBook.totalIn)}
ټول خرڅ: ${formatNumber(currentBook.totalOut)}
خالص بیلانس: ${formatNumber(currentBook.balance)}`);
};

window.voiceEntry = function() {
  alert("د غږیز ثبت (Voice Entry) لپاره په براوزر کې مایکروفون فعال کړئ.");
};

// ==========================================
// FIREBASE LOGIN & SYNC
// ==========================================
const loginBtn = document.getElementById('loginBtn');
loginBtn.addEventListener('click', () => {
  if (!isFirebaseConfigured) {
    alert("مهرباني وکړئ لومړی په app.js فایل کې د خپل پخواني Firebase کوډونه (firebaseConfig) ولیکئ.");
    return;
  }
  if (auth.currentUser) {
    signOut(auth);
  } else {
    signInWithPopup(auth, provider).catch(err => alert("تېروتنه: " + err.message));
  }
});

if (isFirebaseConfigured) {
  onAuthStateChanged(auth, (user) => {
    if (user) {
      document.getElementById('displayName').innerText = user.displayName || "Tahir insaf";
      document.getElementById('firebaseStatusText').innerText = "وصل شوی حساب: " + user.email;
      if (user.photoURL) {
        document.getElementById('userAvatar').innerHTML = `<img src="${user.photoURL}" alt="Profile">`;
      }
      loginBtn.innerText = "Sign Out";
      loadUserBooksFromFirebase(user.email);
    } else {
      loginBtn.innerText = "Sign in with Google (Gmail)";
    }
  });
}

function loadUserBooksFromFirebase(userEmail) {
  const q = query(collection(db, "books"), where("members", "array-contains", userEmail));
  onSnapshot(q, (snapshot) => {
    if (!snapshot.empty) {
      booksData = [];
      snapshot.forEach(docSnap => {
        const d = docSnap.data();
        booksData.push({
          id: docSnap.id,
          name: d.name || "Book",
          membersCount: d.members ? d.members.length : 1,
          updatedText: "Synced with Cloud",
          balance: d.balance || 0,
          totalIn: d.totalIn || 0,
          totalOut: d.totalOut || 0
        });
        if (d.entries) {
          transactionsData[docSnap.id] = d.entries;
        }
      });
      renderBooks(booksData);
    }
  });
}

// ==========================================
// PWA INSTALL, NAVIGATION, PIN & BACKUP
// ==========================================
let deferredPrompt;
const installBtn = document.getElementById('installBtn');
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js');
}
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  installBtn.style.display = 'inline-block';
});
installBtn.addEventListener('click', async () => {
  if (deferredPrompt) {
    deferredPrompt.prompt();
    deferredPrompt = null;
    installBtn.style.display = 'none';
  }
});

window.switchTab = function(tabName) {
  document.querySelectorAll('.view-section').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.nav-tab').forEach(el => el.classList.remove('active'));
  document.getElementById('tab-' + tabName).classList.add('active');
  document.getElementById('nav-' + tabName).classList.add('active');
};

window.toggleSearch = function() {
  const sb = document.getElementById('searchBar');
  sb.style.display = sb.style.display === 'block' ? 'none' : 'block';
};

window.filterBooks = function() {
  const term = document.getElementById('searchInput').value.toLowerCase();
  renderBooks(booksData.filter(b => b.name.toLowerCase().includes(term)));
};

window.sortBooks = function() {
  booksData.reverse();
  renderBooks(booksData);
};

window.openNewBookModal = async function() {
  const name = prompt("د نوي کتاب نوم ولیکئ (لکه: افغانی یا دالر$):");
  if (!name) return;
  if (isFirebaseConfigured && auth.currentUser) {
    await addDoc(collection(db, "books"), {
      name: name,
      balance: 0,
      totalIn: 0,
      totalOut: 0,
      owner: auth.currentUser.email,
      members: [auth.currentUser.email],
      entries: [],
      updatedAt: serverTimestamp()
    });
  } else {
    booksData.unshift({ id: Date.now().toString(), name, membersCount: 1, updatedText: 'Updated just now', balance: 0, totalIn: 0, totalOut: 0 });
    renderBooks(booksData);
  }
};

window.shareBookPrompt = function(bookId, bookName) {
  const memberEmail = prompt(`د "${bookName}" کتاب د شریکولو لپاره د همکار Gmail ولیکئ:`);
  if (memberEmail) {
    const b = booksData.find(x => x.id === bookId);
    if (b) {
      b.membersCount += 1;
      renderBooks(booksData);
    }
    alert(`کتاب له ${memberEmail} سره شریک شو!`);
  }
};

window.promptAddMember = function() {
  const email = prompt("د نوي کارکوونکي Gmail ادرس ولیکئ:");
  if (email) alert("کارکوونکی اضافه شو: " + email);
};

window.savePin = function() {
  const pin = document.getElementById('newPinInput').value;
  if (pin.length >= 4 && pin.length <= 8) {
    localStorage.setItem('app_pin', pin);
    alert("PIN قلف فعال شو!");
  } else {
    alert("PIN باید له ۴ تر ۸ عددونو پورې وي.");
  }
};

window.removePin = function() {
  localStorage.removeItem('app_pin');
  alert("PIN قلف لرې شو.");
};

window.verifyPin = function() {
  if (document.getElementById('pinInputCheck').value === localStorage.getItem('app_pin')) {
    document.getElementById('pinOverlay').style.display = 'none';
  } else {
    alert("غلط PIN!");
  }
};

if (localStorage.getItem('app_pin')) {
  document.getElementById('pinOverlay').style.display = 'flex';
}

window.saveProfile = function() {
  const newName = document.getElementById('profileNameInput').value;
  if (newName) {
    document.getElementById('displayName').innerText = newName;
    localStorage.setItem('biz_name', newName);
    alert("نوم تازه شو!");
  }
};

window.updateAvatarPhoto = function(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(ev) {
    document.getElementById('userAvatar').innerHTML = `<img src="${ev.target.result}" alt="Avatar">`;
  };
  reader.readAsDataURL(file);
};

window.downloadBackup = function() {
  const backupObj = { books: booksData, transactions: transactionsData };
  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backupObj, null, 2));
  const a = document.createElement('a');
  a.href = dataStr;
  a.download = "cashbooks_backup.json";
  document.body.appendChild(a);
  a.click();
  a.remove();
};

window.restoreBackup = function(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const imported = JSON.parse(e.target.result);
      if (imported.books) {
        booksData = imported.books;
        transactionsData = imported.transactions || {};
        renderBooks(booksData);
        alert("بیک‌اپ په بریالیتوب سره Restore شو!");
      }
    } catch {
      alert("فایل سم نه دی!");
    }
  };
  reader.readAsText(file);
};

window.exportPDF = function() {
  window.print();
};

window.changeLanguage = function(lang) {
  document.body.dir = (lang === 'ps' || lang === 'fa') ? 'rtl' : 'ltr';
};
