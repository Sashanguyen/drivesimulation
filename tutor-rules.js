// Drive with AI Coach – coach content and tuning knobs.
// Edit this file to change what the coach says (4 languages: EN, VI, FR, DE),
// how strict and how naggy each difficulty is, the fault catalogue and the learning journey.
// A line can be one entry [EN, VI, FR, DE] or a list of variants [[EN, VI, FR, DE], ...]:
// the coach picks a variant at random and avoids repeating the last one.
// See the "AI coach logic" doc for what each trigger does.
window.DC = {};

// Link for the "Send feedback" button (e.g. a Google Form or Tally form). Leave '' to hide the button.
DC.FEEDBACK_URL = '';

// ---------- Difficulty knobs ----------
// hint: 0 = directions only, 1 = standard hints, 2 = extra reminders
// sp1/sp2: mph that triggers a minor / serious speeding fault (limit is 30)
// lane: seconds on the wrong side before a positioning fault
// idle: seconds stopped before the coach nags you to go
// slow: nag about driving too slowly on clear roads (fault)
// praise: seconds without a fault before the coach (grudgingly) praises you
// nag: seconds between unprompted nags (mirrors, wobbly steering, creeping speed, general grumbling)
// mirror: seconds without a mirror check before a "check your mirrors" nag
DC.DIFF = {
  calm:   {hint: 2, sp1: 35, sp2: 44, lane: 2.2, idle: 18, slow: false, praise: 8,  nag: 32, mirror: 30},
  normal: {hint: 1, sp1: 33, sp2: 40, lane: 1.5, idle: 12, slow: false, praise: 14, nag: 16, mirror: 22},
  strict: {hint: 0, sp1: 32, sp2: 38, lane: 0.9, idle: 7,  slow: true,  praise: 30, nag: 9,  mirror: 15}
};

