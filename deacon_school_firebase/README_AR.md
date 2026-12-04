# تطبيق إدارة مدرسة الشمامسة (Firebase)

## محتويات المشروع
- `index.html`: واجهة عربية RTL وتسجيل دخول.
- `style.css`: التصميم responsive.
- `app.js`: Firebase Authentication + Firestore، الطلاب، QR attendance/profile، النقاط، المهام، مواعيد التدريس، مكتبة الألحان.
- `firestore.rules`: قواعد Firestore مبدئية للصلاحيات.

## إعداد Firebase
1. أنشئ مشروع Firebase من https://console.firebase.google.com/
2. فعّل Authentication > Sign-in method > Email/Password.
3. أنشئ Firestore Database.
4. انسخ بيانات تطبيق Web من Project settings وأدخلها مكان القيم `YOUR_*` في `app.js`.
5. انشر قواعد `firestore.rules` من Firestore > Rules.
6. أنشئ حسابات الأدمن من Authentication > Users.
7. في Firestore، أنشئ collection باسم `users`، ولكل حساب أنشئ document ID يساوي UID الخاص به، وأضف حقل `role`:
   - `super_admin`
   - `admin`
   - `attendance`
   - `teacher`
   - `viewer`
   يتم تعيين الدور يدويًا من Console أو عبر خادم موثوق. لا تتيح واجهة العميل للمستخدم منح نفسه دورًا.
8. شغّل الموقع على localhost أو Firebase Hosting. الكاميرا تحتاج HTTPS (localhost مسموح للتطوير).

## نشر سريع
ثبّت Firebase CLI على جهازك، ثم من مجلد المشروع:
```bash
npm install -g firebase-tools
firebase login
firebase init hosting
# اختر مجلد public أو المجلد الحالي حسب الإعداد
firebase deploy
```
لأن المشروع يستخدم ES modules، لا تفتح `index.html` مباشرة بـ file://. استخدم خادم محلي مثل VS Code Live Server أو Firebase Hosting.

## صلاحيات الأدوار
- `super_admin` و`admin`: الإدارة الكاملة.
- `attendance`: تسجيل الحضور وعرض البيانات المسموح بها.
- `teacher`: الطلاب، النقاط، المهام، الجداول، المكتبة.
- `viewer`: عرض لوحة البيانات والطلاب والمواعيد والمهام والمكتبة.

## ملاحظات مهمة / تحسينات للإنتاج
- ماسح QR يستخدم مكتبة html5-qrcode من CDN؛ الإنترنت مطلوب.
- QR token هو معرف عشوائي وليس بيانات شخصية داخل الكود. اطبع QR من لوحة إضافية/مولّد QR باستخدام قيمة `qrToken`.
- تنبيهات المتصفح الحالية تعمل فقط والصفحة مفتوحة؛ التنبيهات المضمونة في الخلفية تحتاج Firebase Cloud Messaging + Cloud Functions + خدمة إرسال مجدولة.
- أضف اختبارات، سجل تدقيق، سياسة خصوصية وموافقة ولي الأمر، ونسخ احتياطي قبل استخدام بيانات حقيقية.
- قواعد Firestore هي نقطة بداية تحتاج مراجعة أمنية. لمنع تعديل النقاط خارج سير عمل موثوق، الأفضل تنفيذ إضافة النقاط عبر Cloud Function تتحقق من الدور وتكتب سجل المعاملة والرصيد بشكل ذري.
- لا تحفظ بيانات صحية أو معلومات شديدة الحساسية للطلاب في هذا التطبيق.
