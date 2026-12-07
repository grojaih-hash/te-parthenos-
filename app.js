// Firebase modular SDK. Fill firebaseConfig from Firebase Console > Project settings.
import { initializeApp,deleteApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut, createUserWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, collection, doc, getDoc, getDocs, addDoc, setDoc, updateDoc, query, where, orderBy, limit, serverTimestamp, increment } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const COPTIC_API_BASE_URL = "https://api.coptic.io/api";

async function fetchCopticDailyReadings() {
  try {
    const response = await fetch(`${COPTIC_API_BASE_URL}/daily`);
    if (!response.ok) {
      throw new Error('Network response was not ok');
    }
    return await response.json();
  } catch (error) {
    console.error('Error fetching Coptic daily readings:', error);
    return null;
  }
}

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
 students:["super_admin","admin","teacher"],
 attendance:["super_admin","admin","attendance"],
 points:["super_admin","admin","teacher"],
 tasks:["super_admin","admin","teacher","viewer"],
 sessions:["super_admin","admin","teacher","viewer"],
 hymns:["super_admin","admin","teacher","viewer"],
readings:["super_admin","admin","teacher","viewer"]
};
function toast(s){const t=$("#toast");t.textContent=s;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),3000)}
function esc(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
// تاريخ اليوم بالتوقيت المحلي (بدل UTC عشان ما يتسجلش اليوم الغلط بعد منتصف الليل)
function today(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`}
// يسمح بروابط http/https فقط (منع javascript: وغيرها)
function safeUrl(u){try{const x=new URL(u);return ["http:","https:"].includes(x.protocol)?x.href:"#"}catch{return "#"}}
function can(page){return (allowed[page]||[]).includes(role)}
function btn(text,act,cls="secondary"){return `<button class="${cls}" data-act="${act}">${text}</button>`}
function field(label,name,type="text",required=true,extra=""){return `<label>${label}<input name="${name}" type="${type}" ${required?"required":""} ${extra}></label>`}
function selectField(label,name,opts,required=true){return `<label>${label}<select name="${name}" ${required?"required":""}>${opts.map(o=>`<option value="${esc(o[0])}">${esc(o[1])}</option>`).join("")}</select></label>`}
function page(title,html){$("#pageTitle").textContent=title;content.innerHTML=html}
async function getAll(col){const snap=await getDocs(collection(db,col));return snap.docs.map(d=>({id:d.id,...d.data()}))}
async function getWhere(col,field,value){const snap=await getDocs(query(collection(db,col),where(field,"==",value)));return snap.docs.map(d=>({id:d.id,...d.data()}))}
async function getStudentByQr(qr){const s=await getDocs(query(collection(db,"students"),where("qrToken","==",qr),limit(1)));return s.empty?null:{id:s.docs[0].id,...s.docs[0].data()}}
function nav(){document.querySelectorAll("#nav button").forEach(b=>{b.classList.toggle("active",b.dataset.page===currentPage);b.classList.toggle("hidden",!can(b.dataset.page))})}
async function stopScanner(){if(scanner){const s=scanner;scanner=null;await s.stop().catch(()=>{});try{s.clear()}catch{}}}
async function render(p=currentPage){currentPage=p;nav();await stopScanner();try{
 if(!can(p)){page("غير مسموح",'<div class="panel">ليس لديك صلاحية الوصول لهذه الصفحة.</div>');return}
 if(p==="dashboard")return await dashboard();
 if(p==="students")return await students();
 if(p==="attendance")return attendance();
 if(p==="points")return points();
 if(p==="tasks")return await tasks();
 if(p==="sessions")return await sessions();
 if(p==="hymns")return await hymns();
if(p==="readings")return await readings();
 }catch(e){page("حدث خطأ",`<div class="panel error">${esc(e.message)}</div>`)}}
async function dashboard(){
 const [ss,att,ts,ses]=await Promise.all([getAll("students"),getWhere("attendance","date",today()),getAll("tasks"),getAll("sessions")]);
 const present=att.filter(a=>a.status==="present").length;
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
 <div class="panel"><div class="toolbar"><h3>قاعدة بيانات الطلاب (${arr.length})</h3><input id="studentSearch" placeholder="بحث بالاسم أو الصف"></div><div class="table-wrap"><table><thead><tr><th>الاسم</th><th>الصف</th><th>النقاط</th><th>QR token</th><th>إجراء</th></tr></thead><tbody id="studentRows">${arr.map(s=>studentRow(s)).join("")}</tbody></table></div></div>
 <div id="profileArea"></div>`);
 $("#studentForm").onsubmit=async e=>{e.preventDefault();try{const d=Object.fromEntries(new FormData(e.target));d.points=0;d.qrToken=crypto.randomUUID();d.createdAt=serverTimestamp();const ref=await addDoc(collection(db,"students"),d);let acc=null;try{acc=await createStudentAccount(ref.id);await updateDoc(doc(db,"students",ref.id),{loginEmail:acc.email})}catch(e2){toast("تم حفظ الطالب لكن تعذر إنشاء الحساب: "+e2.message)}await students();if(acc){const box=$("#profileArea");if(box)box.innerHTML='<div class="panel"><h3>بيانات دخول الطالب</h3><p>البريد: <b dir="ltr">'+esc(acc.email)+'</b></p><p>كلمة المرور: <b dir="ltr">'+esc(acc.password)+'</b></p><p class="muted">سجّل البيانات دي دلوقتي، كلمة المرور مش هتظهر تاني.</p></div>'}else{toast("تم حفظ الطالب")}}catch(err){toast("تعذر حفظ الطالب: "+err.message)}};
 $("#studentSearch").oninput=()=>{const v=$("#studentSearch").value.toLowerCase();$("#studentRows").innerHTML=arr.filter(s=>(s.name||"").toLowerCase().includes(v)||(s.grade||"").toLowerCase().includes(v)).map(s=>studentRow(s)).join("")};
}
function studentRow(s){return `<tr><td>${esc(s.name)}</td><td>${esc(s.grade)}</td><td><b>${s.points||0}</b></td><td><code>${esc((s.qrToken||"").slice(0,12))}…</code></td><td>${btn("بروفايل","profile:"+s.id)}</td></tr>`}
function attendance(){page("تسجيل الحضور QR",`<div class="panel scanner"><h3>ماسح الحضور والانصراف</h3><p class="muted">امسح QR الطالب. يتسجل الحدث مع التاريخ والوقت ويمنع التكرار لنفس الطالب ونفس نوع الحدث في اليوم.</p>
${selectField("نوع التسجيل","eventType",[["present","حضور"],["leave","انصراف"]])}<div id="reader" class="scanbox"></div><div class="actions">${btn("بدء الكاميرا","startScan","primary")}${btn("إيقاف الكاميرا","stopScan")}</div><div id="scanResult" class="muted"></div></div>
<div class="panel"><h3>سجل الحضور التاريخي</h3><div class="row"><label>التاريخ<input id="historyDate" type="date" value="${today()}"></label>${btn("عرض السجل","loadHistory")}</div><div id="historyRows"></div></div>`)}
async function startScanner(mode){
 await stopScanner();
 if(!$("#reader"))return;
 const sc=new Html5Qrcode("reader");scanner=sc;let handled=false;
 try{
  await sc.start({facingMode:"environment"},{fps:10,qrbox:{width:230,height:230}},async text=>{
   if(handled)return;handled=true;
   await stopScanner();
   try{if(mode==="attendance")await markAttendance(text);else await profileByQr(text)}catch(e){toast("حدث خطأ: "+e.message)}
  });
 }catch(e){if(scanner===sc)scanner=null;toast("تعذر تشغيل الكاميرا: "+e)}
}
async function markAttendance(token){const s=await getStudentByQr(token);if(!s){$("#scanResult").textContent="QR غير معروف";return}
 const type=$("#eventType")?.value||"present", date=today();
 const duplicate=await getDocs(query(collection(db,"attendance"),where("studentId","==",s.id),where("date","==",date),where("eventType","==",type),limit(1)));
 if(!duplicate.empty){$("#scanResult").textContent=`${s.name}: هذا التسجيل موجود بالفعل اليوم`;return}
 await addDoc(collection(db,"attendance"),{studentId:s.id,studentName:s.name,grade:s.grade||"",date,eventType:type,status:type==="present"?"present":"leave",timestamp:serverTimestamp(),adminUid:currentUser.uid});
 $("#scanResult").textContent=`تم تسجيل ${type==="present"?"حضور":"انصراف"} الطالب ${s.name}`;toast("تم التسجيل");}