// ---------- UI text + coach lines ----------
DC.S = {
tabDrive:["Drive","Lái xe","Conduite","Fahren"],
tabJourney:["Journey","Lộ trình","Parcours","Lernpfad"],
tabSet:["Settings","Cài đặt","Réglages","Einstellungen"],
tabAbout:["About","Giới thiệu","À propos","Über uns"],
tabPrivacy:["Privacy","Quyền riêng tư","Confidentialité","Datenschutz"],
followL:["Follow us","Theo dõi chúng tôi","Suivez-nous","Folgen Sie uns"],
empow:["Empowered by","Phát triển bởi","Propulsé par","Ermöglicht von"],
i2b:["Arrows or WASD to drive. Q and E for indicators. M for mirrors. Try to keep up.","Mũi tên hoặc WASD để lái. Q và E để xi nhan. M để nhìn gương. Cố mà theo kịp.","Flèches ou WASD pour conduire. Q et E pour les clignotants. M pour les rétros. Suivez, s'il vous plaît.","Pfeile oder WASD zum Fahren. Q und E zum Blinken. M für die Spiegel. Versuchen Sie mitzuhalten."],
pvT:["Privacy policy","Chính sách quyền riêng tư","Politique de confidentialité","Datenschutzerklärung"],
pvU:["Last updated 28 December 2026","Cập nhật lần cuối 28/12/2026","Dernière mise à jour : 28 décembre 2026","Zuletzt aktualisiert: 28. Dezember 2026"],
pv1:["Drive with AI Coach is a free prototype. You don't need an account, and we don't ask for your name, email or location.","Drive with AI Coach là bản thử nghiệm miễn phí. Bạn không cần tài khoản, và chúng tôi không hỏi tên, email hay vị trí của bạn.","Drive with AI Coach est un prototype gratuit. Aucun compte n'est nécessaire et nous ne demandons ni votre nom, ni votre e-mail, ni votre position.","Drive with AI Coach ist ein kostenloser Prototyp. Sie brauchen kein Konto, und wir fragen weder nach Name, E-Mail noch Standort."],
pv2:["Your settings, coach look and learning progress are saved only in your own browser (local storage). Clear your browser's site data to delete them at any time.","Cài đặt, ngoại hình HLV và tiến độ học chỉ được lưu trong trình duyệt của bạn (local storage). Xoá dữ liệu trang web trong trình duyệt để xoá chúng bất cứ lúc nào.","Vos réglages, l'apparence du coach et votre progression sont enregistrés uniquement dans votre navigateur (stockage local). Effacez les données du site pour les supprimer à tout moment.","Ihre Einstellungen, das Aussehen des Coachs und Ihr Lernfortschritt werden nur in Ihrem Browser gespeichert (Local Storage). Löschen Sie die Websitedaten, um sie jederzeit zu entfernen."],
pv2b:["To show how many people have played, your browser creates a random ID and sends it to us once, when you start driving. We store only that ID and the time, never your name, settings or progress.","Để hiển thị số người đã chơi, trình duyệt của bạn tạo một mã ngẫu nhiên và gửi cho chúng tôi một lần, khi bạn bắt đầu lái. Chúng tôi chỉ lưu mã đó và thời điểm, không bao giờ lưu tên, cài đặt hay tiến độ của bạn.","Pour afficher le nombre de joueurs, votre navigateur crée un identifiant aléatoire et nous l'envoie une seule fois, quand vous commencez à conduire. Nous ne stockons que cet identifiant et l'heure, jamais votre nom, vos réglages ou votre progression.","Um zu zeigen, wie viele Menschen gespielt haben, erzeugt Ihr Browser eine zufällige ID und sendet sie uns einmal, wenn Sie losfahren. Wir speichern nur diese ID und den Zeitpunkt, niemals Ihren Namen, Ihre Einstellungen oder Ihren Fortschritt."],
plKicker:["Drive with AI Coach so far","Thành tích Drive with AI Coach","Drive with AI Coach en chiffres","Drive with AI Coach in Zahlen"],
// shown until PLAYER_GOAL (in app.js) is reached, then plMany
plGoal:["of our first {g} learners","trong {g} người chơi đầu tiên","sur nos {g} premiers conducteurs","von unseren ersten {g} Fahrschülern"],
plInvite:["Be one of our first 1,000 learners","Hãy là một trong 1.000 người chơi đầu tiên","Fais partie de nos 1 000 premiers conducteurs","Sei unter unseren ersten 1.000 Fahrschülern"],
plMany:["learners have played","người đã chơi","conducteurs ont joué","Fahrschüler haben gespielt"],
plThanks:["Thank you for learning with us. Your coach is still not impressed.","Cảm ơn bạn đã học lái cùng chúng tôi. HLV thì vẫn chưa hài lòng đâu.","Merci d'apprendre avec nous. Le coach, lui, n'est toujours pas impressionné.","Danke, dass du mit uns lernst. Dein Coach ist immer noch nicht beeindruckt."],
pv3:["The coach's voice uses your browser's built-in speech feature. Depending on your device, your browser or operating system provider may process that text.","Giọng nói của HLV dùng tính năng đọc văn bản có sẵn của trình duyệt. Tuỳ thiết bị, nhà cung cấp trình duyệt hoặc hệ điều hành có thể xử lý đoạn văn bản đó.","La voix du coach utilise la synthèse vocale intégrée à votre navigateur. Selon votre appareil, le fournisseur du navigateur ou du système peut traiter ce texte.","Die Stimme des Coachs nutzt die eingebaute Sprachausgabe Ihres Browsers. Je nach Gerät kann der Anbieter Ihres Browsers oder Betriebssystems diesen Text verarbeiten."],
pv4:["To run, the page loads fonts from Google Fonts and the 3D engine from cdnjs (Cloudflare), and the hosting provider keeps standard server logs. Like any website, these services can see your IP address. We don't use advertising or tracking cookies.","Để chạy, trang tải phông chữ từ Google Fonts và công cụ 3D từ cdnjs (Cloudflare), nhà cung cấp hosting lưu nhật ký máy chủ tiêu chuẩn. Như mọi website, các dịch vụ này có thể thấy địa chỉ IP của bạn. Chúng tôi không dùng cookie quảng cáo hay theo dõi.","Pour fonctionner, la page charge des polices depuis Google Fonts et le moteur 3D depuis cdnjs (Cloudflare), et l'hébergeur conserve des journaux serveur standard. Comme pour tout site, ces services peuvent voir votre adresse IP. Nous n'utilisons ni cookies publicitaires ni cookies de suivi.","Zum Betrieb lädt die Seite Schriften von Google Fonts und die 3D-Engine von cdnjs (Cloudflare), und der Hosting-Anbieter speichert übliche Server-Logs. Wie bei jeder Website können diese Dienste Ihre IP-Adresse sehen. Wir verwenden keine Werbe- oder Tracking-Cookies."],
pv5:["Links to other sites, such as the Highway Code, our other apps or social media, are covered by those sites' own policies.","Các liên kết tới trang khác như Highway Code, các app khác của chúng tôi hay mạng xã hội tuân theo chính sách riêng của các trang đó.","Les liens vers d'autres sites (Highway Code, nos autres applis, réseaux sociaux) relèvent de leurs propres politiques.","Links zu anderen Websites wie dem Highway Code, unseren anderen Apps oder sozialen Medien unterliegen deren eigenen Richtlinien."],
pv6:["Questions or requests? Contact us through ezyhouse.co.","Có câu hỏi hoặc yêu cầu? Liên hệ qua ezyhouse.co.","Des questions ? Contactez-nous via ezyhouse.co.","Fragen oder Anliegen? Kontaktieren Sie uns über ezyhouse.co."],
homeLine:["UK driving simulation. Practise driving and pass your practical driving test, even from home.","Mô phỏng lái xe theo luật UK. Luyện lái và thi đậu bài thi thực hành, ngay tại nhà.","Simulation de conduite britannique. Entraînez-vous et réussissez l'examen pratique, même depuis chez vous.","Britische Fahrsimulation. Üben Sie und bestehen Sie die praktische Fahrprüfung, sogar von zu Hause aus."],
aboutT:["About Drive with AI Coach","Giới thiệu Drive with AI Coach","À propos de Drive with AI Coach","Über Drive with AI Coach"],
aboutP1:["Drive with AI Coach is a 3D driving simulator for learners in the UK. You drive on the left through British-style streets, junctions and roundabouts while an AI coach sits next to you, watches every move and marks you the way a DVSA examiner would.","Drive with AI Coach là trình mô phỏng lái xe 3D cho người học lái ở UK. Bạn lái bên trái qua phố xá, ngã ba và vòng xuyến kiểu Anh, trong khi HLV AI ngồi cạnh, soi từng thao tác và chấm điểm như giám khảo DVSA.","Drive with AI Coach est un simulateur de conduite 3D pour les apprentis conducteurs au Royaume-Uni. Vous roulez à gauche dans des rues, carrefours et ronds-points britanniques, avec un coach IA à côté qui observe tout et vous note comme un examinateur DVSA.","Drive with AI Coach ist ein 3D-Fahrsimulator für Fahrschüler in Großbritannien. Sie fahren links durch britische Straßen, Kreuzungen und Kreisverkehre, während ein KI-Coach neben Ihnen sitzt, alles beobachtet und wie ein DVSA-Prüfer bewertet."],
aboutP2:["Our goal is simple: more practice, less stress, and a first-time pass. Lessons cost a lot and test slots are hard to get, so the app lets you rehearse the practical test at home, learn from every mistake with a link to the theory behind it, and walk into your real lessons already knowing the routine. It's an early version and we'd love your feedback.","Mục tiêu rất đơn giản: luyện nhiều hơn, bớt căng thẳng, và đậu ngay lần đầu. Học lái tốn kém và khó đặt lịch thi, nên app giúp bạn tập trước bài thi thực hành ở nhà, học từ từng lỗi kèm link lý thuyết, và vào buổi học thật khi đã quen quy trình. Đây là bản đầu tiên, rất mong nhận góp ý của bạn.","Notre objectif est simple : plus de pratique, moins de stress, et réussir du premier coup. Les leçons coûtent cher et les créneaux d'examen sont rares : l'application vous permet de répéter l'examen pratique chez vous, d'apprendre de chaque erreur avec un lien vers la théorie, et d'arriver en leçon en connaissant déjà la routine. C'est une première version et vos avis comptent.","Unser Ziel ist einfach: mehr Übung, weniger Stress und Bestehen beim ersten Versuch. Fahrstunden sind teuer und Prüfungstermine knapp, deshalb können Sie die praktische Prüfung zu Hause proben, aus jedem Fehler mit Link zur Theorie lernen und Ihre echten Stunden schon mit Routine beginnen. Dies ist eine frühe Version, wir freuen uns über Feedback."],
familyL:["More apps from our family","Các app khác cùng nhà","Plus d'applis de la famille","Mehr Apps aus unserer Familie"],
madeBy:["Made by","Thực hiện bởi","Créé par","Gemacht von"],
website:["Website","Website","Site web","Website"],
here:["You're here","Bạn đang ở đây","Vous êtes ici","Sie sind hier"],
dcD:["Practise the UK practical driving test in 3D with a grumpy AI coach. The one you're using now!","Luyện thi thực hành lái xe UK trong 3D với HLV AI khó tính. Chính là app bạn đang dùng!","Entraînez-vous à l'examen pratique britannique en 3D avec un coach IA grincheux. Celle que vous utilisez !","Üben Sie die britische Fahrprüfung in 3D mit einem grantigen KI-Coach. Die App, die Sie gerade nutzen!"],
dtD:["Pass the UK driving theory test with an AI assistant. DVSA licensed, multilingual, used by 625K+ learners.","Thi đậu lý thuyết lái xe UK với trợ lý AI. Có giấy phép DVSA, đa ngôn ngữ, hơn 625 nghìn người học.","Réussissez le code de la route britannique avec un assistant IA. Licence DVSA, multilingue, 625 000+ apprenants.","Bestehen Sie die britische Theorieprüfung mit einem KI-Assistenten. DVSA-lizenziert, mehrsprachig, 625.000+ Lernende."],
wpD:["Learn all 197 countries, flags and capitals through 6 games.","Học 197 quốc gia, quốc kỳ và thủ đô qua 6 trò chơi.","Apprenez les 197 pays, drapeaux et capitales en 6 jeux.","Lernen Sie alle 197 Länder, Flaggen und Hauptstädte in 6 Spielen."],
luD:["Prepare for the Life in the UK test with bite-size practice.","Ôn thi Life in the UK với các bài luyện ngắn gọn.","Préparez le test Life in the UK avec des exercices courts.","Bereiten Sie sich mit kurzen Übungen auf den Life-in-the-UK-Test vor."],
lvD:["First Vietnamese words for babies and toddlers.","Những từ tiếng Việt đầu tiên cho bé.","Premiers mots vietnamiens pour bébés et tout-petits.","Erste vietnamesische Wörter für Babys und Kleinkinder."],
ezyD:["An award-winning creative studio in London: branding, design and digital products.","Studio sáng tạo từng đoạt giải tại London: thương hiệu, thiết kế và sản phẩm số.","Studio créatif primé à Londres : image de marque, design et produits numériques.","Preisgekröntes Kreativstudio in London: Branding, Design und digitale Produkte."],
sashaD:["Product builder: 10 years, 4 startups and 25+ digital products.","Người xây dựng sản phẩm: 10 năm, 4 startup và hơn 25 sản phẩm số.","Créateur de produits : 10 ans, 4 startups et plus de 25 produits numériques.","Produktentwicklung: 10 Jahre, 4 Startups und über 25 digitale Produkte."],
hello:["I'm {n}, your coach. Try not to dent my car.","Tôi là {n}, huấn luyện viên của bạn. Cố đừng làm móp xe tôi.","Je suis {n}, votre coach. Essayez de ne pas cabosser ma voiture.","Ich bin {n}, Ihr Coach. Versuchen Sie, mein Auto heil zu lassen."],
tagline:["Practise UK driving in 3D with a grumpy AI coach who notices everything.","Luyện lái xe theo luật UK trong 3D với một HLV AI khó tính, soi từng lỗi nhỏ.","Entraînez-vous à la conduite britannique en 3D avec un coach IA grincheux qui voit tout.","Üben Sie britisches Fahren in 3D mit einem grantigen KI-Coach, dem nichts entgeht."],
guide:["Intro guide","Hướng dẫn nhanh","Guide d'intro","Einführung"],
next:["Next","Tiếp","Suivant","Weiter"],
skip:["Skip","Bỏ qua","Passer","Überspringen"],
letsGo:["Let's drive","Lái thôi","C'est parti","Los geht's"],
i1t:["Meet your coach","Gặp huấn luyện viên","Votre coach","Ihr Coach"],
i1b:["{n} sits next to you, watches everything and nags. A lot. It's for your own good. Change their look and strictness in Settings.","{n} ngồi cạnh bạn, soi mọi thứ và cằn nhằn. Rất nhiều. Vì muốn tốt cho bạn thôi. Đổi ngoại hình và độ khó tính trong Cài đặt.","{n} est assis à côté de vous, voit tout et râle. Beaucoup. C'est pour votre bien. Changez son apparence et son exigence dans Réglages.","{n} sitzt neben Ihnen, sieht alles und meckert. Viel. Zu Ihrem Besten. Aussehen und Strenge in den Einstellungen ändern."],
i2t:["Controls","Điều khiển","Commandes","Steuerung"],
i3t:["Mirror, Signal, Manoeuvre","Gương, Xi nhan, Rẽ","Rétro, Clignotant, Manœuvre","Spiegel, Blinker, Manöver"],
i3b:["Before any turn: press M to check mirrors, signal with Q or E, slow down, then turn. Cancel the signal afterwards.","Trước mỗi lần rẽ: bấm M nhìn gương, xi nhan bằng Q hoặc E, giảm tốc, rồi mới rẽ. Rẽ xong nhớ tắt xi nhan.","Avant chaque virage : M pour les rétros, clignotant avec Q ou E, ralentir, puis tourner. Coupez le clignotant ensuite.","Vor jedem Abbiegen: M für Spiegel, mit Q oder E blinken, langsamer werden, dann abbiegen. Danach Blinker aus."],
i4t:["How you're marked","Cách chấm điểm","Notation","Bewertung"],
i4b:["Like the real UK test: 15 or fewer minor faults and no serious ones to pass. Every fault links to the theory behind it.","Như thi thật ở UK: tối đa 15 lỗi nhẹ và không có lỗi nặng thì đạt. Mỗi lỗi đều có link tới phần lý thuyết.","Comme l'examen britannique : 15 fautes mineures maximum et aucune grave pour réussir. Chaque faute renvoie à la théorie.","Wie die echte Prüfung: höchstens 15 leichte und kein schwerer Fehler. Jeder Fehler verlinkt zur Theorie."],
touchNote:["On a phone, use the on-screen steering and pedal buttons.","Trên điện thoại, dùng nút lái và bàn đạp trên màn hình.","Sur téléphone, utilisez les boutons à l'écran.","Am Handy die Tasten auf dem Bildschirm nutzen."],
envL:["Driving conditions","Điều kiện lái","Conditions de conduite","Fahrbedingungen"],
timeL:["Time of day","Thời gian","Moment de la journée","Tageszeit"],
day:["Day","Ban ngày","Jour","Tag"],dusk:["Dusk","Hoàng hôn","Crépuscule","Dämmerung"],night:["Night","Ban đêm","Nuit","Nacht"],
weatherL:["Weather","Thời tiết","Météo","Wetter"],
clear:["Clear","Quang đãng","Dégagé","Klar"],cloudy:["Cloudy","Nhiều mây","Nuageux","Bewölkt"],rain:["Rain","Mưa","Pluie","Regen"],fog:["Fog","Sương mù","Brouillard","Nebel"],snow:["Snow","Tuyết","Neige","Schnee"],
carL:["Car","Xe","Voiture","Auto"],
petrol:["Petrol, manual","Xăng, số sàn","Essence, manuelle","Benziner, Schaltung"],
ev:["Electric, automatic","Điện, số tự động","Électrique, automatique","Elektro, Automatik"],
petrolC:["Manual gearbox, clutch pedal, engine noise. A manual licence covers both car types.","Hộp số sàn, có bàn đạp côn, có tiếng máy. Bằng số sàn lái được cả hai loại xe.","Boîte manuelle, pédale d'embrayage, bruit moteur. Le permis manuel couvre les deux.","Schaltgetriebe, Kupplungspedal, Motorgeräusch. Der Schaltführerschein gilt für beide."],
evC:["Automatic, two pedals, silent, regenerative braking. An automatic licence covers automatics only.","Số tự động, hai bàn đạp, êm, phanh tái sinh. Bằng số tự động chỉ lái được xe số tự động.","Automatique, deux pédales, silencieuse, freinage régénératif. Permis automatique : automatiques seulement.","Automatik, zwei Pedale, leise, Rekuperation. Der Automatikführerschein gilt nur für Automatik."],
appL:["App","Ứng dụng","Application","App"],
langL:["Language","Ngôn ngữ","Langue","Sprache"],
tagHdr:["UK driving test simulator","Mô phỏng thi lái xe UK","Simulateur de conduite UK","UK-Fahrprüfungssimulator"],
auto:["Auto","Tự động","Auto","Automatisch"],
aboutSay:["Hi, I'm your coach. I'll be nagging you all the way to your test pass.","Chào, tôi là HLV của bạn. Tôi sẽ cằn nhằn bạn suốt cho tới ngày đậu.","Salut, je suis ton moniteur. Je vais râler jusqu'à ce que tu aies ton permis.","Hallo, ich bin dein Fahrlehrer. Ich meckere, bis du bestanden hast."],
chipUk:["UK roads, left-hand traffic","Đường UK, đi bên trái","Routes UK, conduite à gauche","UK-Straßen, Linksverkehr"],
chipFault:["DVSA-style faults","Chấm lỗi kiểu DVSA","Fautes style DVSA","Fehler nach DVSA-Art"],
how1T:["Pick a lesson","Chọn bài học","Choisis une leçon","Wähle eine Lektion"],
how1D:["Start at Lesson 0 inside the car, then work through junctions, roundabouts and manoeuvres.","Bắt đầu từ Bài 0 trong xe, rồi lần lượt học ngã ba, vòng xuyến và các bài đỗ xe.","Commence par la leçon 0 dans la voiture, puis les intersections, les ronds-points et les manœuvres.","Beginne mit Lektion 0 im Auto, dann Kreuzungen, Kreisverkehre und Manöver."],
how2T:["Drive with your coach","Lái cùng HLV","Conduis avec ton moniteur","Fahr mit deinem Fahrlehrer"],
how2D:["Your coach sits beside you, talks you through each skill and complains about every mistake.","HLV ngồi cạnh bạn, hướng dẫn từng kỹ năng và càu nhàu mỗi lỗi bạn mắc.","Ton moniteur est à côté de toi, t'explique chaque geste et râle à chaque erreur.","Dein Fahrlehrer sitzt neben dir, erklärt jede Fertigkeit und meckert bei jedem Fehler."],
how3T:["Get your report","Nhận báo cáo","Reçois ton bilan","Hol dir deinen Bericht"],
how3D:["See minor and serious faults like a real test, with links to the theory behind each one.","Xem lỗi nhẹ và lỗi nặng như bài thi thật, kèm link lý thuyết cho từng lỗi.","Vois les fautes mineures et graves comme au vrai examen, avec un lien vers la théorie.","Sieh leichte und schwere Fehler wie in der echten Prüfung, mit Links zur Theorie."],
themeL:["Appearance","Giao diện","Apparence","Darstellung"],
dark:["Dark","Tối","Sombre","Dunkel"],light:["Light","Sáng","Clair","Hell"],
tutorL:["Coach","Huấn luyện viên","Coach","Coach"],
diffL:["Coach strictness","Độ khó tính","Exigence du coach","Strenge des Coachs"],
calm:["Calm","Nhẹ nhàng","Calme","Ruhig"],normal:["Normal","Bình thường","Normal","Normal"],strict:["Strict","Khó tính","Strict","Streng"],
calmD:["Grumbles less, more hints, gentler marking.","Ít cằn nhằn hơn, nhiều gợi ý, chấm dễ hơn.","Râle moins, plus d'indices, notation plus douce.","Meckert weniger, mehr Hinweise, mildere Bewertung."],
normalD:["Grumpy, like a real instructor on a Monday morning.","Khó chịu vừa phải, như thầy dạy lái sáng thứ Hai.","Grincheux, comme un vrai moniteur un lundi matin.","Grantig, wie ein echter Fahrlehrer am Montagmorgen."],
strictD:["Nags about everything, tight marking, even driving too slowly.","Cằn nhằn mọi thứ, chấm chặt, kể cả đi quá chậm.","Râle pour tout, notation stricte, même la lenteur.","Meckert über alles, strenge Bewertung, sogar über zu langsames Fahren."],
voiceL:["Voice","Giọng nói","Voix","Stimme"],
on:["On","Bật","Oui","An"],off:["Off","Tắt","Non","Aus"],
rateL:["Speech speed","Tốc độ đọc","Vitesse de parole","Sprechtempo"],
lookL:["Coach look","Ngoại hình HLV","Apparence du coach","Aussehen des Coachs"],
hear:["Hear {n}","Nghe {n} nói","Écouter {n}","{n} anhören"],
nameL:["Name","Tên","Nom","Name"],skinL:["Skin","Màu da","Peau","Haut"],hairL:["Hair","Tóc","Cheveux","Haare"],hairCL:["Hair colour","Màu tóc","Couleur des cheveux","Haarfarbe"],topL:["Top","Áo","Haut","Oberteil"],glassesL:["Glasses","Kính","Lunettes","Brille"],eyeL:["Eyes","Mắt","Yeux","Augen"],beardL:["Facial hair","Râu","Pilosité","Bart"],
short:["Short","Ngắn","Courts","Kurz"],long:["Long","Dài","Longs","Lang"],bun:["Bun","Búi","Chignon","Dutt"],curly:["Curly","Xoăn","Bouclés","Lockig"],bald:["Bald","Hói","Chauve","Glatze"],
none:["None","Không","Aucune","Keiner"],stubble:["Stubble","Lún phún","Barbe de 3 jours","Dreitagebart"],beard:["Beard","Râu rậm","Barbe","Vollbart"],
l0:["Lesson 0: Inside the car","Bài 0: Bên trong xe","Leçon 0 : l'intérieur de la voiture","Lektion 0: Im Auto"],
l0s:["Cockpit tour: petrol vs electric","Tham quan buồng lái: xe xăng và xe điện","Visite du poste : essence ou électrique","Cockpit-Tour: Benziner und Elektro"],
open:["Open","Mở","Ouvrir","Öffnen"],practise:["Practise","Luyện","S'entraîner","Üben"],replay:["Replay","Học lại","Refaire","Wiederholen"],
tourHint:["Drag to look around. Pick a control to learn it.","Kéo để nhìn quanh. Chọn một bộ phận để tìm hiểu.","Faites glisser pour regarder. Choisissez une commande.","Ziehen zum Umsehen. Bedienelement wählen."],
back:["Back","Quay lại","Retour","Zurück"],
modeL:["Mode","Chế độ","Mode","Modus"],
lesson:["Lesson","Bài học","Leçon","Fahrstunde"],
lessonD:["Coach guides you and complains about every mistake.","HLV hướng dẫn và than phiền từng lỗi.","Le coach vous guide et râle à chaque erreur.","Der Coach führt Sie und meckert bei jedem Fehler."],
mock:["Mock test","Thi thử","Examen blanc","Probeprüfung"],
mockD:["Examiner gives directions only. Faults shown at the end.","Giám khảo chỉ chỉ đường. Lỗi hiện ở cuối.","L'examinateur donne seulement les directions. Fautes affichées à la fin.","Der Prüfer gibt nur Richtungen an. Fehler am Ende."],
free:["Free drive","Lái tự do","Conduite libre","Freies Fahren"],
freeD:["No route. Explore the town, the coach still watches.","Không có lộ trình. Khám phá thị trấn, HLV vẫn soi.","Pas d'itinéraire. Explorez la ville, le coach surveille.","Keine Route. Erkunden Sie die Stadt, der Coach schaut zu."],
start:["Start driving","Bắt đầu lái","Commencer","Losfahren"],
keys:["↑/W accelerate · ↓/S brake and reverse · ←→/AD steer · Q/E indicators · M check mirrors · C camera · P pause","↑/W ga · ↓/S phanh và lùi · ←→/AD lái · Q/E xi nhan · M nhìn gương · C đổi camera · P tạm dừng","↑/W accélérer · ↓/S freiner et reculer · ←→/AD diriger · Q/E clignotants · M rétroviseurs · C caméra · P pause","↑/W Gas · ↓/S Bremse und rückwärts · ←→/AD lenken · Q/E Blinker · M Spiegel · C Kamera · P Pause"],
proto:["Early prototype for feedback. Theory links open the official Highway Code for now.","Bản thử nghiệm sớm để lấy góp ý. Link lý thuyết tạm mở Highway Code chính thức.","Prototype pour recueillir vos avis. Les liens théorie ouvrent le Highway Code officiel pour l'instant.","Früher Prototyp für Feedback. Theorie-Links öffnen vorerst den offiziellen Highway Code."],
feedback:["Send feedback","Gửi góp ý","Donner votre avis","Feedback senden"],
journey:["Learning journey","Lộ trình học","Parcours d'apprentissage","Lernpfad"],
jTitle:["Your road to the test","Lộ trình tới ngày thi","Votre route vers l'examen","Ihr Weg zur Prüfung"],
jProg:["{d} of {n} skills done","Đã xong {d}/{n} kỹ năng","{d} compétences sur {n} acquises","{d} von {n} Fähigkeiten geschafft"],
jNext:["Next up","Tiếp theo","À suivre","Als Nächstes"],
jGo:["Continue","Tiếp tục","Continuer","Weiter"],
jAll:["You've done every lesson in this prototype. More are on the way.","Bạn đã học hết các bài trong bản thử. Bài mới sắp có.","Vous avez fini toutes les leçons du prototype. D'autres arrivent.","Sie haben alle Lektionen des Prototyps geschafft. Mehr kommen bald."],
jHow:["Pass a lesson drive to tick off its skills. Progress is saved in this browser.","Đạt một buổi lái để đánh dấu các kỹ năng. Tiến độ lưu trong trình duyệt này.","Réussissez une leçon pour valider ses compétences. La progression est enregistrée dans ce navigateur.","Bestehen Sie eine Fahrstunde, um ihre Fähigkeiten abzuhaken. Der Fortschritt wird in diesem Browser gespeichert."],
stDone:["Done","Xong","Fait","Erledigt"],stAvail:["Ready to practise","Sẵn sàng luyện","Prêt à pratiquer","Bereit zum Üben"],
soon:["Coming soon","Sắp có","Bientôt","Demnächst"],
mirror:["Mirror","Gương","Rétro","Spiegel"],
minS:["minor","nhẹ","mineures","leicht"],serS:["serious","nặng","graves","schwer"],
pause:["Pause","Dừng","Pause","Pause"],cam:["Camera","Camera","Caméra","Kamera"],voice:["Voice","Giọng","Voix","Stimme"],
gas:["Gas","Ga","Gaz","Gas"],brake:["Brake","Phanh","Frein","Bremse"],
examiner:["Examiner","Giám khảo","Examinateur","Prüfer"],
paused:["Paused","Tạm dừng","En pause","Pausiert"],resume:["Resume","Tiếp tục","Reprendre","Weiter"],menu:["Menu","Menu","Menu","Menü"],
again:["Drive again","Lái lại","Recommencer","Nochmal fahren"],
report:["Driving report","Báo cáo buổi lái","Rapport de conduite","Fahrbericht"],
pass:["Pass","Đạt","Réussi","Bestanden"],fail:["Fail","Trượt","Échoué","Nicht bestanden"],
minors:["Minor faults","Lỗi nhẹ","Fautes mineures","Leichte Fehler"],serious:["Serious faults","Lỗi nghiêm trọng","Fautes graves","Schwere Fehler"],
time:["Time","Thời gian","Durée","Zeit"],
passRule:["Pass means 15 or fewer minor faults and no serious or dangerous faults.","Đạt khi có tối đa 15 lỗi nhẹ và không có lỗi nghiêm trọng.","Réussite : 15 fautes mineures maximum et aucune faute grave.","Bestanden: höchstens 15 leichte Fehler und kein schwerer Fehler."],
noFaults:["No faults. Clean drive!","Không có lỗi. Lái rất sạch!","Aucune faute. Conduite parfaite !","Keine Fehler. Saubere Fahrt!"],
fault:["Fault","Lỗi","Faute","Fehler"],theory:["Theory","Lý thuyết","Théorie","Theorie"],
saveNote:["Passed lessons tick off skills on your Journey.","Bài đạt sẽ được đánh dấu trong Lộ trình.","Les leçons réussies sont cochées dans votre Parcours.","Bestandene Lektionen werden im Lernpfad abgehakt."],
freeEnd:["Free drive report","Báo cáo lái tự do","Rapport de conduite libre","Bericht freies Fahren"],
resPass:["Hm. A pass. I'll allow it.","Hừm. Đạt. Tôi cho qua.","Hm. Réussi. Je veux bien l'admettre.","Hm. Bestanden. Ich lasse es gelten."],
resFail:["That's a fail. Again. And this time, use the mirrors.","Trượt rồi. Làm lại. Và lần này nhớ nhìn gương.","C'est un échec. On recommence. Et cette fois, les rétros.","Nicht bestanden. Nochmal. Und diesmal mit Spiegeln."],

// ----- coach lines (grumpy and snappy) -----
moveOff:["Right. Before we move: mirrors and blind spot. Press M. Then gently. GENTLY.","Rồi. Trước khi đi: gương và điểm mù. Bấm M. Rồi nhấn ga nhẹ thôi. NHẸ thôi.","Bon. Avant de partir : rétros et angle mort. Appuyez sur M. Puis doucement. DOUCEMENT.","So. Vor dem Losfahren: Spiegel und toter Winkel. M drücken. Dann sanft. SANFT."],
moveOffBad:["You just pulled off without looking. Brilliant. A cyclist could've been right there.","Vừa xuất phát mà không nhìn. Giỏi lắm. Có xe đạp ở đó là toi.","Vous êtes parti sans regarder. Bravo. Un cycliste aurait pu être là.","Ohne zu schauen losgefahren. Großartig. Da hätte ein Radfahrer sein können."],
goodMirror:["Mirrors checked. Miracles do happen. Off you go.","Đã nhìn gương. Phép màu có thật. Đi đi.","Rétros vérifiés. Les miracles existent. Allez-y.","Spiegel geprüft. Wunder gibt es. Los."],
mirNow:["Mirrors. Now. Press M. They're not decorations.","Gương. Ngay. Bấm M. Gương không phải đồ trang trí.","Rétros. Maintenant. Appuyez sur M. Ce n'est pas de la déco.","Spiegel. Jetzt. M drücken. Die sind keine Deko."],
tAhead:["End of the road, turn left. Mirror, signal, manoeuvre. In that order, please.","Cuối đường rẽ trái. Gương, xi nhan, rồi rẽ. Đúng thứ tự giùm.","Au bout, à gauche. Rétro, clignotant, manœuvre. Dans cet ordre, merci.","Am Ende links. Spiegel, Blinker, Manöver. In dieser Reihenfolge, bitte."],
tAheadX:["At the end of the road, turn left please.","Cuối đường, rẽ trái nhé.","Au bout de la route, tournez à gauche s'il vous plaît.","Am Ende der Straße bitte links abbiegen."],
sigLeft:["Signal left. Q. Nobody can read your mind, and neither can I.","Xi nhan trái. Phím Q. Không ai đọc được suy nghĩ của bạn, tôi cũng vậy.","Clignotant à gauche. Q. Personne ne lit dans vos pensées, moi non plus.","Links blinken. Q. Niemand kann Gedanken lesen, ich auch nicht."],
slow:["Slow down! Give way line. Look right. RIGHT.","Chậm lại! Vạch nhường đường. Nhìn phải. BÊN PHẢI.","Ralentissez ! Cédez-le-passage. Regardez à droite. À DROITE.","Langsamer! Wartelinie. Nach rechts schauen. RECHTS."],
emerged:["STOP! You pulled out in front of that car. I aged ten years. Serious fault.","DỪNG! Bạn chen ra trước mũi xe kia. Tôi già thêm mười tuổi. Lỗi nghiêm trọng.","STOP ! Vous vous êtes engagé devant cette voiture. J'ai pris dix ans. Faute grave.","STOPP! Vor das Auto gezogen. Ich bin zehn Jahre gealtert. Schwerer Fehler."],
jSpeed:["Way too fast for that junction. It's a junction, not a racetrack.","Vào giao lộ nhanh quá. Đây là ngã ba, không phải đường đua.","Bien trop vite pour ce carrefour. C'est un carrefour, pas un circuit.","Viel zu schnell für die Kreuzung. Das ist keine Rennstrecke."],
noSig:[["No signal? Do you think everyone's psychic?","Không xi nhan? Bạn nghĩ ai cũng có siêu năng lực à?","Pas de clignotant ? Tout le monde est voyant, peut-être ?","Kein Blinker? Halten Sie alle für Hellseher?"],["Indicator. It's the stalk by your hand. Use it.","Xi nhan. Cái cần ngay cạnh tay bạn đấy. Dùng đi.","Le clignotant. La manette à côté de votre main. Servez-vous-en.","Der Blinker. Der Hebel neben Ihrer Hand. Benutzen Sie ihn."]],
noMirror:[["You changed direction without a mirror check. Again.","Đổi hướng mà không nhìn gương. Lại nữa.","Changement de direction sans rétro. Encore.","Richtungswechsel ohne Spiegelblick. Schon wieder."],["No mirrors before turning. Bold choice.","Rẽ mà không nhìn gương. Liều thật.","Pas de rétro avant de tourner. Audacieux.","Kein Spiegel vor dem Abbiegen. Mutig."]],
rAhead:["Roundabout. Second exit, straight on. No signal going in, give way to the right. Don't make me grab the wheel.","Vòng xuyến. Lối ra thứ hai, đi thẳng. Không xi nhan khi vào, nhường xe bên phải. Đừng bắt tôi phải giành vô lăng.","Rond-point. Deuxième sortie, tout droit. Pas de clignotant en entrant, priorité à droite. Ne m'obligez pas à prendre le volant.","Kreisverkehr. Zweite Ausfahrt, geradeaus. Kein Blinker beim Einfahren, Vorfahrt von rechts. Zwingen Sie mich nicht ans Lenkrad."],
rAheadX:["At the roundabout, take the second exit please.","Tới vòng xuyến, đi lối ra thứ hai nhé.","Au rond-point, prenez la deuxième sortie s'il vous plaît.","Im Kreisverkehr bitte die zweite Ausfahrt nehmen."],
rSlow:["Ease off! Look right. Is it clear? Actually look.","Nhả ga! Nhìn phải. Trống chưa? Nhìn thật đấy nhé.","Levez le pied ! À droite. C'est libre ? Regardez vraiment.","Vom Gas! Rechts schauen. Frei? Richtig hinschauen."],
rGive:["You didn't give way to the right. That's a serious fault. And my blood pressure.","Không nhường xe bên phải. Lỗi nghiêm trọng. Và huyết áp của tôi nữa.","Pas cédé à droite. Faute grave. Et ma tension aussi.","Vorfahrt von rechts missachtet. Schwerer Fehler. Und mein Blutdruck."],
rSig:["First exit's gone. Signal left. Now, not next week.","Qua lối ra đầu rồi. Xi nhan trái. Ngay bây giờ, không phải tuần sau.","Première sortie passée. Clignotant à gauche. Maintenant, pas la semaine prochaine.","Erste Ausfahrt vorbei. Links blinken. Jetzt, nicht nächste Woche."],
exitNoSig:["Left the roundabout with no signal. Classic.","Ra khỏi vòng xuyến không xi nhan. Kinh điển.","Sortie du rond-point sans clignotant. Un classique.","Ohne Blinker raus aus dem Kreisel. Ein Klassiker."],
cancel:["Cancel your signal! The whole street thinks you're turning.","Tắt xi nhan đi! Cả con phố tưởng bạn sắp rẽ.","Coupez le clignotant ! Toute la rue croit que vous tournez.","Blinker aus! Die ganze Straße denkt, Sie biegen ab."],
wrongSig:["Wrong signal! Straight on means no signal going in. Did you read anything?","Sai xi nhan! Đi thẳng thì không bật khi vào. Bạn có học bài không đấy?","Mauvais clignotant ! Tout droit, pas de clignotant en entrant. Vous avez révisé ?","Falscher Blinker! Geradeaus heißt kein Blinker beim Einfahren. Haben Sie gelernt?"],
speed:[["Speed! It's a 30. Thirty. Three-zero.","Tốc độ! Giới hạn 30. Ba mươi. Ba-không.","La vitesse ! C'est 30. Trente.","Tempo! Hier ist 30. Dreißig."],["Ease off. This isn't the motorway.","Giảm ga. Đây không phải cao tốc.","Levez le pied. On n'est pas sur l'autoroute.","Vom Gas. Das ist keine Autobahn."]],
speed2:["Way over the limit. Serious fault. Late for something?","Vượt giới hạn quá xa. Lỗi nghiêm trọng. Trễ hẹn à?","Bien au-dessus de la limite. Faute grave. Vous êtes en retard ?","Weit über dem Limit. Schwerer Fehler. Spät dran?"],
slowNag:["Too slow! The road's clear. Make progress, before I retire.","Chậm quá! Đường trống mà. Đi nhanh lên trước khi tôi về hưu.","Trop lent ! La route est libre. Avancez, avant que je prenne ma retraite.","Zu langsam! Die Straße ist frei. Fahren Sie, bevor ich in Rente gehe."],
keepLeft:[["Keep LEFT! This is Britain.","Đi bên TRÁI! Đây là nước Anh.","À GAUCHE ! On est en Grande-Bretagne.","LINKS halten! Wir sind in Großbritannien."],["Left side. Like we've practised. A hundred times.","Bên trái. Như đã tập. Cả trăm lần rồi.","Côté gauche. Comme on l'a répété. Cent fois.","Linke Seite. Wie hundertmal geübt."]],
kerb:[["You hit the kerb. My poor tyres.","Leo lề rồi. Tội nghiệp mấy cái lốp của tôi.","Le trottoir. Mes pauvres pneus.","Bordstein. Meine armen Reifen."],["Kerb! Steer smoothly, not like you're stirring soup.","Lề! Đánh lái nhẹ nhàng, đừng như đang khuấy nồi canh.","Trottoir ! Braquez en douceur, pas comme si vous touilliez une soupe.","Bordstein! Gleichmäßig lenken, nicht wie beim Suppe umrühren."]],
island:["You drove over the island. It's for flowers, not cars.","Bạn chạy lên đảo giữa. Chỗ đó trồng hoa, không phải cho xe.","Vous avez roulé sur l'îlot. C'est pour les fleurs, pas les voitures.","Über die Mittelinsel gefahren. Die ist für Blumen, nicht für Autos."],
wrongWay:["WRONG WAY! Clockwise! Island on your right! Good grief.","NGƯỢC CHIỀU! Theo chiều kim đồng hồ! Đảo bên phải! Trời đất ơi.","MAUVAIS SENS ! Sens horaire ! L'îlot à droite ! Mon Dieu.","FALSCHE RICHTUNG! Im Uhrzeigersinn! Insel rechts! Meine Güte."],
crash:["You hit a car. Lesson over. I need a lie down.","Bạn đâm xe rồi. Hết buổi. Tôi cần nằm nghỉ.","Vous avez percuté une voiture. Fin de la leçon. Il me faut une sieste.","Sie haben ein Auto gerammt. Stunde vorbei. Ich muss mich hinlegen."],
pull:["Nearly done, thank goodness. Pull up on the left when it's safe.","Sắp xong, ơn trời. Dừng xe sát lề trái khi an toàn.","Presque fini, Dieu merci. Garez-vous à gauche quand c'est sûr.","Fast geschafft, Gott sei Dank. Halten Sie links an, wenn es sicher ist."],
pullX:["Pull up on the left at a convenient place, please.","Dừng xe bên trái ở chỗ thuận tiện nhé.","Arrêtez-vous à gauche à un endroit approprié s'il vous plaît.","Bitte halten Sie links an einer geeigneten Stelle an."],
ahead:["Follow the road ahead.","Đi theo đường phía trước.","Suivez la route.","Folgen Sie der Straße."],
wrongExit:["Wrong way. Not a test fault, but you've ended the route. Well done, I suppose.","Sai đường. Thi không bị trừ, nhưng lộ trình kết thúc. Chúc mừng, chắc vậy.","Mauvaise direction. Pas une faute d'examen, mais l'itinéraire s'arrête. Bravo, j'imagine.","Falsche Richtung. Kein Prüfungsfehler, aber die Route ist vorbei. Gut gemacht, vermutlich."],
idle:[["We haven't got all day. Go!","Không có cả ngày đâu. Đi!","On n'a pas toute la journée. Allez !","Wir haben nicht den ganzen Tag. Los!"],["Are we waiting for the road to move?","Định đợi con đường tự chạy à?","On attend que la route bouge ?","Warten wir, bis die Straße sich bewegt?"],["Hello? The pedal on the right makes it go.","Alo? Bàn đạp bên phải là để xe chạy.","Allô ? La pédale de droite, ça fait avancer.","Hallo? Das rechte Pedal lässt es fahren."]],
nice:[["Hm. Not terrible. Don't let it go to your head.","Hừm. Không tệ. Đừng có tự mãn.","Hm. Pas catastrophique. Ne prenez pas la grosse tête.","Hm. Nicht furchtbar. Bilden Sie sich nichts ein."],["Fine. That was actually decent.","Được. Lần này cũng tạm ổn.","Bon. C'était correct, en fait.","Na gut. Das war sogar ordentlich."],["Look at you, driving like a human.","Ồ, giờ lái như người bình thường rồi đấy.","Regardez-vous, vous conduisez comme un humain.","Sieh an, Sie fahren wie ein Mensch."]],
freeHi:["Free drive. Go anywhere. I'm still watching. Always watching.","Lái tự do. Đi đâu cũng được. Tôi vẫn soi. Lúc nào cũng soi.","Conduite libre. Allez où vous voulez. Je surveille. Toujours.","Freies Fahren. Fahren Sie, wohin Sie wollen. Ich schaue zu. Immer."],
mockHi:["Good afternoon. I'll give you directions; just drive as you normally would. Move off when you're ready.","Chào bạn. Tôi sẽ chỉ đường, bạn cứ lái như bình thường. Sẵn sàng thì xuất phát.","Bonjour. Je vous donnerai les directions, conduisez normalement. Démarrez quand vous êtes prêt.","Guten Tag. Ich gebe Ihnen die Richtungen, fahren Sie ganz normal. Fahren Sie los, wenn Sie bereit sind."],
done:["Thank you, that's the end of the drive.","Cảm ơn, buổi lái kết thúc.","Merci, c'est la fin du trajet.","Danke, die Fahrt ist beendet."],

// ----- unprompted nags (timing set by the "nag" and "mirror" knobs above) -----
nagMirror:[["When did you last check a mirror? Christmas?","Lần cuối bạn nhìn gương là khi nào? Tết năm ngoái à?","Votre dernier coup d'œil au rétro ? À Noël ?","Wann haben Sie zuletzt in den Spiegel geschaut? Weihnachten?"],["Mirrors. Every few seconds. Press M.","Gương. Vài giây một lần. Bấm M.","Les rétros. Toutes les quelques secondes. M.","Spiegel. Alle paar Sekunden. M drücken."]],
nagLimit:[["Creeping up to 30. I can read the speedo too.","Đang lên gần 30 rồi. Tôi cũng đọc được đồng hồ đấy.","On frôle les 30. Je sais lire le compteur aussi.","Wir kriechen an die 30. Ich kann den Tacho auch lesen."]],
nagWobble:[["Stop sawing at the wheel. It's not a violin.","Đừng lắc vô lăng nữa. Không phải đang kéo đàn đâu.","Arrêtez de scier le volant. Ce n'est pas un violon.","Hören Sie auf, am Lenkrad zu sägen. Das ist keine Geige."],["Smooth steering. Smooth. Like butter.","Đánh lái mượt. Mượt. Như bơ.","Direction souple. Souple. Comme du beurre.","Weich lenken. Weich. Wie Butter."]],
nagSlow:[["My nan drives faster than this. On her mobility scooter.","Bà tôi chạy xe lăn điện còn nhanh hơn.","Ma grand-mère va plus vite. En fauteuil électrique.","Meine Oma ist schneller. Mit dem Elektromobil."]],
nagBrake:[["Gently! I've got coffee in here.","Nhẹ thôi! Tôi đang cầm cà phê.","Doucement ! J'ai un café.","Sanft! Ich habe Kaffee in der Hand."],["Brake earlier, not harder.","Phanh sớm hơn, đừng phanh gấp.","Freinez plus tôt, pas plus fort.","Früher bremsen, nicht stärker."]],
nagGen:[["Eyes on the road, not on me.","Nhìn đường, đừng nhìn tôi.","Les yeux sur la route, pas sur moi.","Augen auf die Straße, nicht auf mich."],["Hands at ten to two. Not ten past whenever.","Tay ở vị trí 10 giờ 10. Không phải giờ nào cũng được.","Les mains à 10 h 10. Pas à n'importe quelle heure.","Hände auf zehn vor zwei. Nicht auf irgendwann."],["Breathe. Then drive properly.","Thở đi. Rồi lái cho đàng hoàng.","Respirez. Puis conduisez correctement.","Atmen. Dann ordentlich fahren."],["I had three coffees for this lesson.","Tôi uống ba ly cà phê cho buổi học này đấy.","J'ai bu trois cafés pour cette leçon.","Ich hatte drei Kaffee für diese Stunde."],["Plan ahead. Look further than the bonnet.","Nhìn xa ra. Xa hơn cái nắp capô.","Anticipez. Regardez plus loin que le capot.","Vorausschauen. Weiter als bis zur Motorhaube."],["Is this a driving lesson or a sightseeing tour?","Đây là buổi học lái hay đi du lịch ngắm cảnh?","C'est une leçon de conduite ou une visite guidée ?","Ist das eine Fahrstunde oder eine Stadtrundfahrt?"]],
wxRain:["Rain. Double your gaps and brake early. Wipers, obviously.","Trời mưa. Giữ khoảng cách gấp đôi, phanh sớm. Gạt mưa nữa, hiển nhiên.","Pluie. Doublez les distances, freinez tôt. Essuie-glaces, évidemment.","Regen. Abstand verdoppeln, früh bremsen. Scheibenwischer, natürlich."],
wxSnow:["Snow. Gentle on everything. Stopping can take ten times longer.","Tuyết rơi. Nhẹ nhàng với mọi thứ. Quãng phanh có thể dài gấp mười.","Neige. Tout en douceur. Le freinage peut être dix fois plus long.","Schnee. Alles sanft. Der Bremsweg kann zehnmal länger sein."],
wxFog:["Fog. Dipped headlights, slow down, and use your ears too.","Sương mù. Bật đèn cốt, đi chậm, và dùng cả tai nữa.","Brouillard. Feux de croisement, ralentissez, écoutez aussi.","Nebel. Abblendlicht, langsamer, und Ohren auf."],
wxNight:["Night. Headlights on. And no, I can't see better than you.","Ban đêm. Bật đèn. Và không, tôi cũng không nhìn rõ hơn bạn đâu.","Nuit. Phares allumés. Et non, je ne vois pas mieux que vous.","Nacht. Licht an. Und nein, ich sehe auch nicht besser als Sie."],

// ----- Settings quips (the coach reacts when you change things) -----
qLook:[["New look. Same standards.","Ngoại hình mới. Tiêu chuẩn vẫn vậy.","Nouveau look. Mêmes exigences.","Neuer Look. Gleiche Ansprüche."],["Very nice. Now let's talk about your driving.","Đẹp đấy. Giờ nói về cách bạn lái xe đi.","Très joli. Parlons maintenant de votre conduite.","Sehr schön. Reden wir jetzt über Ihr Fahren."],["Do I look approachable? Good. I'm not.","Trông tôi dễ gần à? Tốt. Nhưng không phải đâu.","J'ai l'air sympa ? Tant mieux. Je ne le suis pas.","Sehe ich nett aus? Gut. Bin ich nicht."]],
qGlasses:[["Glasses on. Now I can see every mistake.","Đeo kính rồi. Giờ tôi thấy rõ từng lỗi.","Lunettes mises. Je vois chaque erreur maintenant.","Brille auf. Jetzt sehe ich jeden Fehler."]],
qCalm:[["Calm mode. Fine. I'll sigh quietly.","Chế độ nhẹ nhàng. Được. Tôi sẽ thở dài khe khẽ.","Mode calme. Soit. Je soupirerai en silence.","Ruhiger Modus. Na gut. Ich seufze leise."]],
qNormal:[["Normal. Grumpy, but fair.","Bình thường. Khó chịu nhưng công bằng.","Normal. Grincheux, mais juste.","Normal. Grantig, aber fair."]],
qStrict:[["Strict mode. Oh, we're going to have fun.","Chế độ khó tính. Ồ, sẽ vui đây.","Mode strict. Oh, on va bien s'amuser.","Strenger Modus. Oh, das wird lustig."]],
qEnv:[["Lovely weather for mistakes.","Thời tiết đẹp để mắc lỗi đấy.","Un temps idéal pour les erreurs.","Herrliches Wetter für Fehler."],["Conditions changed. Your excuses didn't.","Điều kiện đổi rồi. Lý do của bạn thì không.","Les conditions changent. Pas vos excuses.","Die Bedingungen ändern sich. Ihre Ausreden nicht."]],
qSnow:[["Snow? Brilliant. Bring a blanket.","Tuyết à? Tuyệt. Mang chăn theo nhé.","De la neige ? Génial. Prenez une couverture.","Schnee? Großartig. Decke mitnehmen."]],
qName:[["{n}? Fine. That's on the badge now.","{n} à? Được. Giờ ghi lên bảng tên rồi.","{n} ? D'accord. C'est sur le badge maintenant.","{n}? Na gut. Steht jetzt auf dem Namensschild."]],
qTheme:[["Lights on, lights off. Still grumpy.","Bật đèn, tắt đèn. Tôi vẫn khó chịu.","Clair ou sombre. Toujours grincheux.","Hell oder dunkel. Immer noch grantig."]]
};

