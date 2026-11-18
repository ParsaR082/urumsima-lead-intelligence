/**
 * Business Niche & Deep Product/Service Personalization Engine
 * 
 * Provides domain-specific archetype detection, hyper-personalized product/service
 * praise, and tailored interactive prototype proposals across multiple languages.
 */

export type BusinessNicheType =
  | "SHOE_FOOTWEAR"
  | "RESTAURANT_CAFE"
  | "DENTAL_CLINIC"
  | "MEDICAL_HEALTH"
  | "AUTOMOTIVE_REPAIR"
  | "CONSTRUCTION_ARCHITECTURE"
  | "HOTEL_HOSPITALITY"
  | "FASHION_APPAREL"
  | "BEAUTY_SALON"
  | "JEWELRY_LUXURY"
  | "LEGAL_CONSULTING"
  | "LOGISTICS_TRADE"
  | "GENERAL_RETAIL"
  | "GENERAL_SERVICES";

export interface BusinessNicheInfo {
  niche: BusinessNicheType;
  productFocus: string;
  praise: Record<string, string>;
  prototype: Record<string, string>;
}

export function detectBusinessNiche(input: {
  title?: string | null;
  industryKey?: string | null;
  businessType?: string | null;
  categoryLabels?: any;
  summary?: string | null;
}): BusinessNicheInfo {
  let labels: string[] = [];
  if (Array.isArray(input.categoryLabels)) {
    labels = input.categoryLabels.map((l) => String(l).toLowerCase());
  } else if (typeof input.categoryLabels === "string") {
    try {
      const parsed = JSON.parse(input.categoryLabels);
      if (Array.isArray(parsed)) labels = parsed.map((l) => String(l).toLowerCase());
      else labels = [input.categoryLabels.toLowerCase()];
    } catch {
      labels = [input.categoryLabels.toLowerCase()];
    }
  }

  const textToScan = [
    input.title || "",
    input.industryKey || "",
    input.businessType || "",
    input.summary || "",
    ...labels,
  ]
    .join(" ")
    .toLowerCase();

  // 1. Shoe & Footwear (Top priority if shoes / footwear / leather shoes mentioned)
  if (
    /shoe|shoes|footwear|sneaker|sneakers|boots|boot|schuh|schuhe|calzado|zapato|zapatos|chaussure|chaussures|sapato|sapatos|обув|обуви|کفش|کتانی|کفش‌فروشی|کفاشی/.test(
      textToScan
    )
  ) {
    return {
      niche: "SHOE_FOOTWEAR",
      productFocus: "Shoe & Footwear Collection (کیفیت کفش، متریال چرم، دوخت و راحتی و مدل‌ها)",
      praise: {
        fa: "کیفیت کفش‌های شما، تنوع مدل‌های جذاب و راحتی و دوام متریال چرم و دوخت آنها واقعاً ستودنی است و نشان‌دهنده دقت و تعهد بالای شما در عرضه کفش‌های باکیفیت و استاندارد است.",
        de: "Die hervorragende Qualität Ihrer Schuhe, das feine Leder, die präzise Verarbeitung und das stilvolle Design Ihrer Kollektion sind uns sofort positiv aufgefallen und zeugen von echter Leidenschaft für erstklassiges Schuhwerk.",
        en: "The exceptional quality of your shoes, your stylish footwear designs, premium leather craftsmanship, and focus on everyday comfort and durability genuinely stood out.",
        es: "La calidad excepcional de su calzado, la elegancia de sus diseños, el acabado de los cueros y la comodidad de su colección nos han impresionado gratamente.",
        fr: "La qualité remarquable de vos chaussures, la finesse du cuir, le confort et le style élégant de votre collection témoignent d'un savoir-faire artisanal irréprochable.",
        pt: "A qualidade impecável dos seus calçados, o acabamento do couro, o conforto e a elegância dos modelos demonstram um padrão de excelência admirável.",
        it: "La straordinaria qualità delle vostre calzature, la cura della pelle, le finiture artigianali e il comfort dei vostri modelli ci hanno sinceramente colpito.",
        nl: "De uitstekende kwaliteit van uw schoenen, het fijne leer, het stijlvolle ontwerp en het comfort van uw collectie vielen ons meteen positief op.",
        ru: "Высокое качество вашей обуви, стильный дизайн моделей, надежность пошива и комфорт материалов заслуживают самого искреннего уважения.",
        ar: "جودة الأحذية الاستثنائية لديكم، وتنوع التصاميم الأنيقة، ودقة الخياطة والراحة التي توفرونها لعملائكم أمر يبعث على الإعجاب والتقدير حقاً.",
        tr: "Ayakkabılarınızın üstün kalitesi, şık tasarımları, kaliteli deri işçiliği ve konforu gerçekten takdire şayan ve sektördeki titizliğinizi gösteriyor.",
      },
      prototype: {
        fa: "یک وب‌سایت کاتالوگ آنلاین اختصاصی همراه با گالری شیک مدل‌های کفش، فیلتر سایزبندی، نمایش جزئیات چرم و متریال و ثبت سفارش آسان",
        de: "einen maßgeschneiderten interaktiven Online-Katalog für Ihre Schuhkollektion mit hochauflösenden Produktbildern, Größenfiltern und direkter Kundenanfrage",
        en: "a bespoke interactive digital catalog for your shoe collection, complete with high-resolution footwear galleries, size filters, leather details, and direct customer inquiry",
        es: "un catálogo digital interactivo a medida para su colección de zapatos, con galería visual de modelos, guía de tallas y pedidos directos",
        fr: "un catalogue numérique sur mesure pour votre collection de chaussures, avec galerie interactive de modèles, guide des pointures et contact direct",
        pt: "um catálogo digital interativo exclusivo para sua coleção de sapatos, com vitrine de modelos, tabela de tamanhos e contato direto",
        it: "un catalogo digitale interattivo su misura per la vostra collezione di scarpe, con galleria fotografica, guida alle taglie e richieste dirette",
        nl: "een op maat gemaakte interactieve digitale catalogus voor uw schoenencollectie met productgalerijen, maatfilters en directe aanvragen",
        ru: "интерактивный цифровой каталог вашей коллекции обуви с фотогалереей моделей, фильтрами размеров и возможностью быстрого заказа",
        ar: "كتالوج رقمي تفاعلي مخصص لتشكيلة أحذيتكم يضم معرضاً بصرياً أنيقاً، فلاتر للمقاسات، وخاصية الطلب السريع",
        tr: "ayakkabı koleksiyonunuz için şık model galerisi, numara filtreleri ve doğrudan sipariş imkânı sunan özel interaktif bir dijital katalog",
      },
    };
  }

  // 2. Dental Clinic / Dentist
  if (
    /dentist|dental|dentistry|zahnarzt|zahnärzte|dentiste|dentista|dentistas|стоматолог|стоматология|دندانپزشک|دندانپزشکی|دندان‌پزشک|دندان‌پزشکی|ارتودنسی|ایمپلنت/.test(
      textToScan
    )
  ) {
    return {
      niche: "DENTAL_CLINIC",
      productFocus: "Dental Care & Treatments (خدمات تخصصی دندانپزشکی، لبخند سالم، بهداشت کلینیک و آرامش بیماران)",
      praise: {
        fa: "تجهیزات مدرن کلینیک، رعایت استانداردهای بالای بهداشتی، رویکرد آرامش‌بخش و بدون درد در درمان‌های دندانپزشکی و توجه صمیمانه به زیبایی لبخند مراجعین واقعاً ستودنی است.",
        de: "Ihre modernen Behandlungsmethoden, die schonende zahnmedizinische Versorgung, höchste Hygienestandards und Ihr Engagement für gesunde, schöne Zähne haben uns tief beeindruckt.",
        en: "Your modern dental technology, gentle and pain-free treatment approach, strict clinical hygiene, and genuine dedication to crafting healthy, confident smiles are truly exemplary.",
        es: "Su tecnología dental avanzada, el trato humano y sin dolor hacia los pacientes, y el compromiso con sonrisas sanas y estéticas son dignos de admiración.",
        fr: "Votre équipement moderne, la douceur de vos soins dentaires, vos normes strictes d'hygiène et votre dévouement pour le sourire de vos patients sont exemplaires.",
        pt: "Sua tecnologia odontológica avançada, o atendimento humanizado e cuidadoso aos pacientes e o compromisso com sorrisos saudáveis são admiráveis.",
        it: "Le vostre tecnologie odontoiatriche all'avanguardia, le cure indolori e la massima attenzione al benessere e al sorriso dei pazienti sono eccellenti.",
        nl: "Uw moderne tandheelkundige apparatuur, pijnloze behandelingen en zorgzame toewijding aan een gezonde glimlach vallen direct op.",
        ru: "Передовое стоматологическое оборудование, безболезненные методы лечения и забота о здоровье и красивой улыбке пациентов вызывают искреннее уважение.",
        ar: "التقنيات الحديثة في عيادتكم، والحرص على تقديم علاجات أسنان مريحة وبلا ألم، والاهتمام بجمال ابتسامة وصحة المرضى يستحق كل الإشادة.",
        tr: "Kliniğinizin modern diş hekimliği teknolojisi, ağrısız ve konforlu tedavi yaklaşımı ve hastalarınızın sağlıklı gülüşlerine verdiğiniz değer takdire şayan.",
      },
      prototype: {
        fa: "یک سامانه کلینیک دندانپزشکی اختصاصی با نوبت‌دهی آنلاین مراجعین، معرفی تخصص‌های درمانی و گالری اصلاح طرح لبخند",
        de: "ein modernes Praxisportal mit benutzerfreundlicher Online-Terminvergabe, Übersicht Ihrer zahnmedizinischen Leistungen und Vorher-Nachher-Einblicken",
        en: "a modern dental clinic portal featuring online appointment scheduling, detailed treatment guides, and a smile transformation showcase",
        es: "un portal clínico moderno con reserva de citas online, catálogo de tratamientos dentales y galería de transformaciones de sonrisa",
        fr: "un portail de cabinet dentaire moderne avec prise de rendez-vous en ligne, guide des soins et mise en valeur des résultats cliniques",
        pt: "um portal clínico moderno com agendamento online de consultas, apresentação de tratamentos e galeria de estética dental",
        it: "un portale moderno con prenotazione online degli appuntamenti, descrizione dei trattamenti odontoiatrici e testimonianze",
        nl: "een professioneel praktijkportaal met online afspraakbeheer en duidelijke presentatie van uw behandelingen",
        ru: "современный портал клиники с онлайн-записью на прием, описанием стоматологических услуг и галереей красивых улыбок",
        ar: "منصة عيادة متطورة تتيح حجز المواعيد عبر الإنترنت، عرض الخدمات العلاجية، ومعرضاً لنتائج تجميل الابتسامة",
        tr: "hastalarınız için pratik online randevu sistemi, tedavi rehberi ve gülüş tasarımı galerisi içeren modern bir klinik portalı",
      },
    };
  }

  // 3. Restaurant / Cafe / Bakery / Food
  if (
    /restaurant|restaurants|cafe|café|coffee|bakery|bistro|pizza|pizzeria|food|burger|gastronomie|restaurante|restaurantes|ресторан|кафе|пекарня|رستوران|کافه|کافی‌شاپ|فست‌فود|قنادی|شیرینی|غذا|کباب|پیتزا|سفره‌خانه|آشپزخانه/.test(
      textToScan
    )
  ) {
    return {
      niche: "RESTAURANT_CAFE",
      productFocus: "Culinary Menu & Dining Experience (منوی غذاها، طعم‌های اصیل، مواد اولیه تازه و فضای پذیرایی)",
      praise: {
        fa: "منوی غذاهای اشتهاآور، عطر و طعم اصیل دستورهای غذایی، کیفیت عالی مواد اولیه و فضای گرم و دلنشین پذیرایی از مهمانان، واقعاً فوق‌العاده و تحسین‌برانگیز است.",
        de: "Ihre verlockende Speisekarte, die frischen Qualitätszutaten, der exzellente Geschmack Ihrer Gerichte und die herzliche Gastfreundschaft haben uns absolut überzeugt.",
        en: "Your mouth-watering dishes, authentic culinary recipes, fresh quality ingredients, and warm dining atmosphere truly create an outstanding gastronomic experience.",
        es: "Su apetecible carta, el auténtico sabor de sus recetas, la calidad de los ingredientes y el ambiente acogedor de su local son realmente sobresalientes.",
        fr: "Votre carte appétissante, les saveurs authentiques de vos recettes, la fraîcheur des ingrédients et l'ambiance chaleureuse de votre établissement sont remarquables.",
        pt: "O seu cardápio irresistível, o sabor autêntico das receitas, os ingredientes frescos e o ambiente acolhedor tornam sua casa gastronômica memorável.",
        it: "Il vostro appetitoso menu, i sapori autentici delle vostre ricette, la freschezza delle materie prime e l'atmosfera accogliente sono eccezionali.",
        nl: "Uw verrukkelijke menukaart, authentieke smaken, verse ingrediënten en gastvrije sfeer maken een geweldige indruk.",
        ru: "Ваше аппетитное меню, превосходный вкус блюд, свежие ингредиенты и душевная атмосфера заслуживают самых высоких похвал.",
        ar: "قائمة أطباقكم الشهية، والمذاق الأصيل لوصفاتكم، واستخدام المكونات الطازجة وأجواء الضيافة الدافئة تعكس تميزكم وحرصكم على إرضاء الزبائن.",
        tr: "İştah açıcı menünüz, tariflerinizin özgün lezzeti, taze malzemeleriniz ve misafirlerinize sunduğunuz sıcak atmosfer gerçekten mükemmel.",
      },
      prototype: {
        fa: "یک منوی دیجیتال تعاملی با گالری چشم‌نواز غذاها، امکان مشاهده قیمت‌ها و سامانه اختصاصی رزرو میز و سفارش آنلاین",
        de: "eine interaktive digitale Speisekarte mit appetitlichen Bildern Ihrer Gerichte, Tischreservierung und direkter Bestellfunktion",
        en: "a high-converting digital interactive menu with mouth-watering dish visuals, table reservations, and seamless ordering",
        es: "un menú digital interactivo con imágenes atractivas de sus platos, sistema de reserva de mesas y pedidos directos",
        fr: "un menu numérique interactif mettant en valeur vos créations culinaires, avec réservation de tables et commande directe",
        pt: "um cardápio digital interativo com belas fotos dos pratos, reserva de mesas e pedidos online diretos",
        it: "un menu digitale interattivo con foto appetitose dei piatti, prenotazione tavoli e ordinazioni dirette",
        nl: "een interactieve digitale menukaart met smakelijke foto's, tafelreserveringen en directe bestelmogelijkheid",
        ru: "интерактивное цифровое меню с яркими фотографиями блюд, функцией бронирования столиков и онлайн-заказами",
        ar: "قائمة طعام رقمية تفاعلية تعرض أطباقكم بصور جذابة مع إمكانية حجز الطاولات والطلب المباشر",
        tr: "yemeklerinizi iştah açıcı görsellerle sergileyen, masa rezervasyonu ve doğrudan sipariş imkânı sunan interaktif dijital menü",
      },
    };
  }

  // 4. Hotel / Hospitality / Resort (Checked before generic medical/services to protect "hospitality")
  if (
    /hotel|hotels|resort|resorts|hostel|hospitality|guesthouse|unterkunft|alojamiento|hôtel|гостиница|отель|هتل|اقامتگاه|بوم‌گردی|مهمانسرا|مهمانپذیر|سوئیت/.test(
      textToScan
    )
  ) {
    return {
      niche: "HOTEL_HOSPITALITY",
      productFocus: "Hospitality & Guest Comfort (آرامش اقامت، تمیزی اتاق‌ها، مهمان‌نوازی و امکانات رفاهی)",
      praise: {
        fa: "محیط آرامش‌بخش، تمیزی و راحتی اتاق‌ها، مهمان‌نوازی گرم و امکانات رفاهی عالی شما، اقامتی به‌یادماندنی و لذت‌بخش را برای مسافران و مهمانان رقم می‌زند.",
        de: "Die herzliche Gastfreundschaft, der herausragende Zimmerkomfort, die gepflegte Atmosphäre und Ihr erstklassiger Gästeservice machen Ihren Aufenthalt zu einem besonderen Erlebnis.",
        en: "Your welcoming hospitality, spotless and comfortable rooms, serene ambiance, and dedication to guest satisfaction create a truly memorable travel experience.",
        es: "La calidez de su hospitalidad, la comodidad impecable de sus habitaciones y el ambiente relajante garantizan una estancia inolvidable para sus huéspedes.",
        fr: "La chaleur de votre accueil, le confort irréprochable de vos chambres et la sérénité des lieux offrent une expérience de séjour mémorable.",
        pt: "O acolhimento caloroso, o conforto e limpeza dos quartos e a dedicação ao bem-estar dos hóspedes tornam a estadia verdadeiramente inesquecível.",
        it: "La straordinaria ospitalità, la pulizia e il comfort delle camere e l'atmosfera rilassante regalano agli ospiti un soggiorno memorável.",
        nl: "De warme gastvrijheid, het uitstekende kamercomfort en de rustgevende sfeer zorgen voor een onvergetelijk verblijf.",
        ru: "Гостеприимство вашего персонала, безупречная чистота и комфорт номеров создают идеальные условия для незабываемого отдыха гостей.",
        ar: "كرم الضيافة الاستثنائي، ونظافة وراحة الغرف، والأجواء الهادئة والمرافق المميزة تمنح ضيوفكم تجربة إقامة لا تُنسى.",
        tr: "Misafirperverliğiniz, odalarınızın temizliği ve konforu, sunduğunuz huzurlu ortam konuklarınıza unutulmaz bir konaklama yaşatıyor.",
      },
      prototype: {
        fa: "یک سامانه رزرواسیون آنلاین اختصاصی بدون واسطه و کمیسیون، تور مجازی اتاق‌ها و معرفی امکانات تفریحی و رفاهی اقامتگاه",
        de: "eine direkte Buchungsplattform ohne Vermittlungsgebühren, mit virtuellen Zimmereinblicken und ansprechender Präsentation Ihrer Annehmlichkeiten",
        en: "a direct room booking and reservation platform with immersive photo tours, amenities guides, and special stay offers",
        es: "un motor de reservas directas sin comisiones externas, con recorrido virtual de habitaciones y presentación de servicios",
        fr: "un système de réservation directe sans commission, avec visite visuelle des chambres et présentation de vos prestations",
        pt: "uma plataforma de reservas diretas sem comissões de terceiros, com tour visual dos quartos e catálogo de comodidades",
        it: "un motore di prenotazione diretta senza commissioni, con foto immersive delle camere e presentazione dei servizi",
        nl: "een commissievrij direct boekingssysteem met virtuele kamertours en presentatie van uw faciliteiten",
        ru: "система прямого бронирования номеров без комиссий посредников, с фотоэкскурсией и полным гидом по удобствам отеля",
        ar: "منصة حجز مباشر بدون عمولات وسطاء، تتضمن جولة بصرية للغرف وتعريفاً شاملاً بالمرافق والخدمات الفندقية",
        tr: "komisyonsuz doğrudan oda rezervasyon sistemi, odaların sanal turu ve otel imkânlarını tanıtan şık bir web platformu",
      },
    };
  }

  // 5. Automotive / Car Repair / Mechanics / Dealership
  if (
    /car repair|auto service|mechanic|automotive|car dealer|autohaus|kfz|werkstatt|taller|mecanica|автосервис|сто|автосалон|تعمیرگاه|مکانیکی|صافکاری|لوازم یدکی|اتوگالری|اتو گالری|نمایندگی خودرو|ایران خودرو|سایپا/.test(
      textToScan
    )
  ) {
    return {
      niche: "AUTOMOTIVE_REPAIR",
      productFocus: "Automotive Services & Diagnostics (تعمیرات تخصصی خودرو، عیب‌یابی دقیق، سرویس‌های دوره‌ای و کیفیت قطعات)",
      praise: {
        fa: "تخصص فنی در عیب‌یابی دقیق خودرو، کیفیت و ظرافت تعمیرات، وجدان کاری و شفافیت شما در ارائه خدمات سرویس و نگهداری اتومبیل واقعاً برجسته و قابل اعتماد است.",
        de: "Ihre handwerkliche Präzision, die fundierte Fahrzeugdiagnose, transparente Reparaturabläufe und die Zuverlässigkeit Ihres Kfz-Services heben Ihren Betrieb deutlich hervor.",
        en: "Your master technical expertise in vehicle diagnostics, reliable repairs, transparent service, and genuine dedication to keeping cars running safely are truly impressive.",
        es: "Su precisión técnica en el diagnóstico automotriz, la fiabilidad de las reparaciones y la transparencia en el mantenimiento de vehículos generan una gran confianza.",
        fr: "Votre expertise technique en diagnostic automobile, la rigueur de vos réparations et la transparence de vos services mécaniques sont très appréciables.",
        pt: "A precisão técnica no diagnóstico automotivo, a confiança nos reparos mecânicos e a transparência nos serviços mostram profissionalismo exemplar.",
        it: "La competenza tecnica nella diagnostica auto, l'affidabilità delle riparazioni e la trasparenza verso i clienti distinguono la vostra officina.",
        nl: "Uw technische vakmanschap in voertuigdiagnose, betrouwbare reparaties en transparante service wekken groot vertrouwen.",
        ru: "Высокий уровень технической диагностики, профессионализм в ремонте и надежность вашего автосервиса вызывают доверие автолюбителей.",
        ar: "الدقة الفنية العالية في فحص وتشخيص السيارات، والشفافية والأمانة في أعمال الصيانة والإصلاح تعكس خبرتكم واحترافيتكم الكبيرة.",
        tr: "Araç teşhisindeki teknik uzmanlığınız, güvenilir tamiratınız ve şeffaf servis anlayışınız müşterilerinize tam bir güven veriyor.",
      },
      prototype: {
        fa: "یک سامانه آنلاین نوبت‌دهی سرویس خودرو، برآورد آنلاین هزینه‌ها و نمایش خدمات تخصصی مکانیکی و قطعات",
        de: "ein digitales Kfz-Serviceportal mit Online-Werkstattterminvergabe, Leistungsübersicht und transparenter Reparaturanfrage",
        en: "a specialized automotive service portal with online booking for vehicle maintenance, service cost calculators, and diagnostic overviews",
        es: "un portal automotriz con cita previa de taller online, catálogo de servicios mecánicos y presupuesto orientativo",
        fr: "un portail d'atelier automobile avec prise de rendez-vous d'entretien en ligne, présentation des prestations et devis direct",
        pt: "um portal automotivo moderno com agendamento online de revisão, catálogo de serviços mecânicos e solicitação de orçamentos",
        it: "un portale per autofficina con prenotazione tagliandi online, listino servizi e preventivi rapidi",
        nl: "een digitaal autowerkplaatsportaal met online afsprakenplanner en transparant overzicht van uw diensten",
        ru: "онлайн-портал автосервиса с электронной записью на ТО, калькулятором стоимости работ и каталогом услуг",
        ar: "بوابة متخصصة لخدمات السيارات تتيح حجز مواعيد الصيانة عبر الإنترنت وعرض باقات الفحص وقطع الغيار",
        tr: "araç bakım ve onarımlarınız için online randevu sistemi, hizmet tarifesi ve şeffaf fiyat teklifi sunan web portalı",
      },
    };
  }

  // 6. Medical Clinic / Doctor / Healthcare / Praxis
  if (
    /(?:clinic|clinics|medical|doctor|praxis|\bhospitals?\b|health|healthcare|arzt|ärzte|medico|médecin|клиника|врач|больница|پزشک|مطب|درمانگاه|کلینیک|سلامت|بیمارستان|پزشکی)/.test(
      textToScan
    )
  ) {
    return {
      niche: "MEDICAL_HEALTH",
      productFocus: "Medical & Diagnostic Services (خدمات درمانی، تشخیص دقیق، سلامت مراجعین و اخلاق پزشکی)",
      praise: {
        fa: "دقت در تشخیص، تخصص پزشکی کادر درمان، اخلاق حرفه‌ای و تعهد صمیمانه شما در مراقبت از سلامت و آرامش بیماران، نشان‌دهنده یک مرکز درمانی معتبر و بسیار خوشنام است.",
        de: "Ihre fachliche Kompetenz, die gewissenhafte Diagnostik und die fürsorgliche Betreuung Ihrer Patientinnen und Patienten stehen für medizinische Versorgung auf höchstem Niveau.",
        en: "Your medical expertise, thorough diagnostics, compassionate patient care, and commitment to clinical excellence reflect the very highest healthcare standards.",
        es: "Su rigor médico en el diagnóstico, la atención humana y cercana al paciente y el compromiso ético con la salud hacen de su centro un referente de confianza.",
        fr: "Votre rigueur médicale, la qualité de vos diagnostics et la bienveillance portée à chaque patient témoignent d'un niveau d'excellence médicale exemplaire.",
        pt: "A competência técnica diagnóstica, o acolhimento caloroso aos pacientes e a seriedade ética em saúde tornam sua prática médica exemplar.",
        it: "La competenza diagnostica, la dedizione verso i pazienti e l'alto standard clinico della vostra struttura sono encomiabili.",
        nl: "Uw medische expertise, grondige diagnostiek en empathische zorg voor patiënten staan garant voor topkwaliteit.",
        ru: "Высокий профессионализм врачей, внимательная диагностика и заботливое отношение к пациентам заслуживают самого глубокого признания.",
        ar: "الدقة الطبية في التشخيص، والتعامل الإنساني الراقي مع المرضى، والالتزام بأعلى معايير الرعاية الصحية تعكس المكانة المرموقة لمركزكم.",
        tr: "Teşhisteki titizliğiniz, uzman hekim kadronuz ve hastalarınıza gösterdiğiniz samimi özen takdire değer bir sağlık standardı sunuyor.",
      },
      prototype: {
        fa: "یک سامانه دیجیتال درمانی همراه با نوبت‌دهی آنلاین، معرفی پزشکان و رزومه درمانی و راهنمای خدمات سلامت",
        de: "ein professionelles medizinisches Online-Portal mit unkomplizierter digitaler Terminbuchung und umfassender Leistungsübersicht",
        en: "a tailored healthcare portal with direct appointment scheduling, physician profiles, and a patient information guide",
        es: "un portal médico con agenda de citas online, fichas de especialistas y guía completa de tratamientos",
        fr: "un portail médical avec prise de rendez-vous en ligne, présentation des praticiens et fiches d'information santé",
        pt: "um portal de saúde moderno com marcação online de consultas, perfil dos especialistas e guia de procedimentos",
        it: "un portale sanitario con prenotazione visite online, presentazione degli specialisti e schede informative",
        nl: "een medisch portaal met online afsprakensysteem en overzichtelijke presentatie van uw specialismen",
        ru: "цифровой портал клиники с удобной онлайн-записью к специалистам и подробным описанием медицинских услуг",
        ar: "بوابة طبية متطورة توفر حجز المواعيد إلكترونياً، والتعريف بالأطباء وتقديم إرشادات صحية للمرضى",
        tr: "hastalarınız için online randevu sistemi, uzman hekim tanıtımları ve tedavi rehberi içeren profesyonel bir sağlık portalı",
      },
    };
  }

  // 6. Construction / Architecture / Interior Design
  if (
    /construction|architecture|architect|interior design|contractor|bauunternehmen|architektur|arquitectura|construccion|строительство|архитектура|ساختمان|معماری|دکوراسیون|عمران|پیمانکاری|طراحی داخلی|سازه/.test(
      textToScan
    )
  ) {
    return {
      niche: "CONSTRUCTION_ARCHITECTURE",
      productFocus: "Architectural & Structural Craftsmanship (طراحی مدرن معماری، کیفیت ساخت، دکوراسیون داخلی و مصالح مرغوب)",
      praise: {
        fa: "کیفیت اجرای پروژه‌های ساختمانی، ظرافت در طراحی معماری و دکوراسیون داخلی و تعهد به استحکام سازه و مهندسی دقیق شما، واقعاً چشم‌نواز و نشان‌دهنده استانداردی ممتاز است.",
        de: "Ihre architektonische Handschrift, die erstklassige Bauausführung und die Liebe zu durchdachten Raumkonzepten und langlebigen Materialien spiegeln höchste Ingenieurskunst wider.",
        en: "Your architectural vision, engineering precision, stunning interior design aesthetics, and uncompromising structural craftsmanship truly set a high benchmark.",
        es: "Su visión arquitectónica, la precisión en la ejecución de obras, la armonía del diseño interior y la solidez constructiva demuestran un nivel superior.",
        fr: "Votre signature architecturale, la qualité irréprochable de vos réalisations et votre exigence sur les finitions intérieures sont remarquables.",
        pt: "A excelência dos seus projetos arquitetônicos, a precisão estrutural e o requinte no design de interiores evidenciam maestria construtiva.",
        it: "La cura del dettaglio architettonico, la solidità costruttiva e l'eleganza degli interni nei vostri progetti dimostrano grande professionalità.",
        nl: "Uw architectonische visie, degelijke bouwkwaliteit en oog voor hoogwaardige interieurafwerking maken diepe indruk.",
        ru: "Высокое качество строительных работ, выразительная архитектура и безупречный вкус в дизайне интерьеров вызывают искреннее восхищение.",
        ar: "الرؤية الهندسية المتميزة، ودقة التنفيذ الإنشائي، والذوق الرفيع في التصاميم والديكورات الداخلية يبرز المعايير الفائقة التي تلتزمون بها.",
        tr: "Mimari projelerinizdeki özgün çizgi, yapı kalitesindeki titizlik ve iç mekân tasarımındaki şıklık gerçek bir mühendislik ustalığını yansıtıyor.",
      },
      prototype: {
        fa: "یک پورتفولیوی آنلاین شیک با گالری باکیفیت پروژه‌های اجرا شده، نمایش جزئیات معماری و فرم استعلام قیمت و مشاوره پروژه",
        de: "ein elegantes digitales Architektur- und Bauportfolio mit beeindruckenden Projektreferenzen und digitaler Projektanfrage",
        en: "a high-end interactive architectural portfolio showcasing your completed projects, material details, and a streamlined project inquiry form",
        es: "un portafolio interactivo de proyectos arquitectónicos con galerías en alta definición y formulario de presupuestos de obra",
        fr: "un portfolio d'architecture haut de gamme avec galerie de réalisations, détails des matériaux et formulaire de devis de projet",
        pt: "um portfólio digital requintado com galeria dos projetos entregues, detalhes técnicos e solicitação de propostas",
        it: "un portfolio interattivo di alto livello con galleria dei progetti realizzati e modulo per richieste di preventivo",
        nl: "een stijlvol digitaal bouw- en architectuurportfolio met projectreferenties en offerte-aanvraagfunctie",
        ru: "презентабельное цифровое портфолио с галереей завершенных проектов, описанием материалов и формой расчета сметы",
        ar: "معرض أعمال معماري رقمي راقٍ يعرض صور المشاريع المنفذة بجودة عالية مع استمارة استشارات وطلب عروض أسعار",
        tr: "tamamladığınız projeleri yüksek çözünürlükle sergileyen, mimari detaylar ve proje teklif formu içeren prestijli bir portfolyo",
      },
    };
  }

  // 8. Fashion & Apparel Boutique
  if (
    /boutique|fashion|clothing|apparel|dress|wear|garment|mode|kleidung|ropa|vêtement|بوتیک|لباس|پوشاک|مزون|مانتو|کت‌وشلوار|شلوار|تیشرت/.test(
      textToScan
    )
  ) {
    return {
      niche: "FASHION_APPAREL",
      productFocus: "Fashion & Apparel Collections (کالکشن‌های مد و لباس، کیفیت پارچه، دوخت شیک و تنوع مدل‌ها)",
      praise: {
        fa: "کالکشن لباس‌های بسیار شیک و خوش‌پوش شما، تنوع در انتخاب پارچه‌های مرغوب، دوخت تمیز و هماهنگی فوق‌العاده با سلیقه روز مد و استایل، واقعاً متمایز و ستودنی است.",
        de: "Ihre stilvolle Modekollektion, die hochwertigen Stoffe, die exzellente Schnittführung und Ihr Gespür für moderne Trends heben Ihre Boutique deutlich hervor.",
        en: "Your stylish fashion collection, high-grade fabrics, tailored cuts, and keen eye for contemporary apparel trends reflect exceptional taste and quality.",
        es: "Su elegante colección de moda, la calidad superior de los tejidos, la perfección en los acabados y el gusto por el estilo actual son admirables.",
        fr: "L'élégance de vos collections de prêt-à-porter, la qualité des textiles, les coupes soignées et votre sens du style contemporain sont remarquables.",
        pt: "A elegância das suas coleções de roupas, a qualidade dos tecidos, o caimento impecável e o bom gosto no estilo são fantásticos.",
        it: "L'eleganza dei vostri capi di moda, la scelta di tessuti pregiati e la cura dei dettagli sartoriali riflettono grande classe.",
        nl: "Uw stijlvolle kledingcollectie, kwaliteitsstoffen en oog voor eigentijdse modetrends getuigen van buitengewoon vakmanschap.",
        ru: "Стильные коллекции одежды, качественные ткани, аккуратный пошив и превосходное чувство современного стиля выделяют ваш бренд.",
        ar: "تشكيلة الأزياء الراقية لديكم، وجودة الأقمشة، ودقة التفصيل ومواكبة أحدث صيحات الموضة تعكس ذوقكم الرفيع واهتمامكم بالأناقة.",
        tr: "Şık moda koleksiyonunuz, kaliteli kumaş seçiminiz, kusursuz dikişleriniz ve güncel trendleri yansıtan zevkiniz gerçekten göz alıcı.",
      },
      prototype: {
        fa: "یک ویترین و فروشگاه دیجیتال شیک همراه با لوک‌بوک کالکشن‌های فصلی، راهنمای سایز و امکان خرید و ثبت سفارش آنلاین",
        de: "ein eleganter Online-Showroom mit virtuellem Lookbook für Ihre Kollektionen, Größenberater und direkter Bestellmöglichkeit",
        en: "an elegant online fashion lookbook and digital boutique with seasonal collections, style guides, and instant customer orders",
        es: "una boutique digital interactiva con lookbook visual de colecciones, guía de tallas y pedidos online sencillos",
        fr: "un lookbook en ligne raffiné présentant vos collections de saison avec guide des tailles et commande directe",
        pt: "uma vitrine digital sofisticada com lookbook de coleções, guia de tamanhos e pedidos online descomplicados",
        it: "uno showroom online raffinato con lookbook delle collezioni stagionali, guida alle taglie e ordini diretti",
        nl: "een stijlvolle digitale boutique met lookbook voor uw seizoenscollecties en directe bestelmogelijkheid",
        ru: "элегантный цифровой лукбук и онлайн-бутик с сезонными коллекциями, таблицей размеров и простым оформлением заказов",
        ar: "متجر وبوتيك رقمي أنيق يعرض كتالوج الأزياء الموسمية مع دليل للمقاسات وتجربة شراء سلسة للزبائن",
        tr: "sezonluk koleksiyonlarınızı sergileyen sanal lookbook, beden rehberi ve kolay online sipariş imkânı sunan dijital butik",
      },
    };
  }

  // 9. Beauty Salon / Spa / Hair & Cosmetics
  if (
    /beauty|salon|spa|hair|barber|barbershop|cosmetic|cosmetics|friseur|peluquería|coiffure|салон красоты|парикмахерская|آرایشگاه|سالن زیبایی|پوست و مو|زیبایی|میکاپ|کراتین|کاشت ناخن/.test(
      textToScan
    )
  ) {
    return {
      niche: "BEAUTY_SALON",
      productFocus: "Beauty & Styling Services (خدمات زیبایی و آرایشی، مراقبت پوست و مو، استایلینگ و رضایت مشتریان)",
      praise: {
        fa: "ظرافت و مهارت هنری شما در استایلینگ، سلامت و شادابی پوست و مو و خلق جلوه‌ای زیبا و متناسب برای مشتریان، نشان‌دهنده استانداردی بسیار حرفه‌ای در حوزه زیبایی است.",
        de: "Ihre meisterhafte Handwerkskunst im Styling, professionelle Pflegeanwendungen und die individuelle Typberatung für Ihre Kundschaft überzeugen auf ganzer Linie.",
        en: "Your artistry in hair styling, rejuvenating skin treatments, and personalized aesthetic care bring out the very best in every client with true professionalism.",
        es: "Su maestría en el estilismo, los tratamientos personalizados de belleza y el cuidado delicado del cabello y la piel marcan un listón de calidad impecable.",
        fr: "Votre créativité en coiffure et stylisme, la qualité de vos soins esthétiques et l'attention portée à chaque client sont remarquables.",
        pt: "O talento artístico em penteados e maquiagem, os cuidados estéticos especializados e o carinho com cada cliente são admiráveis.",
        it: "La creatività nello styling, i trattamenti di bellezza rigeneranti e l'attenzione personalizzata per ciascun cliente sono eccellenti.",
        nl: "Uw vakbekwaamheid in haarstyling, professionele huidverzorging en persoonlijke service zorgen voor een heerlijke salonervaring.",
        ru: "Высокое мастерство в стайлинге, бережный уход за кожей и волосами и чуткий индивидуальный подход к клиентам вызывают восхищение.",
        ar: "اللمسات الفنية في تصفيف الشعر، والخبرة في العناية بالبشرة والجمال، والاهتمام الفائق براحة وإطلالة الزبائن تعكس احترافيتكم العالية.",
        tr: "Saç tasarımı ve stil konusundaki sanatsal ustalığınız, cilt bakımı uzmanlığınız ve müşterilerinize sunduğunuz özen takdire şayan.",
      },
      prototype: {
        fa: "یک وب‌سایت سالن زیبایی با قابلیت رزرو آنلاین زمان نوبت، منوی خدمات و تعرفه‌ها و گالری نمونه‌کارهای استایلینگ",
        de: "eine ansprechende Salon-Website mit digitalem Buchungskalender, Behandlungsübersicht und Vorher-Nachher-Fotogalerie",
        en: "a bespoke beauty salon website featuring online appointment booking, treatment menus with transparent pricing, and a transformation photo gallery",
        es: "una web para salón de belleza con reserva de citas online, carta de servicios y galería de transformaciones de imagen",
        fr: "un site web de salon esthétique avec réservation de créneaux en ligne, catalogue des soins et galerie de réalisations",
        pt: "um site moderno para salão com agendamento online de horários, tabela de serviços e portfólio visual de transformações",
        it: "un sito web elegante con prenotazione online dei trattamenti, listino prezzi e galleria delle creazioni",
        nl: "een salonwebsite met handig online afsprakensysteem, prijzenoverzicht en fotogalerij van uw creaties",
        ru: "стильный сайт салона красоты с онлайн-записью к мастерам, прайс-листом услуг и фотогалереей преображений",
        ar: "موقع أنيق لصالون التجميل يتيح حجز المواعيد إلكترونياً، عرض قائمة الخدمات والأسعار، ومعرض صور للإطلالات",
        tr: "kolay online randevu sistemi, hizmet menüsü ve saç/makyaj dönüşümlerini sergileyen görsel galerili modern salon web sitesi",
      },
    };
  }

  // 10. Jewelry & Luxury Goods
  if (
    /jewelry|jewellery|gold|watch|watches|schmuck|joyería|bijouterie|ювелир|золото|طلا|جواهر|طلافروشی|جواهرات|ساعت|ساعت‌فروشی/.test(
      textToScan
    )
  ) {
    return {
      niche: "JEWELRY_LUXURY",
      productFocus: "Jewelry & Fine Luxury Craftsmanship (ظرافت ساخت جواهرات، اصالت طلا، سنگ‌های قیمتی و طراحی لوکس)",
      praise: {
        fa: "ظرافت خیره‌کننده در تراش و ساخت جواهرات، اصالت و عیار متریال طلا و جواهر و سلیقه خاص در عرضه کارهای لوکس و ماندگار شما واقعاً چشم‌نواز است.",
        de: "Die außergewöhnliche Präzision Ihrer Goldschmiedekunst, die Brillanz der Edelsteine und das zeitlose Design Ihrer Schmuckstücke sind absolut faszinierend.",
        en: "The breathtaking craftsmanship of your jewelry, the purity of your gold, the brilliance of your gemstones, and your timeless luxury designs are truly captivating.",
        es: "La delicadeza en el diseño de sus joyas, la nobleza de los metales y el brillo impecable de sus piezas transmiten una exclusividad única.",
        fr: "La finesse d'exécution de vos créations joaillières, la pureté des métaux précieux et l'élégance intemporelle de vos pièces sont remarquables.",
        pt: "O primor na confecção das joias, a pureza dos metais nobres e o brilho dos designs exclusivos refletem luxo e perfeição.",
        it: "La maestria orafa nella lavorazione dei preziosi, la lucentezza delle gemme e l'eleganza senza tempo dei vostri gioielli sono ammirevoli.",
        nl: "Het verfijnde vakmanschap van uw sieraden, de zuiverheid van de edelmetalen en uw tijdloze ontwerpen stralen pure klasse uit.",
        ru: "Филигранное ювелирное мастерство, чистота драгоценных металлов и утонченный дизайн ваших украшений вызывают неподдельный восторг.",
        ar: "الدقة الفائقة في صياغة المجوهرات، ونقاء الذهب والأحجار الكريمة، والتصاميم الفاخرة الخالدة تعكس أصالة وفخامة معروضاتكم.",
        tr: "Mücevherlerinizdeki göz alıcı işçilik, değerli madenlerin kalitesi ve zamansız lüks tasarımlarınız kusursuz bir zarafeti temsil ediyor.",
      },
      prototype: {
        fa: "یک شو روم و گالری دیجیتال لوکس با تصاویر نمای نزدیک جواهرات، نمایش مشخصات و شناسنامه و امکان سفارش اختصاصی",
        de: "ein edler digitaler Showroom mit hochauflösenden Detailaufnahmen Ihrer Schmuckstücke, Zertifikatsdetails und individueller Bestellanfrage",
        en: "a luxury digital showroom featuring ultra-high-definition jewelry showcases, authenticity certificate details, and bespoke order requests",
        es: "un escaparate digital exclusivo con fotos de alta resolución de sus joyas, fichas de autenticidad y pedidos a medida",
        fr: "un écrin numérique haut de gamme présentant vos pièces en gros plan, certificats d'authenticité et demandes sur mesure",
        pt: "um showroom digital de luxo com fotos detalhadas das peças, informações de autenticidade e solicitações de encomendas exclusivas",
        it: "una vetrina digitale di lusso con immagini ravvicinate dei gioielli, schede tecniche e richieste su misura",
        nl: "een exclusieve digitale showroom met detailfoto's van uw sieraden en mogelijkheden voor maatwerkopdrachten",
        ru: "роскошная цифровая витрина ювелирных изделий с макросъемкой украшений, паспортами изделий и приемом индивидуальных заказов",
        ar: "معرض رقمي فاخر يبرز تفاصيل المجوهرات بصور فائقة الدقة مع شهادات الأصالة وإمكانية طلب تصاميم خاصة",
        tr: "mücevherlerinizi yakından sergileyen yüksek çözünürlüklü dijital vitrin, sertifika detayları ve özel sipariş talep modülü",
      },
    };
  }

  // 11. Legal & Consulting
  if (
    /lawyer|law firm|attorney|legal|consulting|rechtsanwalt|anwalt|abogado|avocat|юрист|адвокат|وکالت|وکیل|مشاوره حقوقی|حقوقی|دادگستری/.test(
      textToScan
    )
  ) {
    return {
      niche: "LEGAL_CONSULTING",
      productFocus: "Legal & Advisory Services (مشاوره تخصصی، دفاع دقیق حقوقی، امانتداری و حل پرونده‌ها)",
      praise: {
        fa: "تخصص دقیق حقوقی، رویکرد تحلیلی و امانتداری شما در دفاع از حقوق موکلین و راهبری پرونده‌ها، نشان از اعتبار و وجدان کاری بالا دارد.",
        de: "Ihre fundierte juristische Expertise, die gewissenhafte Vertretung Ihrer Mandanten und Ihre Integrität genießen verdientes Ansehen.",
        en: "Your sharp legal acumen, meticulous client advocacy, unwavering integrity, and proven track record make your firm a trusted legal authority.",
        es: "Su sólido rigor jurídico, la defensa leal de los intereses de sus clientes y la transparencia en la asesoría legal transmiten gran confianza.",
        fr: "Votre expertise juridique pointue, la défense rigoureuse de vos clients et votre intégrité déontologique inspirent une confiance totale.",
        pt: "A sólida competência jurídica, a defesa diligente dos clientes e a ética irrepreensível consolidam a reputação do seu escritório.",
        it: "La profonda competenza legale, la dedizione nella difesa dei clienti e l'integrità etica contraddistinguono il vostro studio.",
        nl: "Uw gedegen juridische expertise, nauwgezette belangenbehartiging en betrouwbaarheid vormen een stevig fundament.",
        ru: "Глубокая правовая экспертиза, добросовестная защита интересов доверителей и высокая юридическая этика вызывают полное доверие.",
        ar: "الخبرة القانونية الراسخة، والحرص على حماية حقوق الموكلين، والنزاهة والأمانة تعكس المكانة الرفيعة لمكتبكم.",
        tr: "Derin hukuki bilginiz, müvekkillerinizin haklarını titizlikle savunmanız ve güvenilir danışmanlığınız saygı uyandırıyor.",
      },
      prototype: {
        fa: "یک وب‌سایت رسمی حقوقی با امکان رزرو مشاوره آنلاین، معرفی حوزه‌های تخصصی وکالت و مقالات حقوقی کاربردی",
        de: "ein seriöser Kanzleiauftritt mit digitaler Erstberatungsanfrage, Darstellung Ihrer Rechtsgebiete und Mandanteninformationen",
        en: "a prestigious legal practice portal featuring confidential consultation booking, practice area overviews, and client resource guides",
        es: "un portal legal profesional con solicitud de primera consulta online, detalle de áreas de práctica y recursos informativos",
        fr: "un site de cabinet juridique institutionnel avec demande de consultation en ligne, domaines d'intervention et articles d'actualité",
        pt: "um portal institucional para o escritório de advocacia com solicitação de consultoria online e áreas de especialização",
        it: "un portale professionale con richiesta di consulenza online, aree di attività e informazioni per i clienti",
        nl: "een representatieve website voor uw kantoor met intake-aanvraag en heldere toelichting op uw rechtsgebieden",
        ru: "солидный сайт юридической фирмы с конфиденциальной формой записи на консультацию и описанием практик",
        ar: "موقع قانوني رصين يتيح حجز الاستشارات المبدئية إلكترونياً، والتعريف بمجالات الاختصاص القانوني",
        tr: "danışmanlık randevu sistemi, uzmanlık alanları tanıtımı ve güven veren kurumsal yapısıyla modern bir hukuk bürosu web sitesi",
      },
    };
  }

  // 12. Logistics / Freight / Trade
  if (
    /logistics|freight|cargo|shipping|import|export|transport|spedition|logistica|транспорт|логистика|حمل و نقل|باربری|ترانزیت|صادرات|واردات|گمرک/.test(
      textToScan
    )
  ) {
    return {
      niche: "LOGISTICS_TRADE",
      productFocus: "Logistics, Supply Chain & Cargo Reliability (مدیریت لجستیک، ترانزیت کالا، ترخیص گمرکی و حمل و نقل)",
      praise: {
        fa: "نظم در برنامه‌ریزی حمل و نقل، دقت در تحویل به‌موقع محموله‌ها و تعهد بالای شما در جابجایی ایمن بار و تجارت، نشان از توانمندی و شبکه قدرتمند کاری شماست.",
        de: "Ihre logistische Zuverlässigkeit, pünktliche Frachtabwicklung und die transparente Sendungsverfolgung sprechen für hervorragendes Supply-Chain-Management.",
        en: "Your logistical precision, on-time freight deliveries, secure cargo handling, and dedicated client tracking represent outstanding supply chain dependability.",
        es: "Su puntualidad en los envíos, la seguridad en el transporte de mercancías y la eficiencia logística generan una enorme fiabilidad para sus clientes.",
        fr: "Votre ponctualité dans l'acheminement des frets, la traçabilité des cargaisons et la fiabilité de vos opérations logistiques sont exemplaires.",
        pt: "A pontualidade nas entregas, a segurança no transporte de cargas e a eficiência operacional tornam sua logística altamente confiável.",
        it: "La puntualità nelle spedizioni, la sicurezza nel trasporto merci e l'affidabilità logistica sono punti di forza indiscutibili.",
        nl: "Uw logistieke punctualiteit, veilige vrachtverwerking en betrouwbare dienstverlening onderscheiden uw onderneming.",
        ru: "Четкая логистика, своевременная доставка грузов и высокая надежность экспедиторских услуг заслуживают искреннего доверия.",
        ar: "الدقة العالية في مواعيد الشحن، والأمان في نقل البضائع، والاحترافية في إدارة سلاسل الإمداد تعكس كفاءتكم التشغيلية.",
        tr: "Taşımacılıktaki dakikliğiniz, güvenli yük sevkiyatınız ve lojistik ağınızın verimliliği iş ortaklarınıza tam bir güven veriyor.",
      },
      prototype: {
        fa: "یک سامانه دیجیتال باربری و حمل و نقل با قابلیت استعلام آنلاین کرایه حمل، پیگیری بار و ثبت سفارش ترخیص و ترانزیت",
        de: "ein modernes Logistikportal mit Frachtpreiskalkulation, digitaler Transportanfrage und Statusverfolgung für Ihre Kunden",
        en: "a streamlined freight and logistics platform featuring instant shipping quote calculators, cargo inquiry, and service overviews",
        es: "un portal logístico con cotizador de fletes online, seguimiento de envíos y solicitud directa de transporte",
        fr: "un portail logistique avec calculateur de tarifs de transport, demande de cotation et suivi de fret",
        pt: "um portal logístico com cotação de frete online, solicitação de coletas e apresentação das rotas atendidas",
        it: "un portale logistico con preventivatore spedizioni online, richiesta trasporto e panoramica dei servizi",
        nl: "een logistiek portaal met online vrachtcalculatie en snelle offerte-aanvragen voor uw klanten",
        ru: "логистический веб-портал с калькулятором стоимости перевозки, формой расчета фрахта и перечнем маршрутов",
        ar: "بوابة شحن ونقل إلكترونية تتيح حساب تكاليف النقل وطلب عروض أسعار شحن الحمولات بسهولة",
        tr: "navlun hesaplama modülü, taşıma talebi oluşturma ve güzergâh tanıtımı sunan profesyonel bir lojistik web portalı",
      },
    };
  }

  // 13. General Retail Store
  if (
    /shop|store|retail|market|supermarket|handels|tienda|magasin|магазин|فروشگاه|بازار|مارکت|سوپرمارکت|پخش/.test(
      textToScan
    )
  ) {
    return {
      niche: "GENERAL_RETAIL",
      productFocus: "Curated Store Products & Customer Service (تنوع محصولات، قیمت‌گذاری منصفانه، اصالت کالا و احترام به خریداران)",
      praise: {
        fa: "تنوع عالی محصولات، اطمینان از کیفیت و اصالت کالاها و احترامی که برای رضایت و تجربه خریداران قائل هستید، فروشگاه شما را به انتخابی مطمئن و خوشنام تبدیل کرده است.",
        de: "Ihr vielseitiges Warensortiment, die faire Preisgestaltung und Ihr zuvorkommender Kundenservice zeichnen Ihr Fachgeschäft besonders aus.",
        en: "Your diverse product selection, commitment to genuine quality, fair pricing, and sincere respect for customer satisfaction make your store a trusted local destination.",
        es: "La excelente variedad de sus productos, la garantía de calidad y el trato cercano y respetuoso a los clientes convierten su tienda en un referente de confianza.",
        fr: "La richesse de votre catalogue de produits, l'authenticité de vos articles et votre sens du service client sont très appréciés.",
        pt: "A variedade dos produtos, a garantia de procedência e qualidade e o atendimento dedicado aos clientes tornam sua loja muito estimada.",
        it: "L'ampia gamma di prodotti selezionati, la qualità garantita e la cortesia verso i clienti rendono il vostro punto vendita un punto di riferimento.",
        nl: "Uw veelzijdige assortiment, betrouwbare kwaliteit en klantvriendelijke benadering maken uw winkel zeer gewaardeerd.",
        ru: "Широкий ассортимент товаров, гарантия подлинного качества и уважительное отношение к покупателям делают ваш магазин надежным выбором.",
        ar: "تنوع المنتجات المميز، والحرص على الجودة والأصالة، والتعامل الراقي مع الزبائن يجعل متجركم وجهة تسوق موثوقة.",
        tr: "Zengin ürün çeşitliliğiniz, kaliteli ve orijinal ürün garantiniz ve müşterilerinize gösterdiğiniz samimi özen mağazanızı güvenilir kılıyor.",
      },
      prototype: {
        fa: "یک فروشگاه آنلاین اختصاصی با کاتالوگ طبقه‌بندی شده محصولات، امکان جستجو و فیلتر، و ثبت سفارش مستقیم",
        de: "ein moderner digitaler Onlineshop mit kategorisiertem Produktkatalog, Suchfunktionen und unkomplizierter Bestellabwicklung",
        en: "a bespoke digital storefront featuring organized product categories, smart search filters, and an easy direct ordering system",
        es: "una tienda online moderna con catálogo categorizado de artículos, filtros de búsqueda y pedidos directos sin fricción",
        fr: "une boutique en ligne sur mesure avec catalogue classé, moteur de recherche et passage de commande simplifié",
        pt: "uma loja virtual moderna com catálogo categorizado, filtros de busca e finalização rápida de pedidos",
        it: "un e-commerce su misura con catalogo organizzato per categorie, filtri di ricerca e ordini intuitivi",
        nl: "een overzichtelijke webshop met categorie-indeling, zoekfilters en een gestroomlijnd bestelproces",
        ru: "современный интернет-магазин с каталогом товаров по категориям, удобным поиском и быстрым оформлением заказов",
        ar: "متجر إلكتروني متكامل يضم كتالوجاً منظماً للمنتجات، خاصية البحث والفلترة وتجربة تسوق سريعة",
        tr: "kategorize edilmiş ürün kataloğu, akıllı arama filtreleri ve kolay doğrudan sipariş imkânı sunan modern bir e-ticaret sitesi",
      },
    };
  }

  // 14. General Services (Comprehensive fallback)
  return {
    niche: "GENERAL_SERVICES",
    productFocus: "Professional Craftsmanship & Dedicated Service (کیفیت کار، دقت در تحویل خدمات و تعهد به رضایت مشتری)",
    praise: {
      fa: "کیفیت بالا، دقت در ارائه خدمات و تعهدی که به رضایت کامل مراجعین و مشتریان خود دارید، نشان‌دهنده تسلط و استاندارد کاری ممتاز شماست.",
      de: "Die hohe Qualität Ihrer Arbeit, Ihre Zuverlässigkeit und Ihr spürbarer Einsatz für die Zufriedenheit Ihrer Kunden zeichnen Ihr Unternehmen aus.",
      en: "The high quality of your work, your meticulous attention to client needs, and your strong commitment to excellence truly set your business apart.",
      es: "La alta calidad de sus servicios, la dedicación hacia sus clientes y el rigor profesional en su labor merecen el mayor reconocimiento.",
      fr: "La qualité constante de vos prestations, votre écoute des besoins clients et votre sérieux professionnel sont exemplaires.",
      pt: "A excelência dos seus serviços, o compromisso com a satisfação dos clientes e a dedicação diária são admiráveis.",
      it: "L'alta qualità del vostro operato, la serietà verso i clienti e la professionalità dimostrata sono un segno distintivo.",
      nl: "De hoge kwaliteit van uw dienstverlening, betrouwbaarheid en toewijding aan uw klanten vallen direct op.",
      ru: "Высокое качество вашей работы, ответственное отношение к клиентам и профессионализм вызывают самое глубокое уважение.",
      ar: "الجودة العالية في تقديم الخدمات، والحرص على رضا العملاء، والاحترافية في العمل تعكس المعايير الممتازة لمؤسستكم.",
      tr: "Sunduğunuz hizmetlerdeki yüksek kalite, müşteri memnuniyetine verdiğiniz önem ve işinizdeki titizlik takdir topluyor.",
    },
    prototype: {
      fa: "یک وب‌سایت مدرن با معرفی جامع خدمات، نمونه‌کارها، نظرات مشتریان و فرم آسان درخواست خدمت و پیش‌فاکتور",
      de: "eine moderne Unternehmenswebsite mit umfassender Leistungsübersicht, Referenzen und einfacher digitaler Kundenanfrage",
      en: "a bespoke corporate website showcasing your services, verified customer testimonials, and an intuitive client inquiry form",
      es: "un sitio web moderno con presentación de servicios, testimonios de clientes y formulario de solicitud de presupuesto",
      fr: "un site web moderne présentant vos services, avis clients et formulaire de prise de contact directe",
      pt: "um site corporativo moderno com apresentação dos serviços, avaliações de clientes e formulário de orçamento",
      it: "un sito web moderno con panoramica dei servizi, recensioni e modulo per richieste dirette",
      nl: "een representatieve bedrijfswebsite met overzicht van uw diensten, klantervaringen en offerteformulier",
      ru: "современный корпоративный сайт с подробным описанием услуг, отзывами клиентов и формой быстрой заявки",
      ar: "موقع إلكتروني حديث يقدم خدماتكم باحترافية مع استعراض آراء العملاء واستمارة سهلة لطلب الخدمة وعروض الأسعار",
      tr: "hizmetlerinizi kapsamlı şekilde tanıtan, müşteri yorumları ve kolay teklif talep formu içeren modern bir kurumsal web sitesi",
    },
  };
}
