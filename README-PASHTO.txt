# Roz Namcha — روزنامچه

## د فایلونو محتوا
- `index.html` د اپلیکیشن مخ
- `app.js` د Firebase Authentication او Firestore منطق
- `style.css` د موبایل او کمپیوټر ډیزاین
- `manifest.webmanifest` د PWA انسټال تنظیمات
- `sw.js` د service worker
- `firestore.rules` د Firestore امنیتي قواعد

## د Firebase تنظیم
دا پروژه د `roznmcha` Firebase project configuration کاروي.
په Firebase Console کې:
1. Authentication > Sign-in method > Google فعال کړئ.
2. Authentication > Settings > Authorized domains کې د GitHub Pages domain اضافه کړئ.
3. Firestore Database > Rules ته لاړ شئ، د `firestore.rules` منځپانګه ځای پر ځای او Publish یې کړئ.
4. د `Saifullahsafi788@gmail.com` حساب په Google Sign-in کې لومړی ځل داخل کړئ، څو Owner پروفایل جوړ شي.

## GitHub Pages
ټول فایلونه د repository په root کې upload کړئ، په ځانګړي ډول `index.html`.
GitHub Pages د `main` branch او `/ (root)` څخه فعال کړئ.

## مهم محدودیتونه
- دا نسخه د موجود HTML/JS جوړښت پر بنسټ بشپړه شوې لومړنۍ نسخه ده؛ د ټیم د غړو رول بدلول پکې شته.
- د یو کتاب د څو کارکوونکو ترمنځ د شریکولو او د هر کارکوونکي لپاره د کتاب ځانګړو permissions د مدیریت UI لا نه دی جوړ شوی.
- د Rules بدلونونه مخکې له عملي استعماله په خپل Firebase پروژه کې وازمویئ.
- Firebase Web API key د ویب اپلیکیشن عام config دی؛ امنیت باید د Firestore Rules او Authentication له لارې وساتل شي.
