import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, addDoc, collection, query, where, getDocs, updateDoc, deleteDoc, runTransaction, serverTimestamp, orderBy, limit } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

/* Roz namcha Firebase project: roznmcha */
const firebaseConfig = {
  apiKey: "AIzaSyDedKyx17GlL1B1bOPDXp1GYZFknxRALaU",
  authDomain: "roznmcha.firebaseapp.com",
  projectId: "roznmcha",
  storageBucket: "roznmcha.firebasestorage.app",
  messagingSenderId: "262179022236",
  appId: "1:262179022236:web:783485f16d312ceb58d459",
  measurementId: "G-5DNHK9FZT8"
};

const OWNER_EMAIL = "saifullahsafi788@gmail.com";
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: "select_account" });

const $ = id => document.getElementById(id);
let currentUser = null, profile = null, activeBook = null, activeEntries = [], editingEntry = null, selectedMember = null;
const fmt = n => new Intl.NumberFormat("en-US",{maximumFractionDigits:2}).format(Number(n||0));
const today = () => {
  const d = new Date();
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0,10);
};
function toast(msg){const el=$("toast");el.textContent=msg;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2600)}
function showLogin(msg=""){ $("loginPanel").hidden=false;$("mainApp").hidden=true;$("loginStatus").textContent=msg }
function showApp(){ $("loginPanel").hidden=true;$("mainApp").hidden=false }
function isOwner(){return profile?.role==="owner"}
function isAdmin(){return profile?.role==="admin"||isOwner()}
function can(permission){return isAdmin() || profile?.permissions?.[activeBook?.id]?.[permission]===true}
function switchTab(name){document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.tab===name));document.querySelectorAll(".tab-page").forEach(p=>p.hidden=p.id!==name+"Tab");if(name==="books")loadBooks();if(name==="team")loadTeam()}
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>switchTab(b.dataset.tab)));
document.querySelectorAll("[data-goto]").forEach(b=>b.addEventListener("click",()=>switchTab(b.dataset.goto)));

$("googleLogin").addEventListener("click",async()=>{
  $("googleLogin").disabled=true;$("loginStatus").textContent="مهرباني وکړئ، انتظار وکړئ...";
  try{await signInWithPopup(auth,provider)}catch(e){showLogin("ننوتل ناکام شول: "+(e.code||e.message))}finally{$("googleLogin").disabled=false}
});

/* Fixed owner account: only this Gmail can bootstrap the owner record. */
async function ensureProfile(user){
  if(!user.email) throw new Error("د Google حساب ایمیل ونه موندل شو.");
  const userRef=doc(db,"users",user.uid);
  const ownerRef=doc(db,"system","owner");
  await runTransaction(db,async tx=>{
    const existing=await tx.get(userRef);
    const owner=await tx.get(ownerRef);
    if(existing.exists()) return;

    const data={
      uid:user.uid,
      email:user.email,
      name:user.displayName||user.email,
      photoURL:user.photoURL||"",
      createdAt:serverTimestamp(),
      active:true
    };

    if(!owner.exists()){
      if(user.email.toLowerCase()!==OWNER_EMAIL.toLowerCase()){
        throw new Error("لومړی باید د اصلي مالک Gmail داخل شي.");
      }
      tx.set(ownerRef,{uid:user.uid,email:user.email,createdAt:serverTimestamp()});
      tx.set(userRef,{...data,role:"owner"});
    }else if(owner.data().uid===user.uid){
      tx.set(userRef,{...data,role:"owner"});
    }else{
      tx.set(userRef,{...data,role:"staff",permissions:{}});
    }
  });

  const snap=await getDoc(userRef);
  if(!snap.exists()) throw new Error("د کارن پروفایل جوړ نه شو.");
  profile={id:user.uid,...snap.data()};
  if(profile.active===false) throw new Error("ستاسو حساب د مدیر له خوا غیرفعال شوی دی.");
}

onAuthStateChanged(auth,async user=>{
  if(!user){currentUser=null;profile=null;showLogin();return}
  currentUser=user;
  try{await ensureProfile(user);showApp();renderProfile();await loadHome();}
  catch(e){showLogin(e.message||"د حساب د چمتو کولو ستونزه.");}
});
function renderProfile(){
  $("welcomeName").textContent=profile.name||currentUser.email;
  $("rolePill").textContent=(profile.role||"staff").toUpperCase();
  $("settingsEmail").textContent=currentUser.email;
  $("settingsRole").textContent=(profile.role||"staff").toUpperCase();
}


