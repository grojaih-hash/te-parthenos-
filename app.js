const COPTIC_API_BASE_URL = "https://api.coptic.io/api";

async function fetchCopticDailyReadings() {
  try {
    const response = await fetch(${COPTIC_API_BASE_URL}/daily);
    if (!response.ok) {
      throw new Error('Network response was not ok');
    }
    const data = await response.json();
    console.log(data);
    return data;
  } catch (error) {
    console.error('Error fetching Coptic daily readings:', error);
  }
}
// Firebase modular SDK. Fill firebaseConfig from Firebase Console > Project settings.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, collection, doc, getDoc, getDocs, addDoc, setDoc, updateDoc, query, where, orderBy, limit, serverTimestamp, increment } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBL29DCCRxgLm7bMLD1VZ_wS5TqtPxPbA0",
  authDomain: "te-parthenos.firebaseapp.com",
  projectId: "te-parthenos",
  storageBucket: "te-parthenos.firebasestorage.app",
  messagingSenderId: "1057707115766",
  appId: "1:1057707115766:web:4a7f336bb48bc8117798d7",
  measurementId: "G-J29PB57KT3"
};
const fb=initializeApp(firebaseConfig), auth=getAuth(fb), db=getFirestore(fb);
const $=s=>document.querySelector(s), content=$("#pageContent");
let currentUser=null, role="viewer", scanner=null, currentPage="dashboard";
const roleNames={super_admin:"مدير عام",admin:"أدمن",attendance:"مسؤول حضور",teacher:"مدرس",viewer:"مشاهد"};
const allowed={
 dashboard:["super_admin","admin","attendance","teacher","viewer"],
 students:["super_admin","admin","teacher","viewer"],
 attendance:["super_admin","admin","attendance"],
 points:["super_admin","admin","teacher"],
 tasks:["super_admin","admin","teacher","viewer"],
 sessions:["super_admin","admin","teacher","viewer"],
 hymns:["super_admin","admin","teacher","viewer"]
};
function toast(s){const t=$("#toast");t.textContent=s;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),3000)}
function esc(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function can(page){return (allowed[page]||[]).includes(role)}
function btn(text,act,cls="secondary"){return `<button class="${cls}" data-act="${act}">${text}</button>`}
function field(label,name,type="text",required=true,extra=""){return `<label>${label}<input name="${name}" type="${type}" ${required?"required":""} ${extra}></label>`}
function selectField(label,name,opts,required=true){return `<label>${label}<select name="${name}" ${required?"required":""}>${opts.map(o=>`<option value="${esc(o[0])}">${esc(o[1])}</option>`).join("")}</select></label>`}
function page(title,html){$("#pageTitle").textContent=title;content.innerHTML=html}
async function getAll(col){const snap=await getDocs(collection(db,col));return snap.docs.map(d=>({id:d.id,...d.data()}))}
async function getStudentByQr(qr){const s=await getDocs(query(collection(db,"students"),where("qrToken","==",qr),limit(1)));return s.empty?null:{id:s.docs[0].id,...s.docs[0].data()}}
function nav(){document.querySelectorAll("#nav button").forEach(b=>{b.classList.toggle("active",b.dataset.page===currentPage);b.classList.toggle("hidden",!can(b.dataset.page))})}
async function render(p=currentPage){currentPage=p;nav();try{
 if(!can(p)){page("غير مسموح",'<div class="panel">ليس لديك صلاحية الوصول لهذه الصفحة.</div>');return}
 if(p==="dashboard")return await dashboard();
 if(p==="students")return await students();
 if(p==="attendance")return attendance();
 if(p==="points")return points();
 if(p==="tasks")return tasks();
 if(p==="sessions")return sessions();
 if(p==="hymns")return hymns();
 }catch(e){page("حدث خطأ",`<div class="panel error">${esc(e.message)}</div>`)}}
async function dashboard(){
 const [ss,att,ts,ses]=await Promise.all([getAll("students"),getAll("attendance"),getAll("tasks"),getAll("sessions")]);
 const today=new Date().toISOString().slice(0,10), present=att.filter(a=>a.date===today&&a.status==="present").length;
 page("الرئيسية",`<div class="cards">
 <div class="stat"><span class="symbol">♙</span><small>إجمالي الطلاب</small><strong>${ss.length}</strong></div>
 <div class="stat"><span class="symbol">◷</span><small>حضور اليوم</small><strong>${present}</strong></div>
 <div class="stat"><span class="symbol">☷</span><small>المهام والخدمات</small><strong>${ts.length}</strong></div>
 <div class="stat"><span class="symbol">♧</span><small>مواعيد التدريس</small><strong>${ses.length}</strong></div></div>
 <div class="panel"><h3>اختصارات</h3><div class="actions">${btn("إضافة طالب","go-students","primary")}${btn("تسجيل الحضور QR","go-attendance")}${btn("إضافة نقاط","go-points")}${btn("إضافة موعد تدريس","go-sessions")}</div></div>
 <div class="panel"><h3>تنبيه</h3><p class="muted">تأكد من إعداد Firebase Authentication وFirestore Rules قبل إدخال بيانات حقيقية. يُنصح باستخدام بيانات طلاب تجريبية أثناء الاختبار.</p></div>`);
}
async function students(){
 const arr=await getAll("students");
 page("الطلاب",`<div class="panel"><h3>إضافة طالب جديد</h3><form id="studentForm" class="form-grid">
 ${field("اسم الطالب","name")}${field("المرحلة / الصف","grade")}${field("رقم ولي الأمر","guardianPhone","tel",false)}${field("اسم ولي الأمر","guardianName","text",false)}${field("ملاحظات","notes","text",false)}
 <div class="full actions"><button class="primary">حفظ الطالب وإنشاء QR</button></div></form></div>
 <div class="panel"><div class="toolbar"><h3>قاعدة بيانات الطلاب (${arr.length})</h3><input id="studentSearch" placeholder="بحث بالاسم أو الصف"></div><div class="table-wrap"><table><thead><tr><th>الاسم</th><th>الصف</th><th>النقاط</th><th>QR token</th><th>إجراء</th></tr></thead><tbody id="studentRows">${arr.map(s=>studentRow(s)).join("")}</tbody></table></div></div>`);
 $("#studentForm").onsubmit=async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));d.points=0;d.qrToken=crypto.randomUUID();d.createdAt=serverTimestamp();await addDoc(collection(db,"students"),d);toast("تم حفظ الطالب");await students()};
 $("#studentSearch").oninput=()=>{const v=$("#studentSearch").value.toLowerCase();$("#studentRows").innerHTML=arr.filter(s=>(s.name||"").toLowerCase().includes(v)||(s.grade||"").toLowerCase().includes(v)).map(studentRow).join("")};
}
function studentRow(s){return `<tr><td>${esc(s.name)}</td><td>${esc(s.grade)}</td><td><b>${s.points||0}</b></td><td><code>${esc((s.qrToken||"").slice(0,12))}…</code></td><td>${btn("بروفايل","profile:"+s.id)}</td></tr>`}
function attendance(){page("تسجيل الحضور QR",`<div class="panel scanner"><h3>ماسح الحضور والانصراف</h3><p class="muted">امسح QR الطالب. يتسجل الحدث مع التاريخ والوقت ويمنع التكرار لنفس الطالب ونفس نوع الحدث في اليوم.</p>
${selectField("نوع التسجيل","eventType",[["present","حضور"],["leave","انصراف"]])}<div id="reader" class="scanbox"></div><div class="actions">${btn("بدء الكاميرا","startScan","primary")}${btn("إيقاف الكاميرا","stopScan")}</div><div id="scanResult" class="muted"></div></div>
<div class="panel"><h3>سجل الحضور التاريخي</h3><div class="row"><label>التاريخ<input id="historyDate" type="date" value="${new Date().toISOString().slice(0,10)}"></label>${btn("عرض السجل","loadHistory")}</div><div id="historyRows"></div></div>`)}
async function startScanner(mode){if(scanner){await scanner.stop().catch(()=>{});scanner.clear();scanner=null}scanner=new Html5Qrcode("reader");await scanner.start({facingMode:"environment"},{fps:10,qrbox:{width:230,height:230}},async text=>{await scanner.stop().catch(()=>{});scanner=null; if(mode==="attendance")await markAttendance(text);else await profileByQr(text)}).catch(e=>toast("تعذر تشغيل الكاميرا: "+e))}
async function markAttendance(token){const s=await getStudentByQr(token);if(!s){$("#scanResult").textContent="QR غير معروف";return}
 const type=$("#eventType")?.value||"present", date=new Date().toISOString().slice(0,10);
 const duplicate=await getDocs(query(collection(db,"attendance"),where("studentId","==",s.id),where("date","==",date),where("eventType","==",type),limit(1)));
 if(!duplicate.empty){$("#scanResult").textContent=`${s.name}: هذا التسجيل موجود بالفعل اليوم`;return}
 await addDoc(collection(db,"attendance"),{studentId:s.id,studentName:s.name,grade:s.grade||"",date,eventType:type,status:type==="present"?"present":"leave",timestamp:serverTimestamp(),adminUid:currentUser.uid});
 $("#scanResult").textContent=`تم تسجيل ${type==="present"?"حضور":"انصراف"} الطالب ${s.name}`;toast("تم التسجيل");}
