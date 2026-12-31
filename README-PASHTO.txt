روزنامچه Cash Book — د نصب او تنظیم لارښود

فایلونه:
- index.html: اصلي اپلیکیشن
- manifest.webmanifest: د PWA نصب تنظیمات
- sw.js: Service Worker او cache
- icons/: د 192 او 512 آیکونونه
- firestore.rules: د کاروونکي د معلوماتو امنیتي قواعد

مهم Firebase تنظیمات:
1) Firebase Console > Authentication > Sign-in method > Email/Password فعال کړئ.
2) Authentication > Settings > Authorized domains کې edresmutmen-ctrl.github.io اضافه کړئ.
3) Firestore Database جوړ/فعال کړئ.
4) Firestore Rules کې د firestore.rules متن Publish کړئ.

معلومات:
- هر Gmail کاروونکی خپل حساب جوړوي.
- پاسورډ هېرېدو لینک Gmail ته لېږل کېږي.
- د هر حساب ثبتونه په users/{uid}/entries کې جلا ساتل کېږي.
- په نوي موبایل کې د هماغه Gmail او پاسورډ له لارې ننوتل وکړئ؛ Cloud ثبتونه راښکته کېږي.
- ۴ عددي PIN یوازې د همدې موبایل/براوزر لپاره دی. په نوي موبایل کې به لومړی ځل نوی PIN جوړوئ.
- عادي کار کې PIN؛ Logout وروسته بیا Gmail او پاسورډ.
- Cash IN شین او Cash OUT سور دي. د هر ثبت Edit او IN/OUT بدلول شته.
- JSON Backup/Restore هم شته.

نصب:
1) ZIP Extract کړئ.
2) د فولډر ټول فایلونه د GitHub repository root ته Upload/Commit کړئ.
3) ډاډ ترلاسه کړئ index.html، manifest.webmanifest او sw.js په root کې وي.
4) GitHub Pages باید فعال وي.
5) په Chrome کې ویب‌سایټ خلاص کړئ؛ له درې نقطو > Install app وټاکئ.
6) که پخوانی شارټ‌کټ وي، هغه لرې کړئ، د Chrome د سایټ ډاټا/Cache پاکه کړئ او بیا Install وکړئ.

یادونه:
- دا د Android/iPhone لپاره PWA ده، APK نه دی.
- د Firebase Auth او Firestore قواعد باید په Console کې فعال او Publish شي.
- د حساب جوړولو لپاره د Firebase Email/Password provider باید فعال وي.
