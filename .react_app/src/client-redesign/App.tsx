import { useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import {
  BedDouble, Building2, CalendarDays, Check, ChevronDown, MoonStar, ScrollText,
  Minus, Plus, Send, Users, Bus, Sparkles, ClipboardList, MessageCircle,
  BadgePercent, Clock3, Info, ShieldCheck, Store, Share2, Globe, FileImage, SkipForward, RefreshCcw, Palette,
} from "lucide-react";

/* ---------- اللغات المعتمدة ---------- */

type Lang = "ar" | "ur" | "en" | "fr" | "id" | "bn" | "tr" | "fa" | "sw";
type SectionId = "hotels" | "madinah" | "umrah" | "proxy";

const LANGS: { code: Lang; name: string; dir: "rtl" | "ltr"; locale: string }[] = [
  { code: "ar", name: "العربية", dir: "rtl", locale: "ar-SA" },
  { code: "ur", name: "اردو", dir: "rtl", locale: "ur-PK" },
  { code: "en", name: "English", dir: "ltr", locale: "en-GB" },
  { code: "fr", name: "Français", dir: "ltr", locale: "fr-FR" },
  { code: "id", name: "Bahasa Indonesia", dir: "ltr", locale: "id-ID" },
  { code: "bn", name: "বাংলা", dir: "ltr", locale: "bn-BD" },
  { code: "tr", name: "Türkçe", dir: "ltr", locale: "tr-TR" },
  { code: "fa", name: "فارسی", dir: "rtl", locale: "fa-IR" },
  { code: "sw", name: "Kiswahili", dir: "ltr", locale: "sw-KE" },
];

function detectLang(): Lang {
  try {
    const nav = (navigator.language || "ar").toLowerCase().split("-")[0];
    return LANGS.some((l) => l.code === nav) ? (nav as Lang) : "ar";
  } catch {
    return "ar";
  }
}

/* ---------- قاموس الترجمة ---------- */

const ar = {
  brand1: "عمرة", brand2: "المقيم والزائر", whatsapp: "واتساب", language: "اللغة",
  header: ["فنادق وعمائر", "زيارة المدينة", "العمرة من المدينة", "العمرة بالإنابة"],
  chooseOffers: "اختيار العروض",
  moreOffers: "المزيد من العروض", lessOffers: "عرض أقل",
  orders: ["القسم الأول", "القسم الثاني", "القسم الثالث", "القسم الرابع"],
  sections: ["فنادق وعمائر", "زيارة المدينة المنورة من مكة", "العمرة من المدينة", "العمرة بالإنابة"],
  sectionDesc: [
    "حجز بالسرير مع مجموعة عمرة أو غرفة خاصة في مكة المكرمة، بسعر لليلة الواحدة.",
    "رحلات من مكة إلى المدينة المنورة والعودة — بنفس اليوم أو بمبيت — مع زيارة الروضة والمزارات.",
    "باقات من المدينة المنورة إلى مكة المكرمة لأداء العمرة، مع النقل والسكن في مكة.",
    "عمرة بدل تؤدّى في مكة المكرمة نيابةً عن صاحبها، وكل عرض مع شهادة إتمام باسمه.",
  ],
  offersOf: (s: string) => `عروض ${s}`,
  discount: (n: number) => `خصم ${n}%`,
  def: "الديفولت",
  beforeOffer: "قبل العرض",
  chooseThis: "اختر هذا العرض",
  chosenBtn: "العرض مختار — في نموذج الحجز بالأعلى",
  chosenAlert: "هذا العرض الذي اخترته، أكمل الحجز الآن",
  hotelsNote: " — تزيدها من نموذج الحجز",
  formTitle: "نموذج الحجز",
  chooseSection: "اختيار القسم",
  chooseOffer: "اختيار العرض",
  changeOffer: "تغيير العرض",
  sectionWord: "القسم",
  selectedOffer: "عرض مختار",
  priceWord: "السعر",
  insteadOf: "بدلًا من",
  entryDate: "تاريخ الدخول",
  hide: "إخفاء",
  changeDay: "تغيير اليوم",
  nightsWord: "عدد الليالي",
  noStayNote: "(بدون مبيت — العودة بنفس اليوم)",
  checkoutAuto: "تاريخ الخروج (تلقائي)",
  decNights: "إنقاص الليالي", incNights: "زيادة الليالي",
  decCount: "إنقاص العدد", incCount: "زيادة العدد",
  idLabel: "رقم الجواز / الإقامة / التأشيرة",
  idPh: "اكتب الرقم هنا",
  optional: "(اختياري)",
  firstName: "الاسم الأول",
  firstNamePh: "مثال: محمد",
  whatsappLabel: "رقم الواتساب",
  whatsappInvalid: "رقم الواتساب غير صحيح: اختر كود الدولة واكتب الرقم المحلي بدون صفر البداية (مثال السعودي: 5xxxxxxxx فيصبح +9665xxxxxxxx). عدد أرقام الرقم المحلي لهذه الدولة:",
  countryCode: "مفتاح الدولة",
  nationality: "الجنسية",
  nationalityPh: "اكتب جنسيتك باليد هنا",
  docTitle: "رفع صورة وثيقة الجواز (اختياري)",
  docBody: "تم حفظ حجزك. إن رغبت، أرسل صورة وثيقة الجواز عبر واتساب الآن وأرفق الصورة في المحادثة، أو تخطَّ هذه الخطوة — التخطي لا يوقف الحجز ولا يلغيه.",
  docSend: "إرسال صورة الوثيقة عبر واتساب",
  docSkip: "تخطي",
  shareBooking: "مشاركة الحجز",
  bookingNo: "رقم الحجز",
  inquiries: "واتساب الموقع للاستفسار",
  other: "أخرى",
  gender: "الجنس",
  male: "ذكر", female: "أنثى",
  invoice: "ملخص الفاتورة",
  entryWord: "الدخول", checkoutWord: "الخروج",
  nightsShort: "الليالي",
  calculation: "الحساب",
  totalWord: "الإجمالي",
  currency: "ريال",
  send: "إرسال الحجز",
  sending: "جارٍ إرسال الحجز…",
  completeFields: "فضلًا أكمل الحقول التالية:",
  saveError: "تعذّر حفظ الحجز الآن، تأكد من الاتصال وحاول مرة أخرى.",
  loadError: "تعذّر تحميل الحجوزات المحفوظة الآن.",
  bookingsTitle: "الحجوزات المستلمة",
  noBookings: "لا توجد حجوزات بعد.",
  done: (name: string) => `تم استلام حجزك يا ${name}، وظهر في قائمة الحجوزات أسفل الصفحة. سنتواصل معك على الواتساب للتأكيد.`,
  footer: [
    { label: "من نحن", body: "«عمرة المقيم والزائر» خدمة حجز بأربعة أقسام: الفنادق والعمائر في مكة، وبرامج زيارة المدينة المنورة من مكة، وباقات العمرة من المدينة، وعمرة بالإنابة. اختر العرض المناسب من أي قسم، وعبّئ نموذج الحجز الموحد، وسنتواصل معك على الواتساب للتأكيد." },
    { label: "سياسة الموقع", body: "الأسعار المعروضة بالريال السعودي كما هي مكتوبة في كل عرض، والعروض سارية حتى التاريخ أو نفاد المقاعد المذكور في بطاقة العرض. إرسال نموذج الحجز طلب حجز، ولا يُعد الحجز مؤكدًا إلا بعد تواصلنا معك على الواتساب وتأكيد التوفر والسعر النهائي." },
    { label: "أضف عرضك معنا", body: "عندك فندق أو عمارة أو برنامج رحلات وتبغى تعرضه في أحد الأقسام الأربعة؟ راسلنا واتساب على 0535886495 باسم المنشأة ونوع العرض والسعر، وسنراجع العرض ونضيفه في قسمه المناسب." },
    { label: "شبكات التواصل الاجتماعي", body: "تواصلنا الأساسي عبر الواتساب على الرقم 0535886495 للحجز والاستفسار وإضافة العروض." },
  ],
  nightsLabel: (n: number) =>
    n === 0 ? "بدون مبيت — نفس اليوم" : n === 1 ? "ليلة واحدة" : n === 2 ? "ليلتان"
    : n === 3 ? "ثلاث ليالي" : n === 4 ? "أربع ليالي" : n === 5 ? "خمس ليالي" : `${n} ليالي`,
  noStay: "بدون مبيت",
  roomNames: { quint: "غرفة خماسية", quad: "غرفة رباعية", triple: "غرفة ثلاثية", double: "غرفة ثنائية" },
  roomsBeds: {
    quint: "غرفة خماسية (٥ أسرّة)", quad: "غرفة رباعية (٤ أسرّة)",
    triple: "غرفة ثلاثية (٣ أسرّة)", double: "غرفة ثنائية (سريران)", private: "غرفة خاصة كاملة",
  },
  hotelBedTitle: (room: string) => `سرير مجموعة عمرة — ${room}`,
  privateTitle: "غرفة خاصة كاملة",
  madinahNoStayTitle: "زيارة المدينة المنورة — بدون مبيت (نفس اليوم)",
  madinahTitle: (n: string) => `برنامج زيارة المدينة المنورة — ${n}`,
  umrahTitle: (n: string) => `باقة عمرة من المدينة — ${n} في مكة`,
  proxyTitles: [
    "عمرة عن متوفى — مع شهادة", "عمرة عن عاجز — مع شهادة", "عمرة عن الوالدين — مع شهادتين",
    "عمرة مع دعاء وصدقة — مع شهادة", "عمرة VIP مع توثيق كامل — مع شهادة",
  ],
  hotelShort: ["عمارة النور", "فندق دار الإيمان"],
  proxyExtraTitles: [
    "عمرة عن متوفى — مع سقيا الماء", "عمرة عن عاجز — مع إطعام", "عمرة عن الوالدين — مع سقيا وإطعام",
    "عمرة عن جد أو جدة — مع شهادة", "عمرة عن أخ أو أخت — مع شهادة",
    "عمرة عن متوفى — مع توثيق مصوّر", "عمرة عن عاجز — مع توثيق مصوّر", "عمرة عن الوالدين — مع توثيق مصوّر",
    "عمرة عن متوفى — VIP كامل", "عمرة عن عاجز — VIP كامل",
  ],
  places: {
    quintPlace: "عمارة النور — العزيزية، مكة المكرمة",
    darIman: "فندق دار الإيمان — مكة المكرمة",
    madinahRoute: "من مكة المكرمة إلى المدينة المنورة والعودة",
    umrahRoute: "من المدينة المنورة إلى مكة المكرمة والعودة",
    proxyDead: "تؤدّى في مكة المكرمة نيابةً عن المتوفى",
    proxyUnable: "تؤدّى في مكة المكرمة نيابةً عن العاجز",
    proxyParents: "تؤدّى في مكة المكرمة نيابةً عن الوالدين",
    proxyOwner: "تؤدّى في مكة المكرمة نيابةً عن صاحبها",
  },
  roomTypes: {
    noStay: "بدون سكن — ذهاب وعودة بنفس اليوم",
    sharedMadinah: "سكن مشترك في المدينة — غرفة رباعية",
    sharedMakkah: "سكن مشترك في مكة — غرفة رباعية",
  },
  proxyRooms: [
    "عمرة بدل واحدة + شهادة إتمام", "عمرة بدل واحدة + شهادة إتمام",
    "عمرتان بدل + شهادتا إتمام", "عمرة بدل + دعاء وصدقة + شهادة إتمام",
    "عمرة بدل + شهادة + توثيق مصوّر كامل",
  ],
  inc: {
    bedInRoom: (room: string) => `سرير واحد داخل ${room} مع مجموعة عمرة`,
    pricePerBed: "السعر للسرير الواحد في الليلة",
    priceQuadPlus: (p: number) => `السعر = سعر الرباعية + ${p}%`,
    wholeRoom: "الغرفة كاملة لك ولمن معك",
    pricePerRoom: "السعر للغرفة الواحدة في الليلة",
    transportSameDay: "نقل من مكة إلى المدينة والعودة بنفس اليوم",
    rawdah: "زيارة الروضة والمزارات",
    noStayReturn: "بدون سكن — العودة في نفس اليوم",
    transportMadinah: "نقل من مكة إلى المدينة والعودة",
    stayProphet: (n: string) => `سكن ${n} قريب من الحرم النبوي`,
    umrahStay: (n: string) => `${n} في مكة المكرمة لأداء العمرة`,
    transportStay: (n: string) => `نقل ذهابًا وعودة + سكن ${n}`,
  },
  proxyInc: [
    ["أداء عمرة كاملة نيابةً عن المتوفى", "شهادة إتمام باسمه"],
    ["أداء عمرة كاملة نيابةً عن العاجز", "شهادة إتمام باسمه"],
    ["عمرة كاملة لوالدك وعمرة كاملة لوالدتك", "شهادة إتمام باسم كل منهما"],
    ["أداء عمرة كاملة نيابةً عن الاسم المُرسل", "دعاء وصدقة تُقدَّم في الحرم", "شهادة إتمام باسمه"],
    ["أداء عمرة كاملة نيابةً عن الاسم المُرسل", "شهادة إتمام + توثيق مصوّر يُرسل واتساب"],
  ],
  units: {
    bedNight: "ريال / سرير / ليلة", roomNight: "ريال / غرفة / ليلة",
    personProgram: "ريال / شخص للبرنامج كاملًا", personPackage: "ريال / شخص للباقة كاملة",
    umrahPackage: "ريال / عمرة للباقة كاملة", packageFull: "ريال / باقة كاملة",
  },
  counts: { beds: "عدد الأسرة", rooms: "عدد الغرف", seats: "عدد المقاعد", umrahs: "عدد العمرات", packages: "عدد الباقات" },
  valid: { untilDate: "ساري للحجوزات حتى 29 يناير 2027", untilSeats: "ساري حتى نفاد مقاعد الرحلة" },
};

type Dict = typeof ar;

const ur: Dict = {
  brand1: "عمرہ", brand2: "مقیم و زائر", whatsapp: "واٹس ایپ", language: "زبان",
  header: ["ہوٹل و عمارتیں", "مدینہ کی زیارت", "مدینہ سے عمرہ", "عمرہ بالنیابت"],
  chooseOffers: "آفرز منتخب کریں",
  moreOffers: "مزید آفرز", lessOffers: "کم آفرز",
  orders: ["پہلا شعبہ", "دوسرا شعبہ", "تیسرا شعبہ", "چوتھا شعبہ"],
  sections: ["ہوٹل و عمارتیں", "مکہ سے مدینہ منورہ کی زیارت", "مدینہ سے عمرہ", "عمرہ بالنیابت"],
  sectionDesc: [
    "مکہ مکرمہ میں عمرہ گروپ کے ساتھ بستر یا نجی کمرہ، فی رات قیمت پر۔",
    "مکہ سے مدینہ منورہ کے سفر اور واپسی — اسی دن یا قیام کے ساتھ — روضہ اور زیارات سمیت۔",
    "مدینہ منورہ سے مکہ مکرمہ عمرہ ادائیگی کے پیکجز، نقل و حمل اور مکہ میں رہائش سمیت۔",
    "بدل عمرہ جو مکہ مکرمہ میں صاحب کی طرف سے ادا کیا جاتا ہے، ہر آفر اس کے نام کی تکمیلی سند کے ساتھ۔",
  ],
  offersOf: (s) => `${s} کی آفرز`,
  discount: (n) => `${n}% رعایت`,
  def: "ڈیفالٹ",
  beforeOffer: "آفر سے پہلے",
  chooseThis: "یہ آفر منتخب کریں",
  chosenBtn: "آفر منتخب ہے — اوپر بکنگ فارم میں",
  chosenAlert: "یہی آفر ہے جو آپ نے منتخب کی — ابھی بکنگ مکمل کریں",
  hotelsNote: " — بکنگ فارم سے بڑھائیں",
  formTitle: "بکنگ فارم",
  chooseSection: "شعبہ منتخب کریں",
  chooseOffer: "آفر منتخب کریں",
  changeOffer: "آفر بدلیں",
  sectionWord: "شعبہ",
  selectedOffer: "منتخب آفر",
  priceWord: "قیمت",
  insteadOf: "بجائے",
  entryDate: "داخلے کی تاریخ",
  hide: "چھپائیں",
  changeDay: "دن بدلیں",
  nightsWord: "راتوں کی تعداد",
  noStayNote: "(بغیر قیام — اسی دن واپسی)",
  checkoutAuto: "روانگی کی تاریخ (خودکار)",
  decNights: "راتیں کم کریں", incNights: "راتیں بڑھائیں",
  decCount: "تعداد کم کریں", incCount: "تعداد بڑھائیں",
  idLabel: "پاسپورٹ / اقامہ / ویزا نمبر",
  idPh: "نمبر یہاں لکھیں",
  optional: "(اختیاری)",
  firstName: "پہلا نام",
  firstNamePh: "مثال: محمد",
  whatsappLabel: "واٹس ایپ نمبر",
  whatsappInvalid: "واٹس ایپ نمبر درست نہیں: ملک کا کوڈ منتخب کر کے مقامی نمبر ابتدائی صفر کے بغیر لکھیں (سعودی مثال: 5xxxxxxxx)۔ اس ملک کے لیے درکار ہندسے:",
  countryCode: "ملک کا کوڈ",
  nationality: "قومیت",
  nationalityPh: "اپنی قومیت یہاں اپنے ہاتھ سے لکھیں",
  docTitle: "پاسپورٹ دستاویز کی تصویر بھیجیں (اختیاری)",
  docBody: "آپ کی بکنگ محفوظ ہو گئی ہے۔ چاہیں تو ابھی واٹس ایپ پر پاسپورٹ دستاویز کی تصویر بھیجیں اور گفتگو میں تصویر منسلک کریں، یا یہ مرحلہ چھوڑ دیں — چھوڑنے سے بکنگ نہیں رکتی اور نہ منسوخ ہوتی ہے۔",
  docSend: "واٹس ایپ پر دستاویز کی تصویر بھیجیں",
  docSkip: "چھوڑ دیں",
  shareBooking: "بکنگ شیئر کریں",
  bookingNo: "بکنگ نمبر",
  inquiries: "استفسار کے لیے سائٹ واٹس ایپ",
  other: "دیگر",
  gender: "جنس",
  male: "مرد", female: "عورت",
  invoice: "بل کا خلاصہ",
  entryWord: "داخلہ", checkoutWord: "روانگی",
  nightsShort: "راتیں",
  calculation: "حساب",
  totalWord: "کل",
  currency: "ریال",
  send: "بکنگ بھیجیں",
  sending: "بکنگ بھیجی جا رہی ہے…",
  completeFields: "براہ کرم یہ خانے مکمل کریں:",
  saveError: "ابھی بکنگ محفوظ نہ ہو سکی، کنکشن چیک کر کے دوبارہ کوشش کریں۔",
  loadError: "محفوظ بکنگز ابھی لوڈ نہ ہو سکیں۔",
  bookingsTitle: "موصولہ بکنگز",
  noBookings: "ابھی کوئی بکنگ نہیں۔",
  done: (name) => `${name}، آپ کی بکنگ موصول ہو گئی اور صفحے کے نیچے فہرست میں ظاہر ہے۔ تصدیق کے لیے واٹس ایپ پر رابطہ کریں گے۔`,
  footer: [
    { label: "ہمارے بارے میں", body: "«عمرہ مقیم و زائر» چار شعبوں کی بکنگ سروس ہے: مکہ میں ہوٹل و عمارتیں، مکہ سے مدینہ منورہ کے پروگرام، مدینہ سے عمرہ پیکجز، اور عمرہ بالنیابت۔ کسی بھی شعبے سے آفر منتخب کریں، بکنگ فارم بھریں، اور ہم واٹس ایپ پر تصدیق کے لیے رابطہ کریں گے۔" },
    { label: "ویب سائٹ پالیسی", body: "قیمتیں سعودی ریال میں ہیں جیسا کہ ہر آفر میں لکھا ہے، اور آفرز کارڈ میں درج تاریخ یا نشستیں ختم ہونے تک کارآمد ہیں۔ فارم بھیجنا بکنگ کی درخواست ہے؛ بکنگ تبھی پکی ہوگی جب ہم واٹس ایپ پر دستیابی اور حتمی قیمت کی تصدیق کریں۔" },
    { label: "اپنی آفر ہمارے ساتھ شامل کریں", body: "آپ کے پاس ہوٹل، عمارت یا سفری پروگرام ہے اور چار شعبوں میں سے کسی میں پیش کرنا چاہتے ہیں؟ ادارے کے نام، آفر کی قسم اور قیمت کے ساتھ 0535886495 پر واٹس ایپ کریں، ہم جائزہ لے کر مناسب شعبے میں شامل کریں گے۔" },
    { label: "سوشل نیٹ ورکس", body: "بکنگ، استفسار اور آفر شامل کرنے کے لیے ہمارا بنیادی رابطہ واٹس ایپ 0535886495 ہے۔" },
  ],
  nightsLabel: (n) => n === 0 ? "بغیر قیام — اسی دن" : n === 1 ? "ایک رات" : `${n} راتیں`,
  noStay: "بغیر قیام",
  roomNames: { quint: "پانچ بستروں والا کمرہ", quad: "چار بستروں والا کمرہ", triple: "تین بستروں والا کمرہ", double: "دو بستروں والا کمرہ" },
  roomsBeds: {
    quint: "پانچ بستروں والا کمرہ (5 بستر)", quad: "چار بستروں والا کمرہ (4 بستر)",
    triple: "تین بستروں والا کمرہ (3 بستر)", double: "دو بستروں والا کمرہ (2 بستر)", private: "مکمل نجی کمرہ",
  },
  hotelBedTitle: (room) => `عمرہ گروپ بستر — ${room}`,
  privateTitle: "مکمل نجی کمرہ",
  madinahNoStayTitle: "مدینہ منورہ کی زیارت — بغیر قیام (اسی دن)",
  madinahTitle: (n) => `مدینہ منورہ زیارت پروگرام — ${n}`,
  umrahTitle: (n) => `مدینہ سے عمرہ پیکج — مکہ میں ${n}`,
  proxyTitles: [
    "مرحوم کی طرف سے عمرہ — سند کے ساتھ", "عاجز کی طرف سے عمرہ — سند کے ساتھ",
    "والدین کی طرف سے عمرہ — دو سندوں کے ساتھ", "دعا و صدقہ کے ساتھ عمرہ — سند سمیت",
    "VIP عمرہ مکمل دستاویز کے ساتھ — سند سمیت",
  ],
  hotelShort: ["عمارت النور", "ہوٹل دار الایمان"],
  proxyExtraTitles: [
    "مرحوم کی طرف سے عمرہ — سقیا الماء کے ساتھ", "عاجز کی طرف سے عمرہ — کھانا کھلانے کے ساتھ",
    "والدین کی طرف سے عمرہ — سقیا و اطعام کے ساتھ", "دادا دادی کی طرف سے عمرہ — سند کے ساتھ",
    "بھائی بہن کی طرف سے عمرہ — سند کے ساتھ", "مرحوم کی طرف سے عمرہ — تصویری دستاویز کے ساتھ",
    "عاجز کی طرف سے عمرہ — تصویری دستاویز کے ساتھ", "والدین کی طرف سے عمرہ — تصویری دستاویز کے ساتھ",
    "مرحوم کی طرف سے عمرہ — مکمل VIP", "عاجز کی طرف سے عمرہ — مکمل VIP",
  ],
  places: {
    quintPlace: "عمارت النور — العزیزیہ، مکہ مکرمہ",
    darIman: "ہوٹل دار الایمان — مکہ مکرمہ",
    madinahRoute: "مکہ مکرمہ سے مدینہ منورہ اور واپسی",
    umrahRoute: "مدینہ منورہ سے مکہ مکرمہ اور واپسی",
    proxyDead: "مکہ مکرمہ میں مرحوم کی طرف سے ادا کیا جاتا ہے",
    proxyUnable: "مکہ مکرمہ میں عاجز کی طرف سے ادا کیا جاتا ہے",
    proxyParents: "مکہ مکرمہ میں والدین کی طرف سے ادا کیا جاتا ہے",
    proxyOwner: "مکہ مکرمہ میں صاحب کی طرف سے ادا کیا جاتا ہے",
  },
  roomTypes: {
    noStay: "بغیر رہائش — اسی دن آمد و رفت",
    sharedMadinah: "مدینہ میں مشترکہ رہائش — چار بستروں والا کمرہ",
    sharedMakkah: "مکہ میں مشترکہ رہائش — چار بستروں والا کمرہ",
  },
  proxyRooms: [
    "ایک بدل عمرہ + تکمیلی سند", "ایک بدل عمرہ + تکمیلی سند",
    "دو بدل عمرے + دو تکمیلی سندیں", "بدل عمرہ + دعا و صدقہ + تکمیلی سند",
    "بدل عمرہ + سند + مکمل تصویری دستاویز",
  ],
  inc: {
    bedInRoom: (room) => `عمرہ گروپ کے ساتھ ${room} میں ایک بستر`,
    pricePerBed: "قیمت فی بستر فی رات ہے",
    priceQuadPlus: (p) => `قیمت = چار بستروں والی قیمت + ${p}%`,
    wholeRoom: "پورا کمرہ آپ کے اور آپ کے ساتھیوں کے لیے",
    pricePerRoom: "قیمت فی کمرہ فی رات ہے",
    transportSameDay: "مکہ سے مدینہ نقل و حمل اور اسی دن واپسی",
    rawdah: "روضہ اور زیارات کی زیارت",
    noStayReturn: "بغیر رہائش — اسی دن واپسی",
    transportMadinah: "مکہ سے مدینہ نقل و حمل اور واپسی",
    stayProphet: (n) => `مسجد نبوی کے قریب ${n} رہائش`,
    umrahStay: (n) => `عمرہ ادائیگی کے لیے مکہ مکرمہ میں ${n}`,
    transportStay: (n) => `آمد و رفت نقل + ${n} رہائش`,
  },
  proxyInc: [
    ["مرحوم کی طرف سے مکمل عمرہ ادائیگی", "اس کے نام کی تکمیلی سند"],
    ["عاجز کی طرف سے مکمل عمرہ ادائیگی", "اس کے نام کی تکمیلی سند"],
    ["والد کے لیے مکمل عمرہ اور والدہ کے لیے مکمل عمرہ", "ہر ایک کے نام کی تکمیلی سند"],
    ["بھیجے گئے نام کی طرف سے مکمل عمرہ ادائیگی", "حرم میں دعا اور صدقہ", "اس کے نام کی تکمیلی سند"],
    ["بھیجے گئے نام کی طرف سے مکمل عمرہ ادائیگی", "تکمیلی سند + واٹس ایپ پر تصویری دستاویز"],
  ],
  units: {
    bedNight: "ریال / بستر / رات", roomNight: "ریال / کمرہ / رات",
    personProgram: "ریال / شخص مکمل پروگرام", personPackage: "ریال / شخص مکمل پیکج",
    umrahPackage: "ریال / عمرہ مکمل پیکج", packageFull: "ریال / مکمل پیکج",
  },
  counts: { beds: "بستروں کی تعداد", rooms: "کمروں کی تعداد", seats: "نشستوں کی تعداد", umrahs: "عمروں کی تعداد", packages: "پیکجز کی تعداد" },
  valid: { untilDate: "29 جنوری 2027 تک بکنگ کے لیے کارآمد", untilSeats: "سفر کی نشستیں ختم ہونے تک کارآمد" },
};

const en: Dict = {
  brand1: "Umrah", brand2: "Resident & Visitor", whatsapp: "WhatsApp", language: "Language",
  header: ["Hotels & Buildings", "Madinah Visit", "Umrah from Madinah", "Proxy Umrah"],
  chooseOffers: "Choose an offer",
  moreOffers: "More offers", lessOffers: "Show less",
  orders: ["Section One", "Section Two", "Section Three", "Section Four"],
  sections: ["Hotels & Buildings", "Madinah Visit from Makkah", "Umrah from Madinah", "Proxy Umrah"],
  sectionDesc: [
    "Book a bed with an Umrah group or a private room in Makkah, priced per night.",
    "Trips from Makkah to Madinah and back — same day or with a stay — including Rawdah and ziyarat visits.",
    "Packages from Madinah to Makkah to perform Umrah, with transport and stay in Makkah.",
    "A proxy Umrah performed in Makkah on behalf of its owner, every offer with a completion certificate in their name.",
  ],
  offersOf: (s) => `${s} offers`,
  discount: (n) => `${n}% off`,
  def: "Default",
  beforeOffer: "Before offer",
  chooseThis: "Choose this offer",
  chosenBtn: "Offer selected — in the booking form above",
  chosenAlert: "This is the offer you chose — complete your booking now",
  hotelsNote: " — add more in the booking form",
  formTitle: "Booking form",
  chooseSection: "Choose section",
  chooseOffer: "Choose offer",
  changeOffer: "Change offer",
  sectionWord: "Section",
  selectedOffer: "selected offer",
  priceWord: "Price",
  insteadOf: "instead of",
  entryDate: "Entry date",
  hide: "Hide",
  changeDay: "Change day",
  nightsWord: "Number of nights",
  noStayNote: "(no stay — return the same day)",
  checkoutAuto: "Checkout date (automatic)",
  decNights: "Decrease nights", incNights: "Increase nights",
  decCount: "Decrease count", incCount: "Increase count",
  idLabel: "Passport / Iqama / Visa number",
  idPh: "Type the number here",
  optional: "(optional)",
  firstName: "First name",
  firstNamePh: "e.g. Muhammad",
  whatsappLabel: "WhatsApp number",
  whatsappInvalid: "The WhatsApp number is not correct: choose the country code and enter the local number without the leading zero (Saudi example: 5xxxxxxxx, making +9665xxxxxxxx). Digits needed for this country:",
  countryCode: "Country code",
  nationality: "Nationality",
  nationalityPh: "Type your nationality here",
  docTitle: "Send a photo of your passport (optional)",
  docBody: "Your booking is saved. If you wish, send a photo of your passport on WhatsApp now and attach the photo in the chat, or skip this step — skipping does not stop or cancel your booking.",
  docSend: "Send document photo on WhatsApp",
  docSkip: "Skip",
  shareBooking: "Share booking",
  bookingNo: "Booking number",
  inquiries: "Site WhatsApp for inquiries",
  other: "Other",
  gender: "Gender",
  male: "Male", female: "Female",
  invoice: "Invoice summary",
  entryWord: "Entry", checkoutWord: "Checkout",
  nightsShort: "Nights",
  calculation: "Calculation",
  totalWord: "Total",
  currency: "SAR",
  send: "Send booking",
  sending: "Sending booking…",
  completeFields: "Please complete these fields:",
  saveError: "The booking could not be saved now. Check your connection and try again.",
  loadError: "Saved bookings could not be loaded now.",
  bookingsTitle: "Received bookings",
  noBookings: "No bookings yet.",
  done: (name) => `Your booking was received, ${name}, and appears in the bookings list below. We will contact you on WhatsApp to confirm.`,
  footer: [
    { label: "About us", body: "“Umrah Resident & Visitor” is a booking service with four sections: hotels and buildings in Makkah, Madinah visit programmes from Makkah, Umrah packages from Madinah, and proxy Umrah. Choose an offer from any section, fill in the booking form, and we will contact you on WhatsApp to confirm." },
    { label: "Site policy", body: "Prices are in Saudi riyals as written on each offer, and offers are valid until the date or seat availability stated on the offer card. Submitting the form is a booking request; a booking is confirmed only after we contact you on WhatsApp and confirm availability and the final price." },
    { label: "Add your offer with us", body: "Do you have a hotel, building, or trip programme to list in one of the four sections? Message us on WhatsApp at 0535886495 with the establishment name, offer type, and price, and we will review it and add it to the right section." },
    { label: "Social networks", body: "Our main contact is WhatsApp on 0535886495 for bookings, enquiries, and adding offers." },
  ],
  nightsLabel: (n) => n === 0 ? "No stay — same day" : n === 1 ? "One night" : `${n} nights`,
  noStay: "No stay",
  roomNames: { quint: "Quintuple room", quad: "Quadruple room", triple: "Triple room", double: "Double room" },
  roomsBeds: {
    quint: "Quintuple room (5 beds)", quad: "Quadruple room (4 beds)",
    triple: "Triple room (3 beds)", double: "Double room (2 beds)", private: "Full private room",
  },
  hotelBedTitle: (room) => `Umrah group bed — ${room}`,
  privateTitle: "Full private room",
  madinahNoStayTitle: "Madinah visit — no stay (same day)",
  madinahTitle: (n) => `Madinah visit programme — ${n}`,
  umrahTitle: (n) => `Umrah package from Madinah — ${n} in Makkah`,
  proxyTitles: [
    "Umrah for the deceased — with certificate", "Umrah for one unable — with certificate",
    "Umrah for both parents — with two certificates", "Umrah with dua & charity — with certificate",
    "VIP Umrah with full documentation — with certificate",
  ],
  hotelShort: ["Al-Noor Building", "Dar Al-Iman Hotel"],
  proxyExtraTitles: [
    "Umrah for the deceased — with water distribution", "Umrah for one unable — with feeding",
    "Umrah for both parents — with water & feeding", "Umrah for a grandparent — with certificate",
    "Umrah for a sibling — with certificate", "Umrah for the deceased — with photo documentation",
    "Umrah for one unable — with photo documentation", "Umrah for both parents — with photo documentation",
    "Umrah for the deceased — full VIP", "Umrah for one unable — full VIP",
  ],
  places: {
    quintPlace: "Al-Noor Building — Al-Aziziyah, Makkah",
    darIman: "Dar Al-Iman Hotel — Makkah",
    madinahRoute: "From Makkah to Madinah and back",
    umrahRoute: "From Madinah to Makkah and back",
    proxyDead: "Performed in Makkah on behalf of the deceased",
    proxyUnable: "Performed in Makkah on behalf of one unable",
    proxyParents: "Performed in Makkah on behalf of both parents",
    proxyOwner: "Performed in Makkah on behalf of its owner",
  },
  roomTypes: {
    noStay: "No stay — there and back the same day",
    sharedMadinah: "Shared stay in Madinah — quadruple room",
    sharedMakkah: "Shared stay in Makkah — quadruple room",
  },
  proxyRooms: [
    "One proxy Umrah + completion certificate", "One proxy Umrah + completion certificate",
    "Two proxy Umrahs + two certificates", "Proxy Umrah + dua & charity + certificate",
    "Proxy Umrah + certificate + full photo documentation",
  ],
  inc: {
    bedInRoom: (room) => `One bed in a ${room.toLowerCase()} with an Umrah group`,
    pricePerBed: "Price is per bed per night",
    priceQuadPlus: (p) => `Price = quadruple price + ${p}%`,
    wholeRoom: "The whole room for you and yours",
    pricePerRoom: "Price is per room per night",
    transportSameDay: "Transport Makkah to Madinah and back the same day",
    rawdah: "Rawdah and ziyarat visits",
    noStayReturn: "No stay — return the same day",
    transportMadinah: "Transport Makkah to Madinah and back",
    stayProphet: (n) => `${n} stay near the Prophet's Mosque`,
    umrahStay: (n) => `${n} in Makkah to perform Umrah`,
    transportStay: (n) => `Return transport + ${n} stay`,
  },
  proxyInc: [
    ["Full Umrah performed for the deceased", "Completion certificate in their name"],
    ["Full Umrah performed for one unable", "Completion certificate in their name"],
    ["A full Umrah for your father and one for your mother", "A certificate in each name"],
    ["Full Umrah performed for the name sent", "Dua and charity given in the Haram", "Completion certificate in their name"],
    ["Full Umrah performed for the name sent", "Certificate + photo documentation sent on WhatsApp"],
  ],
  units: {
    bedNight: "SAR / bed / night", roomNight: "SAR / room / night",
    personProgram: "SAR / person, full programme", personPackage: "SAR / person, full package",
    umrahPackage: "SAR / Umrah, full package", packageFull: "SAR / full package",
  },
  counts: { beds: "Number of beds", rooms: "Number of rooms", seats: "Number of seats", umrahs: "Number of Umrahs", packages: "Number of packages" },
  valid: { untilDate: "Valid for bookings until 29 January 2027", untilSeats: "Valid until trip seats run out" },
};

const fr: Dict = {
  brand1: "Omra", brand2: "Résident & Visiteur", whatsapp: "WhatsApp", language: "Langue",
  header: ["Hôtels & Immeubles", "Visite de Médine", "Omra depuis Médine", "Omra par procuration"],
  chooseOffers: "Choisissez une offre",
  moreOffers: "Plus d'offres", lessOffers: "Moins d'offres",
  orders: ["Première section", "Deuxième section", "Troisième section", "Quatrième section"],
  sections: ["Hôtels & Immeubles", "Visite de Médine depuis La Mecque", "Omra depuis Médine", "Omra par procuration"],
  sectionDesc: [
    "Réservez un lit avec un groupe d'Omra ou une chambre privée à La Mecque, au prix par nuit.",
    "Voyages de La Mecque à Médine aller-retour — le jour même ou avec séjour — avec visite de la Rawdah et des ziyarat.",
    "Formules de Médine à La Mecque pour accomplir l'Omra, avec transport et séjour à La Mecque.",
    "Une Omra par procuration accomplie à La Mecque pour son bénéficiaire, chaque offre avec un certificat d'accomplissement à son nom.",
  ],
  offersOf: (s) => `Offres : ${s}`,
  discount: (n) => `-${n}%`,
  def: "Par défaut",
  beforeOffer: "Avant l'offre",
  chooseThis: "Choisir cette offre",
  chosenBtn: "Offre choisie — dans le formulaire ci-dessus",
  chosenAlert: "Voici l'offre que vous avez choisie — terminez votre réservation maintenant",
  hotelsNote: " — ajoutez-en dans le formulaire",
  formTitle: "Formulaire de réservation",
  chooseSection: "Choisir la section",
  chooseOffer: "Choisir l'offre",
  changeOffer: "Changer d'offre",
  sectionWord: "Section",
  selectedOffer: "offre choisie",
  priceWord: "Prix",
  insteadOf: "au lieu de",
  entryDate: "Date d'entrée",
  hide: "Masquer",
  changeDay: "Changer de jour",
  nightsWord: "Nombre de nuits",
  noStayNote: "(sans séjour — retour le jour même)",
  checkoutAuto: "Date de sortie (automatique)",
  decNights: "Réduire les nuits", incNights: "Augmenter les nuits",
  decCount: "Réduire le nombre", incCount: "Augmenter le nombre",
  idLabel: "N° de passeport / Iqama / visa",
  idPh: "Écrivez le numéro ici",
  optional: "(optionnel)",
  firstName: "Prénom",
  firstNamePh: "Ex. : Muhammad",
  whatsappLabel: "Numéro WhatsApp",
  whatsappInvalid: "Le numéro WhatsApp est incorrect : choisissez l'indicatif et saisissez le numéro local sans le zéro initial (ex. saoudien : 5xxxxxxxx, soit +9665xxxxxxxx). Chiffres requis pour ce pays :",
  countryCode: "Indicatif du pays",
  nationality: "Nationalité",
  nationalityPh: "Écrivez votre nationalité ici",
  docTitle: "Envoyer une photo du passeport (optionnel)",
  docBody: "Votre réservation est enregistrée. Si vous le souhaitez, envoyez maintenant une photo de votre passeport sur WhatsApp en la joignant à la conversation, ou passez cette étape — la passer n'arrête ni n'annule votre réservation.",
  docSend: "Envoyer la photo du document sur WhatsApp",
  docSkip: "Passer",
  shareBooking: "Partager la réservation",
  bookingNo: "N° de réservation",
  inquiries: "WhatsApp du site pour renseignements",
  other: "Autre",
  gender: "Sexe",
  male: "Homme", female: "Femme",
  invoice: "Résumé de la facture",
  entryWord: "Entrée", checkoutWord: "Sortie",
  nightsShort: "Nuits",
  calculation: "Calcul",
  totalWord: "Total",
  currency: "SAR",
  send: "Envoyer la réservation",
  sending: "Envoi de la réservation…",
  completeFields: "Veuillez compléter ces champs :",
  saveError: "La réservation n'a pas pu être enregistrée. Vérifiez votre connexion et réessayez.",
  loadError: "Les réservations enregistrées n'ont pas pu être chargées.",
  bookingsTitle: "Réservations reçues",
  noBookings: "Aucune réservation pour le moment.",
  done: (name) => `Votre réservation a été reçue, ${name}, et figure dans la liste ci-dessous. Nous vous contacterons sur WhatsApp pour confirmer.`,
  footer: [
    { label: "Qui sommes-nous", body: "« Omra Résident & Visiteur » est un service de réservation en quatre sections : hôtels et immeubles à La Mecque, programmes de visite de Médine depuis La Mecque, formules Omra depuis Médine et Omra par procuration. Choisissez une offre, remplissez le formulaire, et nous vous contacterons sur WhatsApp pour confirmer." },
    { label: "Politique du site", body: "Les prix sont en riyals saoudiens comme indiqué sur chaque offre, valables jusqu'à la date ou l'épuisement des places mentionnés sur la carte. L'envoi du formulaire est une demande ; la réservation n'est confirmée qu'après notre contact WhatsApp confirmant la disponibilité et le prix final." },
    { label: "Ajoutez votre offre", body: "Vous avez un hôtel, un immeuble ou un programme de voyage à proposer dans l'une des quatre sections ? Écrivez-nous sur WhatsApp au 0535886495 avec le nom de l'établissement, le type d'offre et le prix ; nous l'examinerons et l'ajouterons à la bonne section." },
    { label: "Réseaux sociaux", body: "Notre contact principal est WhatsApp au 0535886495 pour les réservations, les questions et l'ajout d'offres." },
  ],
  nightsLabel: (n) => n === 0 ? "Sans séjour — jour même" : n === 1 ? "Une nuit" : `${n} nuits`,
  noStay: "Sans séjour",
  roomNames: { quint: "Chambre quintuple", quad: "Chambre quadruple", triple: "Chambre triple", double: "Chambre double" },
  roomsBeds: {
    quint: "Chambre quintuple (5 lits)", quad: "Chambre quadruple (4 lits)",
    triple: "Chambre triple (3 lits)", double: "Chambre double (2 lits)", private: "Chambre privée entière",
  },
  hotelBedTitle: (room) => `Lit groupe Omra — ${room}`,
  privateTitle: "Chambre privée entière",
  madinahNoStayTitle: "Visite de Médine — sans séjour (jour même)",
  madinahTitle: (n) => `Programme visite de Médine — ${n}`,
  umrahTitle: (n) => `Formule Omra depuis Médine — ${n} à La Mecque`,
  proxyTitles: [
    "Omra pour un défunt — avec certificat", "Omra pour une personne incapable — avec certificat",
    "Omra pour les deux parents — avec deux certificats", "Omra avec doua & aumône — avec certificat",
    "Omra VIP avec documentation complète — avec certificat",
  ],
  hotelShort: ["Immeuble Al-Noor", "Hôtel Dar Al-Iman"],
  proxyExtraTitles: [
    "Omra pour un défunt — avec distribution d'eau", "Omra pour une personne incapable — avec repas",
    "Omra pour les deux parents — avec eau & repas", "Omra pour un grand-parent — avec certificat",
    "Omra pour un frère ou une sœur — avec certificat", "Omra pour un défunt — avec documentation photo",
    "Omra pour une personne incapable — avec documentation photo", "Omra pour les deux parents — avec documentation photo",
    "Omra pour un défunt — VIP complet", "Omra pour une personne incapable — VIP complet",
  ],
  places: {
    quintPlace: "Immeuble Al-Noor — Al-Aziziyah, La Mecque",
    darIman: "Hôtel Dar Al-Iman — La Mecque",
    madinahRoute: "De La Mecque à Médine aller-retour",
    umrahRoute: "De Médine à La Mecque aller-retour",
    proxyDead: "Accomplie à La Mecque pour le défunt",
    proxyUnable: "Accomplie à La Mecque pour la personne incapable",
    proxyParents: "Accomplie à La Mecque pour les deux parents",
    proxyOwner: "Accomplie à La Mecque pour son bénéficiaire",
  },
  roomTypes: {
    noStay: "Sans séjour — aller-retour le jour même",
    sharedMadinah: "Séjour partagé à Médine — chambre quadruple",
    sharedMakkah: "Séjour partagé à La Mecque — chambre quadruple",
  },
  proxyRooms: [
    "Une Omra par procuration + certificat", "Une Omra par procuration + certificat",
    "Deux Omras par procuration + deux certificats", "Omra par procuration + doua & aumône + certificat",
    "Omra par procuration + certificat + documentation photo complète",
  ],
  inc: {
    bedInRoom: (room) => `Un lit en ${room.toLowerCase()} avec un groupe d'Omra`,
    pricePerBed: "Prix par lit et par nuit",
    priceQuadPlus: (p) => `Prix = prix quadruple + ${p}%`,
    wholeRoom: "La chambre entière pour vous et les vôtres",
    pricePerRoom: "Prix par chambre et par nuit",
    transportSameDay: "Transport La Mecque–Médine aller-retour le jour même",
    rawdah: "Visite de la Rawdah et des ziyarat",
    noStayReturn: "Sans séjour — retour le jour même",
    transportMadinah: "Transport La Mecque–Médine aller-retour",
    stayProphet: (n) => `Séjour de ${n} près de la Mosquée du Prophète`,
    umrahStay: (n) => `${n} à La Mecque pour accomplir l'Omra`,
    transportStay: (n) => `Transport aller-retour + séjour de ${n}`,
  },
  proxyInc: [
    ["Omra complète accomplie pour le défunt", "Certificat à son nom"],
    ["Omra complète accomplie pour la personne incapable", "Certificat à son nom"],
    ["Une Omra complète pour votre père et une pour votre mère", "Un certificat au nom de chacun"],
    ["Omra complète pour le nom envoyé", "Doua et aumône au Haram", "Certificat à son nom"],
    ["Omra complète pour le nom envoyé", "Certificat + documentation photo envoyée sur WhatsApp"],
  ],
  units: {
    bedNight: "SAR / lit / nuit", roomNight: "SAR / chambre / nuit",
    personProgram: "SAR / personne, programme complet", personPackage: "SAR / personne, formule complète",
    umrahPackage: "SAR / Omra, formule complète", packageFull: "SAR / formule complète",
  },
  counts: { beds: "Nombre de lits", rooms: "Nombre de chambres", seats: "Nombre de places", umrahs: "Nombre d'Omras", packages: "Nombre de formules" },
  valid: { untilDate: "Valable pour les réservations jusqu'au 29 janvier 2027", untilSeats: "Valable jusqu'à épuisement des places" },
};

const id: Dict = {
  brand1: "Umrah", brand2: "Penduduk & Pengunjung", whatsapp: "WhatsApp", language: "Bahasa",
  header: ["Hotel & Gedung", "Kunjungan Madinah", "Umrah dari Madinah", "Umrah Badal"],
  chooseOffers: "Pilih penawaran",
  moreOffers: "Penawaran lainnya", lessOffers: "Tampilkan lebih sedikit",
  orders: ["Bagian Pertama", "Bagian Kedua", "Bagian Ketiga", "Bagian Keempat"],
  sections: ["Hotel & Gedung", "Kunjungan Madinah dari Makkah", "Umrah dari Madinah", "Umrah Badal"],
  sectionDesc: [
    "Pesan tempat tidur bersama grup umrah atau kamar pribadi di Makkah, harga per malam.",
    "Perjalanan dari Makkah ke Madinah pulang-pergi — hari yang sama atau menginap — termasuk ziarah Raudhah dan tempat ziarah.",
    "Paket dari Madinah ke Makkah untuk umrah, dengan transportasi dan penginapan di Makkah.",
    "Umrah badal yang dilaksanakan di Makkah atas nama pemiliknya, setiap penawaran dengan sertifikat penyelesaian atas namanya.",
  ],
  offersOf: (s) => `Penawaran ${s}`,
  discount: (n) => `Diskon ${n}%`,
  def: "Default",
  beforeOffer: "Sebelum penawaran",
  chooseThis: "Pilih penawaran ini",
  chosenBtn: "Penawaran dipilih — di formulir pemesanan di atas",
  chosenAlert: "Inilah penawaran yang Anda pilih — selesaikan pemesanan sekarang",
  hotelsNote: " — tambah di formulir pemesanan",
  formTitle: "Formulir pemesanan",
  chooseSection: "Pilih bagian",
  chooseOffer: "Pilih penawaran",
  changeOffer: "Ganti penawaran",
  sectionWord: "Bagian",
  selectedOffer: "penawaran dipilih",
  priceWord: "Harga",
  insteadOf: "dari",
  entryDate: "Tanggal masuk",
  hide: "Sembunyikan",
  changeDay: "Ganti hari",
  nightsWord: "Jumlah malam",
  noStayNote: "(tanpa menginap — pulang hari yang sama)",
  checkoutAuto: "Tanggal keluar (otomatis)",
  decNights: "Kurangi malam", incNights: "Tambah malam",
  decCount: "Kurangi jumlah", incCount: "Tambah jumlah",
  idLabel: "Nomor paspor / Iqama / visa",
  idPh: "Tulis nomor di sini",
  optional: "(opsional)",
  firstName: "Nama depan",
  firstNamePh: "Contoh: Muhammad",
  whatsappLabel: "Nomor WhatsApp",
  whatsappInvalid: "Nomor WhatsApp tidak benar: pilih kode negara dan tulis nomor lokal tanpa nol di depan (contoh Saudi: 5xxxxxxxx, menjadi +9665xxxxxxxx). Digit yang diperlukan untuk negara ini:",
  countryCode: "Kode negara",
  nationality: "Kewarganegaraan",
  nationalityPh: "Tulis kewarganegaraan Anda di sini",
  docTitle: "Kirim foto dokumen paspor (opsional)",
  docBody: "Pemesanan Anda tersimpan. Jika mau, kirim foto dokumen paspor via WhatsApp sekarang dan lampirkan fotonya di obrolan, atau lewati langkah ini — melewatinya tidak menghentikan atau membatalkan pemesanan Anda.",
  docSend: "Kirim foto dokumen via WhatsApp",
  docSkip: "Lewati",
  shareBooking: "Bagikan pemesanan",
  bookingNo: "Nomor pemesanan",
  inquiries: "WhatsApp situs untuk pertanyaan",
  other: "Lainnya",
  gender: "Jenis kelamin",
  male: "Laki-laki", female: "Perempuan",
  invoice: "Ringkasan tagihan",
  entryWord: "Masuk", checkoutWord: "Keluar",
  nightsShort: "Malam",
  calculation: "Perhitungan",
  totalWord: "Total",
  currency: "SAR",
  send: "Kirim pemesanan",
  sending: "Mengirim pemesanan…",
  completeFields: "Lengkapi kolom berikut:",
  saveError: "Pemesanan belum dapat disimpan. Periksa koneksi dan coba lagi.",
  loadError: "Pemesanan tersimpan belum dapat dimuat.",
  bookingsTitle: "Pemesanan diterima",
  noBookings: "Belum ada pemesanan.",
  done: (name) => `Pemesanan Anda diterima, ${name}, dan muncul di daftar di bawah. Kami akan menghubungi Anda via WhatsApp untuk konfirmasi.`,
  footer: [
    { label: "Tentang kami", body: "“Umrah Penduduk & Pengunjung” adalah layanan pemesanan dengan empat bagian: hotel dan gedung di Makkah, program kunjungan Madinah dari Makkah, paket umrah dari Madinah, dan umrah badal. Pilih penawaran dari bagian mana pun, isi formulir, dan kami hubungi Anda via WhatsApp untuk konfirmasi." },
    { label: "Kebijakan situs", body: "Harga dalam riyal Saudi seperti tertulis di setiap penawaran, berlaku hingga tanggal atau kursi habis seperti tertera di kartu penawaran. Mengirim formulir adalah permintaan pemesanan; pemesanan terkonfirmasi hanya setelah kami menghubungi Anda via WhatsApp dan memastikan ketersediaan serta harga akhir." },
    { label: "Tambahkan penawaran Anda", body: "Punya hotel, gedung, atau program perjalanan untuk ditampilkan di salah satu dari empat bagian? Hubungi WhatsApp 0535886495 dengan nama usaha, jenis penawaran, dan harga; kami tinjau dan tambahkan ke bagian yang sesuai." },
    { label: "Media sosial", body: "Kontak utama kami WhatsApp 0535886495 untuk pemesanan, pertanyaan, dan menambah penawaran." },
  ],
  nightsLabel: (n) => n === 0 ? "Tanpa menginap — hari yang sama" : `${n} malam`,
  noStay: "Tanpa menginap",
  roomNames: { quint: "Kamar berlima", quad: "Kamar berempat", triple: "Kamar bertiga", double: "Kamar berdua" },
  roomsBeds: {
    quint: "Kamar berlima (5 tempat tidur)", quad: "Kamar berempat (4 tempat tidur)",
    triple: "Kamar bertiga (3 tempat tidur)", double: "Kamar berdua (2 tempat tidur)", private: "Kamar pribadi penuh",
  },
  hotelBedTitle: (room) => `Tempat tidur grup umrah — ${room}`,
  privateTitle: "Kamar pribadi penuh",
  madinahNoStayTitle: "Kunjungan Madinah — tanpa menginap (hari yang sama)",
  madinahTitle: (n) => `Program kunjungan Madinah — ${n}`,
  umrahTitle: (n) => `Paket umrah dari Madinah — ${n} di Makkah`,
  proxyTitles: [
    "Umrah untuk almarhum — dengan sertifikat", "Umrah untuk yang tidak mampu — dengan sertifikat",
    "Umrah untuk kedua orang tua — dengan dua sertifikat", "Umrah dengan doa & sedekah — dengan sertifikat",
    "Umrah VIP dokumentasi lengkap — dengan sertifikat",
  ],
  hotelShort: ["Gedung An-Noor", "Hotel Dar Al-Iman"],
  proxyExtraTitles: [
    "Umrah untuk almarhum — dengan distribusi air", "Umrah untuk yang tidak mampu — dengan memberi makan",
    "Umrah untuk kedua orang tua — dengan air & makan", "Umrah untuk kakek/nenek — dengan sertifikat",
    "Umrah untuk saudara — dengan sertifikat", "Umrah untuk almarhum — dengan dokumentasi foto",
    "Umrah untuk yang tidak mampu — dengan dokumentasi foto", "Umrah untuk kedua orang tua — dengan dokumentasi foto",
    "Umrah untuk almarhum — VIP penuh", "Umrah untuk yang tidak mampu — VIP penuh",
  ],
  places: {
    quintPlace: "Gedung An-Noor — Al-Aziziyah, Makkah",
    darIman: "Hotel Dar Al-Iman — Makkah",
    madinahRoute: "Dari Makkah ke Madinah pulang-pergi",
    umrahRoute: "Dari Madinah ke Makkah pulang-pergi",
    proxyDead: "Dilaksanakan di Makkah atas nama almarhum",
    proxyUnable: "Dilaksanakan di Makkah atas nama yang tidak mampu",
    proxyParents: "Dilaksanakan di Makkah atas nama kedua orang tua",
    proxyOwner: "Dilaksanakan di Makkah atas nama pemiliknya",
  },
  roomTypes: {
    noStay: "Tanpa penginapan — pulang-pergi hari yang sama",
    sharedMadinah: "Penginapan bersama di Madinah — kamar berempat",
    sharedMakkah: "Penginapan bersama di Makkah — kamar berempat",
  },
  proxyRooms: [
    "Satu umrah badal + sertifikat penyelesaian", "Satu umrah badal + sertifikat penyelesaian",
    "Dua umrah badal + dua sertifikat", "Umrah badal + doa & sedekah + sertifikat",
    "Umrah badal + sertifikat + dokumentasi foto lengkap",
  ],
  inc: {
    bedInRoom: (room) => `Satu tempat tidur di ${room.toLowerCase()} bersama grup umrah`,
    pricePerBed: "Harga per tempat tidur per malam",
    priceQuadPlus: (p) => `Harga = harga berempat + ${p}%`,
    wholeRoom: "Seluruh kamar untuk Anda dan rombongan",
    pricePerRoom: "Harga per kamar per malam",
    transportSameDay: "Transportasi Makkah ke Madinah pulang hari yang sama",
    rawdah: "Ziarah Raudhah dan tempat ziarah",
    noStayReturn: "Tanpa penginapan — pulang hari yang sama",
    transportMadinah: "Transportasi Makkah ke Madinah pulang-pergi",
    stayProphet: (n) => `Menginap ${n} dekat Masjid Nabawi`,
    umrahStay: (n) => `${n} di Makkah untuk umrah`,
    transportStay: (n) => `Transportasi pulang-pergi + menginap ${n}`,
  },
  proxyInc: [
    ["Umrah lengkap untuk almarhum", "Sertifikat penyelesaian atas namanya"],
    ["Umrah lengkap untuk yang tidak mampu", "Sertifikat penyelesaian atas namanya"],
    ["Umrah lengkap untuk ayah dan satu untuk ibu", "Sertifikat atas nama masing-masing"],
    ["Umrah lengkap untuk nama yang dikirim", "Doa dan sedekah di Haram", "Sertifikat atas namanya"],
    ["Umrah lengkap untuk nama yang dikirim", "Sertifikat + dokumentasi foto dikirim via WhatsApp"],
  ],
  units: {
    bedNight: "SAR / tempat tidur / malam", roomNight: "SAR / kamar / malam",
    personProgram: "SAR / orang, program lengkap", personPackage: "SAR / orang, paket lengkap",
    umrahPackage: "SAR / umrah, paket lengkap", packageFull: "SAR / paket lengkap",
  },
  counts: { beds: "Jumlah tempat tidur", rooms: "Jumlah kamar", seats: "Jumlah kursi", umrahs: "Jumlah umrah", packages: "Jumlah paket" },
  valid: { untilDate: "Berlaku untuk pemesanan hingga 29 Januari 2027", untilSeats: "Berlaku hingga kursi perjalanan habis" },
};

const bn: Dict = {
  brand1: "উমরাহ", brand2: "বাসিন্দা ও দর্শনার্থী", whatsapp: "হোয়াটসঅ্যাপ", language: "ভাষা",
  header: ["হোটেল ও ভবন", "মদিনা সফর", "মদিনা থেকে উমরাহ", "বদলি উমরাহ"],
  chooseOffers: "অফার বেছে নিন",
  moreOffers: "আরও অফার", lessOffers: "কম দেখান",
  orders: ["প্রথম বিভাগ", "দ্বিতীয় বিভাগ", "তৃতীয় বিভাগ", "চতুর্থ বিভাগ"],
  sections: ["হোটেল ও ভবন", "মক্কা থেকে মদিনা সফর", "মদিনা থেকে উমরাহ", "বদলি উমরাহ"],
  sectionDesc: [
    "মক্কায় উমরাহ দলের সঙ্গে বিছানা বা ব্যক্তিগত কক্ষ বুক করুন, প্রতি রাতের দামে।",
    "মক্কা থেকে মদিনা যাওয়া-আসা — একই দিনে বা থাকাসহ — রওজা ও জিয়ারতসহ।",
    "মদিনা থেকে মক্কায় উমরাহ পালনের প্যাকেজ, যাতায়াত ও মক্কায় থাকাসহ।",
    "মালিকের পক্ষে মক্কায় পালিত বদলি উমরাহ, প্রতিটি অফারে তার নামে সমাপনী সনদ।",
  ],
  offersOf: (s) => `${s} অফার`,
  discount: (n) => `${n}% ছাড়`,
  def: "ডিফল্ট",
  beforeOffer: "অফারের আগে",
  chooseThis: "এই অফার বেছে নিন",
  chosenBtn: "অফার বেছে নেওয়া হয়েছে — উপরের বুকিং ফর্মে",
  chosenAlert: "এই অফারটিই আপনি বেছে নিয়েছেন — এখনই বুকিং সম্পূর্ণ করুন",
  hotelsNote: " — বুকিং ফর্ম থেকে বাড়ান",
  formTitle: "বুকিং ফর্ম",
  chooseSection: "বিভাগ বেছে নিন",
  chooseOffer: "অফার বেছে নিন",
  changeOffer: "অফার বদলান",
  sectionWord: "বিভাগ",
  selectedOffer: "বেছে নেওয়া অফার",
  priceWord: "দাম",
  insteadOf: "পরিবর্তে",
  entryDate: "প্রবেশের তারিখ",
  hide: "লুকান",
  changeDay: "দিন বদলান",
  nightsWord: "রাতের সংখ্যা",
  noStayNote: "(থাকা ছাড়া — একই দিনে ফেরা)",
  checkoutAuto: "বের হওয়ার তারিখ (স্বয়ংক্রিয়)",
  decNights: "রাত কমান", incNights: "রাত বাড়ান",
  decCount: "সংখ্যা কমান", incCount: "সংখ্যা বাড়ান",
  idLabel: "পাসপোর্ট / ইকামা / ভিসা নম্বর",
  idPh: "এখানে নম্বর লিখুন",
  optional: "(ঐচ্ছিক)",
  firstName: "প্রথম নাম",
  firstNamePh: "যেমন: মুহাম্মদ",
  whatsappLabel: "হোয়াটসঅ্যাপ নম্বর",
  whatsappInvalid: "হোয়াটসঅ্যাপ নম্বরটি সঠিক নয়: দেশের কোড বেছে শুরুর শূন্য ছাড়া স্থানীয় নম্বর লিখুন (সৌদি উদাহরণ: 5xxxxxxxx, অর্থাৎ +9665xxxxxxxx)। এই দেশের জন্য প্রয়োজনীয় সংখ্যা:",
  countryCode: "দেশের কোড",
  nationality: "জাতীয়তা",
  nationalityPh: "এখানে নিজের হাতে জাতীয়তা লিখুন",
  docTitle: "পাসপোর্ট নথির ছবি পাঠান (ঐচ্ছিক)",
  docBody: "আপনার বুকিং সংরক্ষিত হয়েছে। চাইলে এখন হোয়াটসঅ্যাপে পাসপোর্ট নথির ছবি পাঠান এবং চ্যাটে ছবিটি যোগ করুন, অথবা এই ধাপটি এড়িয়ে যান — এড়িয়ে গেলে বুকিং থামবে না বা বাতিল হবে না।",
  docSend: "হোয়াটসঅ্যাপে নথির ছবি পাঠান",
  docSkip: "এড়িয়ে যান",
  shareBooking: "বুকিং শেয়ার করুন",
  bookingNo: "বুকিং নম্বর",
  inquiries: "জিজ্ঞাসার জন্য সাইটের হোয়াটসঅ্যাপ",
  other: "অন্যান্য",
  gender: "লিঙ্গ",
  male: "পুরুষ", female: "নারী",
  invoice: "বিলের সারসংক্ষেপ",
  entryWord: "প্রবেশ", checkoutWord: "প্রস্থান",
  nightsShort: "রাত",
  calculation: "হিসাব",
  totalWord: "মোট",
  currency: "রিয়াল",
  send: "বুকিং পাঠান",
  sending: "বুকিং পাঠানো হচ্ছে…",
  completeFields: "অনুগ্রহ করে এই ঘরগুলো পূরণ করুন:",
  saveError: "এখন বুকিং সংরক্ষণ করা যায়নি। সংযোগ দেখে আবার চেষ্টা করুন।",
  loadError: "সংরক্ষিত বুকিং এখন লোড করা যায়নি।",
  bookingsTitle: "গৃহীত বুকিং",
  noBookings: "এখনো কোনো বুকিং নেই।",
  done: (name) => `${name}, আপনার বুকিং গৃহীত হয়েছে এবং নিচের তালিকায় দেখা যাচ্ছে। নিশ্চিত করতে হোয়াটসঅ্যাপে যোগাযোগ করব।`,
  footer: [
    { label: "আমাদের সম্পর্কে", body: "“উমরাহ বাসিন্দা ও দর্শনার্থী” চার বিভাগের বুকিং সেবা: মক্কায় হোটেল ও ভবন, মক্কা থেকে মদিনা সফরের প্রোগ্রাম, মদিনা থেকে উমরাহ প্যাকেজ এবং বদলি উমরাহ। যেকোনো বিভাগ থেকে অফার বেছে ফর্ম পূরণ করুন, আমরা হোয়াটসঅ্যাপে নিশ্চিত করতে যোগাযোগ করব।" },
    { label: "সাইটের নীতি", body: "দাম সৌদি রিয়ালে প্রতিটি অফারে যেমন লেখা আছে, অফার কার্ডে উল্লেখিত তারিখ বা আসন শেষ হওয়া পর্যন্ত প্রযোজ্য। ফর্ম পাঠানো বুকিংয়ের অনুরোধ; হোয়াটসঅ্যাপে যোগাযোগ করে প্রাপ্যতা ও চূড়ান্ত দাম নিশ্চিত হলেই বুকিং নিশ্চিত।" },
    { label: "আপনার অফার যোগ করুন", body: "আপনার হোটেল, ভবন বা সফর প্রোগ্রাম চার বিভাগের একটিতে দিতে চান? প্রতিষ্ঠানের নাম, অফারের ধরন ও দামসহ 0535886495 নম্বরে হোয়াটসঅ্যাপ করুন, আমরা দেখে সঠিক বিভাগে যোগ করব।" },
    { label: "সামাজিক মাধ্যম", body: "বুকিং, জিজ্ঞাসা ও অফার যোগের জন্য আমাদের প্রধান যোগাযোগ হোয়াটসঅ্যাপ 0535886495।" },
  ],
  nightsLabel: (n) => n === 0 ? "থাকা ছাড়া — একই দিন" : n === 1 ? "এক রাত" : `${n} রাত`,
  noStay: "থাকা ছাড়া",
  roomNames: { quint: "পাঁচজনের কক্ষ", quad: "চারজনের কক্ষ", triple: "তিনজনের কক্ষ", double: "দুজনের কক্ষ" },
  roomsBeds: {
    quint: "পাঁচজনের কক্ষ (5 বিছানা)", quad: "চারজনের কক্ষ (4 বিছানা)",
    triple: "তিনজনের কক্ষ (3 বিছানা)", double: "দুজনের কক্ষ (2 বিছানা)", private: "সম্পূর্ণ ব্যক্তিগত কক্ষ",
  },
  hotelBedTitle: (room) => `উমরাহ দলের বিছানা — ${room}`,
  privateTitle: "সম্পূর্ণ ব্যক্তিগত কক্ষ",
  madinahNoStayTitle: "মদিনা সফর — থাকা ছাড়া (একই দিন)",
  madinahTitle: (n) => `মদিনা সফর প্রোগ্রাম — ${n}`,
  umrahTitle: (n) => `মদিনা থেকে উমরাহ প্যাকেজ — মক্কায় ${n}`,
  proxyTitles: [
    "মৃতের পক্ষে উমরাহ — সনদসহ", "অক্ষমের পক্ষে উমরাহ — সনদসহ",
    "বাবা-মায়ের পক্ষে উমরাহ — দুটি সনদসহ", "দোয়া ও সদকাসহ উমরাহ — সনদসহ",
    "সম্পূর্ণ নথিসহ VIP উমরাহ — সনদসহ",
  ],
  hotelShort: ["আন-নূর ভবন", "দার আল-ইমান হোটেল"],
  proxyExtraTitles: [
    "মৃতের পক্ষে উমরাহ — পানি বিতরণসহ", "অক্ষমের পক্ষে উমরাহ — খাবারসহ",
    "বাবা-মায়ের পক্ষে উমরাহ — পানি ও খাবারসহ", "দাদা-দাদি/নানা-নানির পক্ষে উমরাহ — সনদসহ",
    "ভাই-বোনের পক্ষে উমরাহ — সনদসহ", "মৃতের পক্ষে উমরাহ — ছবির নথিসহ",
    "অক্ষমের পক্ষে উমরাহ — ছবির নথিসহ", "বাবা-মায়ের পক্ষে উমরাহ — ছবির নথিসহ",
    "মৃতের পক্ষে উমরাহ — পূর্ণ VIP", "অক্ষমের পক্ষে উমরাহ — পূর্ণ VIP",
  ],
  places: {
    quintPlace: "আন-নূর ভবন — আল-আজিজিয়া, মক্কা",
    darIman: "দার আল-ইমান হোটেল — মক্কা",
    madinahRoute: "মক্কা থেকে মদিনা যাওয়া-আসা",
    umrahRoute: "মদিনা থেকে মক্কা যাওয়া-আসা",
    proxyDead: "মৃতের পক্ষে মক্কায় পালিত হয়",
    proxyUnable: "অক্ষমের পক্ষে মক্কায় পালিত হয়",
    proxyParents: "বাবা-মায়ের পক্ষে মক্কায় পালিত হয়",
    proxyOwner: "মালিকের পক্ষে মক্কায় পালিত হয়",
  },
  roomTypes: {
    noStay: "থাকা ছাড়া — একই দিনে যাওয়া-আসা",
    sharedMadinah: "মদিনায় যৌথ থাকা — চারজনের কক্ষ",
    sharedMakkah: "মক্কায় যৌথ থাকা — চারজনের কক্ষ",
  },
  proxyRooms: [
    "একটি বদলি উমরাহ + সমাপনী সনদ", "একটি বদলি উমরাহ + সমাপনী সনদ",
    "দুটি বদলি উমরাহ + দুটি সনদ", "বদলি উমরাহ + দোয়া ও সদকা + সনদ",
    "বদলি উমরাহ + সনদ + সম্পূর্ণ ছবির নথি",
  ],
  inc: {
    bedInRoom: (room) => `উমরাহ দলের সঙ্গে ${room} একটি বিছানা`,
    pricePerBed: "দাম প্রতি বিছানা প্রতি রাত",
    priceQuadPlus: (p) => `দাম = চারজনের দাম + ${p}%`,
    wholeRoom: "পুরো কক্ষ আপনার ও আপনার সঙ্গীদের জন্য",
    pricePerRoom: "দাম প্রতি কক্ষ প্রতি রাত",
    transportSameDay: "মক্কা থেকে মদিনা যাতায়াত ও একই দিনে ফেরা",
    rawdah: "রওজা ও জিয়ারত",
    noStayReturn: "থাকা ছাড়া — একই দিনে ফেরা",
    transportMadinah: "মক্কা থেকে মদিনা যাতায়াত",
    stayProphet: (n) => `মসজিদে নববীর কাছে ${n} থাকা`,
    umrahStay: (n) => `উমরাহর জন্য মক্কায় ${n}`,
    transportStay: (n) => `যাতায়াত + ${n} থাকা`,
  },
  proxyInc: [
    ["মৃতের পক্ষে সম্পূর্ণ উমরাহ", "তার নামে সমাপনী সনদ"],
    ["অক্ষমের পক্ষে সম্পূর্ণ উমরাহ", "তার নামে সমাপনী সনদ"],
    ["বাবার জন্য সম্পূর্ণ উমরাহ ও মায়ের জন্য একটি", "প্রত্যেকের নামে সনদ"],
    ["পাঠানো নামের পক্ষে সম্পূর্ণ উমরাহ", "হারামে দোয়া ও সদকা", "তার নামে সনদ"],
    ["পাঠানো নামের পক্ষে সম্পূর্ণ উমরাহ", "সনদ + হোয়াটসঅ্যাপে ছবির নথি"],
  ],
  units: {
    bedNight: "রিয়াল / বিছানা / রাত", roomNight: "রিয়াল / কক্ষ / রাত",
    personProgram: "রিয়াল / জন, সম্পূর্ণ প্রোগ্রাম", personPackage: "রিয়াল / জন, সম্পূর্ণ প্যাকেজ",
    umrahPackage: "রিয়াল / উমরাহ, সম্পূর্ণ প্যাকেজ", packageFull: "রিয়াল / সম্পূর্ণ প্যাকেজ",
  },
  counts: { beds: "বিছানার সংখ্যা", rooms: "কক্ষের সংখ্যা", seats: "আসনের সংখ্যা", umrahs: "উমরাহর সংখ্যা", packages: "প্যাকেজের সংখ্যা" },
  valid: { untilDate: "29 জানুয়ারি 2027 পর্যন্ত বুকিংয়ে প্রযোজ্য", untilSeats: "সফরের আসন শেষ হওয়া পর্যন্ত প্রযোজ্য" },
};

const tr: Dict = {
  brand1: "Umre", brand2: "Mukim & Ziyaretçi", whatsapp: "WhatsApp", language: "Dil",
  header: ["Oteller & Binalar", "Medine Ziyareti", "Medine'den Umre", "Vekâlet Umresi"],
  chooseOffers: "Teklif seçin",
  moreOffers: "Daha fazla teklif", lessOffers: "Daha az göster",
  orders: ["Birinci Bölüm", "İkinci Bölüm", "Üçüncü Bölüm", "Dördüncü Bölüm"],
  sections: ["Oteller & Binalar", "Mekke'den Medine Ziyareti", "Medine'den Umre", "Vekâlet Umresi"],
  sectionDesc: [
    "Mekke'de umre grubuyla yatak veya özel oda rezervasyonu, gecelik fiyatla.",
    "Mekke'den Medine'ye gidiş-dönüş yolculuklar — aynı gün veya konaklamalı — Ravza ve ziyaret yerleriyle.",
    "Medine'den Mekke'ye umre paketleri, ulaşım ve Mekke'de konaklama dahil.",
    "Sahibi adına Mekke'de yapılan vekâlet umresi, her teklif adına düzenlenmiş tamamlama belgesiyle.",
  ],
  offersOf: (s) => `${s} teklifleri`,
  discount: (n) => `%${n} indirim`,
  def: "Varsayılan",
  beforeOffer: "Teklif öncesi",
  chooseThis: "Bu teklifi seç",
  chosenBtn: "Teklif seçildi — yukarıdaki rezervasyon formunda",
  chosenAlert: "Seçtiğiniz teklif bu — rezervasyonunuzu şimdi tamamlayın",
  hotelsNote: " — rezervasyon formundan artırın",
  formTitle: "Rezervasyon formu",
  chooseSection: "Bölüm seçin",
  chooseOffer: "Teklif seçin",
  changeOffer: "Teklifi değiştir",
  sectionWord: "Bölüm",
  selectedOffer: "seçilen teklif",
  priceWord: "Fiyat",
  insteadOf: "yerine",
  entryDate: "Giriş tarihi",
  hide: "Gizle",
  changeDay: "Günü değiştir",
  nightsWord: "Gece sayısı",
  noStayNote: "(konaklamasız — aynı gün dönüş)",
  checkoutAuto: "Çıkış tarihi (otomatik)",
  decNights: "Gece azalt", incNights: "Gece artır",
  decCount: "Sayı azalt", incCount: "Sayı artır",
  idLabel: "Pasaport / İkame / Vize numarası",
  idPh: "Numarayı buraya yazın",
  optional: "(isteğe bağlı)",
  firstName: "Ad",
  firstNamePh: "Örn. Muhammed",
  whatsappLabel: "WhatsApp numarası",
  whatsappInvalid: "WhatsApp numarası doğru değil: ülke kodunu seçip yerel numarayı baştaki sıfır olmadan yazın (Suudi örneği: 5xxxxxxxx, yani +9665xxxxxxxx). Bu ülke için gereken rakam sayısı:",
  countryCode: "Ülke kodu",
  nationality: "Uyruk",
  nationalityPh: "Uyruğunuzu buraya kendiniz yazın",
  docTitle: "Pasaport belgesinin fotoğrafını gönderin (isteğe bağlı)",
  docBody: "Rezervasyonunuz kaydedildi. Dilerseniz pasaport belgenizin fotoğrafını şimdi WhatsApp'tan gönderip sohbete ekleyin ya da bu adımı atlayın — atlamak rezervasyonunuzu durdurmaz veya iptal etmez.",
  docSend: "Belge fotoğrafını WhatsApp ile gönder",
  docSkip: "Atla",
  shareBooking: "Rezervasyonu paylaş",
  bookingNo: "Rezervasyon numarası",
  inquiries: "Sorgular için site WhatsApp'ı",
  other: "Diğer",
  gender: "Cinsiyet",
  male: "Erkek", female: "Kadın",
  invoice: "Fatura özeti",
  entryWord: "Giriş", checkoutWord: "Çıkış",
  nightsShort: "Geceler",
  calculation: "Hesap",
  totalWord: "Toplam",
  currency: "riyal",
  send: "Rezervasyonu gönder",
  sending: "Rezervasyon gönderiliyor…",
  completeFields: "Lütfen şu alanları doldurun:",
  saveError: "Rezervasyon şimdi kaydedilemedi. Bağlantınızı kontrol edip tekrar deneyin.",
  loadError: "Kayıtlı rezervasyonlar şimdi yüklenemedi.",
  bookingsTitle: "Alınan rezervasyonlar",
  noBookings: "Henüz rezervasyon yok.",
  done: (name) => `Rezervasyonunuz alındı, ${name}, ve aşağıdaki listede görünüyor. Onay için WhatsApp'tan size ulaşacağız.`,
  footer: [
    { label: "Hakkımızda", body: "“Umre Mukim & Ziyaretçi” dört bölümlü bir rezervasyon hizmetidir: Mekke'de oteller ve binalar, Mekke'den Medine ziyaret programları, Medine'den umre paketleri ve vekâlet umresi. Herhangi bir bölümden teklif seçin, formu doldurun, onay için WhatsApp'tan ulaşalım." },
    { label: "Site politikası", body: "Fiyatlar her teklifte yazıldığı gibi Suudi riyalidir; teklifler kartta belirtilen tarihe veya koltuklar dolana kadar geçerlidir. Formu göndermek rezervasyon talebidir; rezervasyon ancak WhatsApp'tan ulaşıp müsaitlik ve nihai fiyatı onayladığımızda kesinleşir." },
    { label: "Teklifinizi ekleyin", body: "Dört bölümden birinde yayınlamak istediğiniz otel, bina veya gezi programınız mı var? Kuruluş adı, teklif türü ve fiyatla 0535886495 numarasına WhatsApp yazın; inceleyip uygun bölüme ekleyelim." },
    { label: "Sosyal ağlar", body: "Rezervasyon, sorular ve teklif eklemek için ana iletişimimiz WhatsApp 0535886495." },
  ],
  nightsLabel: (n) => n === 0 ? "Konaklamasız — aynı gün" : n === 1 ? "Bir gece" : `${n} gece`,
  noStay: "Konaklamasız",
  roomNames: { quint: "Beş kişilik oda", quad: "Dört kişilik oda", triple: "Üç kişilik oda", double: "İki kişilik oda" },
  roomsBeds: {
    quint: "Beş kişilik oda (5 yatak)", quad: "Dört kişilik oda (4 yatak)",
    triple: "Üç kişilik oda (3 yatak)", double: "İki kişilik oda (2 yatak)", private: "Tam özel oda",
  },
  hotelBedTitle: (room) => `Umre grubu yatağı — ${room}`,
  privateTitle: "Tam özel oda",
  madinahNoStayTitle: "Medine ziyareti — konaklamasız (aynı gün)",
  madinahTitle: (n) => `Medine ziyaret programı — ${n}`,
  umrahTitle: (n) => `Medine'den umre paketi — Mekke'de ${n}`,
  proxyTitles: [
    "Vefat eden için umre — belgeli", "Aciz için umre — belgeli",
    "Anne-baba için umre — iki belgeli", "Dua ve sadakalı umre — belgeli",
    "Tam belgeli VIP umre — belgeli",
  ],
  hotelShort: ["En-Nur Binası", "Darü'l-İman Oteli"],
  proxyExtraTitles: [
    "Vefat eden için umre — su dağıtımıyla", "Aciz için umre — yemekle",
    "Anne-baba için umre — su & yemekle", "Büyükanne-büyükbaba için umre — belgeli",
    "Kardeş için umre — belgeli", "Vefat eden için umre — fotoğraflı belgelemeyle",
    "Aciz için umre — fotoğraflı belgelemeyle", "Anne-baba için umre — fotoğraflı belgelemeyle",
    "Vefat eden için umre — tam VIP", "Aciz için umre — tam VIP",
  ],
  places: {
    quintPlace: "En-Nur Binası — Aziziye, Mekke",
    darIman: "Darü'l-İman Oteli — Mekke",
    madinahRoute: "Mekke'den Medine'ye gidiş-dönüş",
    umrahRoute: "Medine'den Mekke'ye gidiş-dönüş",
    proxyDead: "Vefat eden adına Mekke'de yapılır",
    proxyUnable: "Aciz adına Mekke'de yapılır",
    proxyParents: "Anne-baba adına Mekke'de yapılır",
    proxyOwner: "Sahibi adına Mekke'de yapılır",
  },
  roomTypes: {
    noStay: "Konaklamasız — aynı gün gidiş-dönüş",
    sharedMadinah: "Medine'de paylaşımlı konaklama — dört kişilik oda",
    sharedMakkah: "Mekke'de paylaşımlı konaklama — dört kişilik oda",
  },
  proxyRooms: [
    "Bir vekâlet umresi + tamamlama belgesi", "Bir vekâlet umresi + tamamlama belgesi",
    "İki vekâlet umresi + iki belge", "Vekâlet umresi + dua & sadaka + belge",
    "Vekâlet umresi + belge + tam fotoğraflı belgeleme",
  ],
  inc: {
    bedInRoom: (room) => `Umre grubuyla ${room.toLowerCase()} içinde bir yatak`,
    pricePerBed: "Fiyat yatak başına geceliktir",
    priceQuadPlus: (p) => `Fiyat = dört kişilik fiyat + %${p}`,
    wholeRoom: "Odanın tamamı size ve yanınızdakilere",
    pricePerRoom: "Fiyat oda başına geceliktir",
    transportSameDay: "Mekke'den Medine'ye ulaşım ve aynı gün dönüş",
    rawdah: "Ravza ve ziyaret yerleri",
    noStayReturn: "Konaklamasız — aynı gün dönüş",
    transportMadinah: "Mekke'den Medine'ye gidiş-dönüş ulaşım",
    stayProphet: (n) => `Mescid-i Nebevi yakınında ${n} konaklama`,
    umrahStay: (n) => `Umre için Mekke'de ${n}`,
    transportStay: (n) => `Gidiş-dönüş ulaşım + ${n} konaklama`,
  },
  proxyInc: [
    ["Vefat eden için tam umre", "Adına tamamlama belgesi"],
    ["Aciz için tam umre", "Adına tamamlama belgesi"],
    ["Babanız için tam umre ve anneniz için bir umre", "Her birinin adına belge"],
    ["Gönderilen isim için tam umre", "Harem'de dua ve sadaka", "Adına belge"],
    ["Gönderilen isim için tam umre", "Belge + WhatsApp ile fotoğraflı belgeleme"],
  ],
  units: {
    bedNight: "riyal / yatak / gece", roomNight: "riyal / oda / gece",
    personProgram: "riyal / kişi, tam program", personPackage: "riyal / kişi, tam paket",
    umrahPackage: "riyal / umre, tam paket", packageFull: "riyal / tam paket",
  },
  counts: { beds: "Yatak sayısı", rooms: "Oda sayısı", seats: "Koltuk sayısı", umrahs: "Umre sayısı", packages: "Paket sayısı" },
  valid: { untilDate: "29 Ocak 2027'ye kadar rezervasyonlarda geçerli", untilSeats: "Yolculuk koltukları dolana kadar geçerli" },
};

const fa: Dict = {
  brand1: "عمره", brand2: "مقیم و زائر", whatsapp: "واتساپ", language: "زبان",
  header: ["هتل‌ها و ساختمان‌ها", "زیارت مدینه", "عمره از مدینه", "عمره نیابتی"],
  chooseOffers: "پیشنهاد را انتخاب کنید",
  moreOffers: "پیشنهادهای بیشتر", lessOffers: "نمایش کمتر",
  orders: ["بخش اول", "بخش دوم", "بخش سوم", "بخش چهارم"],
  sections: ["هتل‌ها و ساختمان‌ها", "زیارت مدینه منوره از مکه", "عمره از مدینه", "عمره نیابتی"],
  sectionDesc: [
    "رزرو تخت با گروه عمره یا اتاق خصوصی در مکه مکرمه، با قیمت هر شب.",
    "سفر از مکه به مدینه منوره و بازگشت — همان روز یا با اقامت — همراه زیارت روضه و زیارتگاه‌ها.",
    "بسته‌های مدینه منوره به مکه مکرمه برای انجام عمره، با حمل‌ونقل و اقامت در مکه.",
    "عمره نیابتی که در مکه مکرمه به نیابت از صاحبش انجام می‌شود، هر پیشنهاد با گواهی انجام به نام او.",
  ],
  offersOf: (s) => `پیشنهادهای ${s}`,
  discount: (n) => `${n}٪ تخفیف`,
  def: "پیش‌فرض",
  beforeOffer: "قبل از پیشنهاد",
  chooseThis: "این پیشنهاد را انتخاب کنید",
  chosenBtn: "پیشنهاد انتخاب شد — در فرم رزرو بالا",
  chosenAlert: "این همان پیشنهادی است که انتخاب کردید — همین حالا رزرو را کامل کنید",
  hotelsNote: " — از فرم رزرو افزایش دهید",
  formTitle: "فرم رزرو",
  chooseSection: "انتخاب بخش",
  chooseOffer: "انتخاب پیشنهاد",
  changeOffer: "تغییر پیشنهاد",
  sectionWord: "بخش",
  selectedOffer: "پیشنهاد انتخاب‌شده",
  priceWord: "قیمت",
  insteadOf: "به جای",
  entryDate: "تاریخ ورود",
  hide: "پنهان کردن",
  changeDay: "تغییر روز",
  nightsWord: "تعداد شب‌ها",
  noStayNote: "(بدون اقامت — بازگشت همان روز)",
  checkoutAuto: "تاریخ خروج (خودکار)",
  decNights: "کم کردن شب‌ها", incNights: "افزودن شب‌ها",
  decCount: "کم کردن تعداد", incCount: "افزودن تعداد",
  idLabel: "شماره گذرنامه / اقامه / ویزا",
  idPh: "شماره را اینجا بنویسید",
  optional: "(اختیاری)",
  firstName: "نام",
  firstNamePh: "مثلاً: محمد",
  whatsappLabel: "شماره واتساپ",
  whatsappInvalid: "شماره واتساپ درست نیست: کد کشور را انتخاب کنید و شماره محلی را بدون صفر آغازین بنویسید (مثال سعودی: 5xxxxxxxx، یعنی +9665xxxxxxxx). تعداد رقم لازم برای این کشور:",
  countryCode: "کد کشور",
  nationality: "ملیت",
  nationalityPh: "ملیت خود را اینجا با دست بنویسید",
  docTitle: "ارسال عکس سند گذرنامه (اختیاری)",
  docBody: "رزرو شما ذخیره شد. اگر مایلید، عکس سند گذرنامه را اکنون در واتساپ بفرستید و عکس را در گفتگو پیوست کنید، یا این مرحله را رد کنید — رد کردن رزرو را متوقف یا لغو نمی‌کند.",
  docSend: "ارسال عکس سند در واتساپ",
  docSkip: "رد کردن",
  shareBooking: "اشتراک‌گذاری رزرو",
  bookingNo: "شماره رزرو",
  inquiries: "واتساپ سایت برای پرسش",
  other: "سایر",
  gender: "جنسیت",
  male: "مرد", female: "زن",
  invoice: "خلاصه صورتحساب",
  entryWord: "ورود", checkoutWord: "خروج",
  nightsShort: "شب‌ها",
  calculation: "محاسبه",
  totalWord: "مجموع",
  currency: "ریال",
  send: "ارسال رزرو",
  sending: "در حال ارسال رزرو…",
  completeFields: "لطفاً این فیلدها را کامل کنید:",
  saveError: "رزرو اکنون ذخیره نشد. اتصال را بررسی و دوباره تلاش کنید.",
  loadError: "رزروهای ذخیره‌شده اکنون بارگذاری نشدند.",
  bookingsTitle: "رزروهای دریافت‌شده",
  noBookings: "هنوز رزروی نیست.",
  done: (name) => `${name}، رزرو شما دریافت شد و در فهرست پایین صفحه دیده می‌شود. برای تأیید در واتساپ تماس می‌گیریم.`,
  footer: [
    { label: "درباره ما", body: "«عمره مقیم و زائر» خدمتی با چهار بخش است: هتل‌ها و ساختمان‌ها در مکه، برنامه‌های زیارت مدینه منوره از مکه، بسته‌های عمره از مدینه و عمره نیابتی. از هر بخش پیشنهادی انتخاب کنید، فرم رزرو را پر کنید و ما برای تأیید در واتساپ تماس می‌گیریم." },
    { label: "سیاست سایت", body: "قیمت‌ها به ریال سعودی همان‌طور که در هر پیشنهاد نوشته شده است و پیشنهادها تا تاریخ یا پایان صندلی‌های ذکرشده در کارت معتبرند. ارسال فرم درخواست رزرو است؛ رزرو تنها پس از تماس ما در واتساپ و تأیید موجودی و قیمت نهایی قطعی می‌شود." },
    { label: "پیشنهاد خود را اضافه کنید", body: "هتل، ساختمان یا برنامه سفری دارید و می‌خواهید در یکی از چهار بخش عرضه کنید؟ با نام مجموعه، نوع پیشنهاد و قیمت به واتساپ 0535886495 پیام دهید؛ بررسی و در بخش مناسب اضافه می‌کنیم." },
    { label: "شبکه‌های اجتماعی", body: "ارتباط اصلی ما واتساپ 0535886495 برای رزرو، پرسش و افزودن پیشنهاد است." },
  ],
  nightsLabel: (n) => n === 0 ? "بدون اقامت — همان روز" : n === 1 ? "یک شب" : `${n} شب`,
  noStay: "بدون اقامت",
  roomNames: { quint: "اتاق پنج‌نفره", quad: "اتاق چهارنفره", triple: "اتاق سه‌نفره", double: "اتاق دونفره" },
  roomsBeds: {
    quint: "اتاق پنج‌نفره (5 تخت)", quad: "اتاق چهارنفره (4 تخت)",
    triple: "اتاق سه‌نفره (3 تخت)", double: "اتاق دونفره (2 تخت)", private: "اتاق خصوصی کامل",
  },
  hotelBedTitle: (room) => `تخت گروه عمره — ${room}`,
  privateTitle: "اتاق خصوصی کامل",
  madinahNoStayTitle: "زیارت مدینه منوره — بدون اقامت (همان روز)",
  madinahTitle: (n) => `برنامه زیارت مدینه منوره — ${n}`,
  umrahTitle: (n) => `بسته عمره از مدینه — ${n} در مکه`,
  proxyTitles: [
    "عمره برای متوفی — با گواهی", "عمره برای ناتوان — با گواهی",
    "عمره برای والدین — با دو گواهی", "عمره با دعا و صدقه — با گواهی",
    "عمره VIP با مستندسازی کامل — با گواهی",
  ],
  hotelShort: ["ساختمان النور", "هتل دارالایمان"],
  proxyExtraTitles: [
    "عمره برای متوفی — با سقایت آب", "عمره برای ناتوان — با اطعام",
    "عمره برای والدین — با سقایت و اطعام", "عمره برای پدربزرگ یا مادربزرگ — با گواهی",
    "عمره برای برادر یا خواهر — با گواهی", "عمره برای متوفی — با مستندسازی تصویری",
    "عمره برای ناتوان — با مستندسازی تصویری", "عمره برای والدین — با مستندسازی تصویری",
    "عمره برای متوفی — VIP کامل", "عمره برای ناتوان — VIP کامل",
  ],
  places: {
    quintPlace: "ساختمان النور — العزیزیه، مکه مکرمه",
    darIman: "هتل دارالایمان — مکه مکرمه",
    madinahRoute: "از مکه مکرمه به مدینه منوره و بازگشت",
    umrahRoute: "از مدینه منوره به مکه مکرمه و بازگشت",
    proxyDead: "در مکه مکرمه به نیابت از متوفی انجام می‌شود",
    proxyUnable: "در مکه مکرمه به نیابت از ناتوان انجام می‌شود",
    proxyParents: "در مکه مکرمه به نیابت از والدین انجام می‌شود",
    proxyOwner: "در مکه مکرمه به نیابت از صاحبش انجام می‌شود",
  },
  roomTypes: {
    noStay: "بدون اقامت — رفت‌وبرگشت همان روز",
    sharedMadinah: "اقامت مشترک در مدینه — اتاق چهارنفره",
    sharedMakkah: "اقامت مشترک در مکه — اتاق چهارنفره",
  },
  proxyRooms: [
    "یک عمره نیابتی + گواهی انجام", "یک عمره نیابتی + گواهی انجام",
    "دو عمره نیابتی + دو گواهی انجام", "عمره نیابتی + دعا و صدقه + گواهی انجام",
    "عمره نیابتی + گواهی + مستندسازی تصویری کامل",
  ],
  inc: {
    bedInRoom: (room) => `یک تخت در ${room} با گروه عمره`,
    pricePerBed: "قیمت برای هر تخت در هر شب است",
    priceQuadPlus: (p) => `قیمت = قیمت چهارنفره + ${p}٪`,
    wholeRoom: "تمام اتاق برای شما و همراهانتان",
    pricePerRoom: "قیمت برای هر اتاق در هر شب است",
    transportSameDay: "حمل‌ونقل مکه به مدینه و بازگشت همان روز",
    rawdah: "زیارت روضه و زیارتگاه‌ها",
    noStayReturn: "بدون اقامت — بازگشت همان روز",
    transportMadinah: "حمل‌ونقل مکه به مدینه و بازگشت",
    stayProphet: (n) => `اقامت ${n} نزدیک حرم نبوی`,
    umrahStay: (n) => `${n} در مکه مکرمه برای انجام عمره`,
    transportStay: (n) => `حمل‌ونقل رفت‌وبرگشت + اقامت ${n}`,
  },
  proxyInc: [
    ["انجام عمره کامل به نیابت از متوفی", "گواهی انجام به نام او"],
    ["انجام عمره کامل به نیابت از ناتوان", "گواهی انجام به نام او"],
    ["عمره کامل برای پدر و عمره کامل برای مادر", "گواهی انجام به نام هر یک"],
    ["انجام عمره کامل به نیابت از نام ارسال‌شده", "دعا و صدقه در حرم", "گواهی انجام به نام او"],
    ["انجام عمره کامل به نیابت از نام ارسال‌شده", "گواهی انجام + مستندسازی تصویری در واتساپ"],
  ],
  units: {
    bedNight: "ریال / تخت / شب", roomNight: "ریال / اتاق / شب",
    personProgram: "ریال / نفر برنامه کامل", personPackage: "ریال / نفر بسته کامل",
    umrahPackage: "ریال / عمره بسته کامل", packageFull: "ریال / بسته کامل",
  },
  counts: { beds: "تعداد تخت‌ها", rooms: "تعداد اتاق‌ها", seats: "تعداد صندلی‌ها", umrahs: "تعداد عمره‌ها", packages: "تعداد بسته‌ها" },
  valid: { untilDate: "برای رزرو تا 29 ژانویه 2027 معتبر است", untilSeats: "تا پایان صندلی‌های سفر معتبر است" },
};

const sw: Dict = {
  brand1: "Umra", brand2: "Mkazi & Mgeni", whatsapp: "WhatsApp", language: "Lugha",
  header: ["Hoteli & Majengo", "Ziara ya Madina", "Umra kutoka Madina", "Umra ya Badala"],
  chooseOffers: "Chagua ofa",
  moreOffers: "Ofa zaidi", lessOffers: "Onyesha kidogo",
  orders: ["Sehemu ya Kwanza", "Sehemu ya Pili", "Sehemu ya Tatu", "Sehemu ya Nne"],
  sections: ["Hoteli & Majengo", "Ziara ya Madina kutoka Makka", "Umra kutoka Madina", "Umra ya Badala"],
  sectionDesc: [
    "Weka kitanda na kundi la Umra au chumba cha binafsi Makka, kwa bei ya usiku mmoja.",
    "Safari kutoka Makka kwenda Madina na kurudi — siku hiyo hiyo au kwa kulala — pamoja na Rawdha na ziara.",
    "Vifurushi kutoka Madina kwenda Makka kufanya Umra, pamoja na usafiri na malazi Makka.",
    "Umra ya badala inayofanywa Makka kwa niaba ya mmiliki wake, kila ofa ikiwa na cheti cha kukamilisha kwa jina lake.",
  ],
  offersOf: (s) => `Ofa za ${s}`,
  discount: (n) => `Punguzo ${n}%`,
  def: "Chaguo-msingi",
  beforeOffer: "Kabla ya ofa",
  chooseThis: "Chagua ofa hii",
  chosenBtn: "Ofa imechaguliwa — kwenye fomu ya kuweka nafasi hapo juu",
  chosenAlert: "Hii ndiyo ofa uliyochagua — kamilisha uhifadhi sasa",
  hotelsNote: " — ongeza kwenye fomu ya kuweka nafasi",
  formTitle: "Fomu ya kuweka nafasi",
  chooseSection: "Chagua sehemu",
  chooseOffer: "Chagua ofa",
  changeOffer: "Badili ofa",
  sectionWord: "Sehemu",
  selectedOffer: "ofa iliyochaguliwa",
  priceWord: "Bei",
  insteadOf: "badala ya",
  entryDate: "Tarehe ya kuingia",
  hide: "Ficha",
  changeDay: "Badili siku",
  nightsWord: "Idadi ya usiku",
  noStayNote: "(bila kulala — kurudi siku hiyo hiyo)",
  checkoutAuto: "Tarehe ya kutoka (kiotomatiki)",
  decNights: "Punguza usiku", incNights: "Ongeza usiku",
  decCount: "Punguza idadi", incCount: "Ongeza idadi",
  idLabel: "Namba ya pasipoti / Iqama / visa",
  idPh: "Andika namba hapa",
  optional: "(hiari)",
  firstName: "Jina la kwanza",
  firstNamePh: "Mfano: Muhammad",
  whatsappLabel: "Namba ya WhatsApp",
  whatsappInvalid: "Namba ya WhatsApp si sahihi: chagua msimbo wa nchi na uandike namba ya ndani bila sifuri ya mwanzo (mfano wa Saudi: 5xxxxxxxx, yaani +9665xxxxxxxx). Tarakimu zinazohitajika kwa nchi hii:",
  countryCode: "Msimbo wa nchi",
  nationality: "Uraia",
  nationalityPh: "Andika uraia wako hapa kwa mkono wako",
  docTitle: "Tuma picha ya hati ya pasipoti (hiari)",
  docBody: "Uhifadhi wako umehifadhiwa. Ukitaka, tuma picha ya hati ya pasipoti WhatsApp sasa na uiambatanishe kwenye mazungumzo, au ruka hatua hii — kuruka hakusimamishi wala kufuta uhifadhi wako.",
  docSend: "Tuma picha ya hati WhatsApp",
  docSkip: "Ruka",
  shareBooking: "Shiriki uhifadhi",
  bookingNo: "Namba ya uhifadhi",
  inquiries: "WhatsApp ya tovuti kwa maswali",
  other: "Nyingine",
  gender: "Jinsia",
  male: "Mwanaume", female: "Mwanamke",
  invoice: "Muhtasari wa ankara",
  entryWord: "Kuingia", checkoutWord: "Kutoka",
  nightsShort: "Usiku",
  calculation: "Hesabu",
  totalWord: "Jumla",
  currency: "riyal",
  send: "Tuma uhifadhi",
  sending: "Inatuma uhifadhi…",
  completeFields: "Tafadhali jaza sehemu hizi:",
  saveError: "Uhifadhi haukuweza kuhifadhiwa sasa. Angalia muunganisho na ujaribu tena.",
  loadError: "Uhifadhi uliohifadhiwa haukuweza kupakiwa sasa.",
  bookingsTitle: "Uhifadhi uliopokelewa",
  noBookings: "Hakuna uhifadhi bado.",
  done: (name) => `Uhifadhi wako umepokelewa, ${name}, na unaonekana kwenye orodha hapa chini. Tutawasiliana nawe WhatsApp kuthibitisha.`,
  footer: [
    { label: "Kuhusu sisi", body: "“Umra Mkazi & Mgeni” ni huduma ya kuweka nafasi yenye sehemu nne: hoteli na majengo Makka, programu za ziara ya Madina kutoka Makka, vifurushi vya Umra kutoka Madina, na Umra ya badala. Chagua ofa kutoka sehemu yoyote, jaza fomu, nasi tutawasiliana WhatsApp kuthibitisha." },
    { label: "Sera ya tovuti", body: "Bei ni kwa riyal za Saudi kama zilivyoandikwa kwenye kila ofa, na ofa ni halali hadi tarehe au viti kuisha kama ilivyo kwenye kadi ya ofa. Kutuma fomu ni ombi la uhifadhi; uhifadhi unathibitishwa tu baada ya kuwasiliana nawe WhatsApp na kuthibitisha upatikanaji na bei ya mwisho." },
    { label: "Ongeza ofa yako nasi", body: "Una hoteli, jengo, au programu ya safari ya kuonyesha katika mojawapo ya sehemu nne? Tuma WhatsApp 0535886495 ukiwa na jina la taasisi, aina ya ofa, na bei; tutaikagua na kuiongeza sehemu inayofaa." },
    { label: "Mitandao ya kijamii", body: "Mawasiliano yetu makuu ni WhatsApp 0535886495 kwa uhifadhi, maswali, na kuongeza ofa." },
  ],
  nightsLabel: (n) => n === 0 ? "Bila kulala — siku hiyo hiyo" : n === 1 ? "Usiku mmoja" : `Usiku ${n}`,
  noStay: "Bila kulala",
  roomNames: { quint: "Chumba cha watano", quad: "Chumba cha wanne", triple: "Chumba cha watatu", double: "Chumba cha wawili" },
  roomsBeds: {
    quint: "Chumba cha watano (vitanda 5)", quad: "Chumba cha wanne (vitanda 4)",
    triple: "Chumba cha watatu (vitanda 3)", double: "Chumba cha wawili (vitanda 2)", private: "Chumba kamili cha binafsi",
  },
  hotelBedTitle: (room) => `Kitanda cha kundi la Umra — ${room}`,
  privateTitle: "Chumba kamili cha binafsi",
  madinahNoStayTitle: "Ziara ya Madina — bila kulala (siku hiyo hiyo)",
  madinahTitle: (n) => `Programu ya ziara ya Madina — ${n}`,
  umrahTitle: (n) => `Kifurushi cha Umra kutoka Madina — ${n} Makka`,
  proxyTitles: [
    "Umra kwa marehemu — na cheti", "Umra kwa asiyeweza — na cheti",
    "Umra kwa wazazi wote — na vyeti viwili", "Umra na dua & sadaka — na cheti",
    "Umra ya VIP na nyaraka kamili — na cheti",
  ],
  hotelShort: ["Jengo la An-Noor", "Hoteli ya Dar Al-Iman"],
  proxyExtraTitles: [
    "Umra kwa marehemu — na usambazaji wa maji", "Umra kwa asiyeweza — na kulisha",
    "Umra kwa wazazi wote — na maji & chakula", "Umra kwa kakayetu au shangazi — na cheti",
    "Umra kwa ndugu — na cheti", "Umra kwa marehemu — na nyaraka za picha",
    "Umra kwa asiyeweza — na nyaraka za picha", "Umra kwa wazazi wote — na nyaraka za picha",
    "Umra kwa marehemu — VIP kamili", "Umra kwa asiyeweza — VIP kamili",
  ],
  places: {
    quintPlace: "Jengo la An-Noor — Al-Aziziyah, Makka",
    darIman: "Hoteli ya Dar Al-Iman — Makka",
    madinahRoute: "Kutoka Makka kwenda Madina na kurudi",
    umrahRoute: "Kutoka Madina kwenda Makka na kurudi",
    proxyDead: "Inafanywa Makka kwa niaba ya marehemu",
    proxyUnable: "Inafanywa Makka kwa niaba ya asiyeweza",
    proxyParents: "Inafanywa Makka kwa niaba ya wazazi wote",
    proxyOwner: "Inafanywa Makka kwa niaba ya mmiliki wake",
  },
  roomTypes: {
    noStay: "Bila malazi — kwenda na kurudi siku hiyo hiyo",
    sharedMadinah: "Malazi ya pamoja Madina — chumba cha wanne",
    sharedMakkah: "Malazi ya pamoja Makka — chumba cha wanne",
  },
  proxyRooms: [
    "Umra moja ya badala + cheti cha kukamilisha", "Umra moja ya badala + cheti cha kukamilisha",
    "Umra mbili za badala + vyeti viwili", "Umra ya badala + dua & sadaka + cheti",
    "Umra ya badala + cheti + nyaraka kamili za picha",
  ],
  inc: {
    bedInRoom: (room) => `Kitanda kimoja katika ${room.toLowerCase()} na kundi la Umra`,
    pricePerBed: "Bei ni kwa kitanda kwa usiku",
    priceQuadPlus: (p) => `Bei = bei ya wanne + ${p}%`,
    wholeRoom: "Chumba chote kwako na wenzako",
    pricePerRoom: "Bei ni kwa chumba kwa usiku",
    transportSameDay: "Usafiri Makka kwenda Madina na kurudi siku hiyo hiyo",
    rawdah: "Ziara ya Rawdha na maeneo ya ziara",
    noStayReturn: "Bila malazi — kurudi siku hiyo hiyo",
    transportMadinah: "Usafiri Makka kwenda Madina na kurudi",
    stayProphet: (n) => `Malazi ${n} karibu na Msikiti wa Mtume`,
    umrahStay: (n) => `${n} Makka kufanya Umra`,
    transportStay: (n) => `Usafiri wa kwenda na kurudi + malazi ${n}`,
  },
  proxyInc: [
    ["Umra kamili kwa marehemu", "Cheti cha kukamilisha kwa jina lake"],
    ["Umra kamili kwa asiyeweza", "Cheti cha kukamilisha kwa jina lake"],
    ["Umra kamili kwa baba yako na moja kwa mama yako", "Cheti kwa jina la kila mmoja"],
    ["Umra kamili kwa jina lililotumwa", "Dua na sadaka Haram", "Cheti kwa jina lake"],
    ["Umra kamili kwa jina lililotumwa", "Cheti + nyaraka za picha zinazotumwa WhatsApp"],
  ],
  units: {
    bedNight: "riyal / kitanda / usiku", roomNight: "riyal / chumba / usiku",
    personProgram: "riyal / mtu, programu kamili", personPackage: "riyal / mtu, kifurushi kamili",
    umrahPackage: "riyal / Umra, kifurushi kamili", packageFull: "riyal / kifurushi kamili",
  },
  counts: { beds: "Idadi ya vitanda", rooms: "Idadi ya vyumba", seats: "Idadi ya viti", umrahs: "Idadi ya Umra", packages: "Idadi ya vifurushi" },
  valid: { untilDate: "Halali kwa uhifadhi hadi 29 Januari 2027", untilSeats: "Halali hadi viti vya safari viisha" },
};

const I18N: Record<Lang, Dict> = { ar, ur, en, fr, id, bn, tr, fa, sw };

/* رسالة الحقل الناقص الإجباري باللغات التسع */
const MISSING_MSG: Record<Lang, (name: string) => string> = {
  ar: (n) => `أكمل هذا الحقل لإتمام الحجز: ${n}`,
  ur: (n) => `بکنگ مکمل کرنے کے لیے یہ خانہ مکمل کریں: ${n}`,
  en: (n) => `Complete this field to finish your booking: ${n}`,
  fr: (n) => `Complétez ce champ pour terminer votre réservation : ${n}`,
  id: (n) => `Lengkapi kolom ini untuk menyelesaikan pemesanan: ${n}`,
  bn: (n) => `বুকিং সম্পূর্ণ করতে এই ঘরটি পূরণ করুন: ${n}`,
  tr: (n) => `Rezervasyonu tamamlamak için bu alanı doldurun: ${n}`,
  fa: (n) => `این فیلد را برای تکمیل رزرو کامل کنید: ${n}`,
  sw: (n) => `Jaza sehemu hii ili kukamilisha uhifadhi: ${n}`,
};

/* سطر «اضغط هنا لإكمال الحجز» الصغير على تنبيه العرض المختار باللغات التسع */
const TAP_MSG: Record<Lang, string> = {
  ar: "اضغط هنا لإكمال الحجز",
  ur: "بکنگ مکمل کرنے کے لیے یہاں دبائیں",
  en: "Tap here to complete the booking",
  fr: "Touchez ici pour terminer la réservation",
  id: "Ketuk di sini untuk menyelesaikan pemesanan",
  bn: "বুকিং সম্পূর্ণ করতে এখানে ট্যাপ করুন",
  tr: "Rezervasyonu tamamlamak için buraya dokunun",
  fa: "برای تکمیل رزرو اینجا ضربه بزنید",
  sw: "Gusa hapa ili kukamilisha uhifadhi",
};

/* سطر «خدمة موثوقة لضيوف الرحمن» تحت اسم الخدمة بالترويسة — باللغات التسع */
const BRAND_TAG: Record<Lang, string> = {
  ar: "خدمة موثوقة لضيوف الرحمن",
  ur: "حرمین کے مہمانوں کے لیے قابلِ اعتماد خدمت",
  en: "Trusted service for the Guests of the Merciful",
  fr: "Service de confiance pour les hôtes du Miséricordieux",
  id: "Layanan terpercaya bagi tamu Allah",
  bn: "আল্লাহর মেহমানদের জন্য নির্ভরযোগ্য সেবা",
  tr: "Rahman'ın misafirleri için güvenilir hizmet",
  fa: "خدمتی مورد اعتماد برای میهمانان خدا",
  sw: "Huduma ya kuaminika kwa wageni wa Mwenyezi Mungu",
};

/* مؤشرات حالة اليوم في التقويم: متاح #15803D — محجوز #DC2626 — غير متاح #6B7280 */
type DayState = "open" | "booked" | "off";
const DAY_MSG: Record<Lang, { title: string; open: string; booked: string; off: string }> = {
  ar: { title: "حالة الأيام", open: "متاح", booked: "محجوز", off: "غير متاح" },
  ur: { title: "دنوں کی حالت", open: "دستیاب", booked: "بک شدہ", off: "دستیاب نہیں" },
  en: { title: "Day status", open: "Available", booked: "Booked", off: "Unavailable" },
  fr: { title: "État des jours", open: "Disponible", booked: "Réservé", off: "Indisponible" },
  id: { title: "Status hari", open: "Tersedia", booked: "Dipesan", off: "Tidak tersedia" },
  bn: { title: "দিনের অবস্থা", open: "উপলব্ধ", booked: "বুকড", off: "অনুপলব্ধ" },
  tr: { title: "Gün durumu", open: "Müsait", booked: "Rezerve", off: "Müsait değil" },
  fa: { title: "وضعیت روزها", open: "موجود", booked: "رزرو شده", off: "در دسترس نیست" },
  sw: { title: "Hali ya siku", open: "Inapatikana", booked: "Imebukwa", off: "Haipatikani" },
};

/* شارة العروض المختارة والمفضلة من الإدارة وسطرها ولوحة الإدارة باللغات التسع */
const FAV_MSG: Record<Lang, { badge: string; line: string; admin: string; hint: string; add: string; remove: string }> = {
  ar: {
    badge: "⭐ مختارة ومفضلة من الإدارة",
    line: "⭐ العروض الخمسة الأولى مختارة ومفضلة من الإدارة",
    admin: "لوحة الإدارة",
    hint: "فعّل ⭐ لأي عرض ليدخل الخمسة المفضلة في قسمه، أو أطفئها لإخراجه منها. إذا كانت الخمسة ممتلئة يخرج آخر عرض مفضل ليحل محله العرض الجديد، ويتحدث ترتيب القسم وشاراته فورًا.",
    add: "إدخال في المفضلة", remove: "إخراج من المفضلة",
  },
  ur: {
    badge: "⭐ انتظامیہ کی منتخب و پسندیدہ",
    line: "⭐ پہلی پانچ آفرز انتظامیہ کی منتخب و پسندیدہ ہیں",
    admin: "انتظامیہ پینل",
    hint: "کسی آفر کو اس کے شعبے کی پسندیدہ پانچ میں شامل کرنے کے لیے ⭐ آن کریں، یا نکالنے کے لیے آف کریں۔ اگر پانچ مکمل ہوں تو آخری پسندیدہ نکل کر نئی آفر اس کی جگہ لے گی، اور شعبے کی ترتیب و بیج فوراً تازہ ہو جائیں گے۔",
    add: "پسندیدہ میں شامل کریں", remove: "پسندیدہ سے نکالیں",
  },
  en: {
    badge: "⭐ Chosen & favoured by management",
    line: "⭐ The first five offers are chosen and favoured by management",
    admin: "Admin panel",
    hint: "Turn ⭐ on for any offer to put it in its section's favourite five, or off to take it out. If the five are full, the last favourite drops out for the new one, and the section order and badges update at once.",
    add: "Add to favourites", remove: "Remove from favourites",
  },
  fr: {
    badge: "⭐ Choisie et préférée par la direction",
    line: "⭐ Les cinq premières offres sont choisies et préférées par la direction",
    admin: "Panneau d'administration",
    hint: "Activez ⭐ sur une offre pour la mettre dans les cinq préférées de sa section, ou désactivez-la pour l'en retirer. Si les cinq sont pleines, la dernière préférée sort au profit de la nouvelle, et l'ordre et les badges se mettent à jour aussitôt.",
    add: "Ajouter aux préférées", remove: "Retirer des préférées",
  },
  id: {
    badge: "⭐ Dipilih & difavoritkan manajemen",
    line: "⭐ Lima penawaran pertama dipilih dan difavoritkan manajemen",
    admin: "Panel admin",
    hint: "Aktifkan ⭐ pada penawaran apa pun untuk memasukkannya ke lima favorit bagiannya, atau nonaktifkan untuk mengeluarkannya. Jika lima sudah penuh, favorit terakhir keluar digantikan yang baru, dan urutan serta lencana bagian langsung diperbarui.",
    add: "Masukkan ke favorit", remove: "Keluarkan dari favorit",
  },
  bn: {
    badge: "⭐ ব্যবস্থাপনার বেছে নেওয়া ও পছন্দের",
    line: "⭐ প্রথম পাঁচটি অফার ব্যবস্থাপনার বেছে নেওয়া ও পছন্দের",
    admin: "অ্যাডমিন প্যানেল",
    hint: "যেকোনো অফারকে তার বিভাগের পছন্দের পাঁচটিতে ঢোকাতে ⭐ চালু করুন, বা বের করতে বন্ধ করুন। পাঁচটি পূর্ণ থাকলে শেষ পছন্দেরটি বের হয়ে নতুনটি তার জায়গা নেবে, আর বিভাগের ক্রম ও ব্যাজ সঙ্গে সঙ্গে হালনাগাদ হবে।",
    add: "পছন্দের তালিকায় ঢোকান", remove: "পছন্দের তালিকা থেকে বের করুন",
  },
  tr: {
    badge: "⭐ Yönetimin seçtiği ve favorisi",
    line: "⭐ İlk beş teklif yönetimin seçtiği ve favorisidir",
    admin: "Yönetim paneli",
    hint: "Bir teklifi bölümünün favori beşine almak için ⭐ işaretini açın, çıkarmak için kapatın. Beş doluysa son favori çıkıp yenisi yerine geçer; bölüm sırası ve rozetler hemen güncellenir.",
    add: "Favorilere al", remove: "Favorilerden çıkar",
  },
  fa: {
    badge: "⭐ منتخب و محبوب مدیریت",
    line: "⭐ پنج پیشنهاد اول منتخب و محبوب مدیریت است",
    admin: "پنل مدیریت",
    hint: "⭐ هر پیشنهاد را روشن کنید تا وارد پنج محبوب بخشش شود، یا خاموش کنید تا از آن خارج شود. اگر پنج‌تا پر باشد، آخرین محبوب خارج می‌شود و پیشنهاد جدید جایش را می‌گیرد و ترتیب و نشان‌های بخش فوراً به‌روز می‌شود.",
    add: "وارد کردن به محبوب‌ها", remove: "خارج کردن از محبوب‌ها",
  },
  sw: {
    badge: "⭐ Imechaguliwa na kupendwa na uongozi",
    line: "⭐ Ofa tano za kwanza zimechaguliwa na kupendwa na uongozi",
    admin: "Paneli ya usimamizi",
    hint: "Washa ⭐ kwa ofa yoyote ili iingie tano vipendwa za sehemu yake, au izime ili itoke. Tano zikiwa zimejaa, kipendwa cha mwisho hutoka na kipya huchukua nafasi yake, na mpangilio na beji za sehemu husasishwa mara moja.",
    add: "Ingiza kwenye vipendwa", remove: "Toa kwenye vipendwa",
  },
};

/* ---------- الأقسام والعروض ---------- */

interface Offer {
  id: string;
  section: SectionId;
  nights: number;
  priceBefore: number;
  priceAfter: number;
  perNight: boolean;
  unit: keyof Dict["units"];
  count: keyof Dict["counts"];
  isDefault?: boolean;
  /* نص العرض الإضافي باللغة الحالية — يُبنى من القاموس فيُترجم تلقائيًا */
  extra?: {
    title: (t: Dict) => string;
    place: (t: Dict) => string;
    room: (t: Dict) => string;
    includes: (t: Dict) => string[];
  };
}

const SECTION_META: { id: SectionId; color: string; soft: string; icon: typeof Building2 }[] = [
  { id: "hotels", color: "var(--sec-hotels)", soft: "var(--sec-hotels-soft)", icon: Building2 },
  { id: "madinah", color: "var(--sec-madinah)", soft: "var(--sec-madinah-soft)", icon: Bus },
  { id: "umrah", color: "var(--sec-umrah)", soft: "var(--sec-umrah-soft)", icon: MoonStar },
  { id: "proxy", color: "var(--sec-proxy)", soft: "var(--sec-proxy-soft)", icon: ScrollText },
];

/* ألوان الصفحة المعتمدة — مرجع ثابت للمطور، يظهر في لوحة أسفل الصفحة قبل الذيل */
const PALETTE: { name: string; code: string }[] = [
  { name: "الأخضر الرئيسي", code: "#084C35" },
  { name: "الذهبي", code: "#E7C35A" },
  { name: "الداكن", code: "#12221D" },
  { name: "خلفية الصفحة", code: "#F7F5EF" },
  { name: "خلفية البطاقات", code: "#FFFFFF" },
  { name: "نص أساسي", code: "#1F2937" },
  { name: "نص ثانوي", code: "#6B7280" },
  { name: "حدود", code: "#E5E0D3" },
  { name: "العمائر والفنادق", code: "#1E3A5F" },
  { name: "زيارة المدينة المنورة من مكة", code: "#B45309" },
  { name: "العمرة من المدينة", code: "#0F766E" },
  { name: "العمرة بالإنابة", code: "#6D28D9" },
  { name: "واتساب", code: "#25D366" },
  { name: "نجاح وتأكيد الحجز", code: "#15803D" },
  { name: "تنبيه حقل ناقص إجباري", code: "#DC2626" },
];

/* ---------- العروض الإضافية: تُبنى من نصوص القاموس نفسها فتُترجم تلقائيًا ---------- */

type RoomKey = "quint" | "quad" | "triple" | "double";

const hotelExtra = (id: string, room: RoomKey | "private", placeIdx: 0 | 1, before: number, after: number): Offer => {
  const isPrivate = room === "private";
  const rk = room as RoomKey;
  return {
    id, section: "hotels", nights: 1, priceBefore: before, priceAfter: after, perNight: true,
    unit: isPrivate ? "roomNight" : "bedNight", count: isPrivate ? "rooms" : "beds",
    extra: {
      title: (t) => isPrivate
        ? `${t.privateTitle} — ${t.hotelShort[placeIdx]}`
        : `${t.hotelBedTitle(t.roomNames[rk])} — ${t.hotelShort[placeIdx]}`,
      place: (t) => (placeIdx === 0 ? t.places.quintPlace : t.places.darIman),
      room: (t) => (isPrivate ? t.roomsBeds.private : t.roomsBeds[rk]),
      includes: (t) => (isPrivate
        ? [t.inc.wholeRoom, t.inc.pricePerRoom]
        : [t.inc.bedInRoom(t.roomNames[rk]), t.inc.pricePerBed]),
    },
  };
};

const madinahExtra = (n: number, before: number, after: number): Offer => ({
  id: `offer-madinah-x${n}`, section: "madinah", nights: n, priceBefore: before, priceAfter: after,
  perNight: false, unit: "personProgram", count: "seats",
  extra: {
    title: (t) => t.madinahTitle(t.nightsLabel(n)),
    place: (t) => t.places.madinahRoute,
    room: (t) => t.roomTypes.sharedMadinah,
    includes: (t) => [t.inc.transportMadinah, t.inc.stayProphet(t.nightsLabel(n)), t.inc.rawdah],
  },
});

const umrahExtra = (n: number, before: number, after: number): Offer => ({
  id: `offer-umrah-x${n}`, section: "umrah", nights: n, priceBefore: before, priceAfter: after,
  perNight: false, unit: "personPackage", count: "seats",
  extra: {
    title: (t) => t.umrahTitle(t.nightsLabel(n)),
    place: (t) => t.places.umrahRoute,
    room: (t) => t.roomTypes.sharedMakkah,
    includes: (t) => [t.inc.umrahStay(t.nightsLabel(n)), t.inc.transportStay(t.nightsLabel(n))],
  },
});

const proxyExtra = (i: number, before: number, after: number, unit: "umrahPackage" | "packageFull", count: "umrahs" | "packages"): Offer => ({
  id: `offer-proxy-x${i}`, section: "proxy", nights: 1, priceBefore: before, priceAfter: after,
  perNight: false, unit, count,
  extra: {
    title: (t) => t.proxyExtraTitles[i],
    place: (t) => [t.places.proxyDead, t.places.proxyUnable, t.places.proxyParents, t.places.proxyOwner][i % 4],
    room: (t) => t.proxyRooms[i % 5],
    includes: (t) => t.proxyInc[i % 5],
  },
});

const OFFERS: Offer[] = [
  { id: "offer-hotel-quint", section: "hotels", nights: 1, priceBefore: 100, priceAfter: 75, perNight: true, unit: "bedNight", count: "beds" },
  { id: "offer-hotel-quad", section: "hotels", nights: 1, priceBefore: 120, priceAfter: 90, perNight: true, unit: "bedNight", count: "beds", isDefault: true },
  { id: "offer-hotel-triple", section: "hotels", nights: 1, priceBefore: 150, priceAfter: 117, perNight: true, unit: "bedNight", count: "beds" },
  { id: "offer-hotel-double", section: "hotels", nights: 1, priceBefore: 180, priceAfter: 135, perNight: true, unit: "bedNight", count: "beds" },
  { id: "offer-hotel-private", section: "hotels", nights: 1, priceBefore: 400, priceAfter: 320, perNight: true, unit: "roomNight", count: "rooms" },
  { id: "offer-madinah-0", section: "madinah", nights: 0, priceBefore: 230, priceAfter: 180, perNight: false, unit: "personProgram", count: "seats" },
  { id: "offer-madinah-1", section: "madinah", nights: 1, priceBefore: 320, priceAfter: 250, perNight: false, unit: "personProgram", count: "seats", isDefault: true },
  { id: "offer-madinah-2", section: "madinah", nights: 2, priceBefore: 540, priceAfter: 420, perNight: false, unit: "personProgram", count: "seats" },
  { id: "offer-madinah-3", section: "madinah", nights: 3, priceBefore: 750, priceAfter: 590, perNight: false, unit: "personProgram", count: "seats" },
  { id: "offer-madinah-4", section: "madinah", nights: 4, priceBefore: 950, priceAfter: 760, perNight: false, unit: "personProgram", count: "seats" },
  { id: "offer-umrah-1", section: "umrah", nights: 1, priceBefore: 380, priceAfter: 300, perNight: false, unit: "personPackage", count: "seats" },
  { id: "offer-umrah-2", section: "umrah", nights: 2, priceBefore: 600, priceAfter: 480, perNight: false, unit: "personPackage", count: "seats" },
  { id: "offer-umrah-3", section: "umrah", nights: 3, priceBefore: 820, priceAfter: 650, perNight: false, unit: "personPackage", count: "seats" },
  { id: "offer-umrah-4", section: "umrah", nights: 4, priceBefore: 1030, priceAfter: 820, perNight: false, unit: "personPackage", count: "seats" },
  { id: "offer-umrah-5", section: "umrah", nights: 5, priceBefore: 1240, priceAfter: 990, perNight: false, unit: "personPackage", count: "seats" },
  { id: "offer-proxy-1", section: "proxy", nights: 1, priceBefore: 450, priceAfter: 350, perNight: false, unit: "umrahPackage", count: "umrahs" },
  { id: "offer-proxy-2", section: "proxy", nights: 1, priceBefore: 450, priceAfter: 350, perNight: false, unit: "umrahPackage", count: "umrahs" },
  { id: "offer-proxy-3", section: "proxy", nights: 1, priceBefore: 850, priceAfter: 650, perNight: false, unit: "packageFull", count: "packages" },
  { id: "offer-proxy-4", section: "proxy", nights: 1, priceBefore: 580, priceAfter: 450, perNight: false, unit: "umrahPackage", count: "umrahs" },
  { id: "offer-proxy-5", section: "proxy", nights: 1, priceBefore: 950, priceAfter: 750, perNight: false, unit: "umrahPackage", count: "umrahs" },
  /* العروض الإضافية العشرة لكل قسم — تظهر عند الضغط على «المزيد من العروض» */
  hotelExtra("offer-hotel-x1", "quint", 0, 95, 70),
  hotelExtra("offer-hotel-x2", "quad", 0, 115, 85),
  hotelExtra("offer-hotel-x3", "triple", 0, 145, 110),
  hotelExtra("offer-hotel-x4", "double", 0, 175, 130),
  hotelExtra("offer-hotel-x5", "private", 0, 380, 300),
  hotelExtra("offer-hotel-x6", "quint", 1, 105, 80),
  hotelExtra("offer-hotel-x7", "quad", 1, 125, 95),
  hotelExtra("offer-hotel-x8", "triple", 1, 155, 120),
  hotelExtra("offer-hotel-x9", "double", 1, 185, 140),
  hotelExtra("offer-hotel-x10", "private", 1, 420, 340),
  madinahExtra(5, 1160, 930), madinahExtra(6, 1380, 1100), madinahExtra(7, 1600, 1270),
  madinahExtra(8, 1820, 1440), madinahExtra(9, 2040, 1610), madinahExtra(10, 2260, 1780),
  madinahExtra(11, 2480, 1950), madinahExtra(12, 2700, 2120), madinahExtra(13, 2920, 2290),
  madinahExtra(14, 3140, 2460),
  umrahExtra(6, 1450, 1160), umrahExtra(7, 1670, 1330), umrahExtra(8, 1890, 1500),
  umrahExtra(9, 2110, 1670), umrahExtra(10, 2330, 1840), umrahExtra(11, 2550, 2010),
  umrahExtra(12, 2770, 2180), umrahExtra(13, 2990, 2350), umrahExtra(14, 3210, 2520),
  umrahExtra(15, 3430, 2690),
  proxyExtra(0, 480, 380, "umrahPackage", "umrahs"), proxyExtra(1, 480, 380, "umrahPackage", "umrahs"),
  proxyExtra(2, 900, 700, "packageFull", "packages"), proxyExtra(3, 620, 480, "umrahPackage", "umrahs"),
  proxyExtra(4, 1020, 800, "umrahPackage", "umrahs"), proxyExtra(5, 520, 420, "umrahPackage", "umrahs"),
  proxyExtra(6, 520, 420, "umrahPackage", "umrahs"), proxyExtra(7, 980, 780, "packageFull", "packages"),
  proxyExtra(8, 1100, 880, "umrahPackage", "umrahs"), proxyExtra(9, 1100, 880, "umrahPackage", "umrahs"),
];

const DEFAULTS: Record<SectionId, string> = {
  hotels: "offer-hotel-quad",
  madinah: "offer-madinah-1",
  umrah: "offer-umrah-1",
  proxy: "offer-proxy-1",
};

/* الخمسة المفضلة افتراضيًا هي أول خمسة عروض في كل قسم، والإدارة تبدّلها من لوحتها */
const defaultFavMap = (): Record<SectionId, string[]> => ({
  hotels: OFFERS.filter((o) => o.section === "hotels").slice(0, 5).map((o) => o.id),
  madinah: OFFERS.filter((o) => o.section === "madinah").slice(0, 5).map((o) => o.id),
  umrah: OFFERS.filter((o) => o.section === "umrah").slice(0, 5).map((o) => o.id),
  proxy: OFFERS.filter((o) => o.section === "proxy").slice(0, 5).map((o) => o.id),
});

/* ترتيب القسم: المفضلة أولًا بترتيبها، ثم بقية العروض بترتيبها الأصلي */
function orderedOffers(section: SectionId, favMap: Record<SectionId, string[]>): Offer[] {
  const all = OFFERS.filter((o) => o.section === section);
  const favs = favMap[section]
    .map((id) => all.find((o) => o.id === id))
    .filter((o): o is Offer => !!o);
  return [...favs, ...all.filter((o) => !favMap[section].includes(o.id))];
}

/* نص العرض باللغة الحالية */
const proxyIdx = (o: Offer) => Number(o.id.slice(-1)) - 1;

function titleOf(o: Offer, t: Dict): string {
  if (o.extra) return o.extra.title(t);
  switch (o.id) {
    case "offer-hotel-quint": return t.hotelBedTitle(t.roomNames.quint);
    case "offer-hotel-quad": return t.hotelBedTitle(t.roomNames.quad);
    case "offer-hotel-triple": return `${t.hotelBedTitle(t.roomNames.triple)} (+30%)`;
    case "offer-hotel-double": return `${t.hotelBedTitle(t.roomNames.double)} (+50%)`;
    case "offer-hotel-private": return t.privateTitle;
    case "offer-madinah-0": return t.madinahNoStayTitle;
    default:
      if (o.section === "madinah") return t.madinahTitle(t.nightsLabel(o.nights));
      if (o.section === "umrah") return t.umrahTitle(t.nightsLabel(o.nights));
      return t.proxyTitles[proxyIdx(o)];
  }
}

function placeOf(o: Offer, t: Dict): string {
  if (o.extra) return o.extra.place(t);
  if (o.id === "offer-hotel-quint") return t.places.quintPlace;
  if (o.section === "hotels") return t.places.darIman;
  if (o.section === "madinah") return t.places.madinahRoute;
  if (o.section === "umrah") return t.places.umrahRoute;
  return [t.places.proxyDead, t.places.proxyUnable, t.places.proxyParents, t.places.proxyOwner, t.places.proxyOwner][proxyIdx(o)];
}

function roomOf(o: Offer, t: Dict): string {
  if (o.extra) return o.extra.room(t);
  switch (o.id) {
    case "offer-hotel-quint": return t.roomsBeds.quint;
    case "offer-hotel-quad": return t.roomsBeds.quad;
    case "offer-hotel-triple": return t.roomsBeds.triple;
    case "offer-hotel-double": return t.roomsBeds.double;
    case "offer-hotel-private": return t.roomsBeds.private;
    case "offer-madinah-0": return t.roomTypes.noStay;
    default:
      if (o.section === "madinah") return t.roomTypes.sharedMadinah;
      if (o.section === "umrah") return t.roomTypes.sharedMakkah;
      return t.proxyRooms[proxyIdx(o)];
  }
}

function includesOf(o: Offer, t: Dict): string[] {
  if (o.extra) return o.extra.includes(t);
  switch (o.id) {
    case "offer-hotel-quint": return [t.inc.bedInRoom(t.roomNames.quint), t.inc.pricePerBed];
    case "offer-hotel-quad": return [t.inc.bedInRoom(t.roomNames.quad), t.inc.pricePerBed];
    case "offer-hotel-triple": return [t.inc.bedInRoom(t.roomNames.triple), t.inc.priceQuadPlus(30)];
    case "offer-hotel-double": return [t.inc.bedInRoom(t.roomNames.double), t.inc.priceQuadPlus(50)];
    case "offer-hotel-private": return [t.inc.wholeRoom, t.inc.pricePerRoom];
    case "offer-madinah-0": return [t.inc.transportSameDay, t.inc.rawdah, t.inc.noStayReturn];
    default:
      if (o.section === "madinah")
        return [t.inc.transportMadinah, t.inc.stayProphet(t.nightsLabel(o.nights)), t.inc.rawdah];
      if (o.section === "umrah")
        return [t.inc.umrahStay(t.nightsLabel(o.nights)), t.inc.transportStay(t.nightsLabel(o.nights))];
      return t.proxyInc[proxyIdx(o)];
  }
}

const validOf = (o: Offer, t: Dict) =>
  o.section === "hotels" || o.section === "proxy" ? t.valid.untilDate : t.valid.untilSeats;



/* ---------- أكواد الدول لرقم الواتساب: السعودية أولًا وديفولت، ثم بالترتيب المطلوب، ثم بقية الدول ----------
   [رمز الدولة ISO لاسمها باللغة المختارة، كود الاتصال، أقل أرقام محلية، أكثرها، النموذج الإرشادي] */

interface Country { iso: string; dial: string; min: number; max: number; placeholder: string }

const COUNTRIES: Country[] = ([
  ["SA", "+966", 9, 9, "5xxxxxxxx"], ["EG", "+20", 10, 10, "1xxxxxxxxx"],
  ["JO", "+962", 9, 9, "7xxxxxxxx"], ["AE", "+971", 9, 9, "5xxxxxxxx"],
  ["KW", "+965", 8, 8, "9xxxxxxx"], ["QA", "+974", 8, 8, "3xxxxxxx"],
  ["BH", "+973", 8, 8, "3xxxxxxx"], ["OM", "+968", 8, 8, "9xxxxxxx"],
  ["YE", "+967", 9, 9, "7xxxxxxxx"], ["IQ", "+964", 10, 10, "7xxxxxxxxx"],
  ["SY", "+963", 9, 9, "9xxxxxxxx"], ["LB", "+961", 7, 8, "7xxxxxxx"],
  ["PS", "+970", 9, 9, "5xxxxxxxx"], ["MA", "+212", 9, 9, "6xxxxxxxx"],
  ["DZ", "+213", 9, 9, "5xxxxxxxx"], ["TN", "+216", 8, 8, "2xxxxxxx"],
  ["LY", "+218", 9, 9, "9xxxxxxxx"], ["SD", "+249", 9, 9, "9xxxxxxxx"],
  ["TR", "+90", 10, 10, "5xxxxxxxxx"], ["PK", "+92", 10, 10, "3xxxxxxxxx"],
  ["IN", "+91", 10, 10, "98xxxxxxxx"], ["BD", "+880", 10, 10, "1xxxxxxxxx"],
  ["ID", "+62", 9, 12, "8xxxxxxxxxx"], ["MY", "+60", 9, 10, "1xxxxxxxx"],
  ["NG", "+234", 10, 10, "8xxxxxxxxx"], ["ET", "+251", 9, 9, "9xxxxxxxx"],
  ["KE", "+254", 9, 9, "7xxxxxxxx"], ["TZ", "+255", 9, 9, "7xxxxxxxx"],
  ["FR", "+33", 9, 9, "6xxxxxxxx"], ["GB", "+44", 10, 10, "7xxxxxxxxx"],
  ["US", "+1", 10, 10, "xxxxxxxxxx"],
  /* بقية الدول */
  ["AF", "+93", 9, 9], ["AL", "+355", 9, 9], ["AO", "+244", 9, 9], ["AR", "+54", 10, 10],
  ["AM", "+374", 8, 8], ["AU", "+61", 9, 9], ["AT", "+43", 9, 11], ["AZ", "+994", 9, 9],
  ["BE", "+32", 9, 9], ["BJ", "+229", 8, 10], ["BT", "+975", 8, 8], ["BO", "+591", 8, 8],
  ["BA", "+387", 8, 9], ["BR", "+55", 10, 11], ["BN", "+673", 7, 7], ["BG", "+359", 9, 9],
  ["BF", "+226", 8, 8], ["KH", "+855", 8, 9], ["CM", "+237", 9, 9], ["CA", "+1", 10, 10],
  ["TD", "+235", 8, 8], ["CL", "+56", 9, 9], ["CN", "+86", 11, 11], ["CO", "+57", 10, 10],
  ["KM", "+269", 7, 7], ["CG", "+242", 9, 9], ["CD", "+243", 9, 9], ["CR", "+506", 8, 8],
  ["CI", "+225", 10, 10], ["HR", "+385", 9, 9], ["CU", "+53", 8, 8], ["CY", "+357", 8, 8],
  ["CZ", "+420", 9, 9], ["DK", "+45", 8, 8], ["DJ", "+253", 8, 8], ["DO", "+1", 10, 10],
  ["EC", "+593", 9, 9], ["SV", "+503", 8, 8], ["GQ", "+240", 9, 9], ["ER", "+291", 7, 7],
  ["EE", "+372", 7, 8], ["FJ", "+679", 7, 7], ["FI", "+358", 9, 10], ["GA", "+241", 8, 8],
  ["GM", "+220", 7, 7], ["GE", "+995", 9, 9], ["DE", "+49", 10, 11], ["GH", "+233", 9, 9],
  ["GR", "+30", 10, 10], ["GT", "+502", 8, 8], ["GN", "+224", 9, 9], ["GW", "+245", 9, 9],
  ["HT", "+509", 8, 8], ["HN", "+504", 8, 8], ["HK", "+852", 8, 8], ["HU", "+36", 9, 9],
  ["IS", "+354", 7, 7], ["IR", "+98", 10, 10], ["IE", "+353", 9, 9], ["IT", "+39", 9, 10],
  ["JM", "+1", 10, 10], ["JP", "+81", 10, 10], ["KZ", "+7", 10, 10], ["KG", "+996", 9, 9],
  ["LA", "+856", 8, 10], ["LV", "+371", 8, 8], ["LR", "+231", 8, 9], ["LT", "+370", 8, 8],
  ["LU", "+352", 9, 9], ["MO", "+853", 8, 8], ["MG", "+261", 9, 9], ["MW", "+265", 9, 9],
  ["MV", "+960", 7, 7], ["ML", "+223", 8, 8], ["MT", "+356", 8, 8], ["MR", "+222", 8, 8],
  ["MU", "+230", 8, 8], ["MX", "+52", 10, 10], ["MD", "+373", 8, 8], ["MN", "+976", 8, 8],
  ["ME", "+382", 8, 8], ["MZ", "+258", 9, 9], ["MM", "+95", 9, 10], ["NP", "+977", 10, 10],
  ["NL", "+31", 9, 9], ["NZ", "+64", 8, 10], ["NI", "+505", 8, 8], ["NE", "+227", 8, 8],
  ["MK", "+389", 8, 8], ["NO", "+47", 8, 8], ["PA", "+507", 8, 8], ["PG", "+675", 8, 8],
  ["PY", "+595", 9, 9], ["PE", "+51", 9, 9], ["PH", "+63", 10, 10], ["PL", "+48", 9, 9],
  ["PT", "+351", 9, 9], ["RO", "+40", 9, 9], ["RU", "+7", 10, 10], ["RW", "+250", 9, 9],
  ["SN", "+221", 9, 9], ["RS", "+381", 9, 9], ["SL", "+232", 8, 8], ["SG", "+65", 8, 8],
  ["SK", "+421", 9, 9], ["SI", "+386", 8, 8], ["SB", "+677", 7, 7], ["SO", "+252", 8, 9],
  ["ZA", "+27", 9, 9], ["KR", "+82", 10, 10], ["ES", "+34", 9, 9], ["LK", "+94", 9, 9],
  ["SE", "+46", 9, 9], ["CH", "+41", 9, 9], ["TW", "+886", 9, 9], ["TJ", "+992", 9, 9],
  ["TH", "+66", 9, 9], ["TG", "+228", 8, 8], ["TM", "+993", 8, 8], ["UG", "+256", 9, 9],
  ["UA", "+380", 9, 9], ["UY", "+598", 9, 9], ["UZ", "+998", 9, 9], ["VE", "+58", 10, 10],
  ["VN", "+84", 9, 9], ["ZM", "+260", 9, 9], ["ZW", "+263", 9, 9],
] as [string, string, number, number, string?][]).map(([iso, dial, min, max, placeholder]) => ({
  iso, dial, min, max, placeholder: placeholder ?? "x".repeat(min),
}));

/* أرقام إنجليزية دائمًا: تحويل العربية والمشرقية، وحذف ما ليس رقمًا */
const toEnglishDigits = (s: string) =>
  s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660))
   .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0));

