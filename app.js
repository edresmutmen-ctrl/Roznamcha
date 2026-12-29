
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";

import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
  onAuthStateChanged,
  signOut,
  sendPasswordResetEmail,
  setPersistence,
  browserLocalPersistence
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  addDoc,
  collection,
  query,
  where,
  getDocs,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  writeBatch
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";


// =====================================
// FIREBASE CONFIG
// =====================================

const firebaseConfig = {
  apiKey: "AIzaSyDedKyx17GlL1B1bOPDXp1GYZFknxRALaU",
  authDomain: "roznmcha.firebaseapp.com",
  projectId: "roznmcha",
  storageBucket: "roznmcha.firebasestorage.app",
  messagingSenderId: "262179022236",
  appId: "1:262179022236:web:783485f16d312ceb58d459",
  measurementId: "G-5DNHK9FZT8"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

try {
  await setPersistence(auth, browserLocalPersistence);
} catch (error) {
  console.warn("Login persistence:", error);
}

const OWNER_EMAIL = "saifullahsafi788@gmail.com";

let currentUser = null;
let currentProfile = null;
let currentBook = null;
let books = [];
let transactions = [];
let activeFilter = "all";


// =====================================
// HTML ELEMENTS
// =====================================

const $ = id => document.getElementById(id);

function showMessage(id, message, error = false) {
  const el = $(id);
  if (!el) return;

  el.textContent = message;
  el.style.color = error ? "#dc3545" : "#159957";
}

function showView(id) {
  document.querySelectorAll(".page-view").forEach(el => {
    el.classList.add("hidden");
  });

  $(id)?.classList.remove("hidden");

  document.querySelectorAll(".nav-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.page === id);
  });
}

function openModal(id) {
  $(id)?.classList.remove("hidden");
}

function closeModal(id) {
  $(id)?.classList.add("hidden");
}

function formatMoney(amount, currency = "AFN") {
  return Number(amount || 0).toLocaleString("en-US") + " " + currency;
}


// =====================================
// AUTHENTICATION
// =====================================

async function ensureUserProfile(user) {
  const userRef = doc(db, "users", user.uid);
  const userSnap = await getDoc(userRef);

  if (userSnap.exists()) {
    currentProfile = userSnap.data();
    return currentProfile;
  }

  const ownerRef = doc(db, "system", "owner");
  const ownerSnap = await getDoc(ownerRef);

  const isFirstOwner = user.email?.toLowerCase() === OWNER_EMAIL;

  let role = "staff";

  if (!ownerSnap.exists() && isFirstOwner) {
    role = "owner";
  } else if (ownerSnap.exists() && ownerSnap.data().uid === user.uid) {
    role = "owner";
  }

  const batch = writeBatch(db);

  batch.set(userRef, {
    uid: user.uid,
    name: user.displayName || user.email.split("@")[0],
    email: user.email,
    role,
    createdAt: serverTimestamp()
  });

  if (role === "owner" && !ownerSnap.exists()) {
    batch.set(ownerRef, {
      uid: user.uid,
      email: user.email,
      createdAt: serverTimestamp()
    });
  }

  await batch.commit();

  const newSnap = await getDoc(userRef);
  currentProfile = newSnap.data();

  return currentProfile;
}


$("loginForm")?.addEventListener("submit", async e => {
  e.preventDefault();

  const email = $("loginEmail").value.trim();
  const password = $("loginPassword").value;

  try {
    $("loginBtn").disabled = true;
    showMessage("authMessage", "ننوتل روان دي...");

    await signInWithEmailAndPassword(auth, email, password);

  } catch (error) {
    showMessage("authMessage", authError(error), true);
  } finally {
    $("loginBtn").disabled = false;
  }
});


$("registerForm")?.addEventListener("submit", async e => {
  e.preventDefault();

  const name = $("registerName").value.trim();
  const email = $("registerEmail").value.trim();
  const password = $("registerPassword").value;
  const confirm = $("registerPasswordConfirm").value;

  if (password !== confirm) {
    showMessage("registerMessage", "پاسورډونه یو شان نه دي.", true);
    return;
  }

  if (password.length < 6) {
    showMessage("registerMessage", "پاسورډ باید لږ تر لږه ۶ توري وي.", true);
    return;
  }

  try {
    $("registerBtn").disabled = true;
    showMessage("registerMessage", "حساب جوړېږي...");

    await createUserWithEmailAndPassword(auth, email, password);

    if (auth.currentUser) {
      // د نوم معلومات د پروفایل لپاره
      await ensureUserProfile(auth.currentUser);
    }

  } catch (error) {
    showMessage("registerMessage", authError(error), true);
  } finally {
    $("registerBtn").disabled = false;
  }
});