async function loadHistory(){const date=$("#historyDate").value;const a=(await getWhere("attendance","date",date)).sort((x,y)=>(x.timestamp?.seconds||0)-(y.timestamp?.seconds||0));$("#historyRows").innerHTML=`<div class="table-wrap"><table><thead><tr><th>الطالب</th><th>الصف</th><th>النوع</th><th>التاريخ</th><th>الوقت</th></tr></thead><tbody>${a.map(x=>`<tr><td>${esc(x.studentName)}</td><td>${esc(x.grade)}</td><td>${x.eventType==="present"?"حضور":"انصراف"}</td><td>${esc(x.date)}</td><td>${x.timestamp?.toDate?x.timestamp.toDate().toLocaleTimeString("ar-EG"):"—"}</td></tr>`).join("")}</tbody></table></div>`}
function points(){page("QR النقاط والبروفايل",`<div class="panel scanner"><h3>ماسح البروفايل والنقاط</h3><p class="muted">امسح كود الطالب لعرض ملفه وإضافة نقاط تراكمية.</p><div id="reader" class="scanbox"></div><div class="actions">${btn("بدء الكاميرا","startProfileScan","primary")}${btn("إيقاف الكاميرا","stopScan")}</div></div><div id="profileArea"></div>`)}
async function profileByQr(token){const s=await getStudentByQr(token);if(!s){$("#profileArea").innerHTML='<div class="panel error">QR غير معروف.</div>';return}await showProfile(s)}
async function showProfile(s){
 const canAddPoints=can("points");
 const area=$("#profileArea");if(!area)return;
 area.innerHTML=`<div class="panel"><div class="profile"><div class="avatar">♙</div><div><h3>${esc(s.name)}</h3><div class="muted">${esc(s.grade||"—")} • مجموع النقاط: <b>${s.points||0}</b></div></div></div>${canAddPoints?`<form id="pointsForm" class="row">${field("عدد النقاط المضافة","points","number",true,'min="1" step="1"')}${field("سبب / خدمة","reason")}${btn("إضافة نقاط","submitPoints","primary")}</form>`:""}<div id="pointHistory"></div></div>`;
 area.scrollIntoView({behavior:"smooth",block:"start"});
 if(canAddPoints){
  $("#pointsForm").onsubmit=async e=>{e.preventDefault();try{const fd=new FormData(e.target),n=Number(fd.get("points")),reason=fd.get("reason");if(!Number.isInteger(n)||n<=0)return toast("أدخل عدد نقاط صحيح");await updateDoc(doc(db,"students",s.id),{points:increment(n)});await addDoc(collection(db,"pointTransactions"),{studentId:s.id,studentName:s.name,points:n,reason,adminUid:currentUser.uid,timestamp:serverTimestamp()});s.points=(s.points||0)+n;toast("تمت إضافة النقاط");await showProfile(s)}catch(err){toast("تعذر إضافة النقاط: "+err.message)}};
 }
 const hist=(await getWhere("pointTransactions","studentId",s.id)).sort((a,b)=>(b.timestamp?.seconds||0)-(a.timestamp?.seconds||0)).slice(0,12);
 const ph=$("#pointHistory");if(ph)ph.innerHTML=`<h3>آخر المعاملات</h3><div class="list">${hist.map(h=>`<div class="list-item"><span>${esc(h.reason||"نقاط")}</span><b>+${esc(h.points)}</b></div>`).join("")||'<p class="muted">لا توجد معاملات بعد.</p>'}</div>`}