async function loadHistory(){const date=$("#historyDate").value;const a=(await getAll("attendance")).filter(x=>x.date===date).sort((x,y)=>(x.timestamp?.seconds||0)-(y.timestamp?.seconds||0));$("#historyRows").innerHTML=`<div class="table-wrap"><table><thead><tr><th>الطالب</th><th>الصف</th><th>النوع</th><th>التاريخ</th><th>الوقت</th></tr></thead><tbody>${a.map(x=>`<tr><td>${esc(x.studentName)}</td><td>${esc(x.grade)}</td><td>${x.eventType==="present"?"حضور":"انصراف"}</td><td>${esc(x.date)}</td><td>${x.timestamp?.toDate?x.timestamp.toDate().toLocaleTimeString("ar-EG"):"—"}</td></tr>`).join("")}</tbody></table></div>`}
function points(){page("QR النقاط والبروفايل",`<div class="panel scanner"><h3>ماسح البروفايل والنقاط</h3><p class="muted">امسح كود الطالب لعرض ملفه وإضافة نقاط تراكمية.</p><div id="reader" class="scanbox"></div><div class="actions">${btn("بدء الكاميرا","startProfileScan","primary")}${btn("إيقاف الكاميرا","stopScan")}</div></div><div id="profileArea"></div>`)}
async function profileByQr(token){const s=await getStudentByQr(token);if(!s){$("#profileArea").innerHTML='<div class="panel error">QR غير معروف.</div>';return}showProfile(s)}
async function showProfile(s){$("#profileArea").innerHTML=`<div class="panel"><div class="profile"><div class="avatar">♙</div><div><h3>${esc(s.name)}</h3><div class="muted">${esc(s.grade||"—")} • مجموع النقاط: <b>${s.points||0}</b></div></div></div><form id="pointsForm" class="row">${field("عدد النقاط المضافة","points","number",true,'min="1" step="1"')}${field("سبب / خدمة","reason")}${btn("إضافة نقاط","submitPoints","primary")}</form><div id="pointHistory"></div></div>`;
 $("#pointsForm").onsubmit=async e=>{e.preventDefault();const fd=new FormData(e.target),n=Number(fd.get("points")),reason=fd.get("reason");if(!Number.isInteger(n)||n<=0)return toast("أدخل عدد نقاط صحيح");await updateDoc(doc(db,"students",s.id),{points:increment(n)});await addDoc(collection(db,"pointTransactions"),{studentId:s.id,studentName:s.name,points:n,reason,adminUid:currentUser.uid,timestamp:serverTimestamp()});s.points=(s.points||0)+n;toast("تمت إضافة النقاط");showProfile(s)};
 const hist=(await getAll("pointTransactions")).filter(x=>x.studentId===s.id).sort((a,b)=>(b.timestamp?.seconds||0)-(a.timestamp?.seconds||0)).slice(0,12);
 $("#pointHistory").innerHTML=`<h3>آخر المعاملات</h3><div class="list">${hist.map(h=>`<div class="list-item"><span>${esc(h.reason||"نقاط")}</span><b>+${h.points}</b></div>`).join("")||'<p class="muted">لا توجد معاملات بعد.</p>'}</div>`}
