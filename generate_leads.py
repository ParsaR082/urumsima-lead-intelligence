# -*- coding: utf-8 -*-
import csv
import zipfile
import xml.sax.saxutils

data = [
    {
        "id": 1,
        "name": "Café Frischhut (Die Schmalznudel)",
        "category": "کافه و شیرینی‌پزی سنتی بایرن (Gastro / Café)",
        "city": "München",
        "state": "Bayern",
        "address": "Prälat-Zistl-Straße 8, 80331 München",
        "phone": "+49 89 2603146",
        "email": "فاقد ایمیل آنلاین (ارتباط تلفنی / حضوری)",
        "website": "فاقد وب‌سایت رسمی (صرفاً پروفایل گوگل مپ)",
        "stats": "امتیاز 4.6★ با بیش از ۳,۵۰۰ نظر در گوگل مپ",
        "why_great": "از سال ۱۹۷۳ در قلب بازار ویکتوآلین‌مارکت مونیخ فعال است. شهرت جهانی در پخت شیرینی‌های محلی Schmalznudel دارد و همواره صف‌های طولانی گردشگران و مردم محلی جلوی آن تشکیل می‌شود.",
        "flaws": "هیچ‌گونه حضور وبی مستقلی ندارد. مشتریان برای اطلاع از ساعات کاری، منو و آلرژن‌ها به تصاویر نامنظم بارگذاری‌شده توسط کاربران گوگل متکی هستند.",
        "pitch": "طراحی یک لندینگ‌پیج شیک با تم تاریخی و اصیل، ارائه منوی چندزبانه برای انبوه توریست‌های مونیخ و کاهش تماس‌های تلفنی مکرر برای ساعت کار."
    },
    {
        "id": 2,
        "name": "Hühnerhaus 36",
        "category": "فست‌فود کالت و بریانی مرغ (Gastronomie / Imbiss)",
        "city": "Berlin",
        "state": "Berlin",
        "address": "Skalitzer Straße 95A, 10997 Berlin (Görlitzer Park)",
        "phone": "+49 176 10027959",
        "email": "فاقد ایمیل آنلاین (ارتباط تلفنی مستقیم)",
        "website": "فاقد وب‌سایت مستقل رسمی",
        "stats": "امتیاز 4.4★ با بیش از ۴,۲۰۰ نظر در گوگل مپ",
        "why_great": "نماد غذای خیابانی شبانه در کرویتسبرگ برلین با صف‌های مداوم در ۲۴ ساعت شبانه‌روز و هزاران مشتری وفادار روزانه.",
        "flaws": "فاقد منوی آنلاین رسمی و قیمت‌گذاری شفاف است؛ ثبت سفارش آنلاین بیرون‌بر ندارد و به پلتفرم‌های دلیوری با کمیسیون ۳۰ درصدی وابسته است.",
        "pitch": "راه‌اندازی وب‌سایت مدرن سفارش مستقیم اینترنتی (Click & Collect) برای سفارش‌های تلفنی و بیرون‌بر و حفظ سود کامل بدون واسطه."
    },
    {
        "id": 3,
        "name": "Musashi",
        "category": "سوشی‌بار اصیل ژاپنی (Japanisches Restaurant)",
        "city": "Berlin",
        "state": "Berlin",
        "address": "Kottbusser Damm 102, 10967 Berlin",
        "phone": "+49 30 6932042",
        "email": "فاقد ایمیل آنلاین (ارتباط تلفنی مستقیم)",
        "website": "فاقد وب‌سایت رسمی",
        "stats": "امتیاز 4.5★ با بیش از ۱,۵۰۰ نظر در گوگل مپ",
        "why_great": "بیش از ۳۰ سال فعالیت مداوم در مرز نویکلن و کرویتسبرگ؛ یکی از مشهورترین غذاخوری‌های سنتی ژاپنی با کیفیت بالا و قیمت منصفانه که صندلی خالی در آن پیدا نمی‌شود.",
        "flaws": "هیچ وب‌سایتی برای مشاهده منو، ترکیب سوشی‌ها و قیمت‌ها وجود ندارد؛ رزرو میز به روش‌های کاملاً سنتی و دستی انجام می‌شود.",
        "pitch": "ساخت یک وب‌سایت مینی‌مال با دیزاین ژاپنی و منوی مدرن سازگار با موبایل، به همراه سیستم نوبت‌دهی و رزرو خودکار میزهای محدود."
    },
    {
        "id": 4,
        "name": "Gaststätte Max Stark",
        "category": "رستوران سنتی و میخانه آبجوی کلش (Traditionelles Brauhaus)",
        "city": "Köln",
        "state": "Nordrhein-Westfalen",
        "address": "Ursulagartenstraße 18, 50668 Köln",
        "phone": "+49 221 2005660",
        "email": "kontakt@max-stark.de",
        "website": "http://www.max-stark.com",
        "stats": "امتیاز 4.6★ با بیش از ۲,۵۰۰ نظر در گوگل مپ",
        "why_great": "از محبوب‌ترین و اصیل‌ترین رستوران‌های سنتی کلن با سرو غذای راینلاندی و آبجوی کلش؛ هر شب پر از مشتری است و بدون رزرو قبلی جا ندارد.",
        "flaws": "وب‌سایت فاجعه‌بار اواخر دهه ۱۹۹۰ میلادی با جداول HTML منسوخ، استفاده از گیف‌های قدیمی، پروتکل ناامن HTTP و عدم ریسپانسیو بودن در موبایل.",
        "pitch": "ارتقای امنیتی به HTTPS، بازطراحی موبایل‌محور و پیاده‌سازی سیستم رزرواسیون آنلاین جهت کاهش فشار تماس‌های تلفنی بر پرسنل سالن."
    },
    {
        "id": 5,
        "name": "Curry Baude",
        "category": "کاری‌فورست سنتی دست‌ساز (Traditions-Imbiss)",
        "city": "Berlin",
        "state": "Berlin",
        "address": "Badstraße 1-5, 13357 Berlin (U-Bhf Gesundbrunnen)",
        "phone": "+49 30 4941414",
        "email": "reina.lehmann@online.de",
        "website": "http://www.curry-baude.de",
        "stats": "امتیاز 4.5★ با بیش از ۲,۰۰۰ نظر در گوگل مپ",
        "why_great": "از سال ۱۹۸۹ توسط استاد قصاب رینا لیمن اداره می‌شود و سس و سوسیس اختصاصی تولید می‌کند؛ شهرت فراوان در رسانه‌های سراسری آلمان دارد.",
        "flaws": "سایت وب ۱.۰ مربوط به سال ۲۰۰۰، پروتکل ناامن HTTP، عدم نمایش صحیح در گوشی و نبود فروشگاه برای محصولات اختصاصی.",
        "pitch": "طراحی وب‌سایت اشتهابرانگیز فود با فروشگاه اینترنتی جهت فروش بسته‌های شیشه‌ای سس سکرت و سوسیس به کل آلمان."
    },
    {
        "id": 6,
        "name": "Gaststätte Röhrl",
        "category": "قدیمی‌ترین مسافرخانه پیوسته جهان (رسمی گینس)",
        "city": "Sinzing / Eilsbrunn",
        "state": "Bayern",
        "address": "Regensburger Straße 3, 93161 Eilsbrunn",
        "phone": "+49 9404 2112",
        "email": "info@gaststaette-roehrl.de",
        "website": "https://www.gaststaette-roehrl.de",
        "stats": "امتیاز 4.5★ با بیش از ۱,۳۰۰ نظر در گوگل مپ (ثبت در کتاب گینس)",
        "why_great": "فعال از سال ۱۶۵۸ تحت مدیریت پیوسته یک خاندان؛ ثبت‌شده رسمی در گینس با اعتبار جهانی و جذب هزاران گردشگر فرهنگی از تمام قاره‌ها.",
        "flaws": "استفاده از سیستم فریم‌های قدیمی دهه ۲۰۰۰ با لینک مضحک 'Website - Desktop Version' و تجربه کاربری به شدت ضعیف روی موبایل.",
        "pitch": "بازطراحی پرمیوم هویت برند میراث جهانی به همراه موتور رزرواسیون چندزبانه اتاق‌های اقامتی و سالن‌های جشن تاریخی."
    },
    {
        "id": 7,
        "name": "Bäckerei & Konditorei Hacker",
        "category": "نانوایی و شیرینی‌پزی دست‌ساز (Handwerksbäckerei)",
        "city": "Berlin",
        "state": "Berlin",
        "address": "Stargarder Straße 69, 10437 Berlin",
        "phone": "+49 30 4455173",
        "email": "فاقد ایمیل وب‌سایت (صفحه اینستاگرام @baeckerei.hacker)",
        "website": "فاقد وب‌سایت مستقل",
        "stats": "امتیاز 4.6★ در گوگل و صف‌های صبحگاهی صدها مشتری",
        "why_great": "نانوایی سنتی با دستورپخت‌های نوستالژیک برلین شرقی و نان‌های خمیرترش اصیل؛ پاتوق روزانه اهالی منطقه مرفه پرنتسلاور برگ.",
        "flaws": "عدم وجود وب‌سایت جهت مشاهده لیست نان‌های روزانه، کاتالوگ شیرینی‌ها، آلرژن‌ها و پذیرش سفارش کترینگ.",
        "pitch": "راه‌اندازی سایت کرافت بیکری مدرن با ماژول پیش‌سفارش اینترنتی برای کارمندان اداری و خانواده‌های منطقه جهت تحویل بدون صف."
    },
    {
        "id": 8,
        "name": "Konditorei Café Erbshäuser",
        "category": "قنادی دربار سلطنتی باواریا (Hoflieferant)",
        "city": "München",
        "state": "Bayern",
        "address": "Glückstraße 1, 80333 München",
        "phone": "+49 89 285465",
        "email": "bestellung@konditorei-erbshaeuser.de",
        "website": "https://www.cafe-erbshaeuser.de",
        "stats": "امتیاز 4.5★ و تحسین‌شده در مجلات تخصصی آشپزی اروپا",
        "why_great": "تأسیس ۱۸۷۵، مبدع رسمی کیک شاهزاده لئوپولد (Prinzregententorte) در سال ۱۸۸۶ و تأمین‌کننده دربار باواریا با مشتریان اشرافی و لوکس.",
        "flaws": "سایت عتیقه و کاملاً استاتیک؛ فاقد فروشگاه آنلاین خودکار است و سفارش کیک‌های گران‌قیمت باید با تلفن یا ایمیل دستی هماهنگ شود!",
        "pitch": "پیاده‌سازی فروشگاه لوکس D2C برای ارسال پستی کیک پرنس‌رگنت در جعبه‌های چوبی کادویی به سراسر آلمان و اروپا."
    },
    {
        "id": 9,
        "name": "Metzgerei Schäbitz",
        "category": "قصابی سنتی دست‌ساز (Traditionsmetzgerei)",
        "city": "München",
        "state": "Bayern",
        "address": "Viktualienmarkt Abt. III, Stand 11/12, 80331 München",
        "phone": "+49 89 2608461",
        "email": "info@schaebitzamviktualienmarkt.de",
        "website": "https://www.schaebitzamviktualienmarkt.de",
        "stats": "امتیاز 4.4★ و پاتوق روزانه صدها تاجر و کارمند مرکز شهر مونیخ",
        "why_great": "از سال ۱۹۵۲ در گران‌ترین بازار روباز آلمان مستقر است و کانتر غذای گرم آن (Heiße Theke) یکی از پرفروش‌ترین‌های مونیخ است.",
        "flaws": "طراحی‌شده با قالب‌های خشک CM4all، عکس‌های تار، ساختار ایستا و فقدان امکان پیش‌خرید پک‌های گوشت یا ساندویچ ظهر.",
        "pitch": "بازطراحی جذاب با تاکید بر ارگانیک بودن محصولات باواریا، منوی آنلاین ناهار و سیستم سفارش کترینگ برای دفاتر اداری اطراف."
    },
    {
        "id": 10,
        "name": "Schreinerei Güldenberg GmbH",
        "category": "نجاری تخصصی و معماری داخلی لوکس (Meisterbetrieb)",
        "city": "Übach-Palenberg",
        "state": "Nordrhein-Westfalen",
        "address": "David-Hansemann-Straße 28, 52531 Übach-Palenberg",
        "phone": "+49 2451 3647",
        "email": "info@schreinerei-gueldenberg.de",
        "website": "http://schreinerei-gueldenberg.de",
        "stats": "امتیاز 4.8★ و اجرای پروژه‌های دکوراسیون و پله‌های چند ده هزار یورویی",
        "why_great": "تأسیس ۱۹۸۶، کارگاه نسل دوم با پروژه‌های سنگین پله‌های چوبی (Steigwerk Treppen) و ساخت مبلمان لوکس سفارشی در غرب آلمان و هلند.",
        "flaws": "پروتکل ناامن HTTP، کپی‌رایت قدیمی ۲۰۱۵، کیفیت پایین گالری و نبود فرم استاندارد دریافت لید پروژه مسکونی.",
        "pitch": "طراحی پورتفولیوی عکاسی معماری با تم مدرن و فرم جذب لید برای مالکان ویلاهای خصوصی در غرب آلمان و منطقه بنلوکس."
    },
    {
        "id": 11,
        "name": "Dachdeckerei Norbert Pluchino",
        "category": "سقف‌سازی و عایق‌کاری ساختمانی (Dachdeckermeister)",
        "city": "Köln",
        "state": "Nordrhein-Westfalen",
        "address": "Porzer Ringstraße 60, 51149 Köln",
        "phone": "+49 2203 52277",
        "email": "info@pluchino-porz.de",
        "website": "https://pluchino-porz.de",
        "stats": "امتیاز 4.7★ با پروژه‌های مستمر ساختمانی در کلانشهر کلن",
        "why_great": "صنف سقف‌سازی در آلمان بسیار پردرآمد است و قراردادهای تعویض و عایق سقف ارقام سنگین چند ده هزار یورویی دارند.",
        "flaws": "سایت تک‌صفحه‌ای بسیار قدیمی با کپی‌رایت ۲۰۱۵؛ فاقد ابزار برآورد هزینه سقف یا امکان آپلود عکس خسارت بام توسط مشتری.",
        "pitch": "طراحی لندینگ لیدجنریشن با ابزار آنلاین محاسبه متراژ و هزینه سقف (Dach-Konfigurator) برای جذب قراردادهای نوسازی انرژی سقف."
    },
    {
        "id": 12,
        "name": "Dachdeckerei & Bauklempnerei Krüger GmbH",
        "category": "سقف‌سازی و ورق‌کاری فلزی (Meisterbetrieb)",
        "city": "Berlin",
        "state": "Berlin",
        "address": "Wassermannstraße 112, 12489 Berlin",
        "phone": "+49 30 6310787",
        "email": "info@dachdeckerei-bauklempnerei-krueger.de",
        "website": "https://www.dachdeckerei-bauklempnerei-krueger.de",
        "stats": "امتیاز 4.5★ با سابقه طولانی در پروژه‌های نوسازی بافت مسکونی برلین",
        "why_great": "پیمانکار باسابقه و رسمی با حجم قراردادهای بالا در پایتخت آلمان که ظرفیت جذب پروژه‌های کلان‌تر شهری را دارد.",
        "flaws": "کپی‌رایت ۲۰۱۶، طراحی نامناسب و غیرحرفه‌ای، محتوای متنی خام و نامتناسب با سطح پروژه‌های شرکت.",
        "pitch": "نوسازی برندینگ دیجیتال، ایجاد پرتال ویژه استخدام نیروی متخصص فنی (Recruiting) و جذب پروژه‌های نوسازی B2B."
    },
    {
        "id": 13,
        "name": "Eichenmüller GmbH",
        "category": "سقف‌سازی سنتی و ساخت‌وساز (Baugeschäft)",
        "city": "Kirchehrenbach",
        "state": "Bayern",
        "address": "Bärenleite 3, 91356 Kirchehrenbach",
        "phone": "+49 9191 797997",
        "email": "info@eichenmueller-dach.de",
        "website": "https://www.eichenmueller-dach.de",
        "stats": "امتیاز 4.8★ و پیمانکار مورد اعتماد در منطقه فرانکن بایرن",
        "why_great": "شرکتی سودآور و پرکار در بازسازی سقف، عایق‌بندی و خرپاهای چوبی در باواریا با مشتریان وفادار مسکونی.",
        "flaws": "کپی‌رایت سال ۲۰۱۴ در فوتر، متون فشرده با فونت بسیار ریز و ناسازگار با صفحات گوشی‌های مدرن.",
        "pitch": "بهینه‌سازی برای سئوی محلی (Local SEO) در شهرهای ارلانگن، بامبرگ و نورنبرگ با لندینگ‌های ویژه پروژه‌های یارانه‌ای انرژی."
    },
    {
        "id": 14,
        "name": "Zahnarztpraxis Dr. Adrian Naumann & Dr. Nina Barth",
        "category": "مطب دندانپزشکی در منطقه مرفه (Zahnarztpraxis)",
        "city": "München",
        "state": "Bayern",
        "address": "Hohenzollernstraße 93, 80796 München-Schwabing",
        "phone": "+49 89 3004071",
        "email": "praxis@schwabing-zahnarzt.de",
        "website": "https://www.schwabing-zahnarzt.de",
        "stats": "امتیاز 4.7★ در محله لوکس و گران‌قیمت شوابینگ مونیخ",
        "why_great": "مطب بسیار مجهز در یکی از ثروتمندترین مناطق آلمان با پتانسیل جذب صدها بیمار خصوصی برای خدمات زیبایی و ایمپلنت.",
        "flaws": "کپی‌رایت سال ۲۰۱۶، طراحی وبلاگی قدیمی، عدم ارائه سیستم نوبت‌دهی آنلاین ۲۴ ساعته و افتادن عقب‌تر از رقبای مدرن.",
        "pitch": "طراحی پرمیوم با لندینگ‌های تخصصی ایمپلنت و بلیچینگ، ادغام موتور تقویمی نوبت‌دهی آنلاین و رعایت الزامات دسترسی دیجیتال (BFSG)."
    },
    {
        "id": 15,
        "name": "Zahnärztin Viktoriya Limbach",
        "category": "مطب دندانپزشکی جامع (Zahnarztpraxis)",
        "city": "Köln",
        "state": "Nordrhein-Westfalen",
        "address": "Sülzburgstraße 146, 50937 Köln-Sülz",
        "phone": "+49 221 411833",
        "email": "praxis@zahnarztpraxis-koeln-suelz.de",
        "website": "https://www.zahnarztpraxis-koeln-suelz.de",
        "stats": "امتیاز 4.8★ با جامعه بیماران خانوادگی پایدار در کلن",
        "why_great": "محله زولتس کلن منطقه‌ای اعیان‌نشین و با تقاضای بالا برای خدمات دندانپزشکی آزاد و بیمه‌های خصوصی است.",
        "flaws": "کپی‌رایت ۲۰۱۴-۲۰۱۶، عدم بازطراحی سایت در ۱۰ سال گذشته، ساختار متنی خشک بدون نمایش فضای مدرن درمانگاه.",
        "pitch": "بازطراحی آرامش‌بخش کلینیکال، تور مجازی تصویری از مطب، سیستم رزرو خودکار و پرتال پاسخ به سوالات متداول بیماران."
    },
    {
        "id": 16,
        "name": "Zahnarzt Peter Wagner",
        "category": "مطب دندانپزشکی با ۶۰ سال سابقه خانوادگی",
        "city": "Hamburg",
        "state": "Hamburg",
        "address": "Meister-Francke-Straße 8, 22309 Hamburg-Barmbek",
        "phone": "+49 40 6310243",
        "email": "info@zahnarzt-peterwagner.de",
        "website": "https://www.zahnarzt-peterwagner.de",
        "stats": "امتیاز 4.6★ و بیش از ۶ دهه سابقه طبابت مستمر در هامبورگ",
        "why_great": "اعتبار اجتماعی عظیم و نسل‌های پیاپی مراجعه‌کننده؛ ثبات کاری بالا و پتانسیل عالی برای گسترش خدمات دندانپزشکی مدرن.",
        "flaws": "کپی‌رایت ۲۰۱۶، قالب اولیه وردپرس، فرم‌های تماس تاریخ‌گذشته و عدم بهینه‌سازی برای دستگاه‌های تلفن همراه.",
        "pitch": "مدرن‌سازی با حفظ اصالت ۶۰ ساله برند، فرم‌های دیجیتال شرح حال پزشکی (Anamnese) قبل از مراجعه حضوری بیمار."
    },
    {
        "id": 17,
        "name": "Orthopädie Riedberg (Praxis Filipowicz)",
        "category": "مطب تخصصی ارتوپدی و مفاصل (Facharztpraxis)",
        "city": "Frankfurt am Main",
        "state": "Hessen",
        "address": "Riedbergplatz 1, 60438 Frankfurt am Main",
        "phone": "+49 69 9510340",
        "email": "info@praxis-filipowicz.de",
        "website": "https://praxis-filipowicz.de",
        "stats": "امتیاز 4.4★ در مدرن‌ترین شهرک مسکونی پایتخت مالی آلمان",
        "why_great": "ساکنان منطقه ریدبرگ فرانکفورت مدیران مالی، بانکداران و اساتید با بالاترین سطح درآمدی هستند و مطب در مرکز این میدان است.",
        "flaws": "کپی‌رایت ۲۰۱۴ در اسناد حقوقی، ظاهر وبلاگی تاریخ‌گذشته که هیچ تناسبی با بافت پیشرفته منطقه ریدبرگ ندارد.",
        "pitch": "وب‌سایت ارتوپدی فوق‌مدرن با امکان بارگذاری گزارش MRI و تصاویر پزشکی پیش از جلسه و هماهنگی آنلاین وقت معاینه."
    },
    {
        "id": 18,
        "name": "Weingut Lubentiushof",
        "category": "باغ و کارخانه تولید شراب نفیس (Weingut)",
        "city": "Niederfell / Mosel",
        "state": "Rheinland-Pfalz",
        "address": "Kehrstraße 18, 56332 Niederfell",
        "phone": "+49 2607 8101",
        "email": "weingut@lubentiushof.de",
        "website": "https://www.lubentiushof.de",
        "stats": "امتیاز 4.8★ و برنده رتبه‌های برتر مجلات Falstaff و Gault&Millau",
        "why_great": "تولید شراب‌های صخره‌ای ریصلینگ با جوایز متعدد بین‌المللی که رستوران‌های ستاره‌دار میشلن خریدار بطری‌های آن هستند.",
        "flaws": "سفارش بطری‌ها تنها از طریق دانلود فایل PDF، پر کردن دستی با خودکار و ارسال از طریق فکس یا ایمیل انجام می‌شود!",
        "pitch": "پیاده‌سازی فروشگاه آنلاین مدرن شراب با درگاه‌های پرداخت فوری (PayPal, Klarna, Apple Pay) که بلافاصله فروش مستقیم را منفجر می‌کند."
    },
    {
        "id": 19,
        "name": "Weingut Hank",
        "category": "باغ شراب سنتی و مهمان‌پذیر (Weingut & Gästehaus)",
        "city": "Longen / Mosel",
        "state": "Rheinland-Pfalz",
        "address": "Maximinstraße 13, 54340 Longen",
        "phone": "+49 6502 2311",
        "email": "info@weingut-hank.de",
        "website": "https://www.weingut-hank.de",
        "stats": "امتیاز 4.7★ و مقصد پرطرفدار تورهای فصلی برداشت انگور",
        "why_great": "گردشگری پررونق موزل و تقاضای دائمی مسافران برای خرید جعبه‌های شراب خانوادگی و اقامت در مزارع سرسبز.",
        "flaws": "سفارش شراب با فرم‌های سنتی فکس و پی‌دی‌اف انجام می‌شود و امکان رزرو تقویمی اقامتگاه یا رزرو تور مزرعه آنلاین نیست.",
        "pitch": "ادغام شاپ اینترنتی خرید جعبه شراب + موتور رزرواسیون آنلاین شب‌های اقامتی و جلسات چشیدن شراب (Weinprobe)."
    },
    {
        "id": 20,
        "name": "Autoservice Seitz",
        "category": "تعمیرگاه تخصصی و بازسازی خودروهای کلاسیک",
        "city": "Alling (حومه München)",
        "state": "Bayern",
        "address": "Griesstraße 10, 82239 Alling",
        "phone": "+49 8141 889916",
        "email": "info@autoserviceseitz.de",
        "website": "https://www.autoserviceseitz.de",
        "stats": "امتیاز 4.9★ با مشتریان کلکسیونر ثروتمند اتومبیل در بایرن",
        "why_great": "بازسازی اتومبیل‌های کلاسیک (پورشه ۹۱۱، مرسدس پاگودا، جگوار) بیزنسی با پروژه‌های سنگین ده‌ها هزار یورویی است.",
        "flaws": "کپی‌رایت ۲۰۱۴، عکس‌های کوچک و فشرده، لایه‌بندی ابتدایی که هیچ حسی از دقت مهندسی و ارزش خودروهای میلیاردی نمی‌دهد.",
        "pitch": "وب‌سایت سینمایی با تم تاریک (Dark Mode) و شوکیس بصری مراحل بازسازی با اسلایدرهای مقایسه قبل و بعد."
    },
    {
        "id": 21,
        "name": "Ostsee Classic Cars (Batke Kfz)",
        "category": "مرکز تخصصی بازسازی خودروهای تاریخی (Oldtimer)",
        "city": "Kröpelin",
        "state": "Mecklenburg-Vorpommern",
        "address": "Rostocker Str. 35, 18236 Kröpelin",
        "phone": "+49 38292 822550",
        "email": "info@ostsee-classic-cars.de",
        "website": "https://www.ostsee-classic-cars.de",
        "stats": "امتیاز 4.7★ با مشتریان پرشور از شهرهای هامبورگ و برلین",
        "why_great": "کارگاهی توانمند در اجرای مرمت فلز، موتور و بدنه خودروهای تاریخی با بازار هدف عاشقان اتومبیل‌های کلاسیک.",
        "flaws": "کپی‌رایت ۲۰۱۴، ساختار بسیار قدیمی و عدم سازگاری المان‌ها با صفحات گوشی‌های مدرن.",
        "pitch": "پورتفولیوی پروژه‌محور و پنل آنلاین گزارش وضعیت پیشرفت بازسازی خودرو برای مالکان خودروهای عتیقه."
    },
    {
        "id": 22,
        "name": "Autosattlerei Belger",
        "category": "استادکار تودوزی و چرم‌دوزی خودروهای کلکسیونی",
        "city": "Königs Wusterhausen",
        "state": "Brandenburg",
        "address": "Berliner Str. 26, 15711 Königs Wusterhausen",
        "phone": "+49 3375 292672",
        "email": "info@autosattlerei-belger.de",
        "website": "https://www.autosattlerei-belger.de",
        "stats": "امتیاز 4.8★ با رضایت استثنایی مشتریان تودوزی لوکس",
        "why_great": "هنر دست استادکار در احیای چرم کابین خودروهای نایاب؛ مشتریان با اشتیاق ماه‌ها در نوبت تحویل خودرو می‌مانند.",
        "flaws": "کپی‌رایت ۲۰۱۴، عکس‌های بسیار کوچک که کیفیت درزها و دوخت ظریف چرم را نشان نمی‌دهد، عدم ریسپانسیو بودن.",
        "pitch": "وب‌سایت مدرن با شوکیس ماکرو از بافت‌های چرم طبیعی، کاتالوگ رنگ و فرم استعلام هزینه تودوزی بر اساس مدل اتومبیل."
    },
    {
        "id": 23,
        "name": "AKKURATA Treuhand GmbH",
        "category": "مشاوره مالیاتی و حسابرسی شرکت‌های تجاری (Steuerberatung)",
        "city": "Köln",
        "state": "Nordrhein-Westfalen",
        "address": "Eupener Str. 150, 50933 Köln",
        "phone": "+49 221 9514450",
        "email": "info@akkurata-treuhand.de",
        "website": "https://www.akkurata-treuhand.de",
        "stats": "امتیاز 4.6★ با مشتریان شرکتی پایدار در کلانشهر اقتصادی کلن",
        "why_great": "شرکت‌های مشاوره مالیاتی در آلمان درآمد ثابت بالایی دارند و هر مشتری شرکتی قراردادی چندین هزار یورویی در سال است.",
        "flaws": "قالب قدیمی ۲۰۱۵، ریسک‌های حقوقی نقض قوانین حریم خصوصی اروپا (DSGVO) به دلیل لود فونت‌های خارجی و نبود پورتال مشتری.",
        "pitch": "انطباق حقوقی ۱۰۰٪ با مقررات جدید دیجیتال (§ 5 DDG و DSGVO) و طراحی پورتال امن بارگذاری اسناد مالیاتی کارفرمایان."
    },
    {
        "id": 24,
        "name": "KLP Klein KG",
        "category": "شرکت حسابرسی و مشاوره حقوقی تجاری (Wirtschaftsprüfung)",
        "city": "Düsseldorf",
        "state": "Nordrhein-Westfalen",
        "address": "Kaiserswerther Straße 109, 40476 Düsseldorf",
        "phone": "+49 211 1645270",
        "email": "info@klp-klein-kg.de",
        "website": "https://www.klp-klein-kg.de",
        "stats": "امتیاز 4.8★ با پروژه‌های سنگین حسابرسی در دوسلدورف",
        "why_great": "مستقر در یکی از مرفه ترین خیابان‌های تجاری دوسلدورف با شبکه مشتریان متشکل از مدیران برجسته شرکت‌های آلمانی.",
        "flaws": "قالب قدیمی ۲۰۱۶، متون فشرده حقوقی بدون تایپوگرافی مناسب و بخش استخدامی بسیار نامناسب برای نسل جوان.",
        "pitch": "بازطراحی پرستیژ شرکتی در شأن برند، پورتال پیشرفته جذب کارشناسان نخبه (Karriere) و معرفی شفاف حوزه‌های صلاحیت قانونی."
    }
]