async function tasks(){const arr=await getAll("tasks");page("المهام والخدمات",`<div class="panel"><h3>إضافة مهمة / خدمة</h3><form id="taskForm" class="form-grid">${field("اسم المهمة","title")}${field("اسم الطالب / الخادم","assignee")}${field("تاريخ الخدمة","date","date")}${selectField("الحالة","status",[["assigned","مُسندة"],["done","تمت"],["pending","معلقة"]])}${field("تفاصيل","details","text",false)}<div class="full actions"><button class="primary">حفظ المهمة</button></div></form></div><div class="panel"><h3>جدول توزيع المهام</h3><div class="table-wrap"><table><thead><tr><th>المهمة</th><th>المسؤول</th><th>التاريخ</th><th>الحالة</th></tr></thead><tbody>${arr.map(x=>`<tr><td>${esc(x.title)}</td><td>${esc(x.assignee)}</td><td>${esc(x.date)}</td><td>${esc(x.status==="done"?"تمت":x.status==="pending"?"معلقة":"مُسندة")}</td></tr>`).join("")}</tbody></table></div></div>`);
 $("#taskForm").onsubmit=async e=>{e.preventDefault();try{await addDoc(collection(db,"tasks"),{...Object.fromEntries(new FormData(e.target)),createdAt:serverTimestamp()});toast("تمت إضافة المهمة");await tasks()}catch(err){toast("تعذر حفظ المهمة: "+err.message)}}}