// ---------- Site + SEO ----------
// SITE_URL: the public address once you have a domain, e.g. 'https://driveaicoach.co.uk' (no trailing slash).
// When it's set, run `node build.js` to write absolute canonical/hreflang links and sitemap.xml.
DC.SITE_URL='https://drive-with-ai-coach.pages.dev';
// Link used for this app in "More apps from our family"
DC.APP_URL='https://drive-with-ai-coach.pages.dev/';
// Page titles and descriptions for search engines and link previews (EN, VI, FR, DE)
DC.SEO = {
home:{t:["Drive with AI Coach – UK driving simulator to pass your practical test","Drive with AI Coach – Mô phỏng lái xe UK để thi đậu bài thi thực hành","Drive with AI Coach – Simulateur de conduite britannique pour réussir l'examen pratique","Drive with AI Coach – Britischer Fahrsimulator für die praktische Prüfung"],
 d:["Practise UK driving in 3D at home. A grumpy AI coach marks you like a DVSA examiner through junctions, roundabouts and mock tests. Free, in 4 languages.","Luyện lái xe theo luật UK trong 3D ngay tại nhà. HLV AI khó tính chấm điểm như giám khảo DVSA qua ngã ba, vòng xuyến và thi thử. Miễn phí, 4 ngôn ngữ.","Entraînez-vous à la conduite britannique en 3D chez vous. Un coach IA grincheux vous note comme un examinateur DVSA : carrefours, ronds-points, examens blancs. Gratuit, en 4 langues.","Üben Sie britisches Fahren in 3D zu Hause. Ein grantiger KI-Coach bewertet Sie wie ein DVSA-Prüfer: Kreuzungen, Kreisverkehre, Probeprüfungen. Kostenlos, in 4 Sprachen."]},
journey:{t:["Learning journey: every skill for the UK practical driving test | Drive with AI Coach","Lộ trình học: mọi kỹ năng cho bài thi lái xe thực hành UK | Drive with AI Coach","Parcours : toutes les compétences de l'examen pratique britannique | Drive with AI Coach","Lernpfad: alle Fähigkeiten für die britische Fahrprüfung | Drive with AI Coach"],
 d:["Your step-by-step road to the UK practical driving test: moving off, junctions, roundabouts, manoeuvres, hazards and a full mock test.","Lộ trình từng bước tới bài thi thực hành UK: xuất phát, giao lộ, vòng xuyến, đỗ xe, tình huống nguy hiểm và thi thử đầy đủ.","Votre route pas à pas vers l'examen pratique britannique : démarrage, carrefours, ronds-points, manœuvres, dangers et examen blanc complet.","Ihr Weg Schritt für Schritt zur britischen Fahrprüfung: Anfahren, Kreuzungen, Kreisverkehre, Manöver, Gefahren und komplette Probeprüfung."]},
settings:{t:["Settings: weather, night driving and your AI coach | Drive with AI Coach","Cài đặt: thời tiết, lái đêm và HLV AI | Drive with AI Coach","Réglages : météo, conduite de nuit et votre coach IA | Drive with AI Coach","Einstellungen: Wetter, Nachtfahrt und Ihr KI-Coach | Drive with AI Coach"],
 d:["Choose day, dusk or night, rain, fog or snow, a petrol or electric car, and customise your 3D AI driving coach's look, voice and strictness.","Chọn ban ngày, hoàng hôn hay ban đêm, mưa, sương mù hay tuyết, xe xăng hay xe điện, và tuỳ chỉnh ngoại hình, giọng nói, độ khó tính của HLV AI 3D.","Choisissez jour, crépuscule ou nuit, pluie, brouillard ou neige, voiture essence ou électrique, et personnalisez l'apparence, la voix et l'exigence de votre coach IA 3D.","Wählen Sie Tag, Dämmerung oder Nacht, Regen, Nebel oder Schnee, Benziner oder E-Auto, und passen Sie Aussehen, Stimme und Strenge Ihres 3D-KI-Coachs an."]},
about:{t:["About Drive with AI Coach – made by Ezy House and Sasha Nguyen","Giới thiệu Drive with AI Coach – bởi Ezy House và Sasha Nguyen","À propos de Drive with AI Coach – par Ezy House et Sasha Nguyen","Über Drive with AI Coach – von Ezy House und Sasha Nguyen"],
 d:["Why we built a 3D UK driving simulator with an AI coach, plus more learning apps from our family: Driving Theory Full AI, World Passport and more.","Vì sao chúng tôi làm trình mô phỏng lái xe UK 3D với HLV AI, cùng các app học tập khác: Driving Theory Full AI, World Passport và hơn nữa.","Pourquoi nous avons créé un simulateur de conduite 3D avec un coach IA, et d'autres applis de la famille : Driving Theory Full AI, World Passport et plus.","Warum wir einen britischen 3D-Fahrsimulator mit KI-Coach gebaut haben, plus weitere Lern-Apps: Driving Theory Full AI, World Passport und mehr."]},
privacy:{t:["Privacy policy | Drive with AI Coach","Chính sách quyền riêng tư | Drive with AI Coach","Politique de confidentialité | Drive with AI Coach","Datenschutzerklärung | Drive with AI Coach"],
 d:["How Drive with AI Coach handles your data: no account, progress stored only in your browser, no advertising or tracking cookies.","Cách Drive with AI Coach xử lý dữ liệu: không cần tài khoản, tiến độ chỉ lưu trong trình duyệt, không cookie quảng cáo hay theo dõi.","Comment Drive with AI Coach traite vos données : pas de compte, progression stockée dans votre navigateur, ni cookies publicitaires ni de suivi.","Wie Drive with AI Coach mit Ihren Daten umgeht: kein Konto, Fortschritt nur im Browser, keine Werbe- oder Tracking-Cookies."]}
};