# 1. Generate CSV with UTF-8 BOM
csv_file_path = "german_business_leads.csv"
fieldnames = [
    "ردیف",
    "نام کسب‌وکار",
    "حوزه فعالیت و صنف",
    "شهر",
    "ایالت",
    "آدرس پستی دقیق",
    "شماره تماس مستقیم",
    "ایمیل رسمی",
    "آدرس وب‌سایت یا وضعیت دیجیتال",
    "آمار و اعتبار در گوگل مپ",
    "شواهد موفقیت میدانی (چرا گزینه فوق‌العاده‌ای است؟)",
    "نواقص و ایرادات فنی سایت فعلی",
    "زاویه ورود و ارزش پیشنهادی برای بستن قرارداد (Pitch)"
]

with open(csv_file_path, "w", encoding="utf-8-sig", newline="") as f:
    writer = csv.writer(f)
    writer.writerow(fieldnames)
    for row in data:
        writer.writerow([
            row["id"],
            row["name"],
            row["category"],
            row["city"],
            row["state"],
            row["address"],
            row["phone"],
            row["email"],
            row["website"],
            row["stats"],
            row["why_great"],
            row["flaws"],
            row["pitch"]
        ])

print("CSV generated:", csv_file_path)

# 2. Generate valid styled XLSX file using OpenXML package
def col_letter(col_idx):
    result = ""
    while col_idx > 0:
        col_idx, remainder = divmod(col_idx - 1, 26)
        result = chr(65 + remainder) + result
    return result