$("googleLoginBtn")?.addEventListener("click", async () => {
  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });

    await signInWithPopup(auth, provider);

  } catch (error) {
    showMessage("authMessage", authError(error), true);
  }
});


$("forgotPasswordBtn")?.addEventListener("click", async () => {
  const email = $("loginEmail").value.trim();

  if (!email) {
    showMessage("authMessage", "لومړی خپل Gmail ولیکئ.", true);
    return;
  }

  try {
    await sendPasswordResetEmail(auth, email);
    showMessage("authMessage", "د پاسورډ د بدلولو لینک Gmail ته ولېږل شو.");
  } catch (error) {
    showMessage("authMessage", authError(error), true);
  }
});


$("showRegisterBtn")?.addEventListener("click", () => {
  $("authView").classList.add("hidden");
  $("registerView").classList.remove("hidden");
});

$("backToLoginBtn")?.addEventListener("click", () => {
  $("registerView").classList.add("hidden");
  $("authView").classList.remove("hidden");
});


function authError(error) {
  const messages = {
    "auth/email-already-in-use": "دا Gmail مخکې حساب لري.",
    "auth/invalid-email": "Gmail سم نه دی.",
    "auth/weak-password": "پاسورډ کمزوری دی.",
    "auth/invalid-credential": "Gmail یا پاسورډ ناسم دی.",
    "auth/user-not-found": "دا حساب پیدا نه شو.",
    "auth/wrong-password": "پاسورډ ناسم دی.",
    "auth/popup-closed-by-user": "د Google کړکۍ بنده شوه.",
    "auth/unauthorized-domain": "دا ویب‌سایټ په Firebase کې مجاز نه دی.",
    "permission-denied": "د Firestore اجازه نشته."
  };

  return messages[error.code] || error.message || "یوه تېروتنه رامنځته شوه.";
}


// =====================================
// LOGIN STATE
// =====================================

onAuthStateChanged(auth, async user => {
  if (!user) {
    currentUser = null;
    currentProfile = null;

    $("mainApp").classList.add("hidden");
    $("registerView").classList.add("hidden");
    $("authView").classList.remove("hidden");

    return;
  }

  try {
    currentUser = user;

    $("authView").classList.add("hidden");
    $("registerView").classList.add("hidden");

    await ensureUserProfile(user);

    $("mainApp").classList.remove("hidden");

    $("headerUserName").textContent =
      currentProfile.name || user.displayName || "کارن";

    $("headerUserEmail").textContent = user.email || "";

    $("profileName").value = currentProfile.name || "";
    $("profileEmail").value = user.email || "";

    if (user.photoURL) {
      $("headerProfilePhoto").src = user.photoURL;
      $("profilePhoto").src = user.photoURL;
    }

    await loadBooks();

    showView("booksView");

  } catch (error) {
    console.error(error);
    showGlobalMessage("د حساب معلوماتو لوستل ممکن نه شول: " + authError(error));
  }
});


// =====================================
// BOOKS
// =====================================

async function loadBooks() {
  if (!currentUser) return;

  $("booksLoading").classList.remove("hidden");

  try {
    const q = query(
      collection(db, "books"),
      where("memberUids", "array-contains", currentUser.uid)
    );

    const snapshot = await getDocs(q);

    books = snapshot.docs.map(d => ({
      id: d.id,
      ...d.data()
    }));

    renderBooks();

  } catch (error) {
    console.error(error);
    showGlobalMessage("د کتابونو لوستل ممکن نه شول: " + authError(error));
  } finally {
    $("booksLoading").classList.add("hidden");
  }
}


function renderBooks() {
  const list = $("booksList");
  list.innerHTML = "";

  $("emptyBooks").classList.toggle("hidden", books.length > 0);

  books.forEach(book => {
    const card = document.createElement("div");
    card.className = "book-card";

    const icon = document.createElement("div");
    icon.className = "book-icon";
    icon.textContent = "📒";

    const name = document.createElement("h3");
    name.textContent = book.name || "بې نومه کتاب";

    const currency = document.createElement("p");
    currency.textContent = "پولي واحد: " + (book.currency || "AFN");

    card.append(icon, name, currency);

    card.addEventListener("click", () => openBook(book));

    list.appendChild(card);
  });
}