/* الرقم المحلي النظيف: بدون كود الدولة إن لُصق كاملًا، وبدون صفر البداية */
function localDigits(raw: string, c: Country): string {
  let d = toEnglishDigits(raw).replace(/\D/g, "");
  const dialDigits = c.dial.slice(1);
  if (d.startsWith(dialDigits) && d.length > c.max) {
    const rest = d.slice(dialDigits.length).replace(/^0+/, "");
    if (rest.length >= c.min && rest.length <= c.max) d = rest;
  }
  return d.replace(/^0+/, "");
}

/* ---------- التواريخ: ميلادي + هجري أم القرى ---------- */

const DAY = 86400000;
/* التقويم 45 يومًا يبدأ من اليوم نفسه لا من تاريخ ثابت، فلا يتقادم مع مرور الوقت */
const todayUTC = () => {
  const n = new Date();
  return Date.UTC(n.getFullYear(), n.getMonth(), n.getDate());
};
const CAL_START = todayUTC();
const CAL_DAYS = Array.from({ length: 45 }, (_, i) => new Date(CAL_START + i * DAY));
const iso = (d: Date) => d.toISOString().slice(0, 10);

function makeFormatters(locale: string, lang: Lang) {
  const hijriSuffix = lang === "ar" || lang === "fa" ? "هـ" : lang === "ur" ? "ھ" : "AH";
  const gregFmt = new Intl.DateTimeFormat(`${locale}-u-ca-gregory-nu-latn`, {
    weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
  });
  const gregShort = new Intl.DateTimeFormat(`${locale}-u-ca-gregory-nu-latn`, {
    day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
  });
  const hijriFmt = new Intl.DateTimeFormat(`${locale}-u-ca-islamic-umalqura-nu-latn`, {
    day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
  });
  return {
    greg: (d: Date) => gregFmt.format(d),
    gregShort: (d: Date) => gregShort.format(d),
    hijri: (d: Date) => `${hijriFmt.format(d)} ${hijriSuffix}`,
  };
}