async function sessions(){const arr=await getAll("sessions");page("مواعيد التدريس",`<div class="panel"><h3>إضافة موعد تدريس</h3><form id="sessionForm" class="form-grid">${field("عنوان الدرس","title")}${field("الصف","grade")}${field("التاريخ","date","date")}${field("الوقت","time","time")}${field("المكان","location","text",false)}<div class="full">${field("ملاحظات","notes","text",false)}</div><div class="full actions"><button class="primary">حفظ الموعد</button></div></form></div><div class="panel"><h3>جدول مواعيد التدريس</h3><div class="list">${arr.sort((a,b)=>(a.date||"").localeCompare(b.date||"")).map(x=>`<div class="list-item"><div><b>${esc(x.title)}</b><div class="muted">${esc(x.grade)} • ${esc(x.date)} ${esc(x.time)} • ${esc(x.location||"")}</div></div>${btn("تفعيل تنبيه","notify:"+x.id)}</div>`).join("")}</div></div>`);
 $("#sessionForm").onsubmit=async e=>{e.preventDefault();try{await addDoc(collection(db,"sessions"),{...Object.fromEntries(new FormData(e.target)),createdAt:serverTimestamp()});toast("تم حفظ الموعد");await sessions()}catch(err){toast("تعذر حفظ الموعد: "+err.message)}}}
async function hymns(){const arr=await getAll("hymns");page("مكتبة الألحان",`<div class="panel"><h3>إضافة عنصر للمكتبة</h3><form id="hymnForm" class="form-grid">${field("اسم اللحن / المحتوى","title")}${field("التصنيف (قداس/صوم/أعياد...)","category")}${field("رابط ملف صوتي أو فيديو","url","url")}${field("وصف","description","text",false)}<div class="full actions"><button class="primary">إضافة للمكتبة</button></div></form><p class="muted">أضف روابط تملك حق مشاركتها أو ملفات الخدمة المعتمدة.</p></div><div class="panel"><h3>المكتبة الرقمية</h3><div class="list">${arr.map(x=>`<div class="list-item"><div><b>${esc(x.title)}</b><div class="muted">${esc(x.category||"غير مصنف")} • ${esc(x.description||"")}</div></div><a target="_blank" rel="noopener noreferrer" href="${esc(safeUrl(x.url))}">فتح المحتوى ↗</a></div>`).join("")||'<p class="muted">المكتبة فارغة.</p>'}</div></div>`);
 $("#hymnForm").onsubmit=async e=>{e.preventDefault();try{await addDoc(collection(db,"hymns"),{...Object.fromEntries(new FormData(e.target)),createdAt:serverTimestamp()});toast("تمت إضافة المحتوى");await hymns()}catch(err){toast("تعذر إضافة المحتوى: "+err.message)}}}