// ---------- Fault catalogue (DVSA DL25 categories) ----------
const HC1='https://www.gov.uk/guidance/the-highway-code/using-the-road-159-to-203';
const HC2='https://www.gov.uk/guidance/the-highway-code/general-rules-techniques-and-advice-for-all-drivers-and-riders-103-to-158';
DC.FN = {
moveOff:[["Move off – safety","Xuất phát – an toàn","Démarrage – sécurité","Anfahren – Sicherheit"],HC1],
mirrors:[["Use of mirrors – change direction","Dùng gương – đổi hướng","Rétroviseurs – changement de direction","Spiegel – Richtungswechsel"],HC1],
signalsN:[["Signals – necessary","Xi nhan – cần thiết","Clignotants – nécessaires","Blinker – erforderlich"],HC2],
signalsC:[["Signals – correctly / cancelled","Xi nhan – đúng / tắt","Clignotants – corrects / annulés","Blinker – korrekt / zurückgestellt"],HC2],
jSpeed:[["Junctions – approach speed","Giao lộ – tốc độ tiếp cận","Intersections – vitesse d'approche","Kreuzungen – Annäherung"],HC1],
jObs:[["Junctions – observation","Giao lộ – quan sát","Intersections – observation","Kreuzungen – Beobachtung"],HC1],
speed:[["Use of speed","Kiểm soát tốc độ","Vitesse","Geschwindigkeit"],HC2],
progress:[["Progress – appropriate speed","Tiến độ – tốc độ phù hợp","Allure – vitesse adaptée","Zügiges Fahren"],HC2],
position:[["Positioning – normal driving","Vị trí – lái bình thường","Placement – conduite normale","Fahrbahnposition"],HC1],
control:[["Control – steering","Điều khiển – đánh lái","Contrôle – direction","Kontrolle – Lenkung"],HC2],
signs:[["Response to signs – road markings","Tuân thủ biển báo – vạch kẻ","Signalisation – marquages","Verkehrszeichen – Markierungen"],HC1],
awareness:[["Awareness and planning","Nhận biết và dự đoán","Anticipation","Vorausschau und Planung"],HC1]
};