async function tasks(){const arr=await getAll("tasks");page("المهام والخدمات",`<div class="panel"><h3>إضافة مهمة / خدمة</h3><form id="taskForm" class="form-grid">${field("اسم المهمة","title")}${field("اسم الطالب / الخادم","assignee")}${field("تاريخ الخدمة","date","date")}${selectField("الحالة","status",[["assigned","مُسندة"],["done","تمت"],["pending","معلقة"]])}${field("تفاصيل","details","text",false)}<div class="full actions"><button class="primary">حفظ المهمة</button></div></form></div><div class="panel"><h3>جدول توزيع المهام</h3><div class="table-wrap"><table><thead><tr><th>المهمة</th><th>المسؤول</th><th>التاريخ</th><th>الحالة</th></tr></thead><tbody>${arr.map(x=>`<tr><td>${esc(x.title)}</td><td>${esc(x.assignee)}</td><td>${esc(x.date)}</td><td>${esc(x.status==="done"?"تمت":x.status==="pending"?"معلقة":"مُسندة")}</td></tr>`).join("")}</tbody></table></div></div>`);
 $("#taskForm").onsubmit=async e=>{e.preventDefault();await addDoc(collection(db,"tasks"),{...Object.fromEntries(new FormData(e.target)),createdAt:serverTimestamp()});toast("تمت إضافة المهمة");tasks()}}