$("#loginForm").onsubmit=async e=>{e.preventDefault();$("#loginError").textContent="";try{await signInWithEmailAndPassword(auth,$("#email").value.trim(),$("#password").value)}catch(err){$("#loginError").textContent="تعذر تسجيل الدخول. تحقق من البيانات وتفعيل المستخدم في Firebase."}};
onAuthStateChanged(auth,async user=>{currentUser=user;if(!user){role="viewer";await stopScanner();content.innerHTML="";$("#loginView").classList.remove("hidden");$("#appView").classList.add("hidden");return}
 try{const us=await getDoc(doc(db,"users",user.uid));if(!us.exists())throw new Error("لم يتم تعيين صلاحية لهذا الحساب.");role=us.data().role||"viewer";
$("#userEmail").textContent=user.email;$("#userRole").textContent=roleNames[role]||role;$("#loginView").classList.add("hidden");$("#appView").classList.remove("hidden");await render("dashboard")}catch(e){$("#loginError").textContent=e.message;await signOut(auth)}});
$("#nav").onclick=e=>{const b=e.target.closest("button[data-page]");if(b)render(b.dataset.page)};
$("#logoutBtn").onclick=()=>signOut(auth);
content.onclick=async e=>{const b=e.target.closest("[data-act]");if(!b)return;const a=b.dataset.act;
 try{
 if(a.startsWith("go-"))return render(a.slice(3));
 if(a==="startScan")return startScanner("attendance");
 if(a==="startProfileScan")return startScanner("profile");
 if(a==="stopScan")return stopScanner();
 if(a==="loadHistory")return loadHistory();
 if(a.startsWith("profile:")){const s=await getDoc(doc(db,"students",a.slice(8)));if(s.exists())return showProfile({id:s.id,...s.data()})}
 if(a.startsWith("notify:")){
  const s=(await getAll("sessions")).find(x=>x.id===a.slice(7));if(!s)return;
  if(!("Notification" in window))return toast("المتصفح لا يدعم التنبيهات");
  const perm=await Notification.requestPermission();if(perm!=="granted")return toast("لم يتم السماح بالتنبيهات");
  const when=new Date(`${s.date}T${s.time}`);if(isNaN(when.getTime()))return toast("تاريخ أو وقت الموعد غير صالح");
  const delay=when.getTime()-Date.now()-15*60*1000;
  if(delay<=0)return toast("موعد الدرس قريب أو مرّ بالفعل");
  if(delay>2147483647)return toast("الموعد بعيد جدًا لتفعيل تنبيه الآن (أكثر من 24 يومًا)");
  toast("تم تفعيل تنبيه قبل الموعد بـ15 دقيقة (طالما الصفحة مفتوحة)");
  setTimeout(()=>new Notification("تذكير بموعد التدريس",{body:`${s.title} • ${s.grade} • ${s.time}`}),delay)
 }
 }catch(err){toast("حدث خطأ: "+err.message)}
};