// ---------- Learning journey (1 = playable lesson, 2 = mock test, 0 = coming soon) ----------
DC.JOURNEY = [
[["Basics","Cơ bản","Les bases","Grundlagen"],[
 [["Moving off and stopping","Xuất phát và dừng xe","Démarrer et s'arrêter","Anfahren und Anhalten"],1],
 [["Normal driving and speed limits","Lái bình thường và giới hạn tốc độ","Conduite normale et limites","Normales Fahren und Tempolimits"],1],
 [["Mirrors and signals (MSM)","Gương và xi nhan (MSM)","Rétroviseurs et clignotants (MSM)","Spiegel und Blinker (MSM)"],1]]],
[["Junctions","Giao lộ","Intersections","Kreuzungen"],[
 [["T-junction, turn left","Ngã ba, rẽ trái","Intersection en T, à gauche","T-Kreuzung, links"],1],
 [["T-junction, turn right","Ngã ba, rẽ phải","Intersection en T, à droite","T-Kreuzung, rechts"],0],
 [["Crossroads","Ngã tư","Carrefours","Kreuzungen"],0],
 [["Traffic lights and box junctions","Đèn giao thông và ô vàng","Feux et cases jaunes","Ampeln und gelbe Kreuzungsfelder"],0]]],
[["Roundabouts","Vòng xuyến","Ronds-points","Kreisverkehre"],[
 [["Roundabout, straight on","Vòng xuyến, đi thẳng","Rond-point, tout droit","Kreisverkehr, geradeaus"],1],
 [["Roundabout, turn right","Vòng xuyến, rẽ phải","Rond-point, à droite","Kreisverkehr, rechts"],0],
 [["Mini and multi-lane roundabouts","Vòng xuyến mini và nhiều làn","Mini-ronds-points et multivoies","Mini- und mehrspurige Kreisverkehre"],0]]],
[["Manoeuvres","Kỹ năng đỗ xe","Manœuvres","Manöver"],[
 [["Parallel park","Đỗ song song","Créneau","Längs einparken"],0],
 [["Bay park, forward and reverse","Đỗ vào ô, tiến và lùi","Stationnement en bataille","Einparken in Parklücke"],0],
 [["Pull up on the right and reverse","Dừng bên phải và lùi","S'arrêter à droite et reculer","Rechts anhalten und zurücksetzen"],0],
 [["Emergency stop","Phanh khẩn cấp","Arrêt d'urgence","Gefahrbremsung"],0]]],
[["Roads and hazards","Đường và tình huống nguy hiểm","Routes et dangers","Straßen und Gefahren"],[
 [["Pedestrian crossings","Vạch qua đường","Passages piétons","Fußgängerüberwege"],0],
 [["Dual carriageways, 70 mph","Đường đôi, 70 mph","Voies express, 70 mph","Schnellstraßen, 70 mph"],0],
 [["Rural roads and bends","Đường quê và khúc cua","Routes de campagne et virages","Landstraßen und Kurven"],0],
 [["Night and bad weather","Ban đêm và thời tiết xấu","Nuit et mauvais temps","Nacht und schlechtes Wetter"],0]]],
[["Test day","Ngày thi","Jour de l'examen","Prüfungstag"],[
 [["Show me, tell me questions","Câu hỏi Show me, tell me","Questions Show me, tell me","Show-me-tell-me-Fragen"],0],
 [["Independent driving (sat nav)","Lái độc lập (GPS)","Conduite autonome (GPS)","Selbstständiges Fahren (Navi)"],0],
 [["Full mock test","Thi thử đầy đủ","Examen blanc complet","Komplette Probeprüfung"],2]]]
];