async function sessions(){const arr=await getAll("sessions");page("مواعيد التدريس",`<div class="panel"><h3>إضافة موعد تدريس</h3><form id="sessionForm" class="form-grid">${field("عنوان الدرس","title")}${field("الصف","grade")}${field("التاريخ","date","date")}${field("الوقت","time","time")}${field("المكان","location","text",false)}<div class="full">${field("ملاحظات","notes","text",false)}</div><div class="full actions"><button class="primary">حفظ الموعد</button></div></form></div><div class="panel"><h3>جدول مواعيد التدريس</h3><div class="list">${arr.sort((a,b)=>(a.date||"").localeCompare(b.date||"")).map(x=>`<div class="list-item"><div><b>${esc(x.title)}</b><div class="muted">${esc(x.grade)} • ${esc(x.date)} ${esc(x.time)} • ${esc(x.location||"")}</div></div>${btn("تفعيل تنبيه","notify:"+x.id)}</div>`).join("")}</div></div>`);
 $("#sessionForm").onsubmit=async e=>{e.preventDefault();await addDoc(collection(db,"sessions"),{...Object.fromEntries(new FormData(e.target)),createdAt:serverTimestamp()});toast("تم حفظ الموعد");sessions()}}
async function hymns(){const arr=await getAll("hymns");page("مكتبة الألحان",`<div class="panel"><h3>إضافة عنصر للمكتبة</h3><form id="hymnForm" class="form-grid">${field("اسم اللحن / المحتوى","title")}${field("التصنيف (قداس/صوم/أعياد...)","category")}${field("رابط ملف صوتي أو فيديو","url","url")}${field("وصف","description","text",false)}<div class="full actions"><button class="primary">إضافة للمكتبة</button></div></form><p class="muted">أضف روابط تملك حق مشاركتها أو ملفات الخدمة المعتمدة.</p></div><div class="panel"><h3>المكتبة الرقمية</h3><div class="list">${arr.map(x=>`<div class="list-item"><div><b>${esc(x.title)}</b><div class="muted">${esc(x.category||"غير مصنف")} • ${esc(x.description||"")}</div></div><a target="_blank" rel="noopener" href="${esc(x.url)}">فتح المحتوى ↗</a></div>`).join("")||'<p class="muted">المكتبة فارغة.</p>'}</div></div>`);
 $("#hymnForm").onsubmit=async e=>{e.preventDefault();await addDoc(collection(db,"hymns"),{...Object.fromEntries(new FormData(e.target)),createdAt:serverTimestamp()});toast("تمت إضافة المحتوى");hymns()}}