async function getMyBooks() {
  if (isOwner()) {
    const s = await getDocs(collection(db, "books"));
    return s.docs.map(d => ({
      id: d.id,
      ...d.data()
    }));
  }

  const q = query(
    collection(db, "books"),
    where("memberUids", "array-contains", currentUser.uid)
  );

  const s = await getDocs(q);

  return s.docs.map(d => ({
    id: d.id,
    ...d.data()
  }));
}

async function loadBooks(){
  try{
    const books=await getMyBooks();
    $("booksList").innerHTML="";$("booksList").classList.toggle("empty",!books.length);
    if(!books.length){$("booksList").textContent="تر اوسه کتاب نشته. نوی کتاب جوړ کړئ.";return}
    books.sort((a,b)=>(b.updatedAt?.seconds||0)-(a.updatedAt?.seconds||0));
    books.forEach(book=>{
      const el=document.createElement("div");el.className="book-card";
      el.innerHTML=`<div><h3></h3><p></p></div><span class="pill"></span>`;
      el.querySelector("h3").textContent=book.name;
      el.querySelector("p").textContent=book.currency||"AFN";
      el.querySelector(".pill").textContent=book.ownerUid===currentUser.uid?"مالک":"کتاب";
      el.addEventListener("click",()=>openBook(book));$("booksList").append(el);
    });
  }catch(e){$("booksList").textContent="کتابونه نه لوډېږي: "+e.message}
}
$("addBookBtn").addEventListener("click",()=>{$("newBookName").value="";$("bookDialog").showModal()});
$("saveBookBtn").addEventListener("click",async e=>{
  e.preventDefault();const name=$("newBookName").value.trim();if(!name)return;
  try{
    const ref=await addDoc(collection(db,"books"),{name,currency:$("newBookCurrency").value,ownerUid:currentUser.uid,memberUids:[currentUser.uid],createdAt:serverTimestamp(),updatedAt:serverTimestamp()});
    $("bookDialog").close();toast("کتاب جوړ شو");await loadBooks();
    const snap=await getDoc(ref);openBook({id:ref.id,...snap.data()});
  }catch(err){toast("کتاب نه جوړېږي: "+err.message)}
});
async function openBook(book){
  activeBook=book;$("booksList").hidden=true;$("bookDetail").hidden=false;
  $("bookTitle").textContent=book.name;$("bookCurrency").textContent=book.currency||"AFN";
  $("bookRole").textContent=book.ownerUid===currentUser.uid?"مالک":"غړی";
  await loadEntries();
}
$("backBooks").addEventListener("click",()=>{$("bookDetail").hidden=true;$("booksList").hidden=false;activeBook=null});
async function loadEntries(){
  if(!activeBook)return;
  try{
    const q=query(collection(db,"entries"),where("bookId","==",activeBook.id),orderBy("createdAt","desc"),limit(300));
    const s=await getDocs(q);activeEntries=s.docs.map(d=>({id:d.id,...d.data()}));
    renderEntries();
  }catch(e){$("entriesList").textContent="ثبتونه نه لوډېږي: "+e.message}
}
function renderEntries(){
  const needle=$("entrySearch").value.trim().toLowerCase();
  const list=activeEntries.filter(x=>(x.remark||"").toLowerCase().includes(needle)||String(x.amount).includes(needle));
  const ins=activeEntries.filter(x=>x.type==="in").reduce((a,x)=>a+Number(x.amount),0);
  const outs=activeEntries.filter(x=>x.type==="out").reduce((a,x)=>a+Number(x.amount),0);
  $("bookIn").textContent=fmt(ins);$("bookOut").textContent=fmt(outs);$("bookBalance").textContent=fmt(ins-outs);
  $("entriesList").innerHTML="";
  if(!list.length){$("entriesList").textContent="ثبت نشته.";return}
  list.forEach(entry=>{
    const el=document.createElement("div");el.className="entry-card";
    const left=document.createElement("div"),right=document.createElement("div");
    const h=document.createElement("h4"),p=document.createElement("p"),amt=document.createElement("div");
    h.textContent=entry.remark||"بې تشریحه ثبت";p.textContent=(entry.date||"")+" · "+(entry.type==="in"?"Cash In":"Cash Out");
    amt.className="entry-amount "+(entry.type==="in"?"in":"out");amt.textContent=(entry.type==="in"?"+":"−")+fmt(entry.amount)+" "+(activeBook.currency||"");
    left.append(h,p);right.append(amt);el.append(left,right);el.addEventListener("click",()=>openEntryActions(entry));$("entriesList").append(el);
  });
}
$("entrySearch").addEventListener("input",renderEntries);
$("cashInBtn").addEventListener("click",()=>openEntryForm("in"));
$("cashOutBtn").addEventListener("click",()=>openEntryForm("out"));
let entryType="in";
function openEntryForm(type,entry=null){
  entryType=type;editingEntry=entry;
  $("entryDialogTitle").textContent=entry?"ثبت سمول":(type==="in"?"Cash In نوی ثبت":"Cash Out نوی ثبت");
  $("entryAmount").value=entry?.amount||"";$("entryRemark").value=entry?.remark||"";$("entryDate").value=entry?.date||today();
  $("entryDialog").showModal();
}
$("saveEntryBtn").addEventListener("click",async e=>{
  e.preventDefault();const amount=Number($("entryAmount").value);if(!(amount>0))return toast("سمه اندازه ولیکئ");
  const payload={amount,remark:$("entryRemark").value.trim(),date:$("entryDate").value,type:entryType,bookId:activeBook.id,updatedAt:serverTimestamp(),updatedBy:currentUser.uid};
  try{
    if(editingEntry){if(!can("editEntry"))return toast("د سمون اجازه نشته");await updateDoc(doc(db,"entries",editingEntry.id),payload)}
    else{if(!can(entryType==="in"?"cashIn":"cashOut"))return toast("د ثبت اجازه نشته");await addDoc(collection(db,"entries"),{...payload,createdAt:serverTimestamp(),createdBy:currentUser.uid})}
    $("entryDialog").close();editingEntry=null;toast("ثبت وساتل شو");await loadEntries();await loadHome();
  }catch(err){toast("ستونزه: "+err.message)}
});
function openEntryActions(entry){
  editingEntry=entry;$("editEntryInfo").textContent=`${entry.remark||"ثبت"} · ${fmt(entry.amount)} · ${entry.type==="in"?"Cash In":"Cash Out"}`;$("editDialog").showModal();
}
$("editEntryBtn").addEventListener("click",e=>{e.preventDefault();$("editDialog").close();openEntryForm(editingEntry.type,editingEntry)});
$("toggleEntryTypeBtn").addEventListener("click",async e=>{
  e.preventDefault();if(!can("changeEntryType"))return toast("د In/Out بدلولو اجازه نشته");
  try{await updateDoc(doc(db,"entries",editingEntry.id),{type:editingEntry.type==="in"?"out":"in",updatedAt:serverTimestamp(),updatedBy:currentUser.uid});$("editDialog").close();toast("د ثبت ډول بدل شو");await loadEntries();await loadHome()}catch(err){toast(err.message)}
});
$("copyEntryBtn").addEventListener("click",async e=>{
  e.preventDefault();if(!can("copyEntry"))return toast("د کاپي اجازه نشته");
  try{const {id,...data}=editingEntry;await addDoc(collection(db,"entries"),{...data,createdAt:serverTimestamp(),updatedAt:serverTimestamp(),createdBy:currentUser.uid,updatedBy:currentUser.uid,remark:(data.remark||"")+" (کاپي)"});$("editDialog").close();toast("ثبت کاپي شو");await loadEntries();await loadHome()}catch(err){toast(err.message)}
});
$("deleteEntryBtn").addEventListener("click",async e=>{
  e.preventDefault();if(!can("deleteEntry"))return toast("د حذف اجازه نشته");
  if(!confirm("دا ثبت حذف شي؟"))return;
  try{await deleteDoc(doc(db,"entries",editingEntry.id));$("editDialog").close();toast("ثبت حذف شو");await loadEntries();await loadHome()}catch(err){toast(err.message)}
});
$("shareEntryBtn").addEventListener("click",e=>{
  e.preventDefault();if(!can("shareWhatsApp"))return toast("د WhatsApp شریکولو اجازه نشته");
  const msg=`روزنامچه\nکتاب: ${activeBook.name}\nډول: ${editingEntry.type==="in"?"Cash In":"Cash Out"}\nاندازه: ${fmt(editingEntry.amount)} ${activeBook.currency}\nتشریح: ${editingEntry.remark||"—"}\nنېټه: ${editingEntry.date||"—"}`;
  window.open("https://wa.me/?text="+encodeURIComponent(msg),"_blank","noopener");
});
$("bookMenuBtn").addEventListener("click",async()=>{
  const action=prompt("1 = د کتاب نوم بدلول\n2 = کتاب حذفول");
  if(action==="1"){
    if(!can("renameBook"))return toast("د نوم بدلولو اجازه نشته");
    const name=prompt("نوی نوم:",activeBook.name);if(!name?.trim())return;
    try{await updateDoc(doc(db,"books",activeBook.id),{name:name.trim(),updatedAt:serverTimestamp()});activeBook.name=name.trim();$("bookTitle").textContent=name.trim();toast("نوم بدل شو");}
    catch(e){toast(e.message)}
  }else if(action==="2"){
    if(!can("deleteBook"))return toast("د کتاب حذفولو اجازه نشته");
    if(!confirm("کتاب او ټول ثبتونه حذف شي؟ دا کار بېرته نه راګرځي."))return;
    try{
      const q=query(collection(db,"entries"),where("bookId","==",activeBook.id));const s=await getDocs(q);
      for(const d of s.docs)await deleteDoc(d.ref);
      await deleteDoc(doc(db,"books",activeBook.id));activeBook=null;
      $("bookDetail").hidden=true;$("booksList").hidden=false;await loadBooks();toast("کتاب حذف شو");
    }catch(e){toast(e.message)}
  }
});
async function loadHome(){
  try{
    const books=await getMyBooks();let all=[];
    for(const b of books){const q=query(collection(db,"entries"),where("bookId","==",b.id),orderBy("createdAt","desc"),limit(100));const s=await getDocs(q);all.push(...s.docs.map(d=>({id:d.id,...d.data(),bookName:b.name,currency:b.currency})))}
    const ins=all.filter(x=>x.type==="in").reduce((a,x)=>a+Number(x.amount),0),outs=all.filter(x=>x.type==="out").reduce((a,x)=>a+Number(x.amount),0);
    $("sumIn").textContent=fmt(ins);$("sumOut").textContent=fmt(outs);$("netBalance").textContent=fmt(ins-outs);
    $("recentEntries").innerHTML="";
    if(!all.length){$("recentEntries").textContent="تر اوسه ثبت نشته.";return}
    all.sort((a,b)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0));
    all.slice(0,8).forEach(x=>{const d=document.createElement("div");d.className="entry-card";const a=document.createElement("div"),b=document.createElement("strong");a.textContent=(x.bookName||"کتاب")+" · "+(x.remark||"ثبت");b.className="entry-amount "+(x.type==="in"?"in":"out");b.textContent=(x.type==="in"?"+":"−")+fmt(x.amount)+" "+x.currency;d.append(a,b);$("recentEntries").append(d)});
  }catch(e){$("recentEntries").textContent="لنډیز نه لوډېږي: "+e.message}
}
async function loadTeam(){
  try{
    const s=await getDocs(collection(db,"users"));const members=s.docs.map(d=>({id:d.id,...d.data()}));
    $("teamList").innerHTML="";
    if(!members.length){$("teamList").textContent="غړي نشته.";return}
    members.forEach(m=>{
      const el=document.createElement("div");el.className="member-card";
      const info=document.createElement("div"),name=document.createElement("strong"),email=document.createElement("div"),role=document.createElement("span");
      name.textContent=m.name||"کارن";email.className="muted small";email.textContent=m.email||"";role.className="pill";role.textContent=(m.role||"staff").toUpperCase();info.append(name,email);el.append(info,role);
      if(isOwner()&&m.id!==currentUser.uid){el.style.cursor="pointer";el.addEventListener("click",()=>{selectedMember=m;$("teamMemberName").textContent=m.email;$("teamRole").value=m.role==="admin"?"admin":"staff";$("teamDialog").showModal()})}
      $("teamList").append(el);
    });
  }catch(e){$("teamList").textContent="د ټیم معلومات نه لوډېږي: "+e.message}
}
$("saveRoleBtn").addEventListener("click",async e=>{
  e.preventDefault();if(!isOwner()||!selectedMember)return;
  try{await updateDoc(doc(db,"users",selectedMember.id),{role:$("teamRole").value});$("teamDialog").close();toast("رول بدل شو");await loadTeam()}
  catch(err){toast("رول نه بدلېږي: "+err.message)}
});
$("logoutBtn").addEventListener("click",()=>signOut(auth));
$("accountBtn").addEventListener("click",()=>switchTab("settings"));
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
