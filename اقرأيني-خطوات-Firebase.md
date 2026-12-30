# رشيقة (Slim): ربط الحسابات بـ Firebase من الجوال

هاي الخطوات بتعمليها مرة وحدة من كروم على الجوال. بتاخد تقريباً 10 دقايق، والباقي علي.

نصيحة: إذا الصفحة طلعت صغيرة أو ناقصة، اكبسي النقاط التلات فوق بكروم واختاري **موقع سطح المكتب**.

## 1. اعملي المشروع
1. افتحي **console.firebase.google.com** وادخلي بحساب جوجل تبعك.
2. اكبسي **Create a project** (إنشاء مشروع)، واكتبي الاسم: `rashiqa`.
3. لما يسألك عن **Google Analytics**، طفيه (مش محتاجينه)، وبعدين **Create project**.

## 2. سجلي التطبيق وابعتيلي الإعدادات
1. بصفحة المشروع اكبسي على أيقونة الويب **</>** (Web).
2. اكتبي اسم التطبيق: `رشيقة`. ما تعلّمي على Firebase Hosting. اكبسي **Register app**.
3. رح يطلعلك كود فيه `firebaseConfig` وفيه سطور زي `apiKey` و `projectId`. **انسخي هاد الجزء وابعتيلي ياه**. أنا بحطه بالتطبيق.

(هاي الأرقام مش كلمة سر، عادي تنبعت، والحماية بتكون من القواعد بالخطوة 4.)

## 3. شغلي الدخول بجوجل
1. من القائمة: **Build** ← **Authentication** ← **Get started**.
2. اختاري **Google**، شغليه (Enable)، اختاري إيميلك تحت "Support email"، و **Save**.
   (الدخول بالتطبيق بجوجل بس، فما في داعي تشغلي Email/Password.)

## 4. اعملي قاعدة البيانات
1. من القائمة: **Build** ← **Firestore Database** ← **Create database**.
2. اختاري مكان قريب (مثلاً `eur3 (europe-west)`)، وبعدين **Start in production mode** ← **Create**.
3. افتحي تبويب **Rules**، امسحي اللي فيه، والصقي هاد، وبعدين **Publish**:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
  }
}
```

يعني كل وحدة بتشوف وبتعدل بياناتها هي بس.

## 5. اسمحي للموقع بالدخول بجوجل
**Authentication** ← **Settings** ← **Authorized domains** ← **Add domain** ← اكتبي `gamremarwa.github.io` ← **Add**.

## 6. شغلي الموقع على جيت هاب
1. افتحي مشروع `rashiqa` على جيت هاب ← **Settings** ← آخر الصفحة ← **Change visibility** ← **Public**.
2. بنفس Settings ← **Pages** ← **Branch**: اختاري `main` و `/(root)` ← **Save**.
3. بعد دقيقة أو دقيقتين الموقع بيفتح على: `gamremarwa.github.io/rashiqa`

---

## ملفات التطبيق (للي بده يعدل)
- `index.html` الصفحة الأساسية
- `app.js` الشاشات وكل الحسابات
- `data.js` الأكلات وسعراتها، التمارين، الثيمات (سهل تزيدي عليه)
- `store.js` الدخول بجوجل والحفظ (Firebase، أو نسخة تجربة على الجهاز إذا ما اتصل)
- `firebase-config.js` هون بتنحط إعدادات Firebase
- `manifest.json` و `sw.js` عشان ينزل كتطبيق على الشاشة الرئيسية
- `firestore.rules` قواعد الحماية

السعرات والتوصيات بالتطبيق تقريبية وعامة، ومش بديل عن رأي دكتورة أو أخصائية تغذية.