const BOOKS_AR = {
  "Genesis":"التكوين","Exodus":"الخروج","Leviticus":"اللاويين","Numbers":"العدد","Deuteronomy":"التثنية",
  "Joshua":"يشوع","Judges":"القضاة","Ruth":"راعوث","1 Samuel":"صموئيل الأول","2 Samuel":"صموئيل الثاني",
  "1 Kings":"الملوك الأول","2 Kings":"الملوك الثاني","Job":"أيوب","Psalms":"المزامير","Proverbs":"الأمثال",
  "Ecclesiastes":"الجامعة","Song of Songs":"نشيد الأنشاد","Isaiah":"إشعياء","Jeremiah":"إرميا",
  "Ezekiel":"حزقيال","Daniel":"دانيال","Hosea":"هوشع","Joel":"يوئيل","Amos":"عاموس","Micah":"ميخا",
  "Jonah":"يونان","Zechariah":"زكريا","Malachi":"ملاخي","Matthew":"متى","Mark":"مرقس","Luke":"لوقا",
  "John":"يوحنا","Acts":"أعمال الرسل","Romans":"رومية","1 Corinthians":"كورنثوس الأولى",
  "2 Corinthians":"كورنثوس الثانية","Galatians":"غلاطية","Ephesians":"أفسس","Philippians":"فيلبي",
  "Colossians":"كولوسي","1 Thessalonians":"تسالونيكي الأولى","2 Thessalonians":"تسالونيكي الثانية",
  "1 Timothy":"تيموثاوس الأولى","2 Timothy":"تيموثاوس الثانية","Titus":"تيطس","Philemon":"فليمون",
  "Hebrews":"العبرانيين","James":"يعقوب","1 Peter":"بطرس الأولى","2 Peter":"بطرس الثانية",
  "1 John":"يوحنا الأولى","2 John":"يوحنا الثانية","3 John":"يوحنا الثالثة","Jude":"يهوذا","Revelation":"الرؤيا"
};
const SEASONS_AR = {
  "Nativity Fast":"صوم الميلاد","Advent Fast":"صوم الميلاد","Nativity":"الميلاد","Theophany":"الغطاس",
  "Great Lent":"الصوم الكبير","Holy Week":"أسبوع الآلام","Pentecost":"الخمسين المقدسة","Apostles Fast":"صوم الرسل",
  "Fast of the Apostles":"صوم الرسل","Fast of the Virgin":"صوم العذراء","Nineveh Fast":"صوم نينوى",
  "Annunciation":"البشارة","Resurrection":"القيامة","Ordinary":"أيام السنة","Annual":"السنة"
};
const MONTHS_AR = {
  "Tout":"توت","Baba":"بابة","Hator":"هاتور","Kiahk":"كيهك","Toba":"طوبة","Amshir":"أمشير",
  "Baramhat":"برمهات","Baramouda":"برمودة","Bashans":"بشنس","Paona":"بؤونة","Epep":"أبيب","Mesori":"مسرى","Nasie":"النسيء"
};
const ORD_AR = {"First":"الأول","Second":"الثاني","Third":"الثالث","Fourth":"الرابع","Fifth":"الخامس","Sixth":"السادس","Seventh":"السابع"};
const DAYS_AR = {"Sunday":"الأحد","Monday":"الاثنين","Tuesday":"الثلاثاء","Wednesday":"الأربعاء","Thursday":"الخميس","Friday":"الجمعة","Saturday":"السبت"};
const WEEKDAYS_AR = ["الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"];
function trRef(s){
  if(!s) return s;
  return String(s).split(";").map(function(part){
    part = part.trim();
    const m = part.match(/^((?:\d\s)?[A-Za-z ]+?)\s+(\d.*)$/);
    if(!m) return part;
    return (BOOKS_AR[m[1].trim()] || m[1]) + " " + m[2];
  }).join(" ; ");
}
function trSeason(s){
  if(!s) return s;
  return SEASONS_AR[s] || s;
}
function trSeasonDay(s){
  if(!s) return s;
  const m = String(s).match(/^(\w+)\s+(\w+)\s+of\s+(\w+)$/);
  if(m && ORD_AR[m[1]] && DAYS_AR[m[2]]) return DAYS_AR[m[2]] + " " + ORD_AR[m[1]] + " من شهر " + (MONTHS_AR[m[3]] || m[3]);
  return s;
}
function isoDate(dt){
  return dt.getFullYear() + "-" + String(dt.getMonth()+1).padStart(2,"0") + "-" + String(dt.getDate()).padStart(2,"0");
}
async function loadReadingsFor(iso){
  const box = $("#readingsBox");
  box.textContent = "جاري التحميل...";
  try{
    const r = await fetch("https://api.coptic.io/api/readings/" + iso);
    if(!r.ok) throw new Error("تعذر جلب القراءات");
    const d = await r.json();
    box.innerHTML = "";
    const ref = d.reference || {};
    function addRow(label, value){
      if(!value) return;
      const item = document.createElement("div");
      item.className = "list-item";
      const b = document.createElement("b");
      b.textContent = label;
      const s = document.createElement("span");
      s.textContent = value;
      item.appendChild(b);
      item.appendChild(s);
      box.appendChild(item);
    }
    addRow("الموسم", trSeason(d.season));
    addRow("اليوم", trSeasonDay(d.seasonDay));
    addRow("البولس", trRef(ref.Pauline));
    addRow("الكاثوليكون", trRef(ref.Catholic));
    addRow("الإبركسيس", trRef(ref.Acts));
    addRow("مزمور باكر", trRef(ref.MPsalm));
    addRow("إنجيل باكر", trRef(ref.MGospel));
    addRow("مزمور القداس", trRef(ref.LPsalm));
    addRow("إنجيل القداس", trRef(ref.LGospel));
    addRow("مزمور العشية", trRef(ref.VPsalm));
    addRow("إنجيل العشية", trRef(ref.VGospel));
    (d.celebrations || []).forEach(function(c){
      if(c.type === "fast") addRow("الصوم", trSeason(c.name));
    });
    const syn = d.synaxarium || [];
    try{
      const sr = await fetch("https://api.coptic.io/api/synaxarium/" + iso + "?lang=ar");
      if(sr.ok){
        const sd = await sr.json();
        const list = Array.isArray(sd) ? sd : (sd.synaxarium || sd.saints || []);
        list.forEach(function(x){ addRow("السنكسار", x.name || x.title); });
      } else {
        syn.forEach(function(x){ addRow("السنكسار", x.name); });
      }
    }catch(e2){
      syn.forEach(function(x){ addRow("السنكسار", x.name); });
    }
  }catch(err){
    box.textContent = "حدث خطأ: " + err.message;
  }
}
async function readings(){
  page("القراءات اليومية", '<div class="panel"><h3>اختر اليوم</h3><div id="daysBar" class="actions"></div></div><div class="panel"><h3 id="readingsTitle">قراءات اليوم</h3><div id="readingsBox" class="muted">جاري التحميل...</div></div><div class="panel"><h3>الألحان</h3><div id="tasbehaBox" class="muted">جاري التحميل...</div></div>');
  const bar = $("#daysBar");
  const start = new Date();
  for(let i = 0; i < 21; i++){
    const dt = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    const iso = isoDate(dt);
    const b = document.createElement("button");
    b.className = i === 0 ? "primary" : "secondary";
    b.textContent = WEEKDAYS_AR[dt.getDay()] + " " + dt.getDate() + "/" + (dt.getMonth()+1);
    b.onclick = function(){
      bar.querySelectorAll("button").forEach(function(x){ x.className = "secondary"; });
      b.className = "primary";
      $("#readingsTitle").textContent = i === 0 ? "قراءات اليوم" : "قراءات " + b.textContent;
      loadReadingsFor(iso);
loadTasbeha(iso);
    };
    bar.appendChild(b);
  }
  loadReadingsFor(isoDate(start));
loadTasbeha(isoDate(start));

}