$("addBookBtn")?.addEventListener("click", () => {
  $("bookForm").reset();
  $("bookId").value = "";
  openModal("bookModal");
});

$("closeBookModal")?.addEventListener("click", () => closeModal("bookModal"));


$("bookForm")?.addEventListener("submit", async e => {
  e.preventDefault();

  if (!currentUser) return;

  const name = $("bookName").value.trim();
  const description = $("bookDescription").value.trim();
  const id = $("bookId").value;

  if (!name) return;

  try {
    $("saveBookBtn").disabled = true;

    if (id) {
      await updateDoc(doc(db, "books", id), {
        name,
        updatedAt: serverTimestamp()
      });
    } else {
      await addDoc(collection(db, "books"), {
        name,
        description,
        currency: "AFN",
        ownerUid: currentUser.uid,
        memberUids: [currentUser.uid],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }

    closeModal("bookModal");
    await loadBooks();

    showGlobalMessage("کتاب په بریالیتوب خوندي شو.");

  } catch (error) {
    showGlobalMessage("کتاب خوندي نه شو: " + authError(error));
  } finally {
    $("saveBookBtn").disabled = false;
  }
});


// =====================================
// OPEN BOOK
// =====================================

async function openBook(book) {
  currentBook = book;

  $("currentBookName").textContent = book.name;
  $("currentBookDate").textContent = "پولي واحد: " + (book.currency || "AFN");

  showView("bookDetailsView");

  await loadTransactions();
}


// =====================================
// TRANSACTIONS
// =====================================

async function loadTransactions() {
  if (!currentBook) return;

  try {
    const q = query(
      collection(db, "entries"),
      where("bookId", "==", currentBook.id)
    );

    const snapshot = await getDocs(q);

    transactions = snapshot.docs.map(d => ({
      id: d.id,
      ...d.data()
    }));

    transactions.sort((a, b) => {
      return String(b.date || "").localeCompare(String(a.date || ""));
    });

    renderTransactions();

  } catch (error) {
    console.error(error);
    showGlobalMessage("د معاملاتو لوستل ممکن نه شول: " + authError(error));
  }
}


function renderTransactions() {
  const list = $("transactionsList");
  list.innerHTML = "";

  const currency = currentBook?.currency || "AFN";

  const income = transactions
    .filter(t => t.type === "in")
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);

  const expense = transactions
    .filter(t => t.type === "out")
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);

  $("bookIncomeTotal").textContent = formatMoney(income, currency);
  $("bookExpenseTotal").textContent = formatMoney(expense, currency);
  $("bookBalance").textContent = formatMoney(income - expense, currency);

  const search = ($("transactionSearch").value || "").trim().toLowerCase();

  const filtered = transactions.filter(t => {
    const matchesType = activeFilter === "all" || t.type === activeFilter;
    const matchesSearch =
      String(t.remark || "").toLowerCase().includes(search) ||
      String(t.amount || "").includes(search) ||
      String(t.date || "").includes(search);

    return matchesType && matchesSearch;
  });

  $("emptyTransactions").classList.toggle("hidden", filtered.length > 0);

  filtered.forEach(t => {
    const item = document.createElement("div");
    item.className = "transaction-item " +
      (t.type === "in" ? "income" : "expense");

    const info = document.createElement("div");

    const title = document.createElement("h4");
    title.textContent = t.remark || (t.type === "in" ? "عواید" : "مصارف");

    const date = document.createElement("small");
    date.textContent = t.date || "";

    info.append(title, date);

    const amount = document.createElement("div");
    amount.className = "amount";

    amount.textContent =
      (t.type === "in" ? "+" : "−") +
      formatMoney(t.amount, currency);

    item.append(info, amount);

    item.addEventListener("click", () => editTransaction(t));

    list.appendChild(item);
  });
}


$("addIncomeBtn")?.addEventListener("click", () => openTransactionForm("in"));

$("addExpenseBtn")?.addEventListener("click", () => openTransactionForm("out"));

$("closeTransactionModal")?.addEventListener("click", () => {
  closeModal("transactionModal");
});


function openTransactionForm(type) {
  $("transactionForm").reset();

  $("transactionId").value = "";
  $("transactionType").value = type;
  $("transactionModalTitle").textContent =
    type === "in" ? "نوي عواید" : "نوي مصارف";

  $("transactionDate").value = new Date().toISOString().slice(0, 10);

  $("transactionCurrency").value = currentBook?.currency || "AFN";

  openModal("transactionModal");
}