xlsx_file_path = "german_business_leads.xlsx"

# Build sheet XML
cols_xml = """<cols>
  <col min="1" max="1" width="8" customWidth="1"/>
  <col min="2" max="2" width="30" customWidth="1"/>
  <col min="3" max="3" width="28" customWidth="1"/>
  <col min="4" max="4" width="16" customWidth="1"/>
  <col min="5" max="5" width="22" customWidth="1"/>
  <col min="6" max="6" width="36" customWidth="1"/>
  <col min="7" max="7" width="20" customWidth="1"/>
  <col min="8" max="8" width="32" customWidth="1"/>
  <col min="9" max="9" width="32" customWidth="1"/>
  <col min="10" max="10" width="30" customWidth="1"/>
  <col min="11" max="11" width="50" customWidth="1"/>
  <col min="12" max="12" width="50" customWidth="1"/>
  <col min="13" max="13" width="55" customWidth="1"/>
</cols>"""

rows_xml = []

# Header row
header_cells = []
for c_idx, h in enumerate(fieldnames, 1):
    ref = f"{col_letter(c_idx)}1"
    esc_h = xml.sax.saxutils.escape(h)
    header_cells.append(f'<c r="{ref}" t="inlineStr" s="1"><is><t>{esc_h}</t></is></c>')
