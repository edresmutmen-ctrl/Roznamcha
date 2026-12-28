Roz namcha - لومړنی آنلاین جوړښت

دا نسخه د Firebase پروژې roznmcha لپاره چمتو شوې ده.

مهم:
- دا د جوړولو لومړنی پړاو دی، بشپړ تولیدي سیستم نه دی.
- د Firestore قواعد د firestore.rules په فایل کې دي؛ د قواعدو د خپرولو مخکې باید د Firebase Emulator/Rules Playground له لارې وازمویل شي.
- په دې پړاو کې د کتاب د غړو اضافه کول او د هر کتاب د اجازو UI لا نه دی بشپړ شوی.
- د راپورونو/WhatsApp لپاره اوس د یوې معاملې شریکول شته؛ د کتاب بشپړ راپور او ورځني/میاشتني راپورونه به وروسته ورزیاتېږي.
- د بایومتریک قلف، Backup او د کتاب د غړو د اجازو بشپړ کنټرول لا نه دي فعال.
- د Firebase Authentication کې Google provider باید Enabled وي.
- Firestore Database باید جوړ وي.
- د Firebase config د app.js په سر کې د roznmcha پروژې له معلوماتو سره ځای پر ځای شوی.

د GitHub لپاره:
1) ZIP خلاص کړئ.
2) دننه فایلونه (index.html, app.js, style.css, manifest.webmanifest, sw.js, firestore.rules, README-PASHTO.txt) د Roznamcha repository په root کې Upload files کړئ.
3) Commit changes وکړئ.
4) GitHub Settings > Pages کې Deploy from a branch، branch main، folder /(root) وټاکئ.

د Firestore Rules:
د firestore.rules متن په مستقیم ډول د Firebase Console > Firestore Database > Rules کې د ازموینې او بیاکتنې وروسته نشر کړئ.
تر هغې پورې Database به د read/write اجازه نه ورکوي.