function editTransaction(t) {
  $("transactionId").value = t.id;
  $("transactionType").value = t.type;
  $("transactionAmount").value = t.amount;
  $("transactionNote").value = t.remark || "";
  $("transactionDate").value = t.date || "";

  $("transactionCurrency").value = currentBook?.currency || "AFN";

  $("transactionModalTitle").textContent = "د معاملې سمون";

  openModal("transactionModal");
}


$("transactionForm")?.addEventListener("submit", async e => {
  e.preventDefault();

  if (!currentUser || !currentBook) return;

  const id = $("transactionId").value;
  const type = $("transactionType").value;
  const amount = Number($("transactionAmount").value);
  const remark = $("transactionNote").value.trim();
  const date = $("transactionDate").value;

  if (!amount || amount <= 0 || !date) {
    showMessage("transactionMessage", "مبلغ او نېټه سم ولیکئ.", true);
    return;
  }

  try {
    $("saveTransactionBtn").disabled = true;

    if (id) {
      await updateDoc(doc(db, "entries", id), {
        amount,
        remark,
        date,
        updatedAt: serverTimestamp(),
        updatedBy: currentUser.uid
      });
    } else {
      await addDoc(collection(db, "entries"), {
        amount,
        bookId: currentBook.id,
        createdAt: serverTimestamp(),
        createdBy: currentUser.uid,
        date,
        remark,
        type,
        updatedAt: serverTimestamp(),
        updatedBy: currentUser.uid
      });
    }

    closeModal("transactionModal");
    await loadTransactions();

    showGlobalMessage("معامله په بریالیتوب ثبت شوه.");

  } catch (error) {
    showGlobalMessage("معامله ثبت نه شوه: " + authError(error));
  } finally {
    $("saveTransactionBtn").disabled = false;
  }
});


// =====================================
// FILTER AND SEARCH
// =====================================

document.querySelectorAll(".filter-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    activeFilter = btn.dataset.filter;

    document.querySelectorAll(".filter-btn").forEach(b => {
      b.classList.toggle("active", b === btn);
    });

    renderTransactions();
  });
});

$("transactionSearch")?.addEventListener("input", renderTransactions);


// =====================================
// NAVIGATION
// =====================================

document.querySelectorAll(".nav-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    showView(btn.dataset.page);
  });
});

$("backToBooksBtn")?.addEventListener("click", () => {
  currentBook = null;
  showView("booksView");
});

$("headerSettingsBtn")?.addEventListener("click", () => {
  showView("settingsView");
});

$("bookOptionsBtn")?.addEventListener("click", () => {
  showGlobalMessage("د کتاب نورې اسانتیاوې به په راتلونکې نسخه کې فعالې شي.");
});


// =====================================
// PROFILE
// =====================================

$("saveProfileBtn")?.addEventListener("click", async () => {
  if (!currentUser) return;

  const name = $("profileName").value.trim();

  if (!name) {
    showMessage("profileMessage", "نوم ولیکئ.", true);
    return;
  }

  try {
    await updateDoc(doc(db, "users", currentUser.uid), { name });

    currentProfile.name = name;
    $("headerUserName").textContent = name;

    showMessage("profileMessage", "پروفایل خوندي شو.");

  } catch (error) {
    showMessage("profileMessage", authError(error), true);
  }
});

$("profilePhotoInput")?.addEventListener("change", e => {
  const file = e.target.files?.[0];
  if (!file) return;

  const url = URL.createObjectURL(file);

  $("profilePhoto").src = url;
  $("headerProfilePhoto").src = url;

  showMessage("profileMessage", "عکس په دې وسیله کې ښکاري؛ د Cloud عکس ساتنه لا نه ده وصل شوې.");
});


// =====================================
// SECURITY PIN
// =====================================

$("securitySettingsBtn")?.addEventListener("click", () => openModal("securityModal"));

$("closeSecurityModal")?.addEventListener("click", () => closeModal("securityModal"));

$("savePinBtn")?.addEventListener("click", () => {
  const pin = $("appPin").value;

  if (!/^\d{4,8}$/.test(pin)) {
    showMessage("securityMessage", "PIN باید له ۴ تر ۸ عددونو وي.", true);
    return;
  }

  localStorage.setItem("roznamcha_pin_" + currentUser.uid, pin);

  showMessage("securityMessage", "PIN په دې وسیله کې خوندي شو.");
});