rows_xml.append(f'<row r="1" ht="30" customHeight="1">{"".join(header_cells)}</row>')

# Data rows
for r_idx, row in enumerate(data, 2):
    c_vals = [
        str(row["id"]),
        row["name"],
        row["category"],
        row["city"],
        row["state"],
        row["address"],
        row["phone"],
        row["email"],
        row["website"],
        row["stats"],
        row["why_great"],
        row["flaws"],
        row["pitch"]
    ]
    style_id = "2" if r_idx % 2 == 0 else "3" # alternating rows
    cells = []
    for c_idx, val in enumerate(c_vals, 1):
        ref = f"{col_letter(c_idx)}{r_idx}"
        esc_val = xml.sax.saxutils.escape(val)
        cells.append(f'<c r="{ref}" t="inlineStr" s="{style_id}"><is><t>{esc_val}</t></is></c>')
    rows_xml.append(f'<row r="{r_idx}" ht="45" customHeight="1">{"".join(cells)}</row>')

sheet_xml = f"""<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetViews>
    <sheetView tabSelected="1" workbookViewId="0">
      <pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>
    </sheetView>
  </sheetViews>
  <sheetFormatPr defaultRowHeight="20"/>
  {cols_xml}
  <sheetData>
    {"".join(rows_xml)}
  </sheetData>
</worksheet>"""

