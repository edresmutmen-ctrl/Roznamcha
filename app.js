import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

// دلته د خپل پخواني Firebase پروژې معلومات واچوئ
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const provider = new GoogleAuthProvider();

// د PWA نصبولو کوډ (د سامسونګ او نورو موبایلونو لپاره)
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
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      installBtn.style.display = 'none';
    }
    deferredPrompt = null;
  }
});

// د Gmail له لارې ننوتل (پخواني حسابونه خوندي پاتې کېږي)
const loginBtn = document.getElementById('loginBtn');
loginBtn.addEventListener('click', () => {
  if (auth.currentUser) {
    signOut(auth);
  } else {
    signInWithPopup(auth, provider).catch(err => alert("تېروتنه: " + err.message));
  }
});

onAuthStateChanged(auth, (user) => {
  if (user) {
    document.getElementById('userSection').style.display = 'block';
    document.getElementById('userName').innerText = user.displayName;
    document.getElementById('userEmail').innerText = user.email;
    loginBtn.innerText = "وتل";
  } else {
    document.getElementById('userSection').style.display = 'none';
    loginBtn.innerText = "ننوتل (Gmail)";
  }
});

window.openSection = function(section) {
  const content = document.getElementById('dynamicContent');
  content.innerHTML = `<p>د <strong>${section}</strong> برخه پرانیستل شوه. (په راتلونکي پړاو کې به بشپړ شي)</p>`;
};