/* ---------- الحجوزات المحفوظة ---------- */

interface Booking {
  section: string;
  offerTitle: string;
  place: string;
  roomType: string;
  entryDate: string;
  entryHijri: string;
  checkoutDate: string;
  nights: number;
  count: number;
  countLabel: string;
  unitPrice: number;
  total: number;
  firstName: string;
  idNumber: string;
  whatsapp: string;
  nationality: string;
  gender: string;
}
interface SavedBooking { id: string; value: Booking; created_at: string }

async function api(action: string, args: Record<string, unknown>) {
  const res = await fetch("actions", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action, args }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body?.error) {
    throw new Error(typeof body?.error === "string" ? body.error : "error");
  }
  return body.data;
}

/* ---------- مساحة قسم واحد: عنوانه ووصفه وعروضه الخمسة ---------- */

interface PanelProps {
  t: Dict;
  lang: Lang;
  metaIndex: number;
  selectedOfferId: string;
  favIds: string[];
  onChooseOffer: (o: Offer) => void;
  onRecallOffer: (o: Offer) => void;
  highlighted?: boolean;
}

function SectionPanel(p: PanelProps) {
  const { t } = p;
  const meta = SECTION_META[p.metaIndex];
  const Icon = meta.icon;
  const TypeIcon = meta.id === "proxy" ? ScrollText : BedDouble;
  const fav = FAV_MSG[p.lang];
  const offers = orderedOffers(meta.id, { hotels: [], madinah: [], umrah: [], proxy: [], [meta.id]: p.favIds });
  /* كل قسم مستقل: التوسيع يعرض 15 عرضًا، والطي يرجع إلى 5 */
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? offers : offers.slice(0, 5);
  const label = t.sections[p.metaIndex];

  return (
    <section
      id={`section-${meta.id}`}
      aria-label={label}
      className="flex flex-col overflow-x-clip rounded-3xl border-[3px] bg-white shadow-sm transition-shadow duration-300"
      style={{
        borderColor: meta.color,
        boxShadow: p.highlighted ? "0 0 0 6px var(--gold), 0 14px 36px rgba(0,0,0,.20)" : undefined,
      }}
    >
      <div className="px-4 py-4 text-white sm:px-5" style={{ background: meta.color }}>
        <p className="text-sm font-bold text-white/80">{t.orders[p.metaIndex]}</p>
        <h2 className="mt-1 flex items-start gap-2 text-2xl font-extrabold leading-snug sm:text-[28px]">
          <Icon size={30} className="mt-1 shrink-0" aria-hidden />
          <span className="[overflow-wrap:anywhere]">{label}</span>
        </h2>
        <p className="mt-1.5 text-[15px] font-extrabold leading-snug text-[var(--gold)] [overflow-wrap:anywhere]">
          {fav.line}
        </p>
        <p className="mt-2 text-base leading-relaxed text-white/90">{t.sectionDesc[p.metaIndex]}</p>
      </div>

      <div className="flex flex-1 flex-col px-4 py-4 sm:px-5">
        <h3 className="flex items-center gap-2 text-xl font-extrabold" style={{ color: meta.color }}>
          <BadgePercent size={24} aria-hidden /> {t.offersOf(label)}
        </h3>
        <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((o, i) => {
            const selected = o.id === p.selectedOfferId;
            const isFav = p.favIds.includes(o.id);
            const discount = Math.round((1 - o.priceAfter / o.priceBefore) * 100);
            return (
              <article
                key={o.id}
                onClick={(e) => {
                  if ((e.target as HTMLElement).closest("a,button")) return;
                  if (selected) p.onRecallOffer(o);
                  else p.onChooseOffer(o);
                }}
                className={`flex cursor-pointer flex-col rounded-2xl border-2 p-3.5 ${selected || isFav ? "" : "border-[var(--line)]"}`}
                style={
                  selected
                    ? { borderColor: meta.color, background: meta.soft, boxShadow: isFav ? "0 0 0 3px var(--gold), 0 8px 20px rgba(0,0,0,.14)" : `0 0 0 3px ${meta.color}, 0 8px 20px rgba(0,0,0,.14)` }
                    : isFav
                      ? { borderColor: "var(--gold)", background: "var(--gold-soft)", boxShadow: "0 0 0 1px var(--gold), 0 4px 14px rgba(231,195,90,.35)" }
                      : undefined
                }
              >
                {isFav && (
                  <p className="mb-2.5 rounded-full bg-[var(--gold)] px-3 py-1.5 text-center text-[15px] font-extrabold leading-snug text-[var(--dark)] [overflow-wrap:anywhere]">
                    {fav.badge}
                  </p>
                )}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2">
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-lg font-extrabold text-white"
                      style={{ background: meta.color }}
                    >
                      {i + 1}
                    </span>
                    <h4 className="text-[17px] font-extrabold leading-snug [overflow-wrap:anywhere]">{titleOf(o, t)}</h4>
                  </div>
                  <span className="flex shrink-0 flex-col items-end gap-1">
                    <span className="rounded-full px-2.5 py-1 text-sm font-extrabold text-white" style={{ background: meta.color }}>
                      {t.discount(discount)}
                    </span>
                    {o.isDefault && (
                      <span className="rounded-full bg-[var(--gold)] px-2.5 py-1 text-sm font-extrabold text-[var(--dark)]">
                        {t.def}
                      </span>
                    )}
                  </span>
                </div>
                <p className="mt-1.5 flex items-center gap-1.5 text-[15px] font-bold" style={{ color: meta.color }}>
                  <Icon size={17} className="shrink-0" aria-hidden />
                  <span className="[overflow-wrap:anywhere]">{placeOf(o, t)}</span>
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-[15px]">
                  <TypeIcon size={17} className="shrink-0" aria-hidden />
                  <span className="[overflow-wrap:anywhere]">{roomOf(o, t)}</span>
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-[15px]">
                  <MoonStar size={17} className="shrink-0" aria-hidden />
                  {t.nightsLabel(o.nights)}
                  {meta.id === "hotels" ? t.hotelsNote : ""}
                </p>
                <ul className="mt-1.5 space-y-1 text-sm text-[var(--muted)]">
                  {includesOf(o, t).map((d) => (
                    <li key={d} className="flex gap-1.5">
                      <Check size={16} className="mt-0.5 shrink-0" style={{ color: meta.color }} aria-hidden />
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-3 rounded-xl px-3 py-2 text-center" style={{ background: meta.soft }}>
                  <span className="block text-sm font-bold text-[var(--muted)]">
                    {t.beforeOffer}: <s>{o.priceBefore} {t.currency}</s>
                  </span>
                  <span className="text-3xl font-extrabold" style={{ color: meta.color }}>{o.priceAfter}</span>
                  <span className="ms-1 text-[15px] font-bold"> {t.units[o.unit]}</span>
                </div>
                <p className="mt-2 flex items-center gap-1.5 text-sm font-bold">
                  <Clock3 size={16} className="shrink-0" style={{ color: meta.color }} aria-hidden />
                  <span>{validOf(o, t)}</span>
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => (selected ? p.onRecallOffer(o) : p.onChooseOffer(o))}
                    aria-pressed={selected}
                    className="flex min-h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl text-base font-extrabold text-white active:opacity-85"
                    style={{ background: selected ? "var(--green)" : meta.color }}
                  >
                    {selected ? <><Check size={20} aria-hidden /> {t.chosenBtn}</> : t.chooseThis}
                  </button>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent([
                      `${t.sectionWord}: ${label}`,
                      `${t.chooseOffer}: ${titleOf(o, t)}`,
                      `${t.priceWord}: ${o.priceAfter} ${t.units[o.unit]}`,
                      `${t.inquiries}: 0535886495`,
                    ].join("\n"))}`}
                    target="_blank"
                    rel="noopener"
                    className="flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--whatsapp)] px-4 text-base font-extrabold text-[var(--dark)] active:opacity-85"
                  >
                    <MessageCircle size={22} aria-hidden />
                    {t.whatsapp}
                  </a>
                </div>
              </article>
            );
          })}
        </div>
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((e) => !e)}
          className="mt-4 flex min-h-14 w-full items-center justify-center gap-2 rounded-xl text-lg font-extrabold text-white active:opacity-85"
          style={{ background: meta.color }}
        >
          {expanded ? t.lessOffers : t.moreOffers}
          <ChevronDown size={22} className={expanded ? "rotate-180 transition" : "transition"} aria-hidden />
        </button>
      </div>
    </section>
  );
}

/* ---------- الصفحة ---------- */

export default function App() {
  const [lang, setLangState] = useState<Lang>(detectLang);
  const langMeta = LANGS.find((l) => l.code === lang)!;
  const t = I18N[lang];
  const fmt = useMemo(() => makeFormatters(langMeta.locale, lang), [langMeta.locale, lang]);
  /* أسماء الدول في قائمة أكواد الاتصال باللغة المختارة */
  const regionNames = useMemo(() => {
    try { return new Intl.DisplayNames([langMeta.locale], { type: "region" }); }
    catch { return null; }
  }, [langMeta.locale]);
  const countryName = (iso: string) => {
    try { return regionNames?.of(iso) ?? iso; } catch { return iso; }
  };

  const [section, setSection] = useState<SectionId>("madinah");
  const [chosen, setChosen] = useState<Record<SectionId, string>>({ ...DEFAULTS });

  const [entry, setEntry] = useState<Date>(CAL_DAYS[0]);
  const [calOpen, setCalOpen] = useState(true);
  /* حالة كل يوم في التقويم: تُقرأ من البيانات إن وُجدت، وما لا بيانات له يبقى متاحًا */
  const [dayStates, setDayStates] = useState<Record<string, "booked" | "off">>({});
  const [nights, setNights] = useState(1);
  const [count, setCount] = useState(1);

  const [idNumber, setIdNumber] = useState("");
  const [firstName, setFirstName] = useState("");
  const [countryIso, setCountryIso] = useState("SA"); /* الديفولت الكود السعودي +966 */
  const [localNumber, setLocalNumber] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [nationality, setNationality] = useState("");
  const [gender, setGender] = useState("");

  const [errors, setErrors] = useState<string[]>([]);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState("");
  const [lastBooking, setLastBooking] = useState<Booking | null>(null);
  const [lastBookingId, setLastBookingId] = useState("");
  const [showDocStep, setShowDocStep] = useState(false);
  const [bookings, setBookings] = useState<SavedBooking[]>([]);
  const [loadFailed, setLoadFailed] = useState(false);
  const [openFooter, setOpenFooter] = useState<number | null>(null);
  const [flash, setFlash] = useState<SectionId | null>(null);
  const [formFlash, setFormFlash] = useState(false);
  /* تنبيه «هذا العرض الذي اخترته»: يظهر أعلى نموذج الحجز عند اختيار أي عرض، ويختفي تدريجيًا عند بدء كتابة الاسم */
  const [alertState, setAlertState] = useState<"hidden" | "shown" | "fading">("hidden");
  const [alertOfferId, setAlertOfferId] = useState<string | null>(null);
  const alertTimer = useRef<number | null>(null);
  /* الخمسة المفضلة لكل قسم كما حددتها الإدارة، وتُحفظ ليظهر ترتيبها وشاراتها لكل الضيوف */
  const [favMap, setFavMap] = useState<Record<SectionId, string[]>>(defaultFavMap);
  const [favRecordIds, setFavRecordIds] = useState<Record<SectionId, string | null>>({
    hotels: null, madinah: null, umrah: null, proxy: null,
  });
  const [adminOpen, setAdminOpen] = useState(false);
  const [adminBusy, setAdminBusy] = useState("");
  const [adminError, setAdminError] = useState("");

  const formRef = useRef<HTMLDivElement>(null);
  const footerRef = useRef<HTMLElement>(null);
  /* زر الواتساب العائم يُخفى أثناء ظهور نموذج الحجز أو الذيل حتى لا يغطي أزرارهما */
  const [fabHidden, setFabHidden] = useState(false);
  const firstNameRef = useRef<HTMLInputElement>(null);
  const nationalityRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const genderRef = useRef<HTMLDivElement>(null);
  const countRef = useRef<HTMLDivElement>(null);
  const [missing, setMissing] = useState<{ key: string; label: string } | null>(null);
  const flashTimer = useRef<number | null>(null);
  const formFlashTimer = useRef<number | null>(null);
  const idemRef = useRef<{ key: string; sig: string } | null>(null);

  const secIndex = SECTION_META.findIndex((s) => s.id === section);
  const sec = SECTION_META[secIndex];
  const offer = OFFERS.find((o) => o.id === chosen[section])!;
  const alertOffer = OFFERS.find((o) => o.id === alertOfferId) ?? null;
  const alertSec = alertOffer ? SECTION_META.find((s) => s.id === alertOffer.section)! : sec;
  const AlertIcon = alertSec.icon;
  const minNights = offer.nights === 0 ? 0 : 1;
  /* لا نعرض «محجوز» في المفتاح إلا إذا وُجد يوم محجوز فعليًا في البيانات */
  const hasBookedDay = Object.values(dayStates).includes("booked");
  const checkout = useMemo(() => new Date(entry.getTime() + nights * DAY), [entry, nights]);
  const total = offer.perNight ? offer.priceAfter * count * nights : offer.priceAfter * count;
  /* الرقم الكامل يجمع تلقائيًا: كود الدولة + الرقم المحلي بدون صفر البداية */
  const country = COUNTRIES.find((c) => c.iso === countryIso) ?? COUNTRIES[0];
  const localNorm = localDigits(localNumber, country);
  const fullWhatsapp = localNorm ? `${country.dial}${localNorm}` : "";

  useEffect(() => {
    api("records.list", { collection: "bookings", limit: 100 })
      .then((data) => {
        const rows = (data?.records ?? []) as SavedBooking[];
        setBookings(rows.sort((a, b) => (a.created_at < b.created_at ? 1 : -1)));
      })
      .catch(() => setLoadFailed(true));
    api("records.list", { collection: "favorite_offers", limit: 100 })
      .then((data) => {
        const rows = (data?.records ?? []) as {
          id: string; updated_at: string;
          value: { section?: string; offerIds?: unknown };
        }[];
        const next = defaultFavMap();
        const ids: Record<SectionId, string | null> = { hotels: null, madinah: null, umrah: null, proxy: null };
        for (const meta of SECTION_META) {
          const mine = rows
            .filter((r) => r.value?.section === meta.id && Array.isArray(r.value.offerIds))
            .sort((a, b) => (a.updated_at < b.updated_at ? 1 : -1));
          if (mine[0]) {
            ids[meta.id] = mine[0].id;
            next[meta.id] = (mine[0].value.offerIds as unknown[])
              .filter((id): id is string =>
                typeof id === "string" && OFFERS.some((o) => o.id === id && o.section === meta.id))
              .slice(0, 5);
          }
        }
        setFavMap(next);
        setFavRecordIds(ids);
      })
      .catch(() => { /* تبقى الخمسة الافتراضية ظاهرة حتى يتوفر الحفظ */ });
    api("records.list", { collection: "day_status", limit: 200 })
      .then((data) => {
        const rows = (data?.records ?? []) as { value?: { date?: unknown; state?: unknown } }[];
        const next: Record<string, "booked" | "off"> = {};
        for (const r of rows) {
          const date = r.value?.date;
          const state = r.value?.state;
          if (typeof date === "string" && (state === "booked" || state === "off")) next[date] = state;
        }
        setDayStates(next);
      })
      .catch(() => { /* لا بيانات أيام محجوزة: تبقى الأيام متاحة */ });
  }, []);

  /* إخفاء زر الواتساب العائم عندما يظهر نموذج الحجز أو ذيل الصفحة في الشاشة */
  useEffect(() => {
    const targets = [formRef.current, footerRef.current].filter(
      (el): el is HTMLElement => !!el
    );
    if (!("IntersectionObserver" in window) || targets.length === 0) return;
    const visible = new Set<HTMLElement>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const en of entries) {
          if (en.isIntersecting) visible.add(en.target as HTMLElement);
          else visible.delete(en.target as HTMLElement);
        }
        setFabHidden(visible.size > 0);
      },
      { threshold: 0.05 }
    );
    targets.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  function setLang(next: Lang) {
    setLangState(next);
    setErrors([]);
    setPhoneError("");
    setDone("");
    setGender("");
  }

  function pickSection(id: SectionId) {
    setSection(id);
    const o = OFFERS.find((x) => x.id === chosen[id])!;
    setNights(o.nights);
    setDone("");
    setShowDocStep(false);
    setLastBooking(null);
    setLastBookingId("");
  }

  function goToSection(id: SectionId) {
    pickSection(id);
    setFlash(id);
    if (flashTimer.current) window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setFlash(null), 2800);
    document.getElementById(`section-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function pickOffer(o: Offer) {
    setSection(o.section);
    setChosen((c) => ({ ...c, [o.section]: o.id }));
    setNights(o.nights);
    setDone("");
    setShowDocStep(false);
    setLastBooking(null);
    setLastBookingId("");
    /* إظهار تنبيه «هذا العرض الذي اخترته» أعلى النموذج باسم العرض الجديد وسعره */
    if (alertTimer.current) window.clearTimeout(alertTimer.current);
    setAlertOfferId(o.id);
    setAlertState("shown");
  }

  /* استدعاء نموذج الحجز فورًا عند الضغط — في الأقسام الأربعة كلها بنفس الطريقة:
     إبراز النموذج + تركيز فوري على الاسم الأول (يفتح لوحة المفاتيح على الجوال)
     + انتقال مباشر instant إلى الحقل نفسه داخل النموذج (يتجاوز scroll-behavior: smooth
     في CSS فلا يوجد أي تأخير ولا انتظار). كل ذلك داخل حدث الضغط نفسه. */
  function callForm() {
    setFormFlash(true);
    if (formFlashTimer.current) window.clearTimeout(formFlashTimer.current);
    formFlashTimer.current = window.setTimeout(() => setFormFlash(false), 2600);
    const input = firstNameRef.current;
    input?.focus({ preventScroll: true });
    input?.scrollIntoView({ behavior: "instant", block: "center" });
  }

  /* اختيار عرض من أي قسم (الخمسة المفضلة أو الموسعة حتى 15): تحديث القسم والعرض
     والملخص والفاتورة أولًا عبر flushSync حتى تكون محدثة قبل الانتقال، ثم استدعاء النموذج فورًا */
  function chooseOffer(o: Offer) {
    flushSync(() => pickOffer(o));
    callForm();
  }

  /* الضغط مرة أخرى على بطاقة العرض المختار نفسه: يعرضه في النموذج ويستدعي النموذج فورًا بنفس الطريقة */
  function recallOffer(o: Offer) {
    flushSync(() => {
      setSection(o.section);
      setChosen((c) => ({ ...c, [o.section]: o.id }));
      if (alertTimer.current) window.clearTimeout(alertTimer.current);
      setAlertOfferId(o.id);
      setAlertState("shown");
    });
    callForm();
  }

  /* لوحة الإدارة: إدخال عرض في الخمسة المفضلة أو إخراجه منها، ويُحفظ الاختيار قبل إظهاره */
  async function toggleFavorite(o: Offer) {
    if (adminBusy) return;
    const current = favMap[o.section];
    const next = current.includes(o.id)
      ? current.filter((id) => id !== o.id)
      : [...current.slice(0, 4), o.id];
    setAdminBusy(o.id);
    setAdminError("");
    try {
      const value = { section: o.section, offerIds: next };
      const recordId = favRecordIds[o.section];
      const saved = recordId
        ? await api("records.replace", { collection: "favorite_offers", id: recordId, value })
        : await api("records.create", { collection: "favorite_offers", value });
      setFavRecordIds((r) => ({ ...r, [o.section]: saved.id }));
      setFavMap((m) => ({ ...m, [o.section]: next }));
    } catch {
      setAdminError(t.saveError);
    } finally {
      setAdminBusy("");
    }
  }

  async function submit() {
    /* تحقق بسيط من طول الرقم المحلي بحسب الدولة المختارة */
    const phoneOk = localNorm.length >= country.min && localNorm.length <= country.max;
    setPhoneError(phoneOk ? "" :
      `${t.whatsappInvalid} ${country.min === country.max ? country.min : `${country.min}–${country.max}`}`);
    /* استدعاء أول حقل إجباري ناقص تلقائيًا: لا يُرسل الحجز، تمرير سلس + تركيز (يفتح لوحة المفاتيح) + إبراز أحمر واهتزاز */
    const checks: { key: string; label: string; ok: boolean; el: { current: HTMLElement | null } }[] = [
      { key: "firstName", label: t.firstName, ok: !!firstName.trim(), el: firstNameRef },
      { key: "nationality", label: t.nationality, ok: !!nationality.trim(), el: nationalityRef },
      { key: "phone", label: t.whatsappLabel, ok: phoneOk, el: phoneRef },
      { key: "gender", label: t.gender, ok: !!gender, el: genderRef },
      { key: "count", label: t.counts[offer.count], ok: count >= 1, el: countRef },
    ];
    const bad = checks.find((c) => !c.ok);
    setDone("");
    setShowDocStep(false);
    setLastBooking(null);
    setLastBookingId("");
    if (bad) {
      setMissing({ key: bad.key, label: bad.label });
      const el = bad.el.current;
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        window.setTimeout(() => el.focus({ preventScroll: true }), 450);
      }
      return;
    }
    setMissing(null);
    setErrors([]);

    const value: Booking = {
      section: t.sections[secIndex],
      offerTitle: titleOf(offer, t),
      place: placeOf(offer, t),
      roomType: roomOf(offer, t),
      entryDate: iso(entry),
      entryHijri: fmt.hijri(entry),
      checkoutDate: iso(checkout),
      nights,
      count,
      countLabel: t.counts[offer.count],
      unitPrice: offer.priceAfter,
      total,
      firstName: firstName.trim(),
      idNumber: idNumber.trim(),
      whatsapp: fullWhatsapp,
      nationality: nationality.trim(),
      gender,
    };

    const sig = JSON.stringify(value);
    if (!idemRef.current || idemRef.current.sig !== sig) {
      idemRef.current = {
        sig,
        key: typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random()}`,
      };
    }

    setSending(true);
    try {
      const saved = (await api("records.create", {
        collection: "bookings",
        value,
        idempotency_key: idemRef.current.key,
      })) as SavedBooking;
      setBookings((b) => [saved, ...b.filter((x) => x.id !== saved.id)]);
      idemRef.current = null;
      setLastBooking(value);
      setLastBookingId(saved.id);
      setShowDocStep(true);
      setDone(t.done(value.firstName));
    } catch {
      setErrors([t.saveError]);
    } finally {
      setSending(false);
    }
  }

  const inputCls =
    "w-full h-14 rounded-xl border-2 border-[var(--line)] bg-white px-4 text-lg outline-none focus:border-[var(--green)]";
  const labelCls = "block text-base font-bold mb-2";
  const footerIcons = [Info, ShieldCheck, Store, Share2];
  /* رسالة الواتساب لخطوة الوثيقة: الجنسية المكتوبة باليد دائمًا، ورقم الجواز فقط إذا كُتب */
  const docWaHref = lastBooking
    ? `https://wa.me/966535886495?text=${encodeURIComponent([
        t.docTitle,
        `${t.firstName}: ${lastBooking.firstName}`,
        `${t.whatsappLabel}: ${lastBooking.whatsapp}`,
        `${t.nationality}: ${lastBooking.nationality}`,
        ...(lastBooking.idNumber ? [`${t.idLabel}: ${lastBooking.idNumber}`] : []),
        `${t.sectionWord}: ${lastBooking.section}`,
        `${t.chooseOffer}: ${lastBooking.offerTitle}`,
        `${t.entryWord}: ${lastBooking.entryDate} (${lastBooking.entryHijri})`,
        `${t.totalWord}: ${lastBooking.total} ${t.currency}`,
      ].join("\n"))}`
    : "https://wa.me/966535886495";
  /* زر مشاركة الحجز: ملخص الحجز المنجز كاملًا بلغة الضيف المختارة، واتساب يفتح بلا رقم ليختار الضيف جهة الاتصال */
  const shareHref = lastBooking
    ? `https://wa.me/?text=${encodeURIComponent([
        `${t.bookingNo}: ${lastBookingId || "—"}`,
        `${t.sectionWord}: ${lastBooking.section}`,
        `${t.chooseOffer}: ${lastBooking.offerTitle}`,
        `${t.firstName}: ${lastBooking.firstName}`,
        `${t.nationality}: ${lastBooking.nationality}`,
        `${t.entryWord}: ${lastBooking.entryDate} (${lastBooking.entryHijri})`,
        `${t.nightsShort}: ${t.nightsLabel(lastBooking.nights)}`,
        `${t.checkoutWord}: ${lastBooking.checkoutDate} (${fmt.hijri(new Date(`${lastBooking.checkoutDate}T00:00:00Z`))})`,
        `${lastBooking.countLabel}: ${lastBooking.count}`,
        `${t.totalWord}: ${lastBooking.total} ${t.currency}`,
        `${t.inquiries}: 0535886495`,
      ].join("\n"))}`
    : "https://wa.me/";

  return (
    <div
      data-safe-area-inset-root
      dir={langMeta.dir}
      lang={lang}
      className="min-h-screen overflow-x-clip bg-[var(--surface)] text-[var(--text)]"
      style={{ boxSizing: "border-box", paddingTop: "var(--safe-area-inset-top)" }}
    >
      {/* ترويسة الموقع كما في المرجع: شريط أخضر ثابت #084C35 بارتفاع 72px فيه الشعار والاسم
          وسطر «خدمة موثوقة لضيوف الرحمن»، ومحدد اللغة، وزر واتساب 0535886495 */}
      <header
        data-safe-area-sticky-top=""
        className="sticky z-30 bg-[var(--green)] text-white shadow-md"
        style={{ top: "var(--safe-area-inset-top)" }}
      >
        <div className="mx-auto flex h-[72px] max-w-6xl items-center justify-between gap-1.5 px-2 sm:gap-2 sm:px-4">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--gold)] text-[var(--green)] sm:h-11 sm:w-11">
              <MoonStar size={20} className="sm:hidden" aria-hidden />
              <MoonStar size={24} className="hidden sm:block" aria-hidden />
            </span>
            <span className="min-w-0 leading-[1.2]">
              <span className="block text-[12px] font-extrabold leading-[1.2] sm:text-xl">
                {t.brand1} <span className="text-[var(--gold)]">{t.brand2}</span>
              </span>
              <span className="mt-0.5 hidden max-w-full truncate text-[9px] font-bold leading-[1.2] text-white/80 min-[412px]:block sm:text-xs">
                {BRAND_TAG[lang]}
              </span>
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <label className="flex min-h-12 items-center gap-1 rounded-full bg-[var(--card)] px-2 text-[var(--dark)] shadow sm:gap-2 sm:px-3">
              <Globe size={22} className="hidden shrink-0 text-[var(--green)] sm:block" aria-hidden />
              <span className="sr-only">{t.language}</span>
              <select
                aria-label={t.language}
                value={lang}
                onChange={(e) => setLang(e.target.value as Lang)}
                className="max-w-[62px] appearance-none bg-transparent text-base font-extrabold outline-none min-[360px]:max-w-[78px] sm:max-w-[168px]"
              >
                {LANGS.map((l) => (
                  <option key={l.code} value={l.code}>{l.name}</option>
                ))}
              </select>
              <ChevronDown size={14} className="shrink-0 text-[var(--green)]" aria-hidden />
            </label>
            <a
              href="https://wa.me/966535886495"
              target="_blank"
              rel="noopener"
              className="flex min-h-12 shrink-0 items-center gap-1 rounded-full bg-[var(--whatsapp)] px-1.5 text-[11px] font-extrabold text-[var(--dark)] shadow active:opacity-85 min-[360px]:text-[12px] sm:gap-1.5 sm:px-4 sm:text-base"
            >
              <MessageCircle size={16} className="sm:hidden" aria-hidden />
              <MessageCircle size={22} className="hidden sm:block" aria-hidden />
              <span className="hidden sm:inline">{t.whatsapp}</span>
              <span dir="ltr">0535886495</span>
            </a>
          </div>
        </div>
      </header>

      {/* أزرار التنقل السريع للأقسام الأربعة أسفل الشريط الأخضر على خلفية الصفحة كما في المرجع */}
      <nav aria-label={t.chooseOffers} className="mx-auto w-full max-w-6xl px-3 pt-3 sm:px-4">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {SECTION_META.map((s, i) => {
            const Icon = s.icon;
            const active = s.id === section;
            return (
              <button
                key={s.id}
                type="button"
                aria-pressed={active}
                aria-current={active ? "true" : undefined}
                onClick={() => goToSection(s.id)}
                className="flex min-h-14 items-center justify-center gap-2 rounded-xl border-2 bg-[var(--card)] px-2 py-2 text-base font-extrabold leading-tight active:opacity-85 sm:text-lg"
                style={
                  active
                    ? { background: "var(--gold)", borderColor: "var(--gold)", color: "var(--dark)" }
                    : { borderColor: "var(--green)", color: "var(--green)" }
                }
              >
                <Icon size={22} className="shrink-0" aria-hidden />
                <span className="[overflow-wrap:anywhere]">{t.header[i]}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <main className="mx-auto flex max-w-6xl flex-col px-3 pb-10 sm:px-4">
        <h1 className="mt-6 text-start text-3xl font-extrabold text-[var(--green)] sm:text-4xl">
          <span className="inline-block border-b-4 border-[var(--gold)] pb-1">{t.chooseOffers}</span>
        </h1>

        {/* الأقسام الأربعة تحت بعضها عموديًا بالترتيب */}
        <div className="mt-5 flex flex-col gap-8">
          {SECTION_META.map((meta, i) => (
            <SectionPanel
              key={meta.id}
              t={t}
              lang={lang}
              metaIndex={i}
              favIds={favMap[meta.id]}
              selectedOfferId={chosen[meta.id]}
              onChooseOffer={chooseOffer}
              onRecallOffer={recallOffer}
              highlighted={flash === meta.id}
            />
          ))}
        </div>

        {/* نموذج الحجز بعد الأقسام الأربعة */}
        <div ref={formRef} className="mx-auto mt-10 w-full max-w-3xl rounded-3xl border-2 border-[var(--line)] bg-white p-4 shadow-sm transition-shadow duration-500 sm:p-6" style={{ boxShadow: formFlash ? "0 0 0 5px var(--gold), 0 16px 40px rgba(0,0,0,.22)" : undefined }}>
          {/* تنبيه العرض المختار: يظهر أعلى النموذج بلون القسم حتى يبدأ الضيف كتابة الاسم فيختفي تدريجيًا */}
          {alertState !== "hidden" && alertOffer && (
            <button
              type="button"
              onClick={callForm}
              aria-label={`${t.chosenAlert} — ${TAP_MSG[lang]}`}
              className={`mb-5 w-full rounded-2xl px-4 py-4 text-center text-white shadow-md transition-opacity duration-700 active:opacity-90 ${
                alertState === "fading" ? "opacity-0" : "opacity-100"
              }`}
              style={{ background: alertSec.color }}
            >
              <p className="flex flex-wrap items-center justify-center gap-2 text-xl font-extrabold leading-snug sm:text-2xl">
                <AlertIcon size={30} className="shrink-0" aria-hidden />
                <span className="[overflow-wrap:anywhere]">{t.chosenAlert}</span>
              </p>
              <p className="mt-2 text-xl font-extrabold leading-snug [overflow-wrap:anywhere]">
                {titleOf(alertOffer, t)}
              </p>
              <p className="mt-1 text-3xl font-extrabold">
                {alertOffer.priceAfter}
                <span className="ms-1 text-lg font-bold">{t.units[alertOffer.unit]}</span>
                <span className="ms-2 text-lg font-bold opacity-80">
                  <s>{alertOffer.priceBefore} {t.currency}</s>
                </span>
              </p>
              <span className="mt-1.5 block text-base font-bold opacity-90 [overflow-wrap:anywhere]">
                {TAP_MSG[lang]}
              </span>
            </button>
          )}
          <h2 className="flex items-center gap-2 text-2xl font-extrabold text-[var(--green)]">
            <ClipboardList size={26} aria-hidden /> {t.formTitle}
          </h2>

          <div className="mt-5">
            <span className={labelCls}>{t.chooseSection} *</span>
            <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
              {SECTION_META.map((s, i) => {
                const Icon = s.icon;
                const active = s.id === section;
                return (
                  <button
                    key={s.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => pickSection(s.id)}
                    className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl border-2 px-1 py-2 text-sm font-extrabold leading-tight sm:text-base"
                    style={
                      active
                        ? { background: s.color, borderColor: s.color, color: "#fff" }
                        : { background: s.soft, borderColor: s.color, color: s.color }
                    }
                  >
                    <Icon size={22} aria-hidden />
                    <span>{t.sections[i]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-5">
            <span className={labelCls}>{t.chooseOffer} *</span>
            <div className="grid gap-2">
              {orderedOffers(section, favMap).map((o, i) => {
                const active = o.id === offer.id;
                return (
                  <button
                    key={o.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => pickOffer(o)}
                    className="flex min-h-14 items-center justify-between gap-2 rounded-xl border-2 px-3 py-2 text-start"
                    style={
                      active
                        ? { borderColor: sec.color, background: sec.soft }
                        : { borderColor: "var(--line)", background: "#fff" }
                    }
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-base font-extrabold text-white"
                        style={{ background: sec.color }}
                        aria-hidden
                      >
                        {i + 1}
                      </span>
                      <span className="font-extrabold leading-snug [overflow-wrap:anywhere]">
                        {favMap[section].includes(o.id) ? "⭐ " : ""}{titleOf(o, t)}
                      </span>
                      {o.isDefault && (
                        <span className="shrink-0 rounded-full bg-[var(--gold)] px-2 py-0.5 text-sm font-extrabold text-[var(--dark)]">
                          {t.def}
                        </span>
                      )}
                    </span>
                    <span className="shrink-0 font-extrabold" style={{ color: sec.color }}>
                      {o.priceAfter} {t.currency}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-4 rounded-2xl px-4 py-3" style={{ background: sec.soft }}>
            <p className="text-sm font-bold" style={{ color: sec.color }}>
              {t.sectionWord}: {t.sections[secIndex]} — {t.selectedOffer}
            </p>
            {favMap[section].includes(offer.id) && (
              <p className="mt-2 inline-block rounded-full bg-[var(--gold)] px-3 py-1 text-sm font-extrabold text-[var(--dark)] [overflow-wrap:anywhere]">
                {FAV_MSG[lang].badge}
              </p>
            )}
            <p className="mt-1 text-lg font-extrabold leading-snug [overflow-wrap:anywhere]">{titleOf(offer, t)}</p>
            <p className="text-base [overflow-wrap:anywhere]">
              {placeOf(offer, t)} — {roomOf(offer, t)}
            </p>
            <p className="mt-1 text-base font-bold">
              {t.priceWord}: {offer.priceAfter} {t.units[offer.unit]}
              <span className="text-[var(--muted)]"> {t.insteadOf} <s>{offer.priceBefore} {t.currency}</s></span>
            </p>
            <button
              type="button"
              onClick={() => goToSection(section)}
              className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border-2 bg-white text-base font-extrabold active:opacity-85"
              style={{ borderColor: sec.color, color: sec.color }}
            >
              <RefreshCcw size={20} aria-hidden />
              {t.changeOffer}
            </button>
          </div>



          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="firstName" className={labelCls}>{t.firstName} *</label>
              <input id="firstName" ref={firstNameRef} value={firstName}
                onChange={(e) => {
                  setFirstName(e.target.value);
                  setMissing(null);
                  setFormFlash(false);
                  /* يختفي تنبيه العرض المختار تدريجيًا فور بدء إدخال الاسم */
                  if (alertState === "shown") {
                    setAlertState("fading");
                    if (alertTimer.current) window.clearTimeout(alertTimer.current);
                    alertTimer.current = window.setTimeout(() => setAlertState("hidden"), 900);
                  }
                }}
                className={`${inputCls} ${missing?.key === "firstName" ? "border-[var(--danger)] field-shake" : ""}`}
                autoComplete="given-name" placeholder={t.firstNamePh}
                aria-invalid={missing?.key === "firstName" ? true : undefined} />
              {missing?.key === "firstName" && (
                <p role="alert" className="mt-2 text-base font-bold text-[var(--danger)] [overflow-wrap:anywhere]">
                  {MISSING_MSG[lang](missing.label)}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="nationality" className={labelCls}>{t.nationality} *</label>
              <input id="nationality" ref={nationalityRef} value={nationality}
                onChange={(e) => { setNationality(e.target.value); setMissing(null); }}
                className={`${inputCls} ${missing?.key === "nationality" ? "border-[var(--danger)] field-shake" : ""}`}
                autoComplete="country-name" required aria-required="true"
                placeholder={t.nationalityPh}
                aria-invalid={missing?.key === "nationality" ? true : undefined} />
              {missing?.key === "nationality" && (
                <p role="alert" className="mt-2 text-base font-bold text-[var(--danger)] [overflow-wrap:anywhere]">
                  {MISSING_MSG[lang](missing.label)}
                </p>
              )}
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="phone" className={labelCls}>{t.whatsappLabel} *</label>
              {/* اختيار كود الدولة من قائمة + كتابة الرقم المحلي بجانبه، والديفولت السعودي +966 */}
              <div dir="ltr" className="flex flex-col gap-2 min-[420px]:flex-row">
                <select
                  id="countryCode"
                  aria-label={t.countryCode}
                  value={countryIso}
                  onChange={(e) => { setCountryIso(e.target.value); setPhoneError(""); }}
                  dir={langMeta.dir}
                  className="h-14 w-full min-w-0 rounded-xl border-2 border-[var(--line)] bg-white px-2 text-base font-bold outline-none focus:border-[var(--green)] min-[420px]:w-[42%] min-[420px]:shrink-0"
                >
                  {COUNTRIES.map((c) => (
                    <option key={c.iso} value={c.iso}>{countryName(c.iso)} ({c.dial})</option>
                  ))}
                </select>
                <input
                  id="phone"
                  ref={phoneRef}
                  value={localNumber}
                  onChange={(e) => {
                    setLocalNumber(toEnglishDigits(e.target.value).replace(/\D/g, ""));
                    setPhoneError("");
                    setMissing(null);
                  }}
                  className={`h-14 w-full min-w-0 rounded-xl border-2 bg-white px-4 text-left text-lg outline-none focus:border-[var(--green)] min-[420px]:flex-1 ${
                    phoneError ? "border-[var(--danger)]" : "border-[var(--line)]"
                  }`}
                  inputMode="numeric" autoComplete="tel-national"
                  placeholder={country.placeholder} dir="ltr"
                  aria-invalid={phoneError ? true : undefined}
                />
              </div>
              {localNorm && (
                <p dir="ltr" className="mt-2 text-left text-base font-extrabold text-[var(--green)]">
                  {fullWhatsapp}
                </p>
              )}
              {phoneError && (
                <p role="alert" className="mt-2 text-base font-bold text-red-700 [overflow-wrap:anywhere]">
                  {phoneError}
                </p>
              )}
              {missing?.key === "phone" && (
                <p role="alert" className="mt-2 text-base font-bold text-[var(--danger)] [overflow-wrap:anywhere]">
                  {MISSING_MSG[lang](missing.label)}
                </p>
              )}
            </div>
            <div ref={genderRef} tabIndex={-1}
              className={missing?.key === "gender" ? "rounded-xl p-1 outline outline-4 outline-[var(--danger)] field-shake" : ""}>
              <span className={labelCls}>{t.gender} *</span>
              <div className="grid grid-cols-2 gap-2">
                {[t.male, t.female].map((g) => (
                  <button key={g} type="button" aria-pressed={gender === g}
                    onClick={() => { setGender(g); setMissing(null); }}
                    className={`h-14 rounded-xl border-2 text-lg font-extrabold ${
                      gender === g
                        ? "border-[var(--green)] bg-[var(--green)] text-white"
                        : "border-[var(--line)] bg-white"
                    }`}>
                    {g}
                  </button>
                ))}
              </div>
              {missing?.key === "gender" && (
                <p role="alert" className="mt-2 text-base font-bold text-[var(--danger)] [overflow-wrap:anywhere]">
                  {MISSING_MSG[lang](missing.label)}
                </p>
              )}
            </div>
            <div ref={countRef} tabIndex={-1} className={`sm:col-span-2 ${missing?.key === "count" ? "rounded-xl p-1 outline outline-4 outline-[var(--danger)] field-shake" : ""}`}>
              <span className={labelCls}>
                <Users size={19} className="me-1 inline" aria-hidden />{t.counts[offer.count]} *
              </span>
              <div className="flex items-center gap-2">
                <button type="button" aria-label={t.decCount} disabled={count <= 1}
                  onClick={() => setCount((n) => Math.max(1, n - 1))}
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[var(--dark)] text-white disabled:opacity-30">
                  <Minus size={24} aria-hidden />
                </button>
                <div className="flex h-14 flex-1 items-center justify-center rounded-xl border-2 border-[var(--line)] text-2xl font-extrabold">
                  {count}
                </div>
                <button type="button" aria-label={t.incCount} disabled={count >= 50}
                  onClick={() => setCount((n) => Math.min(50, n + 1))}
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[var(--dark)] text-white disabled:opacity-30">
                  <Plus size={24} aria-hidden />
                </button>
              </div>
              {missing?.key === "count" && (
                <p role="alert" className="mt-2 text-base font-bold text-[var(--danger)] [overflow-wrap:anywhere]">
                  {MISSING_MSG[lang](missing.label)}
                </p>
              )}
            </div>
          </div>

          {/* تاريخ الدخول + تقويم 45 يوم ميلادي وهجري أم القرى */}
          <div className="mt-6">
            <span className={labelCls}>{t.entryDate} *</span>
            <button
              type="button"
              onClick={() => setCalOpen((o) => !o)}
              aria-expanded={calOpen}
              className="flex w-full items-center justify-between gap-2 rounded-xl border-2 border-[var(--green)] bg-[var(--surface)] px-4 py-3 text-start"
            >
              <span className="flex items-center gap-2">
                <CalendarDays size={24} className="shrink-0 text-[var(--green)]" aria-hidden />
                <span>
                  <span className="block text-lg font-extrabold leading-snug">{fmt.greg(entry)}</span>
                  <span className="block text-base text-[var(--muted)]">{fmt.hijri(entry)}</span>
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-1 font-bold text-[var(--green)]">
                {calOpen ? t.hide : t.changeDay}
                <ChevronDown size={20} className={calOpen ? "rotate-180 transition" : "transition"} aria-hidden />
              </span>
            </button>

            {calOpen && (
              <div className="mt-2 max-h-[420px] overflow-y-auto rounded-xl border-2 border-[var(--line)]">
                {CAL_DAYS.map((d) => {
                  const isSel = iso(d) === iso(entry);
                  const isFriday = d.getUTCDay() === 5;
                  const dayState: DayState = (dayStates[iso(d)] as DayState | undefined) ?? "open";
                  const isOpen = dayState === "open";
                  /* مؤشر حالة اليوم: متاح #15803D — محجوز #DC2626 — غير متاح #6B7280 */
                  const dotColor =
                    dayState === "booked" ? "var(--danger)" : dayState === "off" ? "var(--muted)" : "var(--success)";
                  const stateLabel =
                    dayState === "booked" ? DAY_MSG[lang].booked : dayState === "off" ? DAY_MSG[lang].off : DAY_MSG[lang].open;
                  return (
                    <button
                      key={iso(d)}
                      type="button"
                      aria-pressed={isSel}
                      disabled={!isOpen}
                      aria-label={`${fmt.greg(d)} — ${fmt.hijri(d)} — ${stateLabel}`}
                      onClick={() => { if (!isOpen) return; setEntry(d); setCalOpen(false); }}
                      style={
                        isSel
                          ? undefined
                          : isFriday && isOpen
                            ? { background: "var(--gold-soft)", borderInlineStart: "6px solid var(--gold)" }
                            : undefined
                      }
                      className={`flex w-full flex-col items-start gap-0.5 border-b border-[var(--line)] px-4 py-3 text-start last:border-b-0 sm:flex-row sm:items-center sm:justify-between sm:gap-2 ${
                        isSel
                          ? "bg-[var(--green)] text-white"
                          : isOpen
                            ? "bg-[var(--card)] active:bg-[var(--surface)]"
                            : "bg-[var(--surface)] text-[var(--muted)]"
                      }`}
                    >
                      <span className="flex items-center gap-2 text-base font-bold leading-snug sm:text-lg">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ background: isSel ? "var(--gold)" : dotColor }}
                          aria-hidden
                        />
                        <span className={isSel || isOpen ? undefined : "line-through decoration-1"}>{fmt.greg(d)}</span>
                        {!isOpen && (
                          <span className="shrink-0 rounded-full bg-[var(--card)] px-2 py-0.5 text-xs font-extrabold text-[var(--muted)]">
                            {stateLabel}
                          </span>
                        )}
                      </span>
                      <span className={`shrink-0 text-sm sm:text-base ${isSel ? "text-[var(--gold)]" : "text-[var(--muted)]"}`}>
                        {fmt.hijri(d)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* مفتاح حالة الأيام — «محجوز» يظهر فقط عند وجود يوم محجوز فعلي في البيانات */}
            {calOpen && (
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm font-bold text-[var(--muted)]">
                <span className="text-[var(--dark)]">{DAY_MSG[lang].title}</span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[var(--success)]" aria-hidden />
                  {DAY_MSG[lang].open}
                </span>
                {hasBookedDay && (
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[var(--danger)]" aria-hidden />
                    {DAY_MSG[lang].booked}
                  </span>
                )}
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[var(--muted)]" aria-hidden />
                  {DAY_MSG[lang].off}
                </span>
              </div>
            )}
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div>
              <span className={labelCls}>
                {t.nightsWord} *
                {nights === 0 && (
                  <span className="ms-1 text-sm font-bold text-[var(--muted)]">{t.noStayNote}</span>
                )}
              </span>
              <div className="flex items-center gap-2">
                <button type="button" aria-label={t.decNights} disabled={nights <= minNights}
                  onClick={() => setNights((n) => Math.max(minNights, n - 1))}
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[var(--dark)] text-white disabled:opacity-30">
                  <Minus size={24} aria-hidden />
                </button>
                <div className="flex h-14 flex-1 items-center justify-center rounded-xl border-2 border-[var(--line)] px-2 text-center text-2xl font-extrabold">
                  {nights === 0 ? t.noStay : nights}
                </div>
                <button type="button" aria-label={t.incNights} disabled={nights >= 30}
                  onClick={() => setNights((n) => Math.min(30, n + 1))}
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[var(--dark)] text-white disabled:opacity-30">
                  <Plus size={24} aria-hidden />
                </button>
              </div>
            </div>
            <div>
              <span className={labelCls}>{t.checkoutAuto}</span>
              <div className="rounded-xl bg-[var(--surface)] px-4 py-2.5">
                <span className="block text-lg font-extrabold leading-snug">{fmt.greg(checkout)}</span>
                <span className="block text-base text-[var(--muted)]">{fmt.hijri(checkout)}</span>
              </div>
            </div>
          </div>

          <div className="mt-6">
            <label htmlFor="idNumber" className={labelCls}>
              {t.idLabel} <span className="text-sm font-bold text-[var(--muted)]">{t.optional}</span>
            </label>
            <input id="idNumber" value={idNumber} onChange={(e) => setIdNumber(e.target.value)}
              className={inputCls} autoComplete="off" placeholder={t.idPh} />
          </div>

          <div className="mt-6 rounded-2xl border-2 border-dashed border-[var(--gold)] bg-[var(--gold-soft)] p-4">
            <h3 className="flex items-center gap-2 text-xl font-extrabold">
              <Sparkles size={22} className="text-[var(--amber)]" aria-hidden /> {t.invoice}
            </h3>
            <dl className="mt-3 space-y-2 text-base sm:text-lg">
              <div className="flex justify-between gap-3">
                <dt className="font-bold">{t.sectionWord}</dt>
                <dd className="text-end font-bold [overflow-wrap:anywhere]">{t.sections[secIndex]}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="font-bold">{t.chooseOffer}</dt>
                <dd className="text-end font-bold [overflow-wrap:anywhere]">{titleOf(offer, t)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt>{t.entryWord}</dt>
                <dd className="text-end">{fmt.gregShort(entry)} — {fmt.hijri(entry)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt>{t.checkoutWord}</dt>
                <dd className="text-end">{fmt.gregShort(checkout)} — {fmt.hijri(checkout)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt>{t.nightsShort}</dt><dd>{t.nightsLabel(nights)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt>{t.counts[offer.count]}</dt><dd>{count}</dd>
              </div>
              {idNumber.trim() && (
                <div className="flex justify-between gap-3">
                  <dt>{t.idLabel}</dt>
                  <dd className="text-end font-bold [overflow-wrap:anywhere]">{idNumber.trim()}</dd>
                </div>
              )}
              {fullWhatsapp && (
                <div className="flex justify-between gap-3">
                  <dt>{t.whatsappLabel}</dt>
                  <dd className="text-end font-bold" dir="ltr">{fullWhatsapp}</dd>
                </div>
              )}
              <div className="flex justify-between gap-3">
                <dt>{t.nationality}</dt>
                <dd className="text-end font-bold [overflow-wrap:anywhere]">{nationality.trim() || "—"}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt>{t.calculation}</dt>
                <dd className="text-end" dir="ltr">
                  {offer.perNight
                    ? `${offer.priceAfter} × ${count} × ${nights}`
                    : `${offer.priceAfter} × ${count}`}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 border-t-2 border-[var(--gold)] pt-3">
                <dt className="text-xl font-extrabold">{t.totalWord}</dt>
                <dd className="text-3xl font-extrabold text-[var(--green)]">{total} {t.currency}</dd>
              </div>
            </dl>
          </div>

          {(errors.length > 0 || phoneError) && (
            <div role="alert" className="mt-4 rounded-xl bg-[var(--danger-soft)] px-4 py-3 text-base font-bold text-[var(--danger)]">
              {errors.length === 1 && errors[0] === t.saveError ? (
                errors[0]
              ) : (
                <>
                  {errors.length > 0 && <>{t.completeFields} {errors.join("، ")}</>}
                  {phoneError && <span className="block [overflow-wrap:anywhere]">{phoneError}</span>}
                </>
              )}
            </div>
          )}
          {done && (
            <div role="status" className="mt-4 rounded-xl px-4 py-3 text-base font-bold" style={{ background: "var(--success-soft)", color: "var(--success)" }}>
              {done}
            </div>
          )}

          {/* بعد تأكيد الحجز: زر مشاركة الحجز الكبير بجانب خطوة صورة وثيقة الجواز الاختيارية — لا توقف الحجز ولا تلغيه */}
          {lastBooking && (
            <div className="mt-4 rounded-2xl border-2 border-dashed border-[var(--gold)] bg-[var(--gold-soft)] p-4">
              {showDocStep && (
                <>
                  <h3 className="flex items-center gap-2 text-xl font-extrabold">
                    <FileImage size={24} className="shrink-0 text-[var(--amber)]" aria-hidden /> {t.docTitle}
                  </h3>
                  <p className="mt-2 text-base leading-relaxed">{t.docBody}</p>
                  <p className="mt-2 text-base font-bold [overflow-wrap:anywhere]">
                    {t.nationality}: {lastBooking.nationality}
                    {lastBooking.idNumber && (
                      <> · {t.idLabel}: <span className="[overflow-wrap:anywhere]">{lastBooking.idNumber}</span></>
                    )}
                  </p>
                </>
              )}
              <a
                href={shareHref}
                target="_blank"
                rel="noopener"
                className="mt-3 flex min-h-16 w-full flex-wrap items-center justify-center gap-2 rounded-2xl bg-[var(--green)] px-4 py-3 text-center text-xl font-extrabold text-white shadow active:opacity-85"
              >
                <Share2 size={26} aria-hidden />
                {t.shareBooking}
              </a>
              {showDocStep && (
                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <a
                    href={docWaHref}
                    target="_blank"
                    rel="noopener"
                    className="flex min-h-14 flex-1 flex-wrap items-center justify-center gap-2 rounded-xl bg-[var(--whatsapp)] px-4 py-2 text-center text-base font-extrabold text-[var(--dark)] active:opacity-85"
                  >
                    <MessageCircle size={22} aria-hidden />
                    {t.docSend} <span dir="ltr">0535886495</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setShowDocStep(false)}
                    className="flex min-h-14 items-center justify-center gap-2 rounded-xl border-2 border-[var(--line)] bg-white px-6 text-base font-extrabold active:opacity-85"
                  >
                    <SkipForward size={20} aria-hidden /> {t.docSkip}
                  </button>
                </div>
              )}
            </div>
          )}

          <button type="button" onClick={submit} disabled={sending}
            className="mt-5 flex min-h-16 w-full items-center justify-center gap-2 rounded-2xl bg-[var(--green)] text-xl font-extrabold text-white shadow active:opacity-85 disabled:opacity-50">
            <Send size={24} aria-hidden />
            {sending ? t.sending : t.send}
          </button>
        </div>

        <section className="mx-auto mt-8 w-full max-w-3xl">
          <h2 className="text-2xl font-extrabold text-[var(--dark)]">{t.bookingsTitle}</h2>
          {loadFailed && <p className="mt-3 text-base font-bold text-[var(--danger)]">{t.loadError}</p>}
          {!loadFailed && bookings.length === 0 && (
            <p className="mt-3 text-base text-[var(--muted)]">{t.noBookings}</p>
          )}
          <div className="mt-3 grid gap-3">
            {bookings.map((b) => (
              <article key={b.id} className="rounded-2xl border-2 border-[var(--line)] bg-white p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="text-lg font-extrabold [overflow-wrap:anywhere]">
                    {b.value.firstName} — {b.value.offerTitle}
                  </p>
                  <span className="rounded-full bg-[var(--green)] px-3 py-1 text-base font-extrabold text-white">
                    {b.value.total} {t.currency}
                  </span>
                </div>
                <p className="mt-1 text-base text-[var(--muted)] [overflow-wrap:anywhere]">
                  {b.value.section} · {b.value.place}
                  {b.value.roomType ? ` · ${b.value.roomType}` : ""}
                </p>
                <p className="mt-1 text-base">
                  {t.entryWord}: {b.value.entryDate} ({b.value.entryHijri}) · {t.checkoutWord}: {b.value.checkoutDate}
                  {" "}· {t.nightsLabel(b.value.nights)}
                  {" "}· {b.value.countLabel}: {b.value.count}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* لوحة الإدارة: تبديل أي عرض داخل الخمسة المفضلة أو إخراجه منها */}
        <section className="mx-auto mt-8 w-full max-w-3xl rounded-3xl border-2 border-[var(--gold)] bg-white p-4 shadow-sm sm:p-6">
          <button
            type="button"
            aria-expanded={adminOpen}
            onClick={() => setAdminOpen((o) => !o)}
            className="flex min-h-14 w-full items-center justify-between gap-2 text-start text-2xl font-extrabold text-[var(--green)]"
          >
            <span className="[overflow-wrap:anywhere]">⭐ {FAV_MSG[lang].admin}</span>
            <ChevronDown size={26} className={adminOpen ? "shrink-0 rotate-180 transition" : "shrink-0 transition"} aria-hidden />
          </button>
          {adminOpen && (
            <div className="mt-3">
              <p className="text-base leading-relaxed text-[var(--muted)]">{FAV_MSG[lang].hint}</p>
              {adminError && (
                <p role="alert" className="mt-3 rounded-xl bg-[var(--danger-soft)] px-4 py-3 text-base font-bold text-[var(--danger)]">
                  {adminError}
                </p>
              )}
              {SECTION_META.map((meta, si) => (
                <div key={meta.id} className="mt-5">
                  <h3 className="flex flex-wrap items-center gap-2 text-lg font-extrabold" style={{ color: meta.color }}>
                    <span className="[overflow-wrap:anywhere]">{t.sections[si]}</span>
                    <span className="rounded-full bg-[var(--gold)] px-2.5 py-0.5 text-sm font-extrabold text-[var(--dark)]">
                      ⭐ {favMap[meta.id].length}/5
                    </span>
                  </h3>
                  <div className="mt-2 grid gap-2">
                    {orderedOffers(meta.id, favMap).map((o, i) => {
                      const isFav = favMap[meta.id].includes(o.id);
                      return (
                        <div
                          key={o.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 px-3 py-2"
                          style={
                            isFav
                              ? { borderColor: "var(--gold)", background: "var(--gold-soft)" }
                              : { borderColor: "var(--line)", background: "#fff" }
                          }
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <span
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-base font-extrabold text-white"
                              style={{ background: meta.color }}
                              aria-hidden
                            >
                              {i + 1}
                            </span>
                            <span className="font-bold leading-snug [overflow-wrap:anywhere]">
                              {isFav ? "⭐ " : ""}{titleOf(o, t)}
                              <span className="text-[var(--muted)]"> — {o.priceAfter} {t.currency}</span>
                            </span>
                          </span>
                          <button
                            type="button"
                            aria-pressed={isFav}
                            disabled={!!adminBusy}
                            onClick={() => toggleFavorite(o)}
                            className="flex min-h-12 shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 text-base font-extrabold active:opacity-85 disabled:opacity-50"
                            style={
                              isFav
                                ? { background: "var(--gold)", color: "var(--dark)" }
                                : { background: meta.soft, color: meta.color }
                            }
                          >
                            ⭐ {adminBusy === o.id ? "…" : isFav ? FAV_MSG[lang].remove : FAV_MSG[lang].add}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* لوحة ألوان الصفحة المعتمدة — مرجع المطور قبل ذيل الصفحة */}
      <section
        aria-label="ألوان الصفحة المعتمدة"
        dir="rtl"
        lang="ar"
        className="mx-auto mt-8 w-full max-w-3xl rounded-3xl border-2 border-[var(--line)] bg-white p-4 shadow-sm sm:p-6"
      >
        <h2 className="flex items-center gap-2 text-xl font-extrabold text-[var(--green)]">
          <Palette size={24} className="shrink-0" aria-hidden />
          <span className="[overflow-wrap:anywhere]">ألوان الصفحة المعتمدة</span>
        </h2>
        <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {PALETTE.map((c) => (
            <li
              key={c.code}
              className="flex min-w-0 items-center gap-2 rounded-xl border border-[var(--line)] px-2 py-1.5"
            >
              <span
                className="h-8 w-8 shrink-0 rounded-md border border-[var(--line)]"
                style={{ background: c.code }}
                aria-hidden
              />
              <span className="min-w-0">
                <span className="block text-sm font-bold leading-tight [overflow-wrap:anywhere]">{c.name}</span>
                <span dir="ltr" className="block text-left font-mono text-xs font-bold text-[var(--muted)]">
                  {c.code}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <footer ref={footerRef} className="bg-[var(--dark)] pb-32 pt-6 text-white">
        <div className="mx-auto max-w-6xl px-3 sm:px-4">
          <div className="text-center text-xl font-extrabold">
            {t.brand1} <span className="text-[var(--gold)]">{t.brand2}</span>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {t.footer.map((f, i) => {
              const Icon = footerIcons[i];
              const open = openFooter === i;
              return (
                <div key={f.label} className="rounded-2xl bg-white/10">
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setOpenFooter(open ? null : i)}
                    className="flex min-h-14 w-full items-center justify-between gap-2 px-4 py-3 text-start text-lg font-extrabold"
                  >
                    <span className="flex items-center gap-2">
                      <Icon size={22} className="shrink-0 text-[var(--gold)]" aria-hidden />
                      {f.label}
                    </span>
                    <ChevronDown size={20} className={open ? "shrink-0 rotate-180 transition" : "shrink-0 transition"} aria-hidden />
                  </button>
                  {open && (
                    <div className="px-4 pb-4 text-[15px] leading-relaxed text-white/90">
                      <p>{f.body}</p>
                      {(i === 2 || i === 3) && (
                        <a
                          href="https://wa.me/966535886495"
                          target="_blank"
                          rel="noopener"
                          className="mt-3 flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[var(--whatsapp)] px-4 text-base font-extrabold text-[var(--dark)]"
                        >
                          <MessageCircle size={22} aria-hidden />
                          {t.whatsapp} <span dir="ltr">0535886495</span>
                        </a>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </footer>

      {/* زر الواتساب العائم 0535886495 كما في المرجع: كبسولة بيضاء أسفل يمين الشاشة بدائرة خضراء */}
      <a
        href="https://wa.me/966535886495"
        target="_blank"
        rel="noopener"
        aria-label={`${t.whatsapp} 0535886495`}
        className={`fixed right-3 z-40 flex items-center gap-2 rounded-full bg-[var(--card)] py-2 ps-2 pe-4 text-[var(--dark)] shadow-xl ring-1 ring-[var(--line)] transition-opacity duration-300 active:opacity-85 ${
          fabHidden ? "pointer-events-none opacity-0" : "opacity-100"
        }`}
        style={{ bottom: "max(1rem, env(safe-area-inset-bottom))" }}
      >
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--whatsapp)] text-[var(--card)]">
          <MessageCircle size={26} aria-hidden />
        </span>
        <span className="leading-tight">
          <span className="block text-[12px] font-bold text-[var(--muted)]">{t.whatsapp}</span>
          <span className="block text-base font-extrabold" dir="ltr">0535886495</span>
        </span>
      </a>
    </div>
  );
}