styles_xml = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="3">
    <font><name val="Segoe UI"/><sz val="10"/><color rgb="FF262626"/></font>
    <font><b/><name val="Segoe UI"/><sz val="11"/><color rgb="FFFFFFFF"/></font>
    <font><name val="Segoe UI"/><sz val="10"/><color rgb="FF0D0D0D"/></font>
  </fonts>
  <fills count="4">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF1F4E78"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF2F5F9"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/></border>
    <border>
      <left style="thin"><color rgb="FFD9D9D9"/></left>
      <right style="thin"><color rgb="FFD9D9D9"/></right>
      <top style="thin"><color rgb="FFD9D9D9"/></top>
      <bottom style="thin"><color rgb="FFD9D9D9"/></bottom>
    </border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="4">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center" wrapText="1"/>
    </xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="left" vertical="center" wrapText="1"/>
    </xf>
    <xf numFmtId="0" fontId="0" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="left" vertical="center" wrapText="1"/>
    </xf>
  </cellXfs>
</styleSheet>"""

with zipfile.ZipFile(xlsx_file_path, "w", zipfile.ZIP_DEFLATED) as zf:
    zf.writestr("[Content_Types].xml", """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>""")
    zf.writestr("_rels/.rels", """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>""")
    zf.writestr("xl/_rels/workbook.xml.rels", """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>""")
    zf.writestr("xl/workbook.xml", """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="Leads_Germany" sheetId="1" r:id="rId1"/>
  </sheets>
</workbook>""")
    zf.writestr("xl/styles.xml", styles_xml)
    zf.writestr("xl/worksheets/sheet1.xml", sheet_xml)

print("XLSX generated:", xlsx_file_path)