$("disablePinBtn")?.addEventListener("click", () => {
  if (!currentUser) return;

  localStorage.removeItem("roznamcha_pin_" + currentUser.uid);
  $("appPin").value = "";

  showMessage("securityMessage", "PIN بند شو.");
});


// =====================================
// TEAM
// =====================================

$("teamSettingsBtn")?.addEventListener("click", () => {
  showGlobalMessage("د ټیم د شریکولو فعالیت به د اجازو د قواعدو له برابرولو وروسته فعال شي.");
});

$("teamForm")?.addEventListener("submit", e => {
  e.preventDefault();
  showMessage("teamMessage", "د ټیم د غړو ثبت لا د Firestore قواعدو ته اړتیا لري.", true);
});

$("closeTeamModal")?.addEventListener("click", () => closeModal("teamModal"));


// =====================================
// REPORTS
// =====================================

$("reportsBtn")?.addEventListener("click", () => {
  if (!currentBook) {
    showGlobalMessage("لومړی یو کتاب خلاص کړئ.");
    return;
  }

  openModal("reportsModal");
  renderReport();
});

$("closeReportsModal")?.addEventListener("click", () => closeModal("reportsModal"));

$("reportPeriod")?.addEventListener("change", renderReport);


function renderReport() {
  if (!currentBook) return;

  const period = $("reportPeriod").value;
  const now = new Date();

  const filtered = transactions.filter(t => {
    const d = new Date(t.date + "T00:00:00");

    if (period === "day") {
      return d.toDateString() === now.toDateString();
    }

    if (period === "month") {
      return d.getMonth() === now.getMonth() &&
        d.getFullYear() === now.getFullYear();
    }

    return d.getFullYear() === now.getFullYear();
  });

  const income = filtered
    .filter(t => t.type === "in")
    .reduce((s, t) => s + Number(t.amount || 0), 0);

  const expense = filtered
    .filter(t => t.type === "out")
    .reduce((s, t) => s + Number(t.amount || 0), 0);

  $("reportContent").textContent =
    "عواید: " + formatMoney(income, currentBook.currency) +
    " | مصارف: " + formatMoney(expense, currentBook.currency) +
    " | بیلانس: " + formatMoney(income - expense, currentBook.currency);
}

$("exportReportBtn")?.addEventListener("click", () => {
  window.print();
});


// =====================================
// BACKUP
// =====================================

$("backupBtn")?.addEventListener("click", () => openModal("backupModal"));

$("closeBackupModal")?.addEventListener("click", () => closeModal("backupModal"));

$("downloadBackupBtn")?.addEventListener("click", () => {
  const data = {
    exportedAt: new Date().toISOString(),
    books,
    transactions
  };

  const blob = new Blob(
    [JSON.stringify(data, null, 2)],
    { type: "application/json" }
  );

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");

  a.href = url;
  a.download = "roznamcha-backup.json";
  a.click();

  URL.revokeObjectURL(url);
  showMessage("backupMessage", "بیک اپ ښکته شو.");
});

$("restoreBackupBtn")?.addEventListener("click", () => {
  showMessage(
    "backupMessage",
    "د بیک اپ بېرته راوستل لا نه دي فعال؛ د معلوماتو د خوندي ساتلو لپاره یې تر تایید مخکې مه کاروئ.",
    true
  );
});


// =====================================
// HELP AND LOGOUT
// =====================================

$("helpBtn")?.addEventListener("click", () => {
  showGlobalMessage("روزنامچه: د عوایدو، مصارفو او کتابونو د حساب سیستم.");
});

$("logoutBtn")?.addEventListener("click", async () => {
  if (!confirm("ایا له خپل حساب څخه وتل غواړئ؟")) return;

  try {
    await signOut(auth);
  } catch (error) {
    showGlobalMessage(authError(error));
  }
});

$("languageSettingsBtn")?.addEventListener("click", () => {
  showGlobalMessage("د ژبو انتخاب به په راتلونکې نسخه کې فعال شي.");
});


// =====================================
// GLOBAL MESSAGE
// =====================================

function showGlobalMessage(message) {
  const el = $("globalMessage");

  el.textContent = message;
  el.style.display = "block";

  setTimeout(() => {
    el.style.display = "none";
  }, 4000);
}


// =====================================
// PWA SERVICE WORKER
// =====================================

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(error => {
      console.warn("Service Worker:", error);
    });
  });
}