$("#loginForm").onsubmit=async e=>{e.preventDefault();$("#loginError").textContent="";try{await signInWithEmailAndPassword(auth,$("#email").value,$("#password").value)}catch(err){$("#loginError").textContent="تعذر تسجيل الدخول. تحقق من البيانات وتفعيل المستخدم في Firebase."}};
onAuthStateChanged(auth,async user=>{currentUser=user;if(!user){$("#loginView").classList.remove("hidden");$("#appView").classList.add("hidden");return}
 try{const us=await getDoc(doc(db,"users",user.uid));if(!us.exists())throw new Error("لم يتم تعيين صلاحية لهذا الحساب.");role=us.data().role||"viewer";
console.log(role);
$("#userEmail").textContent=user.email;$("#userRole").textContent=roleNames[role]||role;$("#loginView").classList.add("hidden");$("#appView").classList.remove("hidden");await render("dashboard")}catch(e){$("#loginError").textContent=e.message;await signOut(auth)}});
$("#nav").onclick=e=>{const b=e.target.closest("button[data-page]");if(b)render(b.dataset.page)};
$("#logoutBtn").onclick=()=>signOut(auth);
content.onclick=async e=>{const b=e.target.closest("[data-act]");if(!b)return;const a=b.dataset.act;
 if(a.startsWith("go-"))return render(a.slice(3));
 if(a==="startScan")return startScanner("attendance");
 if(a==="startProfileScan")return startScanner("profile");
 if(a==="stopScan"){if(scanner){await scanner.stop().catch(()=>{});scanner.clear();scanner=null}return}
 if(a==="loadHistory")return loadHistory();
 if(a.startsWith("profile:")){const s=await getDoc(doc(db,"students",a.slice(8)));if(s.exists())return showProfile({id:s.id,...s.data()})}
 if(a.startsWith("notify:")){const s=(await getAll("sessions")).find(x=>x.id===a.slice(7));if(!s)return; if(!("Notification"in window))return toast("المتصفح لا يدعم التنبيهات");const perm=await Notification.requestPermission();if(perm!=="granted")return toast("لم يتم السماح بالتنبيهات");const when=new Date(`${s.date}T${s.time}`);const delay=when.getTime()-Date.now()-15*60*1000;if(delay<=0)return toast("موعد الدرس قريب أو مرّ بالفعل");toast("تم تفعيل تنبيه قبل الموعد بـ15 دقيقة (طالما الصفحة مفتوحة)");setTimeout(()=>new Notification("تذكير بموعد التدريس",{body:`${s.title} • ${s.grade} • ${s.time}`} ),delay)}
};
async function displayCopticReadings() { const readings = await fetchCopticDailyReadings(); if (readings) { const container = document.getElementById('coptic-readings-tab'); if (container) { container.innerHTML =  <h3>قراءات اليوم</h3> <p>السنكسار: ${readings.synaxarium || 'غير متاح'}</p> ; } } } document.addEventListener('DOMContentLoaded', displayCopticReadings);