async function loadTasbeha(iso){
  const box = $("#tasbehaBox");
  if(!box) return;
  box.textContent = "جاري التحميل...";
  try{
    const r = await fetch("https://api.coptic.io/api/tasbeha?lang=ar&date=" + iso);
    if(!r.ok) throw new Error("تعذر جلب الألحان");
    const d = await r.json();
    box.innerHTML = "";
    function addLine(label, value){
      if(!value) return;
      const item = document.createElement("div");
      item.className = "list-item";
      const b = document.createElement("b");
      b.textContent = label;
      const s = document.createElement("span");
      s.textContent = value;
      item.appendChild(b);
      item.appendChild(s);
      box.appendChild(item);
    }
    addLine("التسبحة", d.name);
    addLine("الوصف", d.description);
    const tunes = {adam:"آدم", batos:"باطوس"};
    addLine("لحن اليوم", tunes[d.dayTune] || d.dayTune);
    (d.sections || []).forEach(function(sec){
      const wrap = document.createElement("details");
      wrap.className = "list-item";
      const head = document.createElement("summary");
      head.textContent = sec.title || "";
      head.style.cursor = "pointer";
      head.style.fontWeight = "bold";
      wrap.appendChild(head);
      const lines = Array.isArray(sec.content) ? sec.content : [sec.content || ""];
      lines.forEach(function(line){
        const p = document.createElement("div");
        p.textContent = line;
        p.style.margin = "4px 0";
        wrap.appendChild(p);
      });
      box.appendChild(wrap);
    });
  }catch(err){
    box.textContent = "حدث خطأ: " + err.message;
  }
}

async function createStudentAccount(studentId){
  const app2 = initializeApp(firebaseConfig, "second" + Date.now());
  const auth2 = getAuth(app2);
  const email = "s" + studentId.slice(0,8).toLowerCase() + "@teparthenos.app";
  const chars = "abcdefghjkmnpqrstuvwxyz23456789";
  let pass = "";
  const arr = crypto.getRandomValues(new Uint32Array(8));
  arr.forEach(function(n){ pass += chars[n % chars.length]; });
  const cred = await createUserWithEmailAndPassword(auth2, email, pass);
  await setDoc(doc(db, "users", cred.user.uid), {role:"viewer", email:email, studentId:studentId});
  await signOut(auth2);
  await deleteApp(app2);
  return {email:email, password:pass};
}