// ---------- Lesson 0 cockpit hotspots: id, point in car, title, text, car ('' = both) ----------
DC.HOT = [
['seat',[0.38,0.95,0.3],["Cockpit drill (DSSSM)","Kiểm tra buồng lái (DSSSM)","Contrôle du poste (DSSSM)","Cockpit-Check (DSSSM)"],["Before every drive: Doors shut, Seat adjusted so you reach the pedals, Steering wheel position, Seatbelt on, Mirrors set.","Trước mỗi lần lái: Cửa đóng chặt, chỉnh Ghế để với tới bàn đạp, chỉnh Vô lăng, thắt Dây an toàn, chỉnh Gương.","Avant chaque trajet : portières fermées, siège réglé pour atteindre les pédales, volant réglé, ceinture bouclée, rétroviseurs ajustés.","Vor jeder Fahrt: Türen zu, Sitz so einstellen, dass Sie die Pedale erreichen, Lenkrad einstellen, Gurt anlegen, Spiegel einstellen."],''],
['wheel',[0.38,0.98,-0.42],["Steering wheel","Vô lăng","Volant","Lenkrad"],["In the UK the driver sits on the right. Hold the wheel at ten to two or quarter to three and use push-pull steering.","Ở UK tài xế ngồi bên phải. Cầm vô lăng ở vị trí 10 giờ 10 hoặc 9 giờ 15 và đánh lái kiểu kéo-đẩy.","Au Royaume-Uni, le conducteur est à droite. Tenez le volant à 10 h 10 ou 9 h 15 et tournez en tirer-pousser.","In Großbritannien sitzt der Fahrer rechts. Halten Sie das Lenkrad auf zehn vor zwei oder Viertel vor drei und lenken Sie mit Schiebe-Zieh-Technik."],''],
['stalks',[0.62,0.97,-0.5],["Indicators and wipers","Cần xi nhan và gạt mưa","Clignotants et essuie-glaces","Blinker und Scheibenwischer"],["On most UK cars the indicator stalk is on the right of the wheel and the wipers on the left. Up for right, down for left.","Trên hầu hết xe UK, cần xi nhan ở bên phải vô lăng, cần gạt mưa bên trái. Gạt lên là phải, gạt xuống là trái.","Sur la plupart des voitures britanniques, le commodo des clignotants est à droite du volant, les essuie-glaces à gauche. Vers le haut pour droite, vers le bas pour gauche.","Bei den meisten britischen Autos ist der Blinkerhebel rechts vom Lenkrad, die Wischer links. Hoch für rechts, runter für links."],''],
['mirrors',[0,1.33,-0.62],["Mirrors","Gương","Rétroviseurs","Spiegel"],["The interior mirror shows behind you; door mirrors show the sides. Check them before you signal, change speed or change direction.","Gương trong xe cho thấy phía sau; gương cửa cho thấy hai bên. Nhìn gương trước khi xi nhan, đổi tốc độ hay đổi hướng.","Le rétroviseur intérieur montre l'arrière, les rétroviseurs extérieurs les côtés. Regardez-les avant de signaler, changer de vitesse ou de direction.","Der Innenspiegel zeigt nach hinten, die Außenspiegel die Seiten. Prüfen Sie sie vor dem Blinken, Tempo- oder Richtungswechsel."],''],
['dash',[0.38,1.07,-0.62],["Dashboard: rev counter and fuel","Bảng đồng hồ: vòng tua và xăng","Tableau de bord : compte-tours et carburant","Armaturen: Drehzahl und Tank"],["Speedometer in mph, rev counter to judge gear changes, fuel gauge and warning lights.","Đồng hồ tốc độ theo mph, đồng hồ vòng tua để biết lúc chuyển số, đồng hồ xăng và đèn cảnh báo.","Compteur en mph, compte-tours pour les changements de vitesse, jauge à carburant et voyants.","Tacho in mph, Drehzahlmesser zum Schalten, Tankanzeige und Warnleuchten."],'petrol'],
['dash',[0.38,1.07,-0.62],["Dashboard: battery and power","Bảng đồng hồ: pin và công suất","Tableau de bord : batterie et puissance","Armaturen: Akku und Leistung"],["Speed in mph, battery level and range, and a power meter that shows when regenerative braking is charging the battery.","Tốc độ theo mph, mức pin và quãng đường còn lại, đồng hồ công suất cho biết khi phanh tái sinh đang sạc pin.","Vitesse en mph, niveau de batterie et autonomie, et un indicateur de puissance qui montre quand le freinage régénératif recharge.","Tempo in mph, Akkustand und Reichweite sowie eine Leistungsanzeige, die zeigt, wann Rekuperation den Akku lädt."],'ev'],
['pedals',[0.38,0.32,-0.92],["Pedals: clutch, brake, accelerator","Bàn đạp: côn, phanh, ga","Pédales : embrayage, frein, accélérateur","Pedale: Kupplung, Bremse, Gas"],["Left to right: clutch, brake, accelerator (C B A). Left foot for the clutch only, right foot for brake and accelerator.","Từ trái sang phải: côn, phanh, ga (C B A). Chân trái chỉ đạp côn, chân phải đạp phanh và ga.","De gauche à droite : embrayage, frein, accélérateur. Pied gauche pour l'embrayage seulement, pied droit pour frein et accélérateur.","Von links nach rechts: Kupplung, Bremse, Gas. Linker Fuß nur für die Kupplung, rechter Fuß für Bremse und Gas."],'petrol'],
['pedals',[0.38,0.32,-0.92],["Pedals: brake and accelerator","Bàn đạp: phanh và ga","Pédales : frein et accélérateur","Pedale: Bremse und Gas"],["Only two pedals, both for the right foot. Lifting off the accelerator slows you down through regenerative braking.","Chỉ có hai bàn đạp, đều dùng chân phải. Nhả ga là xe tự giảm tốc nhờ phanh tái sinh.","Seulement deux pédales, toutes deux pour le pied droit. Relâcher l'accélérateur ralentit grâce au freinage régénératif.","Nur zwei Pedale, beide für den rechten Fuß. Gas wegnehmen bremst durch Rekuperation."],'ev'],
['gear',[0.08,0.8,-0.3],["Gear lever (manual)","Cần số (số sàn)","Levier de vitesses (manuelle)","Schalthebel (Schaltgetriebe)"],["Five or six gears plus reverse. Pass your test in a manual and you can drive both manual and automatic cars.","5 hoặc 6 số cộng số lùi. Thi đậu bằng xe số sàn thì được lái cả xe số sàn lẫn số tự động.","Cinq ou six vitesses plus la marche arrière. Réussir le permis en manuelle permet de conduire manuelles et automatiques.","Fünf oder sechs Gänge plus Rückwärtsgang. Mit einer Prüfung im Schaltwagen dürfen Sie beides fahren."],'petrol'],
['gear',[0.08,0.74,-0.3],["Drive selector (automatic)","Cần chọn chế độ (số tự động)","Sélecteur (automatique)","Fahrstufenwahl (Automatik)"],["P park, R reverse, N neutral, D drive. A test in an automatic or electric car only lets you drive automatics.","P đỗ, R lùi, N số mo, D chạy. Thi bằng xe tự động hoặc xe điện thì chỉ được lái xe số tự động.","P parking, R marche arrière, N neutre, D marche avant. Un permis en automatique ou électrique ne permet que les automatiques.","P Parken, R Rückwärts, N Neutral, D Fahren. Eine Prüfung im Automatik- oder E-Auto erlaubt nur Automatik."],'ev'],
['hand',[0.08,0.72,0.05],["Handbrake","Phanh tay","Frein à main","Handbremse"],["Pull it up to secure the car when you stop for more than a moment, and on hills.","Kéo lên để giữ xe khi dừng lâu hơn vài giây và khi đỗ dốc.","Tirez-le pour immobiliser la voiture lors d'un arrêt prolongé et en côte.","Hochziehen, um das Auto bei längerem Halt und am Berg zu sichern."],'petrol'],
['hand',[0.08,0.69,0.05],["Electronic parking brake","Phanh tay điện tử","Frein de parking électrique","Elektrische Parkbremse"],["A switch instead of a lever. Many cars release it automatically when you pull away.","Là một nút bấm thay vì cần kéo. Nhiều xe tự nhả khi bạn cho xe chạy.","Un bouton au lieu d'un levier. Beaucoup de voitures le desserrent automatiquement au démarrage.","Ein Schalter statt eines Hebels. Viele Autos lösen ihn beim Anfahren automatisch."],'ev'],
['tutor',[-0.38,1.32,0.32],["Your coach's seat","Ghế của HLV","Le siège du coach","Platz des Coachs"],["Your coach sits on the left. Many tuition cars have dual controls so the coach can brake for you. They will mention it.","HLV ngồi bên trái. Nhiều xe tập lái có phanh phụ để HLV phanh giúp bạn. Và sẽ nhắc mãi chuyện đó.","Le moniteur est assis à gauche. Beaucoup de voitures-écoles ont des doubles commandes pour freiner à votre place.","Der Fahrlehrer sitzt links. Viele Fahrschulautos haben eine Doppelbremse."],'']
];
