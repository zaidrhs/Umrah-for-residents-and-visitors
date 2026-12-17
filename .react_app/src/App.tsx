import React, { useEffect, useMemo, useRef, useState } from "react";
import { BedDouble, Building2, CalendarDays, CheckCircle2, ClipboardCopy, Clock3, CreditCard, Database, HeartHandshake, Hotel, LayoutDashboard, MapPin, MoonStar, Pencil, Phone, Plus, RefreshCw, Search, ShieldCheck, Sparkles, Star, Trash2, User, Users } from "lucide-react";
import { apiRequest as realApiRequest } from "./api";
import GuestPage from "./GuestPage";
import LoginScreen from "./LoginScreen";

type Lang = "ar" | "en" | "ur" | "id" | "fr";
type ServiceKey = "hotels" | "madinah" | "umrah" | "proxy";
type BookingMethod = "bed" | "room";
type Offer = { id: string; title: string; place: string; price: number; old?: number; nights: number; persons: string; tag: string; details: string; service: ServiceKey; room: string; beds?: number; method?: BookingMethod };

const WA = "966535886495";
const waLink = (msg: string) => `https://wa.me/${WA}?text=${encodeURIComponent(msg)}`;

function parseDate(s: string): Date | null {
  if (!s) return null;
  const d = new Date(s + "T00:00:00");
  return isNaN(d.getTime()) ? null : d;
}
function gregLine(s: string): string {
  const d = parseDate(s);
  if (!d) return "";
  try {
    const parts = new Intl.DateTimeFormat("ar-SA-u-ca-gregory", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" }).formatToParts(d);
    const get = (t: string) => parts.find(p => p.type === t)?.value || "";
    return `${get("weekday")}، ${get("day")} / ${get("month")} / ${get("year")}`;
  } catch { return d.toLocaleDateString("ar-EG"); }
}
function hijriLine(s: string): string {
  const d = parseDate(s);
  if (!d) return "";
  try {
    const parts = new Intl.DateTimeFormat("ar-SA-u-ca-islamic-umalqura", { weekday: "long", day: "numeric", month: "numeric", year: "numeric" }).formatToParts(d);
    const get = (t: string) => parts.find(p => p.type === t)?.value || "";
    return `${get("weekday")}، ${get("day")} / ${get("month")} / ${get("year")} هجري`;
  } catch { return ""; }
}
function toISODate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/* تقويم 45 يوماً: الأربعاء 16 ديسمبر 2026 (7 رجب 1448 هـ) حتى الجمعة 29 يناير 2027 (21 شعبان 1448 هـ) — أم القرى */
const CAL_START_MS = Date.UTC(2026, 11, 16, 12, 0, 0);
const CAL_DAYS = 45;
function hijriPartsRaw(d: Date): { day: string; month: string; year: string } {
  try {
    const parts = new Intl.DateTimeFormat("ar-SA-u-ca-islamic-umalqura", { timeZone: "Asia/Riyadh", day: "numeric", month: "long", year: "numeric" }).formatToParts(d);
    const get = (t: string) => parts.find(p => p.type === t)?.value || "";
    return { day: get("day"), month: get("month"), year: get("year") };
  } catch { return { day: "", month: "", year: "" }; }
}
const HIJRI_DELTA: number = (() => {
  for (let delta = -3; delta <= 3; delta++) {
    const p = hijriPartsRaw(new Date(CAL_START_MS + delta * 86400000));
    if (p.day === "7" && p.month.includes("رجب") && p.year === "1448") return delta;
  }
  return 0;
})();
function isoFromUTC(d: Date): string {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
}
function fmtAr(d: Date, opts: Intl.DateTimeFormatOptions): string {
  try { return new Intl.DateTimeFormat("ar-u-ca-gregory", { timeZone: "Asia/Riyadh", ...opts }).format(d); } catch { return ""; }
}
type CalDay = { iso: string; weekday: string; gregShort: string; gregFull: string; hijri: string; hijriFull: string; isFriday: boolean; isThursday: boolean; isToday: boolean; dayNum: string; monthName: string };
const CALENDAR: CalDay[] = Array.from({ length: CAL_DAYS }, (_, i) => {
  const d = new Date(CAL_START_MS + i * 86400000);
  const h = hijriPartsRaw(new Date(d.getTime() + HIJRI_DELTA * 86400000));
  const hijri = `${h.day} ${h.month} ${h.year}`;
  const dayNum = fmtAr(d, { day: "numeric" }) || String(d.getUTCDate());
  const monthName = fmtAr(d, { month: "long" }) || "";
  return {
    iso: isoFromUTC(d),
    weekday: fmtAr(d, { weekday: "long" }),
    gregShort: fmtAr(d, { day: "numeric", month: "long" }),
    gregFull: fmtAr(d, { day: "numeric", month: "long", year: "numeric" }),
    hijri,
    hijriFull: `${hijri} هـ`,
    isFriday: d.getUTCDay() === 5,
    isThursday: d.getUTCDay() === 4,
    isToday: i === 0,
    dayNum,
    monthName,
  };
});

const dict: Record<Lang, Record<string, string>> = {
  ar: { brand: "عمرة المقيم والزائر", hero: "احجز إقامتك بثقة", sub: "منصة الحجوزات والعمرة بالإنابة", service: "نوع الخدمة", beds: "عدد الأسرة", room: "نوع الغرفة", checkin: "تاريخ التنفيذ / دخول الفندق", nights: "عدد الليالي", checkout: "تاريخ المغادرة (تلقائي)", name: "الاسم الأول", doc: "رقم جواز / إقامة / تأشيرة", nationality: "الجنسية", gender: "الجنس", phone: "رقم واتساب", summary: "ملخص الحجز", total: "الإجمالي التقريبي", payment: "طريقة الدفع", confirm: "تأكيد الحجز عبر واتساب", saved: "الطلبات المحفوظة", proxyTitle: "عمرة بالإنابة", sections: "اختر من عروضنا" },
  en: { brand: "Umrah Al-Muqim & Visitor", hero: "Book your stay with confidence", sub: "Hotels • Madinah visit • Umrah • Umrah on behalf", service: "Service type", beds: "Number of beds", room: "Room type", checkin: "تاريخ التنفيذ / دخول الفندق", nights: "Number of nights", checkout: "تاريخ المغادرة (تلقائي)", name: "First name", doc: "Passport / Iqama / Visa number", nationality: "Nationality", gender: "Gender", phone: "WhatsApp number", summary: "Booking summary", total: "Approximate total", payment: "Payment method", confirm: "Confirm booking via WhatsApp", saved: "Saved requests", proxyTitle: "Umrah on Behalf", sections: "Choose from our offers" },
  ur: { brand: "عمرہ المقیم و زائر", hero: "اعتماد کے ساتھ اپنی رہائش بک کریں", sub: "ہوٹل • مدینہ کا دورہ • عمرہ • نیابت میں عمرہ", service: "خدمت کی قسم", beds: "بستروں کی تعداد", room: "کمرے کی قسم", checkin: "تاريخ التنفيذ / دخول الفندق", nights: "راتوں کی تعداد", checkout: "تاريخ المغادرة (تلقائي)", name: "پہلا نام", doc: "پاسپورٹ / اقامہ / ویزا نمبر", nationality: "قومیت", gender: "جنس", phone: "واٹس ایپ نمبر", summary: "بکنگ کا خلاصہ", total: "تقریبی کل", payment: "ادائیگی کا طریقہ", confirm: "واٹس ایپ سے بکنگ کی تصدیق کریں", saved: "محفوظ درخواستیں", proxyTitle: "نیابت میں عمرہ", sections: "ہماری پیشکشوں میں سے منتخب کریں" },
  id: { brand: "Umrah Al-Muqim & Pengunjung", hero: "Pesan menginap Anda dengan percaya diri", sub: "Hotel • Kunjungan Madinah • Umrah • Umrah atas nama", service: "Jenis layanan", beds: "Jumlah tempat tidur", room: "Jenis kamar", checkin: "تاريخ التنفيذ / دخول الفندق", nights: "Jumlah malam", checkout: "تاريخ المغادرة (تلقائي)", name: "Nama depan", doc: "Nomor paspor / Iqama / Visa", nationality: "Kewarganegaraan", gender: "Jenis kelamin", phone: "Nomor WhatsApp", summary: "Ringkasan pemesanan", total: "Total perkiraan", payment: "Metode pembayaran", confirm: "Konfirmasi via WhatsApp", saved: "Permintaan tersimpan", proxyTitle: "Umrah Atas Nama", sections: "Pilih dari penawaran kami" },
  fr: { brand: "Omra Al-Muqim & Visiteur", hero: "Réservez votre séjour en confiance", sub: "Hôtels • Visite de Médine • Omra • Omra par procuration", service: "Type de service", beds: "Nombre de lits", room: "Type de chambre", checkin: "تاريخ التنفيذ / دخول الفندق", nights: "Nombre de nuits", checkout: "تاريخ المغادرة (تلقائي)", name: "Prénom", doc: "N° passeport / Iqama / Visa", nationality: "Nationalité", gender: "Genre", phone: "Numéro WhatsApp", summary: "Récapitulatif", total: "Total approximatif", payment: "Mode de paiement", confirm: "Confirmer via WhatsApp", saved: "Demandes enregistrées", proxyTitle: "Omra par procuration", sections: "Choisissez parmi nos offres" },
};

const langs: { key: Lang; label: string }[] = [
  { key: "ar", label: "العربية" }, { key: "en", label: "English" }, { key: "ur", label: "اردو" }, { key: "id", label: "Bahasa" }, { key: "fr", label: "Français" },
];
const services: { key: ServiceKey; ar: string; rate: number }[] = [
  { key: "hotels", ar: "فنادق وعمائر", rate: 160 },
  { key: "madinah", ar: "زيارة المدينة المنورة من مكة", rate: 220 },
  { key: "umrah", ar: "عروض العمرة من المدينة المنورة", rate: 280 },
  { key: "proxy", ar: "عمرة بالإنابة", rate: 380 },
];
type DelegateInfo = { name: string; phone: string; id?: string };
const DELEGATE_DEFAULTS: Record<string, DelegateInfo> = {
  hotels: { name: "مندوب الفندق", phone: "+966535886495" },
  madinah: { name: "مندوب برنامج الزيارة", phone: "+966535886495" },
  umrah: { name: "مندوب برنامج العمرة", phone: "+966535886495" },
};
const DELEGATE_META: Record<string, { title: string; action: string; confirmLabel: string; role: string }> = {
  hotels: { title: "مندوب الفندق", action: "يؤكد التسكين", confirmLabel: "قبول التسكين", role: "المسؤول عن البرنامج: يستقبل الحجز، يؤكد التوفر، يطلب التعديل إن لزم، ويؤكد التسكين / تنفيذ البرنامج" },
  madinah: { title: "مندوب برنامج الزيارة", action: "يؤكد تنفيذ الزيارة", confirmLabel: "قبول تنفيذ الزيارة", role: "المسؤول عن البرنامج: يستقبل الحجز، يؤكد التوفر، يطلب التعديل إن لزم، ويؤكد التسكين / تنفيذ البرنامج" },
  umrah: { title: "مندوب برنامج العمرة", action: "يؤكد تنفيذ العمرة", confirmLabel: "قبول تنفيذ العمرة", role: "المسؤول عن البرنامج: يستقبل الحجز، يؤكد التوفر، يطلب التعديل إن لزم، ويؤكد التسكين / تنفيذ البرنامج" },
};
function delegateKeyFromServiceLabel(label?: string): string | null {
  if (label === "فنادق وعمائر") return "hotels";
  if (label === "زيارة المدينة المنورة من مكة") return "madinah";
  if (label === "عروض العمرة من المدينة المنورة") return "umrah";
  return null;
}
const rooms = ["غرفة مفردة", "غرفة مزدوجة", "غرفة ثلاثية", "غرفة رباعية", "شقة فندقية", "جناح"];
/* أنواع الغرف للحجز بالسرير — الديفولت: رباعية (4 أسرة) مع مجموعة عمرة */
/* معادلة سعر السرير: الأساس = سعر سرير الرباعية، ثم يزيد/يقل حسب عدد الأسرة */
const BASE_BED_PRICE = 100;
const bedRoomTypes = [
  { key: "quad", label: "غرفة رباعية (4 أسرة)", beds: 4, multiplier: 1.0, price: 100 },
  { key: "quint", label: "غرفة خماسية (5 أسرة)", beds: 5, multiplier: 0.9, price: 90 },
  { key: "triple", label: "غرفة ثلاثية (3 أسرة)", beds: 3, multiplier: 1.3, price: 130 },
  { key: "double", label: "غرفة ثنائية (سريران)", beds: 2, multiplier: 1.5, price: 150 },
] as const;
type BedRoomKey = typeof bedRoomTypes[number]["key"];
const payments = ["نقداً / كاش", "شبكة", "دفع إلكتروني", "تحويل بنكي", "تقسيط تابي / تمارا", "دفع مؤجل"];
const countryCodes = ["+966", "+971", "+974", "+965", "+968", "+973", "+20", "+92", "+91", "+62", "+60", "+44", "+1"];

/* قوائم العروض حسب الاختيار */
const bedOffers: Offer[] = [
  { id: "b4", title: "سرير رباعي — مع مجموعات العمرة", place: "مكة المكرمة • عمارة قريبة من الحرم", price: 100, old: 130, nights: 3, persons: "سرير واحد • غرفة رباعية مشتركة", tag: "الأكثر طلباً", details: "سرير مريح في غرفة رباعية مع مجموعات العمرة، تكييف وواي فاي وخدمة استقبال على مدار الساعة.", service: "hotels", room: "غرفة رباعية", beds: 4, method: "bed" },
  { id: "b3", title: "سرير ثلاثي — مع مجموعات العمرة", place: "مكة • العزيزية", price: 130, nights: 3, persons: "سرير واحد • غرفة ثلاثية مشتركة", tag: "توفير", details: "سرير في غرفة ثلاثية هادئة، مناسبة للأفراد، ومواقف قريبة.", service: "hotels", room: "غرفة ثلاثية", beds: 3, method: "bed" },
  { id: "b2", title: "سرير ثنائي — مع مجموعات العمرة", place: "المدينة المنورة • المنطقة المركزية", price: 150, old: 180, nights: 3, persons: "سرير واحد • غرفة ثنائية مشتركة", tag: "مميز", details: "سرير في غرفة ثنائية قريبة من المسجد النبوي مع خدمة غرف يومية.", service: "hotels", room: "غرفة مزدوجة", beds: 2, method: "bed" },
];
const roomOffers: Offer[] = [
  { id: "r1", title: "غرفة مفردة خاصة", place: "مكة المكرمة • 350 م عن الحرم", price: 220, old: 280, nights: 3, persons: "شخص واحد • غرفة خاصة", tag: "خاصة", details: "غرفة مفردة نظيفة خاصة بك، تكييف وواي فاي وخدمة استقبال على مدار الساعة.", service: "hotels", room: "غرفة مفردة", method: "room" },
  { id: "r2", title: "غرفة مزدوجة خاصة", place: "مكة المكرمة • قريبة من الحرم", price: 310, old: 390, nights: 3, persons: "شخصان • غرفة خاصة", tag: "الأكثر طلباً", details: "غرفة مزدوجة خاصة مع إفطار، تكييف وواي فاي.", service: "hotels", room: "غرفة مزدوجة", method: "room" },
  { id: "r3", title: "غرفة ثلاثية خاصة", place: "مكة • العزيزية", price: 420, nights: 3, persons: "3 أشخاص • غرفة خاصة", tag: "عائلية", details: "غرفة ثلاثية خاصة واسعة، مناسبة للعائلات الصغيرة.", service: "hotels", room: "غرفة ثلاثية", method: "room" },
  { id: "r4", title: "جناح خاص", place: "المدينة المنورة • المنطقة المركزية", price: 650, old: 750, nights: 2, persons: "شخصان • جناح خاص", tag: "مميز", details: "جناح هادئ خاص قريب من المسجد النبوي مع خدمة غرف يومية.", service: "hotels", room: "جناح", method: "room" },
];
const madinahOffers: Offer[] = [
  { id: "m1", title: "باص ذهاب وعودة — يوم واحد", place: "مكة ⇄ المدينة • باص مريح", price: 95, nights: 1, persons: "مقعد واحد • ذهاب وعودة", tag: "يومية", details: "انطلاق صباحي، زيارة المسجد النبوي ومسجد قباء، وعودة مسائية.", service: "madinah", room: "غرفة مفردة" },
  { id: "m2", title: "باص + فندق ليلة", place: "المدينة • فندق مركزي", price: 430, nights: 2, persons: "شخصان • نقل + فندق ليلة", tag: "متكاملة", details: "نقل مريح وإقامة ليلة في فندق مركزي، مع وقت كافٍ للزيارة والصلاة.", service: "madinah", room: "غرفة مزدوجة" },
  { id: "m3", title: "VIP — سيارة خاصة", place: "سيارة خاصة • حتى 6 أشخاص", price: 780, nights: 1, persons: "عائلة كاملة • سيارة خاصة VIP", tag: "VIP", details: "سيارة خاصة بسائق، مرونة كاملة في أوقات الانطلاق والعودة.", service: "madinah", room: "غرفة مزدوجة" },
];
const umrahOffers: Offer[] = [
  { id: "u1", title: "باقة اقتصادية", place: "المدينة ⇄ مكة • عمارة قريبة", price: 340, nights: 4, persons: "شخص واحد • سكن + نقل", tag: "اقتصادية", details: "تشمل: سكن قريب + نقل منظم بين المدينة ومكة + إرشاد بسيط لخطوات العمرة.", service: "umrah", room: "غرفة مفردة" },
  { id: "u2", title: "باقة مميزة", place: "المدينة ⇄ مكة • فندق قريب", price: 520, nights: 3, persons: "شخصان • نقل + فندق", tag: "متوازنة", details: "تشمل: إقامة مريحة + نقل منظم + إرشاد لخطوات العمرة + متابعة عبر واتساب.", service: "umrah", room: "غرفة مزدوجة" },
  { id: "u3", title: "باقة VIP", place: "فنادق 5 نجوم • سيارة خاصة", price: 1450, nights: 3, persons: "شخصان • خدمة كاملة", tag: "VIP", details: "تشمل: فنادق فاخرة + نقل خاص + متابعة شخصية طوال الرحلة.", service: "umrah", room: "جناح" },
];

/* زيارة المدينة: باقة افتراضية قبل اختيار باقة من القائمة */
const DEFAULT_MADINAH_PACKAGE: Offer = { id: "m-default", title: "باقة زيارة المدينة — باص ذهاب وعودة + فندق", place: "مكة ⇄ المدينة • باص + فندق", price: 215, nights: 1, persons: "شخص واحد • باص ذهاب وعودة + فندق", tag: "افتراضية", details: "باص ذهاب وعودة مريح مع إقامة فندقية في المدينة المنورة.", service: "madinah", room: "غرفة مزدوجة" };
function nightsWord(n: number): string { return n === 1 ? "ليلة" : "ليالٍ"; }
function daysWord(n: number): string { return n === 1 ? "يوم" : n === 2 ? "يومان" : "أيام"; }

async function api<T = any>(action: string, args: Record<string, unknown>): Promise<T> {
  const json = await realApiRequest<{ data?: T; error?: string }>("/actions", {
    method: "POST",
    body: { action, args },
  });
  return json.data as T;
}

async function apiRequest<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  let parsedBody: unknown = undefined;
  if (typeof options.body === "string") {
    try { parsedBody = JSON.parse(options.body); } catch { parsedBody = options.body; }
  } else if (options.body) {
    parsedBody = options.body;
  }
  const method = (options.method || "GET") as "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  return realApiRequest<T>(path, { method, body: parsedBody });
}

function Pill({ active, onClick, children }: { active?: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" onClick={onClick} className={`rounded-full border-[1.5px] px-4 py-2 text-[.88rem] font-bold transition ${active ? "bg-[var(--gold-main)] text-[#12221d] border-[var(--gold-main)]" : "bg-[var(--dark-input)] text-[#f3f4f6] border-[var(--gold-border)] hover:border-[var(--gold-main)]"}`}>{children}</button>;
}
function Label({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) { return <label className="mb-2 flex items-center gap-1.5 text-[.92rem] font-bold text-[#f3f4f6]"><span className="text-[var(--gold-main)]">{icon}</span>{children}</label>; }

export default function App() {
  const [lang, setLang] = useState<Lang>("ar");
  const t = dict[lang];
  const [service, setService] = useState<ServiceKey | null>(null);
  const [bookingMethod, setBookingMethod] = useState<BookingMethod | null>(null);
  const [bedRoomKey, setBedRoomKey] = useState<BedRoomKey>("quad");
  const [methodError, setMethodError] = useState(false);
  const [selectedOffer, setSelectedOffer] = useState<Offer | null>(null);
  const [beds, setBeds] = useState<number | "custom">(1);
  const [customBeds, setCustomBeds] = useState("12");
  const [room, setRoom] = useState("غرفة مزدوجة");
  const [checkIn, setCheckIn] = useState("");
  const [calendarOpen, setCalendarOpen] = useState(true);
  const [nights, setNights] = useState<number | "custom" | null>(1);
  const [customNights, setCustomNights] = useState("");
  const [nightsError, setNightsError] = useState(false);
  const [shake, setShake] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [doc, setDoc] = useState("");
  const [nationality, setNationality] = useState("");
  const [gender, setGender] = useState("ذكر");
  const [code, setCode] = useState("+966");
  const [phone, setPhone] = useState("");
  const [payment, setPayment] = useState(payments[0]);
  const [busy, setBusy] = useState(false);
  const [formMsg, setFormMsg] = useState("");
  const [saved, setSaved] = useState<any[]>([]);
  const [authUser, setAuthUser] = useState<any>(() => {
    try { return JSON.parse(localStorage.getItem("umrah_auth_user") || "null"); } catch { return null; }
  });
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authName, setAuthName] = useState("");
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  /* شاشة الدخول تُفتح من الرابط المباشر #admin فقط: لا زر ولا رابط لها في صفحة الزائر.
     أي هاش آخر أو بدون هاش يعرض صفحة الزائر. */
  const isAdminHash = () =>
    typeof window !== "undefined" && window.location.hash.replace(/^#\/?/, "").toLowerCase() === "admin";
  const [hashView, setHashView] = useState(isAdminHash);
  useEffect(() => {
    const sync = () => setHashView(isAdminHash());
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  const [authBusy, setAuthBusy] = useState(false);
  const [authMsg, setAuthMsg] = useState("");
  const [proxySaved, setProxySaved] = useState<any[]>([]);
  const [loadError, setLoadError] = useState("");
  /* ── الصفحات الثابتة والشبكات الاجتماعية وعروض الشركاء ── */
  type StaticPage = "home" | "about" | "policy" | "add-offer" | "contact";
  const [staticPage, setStaticPage] = useState<StaticPage>("home");
  const DEFAULT_SOCIAL_LINKS: Record<string, string> = {
    whatsapp: "https://wa.me/966535886495",
    facebook: "https://facebook.com/omrah.almuqim",
    instagram: "https://instagram.com/omrah.almuqim",
    tiktok: "https://tiktok.com/@omrah.almuqim",
    snapchat: "https://snapchat.com/add/omrah.almuqim",
    x: "https://x.com/omrah_almuqim",
    youtube: "https://youtube.com/@omrah-almuqim",
  };
  const [socialLinks, setSocialLinks] = useState<Record<string, string>>(DEFAULT_SOCIAL_LINKS);
  const [socialEdits, setSocialEdits] = useState<Record<string, string>>(DEFAULT_SOCIAL_LINKS);
  const [socialRecordId, setSocialRecordId] = useState<string | null>(null);
  const [socialMsg, setSocialMsg] = useState("");
  const [socialBusy, setSocialBusy] = useState(false);
  const socialItems = [
    { key: "whatsapp", label: "واتساب" },
    { key: "facebook", label: "فيسبوك" },
    { key: "instagram", label: "انستقرام" },
    { key: "tiktok", label: "تيك توك" },
    { key: "snapchat", label: "سناب شات" },
    { key: "x", label: "اكس (تويتر)" },
    { key: "youtube", label: "يوتيوب" },
  ];
  const [partnerOffers, setPartnerOffers] = useState<any[]>([]);
  const [offerForm, setOfferForm] = useState({ ownerName: "", offerType: "فندق", hotelName: "", city: "مكة", phone: "", bedPrice: "", roomPrice: "", description: "", notes: "" });
  const [offerMsg, setOfferMsg] = useState("");
  const [offerBusy, setOfferBusy] = useState(false);
  const [offerAdminMsg, setOfferAdminMsg] = useState("");
  function openStaticPage(page: StaticPage) {
    setStaticPage(page);
    window.setTimeout(() => { document.getElementById("static-top")?.scrollIntoView({ behavior: "smooth" }); window.scrollTo({ top: 0, behavior: "smooth" }); }, 60);
  }

  const [deceased, setDeceased] = useState("");
  const [proxyType, setProxyType] = useState("عن متوفى");
  const [proofVideo] = useState(true);
  const [proofCert] = useState(true);
  const [proxyName, setProxyName] = useState("");
  const [proxyPhone, setProxyPhone] = useState("");
  const [proxyBusy, setProxyBusy] = useState(false);
  const [proxyMsg, setProxyMsg] = useState("");
  const [activeBookingId, setActiveBookingId] = useState<string | null>(null);
  const [newPrice, setNewPrice] = useState("");
  const [adjustReason, setAdjustReason] = useState("");
  const [adjustNote, setAdjustNote] = useState("");
  const [adminMsg, setAdminMsg] = useState("");
  const [guestMsg, setGuestMsg] = useState("");
  const [adjustmentBusy, setAdjustmentBusy] = useState(false);
  const [showRejectInput, setShowRejectInput] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [previewAdjusted, setPreviewAdjusted] = useState<{ at: string; oldPrice: number; newPrice: number; reason: string; note: string } | null>(null);
  const [adjustedResultMsg, setAdjustedResultMsg] = useState("");
  const [showHotelAcceptInput, setShowHotelAcceptInput] = useState(false);
  const [hotelRoomNote, setHotelRoomNote] = useState("");
  const [showHotelRejectInput, setShowHotelRejectInput] = useState(false);
  const [hotelRejectReason, setHotelRejectReason] = useState("");
  const [hotelMsg, setHotelMsg] = useState("");
  const [delegates, setDelegates] = useState<Record<string, DelegateInfo>>(DELEGATE_DEFAULTS);
  const [delegateEdits, setDelegateEdits] = useState<Record<string, DelegateInfo>>(DELEGATE_DEFAULTS);
  const [delegateMsg, setDelegateMsg] = useState("");
  const [delegateBusy, setDelegateBusy] = useState(false);
  type GuestDraft = { localId: string; recordId: string | null; name: string; docType: string; docNumber: string; nationality: string; code: string; phone: string; dobDay: string; dobMonth: string; dobYear: string };
  const [docsOpen, setDocsOpen] = useState(false);
  const [guestDrafts, setGuestDrafts] = useState<GuestDraft[]>([]);
  const [docsMsg, setDocsMsg] = useState("");
  const [docsBusy, setDocsBusy] = useState(false);
  const [checkinBusy, setCheckinBusy] = useState(false);
  const [checkinMsg, setCheckinMsg] = useState("");
  const [checkinAdminAction, setCheckinAdminAction] = useState("");
  const [checkinAdminNote, setCheckinAdminNote] = useState("");
  const [ratingStars, setRatingStars] = useState(0);
  const [ratingNote, setRatingNote] = useState("");
  const [ratingBusy, setRatingBusy] = useState(false);
  const [ratingMsg, setRatingMsg] = useState("");
  const ratingAutoRef = useRef(false);
  const [activeProxyId, setActiveProxyId] = useState<string | null>(null);
  const [proxyRatingStars, setProxyRatingStars] = useState(0);
  const [proxyRatingNote, setProxyRatingNote] = useState("");
  const [proxyRatingBusy, setProxyRatingBusy] = useState(false);
  const [proxyRatingMsg, setProxyRatingMsg] = useState("");
  const [proxyNotes, setProxyNotes] = useState("");
  const [proxyPaymentRef, setProxyPaymentRef] = useState("");
  const [proxyPaymentReason, setProxyPaymentReason] = useState("");
  const [proxySelectedPerformers, setProxySelectedPerformers] = useState<string[]>([]);
  const [proxyExecProof, setProxyExecProof] = useState("");
  const [proxyDocsHaram, setProxyDocsHaram] = useState("");
  const [proxyDocsDuaa, setProxyDocsDuaa] = useState("");
  const [proxyDocsProof, setProxyDocsProof] = useState("");
  const [proxyShowCert, setProxyShowCert] = useState(false);
  const [proxyPerformerName, setProxyPerformerName] = useState("");
  const [proxyPerformerPhone, setProxyPerformerPhone] = useState("");
  const [proxyPerformerNationality, setProxyPerformerNationality] = useState("");
  const [proxyPerformersRecords, setProxyPerformersRecords] = useState<any[]>([]);
  const [proxyCertificates, setProxyCertificates] = useState<any[]>([]);
  const [nowTick, setNowTick] = useState(Date.now());

  /* ── الإدارات الأربع + قاعدة البيانات ── */
  type AdminTab = "bookings" | "delegates" | "programs" | "guests" | "database" | "permissions" | "social" | "offers";
  const [adminTab, setAdminTab] = useState<AdminTab>("bookings");
  /* ── نظام الصلاحيات للأدوار (اختيار تجريبي للدور — ليس تسجيل دخول حقيقي ولا يحمي البيانات) ── */
  type AdminRoleKey = "super_admin" | "bookings_manager" | "delegate" | "accountant" | "viewer";
  type DeptKey = "bookings" | "delegates" | "programs" | "guests" | "database" | "permissions" | "social" | "offers";
  type AdminSession = { id: string | null; name: string; role: AdminRoleKey; code: string; phone: string; program: string; allowedDepartments: DeptKey[] };
  const ROLE_LABELS: Record<AdminRoleKey, string> = { super_admin: "أدمن عام (مخوّل)", bookings_manager: "مدير إدارة الحجوزات", delegate: "مندوب البرنامج", accountant: "محاسب", viewer: "مشاهد" };
  const DEPT_LABELS: Record<DeptKey, string> = { bookings: "إدارة الحجوزات", delegates: "إدارة المناديب", programs: "إدارة البرامج والفنادق", guests: "إدارة الضيوف والوثائق", database: "قاعدة البيانات", permissions: "إدارة الصلاحيات", social: "الشبكات الاجتماعية", offers: "عروض الشركاء" };
  const ROLE_DEFAULT_DEPTS: Record<AdminRoleKey, DeptKey[]> = {
    super_admin: ["bookings", "delegates", "programs", "guests", "database", "permissions", "social", "offers"],
    bookings_manager: ["bookings"],
    delegate: ["bookings"],
    accountant: ["bookings", "database"],
    viewer: ["bookings", "delegates", "programs", "guests", "database"],
  };
  const DELEGATE_PROGRAM_SERVICES: Record<string, string> = { hotels: "فنادق وعمائر", madinah: "زيارة المدينة المنورة من مكة", umrah: "عروض العمرة من المدينة المنورة" };
  const [currentAdmin, setCurrentAdmin] = useState<AdminSession | null>(null);
  const [loginRole, setLoginRole] = useState<AdminRoleKey>("viewer");
  const [loginName, setLoginName] = useState("");
  const [loginCode, setLoginCode] = useState("");
  const [loginProgram, setLoginProgram] = useState("hotels");
  const [loginMsg, setLoginMsg] = useState("");
  const [loginBusy, setLoginBusy] = useState(false);
  const [adminsRecords, setAdminsRecords] = useState<any[]>([]);
  const [permissionsLog, setPermissionsLog] = useState<any[]>([]);
  const [permForm, setPermForm] = useState<{ recordId: string; name: string; phone: string; role: AdminRoleKey; code: string; allowedDepartments: DeptKey[]; active: boolean }>({ recordId: "", name: "", phone: "", role: "viewer", code: "", allowedDepartments: [...ROLE_DEFAULT_DEPTS.viewer], active: true });
  const [permMsg, setPermMsg] = useState("");
  const [permBusy, setPermBusy] = useState(false);
  const [permSearch, setPermSearch] = useState("");
  const isSuperAdmin = currentAdmin?.role === "super_admin";
  const canEditBookings = !!currentAdmin && (isSuperAdmin || currentAdmin.role === "bookings_manager");
  const canEditPrice = canEditBookings;
  const canManageDelegates = !!isSuperAdmin;
  const canManagePrograms = !!isSuperAdmin;
  const canManageGuests = !!isSuperAdmin;
  const canManagePermissions = !!isSuperAdmin;
  const canConfirmCheckin = !!currentAdmin && (isSuperAdmin || currentAdmin.role === "delegate" || currentAdmin.role === "bookings_manager");
  const canViewPrices = !!currentAdmin && currentAdmin.role !== "delegate";
  const hasDept = (d: DeptKey) => !!currentAdmin && currentAdmin.allowedDepartments.includes(d);
  const delegateCanForBooking = (booking: any) => {
    if (!currentAdmin) return false;
    if (isSuperAdmin) return true;
    if (currentAdmin.role !== "delegate") return false;
    return delegateKeyFromServiceLabel(booking?.value?.service) === currentAdmin.program;
  };
  async function logPermissionAction(action: string, department: string, bookingId?: string, actor?: AdminSession | null) {
    const who = actor ?? currentAdmin;
    if (!who) return;
    try {
      await api("records.create", { collection: "permissions_log", idempotency_key: `plog-${Date.now()}-${Math.random().toString(36).slice(2)}`, value: { admin_id: who.id || who.name, admin_name: who.name, admin_role: who.role, action, department, booking_id: bookingId || "", created_at: new Date().toISOString() } });
      try { const l = await api("records.list", { collection: "permissions_log" }); setPermissionsLog(l.records || []); } catch { /* يبقى السجل الحالي */ }
    } catch { /* تسجيل السجل لا يوقف الإجراء الأساسي */ }
  }
  async function enterAsRole() {
    if (!loginName.trim()) { setLoginMsg("أدخل الاسم أولاً."); return; }
    if (!loginCode.trim()) { setLoginMsg("أدخل كلمة المرور أو كود الدخول."); return; }
    setLoginBusy(true); setLoginMsg("");
    try {
      const response = await apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify({ name: loginName.trim(), password: loginCode }),
      });
      localStorage.setItem("umrah_auth_token", response.token);
      localStorage.setItem("umrah_auth_user", JSON.stringify(response.user));
    } catch (error) {
      setLoginMsg(error instanceof Error ? error.message : "فشل تسجيل الدخول.");
      setLoginBusy(false);
      return;
    }
    const match: any = adminsRecords.find((r: any) => String(r.value?.name || "").trim() === loginName.trim() && String(r.value?.role || "") === loginRole);
    if (match && match.value?.active === false) { setLoginMsg("هذا الحساب موقوف — راجع الأدمن العام."); setLoginBusy(false); return; }
    const allowed: DeptKey[] = Array.isArray(match?.value?.allowedDepartments) && match.value.allowedDepartments.length ? match.value.allowedDepartments.filter((d: string) => (Object.keys(DEPT_LABELS) as string[]).includes(d)) : [...ROLE_DEFAULT_DEPTS[loginRole]];
    const session: AdminSession = { id: match ? match.id : null, name: loginName.trim(), role: loginRole, code: loginCode.trim(), phone: String(match?.value?.phone || ""), program: loginRole === "delegate" ? loginProgram : "", allowedDepartments: allowed };
    setCurrentAdmin(session);
    const first = allowed.find(d => d !== "permissions") as AdminTab | undefined;
    if (first) setAdminTab(first);
    try {
      if (match) await api("records.replace", { collection: "admins", id: match.id, value: { ...match.value, last_login: new Date().toISOString() } });
      await api("records.create", { collection: "permissions_log", idempotency_key: `plog-login-${Date.now()}-${Math.random().toString(36).slice(2)}`, value: { admin_id: session.id || session.name, admin_name: session.name, admin_role: session.role, action: "دخول حسب الدور", department: "permissions", booking_id: "", created_at: new Date().toISOString() } });
      await reloadAdminLists();
    } catch { /* الدخول التجريبي لا يتوقف على حفظ السجل */ }
    setLoginBusy(false);
    document.getElementById("admin")?.scrollIntoView({ behavior: "smooth" });
  }
  function exitRole() { setCurrentAdmin(null); setLoginMsg(""); }
  const DEFAULT_AUTHORIZED: any[] = [
    { id: "default-super", value: { name: "الأدمن العام", phone: "+966535886495", role: "super_admin", code: "", allowedDepartments: [...ROLE_DEFAULT_DEPTS.super_admin], active: true, last_login: "" } },
    { id: "default-bookings", value: { name: "مدير الحجوزات", phone: "", role: "bookings_manager", code: "", allowedDepartments: [...ROLE_DEFAULT_DEPTS.bookings_manager], active: true, last_login: "" } },
    { id: "default-delegate", value: { name: "مندوب الفندق", phone: "+966535886495", role: "delegate", code: "", allowedDepartments: [...ROLE_DEFAULT_DEPTS.delegate], active: true, last_login: "" } },
    { id: "default-accountant", value: { name: "المحاسب", phone: "", role: "accountant", code: "", allowedDepartments: [...ROLE_DEFAULT_DEPTS.accountant], active: true, last_login: "" } },
    { id: "default-viewer", value: { name: "مشاهد", phone: "", role: "viewer", code: "", allowedDepartments: [...ROLE_DEFAULT_DEPTS.viewer], active: true, last_login: "" } },
  ];
  const displayAdmins = adminsRecords.length ? adminsRecords : DEFAULT_AUTHORIZED;
  const filteredAuthorized = displayAdmins.filter((r: any) => {
    const q = permSearch.trim();
    if (!q) return true;
    return String(r.value?.name || "").includes(q) || String(r.value?.phone || "").includes(q) || ROLE_LABELS[(r.value?.role || "viewer") as AdminRoleKey]?.includes(q);
  });
  function startEditAuthorized(r: any) {
    const v = r.value || {};
    setPermForm({ recordId: String(r.id || "").startsWith("default-") ? "" : String(r.id || ""), name: String(v.name || ""), phone: String(v.phone || ""), role: (String(v.role || "viewer") as AdminRoleKey), code: String(v.code || ""), allowedDepartments: Array.isArray(v.allowedDepartments) && v.allowedDepartments.length ? [...v.allowedDepartments] : [...ROLE_DEFAULT_DEPTS[(String(v.role || "viewer") as AdminRoleKey)]], active: v.active !== false });
    setPermMsg("");
    document.getElementById("perm-form")?.scrollIntoView({ behavior: "smooth" });
  }
  function togglePermDept(d: DeptKey) {
    setPermForm(prev => ({ ...prev, allowedDepartments: prev.allowedDepartments.includes(d) ? prev.allowedDepartments.filter(x => x !== d) : [...prev.allowedDepartments, d] }));
  }
  async function saveAuthorizedPerson() {
    if (!canManagePermissions) { setPermMsg("ليس لديك صلاحية — الأدمن العام فقط يغيّر الصلاحيات."); return; }
    if (!permForm.name.trim()) { setPermMsg("أدخل اسم الشخص المخوّل."); return; }
    if (!permForm.phone.trim()) { setPermMsg("أدخل جوال الشخص المخوّل."); return; }
    if (!permForm.allowedDepartments.length) { setPermMsg("اختر إدارة واحدة على الأقل."); return; }
    setPermBusy(true); setPermMsg("");
    try {
      const value = { name: permForm.name.trim(), phone: permForm.phone.trim(), role: permForm.role, code: permForm.code.trim(), allowedDepartments: permForm.allowedDepartments, active: permForm.active, last_login: "" };
      if (permForm.recordId) await api("records.replace", { collection: "admins", id: permForm.recordId, value });
      else await api("records.create", { collection: "admins", idempotency_key: `admin-${Date.now()}-${Math.random().toString(36).slice(2)}`, value });
      await logPermissionAction(permForm.recordId ? "تعديل صلاحيات" : "إضافة شخص مخوّل", "permissions");
      await reloadAdminLists();
      setPermMsg("تم حفظ الشخص المخوّل.");
      setPermForm({ recordId: "", name: "", phone: "", role: "viewer", code: "", allowedDepartments: [...ROLE_DEFAULT_DEPTS.viewer], active: true });
    } catch (e) { setPermMsg(e instanceof Error ? e.message : "تعذر حفظ الشخص المخوّل."); }
    setPermBusy(false);
  }
  async function toggleAuthorizedActive(r: any) {
    if (!canManagePermissions) { setPermMsg("ليس لديك صلاحية — الأدمن العام فقط يغيّر الصلاحيات."); return; }
    const isDefault = String(r.id || "").startsWith("default-");
    setPermBusy(true); setPermMsg("");
    try {
      const v = r.value || {};
      const nextActive = v.active === false;
      const value = { ...v, active: nextActive };
      if (!isDefault && r.id) await api("records.replace", { collection: "admins", id: r.id, value });
      else await api("records.create", { collection: "admins", idempotency_key: `admin-toggle-${Date.now()}-${Math.random().toString(36).slice(2)}`, value });
      await logPermissionAction(nextActive ? "تفعيل حساب" : "إيقاف حساب", "permissions");
      await reloadAdminLists();
      setPermMsg(nextActive ? "تم تفعيل الحساب." : "تم إيقاف الحساب.");
    } catch (e) { setPermMsg(e instanceof Error ? e.message : "تعذر تغيير حالة الحساب."); }
    setPermBusy(false);
  }
  const [adminBookingSearch, setAdminBookingSearch] = useState("");
  const [adminGuestSearch, setAdminGuestSearch] = useState("");
  const [adminDelegateSearch, setAdminDelegateSearch] = useState("");
  const [adminProgramSearch, setAdminProgramSearch] = useState("");
  const [adminPrograms, setAdminPrograms] = useState<any[]>([]);
  const [adminDelegates, setAdminDelegates] = useState<any[]>([]);
  const [allGuests, setAllGuests] = useState<any[]>([]);
  const [adminListMsg, setAdminListMsg] = useState("");
  const [adminBookingId, setAdminBookingId] = useState<string | null>(null);
  const [adminBookingStatus, setAdminBookingStatus] = useState("pending_review");
  const [adminBookingPrice, setAdminBookingPrice] = useState("");
  const [adminBookingReason, setAdminBookingReason] = useState("");
  const [adminBookingMsg, setAdminBookingMsg] = useState("");
  const [adminBookingBusy, setAdminBookingBusy] = useState(false);
  const [delegateForm, setDelegateForm] = useState({ recordId: "", baseKey: "", name: "", phone: "", sectionKey: "hotels", sectionLabel: "فندق", active: true });
  const [delegateAdminMsg, setDelegateAdminMsg] = useState("");
  const [delegateAdminBusy, setDelegateAdminBusy] = useState(false);
  const [programForm, setProgramForm] = useState({ recordId: "", baseId: "", section: "فندق", name: "", baseBedPrice: "100", privateRoomPrice: "220", nightsDefault: "1", description: "", active: true, isFeatured: false, sortOrder: "0" });
  const [programMsg, setProgramMsg] = useState("");
  const [programBusy, setProgramBusy] = useState(false);
  const [guestAdminMsg, setGuestAdminMsg] = useState("");
  const [guestAdminBusy, setGuestAdminBusy] = useState(false);
  const [exportJson, setExportJson] = useState("");
  const [exportMsg, setExportMsg] = useState("");
  const exportRef = useRef<HTMLTextAreaElement>(null);
  const DEFAULT_PROGRAMS = [
    { id: "default-hotels-bed", section: "فندق", name: "فنادق وعمائر — حجز بالسرير", baseBedPrice: 100, tripleMultiplier: 1.30, doubleMultiplier: 1.50, quintupleMultiplier: 0.90, privateRoomPrice: 220, nightsDefault: 1, active: true, description: "سرير في غرفة مشتركة مع مجموعات العمرة." },
    { id: "default-hotels-room", section: "فندق", name: "فنادق وعمائر — غرفة خاصة", baseBedPrice: 100, tripleMultiplier: 1.30, doubleMultiplier: 1.50, quintupleMultiplier: 0.90, privateRoomPrice: 220, nightsDefault: 1, active: true, description: "غرفة خاصة مفردة أو مزدوجة أو ثلاثية أو جناح." },
    { id: "default-madinah", section: "زيارة", name: "زيارة المدينة المنورة من مكة", baseBedPrice: 100, tripleMultiplier: 1.30, doubleMultiplier: 1.50, quintupleMultiplier: 0.90, privateRoomPrice: 430, nightsDefault: 1, active: true, description: "باص ذهاب وعودة + فندق في المدينة." },
    { id: "default-umrah", section: "عمرة", name: "عروض العمرة من المدينة المنورة", baseBedPrice: 100, tripleMultiplier: 1.30, doubleMultiplier: 1.50, quintupleMultiplier: 0.90, privateRoomPrice: 520, nightsDefault: 1, active: true, description: "باقة عمرة متكاملة: سكن + نقل + إرشاد." },
    { id: "default-proxy", section: "عمرة", name: "عمرة بالإنابة", baseBedPrice: 380, tripleMultiplier: 1.30, doubleMultiplier: 1.50, quintupleMultiplier: 0.90, privateRoomPrice: 380, nightsDefault: 1, active: true, description: "سعر باقة العمرة بالإنابة — يظهر في نموذج الإنابة ويُعدَّل من هنا." },
  ];
  const DEFAULT_DELEGATES = [
    { id: "default-hotels", sectionKey: "hotels", sectionLabel: "فندق", name: DELEGATE_DEFAULTS.hotels.name, phone: DELEGATE_DEFAULTS.hotels.phone, active: true },
    { id: "default-madinah", sectionKey: "madinah", sectionLabel: "زيارة", name: DELEGATE_DEFAULTS.madinah.name, phone: DELEGATE_DEFAULTS.madinah.phone, active: true },
    { id: "default-umrah", sectionKey: "umrah", sectionLabel: "عمرة", name: DELEGATE_DEFAULTS.umrah.name, phone: DELEGATE_DEFAULTS.umrah.phone, active: true },
  ];
  const displayDelegates = useMemo(() => {
    const merged = DEFAULT_DELEGATES.map(d => {
      const override = adminDelegates.find((r: any) => String(r.value?.baseKey || r.value?.sectionKey || "") === d.sectionKey);
      if (!override) return { ...d, recordId: null as string | null };
      return { id: d.id, sectionKey: d.sectionKey, sectionLabel: String(override.value?.sectionLabel || d.sectionLabel), name: String(override.value?.name || d.name), phone: String(override.value?.phone || d.phone), active: override.value?.active !== false, recordId: override.id as string };
    });
    const extras = adminDelegates.filter((r: any) => !DEFAULT_DELEGATES.some(d => d.sectionKey === String(r.value?.baseKey || r.value?.sectionKey || ""))).map((r: any) => ({ id: `extra-${r.id}`, sectionKey: String(r.value?.sectionKey || ""), sectionLabel: String(r.value?.sectionLabel || ""), name: String(r.value?.name || ""), phone: String(r.value?.phone || ""), active: r.value?.active !== false, recordId: r.id as string }));
    return [...merged, ...extras];
  }, [adminDelegates]);
  const displayPrograms = useMemo(() => {
    const merged = DEFAULT_PROGRAMS.map(d => {
      const override = adminPrograms.find((r: any) => String(r.value?.baseId || "") === d.id);
      if (!override) return { ...d, recordId: null as string | null };
      const v = override.value || {};
      return { id: d.id, section: String(v.section || d.section), name: String(v.name || d.name), baseBedPrice: Number(v.baseBedPrice ?? d.baseBedPrice), tripleMultiplier: 1.30, doubleMultiplier: 1.50, quintupleMultiplier: 0.90, privateRoomPrice: Number(v.privateRoomPrice ?? d.privateRoomPrice), nightsDefault: Number(v.nightsDefault ?? d.nightsDefault), active: v.active !== false, description: String(v.description || d.description), is_featured: v.is_featured === true || Number(v.is_featured) === 1, sort_order: Number(v.sort_order ?? 0) || 0, recordId: override.id as string };
    });
    const extras = adminPrograms.filter((r: any) => !DEFAULT_PROGRAMS.some(d => d.id === String(r.value?.baseId || ""))).map((r: any) => ({ id: `extra-${r.id}`, section: String(r.value?.section || ""), name: String(r.value?.name || ""), baseBedPrice: Number(r.value?.baseBedPrice || 0), tripleMultiplier: 1.30, doubleMultiplier: 1.50, quintupleMultiplier: 0.90, privateRoomPrice: Number(r.value?.privateRoomPrice || 0), nightsDefault: Number(r.value?.nightsDefault || 1), active: r.value?.active !== false, description: String(r.value?.description || ""), is_featured: r.value?.is_featured === true || Number(r.value?.is_featured) === 1, sort_order: Number(r.value?.sort_order ?? 0) || 0, recordId: r.id as string }));
    return [...merged, ...extras];
  }, [adminPrograms]);
  const proxyPrice = (() => { const p: any = displayPrograms.find((x: any) => x.id === "default-proxy"); return p ? Number(p.privateRoomPrice || 380) : 380; })();
  const DEFAULT_PROXY_PERFORMERS = [
    { id: "default-performer-1", name: "مؤدٍ ١", phone: "+966500000001", nationality: "—", totalUmrahs: 0, avgRating: "—", available: true, recordId: null as string | null },
    { id: "default-performer-2", name: "مؤدٍ ٢", phone: "+966500000002", nationality: "—", totalUmrahs: 0, avgRating: "—", available: true, recordId: null as string | null },
    { id: "default-performer-3", name: "مؤدٍ ٣", phone: "+966500000003", nationality: "—", totalUmrahs: 0, avgRating: "—", available: true, recordId: null as string | null },
  ];
  const displayProxyPerformers = useMemo(() => {
    const submittedRatings = proxySaved.filter((r: any) => r.value?.delegateRating?.status === "submitted" && r.value?.performerId);
    const statsFor = (pid: string) => {
      const list = submittedRatings.filter((r: any) => String(r.value.performerId) === pid);
      const done = proxySaved.filter((r: any) => String(r.value?.performerId || "") === pid && r.value?.executionCompletedAt).length;
      return { total: done, avg: list.length ? (list.reduce((s: number, r: any) => s + Number(r.value.delegateRating.stars || 0), 0) / list.length).toFixed(1) : "—" };
    };
    const merged = DEFAULT_PROXY_PERFORMERS.map(d => {
      const ov: any = proxyPerformersRecords.find((r: any) => String(r.value?.baseId || "") === d.id);
      const st = statsFor(d.id);
      if (!ov) return { ...d, totalUmrahs: st.total, avgRating: st.avg };
      return { id: d.id, name: String(ov.value?.name || d.name), phone: String(ov.value?.phone || d.phone), nationality: String(ov.value?.nationality || d.nationality), totalUmrahs: st.total, avgRating: st.avg, available: ov.value?.available !== false, recordId: ov.id as string };
    });
    const extras = proxyPerformersRecords.filter((r: any) => !DEFAULT_PROXY_PERFORMERS.some(d => d.id === String(r.value?.baseId || ""))).map((r: any) => { const st = statsFor(String(r.id)); return { id: `extra-${r.id}`, name: String(r.value?.name || ""), phone: String(r.value?.phone || ""), nationality: String(r.value?.nationality || ""), totalUmrahs: st.total, avgRating: st.avg, available: r.value?.available !== false, recordId: r.id as string }; });
    return [...merged, ...extras];
  }, [proxyPerformersRecords, proxySaved]);
  const guestDocComplete = (g: any) => {
    const v = g.value || g;
    return Boolean(String(v.name || "").trim() && String(v.docNumber || "").trim() && String(v.nationality || "").trim() && String(v.phone || "").trim() && String(v.dobDay || "").trim() && String(v.dobMonth || "").trim() && String(v.dobYear || "").trim());
  };
  const delegateStats = (sectionKey: string) => {
    const list = saved.filter((r: any) => delegateKeyFromServiceLabel(r.value?.service) === sectionKey);
    const rated = list.filter((r: any) => r.value?.delegateRating?.status === "submitted" && typeof r.value.delegateRating.stars === "number");
    const avg = rated.length ? (rated.reduce((s: number, r: any) => s + Number(r.value.delegateRating.stars || 0), 0) / rated.length).toFixed(1) : "—";
    return { total: list.length, avg, ratedCount: rated.length };
  };
  const TABLE_SCHEMAS = [
    { name: "bookings", label: "الحجوزات", desc: "سجل الحجز الرئيسي لكل ضيف: الخدمة والعرض والتواريخ والقيمة والحالة والمندوب المسؤول.", fields: "id, guest_name, guest_phone, service, offer, booking_date_greg, booking_date_hijri, nights, checkout_date, room_type, beds_count, base_price, final_price, status, delegate_id, created_at" },
    { name: "booking_stages", label: "مراحل الحجز", desc: "المراحل الست لكل حجز: حجز ← إدارة ← مندوب ← تعديل ← ضيف ← إدارة ومندوب، مع من نفّذ المرحلة وسببها.", fields: "id, booking_id, stage (حجز/إدارة/مندوب/تعديل/ضيف/إدارة ومندوب), actor, action, reason, created_at" },
    { name: "price_modifications", label: "تعديلات الأسعار", desc: "كل تعديل على قيمة الحجز من الإدارة، مع القيمة القديمة والجديدة وسبب التعديل وقرار الضيف.", fields: "id, booking_id, old_price, new_price, reason, by_admin, guest_decision (موافق/رفض/إعادة حجز), created_at" },
    { name: "delegates", label: "المناديب", desc: "المناديب الثلاثة: مندوب الفندق ومندوب الزيارة ومندوب العمرة، مع القسم والنشاط ومتوسط التقييم.", fields: "id, name, phone, section (فندق/زيارة/عمرة), avg_rating, total_bookings, active" },
    { name: "programs", label: "البرامج والفنادق", desc: "الفنادق والعمائر وبرامج الزيارة والعمرة، مع أسعار السرير والغرفة الخاصة ومعاملات الغرف.", fields: "id, section, name, base_bed_price_quad, triple_multiplier 1.30, double_multiplier 1.50, quintuple_multiplier 0.90, private_room_price, nights_default 1, active" },
    { name: "guests", label: "الضيوف والوثائق", desc: "بيانات كل ضيف في الحجز ووثيقته الثبوتية وتاريخ ميلاده وحالة وثائقه.", fields: "id, booking_id, name, doc_type (إقامة/جواز/تأشيرة), doc_number, nationality, phone, birth_day, birth_month, birth_year, doc_image, status" },
    { name: "checkins", label: "تأكيد الدخول", desc: "تأكيد الدخول التلقائي بعد ساعة من الدخول، مع وقت الإرسال ورد المندوب.", fields: "id, booking_id, scheduled_at (دخول+1 ساعة), sent_at, delegate_response (وصل/لم يصل), responded_at" },
    { name: "ratings", label: "التقييمات", desc: "تقييم الضيف لمندوب البرنامج من 1 إلى 5، مع الملاحظة وعدد مرات الإرسال وحالة التقييم.", fields: "id, booking_id, delegate_id, stars 1-5, note_max_100, sent_count (1-3), status (مرسل/مقيّم/تخطي/توقف)" },
    { name: "whatsapp_logs", label: "سجل واتساب", desc: "الرسائل الجاهزة التي تُفتح عبر واتساب: تعديل سعر، دخول، تقييم، وثائق — تُسجّل كقالب ورسالة هنا عند الإرسال من الإدارة.", fields: "id, booking_id, to_phone, template (تعديل سعر/دخول/تقييم/وثائق), message, status, sent_at" },
    { name: "admins", label: "الأشخاص المخوّلون", desc: "الأدمن العام ومدير الحجوزات والمندوب والمحاسب والمشاهد، مع الدور والإدارات المسموحة وحالة الحساب وآخر دخول.", fields: "id, name, phone, role (super_admin/bookings_manager/delegate/accountant/viewer), code, allowed_departments (قائمة), active, last_login" },
    { name: "permissions_log", label: "سجل العمليات", desc: "يسجّل كل إجراء: من سوّى ماذا وفي أي إدارة وعلى أي حجز ومتى — خصوصاً أي تعديل على الصلاحيات.", fields: "id, admin_id, admin_name, admin_role, action, department, booking_id, created_at" },
    { name: "proxy_performers", label: "مؤدو العمرة بالإنابة", desc: "المؤدون المتاحون للعمرة بالإنابة: الاسم والجوال والجنسية وعدد العمرات المنفذة ومتوسط التقييم وحالة الإتاحة.", fields: "id, name, phone, nationality, total_umrahs, avg_rating, available" },
    { name: "proxy_certificates", label: "شهادات العمرة بالإنابة", desc: "شهادة لكل عمرة بالإنابة مكتملة: من أُديت عنه، والمؤدي، وطالب العمرة، وتاريخ التنفيذ ميلادي وهجري، ورقم الشهادة، ووقت الإصدار.", fields: "id, booking_id, deceased_name, performer_id, requester_name, execution_date_greg, execution_date_hijri, certificate_number, issued_at" },
    { name: "offers", label: "عروض الشركاء", desc: "عروض أصحاب الفنادق والعمائر ومقدمي البرامج المرسلة من نموذج «أضف عرضك معنا»، وتراجعها الإدارة قبل أي نشر.", fields: "id, owner_name, offer_type, hotel_name, city, phone, bed_price, room_price, description, notes, status, created_at" },
    { name: "site_settings", label: "إعدادات الموقع", desc: "روابط الشبكات الاجتماعية المعتمدة في الفوتر وصفحة التواصل، يعدّلها الأدمن العام وتتحدث تلقائياً.", fields: "id, type, whatsapp, facebook, instagram, tiktok, snapchat, x, youtube" },
  ];

  const bedCount = beds === "custom" ? Math.max(1, parseInt(customBeds || "1", 10) || 1) : beds;
  const effectiveNights = nights === "custom" ? (customNights.trim() ? Math.max(1, parseInt(customNights, 10) || 0) || null : null) : nights;
  const checkout = useMemo(() => {
    if (!effectiveNights) return "";
    const base = checkIn || CALENDAR[0].iso;
    const d = parseDate(base);
    if (!d) return "";
    d.setDate(d.getDate() + effectiveNights);
    return toISODate(d);
  }, [checkIn, effectiveNights]);
  const serviceInfo = services.find(s => s.key === service);
  const serviceLabel = serviceInfo ? serviceInfo.ar : "—";
  const methodLabel = bookingMethod === "bed" ? "بالسرير — مع مجموعة عمرة" : bookingMethod === "room" ? "الحجز بالغرفة — غرف خاصة" : "";
  const bedRoomInfo = bedRoomTypes.find(b => b.key === bedRoomKey) ?? bedRoomTypes[0];
  /* سعر السرير المحسوب بالمعادلة: الأساس (رباعية) × المعامل حسب نوع الغرفة */
  const perBedPrice = Math.round(BASE_BED_PRICE * bedRoomInfo.multiplier);
  /* زيارة المدينة: الباقة الفعالة (المختارة أو الافتراضية) — الإجمالي = سعر الليلة × الليالي */
  const effectiveMadinahPackage: Offer | null = service === "madinah" ? (selectedOffer ?? DEFAULT_MADINAH_PACKAGE) : null;
  const madinahNights = effectiveNights ?? 1;
  const programDays = madinahNights + 1;
  const madinahTotal = effectiveMadinahPackage ? effectiveMadinahPackage.price * madinahNights : 0;
  /* الإجمالي: فنادق = سعر العرض × الليالي | زيارة المدينة = سعر الليلة × الليالي | عمرة = سعر الباقة */
  const total = service === "madinah" ? (effectiveMadinahPackage ? madinahTotal : 0) : service === "hotels" && bookingMethod === "bed" ? (effectiveNights ? perBedPrice * bedCount * effectiveNights : 0) : selectedOffer ? (service === "hotels" ? (effectiveNights ? selectedOffer.price * effectiveNights : 0) : selectedOffer.price) : 0;
  const selectedDay = CALENDAR.find(c => c.iso === checkIn);
  const checkInGreg = selectedDay ? selectedDay.gregFull : gregLine(checkIn);
  const checkInHijri = selectedDay ? selectedDay.hijriFull : hijriLine(checkIn);
  const checkoutGreg = gregLine(checkout);
  const checkoutHijri = hijriLine(checkout);
  const activeBooking = useMemo(() => {
    if (!saved.length) return null;
    if (activeBookingId) return saved.find((r: any) => r.id === activeBookingId) ?? null;
    const sorted = [...saved].sort((a: any, b: any) => String(b.value?.createdAt || "").localeCompare(String(a.value?.createdAt || "")));
    return sorted[0] ?? null;
  }, [saved, activeBookingId]);
  const activeProxy: any = useMemo(() => {
    if (!proxySaved.length) return null;
    if (activeProxyId) return proxySaved.find((r: any) => r.id === activeProxyId) ?? null;
    const sorted = [...proxySaved].sort((a: any, b: any) => String(b.value?.createdAt || "").localeCompare(String(a.value?.createdAt || "")));
    return sorted[0] ?? null;
  }, [proxySaved, activeProxyId]);
  useEffect(() => {
    if (!activeProxyId && proxySaved.length) {
      const sorted = [...proxySaved].sort((a: any, b: any) => String(b.value?.createdAt || "").localeCompare(String(a.value?.createdAt || "")));
      if (sorted[0]) setActiveProxyId(sorted[0].id);
    }
  }, [proxySaved, activeProxyId]);
  const bookingStatus: string = activeBooking?.value?.bookingStatus || "pending_review";
  const priceHistory: any[] = Array.isArray(activeBooking?.value?.priceHistory) ? activeBooking.value.priceHistory : [];
  const pendingEntry = [...priceHistory].reverse().find((e: any) => e.outcome === "pending");
  const displayAdjusted = previewAdjusted ? { ...previewAdjusted, outcome: "pending", isPreview: true } : pendingEntry ? { ...pendingEntry, isPreview: false } : null;
  const adjustedOldPrice = displayAdjusted ? Number(displayAdjusted.oldPrice || 0) : 0;
  const adjustedNewPrice = displayAdjusted ? Number(displayAdjusted.newPrice || 0) : 0;
  const adjustedDiff = adjustedNewPrice - adjustedOldPrice;
  const activeDelegateKey = activeBooking ? delegateKeyFromServiceLabel(activeBooking.value?.service) : null;
  const activeDelegate: DelegateInfo | null = activeDelegateKey ? (delegates[activeDelegateKey] ?? DELEGATE_DEFAULTS[activeDelegateKey]) : null;
  const activeDelegateMeta = activeDelegateKey ? DELEGATE_META[activeDelegateKey] : null;
  const needsHotelApproval = activeDelegateKey !== null;
  const delegateStageLabel = activeDelegateMeta ? `${activeDelegateMeta.title} — ${activeDelegateMeta.action}` : "المندوب";
  const delegateFinalLabel = activeDelegateMeta ? `إدارة + ${activeDelegateMeta.title}` : "الإدارة والمندوب";
  const lastRebookIdx = priceHistory.reduce((acc: number, e: any, i: number) => e.outcome === "rebooked" ? i : acc, -1);
  const hasHotelPreApproval = priceHistory.slice(lastRebookIdx + 1).some((e: any) => e.outcome === "hotel_pre_approved");
  const checkinConfirmation: any = activeBooking?.value?.checkinConfirmation || null;
  const checkinStatus: string = checkinConfirmation?.status || "";
  const checkinAutoRef = useRef(false);
  const checkinEntryTime: Date | null = (() => { const d = parseDate(String(activeBooking?.value?.checkIn || "")); if (!d) return null; d.setHours(16, 0, 0, 0); return d; })();
  const checkinTargetTime: Date | null = checkinEntryTime ? new Date(checkinEntryTime.getTime() + 3600000) : null;
  const checkinRemainingMs = checkinTargetTime ? checkinTargetTime.getTime() - nowTick : 0;
  const checkinCountdownText = !checkinTargetTime ? "—" : checkinRemainingMs > 0 ? `${Math.floor(checkinRemainingMs / 3600000)} ساعة و ${Math.floor((checkinRemainingMs % 3600000) / 60000)} دقيقة` : "حان وقت الإرسال";
  const checkinMessageText = checkinConfirmation?.message || (activeBooking ? `تأكيد دخول: هل وصل الضيف ${activeBooking.value?.firstName || ""} لحجزه رقم #${activeBooking.id}؟ — اضغط: نعم وصل ✓ / لا لم يصل ✕` : "");
  const ratingInfo: any = activeBooking?.value?.delegateRating || null;
  const ratingStatus: string = ratingInfo?.status || "";
  const ratingSentCount: number = Number(ratingInfo?.sentCount || 0);
  const ratingTargetName: string = ratingInfo?.targetName || activeDelegate?.name || String(activeBooking?.value?.delegateName || "");
  const ratingFirstSendTime: Date | null = checkinEntryTime ? new Date(checkinEntryTime.getTime() + 5 * 3600000) : null;
  const ratingNextSendTime: Date | null = ratingStatus === "submitted" || ratingStatus === "skipped" || ratingSentCount >= 3 ? null : ratingInfo?.lastSentAt ? new Date(new Date(ratingInfo.lastSentAt).getTime() + 5 * 3600000) : ratingFirstSendTime;
  const ratingRemainingMs = ratingNextSendTime ? ratingNextSendTime.getTime() - nowTick : 0;
  const ratingCountdownText = !ratingNextSendTime ? "—" : ratingRemainingMs > 0 ? `${Math.floor(ratingRemainingMs / 3600000)} ساعة و ${Math.floor((ratingRemainingMs % 3600000) / 60000)} دقيقة` : "حان وقت الإرسال";
  const ratingLabels: Record<number, string> = { 1: "سيئ جداً", 2: "سيئ", 3: "مقبول", 4: "جيد", 5: "ممتاز" };
  const RATING_MAX_SENDS = 3;
  const ratingClosed = ratingStatus === "submitted" || ratingStatus === "skipped";
  const ratingAutoStopped = ratingClosed || ratingSentCount >= RATING_MAX_SENDS;
  const bookingCheckoutDate = parseDate(String(activeBooking?.value?.checkout || ""));
  const bookingClosed = checkinStatus === "confirmed" && !!bookingCheckoutDate && nowTick >= bookingCheckoutDate.getTime();
  const bookingClosureLabel = bookingClosed ? (ratingStatus === "submitted" ? "مغلق — مع تقييم" : "مغلق — بدون تقييم") : "";
  const statusLabel = checkinStatus === "confirmed" ? "تم تأكيد دخول الضيف" : checkinStatus === "not_arrived" ? "لم يصل الضيف — بانتظار الإدارة" : bookingStatus === "docs_received" ? "تم استلام الوثائق — بانتظار المراجعة الأخيرة" : bookingStatus === "pending_guest" ? "بانتظار موافقة الضيف على القيمة المعدّلة" : bookingStatus === "pending_hotel" ? "بانتظار مندوب الفندق — تأكيد توفر التسكين" : bookingStatus === "pending_final" ? "بانتظار تأكيد الإدارة والمندوب" : bookingStatus === "hotel_accepted" ? "تم قبول التسكين من الفندق — الحجز مؤكد نهائياً" : bookingStatus === "hotel_rejected_pending_admin" ? "رفض مندوب الفندق التسكين — بانتظار الإدارة" : bookingStatus === "approved" ? "تمت الموافقة — الحجز مؤكد بالقيمة الجديدة" : bookingStatus === "rejected_pending_admin" ? "رفض الضيف القيمة المعدّلة — بانتظار الإدارة" : "بانتظار مراجعة الإدارة";
  const statusClass = checkinStatus === "confirmed" ? "border-green-500 bg-green-50 text-green-900" : checkinStatus === "not_arrived" ? "border-red-400 bg-red-50 text-red-900" : bookingStatus === "docs_received" ? "border-blue-500 bg-blue-50 text-blue-900" : bookingStatus === "pending_guest" ? "border-orange-400 bg-orange-50 text-orange-900" : bookingStatus === "pending_hotel" ? "border-purple-500 bg-purple-50 text-purple-900" : bookingStatus === "pending_final" ? "border-purple-500 bg-purple-50 text-purple-900" : bookingStatus === "hotel_accepted" ? "border-green-500 bg-green-50 text-green-900" : bookingStatus === "hotel_rejected_pending_admin" ? "border-red-400 bg-red-50 text-red-900" : bookingStatus === "approved" ? "border-green-500 bg-green-50 text-green-900" : bookingStatus === "rejected_pending_admin" ? "border-red-400 bg-red-50 text-red-900" : "border-yellow-400 bg-yellow-50 text-yellow-900";
  const statusDot = checkinStatus === "confirmed" ? "bg-green-600" : checkinStatus === "not_arrived" ? "bg-red-500" : bookingStatus === "docs_received" ? "bg-blue-600" : bookingStatus === "pending_guest" ? "bg-orange-500" : bookingStatus === "pending_hotel" ? "bg-purple-600" : bookingStatus === "pending_final" ? "bg-purple-600" : bookingStatus === "hotel_accepted" ? "bg-green-600" : bookingStatus === "hotel_rejected_pending_admin" ? "bg-red-500" : bookingStatus === "approved" ? "bg-green-600" : bookingStatus === "rejected_pending_admin" ? "bg-red-500" : "bg-yellow-500";
  const isFinalBooking = bookingStatus === "hotel_accepted" || bookingStatus === "approved" || bookingStatus === "docs_received";
  const trackerSteps = needsHotelApproval ? ["الحجز", "الإدارة", delegateStageLabel, "التعديل", "الضيف", delegateFinalLabel, "مؤكد نهائياً"] : ["الحجز", "الإدارة", "التعديل", "الضيف", "مؤكد نهائياً"];
  const trackerStage = needsHotelApproval ? (bookingStatus === "pending_hotel" ? 2 : bookingStatus === "pending_review" && hasHotelPreApproval ? 3 : bookingStatus === "pending_guest" ? 4 : bookingStatus === "pending_final" ? 5 : isFinalBooking ? 6 : bookingStatus === "hotel_rejected_pending_admin" ? 1 : bookingStatus === "rejected_pending_admin" ? 3 : 1) : (bookingStatus === "pending_guest" ? 3 : bookingStatus === "approved" ? 4 : bookingStatus === "rejected_pending_admin" ? 2 : 1);

  async function submitAuth(emailOverride?: string, passwordOverride?: string) {
    const email = (emailOverride ?? authEmail).trim();
    const password = passwordOverride ?? authPassword;
    if (!email || !password || (authMode === "register" && !authName.trim())) {
      setAuthMsg("أكمل بيانات تسجيل الدخول.");
      return;
    }
    setAuthBusy(true);
    setAuthMsg("");
    try {
      const body = authMode === "register"
        ? { name: authName.trim(), email, password, password_confirmation: password }
        : { email, password };
      const response = await apiRequest(authMode === "register" ? "/auth/register" : "/auth/login", {
        method: "POST",
        body: JSON.stringify(body),
      });
      localStorage.setItem("umrah_auth_token", response.token);
      localStorage.setItem("umrah_auth_user", JSON.stringify(response.user));
      setAuthUser(response.user);
      setAuthMsg(authMode === "register" ? "تم إنشاء الحساب وتسجيل الدخول." : "تم تسجيل الدخول.");
      setAuthPassword("");
      await reloadRecords();
      /* القوائم كانت تُحمَّل مرة واحدة قبل وجود التوكن، فتظهر رسالة "تعذر تحميل قوائم الإدارات" */
      void reloadAdminLists();
    } catch (error) {
      setAuthMsg(error instanceof Error ? error.message : "تعذر تسجيل الدخول.");
    } finally {
      setAuthBusy(false);
    }
  }

  function logoutAuth() {
    const token = localStorage.getItem("umrah_auth_token");
    if (token) {
      void apiRequest("/auth/logout", { method: "POST" }).catch(() => undefined);
    }
    localStorage.removeItem("umrah_auth_token");
    localStorage.removeItem("umrah_auth_user");
    setAuthUser(null);
    setSaved([]);
  }

  async function reloadRecords() {
    try {
      const bookings = await apiRequest("/bookings", { method: "GET" });
      const b = {
        records: (bookings || []).map((booking: any) => ({
          id: String(booking.id),
          value: {
            ...(booking.details || {}),
            guest_name: booking.guest_name,
            firstName: booking.details?.firstName || booking.guest_name,
            phone: booking.guest_phone,
            service: booking.service,
            room: booking.room_type,
            nights: booking.nights,
            beds: booking.beds,
            total: Number(booking.final_price),
            currentPrice: Number(booking.final_price),
            bookingStatus: String(booking.status || "").toLowerCase() === "cancelled" ? "cancelled" : booking.status,
            createdAt: booking.created_at,
          },
        })),
      };
      const p = await api("records.list", { collection: "proxy_requests" });
      setSaved(b.records || []); setProxySaved(p.records || []); setLoadError("");
    } catch { setLoadError("تعذر تحميل الطلبات المحفوظة الآن."); }
    try {
      const pp = await api("records.list", { collection: "proxy_performers" });
      setProxyPerformersRecords(pp.records || []);
      const pc = await api("records.list", { collection: "proxy_certificates" });
      setProxyCertificates(pc.records || []);
    } catch { /* تبقى قائمة المؤدين الافتراضية عند تعذر التحميل */ }
    try {
      const d = await api("records.list", { collection: "program_delegates" });
      const next: Record<string, DelegateInfo> = { ...DELEGATE_DEFAULTS };
      (d.records || []).forEach((r: any) => {
        const key = String(r.value?.serviceKey || "");
        if (key && DELEGATE_DEFAULTS[key] && String(r.value?.name || "").trim()) {
          next[key] = { name: String(r.value.name).trim(), phone: String(r.value.phone || "").trim() || DELEGATE_DEFAULTS[key].phone, id: r.id };
        }
      });
      setDelegates(next);
      setDelegateEdits(next);
    } catch { /* يبقى المندوب الافتراضي لكل قسم عند تعذر التحميل */ }
  }
  function phoneParts(full: string): { code: string; phone: string } {
    const value = String(full || "").replace(/\s/g, "");
    const sorted = [...countryCodes].sort((a, b) => b.length - a.length);
    for (const c of sorted) if (value.startsWith(c)) return { code: c, phone: value.slice(c.length) };
    return { code: "+966", phone: value };
  }
  function guestFromBooking(): GuestDraft {
    const v: any = activeBooking?.value || {};
    const parts = phoneParts(String(v.phone || ""));
    return { localId: `guest-${Date.now()}-${Math.random().toString(36).slice(2)}`, recordId: null, name: String(v.firstName || ""), docType: "إقامة", docNumber: String(v.doc || ""), nationality: String(v.nationality || ""), code: parts.code, phone: parts.phone, dobDay: "", dobMonth: "", dobYear: "" };
  }
  async function loadGuestsForBooking(booking: any) {
    if (!booking) { setGuestDrafts([]); return; }
    try {
      const res = await api("records.list", { collection: "booking_guests" });
      const rows = (res.records || []).filter((r: any) => r.value?.bookingId === booking.id);
      rows.sort((a: any, b: any) => String(a.value?.createdAt || "").localeCompare(String(b.value?.createdAt || "")));
      setGuestDrafts(rows.map((r: any) => { const p = phoneParts(String(r.value?.phone || "")); return { localId: String(r.value?.localId || r.id), recordId: r.id, name: String(r.value?.name || ""), docType: String(r.value?.docType || "إقامة"), docNumber: String(r.value?.docNumber || ""), nationality: String(r.value?.nationality || ""), code: p.code, phone: p.phone, dobDay: String(r.value?.dobDay || ""), dobMonth: String(r.value?.dobMonth || ""), dobYear: String(r.value?.dobYear || "") }; }));
    } catch { setGuestDrafts([]); }
  }
  function openDocsForm() {
    if (guestDrafts.length === 0) setGuestDrafts([guestFromBooking()]);
    setDocsOpen(true);
    setDocsMsg("");
    window.setTimeout(() => document.getElementById("documents")?.scrollIntoView({ behavior: "smooth" }), 50);
  }
  function updateGuest(idx: number, patch: Partial<GuestDraft>) {
    setGuestDrafts(prev => prev.map((g, i) => i === idx ? { ...g, ...patch } : g));
  }
  function validGuest(g: GuestDraft): string {
    if (!g.name.trim()) return "أدخل اسم الضيف كاملاً كما في الوثيقة.";
    if (!g.docNumber.trim()) return "أدخل رقم الإقامة / الجواز / التأشيرة.";
    if (!g.nationality.trim()) return "أدخل الجنسية.";
    if (!g.phone.trim()) return "أدخل رقم الجوال.";
    const d = parseInt(g.dobDay, 10), m = parseInt(g.dobMonth, 10), y = parseInt(g.dobYear, 10);
    if (!d || d < 1 || d > 31 || !m || m < 1 || m > 12 || !y || y < 1900 || y > 2100) return "أدخل تاريخ ميلاد صحيحاً: يوم (1-31) وشهر (1-12) وسنة.";
    return "";
  }
  async function saveGuest(idx: number) {
    const g = guestDrafts[idx];
    if (!g || !activeBooking) return;
    const err = validGuest(g);
    if (err) { setDocsMsg(err); return; }
    setDocsBusy(true); setDocsMsg("");
    try {
      const value = { bookingId: activeBooking.id, localId: g.localId, name: g.name.trim(), docType: g.docType, docNumber: g.docNumber.trim(), nationality: g.nationality.trim(), phone: `${g.code}${g.phone.trim()}`, dobDay: g.dobDay.trim(), dobMonth: g.dobMonth.trim(), dobYear: g.dobYear.trim(), createdAt: new Date().toISOString() };
      let saved: any = null;
      if (g.recordId) saved = await api("records.replace", { collection: "booking_guests", id: g.recordId, value });
      else saved = await api("records.create", { collection: "booking_guests", idempotency_key: `guest-${activeBooking.id}-${g.localId}`, value });
      if (saved?.id) updateGuest(idx, { recordId: saved.id });
      setDocsMsg(`تم حفظ بيانات ${g.name.trim()}.`);
    } catch (e) { setDocsMsg(e instanceof Error ? e.message : "تعذر حفظ بيانات الضيف."); }
    setDocsBusy(false);
  }
  async function removeGuest(idx: number) {
    const g = guestDrafts[idx];
    if (!g) return;
    if (idx === 0) { setDocsMsg("الضيف الأول هو صاحب الحجز ولا يمكن حذفه من هنا."); return; }
    setDocsBusy(true); setDocsMsg("");
    try {
      if (g.recordId) await api("records.delete", { collection: "booking_guests", id: g.recordId });
      setGuestDrafts(prev => prev.filter((_, i) => i !== idx));
      setDocsMsg("تم حذف هذا الضيف.");
    } catch (e) { setDocsMsg(e instanceof Error ? e.message : "تعذر حذف الضيف."); }
    setDocsBusy(false);
  }
  async function submitDocs() {
    if (!activeBooking) return;
    if (guestDrafts.length === 0) { setDocsMsg("أضف ضيفاً واحداً على الأقل واحفظ بياناته أولاً."); return; }
    for (const g of guestDrafts) {
      const err = validGuest(g);
      if (err) { setDocsMsg(err); return; }
      if (!g.recordId) { setDocsMsg("احفظ بيانات كل ضيف أولاً ثم أرسل الوثائق."); return; }
    }
    setDocsBusy(true); setDocsMsg("");
    try {
      const names = guestDrafts.map(g => g.name.trim());
      const entry = { at: new Date().toISOString(), oldPrice: Number(activeBooking.value?.total || 0), newPrice: Number(activeBooking.value?.total || 0), reason: "إرسال الوثائق الثبوتية للإدارة والمندوب", note: `عدد الضيوف: ${names.length}`, outcome: "docs_received" };
      const nextValue = { ...activeBooking.value, bookingStatus: "docs_received", docsGuestCount: names.length, docsGuestNames: names, priceHistory: [...priceHistory, entry] };
      await api("records.replace", { collection: "bookings", id: activeBooking.id, value: nextValue });
      await reloadRecords();
      setDocsMsg("تم استلام الوثائق — بانتظار المراجعة الأخيرة.");
      const msg = `تم استلام الوثائق الثبوتية — بانتظار المراجعة الأخيرة\nالحجز: ${activeBooking.value?.offerTitle || ""}\nالضيف صاحب الحجز: ${activeBooking.value?.firstName || ""}\nعدد الضيوف: ${names.length}\nأسماء الضيوف:\n${names.map(n => `- ${n}`).join("\n")}\nمندوب البرنامج المسؤول: ${activeDelegate?.name || "—"} — ${activeDelegate?.phone || "—"}`;
      window.open(waLink(msg), "_blank", "noopener");
    } catch (e) { setDocsMsg(e instanceof Error ? e.message : "تعذر إرسال الوثائق."); }
    setDocsBusy(false);
  }
  async function saveDelegate(key: string) {
    if (!canManageDelegates) { setDelegateMsg("ليس لديك صلاحية — تغيير المناديب للأدمن العام فقط."); return; }
    const draft = delegateEdits[key] ?? DELEGATE_DEFAULTS[key];
    if (!draft.name.trim()) { setDelegateMsg("أدخل اسم المندوب."); return; }
    if (!draft.phone.trim()) { setDelegateMsg("أدخل رقم جوال المندوب."); return; }
    setDelegateBusy(true); setDelegateMsg("");
    try {
      const value = { serviceKey: key, name: draft.name.trim(), phone: draft.phone.trim() };
      const existing = delegates[key];
      if (existing?.id) await api("records.replace", { collection: "program_delegates", id: existing.id, value });
      else await api("records.create", { collection: "program_delegates", idempotency_key: `delegate-${key}-${Date.now()}-${Math.random().toString(36).slice(2)}`, value });
      await reloadRecords();
      setDelegateMsg(`تم حفظ ${DELEGATE_META[key]?.title || "مندوب البرنامج"}.`);
    } catch (e) { setDelegateMsg(e instanceof Error ? e.message : "تعذر حفظ المندوب."); }
    setDelegateBusy(false);
  }
  useEffect(() => { document.title = "عمرة المقيم والزائر"; }, []);
  useEffect(() => { reloadRecords(); }, []);
  useEffect(() => {
    if (!activeBookingId && saved.length) {
      const sorted = [...saved].sort((a: any, b: any) => String(b.value?.createdAt || "").localeCompare(String(a.value?.createdAt || "")));
      if (sorted[0]) setActiveBookingId(sorted[0].id);
    }
  }, [saved, activeBookingId]);
  useEffect(() => {
    if (activeBooking) loadGuestsForBooking(activeBooking);
    else setGuestDrafts([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeBooking?.id]);

  function chooseService(key: ServiceKey) {
    setService(key);
    setSelectedOffer(null);
    setFormMsg("");
    if (key === "madinah") { setNights(1); setCustomNights(""); setNightsError(false); }
    if (key !== "hotels") { setBookingMethod(null); setMethodError(false); }
    /* الرجوع للفنادق مع الحجز بالسرير يعيد الديفولت: مع مجموعة عمرة + غرفة رباعية */
    if (key === "hotels" && bookingMethod === "bed") { setBedRoomKey("quad"); setRoom(bedRoomTypes[0].label); setBeds(1); setSelectedOffer(bedOffers[0]); }
  }
  function chooseMethod(m: BookingMethod) {
    setBookingMethod(m);
    setMethodError(false);
    setFormMsg("");
    if (m === "bed") {
      /* ديفولت الحجز بالسرير: مع مجموعة عمرة + غرفة رباعية (4 أسرة) + سرير واحد */
      setBedRoomKey("quad");
      setRoom(bedRoomTypes[0].label);
      setBeds(1);
      setSelectedOffer(bedOffers[0]);
    } else {
      setSelectedOffer(null);
    }
  }
  function chooseBedRoom(key: BedRoomKey) {
    setBedRoomKey(key);
    const info = bedRoomTypes.find(b => b.key === key) ?? bedRoomTypes[0];
    setRoom(info.label);
    setFormMsg("");
  }
  function fillFromOffer(o: Offer) {
    setSelectedOffer(o);
    if (o.method === "bed") {
      /* أي عرض سرير: يرجع الديفولت مع مجموعة عمرة + غرفة رباعية + سرير واحد */
      setBedRoomKey("quad");
      setRoom(bedRoomTypes[0].label);
      setBeds(1);
    } else {
      setRoom(o.room);
      if (o.beds) setBeds(o.beds);
    }
    /* عدد الليالي يبقى كما اختاره المستخدم (الديفولت 1 ليلة) ولا يتصفر عند تغيير العرض */
    setFormMsg("");
    document.getElementById("booking")?.scrollIntoView({ behavior: "smooth" });
  }
  function selectNights(v: number | "custom") {
    setNights(v);
    setNightsError(false);
  }
  function resetBooking() {
    setNights(1);
    setCustomNights("");
    setNightsError(false);
    setFormMsg("");
  }
  const formDelegate: DelegateInfo | null = service && service !== "proxy" ? (delegates[service] ?? DELEGATE_DEFAULTS[service]) : null;
  const formDelegateMeta = service && service !== "proxy" ? DELEGATE_META[service] : null;
  const message = service === "madinah" && effectiveMadinahPackage
    ? `عمرة المقيم والزائر\nطلب حجز جديد\nالخدمة: زيارة المدينة المنورة من مكة\nالباقة: ${effectiveMadinahPackage.title}\nعدد الليالي: ${madinahNights} ${nightsWord(madinahNights)} / مدة البرنامج: ${programDays} ${daysWord(programDays)}\nتاريخ الذهاب (ميلادي): ${checkInGreg || "—"}\nتاريخ الذهاب (هجري أم القرى): ${checkInHijri || "—"}\nتاريخ العودة (ميلادي): ${checkoutGreg || "—"}\nتاريخ العودة (هجري أم القرى): ${checkoutHijri || "—"}\nالسعر الإجمالي: ${madinahTotal} ريال\nمندوب البرنامج المسؤول: ${formDelegate ? `${formDelegate.name} — ${formDelegate.phone}` : "—"}\nالاسم: ${firstName}\nالوثيقة: ${doc}\nالجنسية: ${nationality}\nالجنس: ${gender}\nواتساب: ${code}${phone}\nالدفع: ${payment}`
    : `عمرة المقيم والزائر\nطلب حجز جديد\nنوع الخدمة: ${serviceLabel}${service === "hotels" ? `\nطريقة الحجز: ${methodLabel}` : ""}\nالعرض المختار: ${selectedOffer ? `${selectedOffer.title} — ${selectedOffer.price} ريال` : "—"}\nعدد الأسرة: ${bedCount}\nالغرفة: ${room}${service === "hotels" && bookingMethod === "bed" ? "\nالسعر: " + perBedPrice + " ريال للسرير / ليلة (ثلاثية +30% / ثنائية +50%)" : ""}\nتاريخ التنفيذ / دخول الفندق (ميلادي): ${checkInGreg || "—"}\nتاريخ التنفيذ / دخول الفندق (هجري أم القرى): ${checkInHijri || "—"}\nعدد الليالي: ${effectiveNights ?? "—"}\nتاريخ المغادرة (ميلادي): ${checkoutGreg || "—"}\nتاريخ المغادرة (هجري أم القرى): ${checkoutHijri || "—"}\nالاسم: ${firstName}\nالوثيقة: ${doc}\nالجنسية: ${nationality}\nالجنس: ${gender}\nواتساب: ${code}${phone}\nالدفع: ${payment}\n${formDelegate ? `مندوب البرنامج المسؤول: ${formDelegate.name} — ${formDelegate.phone}\n` : ""}الإجمالي التقريبي: ${total ? `${total} ريال` : "—"}`;

  async function confirmBooking() {
    if (!service) { setFormMsg("اختر نوع الخدمة أولاً."); return; }
    if (service === "proxy") {
      setFormMsg("أكمل نموذج عمرة بالإنابة أسفله ثم أرسل الطلب من هناك.");
      document.getElementById("proxy")?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    if (service === "hotels" && !bookingMethod) {
      setMethodError(true);
      setShake(true);
      window.setTimeout(() => setShake(false), 650);
      setFormMsg("اختر طريقة الحجز: بالسرير أو بالغرفة");
      return;
    }
    if (!selectedOffer && service !== "madinah") { setFormMsg("اختر عرضاً من القائمة المناسبة أسفله أولاً."); return; }
    if (!effectiveNights) {
      setNightsError(true);
      setShake(true);
      window.setTimeout(() => setShake(false), 650);
      setFormMsg("");
      return;
    }
    if (!firstName.trim() || !checkIn || !phone.trim()) { setFormMsg("أكمل الاسم الأول وتاريخ التنفيذ / دخول الفندق ورقم الواتساب قبل التأكيد."); return; }
    if (!localStorage.getItem("umrah_auth_token")) {
      setFormMsg("سجّل الدخول أولاً لحفظ الحجز وربطه بحسابك.");
      document.getElementById("auth-panel")?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    setBusy(true); setFormMsg("");
    try {
      const bookingOffer = service === "madinah" ? effectiveMadinahPackage : selectedOffer;
      const details = { service: serviceLabel, bookingMethod: service === "hotels" ? methodLabel : "", bedRoomType: service === "hotels" && bookingMethod === "bed" ? bedRoomInfo.label : "", perBedPrice: service === "hotels" && bookingMethod === "bed" ? perBedPrice : 0, offerTitle: bookingOffer?.title || "", offerPrice: bookingOffer?.price || 0, beds: bedCount, room, checkIn, checkInGreg, checkInHijri, nights: effectiveNights, checkout, checkoutGreg, checkoutHijri, firstName, doc, nationality, gender, phone: `${code}${phone}`, payment, total, currentPrice: total, delegateName: formDelegate?.name || "", delegatePhone: formDelegate?.phone || "", bookingStatus: "pending_review", priceHistory: [], createdAt: new Date().toISOString() };
      const created = await apiRequest("/bookings", {
        method: "POST",
        body: JSON.stringify({
          guest_name: firstName,
          guest_phone: `${code}${phone}`,
          service: serviceLabel,
          room_type: room,
          nights: effectiveNights,
          beds: bedCount,
          base_price: bookingOffer?.price || total,
          booking_date_greg: checkInGreg || checkIn,
          booking_date_hijri: checkInHijri,
          details,
        }),
      });
      if (created?.id) setActiveBookingId(created.id);
      await reloadRecords();
      setFormMsg("تم حفظ طلبك. سيفتح واتساب الآن لإرسال التفاصيل.");
      window.open(waLink(message), "_blank", "noopener");
    } catch (e) { setFormMsg(e instanceof Error ? e.message : "تعذر حفظ الطلب."); }
    setBusy(false);
  }

  const proxyMessage = `عمرة المقيم والزائر\nطلب عمرة بالإنابة\nعن: ${deceased}\nالنوع: ${proxyType}\nالباقة: عمرة بالإنابة\nطالب الطلب: ${proxyName}\nواتساب: ${proxyPhone}${proxyNotes.trim() ? `\nملاحظات: ${proxyNotes.trim()}` : ""}`;
  async function requestProxy() {
    if (!deceased.trim() || !proxyName.trim() || !proxyPhone.trim()) { setProxyMsg("أكمل اسم من تُؤدى عنه العمرة، واسم طالب العمرة، وجوال طالب العمرة."); return; }
    setProxyBusy(true); setProxyMsg("");
    try {
      const created = await api("records.create", { collection: "proxy_requests", idempotency_key: `proxy-${Date.now()}-${Math.random().toString(36).slice(2)}`, value: { deceased: deceased.trim(), performer: "", performerId: "", proxyType, pkg: "عمرة بالإنابة", price: proxyPrice, notes: proxyNotes.trim(), execDate: "", proofVideo, proofCert, proxyName: proxyName.trim(), proxyPhone: proxyPhone.trim(), paymentMethod: "", paymentStatus: "awaiting", paymentRef: "", paymentReason: "", proxyStage: "awaiting_payment", invitedPerformers: [], invitedAt: "", acceptanceDeadline: "", acceptedPerformerId: "", acceptedPerformerName: "", acceptedAt: "", executionStartedAt: "", executionCompletedAt: "", executionProofNote: "", docsHaram: "", docsDuaa: "", docsProof: "", docsReceivedAt: "", certificateNumber: "", certificateIssuedAt: "", history: [{ at: new Date().toISOString(), stage: "طلب العمرة بالإنابة", action: "تم استلام طلب العمرة بالإنابة", note: `عن: ${deceased.trim()} — النوع: ${proxyType} — السعر: ${proxyPrice} ريال` }], createdAt: new Date().toISOString() } });
      if (created?.id) setActiveProxyId(created.id);
      await reloadRecords(); setProxyMsg("تم حفظ طلب العمرة بالإنابة — اختر طريقة الدفع الآن لإكمال الطلب.");
      window.open(waLink(proxyMessage), "_blank", "noopener");
    } catch (e) { setProxyMsg(e instanceof Error ? e.message : "تعذر حفظ الطلب."); }
    setProxyBusy(false);
  }

  function previewAdjustedForm() {
    if (!activeBooking) { setAdminMsg("اختر حجزاً من الطلبات المحفوظة أولاً."); return; }
    if (newPrice.trim()) {
      const parsed = parseInt(newPrice, 10);
      if (!parsed || parsed <= 0) { setAdminMsg("أدخل القيمة الجديدة (ريال) أكبر من صفر."); return; }
      if (!adjustReason.trim()) { setAdminMsg("أدخل سبب التعديل."); return; }
      const oldPrice = Number(activeBooking.value?.total || 0);
      if (parsed === oldPrice) { setAdminMsg("القيمة الجديدة تساوي القيمة الحالية."); return; }
      setPreviewAdjusted({ at: new Date().toISOString(), oldPrice, newPrice: parsed, reason: adjustReason.trim(), note: adjustNote.trim() });
      setAdjustedResultMsg("");
      setAdminMsg("هذه معاينة لنموذج الضيف — راجعها ثم اضغط «إرسال النموذج للضيف».");
      document.getElementById("booking")?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    if (pendingEntry) {
      setPreviewAdjusted({ at: pendingEntry.at || new Date().toISOString(), oldPrice: Number(pendingEntry.oldPrice || 0), newPrice: Number(pendingEntry.newPrice || 0), reason: pendingEntry.reason || "", note: pendingEntry.note || "" });
      setAdminMsg("هذه معاينة لنموذج الضيف الحالي.");
      document.getElementById("booking")?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    setAdminMsg("أدخل القيمة الجديدة وسبب التعديل للمعاينة.");
  }
  async function handleRebook() {
    if (displayAdjusted?.isPreview) { setAdjustedResultMsg("هذه معاينة للإدارة — أرسل النموذج للضيف أولاً لتفعيل أزرار الضيف."); return; }
    if (!activeBooking) return;
    if (bookingStatus === "hotel_accepted" || (bookingStatus === "approved" && !needsHotelApproval)) { setGuestMsg("تم تأكيد الحجز نهائياً ولا يمكن إعادة الحجز من جديد."); return; }
    setAdjustmentBusy(true); setGuestMsg("");
    try {
      const hasPending = priceHistory.some((e: any) => e.outcome === "pending");
      let updatedHistory = priceHistory.map((e: any) => e.outcome === "pending" ? { ...e, outcome: "rebooked" } : e);
      if (!hasPending) updatedHistory = [...updatedHistory, { at: new Date().toISOString(), oldPrice: Number(activeBooking.value?.total || 0), newPrice: Number(activeBooking.value?.total || 0), reason: "إعادة الحجز من جديد — إلغاء طلب التسكين", note: "", outcome: "rebooked" }];
      const nextValue = { ...activeBooking.value, total: pendingEntry ? Number(pendingEntry.oldPrice || 0) : Number(activeBooking.value?.total || 0), currentPrice: pendingEntry ? Number(pendingEntry.oldPrice || 0) : Number(activeBooking.value?.total || 0), bookingStatus: "pending_review", hotelRoomNote: "", hotelRejectReason: "", priceHistory: updatedHistory };
      await api("records.replace", { collection: "bookings", id: activeBooking.id, value: nextValue });
      await reloadRecords();
    } catch (e) { setGuestMsg(e instanceof Error ? e.message : "تعذر فتح حجز جديد."); setAdjustmentBusy(false); return; }
    setPreviewAdjusted(null);
    setShowRejectInput(false); setRejectReason("");
    setShowHotelAcceptInput(false); setHotelRoomNote(""); setShowHotelRejectInput(false); setHotelRejectReason(""); setHotelMsg("");
    setService(null); setBookingMethod("bed"); setBedRoomKey("quad"); setRoom(bedRoomTypes[0].label); setBeds(1);
    setSelectedOffer(null); setCheckIn(""); setCalendarOpen(true); setNights(1); setCustomNights(""); setNightsError(false); setMethodError(false);
    setDoc(""); setNationality(""); setGender("ذكر"); setPayment(payments[0]); setFormMsg("");
    setAdjustedResultMsg("تم فتح حجز جديد — اختر الخدمة والتاريخ من جديد");
    setGuestMsg("تم فتح حجز جديد — اختر الخدمة والتاريخ من جديد");
    setAdjustmentBusy(false);
    document.getElementById("booking")?.scrollIntoView({ behavior: "smooth" });
  }
  async function adjustPrice() {
    if (!canEditPrice) { setAdminMsg("ليس لديك صلاحية — تعديل القيمة للأدمن العام ومدير الحجوزات فقط."); return; }
    if (!activeBooking) { setAdminMsg("اختر حجزاً من الطلبات المحفوظة أولاً."); return; }
    const parsed = parseInt(newPrice, 10);
    if (!parsed || parsed <= 0) { setAdminMsg("أدخل القيمة الجديدة (ريال) أكبر من صفر."); return; }
    if (!adjustReason.trim()) { setAdminMsg("أدخل سبب التعديل."); return; }
    const oldPrice = Number(activeBooking.value?.total || 0);
    if (parsed === oldPrice) { setAdminMsg("القيمة الجديدة تساوي القيمة الحالية."); return; }
    setAdjustmentBusy(true); setAdminMsg("");
    try {
      const now = new Date().toISOString();
      const updatedHistory = priceHistory.map((e: any) => e.outcome === "pending" ? { ...e, outcome: "superseded" } : e);
      const entry = { at: now, oldPrice, newPrice: parsed, reason: adjustReason.trim(), note: adjustNote.trim(), outcome: "pending" };
      const nextStatus = !needsHotelApproval ? "pending_guest" : (bookingStatus === "pending_review" && hasHotelPreApproval ? "pending_guest" : "pending_hotel");
      const nextValue = { ...activeBooking.value, total: parsed, currentPrice: parsed, bookingStatus: nextStatus, hotelRoomNote: "", hotelRejectReason: "", priceHistory: [...updatedHistory, entry] };
      await api("records.replace", { collection: "bookings", id: activeBooking.id, value: nextValue });
      await reloadRecords();
      void logPermissionAction("تعديل سعر الحجز", "bookings", activeBooking.id);
      setPreviewAdjusted(null);
      setAdminMsg(nextStatus === "pending_hotel" ? "تم تعديل القيمة وإرسالها لمندوب الفندق." : "تم تعديل القيمة وإعادة الإرسال للضيف.");
      const reasonText = adjustReason.trim();
      const noteText = adjustNote.trim();
      setNewPrice(""); setAdjustReason(""); setAdjustNote("");
      const msg = nextStatus === "pending_hotel" ? `تم تعديل سعر الحجز من ${oldPrice} إلى ${parsed} ريال — بانتظار مراجعة ${activeDelegateMeta?.title || "مندوب البرنامج"} (${activeDelegate?.name || ""} — ${activeDelegate?.phone || ""})\nسبب التعديل: ${reasonText}${noteText ? ` — ملاحظة: ${noteText}` : ""}\nالخدمة: ${activeBooking.value?.service || ""}\nالعرض: ${activeBooking.value?.offerTitle || ""}\nالتاريخ: ${activeBooking.value?.checkInGreg || activeBooking.value?.checkIn || ""}\nالليالي: ${activeBooking.value?.nights || ""}\nمندوب البرنامج المسؤول: ${activeDelegate?.name || "—"} — ${activeDelegate?.phone || "—"}` : `تم تعديل سعر حجزك من ${oldPrice} إلى ${parsed} ريال — اضغط: موافق / رفض / إعادة الحجز من جديد\nسبب التعديل: ${reasonText}${noteText ? ` — ملاحظة: ${noteText}` : ""}\nالخدمة: ${activeBooking.value?.service || ""}\nالعرض: ${activeBooking.value?.offerTitle || ""}\nالتاريخ: ${activeBooking.value?.checkInGreg || activeBooking.value?.checkIn || ""}\nالليالي: ${activeBooking.value?.nights || ""}\nمندوب البرنامج المسؤول: ${activeDelegate?.name || "—"} — ${activeDelegate?.phone || "—"}`;
      window.open(waLink(msg), "_blank", "noopener");
    } catch (e) { setAdminMsg(e instanceof Error ? e.message : "تعذر حفظ التعديل."); }
    setAdjustmentBusy(false);
  }
  async function approvePrice() {
    if (previewAdjusted) { setAdjustedResultMsg("هذه معاينة للإدارة — أرسل النموذج للضيف أولاً لتفعيل أزرار الضيف."); return; }
    if (!activeBooking) return;
    if (bookingStatus !== "pending_guest" && !(bookingStatus === "pending_review" && !needsHotelApproval)) return;
    setAdjustmentBusy(true); setGuestMsg("");
    try {
      const nextStatus = needsHotelApproval ? "pending_final" : "approved";
      let updatedHistory: any[];
      if (bookingStatus === "pending_guest") {
        let lastPending = -1;
        priceHistory.forEach((e: any, i: number) => { if (e.outcome === "pending") lastPending = i; });
        updatedHistory = priceHistory.map((e: any, i: number) => i === lastPending ? { ...e, outcome: "approved" } : e);
      } else {
        updatedHistory = [...priceHistory, { at: new Date().toISOString(), oldPrice: Number(activeBooking.value?.total || 0), newPrice: Number(activeBooking.value?.total || 0), reason: "موافقة الضيف على الحجز الأصلي دون تعديل", note: "", outcome: "approved" }];
      }
      const nextValue = { ...activeBooking.value, bookingStatus: nextStatus, priceHistory: updatedHistory };
      await api("records.replace", { collection: "bookings", id: activeBooking.id, value: nextValue });
      await reloadRecords();
      setPreviewAdjusted(null);
      const msg = needsHotelApproval ? "تمت موافقة الضيف — بانتظار تأكيد الإدارة والمندوب" : "شكراً — تمت الموافقة على القيمة الجديدة والحجز مؤكد";
      setGuestMsg(msg);
      setAdjustedResultMsg(msg);
      setShowRejectInput(false); setRejectReason("");
    } catch (e) { setGuestMsg(e instanceof Error ? e.message : "تعذر حفظ الموافقة."); }
    setAdjustmentBusy(false);
  }
  async function confirmReject() {
    if (previewAdjusted) { setAdjustedResultMsg("هذه معاينة للإدارة — أرسل النموذج للضيف أولاً لتفعيل أزرار الضيف."); return; }
    if (!activeBooking) return;
    if (bookingStatus !== "pending_guest" && !(bookingStatus === "pending_review" && !needsHotelApproval)) return;
    setAdjustmentBusy(true); setGuestMsg("");
    try {
      let updatedHistory: any[];
      if (bookingStatus === "pending_guest") {
        let lastPending = -1;
        priceHistory.forEach((e: any, i: number) => { if (e.outcome === "pending") lastPending = i; });
        updatedHistory = priceHistory.map((e: any, i: number) => i === lastPending ? { ...e, outcome: "rejected", rejectReason: rejectReason.trim() } : e);
      } else {
        updatedHistory = [...priceHistory, { at: new Date().toISOString(), oldPrice: Number(activeBooking.value?.total || 0), newPrice: Number(activeBooking.value?.total || 0), reason: "رفض الضيف الحجز الأصلي", note: "", outcome: "rejected", rejectReason: rejectReason.trim() }];
      }
      const nextValue = { ...activeBooking.value, bookingStatus: "rejected_pending_admin", priceHistory: updatedHistory };
      await api("records.replace", { collection: "bookings", id: activeBooking.id, value: nextValue });
      await reloadRecords();
      setPreviewAdjusted(null);
      setGuestMsg("تم رفض القيمة المعدّلة — سيتم إبلاغ الإدارة");
      setAdjustedResultMsg("تم رفض القيمة المعدّلة — سيتم إبلاغ الإدارة");
      setShowRejectInput(false); setRejectReason("");
    } catch (e) { setGuestMsg(e instanceof Error ? e.message : "تعذر حفظ الرفض."); }
    setAdjustmentBusy(false);
  }

  async function sendToHotel() {
    if (!activeBooking || !needsHotelApproval) return;
    if (bookingStatus !== "pending_review" && bookingStatus !== "hotel_rejected_pending_admin") return;
    setAdjustmentBusy(true); setAdminMsg("");
    try {
      const entry = { at: new Date().toISOString(), oldPrice: Number(activeBooking.value?.total || 0), newPrice: Number(activeBooking.value?.total || 0), reason: "إرسال الحجز لمندوب الفندق للمراجعة", note: "", outcome: "sent_to_hotel" };
      await api("records.replace", { collection: "bookings", id: activeBooking.id, value: { ...activeBooking.value, bookingStatus: "pending_hotel", priceHistory: [...priceHistory, entry] } });
      await reloadRecords();
      setAdminMsg("تم إرسال الحجز لمندوب الفندق — المرحلة التالية: المندوب.");
    } catch (e) { setAdminMsg(e instanceof Error ? e.message : "تعذر إرسال الحجز للمندوب."); }
    setAdjustmentBusy(false);
  }
  async function confirmHotelPreApproval() {
    if (!activeBooking || bookingStatus !== "pending_hotel") return;
    if (!delegateCanForBooking(activeBooking)) { setHotelMsg("ليس لديك صلاحية — هذا الحجز ليس من برنامجك."); return; }
    setAdjustmentBusy(true); setHotelMsg("");
    try {
      const entry = { at: new Date().toISOString(), oldPrice: Number(activeBooking.value?.total || 0), newPrice: Number(activeBooking.value?.total || 0), reason: hotelRoomNote.trim() ? `قبول مبدئي من المندوب — توفر التسكين — ${hotelRoomNote.trim()}` : "قبول مبدئي من المندوب — توفر التسكين", note: hotelRoomNote.trim(), outcome: "hotel_pre_approved" };
      await api("records.replace", { collection: "bookings", id: activeBooking.id, value: { ...activeBooking.value, bookingStatus: "pending_review", hotelRoomNote: hotelRoomNote.trim(), hotelRejectReason: "", priceHistory: [...priceHistory, entry] } });
      await reloadRecords();
      setHotelMsg("أكد المندوب توفر التسكين — المرحلة التالية: التعديل من الإدارة ثم الضيف.");
      setAdjustedResultMsg("أكد المندوب توفر التسكين — المرحلة التالية: التعديل من الإدارة ثم الضيف.");
      setShowHotelAcceptInput(false); setHotelRoomNote("");
    } catch (e) { setHotelMsg(e instanceof Error ? e.message : "تعذر حفظ قبول المندوب."); }
    setAdjustmentBusy(false);
  }
  async function rejectHotel() {
    if (!activeBooking || bookingStatus !== "pending_hotel") return;
    if (!delegateCanForBooking(activeBooking)) { setHotelMsg("ليس لديك صلاحية — هذا الحجز ليس من برنامجك."); return; }
    if (!hotelRejectReason.trim()) { setHotelMsg("أدخل سبب رفض التسكين أولاً."); return; }
    setAdjustmentBusy(true); setHotelMsg("");
    try {
      const entry = { at: new Date().toISOString(), oldPrice: Number(activeBooking.value?.total || 0), newPrice: Number(activeBooking.value?.total || 0), reason: "رفض المندوب التسكين", note: "", outcome: "hotel_rejected", rejectReason: hotelRejectReason.trim() };
      await api("records.replace", { collection: "bookings", id: activeBooking.id, value: { ...activeBooking.value, bookingStatus: "hotel_rejected_pending_admin", hotelRejectReason: hotelRejectReason.trim(), priceHistory: [...priceHistory, entry] } });
      await reloadRecords();
      setHotelMsg("تم رفض التسكين من الفندق — ستتواصل معك الإدارة بعرض بديل");
      setAdjustedResultMsg("تم رفض التسكين من الفندق — ستتواصل معك الإدارة بعرض بديل");
      setShowHotelRejectInput(false); setHotelRejectReason("");
    } catch (e) { setHotelMsg(e instanceof Error ? e.message : "تعذر حفظ رفض المندوب."); }
    setAdjustmentBusy(false);
  }
  async function confirmFinal() {
    if (!activeBooking || bookingStatus !== "pending_final") return;
    if (!delegateCanForBooking(activeBooking)) { setHotelMsg("ليس لديك صلاحية — هذا الحجز ليس من برنامجك."); return; }
    setAdjustmentBusy(true); setHotelMsg("");
    try {
      const entry = { at: new Date().toISOString(), oldPrice: Number(activeBooking.value?.total || 0), newPrice: Number(activeBooking.value?.total || 0), reason: hotelRoomNote.trim() ? `تأكيد نهائي من الإدارة والمندوب — ${hotelRoomNote.trim()}` : "تأكيد نهائي من الإدارة والمندوب", note: hotelRoomNote.trim(), outcome: "hotel_accepted" };
      await api("records.replace", { collection: "bookings", id: activeBooking.id, value: { ...activeBooking.value, bookingStatus: "hotel_accepted", hotelRoomNote: hotelRoomNote.trim(), hotelRejectReason: "", priceHistory: [...priceHistory, entry] } });
      await reloadRecords();
      setHotelMsg("تم قبول تسكينك في الفندق — نراك قريباً");
      setAdjustedResultMsg("تم قبول تسكينك في الفندق — نراك قريباً");
      setShowHotelAcceptInput(false);
      const msg = `تم قبول تسكينك في ${activeBooking.value?.offerTitle || "الفندق"} — رقم الغرفة: ${hotelRoomNote.trim() || "—"} — نراك قريباً\nالضيف: ${activeBooking.value?.firstName || ""}\nالدخول: ${activeBooking.value?.checkInGreg || activeBooking.value?.checkIn || ""}\nالليالي: ${activeBooking.value?.nights || ""}\nالقيمة النهائية: ${activeBooking.value?.total || 0} ريال\nمندوب البرنامج المسؤول: ${activeDelegate?.name || "—"} — ${activeDelegate?.phone || "—"}`;
      window.open(waLink(msg), "_blank", "noopener");
      setHotelRoomNote("");
    } catch (e) { setHotelMsg(e instanceof Error ? e.message : "تعذر حفظ التأكيد النهائي."); }
    setAdjustmentBusy(false);
  }
  async function rejectFinal() {
    if (!activeBooking || bookingStatus !== "pending_final") return;
    if (!delegateCanForBooking(activeBooking)) { setHotelMsg("ليس لديك صلاحية — هذا الحجز ليس من برنامجك."); return; }
    if (!hotelRejectReason.trim()) { setHotelMsg("أدخل سبب رفض التأكيد النهائي أولاً."); return; }
    setAdjustmentBusy(true); setHotelMsg("");
    try {
      const entry = { at: new Date().toISOString(), oldPrice: Number(activeBooking.value?.total || 0), newPrice: Number(activeBooking.value?.total || 0), reason: "رفض التأكيد النهائي من الإدارة والمندوب", note: "", outcome: "final_rejected", rejectReason: hotelRejectReason.trim() };
      await api("records.replace", { collection: "bookings", id: activeBooking.id, value: { ...activeBooking.value, bookingStatus: "pending_review", hotelRejectReason: hotelRejectReason.trim(), priceHistory: [...priceHistory, entry] } });
      await reloadRecords();
      setHotelMsg("تم رفض التأكيد النهائي — عاد الحجز للإدارة للتعديل.");
      setAdjustedResultMsg("تم رفض التأكيد النهائي — عاد الحجز للإدارة للتعديل.");
      setShowHotelRejectInput(false); setHotelRejectReason("");
      const msg = `نعتذر — تم رفض التسكين من الفندق بسبب: ${hotelRejectReason.trim()} — ستتواصل معك الإدارة\nالضيف: ${activeBooking.value?.firstName || ""}\nالعرض: ${activeBooking.value?.offerTitle || ""}`;
      window.open(waLink(msg), "_blank", "noopener");
    } catch (e) { setHotelMsg(e instanceof Error ? e.message : "تعذر حفظ الرفض النهائي."); }
    setAdjustmentBusy(false);
  }

  /* تأكيد الدخول التلقائي — بعد ساعة من الدخول، بدون تدخل بشري */
  async function sendCheckinConfirmation(simulated: boolean) {
    if (!activeBooking) return;
    if (checkinStatus === "confirmed" || checkinStatus === "not_arrived") { setCheckinMsg("تم تسجيل نتيجة تأكيد الدخول مسبقاً."); return; }
    if ((checkinStatus === "sent" || checkinStatus === "reminded") && !simulated) return;
    if (checkinBusy || checkinAutoRef.current) return;
    checkinAutoRef.current = true;
    setCheckinBusy(true); setCheckinMsg("");
    try {
      const now = new Date();
      const sentAt = now.toISOString();
      const msgText = `تأكيد دخول: هل وصل الضيف ${activeBooking.value?.firstName || ""} لحجزه رقم #${activeBooking.id}؟ — اضغط: نعم وصل ✓ / لا لم يصل ✕`;
      const entry = { at: sentAt, oldPrice: Number(activeBooking.value?.total || 0), newPrice: Number(activeBooking.value?.total || 0), reason: `تأكيد الدخول التلقائي — أُرسل بعد ساعة من الدخول في ${now.toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" })} — النتيجة: بانتظار رد المندوب`, note: msgText, outcome: "checkin_sent" };
      const nextValue = { ...activeBooking.value, checkinConfirmation: { status: "sent", sentAt, simulated: simulated ? true : false, entryTime: checkinEntryTime ? checkinEntryTime.toISOString() : "", message: msgText, reminderSentAt: "", confirmedAt: "", outcome: "", adminAction: "", adminNote: "" }, priceHistory: [...priceHistory, entry] };
      await api("records.replace", { collection: "bookings", id: activeBooking.id, value: nextValue });
      await reloadRecords();
      setCheckinMsg(simulated ? "تمت محاكاة مرور ساعة من الدخول — أُرسل تأكيد الدخول للمندوب الآن." : "تم إرسال تأكيد الدخول تلقائياً للمندوب بعد ساعة من الدخول.");
    } catch (e) { setCheckinMsg(e instanceof Error ? e.message : "تعذر إرسال تأكيد الدخول."); }
    setCheckinBusy(false);
    checkinAutoRef.current = false;
  }
  async function sendCheckinReminder() {
    if (!activeBooking) return;
    if (checkinStatus !== "sent" || checkinBusy || checkinAutoRef.current) return;
    checkinAutoRef.current = true;
    setCheckinBusy(true);
    try {
      const now = new Date();
      const entry = { at: now.toISOString(), oldPrice: Number(activeBooking.value?.total || 0), newPrice: Number(activeBooking.value?.total || 0), reason: `تأكيد الدخول التلقائي — تذكير تلقائي ثانٍ للمندوب والإدارة معاً بعد 30 دقيقة من الإرسال دون رد — في ${now.toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" })}`, note: checkinMessageText, outcome: "checkin_reminder" };
      const nextValue = { ...activeBooking.value, checkinConfirmation: { ...checkinConfirmation, status: "reminded", reminderSentAt: now.toISOString() }, priceHistory: [...priceHistory, entry] };
      await api("records.replace", { collection: "bookings", id: activeBooking.id, value: nextValue });
      await reloadRecords();
      setCheckinMsg("تم إرسال تذكير تلقائي ثانٍ للمندوب والإدارة معاً — لم يرد المندوب خلال 30 دقيقة.");
    } catch (e) { setCheckinMsg(e instanceof Error ? e.message : "تعذر إرسال التذكير."); }
    setCheckinBusy(false);
    checkinAutoRef.current = false;
  }
  async function confirmCheckinArrived() {
    if (!activeBooking) return;
    if (!canConfirmCheckin || (currentAdmin?.role === "delegate" && !delegateCanForBooking(activeBooking))) { setCheckinMsg("ليس لديك صلاحية — تأكيد الدخول للمندوب المختص فقط."); return; }
    if (checkinStatus !== "sent" && checkinStatus !== "reminded") { setCheckinMsg("لم يُرسل تأكيد الدخول بعد."); return; }
    setCheckinBusy(true); setCheckinMsg("");
    try {
      const now = new Date();
      const entry = { at: now.toISOString(), oldPrice: Number(activeBooking.value?.total || 0), newPrice: Number(activeBooking.value?.total || 0), reason: `تأكيد الدخول التلقائي — أُرسل بعد ساعة من الدخول في ${checkinConfirmation?.sentAt ? new Date(checkinConfirmation.sentAt).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" }) : "—"} — النتيجة: وصل`, note: "تم تأكيد دخول الضيف", outcome: "checkin_confirmed" };
      const nextValue = { ...activeBooking.value, checkinConfirmation: { ...checkinConfirmation, status: "confirmed", confirmedAt: now.toISOString(), outcome: "وصل" }, priceHistory: [...priceHistory, entry] };
      await api("records.replace", { collection: "bookings", id: activeBooking.id, value: nextValue });
      await reloadRecords();
      setCheckinMsg("تم تأكيد دخول الضيف — أُرسلت رسالة تلقائية للإدارة: تم تأكيد دخول الضيف");
      window.open(waLink(`تم تأكيد دخول الضيف\nالحجز رقم #${activeBooking.id}\nالضيف: ${activeBooking.value?.firstName || ""}\nالخدمة: ${activeBooking.value?.service || ""}\nالعرض: ${activeBooking.value?.offerTitle || ""}\nوقت التأكيد: ${now.toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" })}\nمندوب البرنامج: ${activeDelegate?.name || "—"} — ${activeDelegate?.phone || "—"}`), "_blank", "noopener");
    } catch (e) { setCheckinMsg(e instanceof Error ? e.message : "تعذر حفظ تأكيد الدخول."); }
    setCheckinBusy(false);
  }
  async function confirmCheckinNotArrived() {
    if (!activeBooking) return;
    if (!canConfirmCheckin || (currentAdmin?.role === "delegate" && !delegateCanForBooking(activeBooking))) { setCheckinMsg("ليس لديك صلاحية — تأكيد الدخول للمندوب المختص فقط."); return; }
    if (checkinStatus !== "sent" && checkinStatus !== "reminded") { setCheckinMsg("لم يُرسل تأكيد الدخول بعد."); return; }
    setCheckinBusy(true); setCheckinMsg("");
    try {
      const now = new Date();
      const entry = { at: now.toISOString(), oldPrice: Number(activeBooking.value?.total || 0), newPrice: Number(activeBooking.value?.total || 0), reason: `تأكيد الدخول التلقائي — أُرسل بعد ساعة من الدخول في ${checkinConfirmation?.sentAt ? new Date(checkinConfirmation.sentAt).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" }) : "—"} — النتيجة: لم يصل`, note: "لم يصل الضيف — بانتظار الإدارة", outcome: "checkin_not_arrived" };
      const nextValue = { ...activeBooking.value, checkinConfirmation: { ...checkinConfirmation, status: "not_arrived", confirmedAt: now.toISOString(), outcome: "لم يصل" }, priceHistory: [...priceHistory, entry] };
      await api("records.replace", { collection: "bookings", id: activeBooking.id, value: nextValue });
      await reloadRecords();
      setCheckinMsg("تم تسجيل: لم يصل الضيف — بانتظار الإدارة");
    } catch (e) { setCheckinMsg(e instanceof Error ? e.message : "تعذر حفظ النتيجة."); }
    setCheckinBusy(false);
  }
  async function saveCheckinAdminAction() {
    if (!activeBooking || checkinStatus !== "not_arrived") return;
    if (!(isSuperAdmin || currentAdmin?.role === "bookings_manager")) { setCheckinMsg("ليس لديك صلاحية — إجراء الإدارة للأدمن العام ومدير الحجوزات فقط."); return; }
    if (!checkinAdminAction) { setCheckinMsg("اختر إجراء الإدارة أولاً."); return; }
    setCheckinBusy(true); setCheckinMsg("");
    try {
      const now = new Date();
      const entry = { at: now.toISOString(), oldPrice: Number(activeBooking.value?.total || 0), newPrice: Number(activeBooking.value?.total || 0), reason: `تأكيد الدخول التلقائي — النتيجة: لم يصل — إجراء الإدارة: ${checkinAdminAction}${checkinAdminNote.trim() ? ` — ${checkinAdminNote.trim()}` : ""}`, note: checkinAdminNote.trim(), outcome: "checkin_admin_action" };
      const nextValue = { ...activeBooking.value, checkinConfirmation: { ...checkinConfirmation, adminAction: checkinAdminAction, adminNote: checkinAdminNote.trim() }, priceHistory: [...priceHistory, entry] };
      await api("records.replace", { collection: "bookings", id: activeBooking.id, value: nextValue });
      await reloadRecords();
      setCheckinMsg(`تم حفظ إجراء الإدارة: ${checkinAdminAction}`);
    } catch (e) { setCheckinMsg(e instanceof Error ? e.message : "تعذر حفظ إجراء الإدارة."); }
    setCheckinBusy(false);
  }
  async function sendRatingLink(simulated: boolean) {
    if (!activeBooking) return;
    if (ratingStatus === "submitted") { setRatingMsg("تم إرسال التقييم — توقف التكرار التلقائي."); return; }
    if (ratingStatus === "skipped") { setRatingMsg("لا مشكلة — تم إغلاق التقييم، وشكراً لك"); return; }
    if (ratingSentCount >= RATING_MAX_SENDS) { setRatingMsg("تم إرسال رابط التقييم 3 مرات — توقف الإرسال التلقائي لأن التقييم اختياري"); return; }
    if (checkinStatus !== "confirmed") { setRatingMsg("يبدأ تقييم المندوب بعد تأكيد دخول الضيف."); return; }
    if (ratingBusy || ratingAutoRef.current) return;
    ratingAutoRef.current = true;
    setRatingBusy(true); setRatingMsg("");
    try {
      const now = new Date();
      const sentAt = now.toISOString();
      const targetName = activeDelegate?.name || String(activeBooking.value?.delegateName || "");
      const msgText = `كيف كانت تجربتك مع مندوب البرنامج ${targetName}؟ — قيّم من هنا: [رابط التقييم]`;
      const entry = { at: sentAt, oldPrice: Number(activeBooking.value?.total || 0), newPrice: Number(activeBooking.value?.total || 0), reason: `تقييم المندوب التلقائي — أُرسل رابط التقييم للضيف (المرة ${ratingSentCount + 1})${simulated ? " — محاكاة مرور 5 ساعات" : ""}`, note: msgText, outcome: "rating_sent" };
      const nextValue = { ...activeBooking.value, delegateRating: { status: "sent", sentCount: ratingSentCount + 1, firstSentAt: ratingInfo?.firstSentAt || sentAt, lastSentAt: sentAt, targetName, targetRole: activeDelegateMeta?.title || "مندوب البرنامج", targetKey: activeDelegateKey || "" }, priceHistory: [...priceHistory, entry] };
      await api("records.replace", { collection: "bookings", id: activeBooking.id, value: nextValue });
      await reloadRecords();
      setRatingMsg(simulated ? `تمت محاكاة مرور 5 ساعات — أُرسل رابط التقييم للضيف (المرة ${ratingSentCount + 1}).` : `تم إرسال رابط التقييم للضيف تلقائياً (المرة ${ratingSentCount + 1}).`);
      if (simulated) window.open(waLink(`${msgText}\nالحجز رقم #${activeBooking.id}\nافتح صفحة الحجز واختر حجزك ثم نموذج «قيّم مندوب البرنامج».`), "_blank", "noopener");
    } catch (e) { setRatingMsg(e instanceof Error ? e.message : "تعذر إرسال رابط التقييم."); }
    setRatingBusy(false);
    ratingAutoRef.current = false;
  }
  async function submitRating() {
    if (!activeBooking) return;
    if (ratingStatus === "submitted") { setRatingMsg("تم إرسال تقييمك — توقف التكرار التلقائي."); return; }
    if (ratingStatus === "skipped") { setRatingMsg("لا مشكلة — تم إغلاق التقييم، وشكراً لك"); return; }
    if (!ratingStars || ratingStars < 1 || ratingStars > 5) { setRatingMsg("اختر عدد النجوم من 1 إلى 5."); return; }
    if (ratingNote.length > 100) { setRatingMsg("الملاحظة لا تتجاوز 100 حرف."); return; }
    setRatingBusy(true); setRatingMsg("");
    try {
      const now = new Date().toISOString();
      const entry = { at: now, oldPrice: Number(activeBooking.value?.total || 0), newPrice: Number(activeBooking.value?.total || 0), reason: `تقييم المندوب — ${ratingStars} / 5 — ${ratingLabels[ratingStars] || ""}`, note: ratingNote.trim(), outcome: "rating_submitted" };
      const nextValue = { ...activeBooking.value, delegateRating: { ...(ratingInfo || {}), status: "submitted", stars: ratingStars, note: ratingNote.trim(), submittedAt: now, targetName: ratingTargetName, targetRole: ratingInfo?.targetRole || activeDelegateMeta?.title || "مندوب البرنامج" }, priceHistory: [...priceHistory, entry] };
      await api("records.replace", { collection: "bookings", id: activeBooking.id, value: nextValue });
      await reloadRecords();
      setRatingMsg("شكراً لتقييمك — تم إرسال تقييمك لمندوب البرنامج");
    } catch (e) { setRatingMsg(e instanceof Error ? e.message : "تعذر إرسال التقييم."); }
    setRatingBusy(false);
  }
  async function skipRating() {
    if (!activeBooking) return;
    if (ratingStatus === "skipped") { setRatingMsg("لا مشكلة — تم إغلاق التقييم، وشكراً لك"); return; }
    if (ratingStatus === "submitted") { setRatingMsg("تم إرسال تقييمك — توقف التكرار التلقائي."); return; }
    setRatingBusy(true); setRatingMsg("");
    try {
      const now = new Date().toISOString();
      const entry = { at: now, oldPrice: Number(activeBooking.value?.total || 0), newPrice: Number(activeBooking.value?.total || 0), reason: "تقييم المندوب — تخطي التقييم (اختياري)", note: "", outcome: "rating_skipped" };
      const nextValue = { ...activeBooking.value, delegateRating: { ...(ratingInfo || {}), status: "skipped", skippedAt: now, targetName: ratingTargetName, targetRole: ratingInfo?.targetRole || activeDelegateMeta?.title || "مندوب البرنامج" }, priceHistory: [...priceHistory, entry] };
      await api("records.replace", { collection: "bookings", id: activeBooking.id, value: nextValue });
      await reloadRecords();
      setRatingMsg("لا مشكلة — تم إغلاق التقييم، وشكراً لك");
    } catch (e) { setRatingMsg(e instanceof Error ? e.message : "تعذر حفظ التخطي."); }
    setRatingBusy(false);
  }
  async function sendProxyRatingLink(simulated: boolean) {
    const rec = proxySaved.find((r: any) => r.id === activeProxyId);
    if (!rec) return;
    if (rec.value?.delegateRating?.status === "submitted") { setProxyRatingMsg("تم إرسال التقييم — توقف التكرار التلقائي."); return; }
    if (rec.value?.delegateRating?.status === "skipped") { setProxyRatingMsg("لا مشكلة — تم إغلاق التقييم، وشكراً لك"); return; }
    if (Number(rec.value?.delegateRating?.sentCount || 0) >= 3) { setProxyRatingMsg("تم إرسال رابط التقييم 3 مرات — توقف الإرسال التلقائي لأن التقييم اختياري"); return; }
    setProxyRatingBusy(true); setProxyRatingMsg("");
    try {
      const now = new Date().toISOString();
      const targetName = String(rec.value?.performer || "");
      const msgText = `كيف كانت تجربتك مع منفذ العمرة ${targetName}؟ — قيّم من هنا: [رابط التقييم]`;
      const sentCount = Number(rec.value?.delegateRating?.sentCount || 0) + 1;
      const nextValue = { ...rec.value, delegateRating: { ...(rec.value?.delegateRating || {}), status: "sent", sentCount, firstSentAt: rec.value?.delegateRating?.firstSentAt || now, lastSentAt: now, targetName, targetRole: "منفذ العمرة" } };
      await api("records.replace", { collection: "proxy_requests", id: rec.id, value: nextValue });
      await reloadRecords();
      setProxyRatingMsg(`تم إرسال رابط التقييم (المرة ${sentCount}).`);
      if (simulated) window.open(waLink(`${msgText}\nطلب عمرة بالإنابة عن ${rec.value?.deceased || ""}\nافتح صفحة الحجز واختر الطلب ثم نموذج التقييم.`), "_blank", "noopener");
    } catch (e) { setProxyRatingMsg(e instanceof Error ? e.message : "تعذر إرسال رابط التقييم."); }
    setProxyRatingBusy(false);
  }
  async function submitProxyRating() {
    const rec = proxySaved.find((r: any) => r.id === activeProxyId);
    if (!rec) return;
    if (rec.value?.delegateRating?.status === "submitted") { setProxyRatingMsg("تم إرسال تقييمك — توقف التكرار التلقائي."); return; }
    if (rec.value?.delegateRating?.status === "skipped") { setProxyRatingMsg("لا مشكلة — تم إغلاق التقييم، وشكراً لك"); return; }
    if (!proxyRatingStars) { setProxyRatingMsg("اختر عدد النجوم من 1 إلى 5."); return; }
    if (proxyRatingNote.length > 100) { setProxyRatingMsg("الملاحظة لا تتجاوز 100 حرف."); return; }
    setProxyRatingBusy(true); setProxyRatingMsg("");
    try {
      const now = new Date().toISOString();
      const nextValue = { ...rec.value, delegateRating: { ...(rec.value?.delegateRating || {}), status: "submitted", stars: proxyRatingStars, note: proxyRatingNote.trim(), submittedAt: now, targetName: String(rec.value?.performer || ""), targetRole: "منفذ العمرة" } };
      await api("records.replace", { collection: "proxy_requests", id: rec.id, value: nextValue });
      await reloadRecords();
      setProxyRatingMsg("شكراً لتقييمك — تم إرسال تقييمك لمنفذ العمرة");
    } catch (e) { setProxyRatingMsg(e instanceof Error ? e.message : "تعذر إرسال التقييم."); }
    setProxyRatingBusy(false);
  }
  async function skipProxyRating() {
    const rec = proxySaved.find((r: any) => r.id === activeProxyId);
    if (!rec) return;
    if (rec.value?.delegateRating?.status === "skipped") { setProxyRatingMsg("لا مشكلة — تم إغلاق التقييم، وشكراً لك"); return; }
    if (rec.value?.delegateRating?.status === "submitted") { setProxyRatingMsg("تم إرسال تقييمك — توقف التكرار التلقائي."); return; }
    setProxyRatingBusy(true); setProxyRatingMsg("");
    try {
      const nextValue = { ...rec.value, delegateRating: { ...(rec.value?.delegateRating || {}), status: "skipped", skippedAt: new Date().toISOString(), targetName: String(rec.value?.performer || ""), targetRole: "منفذ العمرة" } };
      await api("records.replace", { collection: "proxy_requests", id: rec.id, value: nextValue });
      await reloadRecords();
      setProxyRatingMsg("لا مشكلة — تم إغلاق التقييم، وشكراً لك");
    } catch (e) { setProxyRatingMsg(e instanceof Error ? e.message : "تعذر حفظ التخطي."); }
    setProxyRatingBusy(false);
  }
  useEffect(() => {
    const id = window.setInterval(() => setNowTick(Date.now()), 15000);
    return () => window.clearInterval(id);
  }, []);
  useEffect(() => {
    if (!activeBooking) return;
    if (bookingStatus !== "hotel_accepted" && bookingStatus !== "docs_received") return;
    if (!checkinTargetTime) return;
    if ((!checkinStatus || checkinStatus === "scheduled") && nowTick >= checkinTargetTime.getTime()) {
      sendCheckinConfirmation(false);
      return;
    }
    if (checkinStatus === "sent" && checkinConfirmation?.sentAt) {
      const sentMs = new Date(checkinConfirmation.sentAt).getTime();
      if (!isNaN(sentMs) && nowTick >= sentMs + 30 * 60000) sendCheckinReminder();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nowTick, activeBooking?.id, checkinStatus, bookingStatus]);
  useEffect(() => {
    if (!activeBooking) return;
    if (checkinStatus !== "confirmed") return;
    if (ratingStatus === "submitted" || ratingStatus === "skipped" || ratingSentCount >= 3) return;
    if (!ratingNextSendTime) return;
    if (nowTick >= ratingNextSendTime.getTime()) sendRatingLink(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nowTick, activeBooking?.id, checkinStatus, ratingStatus, ratingNextSendTime ? ratingNextSendTime.getTime() : 0]);
  useEffect(() => {
    if (!activeProxy) return;
    const stage = String(activeProxy.value?.proxyStage || "");
    if (stage === "awaiting_acceptance" && activeProxy.value?.acceptanceDeadline) {
      const dl = new Date(activeProxy.value.acceptanceDeadline).getTime();
      if (!isNaN(dl) && nowTick >= dl) {
        const rec = activeProxy;
        api("records.replace", { collection: "proxy_requests", id: rec.id, value: { ...rec.value, proxyStage: "acceptance_expired", history: [...(Array.isArray(rec.value?.history) ? rec.value.history : []), { at: new Date().toISOString(), stage: "اختيار المؤدين", action: "انتهت مهلة القبول — إعادة إرسال لمؤدين آخرين", note: "انتهت 6 ساعات ولم يقبل أي مؤدٍ" }] } }).then(() => reloadRecords()).catch(() => {});
      }
      return;
    }
    if ((stage === "executed" || stage === "rating_docs") && activeProxy.value?.executionCompletedAt) {
      const due = new Date(new Date(activeProxy.value.executionCompletedAt).getTime() + 8 * 3600000).getTime();
      const sent = Number(activeProxy.value?.delegateRating?.sentCount || 0);
      const st = String(activeProxy.value?.delegateRating?.status || "");
      if (!isNaN(due) && nowTick >= due && sent === 0 && st !== "submitted" && st !== "skipped") {
        if (activeProxyId !== activeProxy.id) setActiveProxyId(activeProxy.id);
        sendProxyRatingLink(false);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nowTick, activeProxy?.id, activeProxy?.value?.proxyStage]);
  useEffect(() => { setRatingStars(0); setRatingNote(""); setRatingMsg(""); }, [activeBooking?.id]);

  /* ── مسار العمرة بالإنابة: المراحل الست ── */
  const PROXY_STAGES = ["طلب العمرة بالإنابة", "التحقق من الدفع", "اختيار المؤدين وقبول واحد", "تنفيذ العمرة", "تقييم المؤدي + إرسال الوثائق", "إصدار الشهادة"];
  function proxyStageIndex(rec: any): number {
    const s = String(rec?.value?.proxyStage || "");
    if (s === "awaiting_payment") return 1;
    if (["select_performers", "awaiting_acceptance", "acceptance_expired"].includes(s)) return 2;
    if (["accepted", "executing"].includes(s)) return 3;
    if (["executed", "rating_docs", "certificate_ready"].includes(s)) return 4;
    if (s === "certificate_issued") return 5;
    return 0;
  }
  function proxyStageLabel(rec: any): string {
    const s = String(rec?.value?.proxyStage || "");
    if (s === "awaiting_payment") return "بانتظار التحقق من الدفع";
    if (s === "select_performers") return "اختيار المؤدين";
    if (s === "awaiting_acceptance") return "بانتظار قبول المؤدي — مهلة 6 ساعات";
    if (s === "acceptance_expired") return "انتهت مهلة القبول — إعادة إرسال لمؤدين آخرين";
    if (s === "accepted") return "تم قبول المؤدي — بانتظار بدء التنفيذ";
    if (s === "executing") return "جارٍ تنفيذ العمرة";
    if (s === "executed") return "تم تنفيذ العمرة — بانتظار التقييم والوثائق";
    if (s === "rating_docs") return "التقييم والوثائق";
    if (s === "certificate_ready") return "جاهز لإصدار الشهادة";
    if (s === "certificate_issued") return "تم إصدار الشهادة";
    return "طلب جديد";
  }
  function fmtCountdown(ms: number): string {
    if (ms <= 0) return "0:00:00";
    const total = Math.floor(ms / 1000);
    const h = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), s = total % 60;
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  const proxyAcceptDeadlineMs = activeProxy?.value?.acceptanceDeadline ? new Date(activeProxy.value.acceptanceDeadline).getTime() - nowTick : 0;
  const proxyRatingDueMs = activeProxy?.value?.executionCompletedAt ? new Date(new Date(activeProxy.value.executionCompletedAt).getTime() + 8 * 3600000).getTime() - nowTick : 0;
  const proxyRatingDone = activeProxy?.value?.delegateRating?.status === "submitted" || activeProxy?.value?.delegateRating?.status === "skipped";
  const proxyDocsDone = Boolean(activeProxy?.value?.docsReceivedAt);
  const proxyCertReady = proxyRatingDone && proxyDocsDone && activeProxy?.value?.proxyStage !== "certificate_issued";
  const proxyCertificate: any = activeProxy ? (proxyCertificates.find((c: any) => String(c.value?.booking_id || "") === String(activeProxy.id)) || (activeProxy.value?.certificateNumber ? { value: { certificate_number: activeProxy.value.certificateNumber, deceased_name: activeProxy.value.deceased, performer_id: activeProxy.value.performerId, performer_name: activeProxy.value.performer, requester_name: activeProxy.value.proxyName, execution_date_greg: activeProxy.value.executionCompletedAt ? gregLine(String(activeProxy.value.executionCompletedAt).slice(0, 10)) : "", execution_date_hijri: activeProxy.value.executionCompletedAt ? hijriLine(String(activeProxy.value.executionCompletedAt).slice(0, 10)) : "", issued_at: activeProxy.value.certificateIssuedAt } } : null)) : null;
  async function updateProxy(rec: any, patch: Record<string, unknown>, historyEntry: { stage: string; action: string; note: string }) {
    const nextHistory = [...(Array.isArray(rec.value?.history) ? rec.value.history : []), { at: new Date().toISOString(), ...historyEntry }];
    await api("records.replace", { collection: "proxy_requests", id: rec.id, value: { ...rec.value, ...patch, history: nextHistory } });
    await reloadRecords();
  }
  async function chooseProxyPayment(method: string) {
    if (!activeProxy) return;
    setProxyBusy(true); setProxyMsg("");
    try {
      await updateProxy(activeProxy, { paymentMethod: method, paymentStatus: "awaiting" }, { stage: "التحقق من الدفع", action: `تم اختيار طريقة الدفع: ${method} — بانتظار التحقق من الدفع`, note: "" });
      setProxyMsg(`تم اختيار طريقة الدفع: ${method} — الحالة الآن: بانتظار التحقق من الدفع.`);
    } catch (e) { setProxyMsg(e instanceof Error ? e.message : "تعذر حفظ طريقة الدفع."); }
    setProxyBusy(false);
  }
  async function verifyProxyPayment(verified: boolean) {
    if (!activeProxy) return;
    if (!canEditBookings) { setProxyMsg("ليس لديك صلاحية — التحقق من الدفع للأدمن العام ومدير الحجوزات فقط."); return; }
    if (verified && !proxyPaymentRef.trim()) { setProxyMsg("أدخل رقم عملية الدفع / الإيصال أولاً."); return; }
    if (!verified && !proxyPaymentReason.trim()) { setProxyMsg("أدخل سبب عدم اكتمال الدفع أولاً."); return; }
    setProxyBusy(true); setProxyMsg("");
    try {
      if (verified) {
        await updateProxy(activeProxy, { paymentStatus: "verified", paymentRef: proxyPaymentRef.trim(), paymentReason: "", proxyStage: "select_performers" }, { stage: "التحقق من الدفع", action: "تم التحقق من الدفع ✓", note: `رقم العملية / الإيصال: ${proxyPaymentRef.trim()} — طريقة الدفع: ${activeProxy.value?.paymentMethod || "—"}` });
        setProxyMsg("تم التحقق من الدفع ✓ — انتقل الطلب لاختيار المؤدين.");
        setProxyPaymentRef("");
      } else {
        await updateProxy(activeProxy, { paymentStatus: "incomplete", paymentReason: proxyPaymentReason.trim() }, { stage: "التحقق من الدفع", action: "الدفع غير مكتمل", note: proxyPaymentReason.trim() });
        setProxyMsg("تم تسجيل: الدفع غير مكتمل — يبقى الطلب بانتظار التحقق من الدفع.");
        setProxyPaymentReason("");
      }
    } catch (e) { setProxyMsg(e instanceof Error ? e.message : "تعذر حفظ نتيجة التحقق."); }
    setProxyBusy(false);
  }
  async function sendProxyToPerformers() {
    if (!activeProxy) return;
    if (!canEditBookings) { setProxyMsg("ليس لديك صلاحية — إرسال الطلب للمؤدين للأدمن العام ومدير الحجوزات فقط."); return; }
    if (proxySelectedPerformers.length < 1 || proxySelectedPerformers.length > 3) { setProxyMsg("اختر من 1 إلى 3 مؤدين."); return; }
    setProxyBusy(true); setProxyMsg("");
    try {
      const invited = proxySelectedPerformers.map(id => { const p: any = displayProxyPerformers.find((x: any) => x.id === id); return { performerId: id, name: p?.name || "", phone: p?.phone || "", nationality: p?.nationality || "" }; });
      const now = new Date();
      await updateProxy(activeProxy, { invitedPerformers: invited, invitedAt: now.toISOString(), acceptanceDeadline: new Date(now.getTime() + 6 * 3600000).toISOString(), proxyStage: "awaiting_acceptance" }, { stage: "اختيار المؤدين", action: `تم إرسال الطلب للمؤدين — تبدأ مهلة القبول (6 ساعات)`, note: `المؤدون: ${invited.map((x: any) => x.name).join("، ")}` });
      setProxyMsg("تم إرسال الطلب للمؤدين — بدأ عدّاد 6 ساعات للقبول.");
    } catch (e) { setProxyMsg(e instanceof Error ? e.message : "تعذر إرسال الطلب للمؤدين."); }
    setProxyBusy(false);
  }
  async function acceptProxyPerformer(performerId: string) {
    if (!activeProxy) return;
    if (String(activeProxy.value?.proxyStage || "") !== "awaiting_acceptance") { setProxyMsg("القبول متاح فقط أثناء مهلة القبول."); return; }
    if (proxyAcceptDeadlineMs <= 0) { setProxyMsg("انتهت مهلة القبول."); return; }
    const p: any = displayProxyPerformers.find((x: any) => x.id === performerId);
    if (!p) return;
    setProxyBusy(true); setProxyMsg("");
    try {
      const now = new Date().toISOString();
      await updateProxy(activeProxy, { acceptedPerformerId: performerId, acceptedPerformerName: p.name, performer: p.name, performerId, acceptedAt: now, proxyStage: "accepted" }, { stage: "قبول المؤدي", action: `تم قبول المؤدي: ${p.name}`, note: `وقت القبول: ${new Date(now).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" })} — أُقفل الطلب على باقي المؤدين` });
      setProxyMsg(`تم قبول المؤدي: ${p.name} — أُقفل الطلب على باقي المؤدين.`);
    } catch (e) { setProxyMsg(e instanceof Error ? e.message : "تعذر حفظ القبول."); }
    setProxyBusy(false);
  }
  async function resendProxyPerformers() {
    if (!activeProxy) return;
    if (!canEditBookings) { setProxyMsg("ليس لديك صلاحية."); return; }
    setProxyBusy(true); setProxyMsg("");
    try {
      await updateProxy(activeProxy, { invitedPerformers: [], invitedAt: "", acceptanceDeadline: "", proxyStage: "select_performers" }, { stage: "اختيار المؤدين", action: "انتهت مهلة القبول — إعادة إرسال لمؤدين آخرين", note: "عاد الطلب للإدارة لاختيار مؤدين آخرين" });
      setProxySelectedPerformers([]);
      setProxyMsg("عاد الطلب للإدارة — اختر مؤدين آخرين وأعد الإرسال.");
    } catch (e) { setProxyMsg(e instanceof Error ? e.message : "تعذر إعادة الإرسال."); }
    setProxyBusy(false);
  }
  async function startProxyExecution() {
    if (!activeProxy) return;
    setProxyBusy(true); setProxyMsg("");
    try {
      await updateProxy(activeProxy, { executionStartedAt: new Date().toISOString(), proxyStage: "executing" }, { stage: "تنفيذ العمرة", action: "بدأت العمرة", note: `المؤدي: ${activeProxy.value?.performer || activeProxy.value?.acceptedPerformerName || "—"}` });
      setProxyMsg("تم تسجيل بدء العمرة.");
    } catch (e) { setProxyMsg(e instanceof Error ? e.message : "تعذر تسجيل بدء العمرة."); }
    setProxyBusy(false);
  }
  async function completeProxyExecution() {
    if (!activeProxy) return;
    setProxyBusy(true); setProxyMsg("");
    try {
      const now = new Date();
      await updateProxy(activeProxy, { executionCompletedAt: now.toISOString(), executionProofNote: proxyExecProof.trim(), execDate: now.toISOString().slice(0, 10), proxyStage: "executed" }, { stage: "تنفيذ العمرة", action: "تم تنفيذ العمرة ✓", note: proxyExecProof.trim() ? `إثبات التنفيذ: ${proxyExecProof.trim()}` : "تم التنفيذ — بدون إثبات إضافي" });
      setProxyMsg("تم تنفيذ العمرة ✓ — بعد 8 ساعات يُرسل رابط التقييم لطالب العمرة تلقائياً.");
      setProxyExecProof("");
    } catch (e) { setProxyMsg(e instanceof Error ? e.message : "تعذر تسجيل التنفيذ."); }
    setProxyBusy(false);
  }
  async function submitProxyDocs() {
    if (!activeProxy) return;
    if (!proxyDocsHaram.trim() || !proxyDocsDuaa.trim()) { setProxyMsg("أدخل وصف صورة الحرم والدعاء أولاً."); return; }
    setProxyBusy(true); setProxyMsg("");
    try {
      const nextStage = proxyRatingDone ? "certificate_ready" : "rating_docs";
      await updateProxy(activeProxy, { docsHaram: proxyDocsHaram.trim(), docsDuaa: proxyDocsDuaa.trim(), docsProof: proxyDocsProof.trim(), docsReceivedAt: new Date().toISOString(), proxyStage: nextStage }, { stage: "إرسال الوثائق", action: "تم إرسال وثائق التنفيذ", note: `صورة من الحرم: ${proxyDocsHaram.trim()} — الدعاء: ${proxyDocsDuaa.trim()}${proxyDocsProof.trim() ? ` — إثبات التنفيذ: ${proxyDocsProof.trim()}` : ""}` });
      setProxyMsg("تم إرسال وثائق التنفيذ.");
      setProxyDocsHaram(""); setProxyDocsDuaa(""); setProxyDocsProof("");
    } catch (e) { setProxyMsg(e instanceof Error ? e.message : "تعذر إرسال الوثائق."); }
    setProxyBusy(false);
  }
  async function issueProxyCertificate() {
    if (!activeProxy) return;
    if (!canEditBookings) { setProxyMsg("ليس لديك صلاحية — إصدار الشهادة للأدمن العام ومدير الحجوزات فقط."); return; }
    if (!proxyRatingDone) { setProxyMsg("لا يمكن إصدار الشهادة قبل وصول التقييم أو تخطيه."); return; }
    if (!proxyDocsDone) { setProxyMsg("لا يمكن إصدار الشهادة قبل وصول الوثائق."); return; }
    setProxyBusy(true); setProxyMsg("");
    try {
      const execIso = String(activeProxy.value?.executionCompletedAt || "").slice(0, 10) || String(activeProxy.value?.execDate || "").slice(0, 10);
      const certNumber = `CERT-${new Date().getFullYear()}-${String(proxyCertificates.length + 1).padStart(4, "0")}`;
      const issuedAt = new Date().toISOString();
      const certValue = { booking_id: activeProxy.id, deceased_name: activeProxy.value?.deceased || "", performer_id: activeProxy.value?.performerId || "", performer_name: activeProxy.value?.performer || "", requester_name: activeProxy.value?.proxyName || "", execution_date_greg: execIso ? gregLine(execIso) : "", execution_date_hijri: execIso ? hijriLine(execIso) : "", certificate_number: certNumber, issued_at: issuedAt };
      await api("records.create", { collection: "proxy_certificates", idempotency_key: `proxy-cert-${activeProxy.id}-${Date.now()}`, value: certValue });
      await updateProxy(activeProxy, { certificateNumber: certNumber, certificateIssuedAt: issuedAt, proxyStage: "certificate_issued" }, { stage: "إصدار الشهادة", action: `تم إصدار شهادة العمرة بالإنابة — رقم الشهادة: ${certNumber}`, note: `عن: ${activeProxy.value?.deceased || ""} — المؤدي: ${activeProxy.value?.performer || ""}` });
      setProxyMsg(`تم إصدار شهادة العمرة بالإنابة — رقم الشهادة: ${certNumber}`);
      setProxyShowCert(true);
    } catch (e) { setProxyMsg(e instanceof Error ? e.message : "تعذر إصدار الشهادة."); }
    setProxyBusy(false);
  }
  async function saveProxyPerformer() {
    if (!canManageDelegates) { setProxyMsg("ليس لديك صلاحية — إضافة المؤدين للأدمن العام فقط."); return; }
    if (!proxyPerformerName.trim()) { setProxyMsg("أدخل اسم المؤدي."); return; }
    setProxyBusy(true); setProxyMsg("");
    try {
      await api("records.create", { collection: "proxy_performers", idempotency_key: `proxy-performer-${Date.now()}-${Math.random().toString(36).slice(2)}`, value: { baseId: "", name: proxyPerformerName.trim(), phone: proxyPerformerPhone.trim(), nationality: proxyPerformerNationality.trim(), total_umrahs: 0, avg_rating: 0, available: true } });
      await reloadRecords();
      setProxyMsg("تمت إضافة المؤدي.");
      setProxyPerformerName(""); setProxyPerformerPhone(""); setProxyPerformerNationality("");
    } catch (e) { setProxyMsg(e instanceof Error ? e.message : "تعذر إضافة المؤدي."); }
    setProxyBusy(false);
  }

  /* ── وظائف الإدارات: تحميل وحفظ عبر records ── */
  async function reloadAdminLists() {
    try {
      const pr = await api("records.list", { collection: "programs" });
      setAdminPrograms(pr.records || []);
      const dl = await api("records.list", { collection: "delegates" });
      setAdminDelegates(dl.records || []);
      const gu = await api("records.list", { collection: "booking_guests" });
      setAllGuests(gu.records || []);
      setAdminListMsg("");
    } catch { setAdminListMsg("تعذر تحميل قوائم الإدارات الآن."); }
    try {
      const ad = await api("records.list", { collection: "admins" });
      setAdminsRecords(ad.records || []);
      const lg = await api("records.list", { collection: "permissions_log" });
      setPermissionsLog(lg.records || []);
    } catch { /* تبقى القوائم الافتراضية للصلاحيات عند تعذر التحميل */ }
  }
  useEffect(() => { reloadAdminLists(); reloadSitePages(); }, []);
  async function reloadSitePages() {
    try {
      const s = await api("records.list", { collection: "site_settings" });
      const rec: any = (s.records || []).find((r: any) => r.value?.type === "social");
      if (rec) {
        const merged: Record<string, string> = { ...DEFAULT_SOCIAL_LINKS };
        socialItems.forEach(it => { if (String(rec.value?.[it.key] || "").trim()) merged[it.key] = String(rec.value[it.key]).trim(); });
        setSocialLinks(merged); setSocialEdits(merged); setSocialRecordId(rec.id);
      }
    } catch { /* تبقى الروابط الافتراضية عند تعذر التحميل */ }
    try {
      const o = await api("records.list", { collection: "offers" });
      setPartnerOffers(o.records || []);
    } catch { /* تبقى قائمة العروض الحالية عند تعذر التحميل */ }
  }
  async function saveSocialLinks() {
    if (!isSuperAdmin) { setSocialMsg("ليس لديك صلاحية — تعديل روابط الشبكات الاجتماعية للأدمن العام فقط."); return; }
    const cleaned: Record<string, string> = {};
    for (const it of socialItems) {
      const v = String(socialEdits[it.key] || "").trim();
      if (!v) { setSocialMsg(`أدخل رابط ${it.label}.`); return; }
      cleaned[it.key] = v.startsWith("http://") || v.startsWith("https://") ? v : `https://${v}`;
    }
    setSocialBusy(true); setSocialMsg("");
    try {
      const value = { type: "social", ...cleaned };
      if (socialRecordId) await api("records.replace", { collection: "site_settings", id: socialRecordId, value });
      else { const created: any = await api("records.create", { collection: "site_settings", idempotency_key: `site-social-${Date.now()}-${Math.random().toString(36).slice(2)}`, value }); if (created?.id) setSocialRecordId(created.id); }
      setSocialLinks(cleaned);
      setSocialMsg("تم حفظ روابط الشبكات الاجتماعية — تحدثت في الفوتر تلقائياً.");
    } catch (e) { setSocialMsg(e instanceof Error ? e.message : "تعذر حفظ الروابط."); }
    setSocialBusy(false);
  }
  async function submitPartnerOffer() {
    if (!offerForm.ownerName.trim()) { setOfferMsg("أدخل اسم صاحب العرض."); return; }
    if (!offerForm.hotelName.trim()) { setOfferMsg("أدخل اسم الفندق / البرنامج."); return; }
    if (!offerForm.phone.trim()) { setOfferMsg("أدخل رقم الجوال واتساب."); return; }
    if (!offerForm.description.trim()) { setOfferMsg("أدخل وصف العرض."); return; }
    setOfferBusy(true); setOfferMsg("");
    try {
      await api("records.create", {
        collection: "offers",
        idempotency_key: `offer-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        value: {
          ownerName: offerForm.ownerName.trim(), offerType: offerForm.offerType, hotelName: offerForm.hotelName.trim(), city: offerForm.city,
          phone: offerForm.phone.trim(), bedPrice: offerForm.bedPrice.trim() ? parseInt(offerForm.bedPrice, 10) : null,
          roomPrice: offerForm.roomPrice.trim() ? parseInt(offerForm.roomPrice, 10) : null,
          description: offerForm.description.trim(), notes: offerForm.notes.trim(), status: "pending_review", createdAt: new Date().toISOString(),
        },
      });
      await reloadSitePages();
      setOfferForm({ ownerName: "", offerType: "فندق", hotelName: "", city: "مكة", phone: "", bedPrice: "", roomPrice: "", description: "", notes: "" });
      setOfferMsg("تم إرسال عرضك للإدارة — سيتواصل معك فريق عمرة المقيم والزائر");
    } catch (e) { setOfferMsg(e instanceof Error ? e.message : "تعذر إرسال العرض."); }
    setOfferBusy(false);
  }
  async function updatePartnerOfferStatus(rec: any, status: string) {
    if (!isSuperAdmin) { setOfferAdminMsg("ليس لديك صلاحية — مراجعة العروض للأدمن العام فقط."); return; }
    try {
      await api("records.replace", { collection: "offers", id: rec.id, value: { ...rec.value, status } });
      await reloadSitePages();
      setOfferAdminMsg(status === "approved" ? "تمت الموافقة على العرض." : "تم رفض العرض.");
    } catch (e) { setOfferAdminMsg(e instanceof Error ? e.message : "تعذر تحديث حالة العرض."); }
  }
  function selectAdminBooking(r: any) {
    setAdminBookingId(r.id);
    setAdminBookingStatus(String(r.value?.bookingStatus || "pending_review"));
    setAdminBookingPrice(String(r.value?.total ?? ""));
    setAdminBookingReason("");
    setAdminBookingMsg("");
    setActiveBookingId(r.id);
  }
  async function saveAdminBooking(sendForm: boolean) {
    if (!canEditBookings) { setAdminBookingMsg("ليس لديك صلاحية — تعديل الحجوزات للأدمن العام ومدير الحجوزات فقط."); return; }
    const rec = saved.find((r: any) => r.id === adminBookingId);
    if (!rec) { setAdminBookingMsg("اختر حجزاً من الجدول أولاً."); return; }
    const parsed = parseInt(adminBookingPrice, 10);
    if (!parsed || parsed <= 0) { setAdminBookingMsg("أدخل القيمة الجديدة أكبر من صفر."); return; }
    if (!adminBookingReason.trim() && parsed !== Number(rec.value?.total || 0)) { setAdminBookingMsg("أدخل سبب التعديل."); return; }
    setAdminBookingBusy(true); setAdminBookingMsg("");
    try {
      const oldPrice = Number(rec.value?.total || 0);
      const hist = Array.isArray(rec.value?.priceHistory) ? rec.value.priceHistory : [];
      const updatedHistory = parsed !== oldPrice ? [...hist.map((e: any) => e.outcome === "pending" ? { ...e, outcome: "superseded" } : e), { at: new Date().toISOString(), oldPrice, newPrice: parsed, reason: adminBookingReason.trim() || "تعديل من إدارة الحجوزات", note: "", outcome: sendForm ? "pending" : "pending" }] : hist;
      const nextStatus = sendForm ? "pending_guest" : adminBookingStatus;
      await api("records.replace", { collection: "bookings", id: rec.id, value: { ...rec.value, total: parsed, currentPrice: parsed, bookingStatus: nextStatus, priceHistory: updatedHistory } });
      await reloadRecords(); await reloadAdminLists();
      void logPermissionAction(sendForm ? "إرسال نموذج القيمة المعدّلة للضيف" : "تعديل حجز", "bookings", rec.id);
      setAdminBookingMsg(sendForm ? "تم إرسال نموذج القيمة المعدّلة للضيف." : "تم حفظ تعديل الحجز.");
      if (sendForm) window.open(waLink(`تم تعديل سعر حجزك من ${oldPrice} إلى ${parsed} ريال — اضغط: موافق / رفض / إعادة الحجز من جديد\nسبب التعديل: ${adminBookingReason.trim() || "تعديل من الإدارة"}\nالخدمة: ${rec.value?.service || ""}\nالعرض: ${rec.value?.offerTitle || ""}`), "_blank", "noopener");
    } catch (e) { setAdminBookingMsg(e instanceof Error ? e.message : "تعذر حفظ تعديل الحجز."); }
    setAdminBookingBusy(false);
  }
  function editDelegateRow(d: any) {
    setDelegateForm({ recordId: String(d.recordId || ""), baseKey: String(d.sectionKey || ""), name: String(d.name || ""), phone: String(d.phone || ""), sectionKey: String(d.sectionKey || "hotels"), sectionLabel: String(d.sectionLabel || "فندق"), active: d.active !== false });
    setDelegateAdminMsg("");
    document.getElementById("delegate-form")?.scrollIntoView({ behavior: "smooth" });
  }
  async function saveDelegateRow() {
    if (!canManageDelegates) { setDelegateAdminMsg("ليس لديك صلاحية — تغيير المناديب للأدمن العام فقط."); return; }
    if (!delegateForm.name.trim()) { setDelegateAdminMsg("أدخل اسم المندوب."); return; }
    if (!delegateForm.phone.trim()) { setDelegateAdminMsg("أدخل رقم جوال المندوب."); return; }
    setDelegateAdminBusy(true); setDelegateAdminMsg("");
    try {
      const value = { baseKey: delegateForm.baseKey || delegateForm.sectionKey, sectionKey: delegateForm.sectionKey, sectionLabel: delegateForm.sectionLabel, name: delegateForm.name.trim(), phone: delegateForm.phone.trim(), active: delegateForm.active };
      if (delegateForm.recordId) await api("records.replace", { collection: "delegates", id: delegateForm.recordId, value });
      else await api("records.create", { collection: "delegates", idempotency_key: `delegate-admin-${delegateForm.baseKey || delegateForm.sectionKey}-${Date.now()}-${Math.random().toString(36).slice(2)}`, value });
      await reloadAdminLists(); await reloadRecords();
      setDelegateAdminMsg("تم حفظ المندوب في قاعدة البيانات.");
      setDelegateForm({ recordId: "", baseKey: "", name: "", phone: "", sectionKey: "hotels", sectionLabel: "فندق", active: true });
    } catch (e) { setDelegateAdminMsg(e instanceof Error ? e.message : "تعذر حفظ المندوب."); }
    setDelegateAdminBusy(false);
  }
  async function deleteDelegateRow(d: any) {
    if (!canManageDelegates) { setDelegateAdminMsg("ليس لديك صلاحية — حذف المناديب للأدمن العام فقط."); return; }
    setDelegateAdminBusy(true); setDelegateAdminMsg("");
    try {
      if (d.recordId) await api("records.delete", { collection: "delegates", id: d.recordId });
      else await api("records.create", { collection: "delegates", idempotency_key: `delegate-inactive-${d.sectionKey}-${Date.now()}-${Math.random().toString(36).slice(2)}`, value: { baseKey: d.sectionKey, sectionKey: d.sectionKey, sectionLabel: d.sectionLabel, name: d.name, phone: d.phone, active: false } });
      await reloadAdminLists();
      setDelegateAdminMsg("تم حذف / إيقاف المندوب.");
    } catch (e) { setDelegateAdminMsg(e instanceof Error ? e.message : "تعذر حذف المندوب."); }
    setDelegateAdminBusy(false);
  }
  async function toggleDelegateActive(d: any) {
    if (!canManageDelegates) { setDelegateAdminMsg("ليس لديك صلاحية — تغيير المناديب للأدمن العام فقط."); return; }
    setDelegateAdminBusy(true);
    try {
      const value = { baseKey: d.sectionKey, sectionKey: d.sectionKey, sectionLabel: d.sectionLabel, name: d.name, phone: d.phone, active: !d.active };
      if (d.recordId) await api("records.replace", { collection: "delegates", id: d.recordId, value });
      else await api("records.create", { collection: "delegates", idempotency_key: `delegate-toggle-${d.sectionKey}-${Date.now()}-${Math.random().toString(36).slice(2)}`, value });
      await reloadAdminLists();
    } catch (e) { setDelegateAdminMsg(e instanceof Error ? e.message : "تعذر تغيير حالة المندوب."); }
    setDelegateAdminBusy(false);
  }
  function editProgramRow(p: any) {
    setProgramForm({ recordId: String(p.recordId || ""), baseId: String(p.id || ""), section: String(p.section || "فندق"), name: String(p.name || ""), baseBedPrice: String(p.baseBedPrice ?? 100), privateRoomPrice: String(p.privateRoomPrice ?? 220), nightsDefault: String(p.nightsDefault ?? 1), description: String(p.description || ""), active: p.active !== false, isFeatured: p.is_featured === true || Number(p.is_featured) === 1, sortOrder: String(p.sort_order ?? 0) });
    setProgramMsg("");
    document.getElementById("program-form")?.scrollIntoView({ behavior: "smooth" });
  }
  async function saveProgramRow() {
    if (!canManagePrograms) { setProgramMsg("ليس لديك صلاحية — تغيير البرامج للأدمن العام فقط."); return; }
    if (!programForm.name.trim()) { setProgramMsg("أدخل اسم البرنامج."); return; }
    const base = parseInt(programForm.baseBedPrice, 10);
    const priv = parseInt(programForm.privateRoomPrice, 10);
    const nightsDef = parseInt(programForm.nightsDefault, 10);
    if (!base || base <= 0 || !priv || priv <= 0 || !nightsDef || nightsDef < 1) { setProgramMsg("أدخل أسعاراً صحيحة وعدد ليالي افتراضي 1 فأكثر."); return; }
    setProgramBusy(true); setProgramMsg("");
    try {
      const value = { baseId: programForm.baseId || "", section: programForm.section, name: programForm.name.trim(), baseBedPrice: base, tripleMultiplier: 1.30, doubleMultiplier: 1.50, quintupleMultiplier: 0.90, privateRoomPrice: priv, nightsDefault: nightsDef, description: programForm.description.trim(), active: programForm.active, is_featured: programForm.isFeatured, sort_order: parseInt(programForm.sortOrder, 10) || 0 };
      if (programForm.recordId) await api("records.replace", { collection: "programs", id: programForm.recordId, value });
      else await api("records.create", { collection: "programs", idempotency_key: `program-${programForm.baseId || programForm.name}-${Date.now()}-${Math.random().toString(36).slice(2)}`, value });
      await reloadAdminLists();
      setProgramMsg("تم حفظ البرنامج في قاعدة البيانات.");
      setProgramForm({ recordId: "", baseId: "", section: "فندق", name: "", baseBedPrice: "100", privateRoomPrice: "220", nightsDefault: "1", description: "", active: true, isFeatured: false, sortOrder: "0" });
    } catch (e) { setProgramMsg(e instanceof Error ? e.message : "تعذر حفظ البرنامج."); }
    setProgramBusy(false);
  }
  async function deleteProgramRow(p: any) {
    if (!canManagePrograms) { setProgramMsg("ليس لديك صلاحية — تغيير البرامج للأدمن العام فقط."); return; }
    if (!p.recordId) { setProgramMsg("البرنامج الافتراضي لا يُحذف — عدّل قيمه أو أوقفه."); return; }
    if (!window.confirm(`حذف البرنامج «${p.name}»؟`)) return;
    setProgramBusy(true);
    try {
      await api("records.delete", { collection: "programs", id: p.recordId });
      await reloadAdminLists();
      setProgramMsg("تم حذف البرنامج.");
    } catch (e) { setProgramMsg(e instanceof Error ? e.message : "تعذر حذف البرنامج."); }
    setProgramBusy(false);
  }
  async function toggleProgramActive(p: any) {
    if (!canManagePrograms) { setProgramMsg("ليس لديك صلاحية — تغيير البرامج للأدمن العام فقط."); return; }
    setProgramBusy(true);
    try {
      const value = { baseId: p.id, section: p.section, name: p.name, baseBedPrice: p.baseBedPrice, tripleMultiplier: 1.30, doubleMultiplier: 1.50, quintupleMultiplier: 0.90, privateRoomPrice: p.privateRoomPrice, nightsDefault: p.nightsDefault, description: p.description, active: !p.active, is_featured: p.is_featured === true || Number(p.is_featured) === 1, sort_order: Number(p.sort_order ?? 0) || 0 };
      if (p.recordId) await api("records.replace", { collection: "programs", id: p.recordId, value });
      else await api("records.create", { collection: "programs", idempotency_key: `program-toggle-${p.id}-${Date.now()}-${Math.random().toString(36).slice(2)}`, value });
      await reloadAdminLists();
    } catch (e) { setProgramMsg(e instanceof Error ? e.message : "تعذر تغيير حالة البرنامج."); }
    setProgramBusy(false);
  }

  /* تمييز برنامج كـ«مختار ومفضل من الإدارة» أو إزالته، من صف الجدول مباشرة */
  async function toggleProgramFeatured(p: any) {
    if (!canManagePrograms) { setProgramMsg("ليس لديك صلاحية — تغيير البرامج للأدمن العام فقط."); return; }
    setProgramBusy(true);
    const wasFeatured = p.is_featured === true || Number(p.is_featured) === 1;
    try {
      const value = { baseId: p.id, section: p.section, name: p.name, baseBedPrice: p.baseBedPrice, tripleMultiplier: 1.30, doubleMultiplier: 1.50, quintupleMultiplier: 0.90, privateRoomPrice: p.privateRoomPrice, nightsDefault: p.nightsDefault, description: p.description, active: p.active !== false, is_featured: !wasFeatured, sort_order: Number(p.sort_order ?? 0) || 0 };
      if (p.recordId) await api("records.replace", { collection: "programs", id: p.recordId, value });
      else await api("records.create", { collection: "programs", idempotency_key: `program-feature-${p.id}-${Date.now()}-${Math.random().toString(36).slice(2)}`, value });
      await reloadAdminLists();
      setProgramMsg(!wasFeatured ? "تم تمييز البرنامج كمختار ومفضل من الإدارة." : "تم إلغاء تمييز البرنامج.");
    } catch (e) { setProgramMsg(e instanceof Error ? e.message : "تعذر تغيير التمييز."); }
    setProgramBusy(false);
  }
  async function setGuestDocStatus(g: any, status: string) {
    if (!canManageGuests) { setGuestAdminMsg("ليس لديك صلاحية — الوثائق للأدمن العام فقط."); return; }
    setGuestAdminBusy(true); setGuestAdminMsg("");
    try {
      const v = g.value || {};
      await api("records.replace", { collection: "booking_guests", id: g.id, value: { ...v, docStatus: status, docReviewedAt: new Date().toISOString() } });
      await reloadAdminLists();
      setGuestAdminMsg(`تم تحديث حالة وثائق ${String(v.name || "")} إلى: ${status}`);
    } catch (e) { setGuestAdminMsg(e instanceof Error ? e.message : "تعذر تحديث حالة الوثائق."); }
    setGuestAdminBusy(false);
  }
  function buildExport() {
    const stages = saved.flatMap((r: any) => (Array.isArray(r.value?.priceHistory) ? r.value.priceHistory : []).map((e: any, i: number) => ({ id: `${r.id}-stage-${i}`, booking_id: r.id, stage: e.outcome === "approved" ? "ضيف" : e.outcome === "hotel_pre_approved" ? "مندوب" : e.outcome === "hotel_accepted" ? "إدارة ومندوب" : e.outcome === "pending" ? "تعديل" : "إدارة", actor: "الإدارة / المندوب / الضيف", action: e.reason || "", reason: e.note || "", created_at: e.at || "" })));
    const priceMods = saved.flatMap((r: any) => (Array.isArray(r.value?.priceHistory) ? r.value.priceHistory : []).filter((e: any) => e.oldPrice !== undefined && e.newPrice !== undefined).map((e: any, i: number) => ({ id: `${r.id}-price-${i}`, booking_id: r.id, old_price: e.oldPrice, new_price: e.newPrice, reason: e.reason || "", by_admin: true, guest_decision: e.outcome === "approved" ? "موافق" : e.outcome === "rejected" ? "رفض" : e.outcome === "rebooked" ? "إعادة حجز" : "بانتظار", created_at: e.at || "" })));
    const checkins = saved.filter((r: any) => r.value?.checkinConfirmation).map((r: any) => ({ id: `${r.id}-checkin`, booking_id: r.id, scheduled_at: r.value.checkinConfirmation.entryTime || "", sent_at: r.value.checkinConfirmation.sentAt || "", delegate_response: r.value.checkinConfirmation.outcome || "", responded_at: r.value.checkinConfirmation.confirmedAt || "" }));
    const ratings = saved.filter((r: any) => r.value?.delegateRating).map((r: any) => ({ id: `${r.id}-rating`, booking_id: r.id, delegate_id: r.value.delegateRating.targetKey || "", stars: r.value.delegateRating.stars || null, note_max_100: r.value.delegateRating.note || "", sent_count: r.value.delegateRating.sentCount || 0, status: r.value.delegateRating.status === "submitted" ? "مقيّم" : r.value.delegateRating.status === "skipped" ? "تخطي" : r.value.delegateRating.status === "sent" ? "مرسل" : "توقف" }));
    const data = {
      bookings: saved.map((r: any) => ({ id: r.id, guest_name: r.value?.firstName || "", guest_phone: r.value?.phone || "", service: r.value?.service || "", offer: r.value?.offerTitle || "", booking_date_greg: r.value?.checkInGreg || r.value?.checkIn || "", booking_date_hijri: r.value?.checkInHijri || "", nights: r.value?.nights ?? null, checkout_date: r.value?.checkoutGreg || r.value?.checkout || "", room_type: r.value?.bedRoomType || r.value?.room || "", beds_count: r.value?.beds ?? null, base_price: r.value?.offerPrice ?? null, final_price: r.value?.total ?? null, status: r.value?.bookingStatus || "", delegate_id: r.value?.delegateName || "", created_at: r.value?.createdAt || "" })),
      booking_stages: stages,
      price_modifications: priceMods,
      delegates: displayDelegates.map((d: any) => ({ id: d.id, name: d.name, phone: d.phone, section: d.sectionLabel, avg_rating: delegateStats(d.sectionKey).avg, total_bookings: delegateStats(d.sectionKey).total, active: d.active })),
      programs: displayPrograms.map((p: any) => ({ id: p.id, section: p.section, name: p.name, base_bed_price_quad: p.baseBedPrice, triple_multiplier: 1.30, double_multiplier: 1.50, quintuple_multiplier: 0.90, private_room_price: p.privateRoomPrice, nights_default: p.nightsDefault, active: p.active })),
      guests: allGuests.map((r: any) => ({ id: r.id, booking_id: r.value?.bookingId || "", name: r.value?.name || "", doc_type: r.value?.docType || "", doc_number: r.value?.docNumber || "", nationality: r.value?.nationality || "", phone: r.value?.phone || "", birth_day: r.value?.dobDay || "", birth_month: r.value?.dobMonth || "", birth_year: r.value?.dobYear || "", doc_image: "رفع الصور غير متاح بعد", status: r.value?.docStatus || (guestDocComplete(r) ? "مكتملة" : "ناقصة") })),
      checkins,
      ratings,
      whatsapp_logs: [] as any[],
      proxy_performers: displayProxyPerformers.map((d: any) => ({ id: d.id, name: d.name, phone: d.phone, nationality: d.nationality, total_umrahs: d.totalUmrahs, avg_rating: d.avgRating, available: d.available })),
      proxy_certificates: proxyCertificates.map((r: any) => ({ id: r.id, booking_id: r.value?.booking_id || "", deceased_name: r.value?.deceased_name || "", performer_id: r.value?.performer_id || "", requester_name: r.value?.requester_name || "", execution_date_greg: r.value?.execution_date_greg || "", execution_date_hijri: r.value?.execution_date_hijri || "", certificate_number: r.value?.certificate_number || "", issued_at: r.value?.issued_at || "" })),
      admins: displayAdmins.map((r: any) => ({ id: r.id, name: r.value?.name || "", phone: r.value?.phone || "", role: r.value?.role || "", code: r.value?.code || "", allowed_departments: r.value?.allowedDepartments || [], active: r.value?.active !== false, last_login: r.value?.last_login || "" })),
      permissions_log: permissionsLog.map((r: any) => ({ id: r.id, admin_id: r.value?.admin_id || "", admin_name: r.value?.admin_name || "", admin_role: r.value?.admin_role || "", action: r.value?.action || "", department: r.value?.department || "", booking_id: r.value?.booking_id || "", created_at: r.value?.created_at || "" })),
    };
    const json = JSON.stringify(data, null, 2);
    setExportJson(json);
    setExportMsg(`تم تجهيز التصدير: ${data.bookings.length} حجز، ${data.guests.length} ضيف، ${data.delegates.length} مندوب، ${data.programs.length} برنامج.`);
  }
  function copyExport() {
    if (!exportJson || !exportRef.current) { setExportMsg("جهّز التصدير أولاً بالزر أعلاه."); return; }
    exportRef.current.select();
    try { document.execCommand("copy"); setExportMsg("تم نسخ JSON — الصقه في أي مكان."); } catch { setExportMsg("حدّد النص في المربع وانسخه يدوياً."); }
  }
  const filteredAdminBookings = saved.filter((r: any) => {
    if (currentAdmin?.role === "delegate" && delegateKeyFromServiceLabel(r.value?.service) !== currentAdmin.program) return false;
    const q = adminBookingSearch.trim();
    if (!q) return true;
    return String(r.id).includes(q) || String(r.value?.firstName || "").includes(q) || String(r.value?.phone || "").includes(q);
  });
  const filteredAdminGuests = allGuests.filter((r: any) => {
    const q = adminGuestSearch.trim();
    if (!q) return true;
    return String(r.value?.name || "").includes(q) || String(r.value?.docNumber || "").includes(q);
  });
  const filteredAdminDelegates = displayDelegates.filter((d: any) => {
    const q = adminDelegateSearch.trim();
    if (!q) return true;
    return String(d.name || "").includes(q) || String(d.phone || "").includes(q) || String(d.sectionLabel || "").includes(q);
  });
  const filteredAdminPrograms = displayPrograms.filter((p: any) => {
    const q = adminProgramSearch.trim();
    if (!q) return true;
    return String(p.name || "").includes(q) || String(p.section || "").includes(q);
  });

  /* القائمة المناسبة فقط */
  const activeSection = !service
    ? null
    : service === "hotels"
      ? bookingMethod === "bed"
        ? { title: "عروض الحجز بالسرير", color: "#1e40af", icon: <BedDouble size={22} />, offers: bedOffers, per: "سعر السرير لليلة" }
        : bookingMethod === "room"
          ? { title: "الغرف الخاصة", color: "#1e40af", icon: <Building2 size={22} />, offers: roomOffers, per: "سعر الغرفة لليلة" }
          : null
      : service === "madinah"
        ? { title: "عروض زيارة المدينة", color: "#b45309", icon: <MapPin size={22} />, offers: madinahOffers, per: "سعر الباقة" }
        : service === "umrah"
          ? { title: "باقات العمرة", color: "#0f766e", icon: <MoonStar size={22} />, offers: umrahOffers, per: "سعر الباقة" }
          : null;

  const delegateRatingStats = (key: string) => {
    const list = saved.filter((r: any) => delegateKeyFromServiceLabel(r.value?.service) === key && r.value?.delegateRating?.status === "submitted" && typeof r.value.delegateRating.stars === "number");
    const count = list.length;
    const avg = count ? (list.reduce((s: number, r: any) => s + Number(r.value.delegateRating.stars || 0), 0) / count).toFixed(1) : "—";
    return { count, avg };
  };
  const allRatings: any[] = [
    ...saved.filter((r: any) => r.value?.delegateRating?.status === "submitted").map((r: any) => ({ kind: "booking", id: r.id, targetName: r.value.delegateRating.targetName || r.value?.delegateName || "", targetRole: r.value.delegateRating.targetRole || "مندوب البرنامج", stars: Number(r.value.delegateRating.stars || 0), note: String(r.value.delegateRating.note || ""), at: r.value.delegateRating.submittedAt || "", guest: r.value?.firstName || "", service: r.value?.service || "", offer: r.value?.offerTitle || "" })),
    ...proxySaved.filter((r: any) => r.value?.delegateRating?.status === "submitted").map((r: any) => ({ kind: "proxy", id: r.id, targetName: r.value.delegateRating.targetName || r.value?.performer || "", targetRole: "منفذ العمرة", stars: Number(r.value.delegateRating.stars || 0), note: String(r.value.delegateRating.note || ""), at: r.value.delegateRating.submittedAt || "", guest: r.value?.proxyName || "", service: "عمرة بالإنابة", offer: `عن ${r.value?.deceased || ""}` })),
  ].sort((a, b) => String(b.at || "").localeCompare(String(a.at || "")));

  /* الزائر يرى الصفحة الجديدة فقط، ولا يوجد فيها أي زر أو رابط للدخول.
     شاشة الدخول تُفتح من الرابط المباشر #admin وحدها، وهي داخل نفس التصميم.
     بعد تسجيل الدخول تُعرض لوحة الإدارة كما هي. */
  if (!authUser) {
    if (!hashView) {
      return <GuestPage />;
    }
    return (
      <LoginScreen
        busy={authBusy}
        message={authMsg}
        onBack={() => { setAuthMsg(""); window.location.hash = ""; }}
        onSubmit={(email, password) => { void submitAuth(email, password); }}
      />
    );
  }

  return (
    <div dir="rtl" lang="ar" data-safe-area-inset-root style={{ boxSizing: "border-box", paddingTop: "var(--safe-area-inset-top)", minHeight: "100vh", background: "var(--bg-page)" }} className="overflow-x-clip pb-28">
      <header data-safe-area-sticky-top style={{ top: "var(--safe-area-inset-top)" }} className="sticky z-50 border-b-2 border-[#9e833b] bg-[#084c35] text-white">
        <div className="mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="text-xl font-black text-[#e7c35a] sm:text-2xl">{t.brand}</div>
          <nav className="flex flex-wrap gap-1 text-[.85rem] font-bold">
            <button type="button" onClick={() => openStaticPage("home")} className="rounded-lg px-3 py-1.5 hover:bg-white/10 hover:text-[#e7c35a]">الرئيسية</button>
            <a className="rounded-lg px-3 py-1.5 hover:bg-white/10 hover:text-[#e7c35a]" href="#booking" onClick={() => setStaticPage("home")}>الحجز</a>
            <a className="rounded-lg px-3 py-1.5 hover:bg-white/10 hover:text-[#e7c35a]" href="#offers" onClick={() => setStaticPage("home")}>العروض</a>
            <a className="rounded-lg px-3 py-1.5 hover:bg-white/10 hover:text-[#e7c35a]" href="#proxy" onClick={() => setStaticPage("home")}>بالإنابة</a>
            <a className="rounded-lg px-3 py-1.5 hover:bg-white/10 hover:text-[#e7c35a]" href="#admin" onClick={() => setStaticPage("home")}>الإدارات</a>
            <button type="button" onClick={() => openStaticPage("about")} className="rounded-lg px-3 py-1.5 hover:bg-white/10 hover:text-[#e7c35a]">من نحن</button>
            <button type="button" onClick={() => openStaticPage("policy")} className="rounded-lg px-3 py-1.5 hover:bg-white/10 hover:text-[#e7c35a]">سياسة الموقع</button>
            <button type="button" onClick={() => openStaticPage("add-offer")} className="rounded-lg px-3 py-1.5 hover:bg-white/10 hover:text-[#e7c35a]">أضف عرضك معنا</button>
            <button type="button" onClick={() => openStaticPage("contact")} className="rounded-lg px-3 py-1.5 hover:bg-white/10 hover:text-[#e7c35a]">تواصل معنا</button>
          </nav>
        </div>
      </header>

      <section id="auth-panel" className="mx-auto max-w-[1160px] px-4 pt-4 sm:px-6">
        <div className="rounded-2xl border border-[rgba(231,195,90,.45)] bg-white p-4 shadow-sm">
          {authUser ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-black text-[#12221d]">مرحباً، {authUser.name}</p>
              <button type="button" onClick={logoutAuth} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-black">تسجيل الخروج</button>
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-[auto_1fr_1fr_1fr_auto] md:items-end">
              <div className="flex gap-2">
                <button type="button" onClick={() => setAuthMode("login")} className={`rounded-lg px-3 py-2 text-sm font-black ${authMode === "login" ? "bg-[#084c35] text-white" : "border"}`}>دخول</button>
                <button type="button" onClick={() => setAuthMode("register")} className={`rounded-lg px-3 py-2 text-sm font-black ${authMode === "register" ? "bg-[#084c35] text-white" : "border"}`}>حساب جديد</button>
              </div>
              {authMode === "register" && (
                <input value={authName} onChange={e => setAuthName(e.target.value)} placeholder="الاسم" className="rounded-lg border px-3 py-2" />
              )}
              <input value={authEmail} onChange={e => setAuthEmail(e.target.value)} placeholder="البريد الإلكتروني" type="email" className="rounded-lg border px-3 py-2" />
              <input value={authPassword} onChange={e => setAuthPassword(e.target.value)} placeholder="كلمة المرور" type="password" className="rounded-lg border px-3 py-2" />
              <button type="button" disabled={authBusy} onClick={() => void submitAuth()} className="rounded-lg bg-[#084c35] px-4 py-2 font-black text-white disabled:opacity-60">
                {authBusy ? "جارٍ..." : authMode === "register" ? "إنشاء" : "دخول"}
              </button>
            </div>
          )}
          {authMsg && <p className="mt-2 text-sm font-bold text-[#8a6a18]">{authMsg}</p>}
        </div>
      </section>

      <main className="mx-auto max-w-[1160px] px-4 pt-6 sm:px-6">
        {staticPage !== "home" && (
          <section id="static-top" aria-label={staticPage === "about" ? "من نحن" : staticPage === "policy" ? "سياسة الموقع" : staticPage === "add-offer" ? "أضف عرضك معنا" : "تواصل معنا"} className="mb-8 overflow-hidden rounded-2xl bg-white shadow-sm">
            <div className="bg-[#12221d] px-5 py-5 text-white">
              <h1 className="text-[clamp(1.7rem,6vw,2.3rem)] font-black leading-tight text-[#e7c35a]">{staticPage === "about" ? "من نحن" : staticPage === "policy" ? "سياسة الموقع" : staticPage === "add-offer" ? "أضف عرضك معنا" : "تواصل معنا"}</h1>
              <p className="mt-1 text-sm font-bold text-[#cbd5e1]">عمرة المقيم والزائر</p>
            </div>
            <div className="p-5">
              {staticPage === "about" && (
                <div>
                  <h2 className="mb-3 text-2xl font-black">عمرة المقيم والزائر</h2>
                  <p className="mb-4 text-base font-bold leading-8 text-slate-700 [overflow-wrap:anywhere]">منصة حجوزات فنادق وعمائر في مكة والمدينة، وزيارة المدينة، وعروض العمرة من المدينة، والعمرة بالإنابة، تربط الضيف بالإدارة والمندوب المسؤول عن البرنامج بمسار واضح: حجز → إدارة → مندوب → تعديل → ضيف → إدارة ومندوب</p>
                  <ul className="grid gap-2 sm:grid-cols-2">
                    {["حجز بالسرير أو غرفة خاصة", "تقويم 45 يوم", "أسعار واضحة (ثلاثية +30% / ثنائية +50%)", "تأكيد دخول تلقائي", "تقييم اختياري"].map(x => <li key={x} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-black">✓ {x}</li>)}
                  </ul>
                  <a href="https://wa.me/966535886495" target="_blank" rel="noopener" className="mt-4 inline-block rounded-xl bg-[#22c55e] px-5 py-3 text-base font-black text-white">واتساب للتواصل: 0535886495</a>
                </div>
              )}
              {staticPage === "policy" && (
                <div className="grid gap-4">
                  <div><h2 className="mb-1 text-lg font-black">سياسة الحجز والإلغاء</h2><p className="text-sm font-bold leading-7 text-slate-700">الحجز لا يُعتبر مؤكداً إلا بعد موافقة الإدارة والمندوب، وتعديل القيمة من الإدارة فقط والضيف يوافق أو يرفض أو يعيد الحجز.</p></div>
                  <div><h2 className="mb-1 text-lg font-black">سياسة الدفع</h2><p className="text-sm font-bold leading-7 text-slate-700">الدفع يُتحقق منه قبل اختيار المؤدين في العمرة بالإنابة، ولا يُنفذ أي برنامج قبل التحقق.</p></div>
                  <div><h2 className="mb-1 text-lg font-black">سياسة الوثائق</h2><p className="text-sm font-bold leading-7 text-slate-700">الوثائق تُستخدم فقط لإتمام الحجز والتنفيذ، ولا تُرسل أرقام الوثائق عبر رسائل الواتساب العامة.</p></div>
                  <div><h2 className="mb-1 text-lg font-black">سياسة الخصوصية</h2><p className="text-sm font-bold leading-7 text-slate-700">بيانات الضيوف لا تُشارك مع غير الإدارة والمندوب المسؤول عن البرنامج.</p></div>
                  <div><h2 className="mb-1 text-lg font-black">سياسة التقييم</h2><p className="text-sm font-bold leading-7 text-slate-700">التقييم اختياري، نجوم + ملاحظة حتى 100 حرف، ولا يؤثر على إغلاق الحجز.</p></div>
                  <div><h2 className="mb-1 text-lg font-black">التواصل</h2><p className="text-sm font-bold leading-7 text-slate-700">واتساب <span dir="ltr">0535886495</span></p><a href="https://wa.me/966535886495" target="_blank" rel="noopener" className="mt-2 inline-block rounded-xl bg-[#22c55e] px-5 py-3 text-base font-black text-white">واتساب للتواصل: 0535886495</a></div>
                </div>
              )}
              {staticPage === "add-offer" && (
                <div>
                  <p className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-black text-amber-900">إضافة العرض لا تعني النشر مباشرة — الإدارة تراجع وتوافق أولاً</p>
                  <p className="mb-4 text-sm font-bold text-slate-600">نموذج لأصحاب الفنادق والعمائر ومقدمي البرامج.</p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div><label className="mb-1 block text-sm font-bold">اسم صاحب العرض *</label><input className="w-full rounded-full border border-slate-300 px-4 py-2.5 text-sm font-bold outline-none" value={offerForm.ownerName} onChange={e => setOfferForm({ ...offerForm, ownerName: e.target.value })} placeholder="اسم صاحب العرض" /></div>
                    <div><label className="mb-1 block text-sm font-bold">نوع العرض</label><select className="w-full rounded-full border border-slate-300 px-4 py-2.5 text-sm font-bold outline-none" value={offerForm.offerType} onChange={e => setOfferForm({ ...offerForm, offerType: e.target.value })}><option>فندق</option><option>عمارة</option><option>باص زيارة</option><option>برنامج عمرة</option><option>مؤدي عمرة بالإنابة</option></select></div>
                    <div><label className="mb-1 block text-sm font-bold">اسم الفندق / البرنامج *</label><input className="w-full rounded-full border border-slate-300 px-4 py-2.5 text-sm font-bold outline-none" value={offerForm.hotelName} onChange={e => setOfferForm({ ...offerForm, hotelName: e.target.value })} placeholder="اسم الفندق / البرنامج" /></div>
                    <div><label className="mb-1 block text-sm font-bold">المدينة</label><select className="w-full rounded-full border border-slate-300 px-4 py-2.5 text-sm font-bold outline-none" value={offerForm.city} onChange={e => setOfferForm({ ...offerForm, city: e.target.value })}><option>مكة</option><option>المدينة</option></select></div>
                    <div><label className="mb-1 block text-sm font-bold">رقم الجوال واتساب *</label><input dir="ltr" className="w-full rounded-full border border-slate-300 px-4 py-2.5 text-left text-sm font-bold outline-none" inputMode="tel" value={offerForm.phone} onChange={e => setOfferForm({ ...offerForm, phone: e.target.value })} placeholder="+9665XXXXXXXX" /></div>
                    <div><label className="mb-1 block text-sm font-bold">سعر السرير في الرباعية (ريال)</label><input className="w-full rounded-full border border-slate-300 px-4 py-2.5 text-sm font-bold outline-none" inputMode="numeric" value={offerForm.bedPrice} onChange={e => setOfferForm({ ...offerForm, bedPrice: e.target.value.replace(/[^\d]/g, "") })} placeholder="مثال: 100" /></div>
                    <div><label className="mb-1 block text-sm font-bold">سعر الغرفة الخاصة (ريال)</label><input className="w-full rounded-full border border-slate-300 px-4 py-2.5 text-sm font-bold outline-none" inputMode="numeric" value={offerForm.roomPrice} onChange={e => setOfferForm({ ...offerForm, roomPrice: e.target.value.replace(/[^\d]/g, "") })} placeholder="مثال: 220" /></div>
                    <div className="sm:col-span-2"><label className="mb-1 block text-sm font-bold">وصف العرض *</label><textarea className="w-full rounded-2xl border border-slate-300 px-4 py-2.5 text-sm font-bold outline-none" rows={3} value={offerForm.description} onChange={e => setOfferForm({ ...offerForm, description: e.target.value })} placeholder="وصف العرض" /></div>
                    <div className="sm:col-span-2"><label className="mb-1 block text-sm font-bold">ملاحظات</label><textarea className="w-full rounded-2xl border border-slate-300 px-4 py-2.5 text-sm font-bold outline-none" rows={2} value={offerForm.notes} onChange={e => setOfferForm({ ...offerForm, notes: e.target.value })} placeholder="ملاحظات (اختياري)" /></div>
                  </div>
                  {offerMsg && <p role="status" className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-800">{offerMsg}</p>}
                  <button type="button" onClick={submitPartnerOffer} disabled={offerBusy} className="mt-3 w-full rounded-xl bg-[#22c55e] px-4 py-3.5 text-base font-black text-white disabled:opacity-60">{offerBusy ? "جارٍ الإرسال…" : "إرسال العرض للإدارة"}</button>
                </div>
              )}
              {staticPage === "contact" && (
                <div>
                  <p className="mb-4 text-base font-bold leading-7 text-slate-700">تواصل مع فريق عمرة المقيم والزائر عبر واتساب أو عبر الشبكات الاجتماعية.</p>
                  <a href="https://wa.me/966535886495" target="_blank" rel="noopener" className="mb-4 inline-block rounded-xl bg-[#22c55e] px-5 py-3 text-base font-black text-white">واتساب للتواصل: 0535886495</a>
                  <h2 className="mb-2 text-lg font-black">الشبكات الاجتماعية</h2>
                  <div className="flex flex-wrap gap-2">{socialItems.map(it => <a key={it.key} href={socialLinks[it.key] || DEFAULT_SOCIAL_LINKS[it.key]} target="_blank" rel="noopener" className="rounded-full border border-slate-300 px-4 py-2 text-sm font-black">{it.label}</a>)}</div>
                </div>
              )}
              <button type="button" onClick={() => openStaticPage("home")} className="mt-5 rounded-full border border-[#084c35] px-4 py-2 text-sm font-black text-[#084c35]">العودة إلى الرئيسية</button>
            </div>
          </section>
        )}
        <div className={staticPage !== "home" ? "hidden" : ""}>
        {currentAdmin ? (
          <div role="status" className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#e7c35a] bg-[#12221d] px-4 py-3 text-white">
            <p className="text-base font-black [overflow-wrap:anywhere]">أنت داخل كـ: {ROLE_LABELS[currentAdmin.role]} — {currentAdmin.name}{currentAdmin.role === "delegate" ? ` — برنامج: ${DELEGATE_PROGRAM_SERVICES[currentAdmin.program] || currentAdmin.program}` : ""}</p>
            <p className="text-xs font-bold text-[#cbd5e1] [overflow-wrap:anywhere]">الإدارات المسموحة: {currentAdmin.allowedDepartments.map(d => DEPT_LABELS[d]).join(" • ")}</p>
            <button type="button" onClick={exitRole} className="rounded-full border border-[#e7c35a] px-3 py-1.5 text-xs font-black text-[#e7c35a]">خروج من الدور</button>
          </div>
        ) : (
          <p role="status" className="mb-5 rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-3 text-center text-sm font-bold text-slate-600">لم تختر دوراً بعد — اختر دورك من «دخول حسب الدور» في قسم الإدارات أسفل الصفحة. هذا اختيار تجريبي لعرض الصلاحيات، وليس تسجيل دخول حقيقي ولا يحمي البيانات.</p>
        )}
        {/* نموذج الحجز */}
        <section id="booking" className="mb-10 flex justify-center">
          <div className="w-full max-w-[760px] rounded-[22px] border-2 border-[#9e833b] bg-[#12221d] p-2.5 text-[#f3f4f6] shadow-[0_18px_45px_rgba(18,34,29,.35)]" style={{ backgroundImage: "radial-gradient(rgba(231,195,90,.07) 1px, transparent 1px), radial-gradient(rgba(231,195,90,.04) 1px, #12221d 1px)", backgroundSize: "28px 28px", backgroundPosition: "0 0, 14px 14px" }}>
            <div className="rounded-2xl border border-[rgba(231,195,90,.45)] px-5 py-6 sm:px-6">
              <div className="mb-4 text-center">
                <h1 className="text-[clamp(2rem,7vw,2.6rem)] font-black leading-tight text-[#e7c35a]">{t.hero}</h1>
                <p className="mt-1 font-bold">{t.sub}</p>
              </div>
              {adjustedResultMsg && <p role="status" className="mb-4 rounded-2xl border-2 border-emerald-500 bg-emerald-50 px-4 py-3 text-center text-[15px] font-black text-emerald-900 [overflow-wrap:anywhere]">{adjustedResultMsg}</p>}
              {activeBooking && (
                <section aria-label="شريط تتبع مراحل الحجز" className="mb-5 rounded-2xl border-2 border-[#e7c35a] bg-white p-3 text-slate-800">
                  <p className="mb-2 text-center text-sm font-black">مسار الحجز: {trackerSteps.join(" ← ")}{activeDelegate ? ` — المندوب المسؤول: ${activeDelegate.name} (${activeDelegate.phone})` : ""}</p>
                  <ol className="flex flex-wrap items-center justify-center gap-1.5">
                    {trackerSteps.map((step, i) => {
                      const done = isFinalBooking || i < trackerStage;
                      const current = !isFinalBooking && i === trackerStage;
                      return (
                        <li key={step} className="flex items-center gap-1.5">
                          <span className={`rounded-full px-3 py-1.5 text-xs font-black sm:text-sm ${done ? "bg-green-600 text-white" : current ? "bg-purple-600 text-white" : "bg-slate-100 text-slate-500"}`}>{done ? "✓ " : ""}{step}{current ? " — الآن" : ""}</span>
                          {i < trackerSteps.length - 1 && <span aria-hidden="true" className="font-black text-slate-400">→</span>}
                        </li>
                      );
                    })}
                  </ol>
                  {!needsHotelApproval && <p className="mt-2 text-center text-xs font-bold text-slate-500">هذا الحجز يُدار من الإدارة فقط — بدون مندوب برنامج.</p>}
                </section>
              )}
              {displayAdjusted && activeBooking && (
                <section aria-label="نموذج القيمة المعدّلة من الإدارة" className="mb-5 overflow-hidden rounded-2xl border-2 border-orange-500 bg-white text-slate-800 shadow-[0_14px_36px_rgba(234,88,12,.22)]">
                  <div className="bg-orange-500 px-4 py-3.5 text-center sm:px-5">
                    <h2 className="text-[clamp(1.25rem,5vw,1.6rem)] font-black leading-tight text-white">تم تعديل سعر حجزك من الإدارة</h2>
                    {displayAdjusted.isPreview && <p className="mt-1 text-sm font-black text-orange-100">معاينة للإدارة — لم يُرسل للضيف بعد</p>}
                  </div>
                  <div className="p-4 sm:p-5">
                    <p className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-sm font-black [overflow-wrap:anywhere]"><span>رقم الحجز: #{activeBooking.id}</span><span>تاريخ التعديل: {displayAdjusted.at ? new Date(displayAdjusted.at).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" }) : "—"}</span></p>
                    <div className="mb-3 overflow-hidden rounded-xl border border-slate-200">
                      <div className="grid grid-cols-2 border-b border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-bold"><span>القيمة قبل التعديل</span><span className="text-left text-base text-slate-500"><del>{adjustedOldPrice} ريال</del></span></div>
                      <div className="grid grid-cols-2 border-b border-slate-200 px-3 py-3 text-sm font-bold"><span>القيمة الجديدة</span><span className="text-left text-2xl font-black text-emerald-700">{adjustedNewPrice} ريال</span></div>
                      <div className="grid grid-cols-2 bg-amber-50 px-3 py-2.5 text-sm font-black"><span>الفرق</span><span className="text-left">{adjustedDiff >= 0 ? "+" : "−"} {Math.abs(adjustedDiff)} ريال</span></div>
                    </div>
                    <p className="mb-2 text-sm font-bold leading-7 [overflow-wrap:anywhere]">سبب التعديل من الإدارة: {displayAdjusted.reason || "—"}{displayAdjusted.note ? ` — ${displayAdjusted.note}` : ""}</p>
                    <p className="mb-3 rounded-xl bg-slate-50 px-3 py-2.5 text-sm font-bold leading-7 [overflow-wrap:anywhere]">تفاصيل الحجز: {activeBooking.value?.service || "—"} • {activeBooking.value?.offerTitle || "—"} • الدخول: {activeBooking.value?.checkInGreg || activeBooking.value?.checkIn || "—"} {activeBooking.value?.checkInHijri ? `(${activeBooking.value.checkInHijri})` : ""} • الليالي: {activeBooking.value?.nights ?? "—"} • المغادرة: {activeBooking.value?.checkoutGreg || activeBooking.value?.checkout || "—"} {activeBooking.value?.checkoutHijri ? `(${activeBooking.value.checkoutHijri})` : ""}</p>
                    <p role="alert" className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-sm font-black text-amber-900">هذه القيمة الجديدة تحتاج موافقتك قبل تأكيد الحجز</p>
                    {guestMsg && <p role="status" className="mb-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-800">{guestMsg}</p>}
                    <div className="grid gap-2 sm:grid-cols-3">
                      <button type="button" onClick={approvePrice} disabled={adjustmentBusy} className="rounded-xl bg-[#22c55e] px-4 py-3.5 text-base font-black text-white disabled:opacity-60">موافق ✓</button>
                      <button type="button" onClick={() => { if (previewAdjusted) { setAdjustedResultMsg("هذه معاينة للإدارة — أرسل النموذج للضيف أولاً لتفعيل أزرار الضيف."); return; } setShowRejectInput(true); setGuestMsg(""); }} disabled={adjustmentBusy} className="rounded-xl bg-red-600 px-4 py-3.5 text-base font-black text-white disabled:opacity-60">رفض ✕</button>
                      <button type="button" onClick={handleRebook} disabled={adjustmentBusy} className="rounded-xl bg-[#e7c35a] px-4 py-3.5 text-base font-black text-[#12221d] disabled:opacity-60">إعادة الحجز من جديد ↻</button>
                    </div>
                    {showRejectInput && !previewAdjusted && (
                      <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3">
                        <label className="mb-2 block text-sm font-bold">سبب الرفض</label>
                        <input className="w-full rounded-full border border-red-300 bg-white px-4 py-2.5 text-sm font-bold outline-none" value={rejectReason} onChange={e => setRejectReason(e.target.value)} placeholder="اكتب سبب الرفض" />
                        <button type="button" onClick={confirmReject} disabled={adjustmentBusy} className="mt-2 w-full rounded-xl bg-red-600 px-4 py-3 font-black text-white disabled:opacity-60">{adjustmentBusy ? "جارٍ الحفظ…" : "تأكيد الرفض"}</button>
                      </div>
                    )}
                    {displayAdjusted.isPreview && <button type="button" onClick={() => setPreviewAdjusted(null)} className="mt-3 w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-black text-slate-600">إغلاق المعاينة</button>}
                  </div>
                </section>
              )}
              {(bookingStatus === "pending_hotel" || bookingStatus === "pending_final") && activeBooking && !delegateCanForBooking(activeBooking) && (
                <section aria-label="صلاحية مندوب البرنامج" className="mb-5 rounded-2xl border-2 border-red-400 bg-red-50 p-4 text-center text-base font-black text-red-800">ليس لديك صلاحية — قبول / رفض التسكين لمندوب برنامج هذا الحجز فقط.{!currentAdmin ? " اختر دورك من «دخول حسب الدور» في قسم الإدارات." : ""}</section>
              )}
              {(bookingStatus === "pending_hotel" || bookingStatus === "pending_final") && activeBooking && delegateCanForBooking(activeBooking) && (
                <section aria-label={bookingStatus === "pending_hotel" ? "موافقة مندوب الفندق" : "تأكيد الإدارة والمندوب"} className="mb-5 overflow-hidden rounded-2xl border-2 border-purple-600 bg-white text-slate-800 shadow-[0_14px_36px_rgba(147,51,234,.22)]">
                  <div className="bg-purple-600 px-4 py-3.5 text-center sm:px-5">
                    <h2 className="text-[clamp(1.25rem,5vw,1.6rem)] font-black leading-tight text-white">{bookingStatus === "pending_hotel" ? `${activeDelegateMeta?.title || "مندوب البرنامج"} — ${activeDelegateMeta?.action || "تأكيد التنفيذ"}` : `تأكيد الإدارة + ${activeDelegateMeta?.title || "مندوب البرنامج"} — التأكيد النهائي`}</h2>
                    <p className="mt-1 text-sm font-black text-purple-100">{bookingStatus === "pending_hotel" ? `المرحلة 3: ${activeDelegate?.name || activeDelegateMeta?.title || "مندوب البرنامج"} (${activeDelegate?.phone || "—"}) — قبل التعديل والضيف` : `المرحلة 6: الإدارة + ${activeDelegate?.name || activeDelegateMeta?.title || "مندوب البرنامج"} (${activeDelegate?.phone || "—"}) — بعد موافقة الضيف`}</p>
                  </div>
                  <div className="p-4 sm:p-5">
                    <div className="mb-3 grid gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm font-bold sm:grid-cols-2">
                      <p className="[overflow-wrap:anywhere]">اسم الضيف: {activeBooking.value?.firstName || "—"}</p>
                      <p className="[overflow-wrap:anywhere]">الجوال: {activeBooking.value?.phone || "—"}</p>
                      <p className="[overflow-wrap:anywhere]">الجنسية: {activeBooking.value?.nationality || "—"}</p>
                      <p className="[overflow-wrap:anywhere]">الخدمة: {activeBooking.value?.service || "—"}</p>
                      <p className="[overflow-wrap:anywhere]">العرض: {activeBooking.value?.offerTitle || "—"}</p>
                      <p className="[overflow-wrap:anywhere]">نوع الغرفة: {activeBooking.value?.bedRoomType || activeBooking.value?.room || "—"}</p>
                      <p className="[overflow-wrap:anywhere]">عدد الأسرة / الغرف: {activeBooking.value?.beds ?? "—"}</p>
                      <p className="[overflow-wrap:anywhere]">القيمة النهائية: {activeBooking.value?.total ?? "—"} ريال</p>
                      <p className="[overflow-wrap:anywhere]">الدخول ميلادي: {activeBooking.value?.checkInGreg || activeBooking.value?.checkIn || "—"}</p>
                      <p className="[overflow-wrap:anywhere]">الدخول هجري: {activeBooking.value?.checkInHijri || "—"}</p>
                      <p className="[overflow-wrap:anywhere]">عدد الليالي: {activeBooking.value?.nights ?? "—"}</p>
                      <p className="[overflow-wrap:anywhere]">المغادرة ميلادي: {activeBooking.value?.checkoutGreg || activeBooking.value?.checkout || "—"}</p>
                      <p className="[overflow-wrap:anywhere]">المغادرة هجري: {activeBooking.value?.checkoutHijri || "—"}</p>
                    </div>
                    <p className="mb-3 text-center text-lg font-black">{bookingStatus === "pending_hotel" ? (activeDelegateKey === "hotels" ? "هل تؤكد توفر التسكين لهذا الضيف في الفندق؟" : activeDelegateKey === "madinah" ? "هل تؤكد تنفيذ برنامج الزيارة لهذا الضيف؟" : "هل تؤكد تنفيذ برنامج العمرة لهذا الضيف؟") : (activeDelegateKey === "hotels" ? "هل تؤكد الإدارة والمندوب التسكين النهائي لهذا الضيف في الفندق؟" : "هل تؤكد الإدارة والمندوب تنفيذ البرنامج النهائي لهذا الضيف؟")}</p>
                    {activeDelegate && <p className="mb-3 rounded-xl bg-purple-50 px-3 py-2 text-center text-sm font-black text-purple-900 [overflow-wrap:anywhere]">المندوب المسؤول عن هذا البرنامج: {activeDelegate.name} — <span dir="ltr">{activeDelegate.phone}</span></p>}
                    {hotelMsg && <p role="status" className="mb-3 rounded-lg bg-purple-50 px-3 py-2 text-sm font-bold text-purple-900">{hotelMsg}</p>}
                    <div className="grid gap-2 sm:grid-cols-2">
                      <button type="button" onClick={() => { setShowHotelAcceptInput(true); setShowHotelRejectInput(false); setHotelMsg(""); }} disabled={adjustmentBusy} className="rounded-xl bg-[#22c55e] px-4 py-3.5 text-base font-black text-white disabled:opacity-60">{bookingStatus === "pending_hotel" ? `${activeDelegateMeta?.confirmLabel || "قبول التنفيذ"} ✓` : "تأكيد نهائي ✓"}</button>
                      <button type="button" onClick={() => { setShowHotelRejectInput(true); setShowHotelAcceptInput(false); setHotelMsg(""); }} disabled={adjustmentBusy} className="rounded-xl bg-red-600 px-4 py-3.5 text-base font-black text-white disabled:opacity-60">{bookingStatus === "pending_hotel" ? (activeDelegateKey === "hotels" ? "رفض التسكين ✕" : "رفض تنفيذ البرنامج ✕") : "رفض التأكيد ✕"}</button>
                    </div>
                    {showHotelAcceptInput && (
                      <div className="mt-3 rounded-xl border border-green-200 bg-green-50 p-3">
                        <label className="mb-2 block text-sm font-bold">رقم الغرفة / ملاحظة التسكين (اختياري)</label>
                        <input className="w-full rounded-full border border-green-300 bg-white px-4 py-2.5 text-sm font-bold outline-none" value={hotelRoomNote} onChange={e => setHotelRoomNote(e.target.value)} placeholder="مثال: غرفة 204" />
                        <button type="button" onClick={bookingStatus === "pending_hotel" ? confirmHotelPreApproval : confirmFinal} disabled={adjustmentBusy} className="mt-2 w-full rounded-xl bg-[#22c55e] px-4 py-3 font-black text-white disabled:opacity-60">{adjustmentBusy ? "جارٍ الحفظ…" : "تأكيد القبول"}</button>
                      </div>
                    )}
                    {showHotelRejectInput && (
                      <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3">
                        <label className="mb-2 block text-sm font-bold">سبب رفض التسكين *</label>
                        <input className="w-full rounded-full border border-red-300 bg-white px-4 py-2.5 text-sm font-bold outline-none" value={hotelRejectReason} onChange={e => setHotelRejectReason(e.target.value)} placeholder="مثال: لا يوجد شاغر / الغرفة غير متاحة" />
                        <button type="button" onClick={bookingStatus === "pending_hotel" ? rejectHotel : rejectFinal} disabled={adjustmentBusy} className="mt-2 w-full rounded-xl bg-red-600 px-4 py-3 font-black text-white disabled:opacity-60">{adjustmentBusy ? "جارٍ الحفظ…" : "تأكيد الرفض"}</button>
                      </div>
                    )}
                    <button type="button" onClick={handleRebook} disabled={adjustmentBusy} className="mt-3 w-full rounded-xl bg-[#e7c35a] px-4 py-3 text-base font-black text-[#12221d] disabled:opacity-60">إعادة الحجز من جديد ↻ — إلغاء طلب التسكين</button>
                  </div>
                </section>
              )}
              {(bookingStatus === "hotel_accepted" || bookingStatus === "docs_received") && activeBooking && (
                <section id="documents" aria-label="رفع الوثائق الثبوتية" className="mb-5 overflow-hidden rounded-2xl border-2 border-blue-600 bg-white text-slate-800 shadow-[0_14px_36px_rgba(37,99,235,.18)]">
                  <div className="bg-blue-600 px-4 py-3.5 text-center sm:px-5">
                    <h2 className="text-[clamp(1.25rem,5vw,1.6rem)] font-black leading-tight text-white">رفع الوثائق الثبوتية</h2>
                    <p className="mt-1 text-sm font-black text-blue-100">تم قبول حجزك — أكمل بيانات الضيوف وارفع الوثائق الثبوتية</p>
                  </div>
                  <div className="p-4 sm:p-5">
                    <p className="mb-2 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2.5 text-sm font-black text-blue-900">المرحلة بعد القبول النهائي — المرحلة 6 «إدارة ومندوب» مكتملة.</p>
                    {bookingStatus === "docs_received" && <p role="status" className="mb-3 rounded-xl bg-blue-50 px-3 py-2 text-sm font-black text-blue-900">تم استلام الوثائق — بانتظار المراجعة الأخيرة</p>}
                    <p className="mb-3 text-sm font-bold leading-6 text-slate-600">الرابط يُرسل للضيف بعد القبول فقط، وليس قبل القبول.</p>
                    <div className="mb-3 grid gap-2 sm:grid-cols-2">
                      <button type="button" onClick={openDocsForm} className="rounded-xl bg-blue-600 px-4 py-3.5 text-base font-black text-white">رابط رفع الوثائق للضيف — فتح نموذج الوثائق</button>
                      <a href={waLink(`عمرة المقيم والزائر
تم قبول حجزك — أكمل وثائقك من هنا: افتح نموذج رفع الوثائق في صفحة الحجز واختر حجزك.`)} target="_blank" rel="noopener" className="rounded-xl bg-[#22c55e] px-4 py-3.5 text-center text-base font-black text-white">إرسال نص الواتساب للضيف</a>
                    </div>
                    <p className="mb-3 rounded-xl bg-slate-50 px-3 py-2 text-sm font-bold text-slate-600 [overflow-wrap:anywhere]">نص الواتساب الجاهز: «تم قبول حجزك — أكمل وثائقك من هنا: [رابط النموذج]» — افتح النموذج من هذا القسم بعد اختيار الحجز.</p>
                    {docsOpen && (
                      <div>
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
                          <strong className="text-base">عدد الضيوف: {guestDrafts.length}</strong>
                          <span className="text-sm font-bold text-slate-500">الضيف 1 هو صاحب الحجز</span>
                        </div>
                        {Number(activeBooking.value?.beds || 0) > 0 && guestDrafts.length > Number(activeBooking.value?.beds || 0) && <p role="alert" className="mb-3 rounded-xl border border-red-300 bg-red-50 px-3 py-2.5 text-sm font-black text-red-800">عدد الضيوف أكبر من عدد الأسرة المحجوزة — راجع الإدارة</p>}
                        <div className="grid gap-4">
                          {guestDrafts.map((g, idx) => (
                            <fieldset key={g.localId} className="rounded-2xl border-2 border-slate-200 p-4">
                              <legend className="px-2 text-base font-black text-slate-800">الضيف {idx + 1}{idx === 0 ? " — صاحب الحجز" : ""}{g.recordId ? " — محفوظ" : ""}</legend>
                              <div className="grid gap-3 sm:grid-cols-2">
                                <div><label className="mb-1 block text-sm font-bold">الاسم (كاملاً كما في الوثيقة)</label><input className="w-full rounded-full border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold outline-none" value={g.name} onChange={e => updateGuest(idx, { name: e.target.value })} placeholder="الاسم الكامل كما في الوثيقة" /></div>
                                <div><label className="mb-1 block text-sm font-bold">نوع الوثيقة</label><select className="w-full rounded-full border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold outline-none" value={g.docType} onChange={e => updateGuest(idx, { docType: e.target.value })}><option>إقامة</option><option>جواز</option><option>تأشيرة</option></select></div>
                                <div><label className="mb-1 block text-sm font-bold">رقم الإقامة / الجواز / التأشيرة</label><input className="w-full rounded-full border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold outline-none" value={g.docNumber} onChange={e => updateGuest(idx, { docNumber: e.target.value })} placeholder="رقم الوثيقة" /></div>
                                <div><label className="mb-1 block text-sm font-bold">الجنسية</label><input className="w-full rounded-full border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold outline-none" value={g.nationality} onChange={e => updateGuest(idx, { nationality: e.target.value })} placeholder="اكتب الجنسية يدوياً" /></div>
                                <div className="sm:col-span-2"><label className="mb-1 block text-sm font-bold">رقم الجوال</label><div dir="ltr" className="flex gap-1.5"><select className="w-[96px] shrink-0 rounded-full border border-slate-300 bg-white px-2 py-2.5 text-sm font-bold outline-none" value={g.code} onChange={e => updateGuest(idx, { code: e.target.value })}>{countryCodes.map(c => <option key={c}>{c}</option>)}</select><input dir="ltr" className="flex-1 rounded-full border border-slate-300 bg-white px-4 py-2.5 text-left text-sm font-bold outline-none" inputMode="tel" value={g.phone} onChange={e => updateGuest(idx, { phone: e.target.value.replace(/[^\d]/g, "") })} placeholder="53 588 6495" /></div></div>
                                <div className="sm:col-span-2">
                                  <span className="mb-1 block text-sm font-bold">تاريخ الميلاد — اكتبه يدوياً</span>
                                  <div dir="ltr" className="grid grid-cols-3 gap-2">
                                    <input className="rounded-full border border-slate-300 bg-white px-3 py-2.5 text-center text-sm font-bold outline-none" inputMode="numeric" value={g.dobDay} onChange={e => updateGuest(idx, { dobDay: e.target.value.replace(/[^\d]/g, "") })} placeholder="يوم: 15" aria-label="يوم الميلاد" />
                                    <input className="rounded-full border border-slate-300 bg-white px-3 py-2.5 text-center text-sm font-bold outline-none" inputMode="numeric" value={g.dobMonth} onChange={e => updateGuest(idx, { dobMonth: e.target.value.replace(/[^\d]/g, "") })} placeholder="شهر: 3" aria-label="شهر الميلاد" />
                                    <input className="rounded-full border border-slate-300 bg-white px-3 py-2.5 text-center text-sm font-bold outline-none" inputMode="numeric" value={g.dobYear} onChange={e => updateGuest(idx, { dobYear: e.target.value.replace(/[^\d]/g, "") })} placeholder="سنة: 1990" aria-label="سنة الميلاد" />
                                  </div>
                                  <p className="mt-1 text-xs font-bold text-slate-500">مثال: يوم: 15 — شهر: 3 — سنة: 1990</p>
                                </div>
                              </div>
                              <div className="mt-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-2.5 text-sm font-bold text-slate-600">ارفع صورة واضحة للوثيقة — رفع الصور غير متاح بعد، احتفظ بالصورة وسيطلبها منك فريق الحجز عند الحاجة.</div>
                              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                                <button type="button" onClick={() => saveGuest(idx)} disabled={docsBusy} className="rounded-xl bg-blue-600 px-4 py-3 text-base font-black text-white disabled:opacity-60">{docsBusy ? "جارٍ الحفظ…" : "حفظ بيانات هذا الضيف"}</button>
                                {idx > 0 && <button type="button" onClick={() => removeGuest(idx)} disabled={docsBusy} className="rounded-xl border-2 border-red-500 px-4 py-3 text-base font-black text-red-600 disabled:opacity-60">حذف هذا الضيف</button>}
                              </div>
                            </fieldset>
                          ))}
                        </div>
                        <button type="button" onClick={() => { setGuestDrafts(prev => [...prev, { localId: `guest-${Date.now()}-${Math.random().toString(36).slice(2)}`, recordId: null, name: "", docType: "إقامة", docNumber: "", nationality: "", code: "+966", phone: "", dobDay: "", dobMonth: "", dobYear: "" }]); setDocsMsg(""); }} className="mt-4 w-full rounded-xl border-2 border-dashed border-blue-600 bg-blue-50 px-4 py-3.5 text-lg font-black text-blue-700">+ إضافة ضيف آخر</button>
                        {docsMsg && <p role="status" className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-800">{docsMsg}</p>}
                        <button type="button" onClick={submitDocs} disabled={docsBusy || bookingStatus === "docs_received"} className="mt-3 w-full rounded-xl bg-[#22c55e] px-4 py-3.5 text-base font-black text-white disabled:opacity-60">{bookingStatus === "docs_received" ? "تم إرسال الوثائق" : docsBusy ? "جارٍ الإرسال…" : "إرسال الوثائق للإدارة والمندوب"}</button>
                        <p className="mt-2 text-center text-xs font-bold text-slate-500">رسالة الواتساب بعد الإرسال تتضمن عدد الضيوف وأسماءهم فقط، بدون أرقام الوثائق.</p>
                      </div>
                    )}
                  </div>
                </section>
              )}
              {(bookingStatus === "hotel_accepted" || bookingStatus === "docs_received") && activeBooking && (
                <section aria-label="تأكيد الدخول التلقائي" className="mb-5 overflow-hidden rounded-2xl border-2 border-teal-600 bg-white text-slate-800 shadow-[0_14px_36px_rgba(13,148,136,.18)]">
                  <div className="bg-teal-600 px-4 py-3.5 text-center sm:px-5">
                    <h2 className="text-[clamp(1.25rem,5vw,1.6rem)] font-black leading-tight text-white">تأكيد الدخول التلقائي</h2>
                    <p className="mt-1 text-sm font-black text-teal-100">بعد ساعة من الدخول — بدون تدخل بشري</p>
                  </div>
                  <div className="p-4 sm:p-5">
                    <div className="mb-3 grid gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm font-bold sm:grid-cols-2">
                      <p className="[overflow-wrap:anywhere]">وقت الدخول المتوقع: {activeBooking.value?.checkInGreg || activeBooking.value?.checkIn || "—"} — 4:00 عصراً</p>
                      <p className="[overflow-wrap:anywhere]">الدخول هجري: {activeBooking.value?.checkInHijri || "—"}</p>
                      <p className="[overflow-wrap:anywhere]">وقت الإرسال التلقائي: {checkinTargetTime ? checkinTargetTime.toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" }) : "—"}</p>
                      <p className="[overflow-wrap:anywhere]">مندوب البرنامج المسؤول: {activeDelegate?.name || "—"} — <span dir="ltr">{activeDelegate?.phone || "—"}</span></p>
                    </div>
                    {(!checkinStatus || checkinStatus === "scheduled") && <p className="mb-3 rounded-xl bg-teal-50 px-3 py-2.5 text-center text-base font-black text-teal-900">سيتم إرسال تأكيد الدخول للمندوب بعد: {checkinCountdownText}</p>}
                    {(checkinStatus === "sent" || checkinStatus === "reminded") && <p className="mb-3 rounded-xl bg-teal-50 px-3 py-2.5 text-sm font-black text-teal-900">تم إرسال تأكيد الدخول للمندوب{checkinConfirmation?.sentAt ? ` في ${new Date(checkinConfirmation.sentAt).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" })}` : ""}{checkinConfirmation?.simulated ? " — محاكاة" : " — تلقائياً"}</p>}
                    <p className="mb-3 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2.5 text-sm font-black text-teal-900">الإرسال تلقائي من الموقع بعد ساعة من الدخول، بدون تدخل بشري</p>
                    {checkinMsg && <p role="status" className="mb-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-800">{checkinMsg}</p>}
                    {(checkinStatus === "sent" || checkinStatus === "reminded") && (
                      <div>
                        {checkinStatus === "reminded" && <p role="alert" className="mb-3 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-sm font-black text-amber-900">تذكير تلقائي ثانٍ: لم يرد المندوب خلال 30 دقيقة — أُرسل التذكير للمندوب والإدارة معاً.</p>}
                        <p className="mb-3 rounded-xl bg-slate-50 px-3 py-2.5 text-sm font-bold leading-7 [overflow-wrap:anywhere]">رسالة المندوب: {checkinMessageText}</p>
                        <div className="grid gap-2 sm:grid-cols-2">
                          <button type="button" onClick={confirmCheckinArrived} disabled={checkinBusy} className="rounded-xl bg-[#22c55e] px-4 py-3.5 text-base font-black text-white disabled:opacity-60">{checkinBusy ? "جارٍ الحفظ…" : "نعم وصل الضيف ✓"}</button>
                          <button type="button" onClick={confirmCheckinNotArrived} disabled={checkinBusy} className="rounded-xl bg-red-600 px-4 py-3.5 text-base font-black text-white disabled:opacity-60">{checkinBusy ? "جارٍ الحفظ…" : "لا لم يصل الضيف ✕"}</button>
                        </div>
                      </div>
                    )}
                    {checkinStatus === "confirmed" && (
                      <div className="rounded-xl border-2 border-green-500 bg-green-50 p-3">
                        <p className="text-lg font-black text-green-800">تم تأكيد دخول الضيف</p>
                        <p className="mt-1 text-sm font-bold text-green-900">وقت التأكيد: {checkinConfirmation?.confirmedAt ? new Date(checkinConfirmation.confirmedAt).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" }) : "—"}</p>
                        <p className="mt-1 text-sm font-bold text-green-900">أُرسلت رسالة تلقائية للإدارة: تم تأكيد دخول الضيف</p>
                      </div>
                    )}
                    {checkinStatus === "not_arrived" && (
                      <div>
                        <div className="mb-3 rounded-xl border-2 border-red-400 bg-red-50 p-3">
                          <p className="text-lg font-black text-red-800">لم يصل الضيف — بانتظار الإدارة</p>
                          <p className="mt-1 text-sm font-bold text-red-900">وقت التسجيل: {checkinConfirmation?.confirmedAt ? new Date(checkinConfirmation.confirmedAt).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" }) : "—"}</p>
                        </div>
                        <label className="mb-2 block text-sm font-bold">إجراء الإدارة: إعادة جدولة / إلغاء / التواصل مع الضيف</label>
                        <select className="w-full rounded-full border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold outline-none" value={checkinAdminAction} onChange={e => setCheckinAdminAction(e.target.value)}>
                          <option value="">اختر إجراء الإدارة</option>
                          <option>إعادة جدولة</option>
                          <option>إلغاء</option>
                          <option>التواصل مع الضيف</option>
                        </select>
                        <input className="mt-2 w-full rounded-full border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold outline-none" value={checkinAdminNote} onChange={e => setCheckinAdminNote(e.target.value)} placeholder="ملاحظة الإدارة (اختياري)" />
                        {checkinConfirmation?.adminAction && <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-sm font-bold [overflow-wrap:anywhere]">الإجراء المحفوظ: {checkinConfirmation.adminAction}{checkinConfirmation?.adminNote ? ` — ${checkinConfirmation.adminNote}` : ""}</p>}
                        <button type="button" onClick={saveCheckinAdminAction} disabled={checkinBusy} className="mt-2 w-full rounded-xl bg-red-600 px-4 py-3 text-base font-black text-white disabled:opacity-60">{checkinBusy ? "جارٍ الحفظ…" : "حفظ إجراء الإدارة"}</button>
                      </div>
                    )}
                  </div>
                </section>
              )}
              {(checkinStatus === "confirmed" || ratingInfo) && activeBooking && (
                <section id="rating" aria-label="تقييم مندوب البرنامج" className="mb-5 overflow-hidden rounded-2xl border-2 border-amber-500 bg-white text-slate-800 shadow-[0_14px_36px_rgba(245,158,11,.18)]">
                  <div className="bg-amber-500 px-4 py-3.5 text-center sm:px-5">
                    <h2 className="text-[clamp(1.25rem,5vw,1.6rem)] font-black leading-tight text-white">قيّم مندوب البرنامج: {ratingTargetName || "—"}</h2>
                    <p className="mt-1 text-sm font-black text-amber-100">التقييم اختياري — ليس شرطاً لإغلاق الحجز. يُرسل الرابط تلقائياً بعد 5 ساعات من الدخول، ويتكرر كل 5 ساعات بحد أقصى 3 مرات. يُغلق الحجز تلقائياً بعد تأكيد الدخول واكتمال الليالي، سواء قيّم الضيف أو لم يقيّم.</p>
                  </div>
                  <div className="p-4 sm:p-5">
                    {ratingStatus === "skipped" ? <p className="mb-3 rounded-xl bg-amber-50 px-3 py-2.5 text-sm font-black text-amber-900 [overflow-wrap:anywhere]">لا مشكلة — تم إغلاق التقييم، وشكراً لك — توقف التكرار نهائياً{bookingClosed ? " — الحجز مغلق — بدون تقييم" : ""}</p> : ratingStatus === "submitted" ? <p className="mb-3 rounded-xl bg-amber-50 px-3 py-2.5 text-sm font-black text-amber-900 [overflow-wrap:anywhere]">تم إرسال رابط التقييم {ratingSentCount} مرات{ratingInfo?.lastSentAt ? ` — آخر إرسال: ${new Date(ratingInfo.lastSentAt).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" })}` : ""} — توقف التكرار: تم الرد</p> : ratingSentCount >= 3 ? <p className="mb-3 rounded-xl bg-amber-50 px-3 py-2.5 text-sm font-black text-amber-900 [overflow-wrap:anywhere]">تم إرسال رابط التقييم 3 مرات — توقف الإرسال التلقائي لأن التقييم اختياري</p> : <p className="mb-3 rounded-xl bg-amber-50 px-3 py-2.5 text-sm font-black text-amber-900 [overflow-wrap:anywhere]">إرسال {ratingSentCount} من 3 — الإرسال التالي بعد 5 ساعات{ratingInfo?.lastSentAt ? ` — آخر إرسال: ${new Date(ratingInfo.lastSentAt).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" })}` : " — لم يُرسل بعد"} — الإرسال التالي بعد: {ratingCountdownText}</p>}
                    {bookingClosed && <p className="mb-3 rounded-xl bg-emerald-50 px-3 py-2.5 text-sm font-black text-emerald-900">الحجز: {bookingClosureLabel}</p>}
                    {ratingStatus === "skipped" ? (
                      <div>
                        <p role="status" className="mb-3 rounded-xl bg-emerald-50 px-3 py-2.5 text-base font-black text-emerald-900">لا مشكلة — تم إغلاق التقييم، وشكراً لك</p>
                        <p className="text-sm font-bold leading-7">توقف التكرار نهائياً — لم يُحفظ أي تقييم{bookingClosed ? " — الحجز مغلق — بدون تقييم" : ""}</p>
                      </div>
                    ) : ratingStatus === "submitted" ? (
                      <div>
                        <p role="status" className="mb-3 rounded-xl bg-emerald-50 px-3 py-2.5 text-base font-black text-emerald-900">شكراً لتقييمك — تم إرسال تقييمك لمندوب البرنامج</p>
                        <p className="mb-2 text-3xl tracking-wide" aria-label={`التقييم ${ratingInfo.stars} من 5`}><span className="text-amber-500">{"★".repeat(Number(ratingInfo.stars || 0))}</span><span className="text-slate-300">{"★".repeat(5 - Number(ratingInfo.stars || 0))}</span> <span className="text-base font-black text-slate-800">{ratingInfo.stars} / 5 — {ratingLabels[Number(ratingInfo.stars || 0)] || ""}</span></p>
                        <p className="mb-2 text-sm font-bold leading-7 [overflow-wrap:anywhere]">الملاحظة: {ratingInfo.note || "—"}</p>
                        <p className="text-sm font-bold text-slate-500">وقت التقييم: {ratingInfo.submittedAt ? new Date(ratingInfo.submittedAt).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" }) : "—"}</p>
                      </div>
                    ) : (
                      <div>
                        <p className="mb-2 text-sm font-bold">كيف كانت تجربتك مع مندوب البرنامج {ratingTargetName || "—"}؟</p>
                        <div className="mb-2 flex items-center gap-1" role="radiogroup" aria-label="التقييم بالنجوم">
                          {[1, 2, 3, 4, 5].map(n => (
                            <button key={n} type="button" onClick={() => setRatingStars(n)} aria-label={`${n} نجوم — ${ratingLabels[n]}`} aria-pressed={ratingStars === n} className={`text-4xl leading-none transition ${n <= ratingStars ? "text-amber-500" : "text-slate-300 hover:text-amber-300"}`}>★</button>
                          ))}
                          <span className="mr-2 text-sm font-black text-slate-700">{ratingStars ? `${ratingStars} / 5 — ${ratingLabels[ratingStars]}` : "اختر من 1 إلى 5"}</span>
                        </div>
                        <p className="mb-3 text-xs font-bold text-slate-500">1 = سيئ جداً • 2 = سيئ • 3 = مقبول • 4 = جيد • 5 = ممتاز</p>
                        <label className="mb-1 block text-sm font-bold">ملاحظة (اختياري — 100 حرف كحد أقصى)</label>
                        <textarea className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold outline-none focus:border-amber-500" rows={3} maxLength={100} value={ratingNote} onChange={e => setRatingNote(e.target.value.slice(0, 100))} placeholder="اكتب ملاحظتك هنا" />
                        <p className="mt-1 text-left text-xs font-black text-slate-500">{ratingNote.length} / 100 حرف</p>
                        {ratingMsg && <p role="status" className="mt-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-800">{ratingMsg}</p>}
                        <div className="mt-3 grid gap-2 sm:grid-cols-2">
                          <button type="button" onClick={submitRating} disabled={ratingBusy || !ratingStars} className="w-full rounded-xl bg-amber-500 px-4 py-3.5 text-base font-black text-white disabled:opacity-60">{ratingBusy ? "جارٍ الإرسال…" : "إرسال التقييم"}</button>
                          <button type="button" onClick={skipRating} disabled={ratingBusy} className="w-full rounded-xl border-2 border-slate-400 bg-white px-4 py-3.5 text-base font-black text-slate-700 disabled:opacity-60">{ratingBusy ? "جارٍ الحفظ…" : "تخطي التقييم"}</button>
                        </div>
                        <p className="mt-2 text-center text-xs font-bold text-slate-500">التقييم اختياري — لا يؤثر على إغلاق الحجز</p>
                        <a href={waLink(`عمرة المقيم والزائر\nكيف كانت تجربتك مع مندوب البرنامج ${ratingTargetName || ""}؟ — قيّم من هنا: [رابط التقييم]\nالحجز رقم #${activeBooking.id}\nافتح صفحة الحجز واختر حجزك ثم نموذج «قيّم مندوب البرنامج».`)} target="_blank" rel="noopener" className="mt-2 block rounded-xl bg-[#22c55e] px-4 py-3 text-center text-base font-black text-white">إرسال رابط التقييم للضيف عبر واتساب</a>
                      </div>
                    )}
                  </div>
                </section>
              )}
              {bookingStatus === "pending_review" && !needsHotelApproval && activeBooking && (
                <section aria-label="موافقة الضيف على الحجز الأصلي" className="mb-5 overflow-hidden rounded-2xl border-2 border-emerald-600 bg-white text-slate-800">
                  <div className="bg-emerald-600 px-4 py-3.5 text-center"><h2 className="text-lg font-black text-white">موافقة الضيف على الحجز الأصلي</h2><p className="mt-1 text-sm font-black text-emerald-100">لم يكن هناك تعديل — يمكنك الموافقة على الحجز الأصلي</p></div>
                  <div className="p-4">
                    <p className="mb-3 text-sm font-bold [overflow-wrap:anywhere]">العرض: {activeBooking.value?.offerTitle || "—"} • القيمة: {activeBooking.value?.total ?? "—"} ريال • الدخول: {activeBooking.value?.checkInGreg || activeBooking.value?.checkIn || "—"} • الليالي: {activeBooking.value?.nights ?? "—"}</p>
                    {guestMsg && <p role="status" className="mb-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-800">{guestMsg}</p>}
                    <div className="grid gap-2 sm:grid-cols-3">
                      <button type="button" onClick={approvePrice} disabled={adjustmentBusy} className="rounded-xl bg-[#22c55e] px-4 py-3.5 text-base font-black text-white disabled:opacity-60">موافق ✓</button>
                      <button type="button" onClick={() => { setShowRejectInput(true); setGuestMsg(""); }} disabled={adjustmentBusy} className="rounded-xl bg-red-600 px-4 py-3.5 text-base font-black text-white disabled:opacity-60">رفض ✕</button>
                      <button type="button" onClick={handleRebook} disabled={adjustmentBusy} className="rounded-xl bg-[#e7c35a] px-4 py-3.5 text-base font-black text-[#12221d] disabled:opacity-60">إعادة الحجز من جديد ↻</button>
                    </div>
                    {showRejectInput && (
                      <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3">
                        <label className="mb-2 block text-sm font-bold">سبب الرفض</label>
                        <input className="w-full rounded-full border border-red-300 bg-white px-4 py-2.5 text-sm font-bold outline-none" value={rejectReason} onChange={e => setRejectReason(e.target.value)} placeholder="اكتب سبب الرفض" />
                        <button type="button" onClick={confirmReject} disabled={adjustmentBusy} className="mt-2 w-full rounded-xl bg-red-600 px-4 py-3 font-black text-white disabled:opacity-60">{adjustmentBusy ? "جارٍ الحفظ…" : "تأكيد الرفض"}</button>
                      </div>
                    )}
                  </div>
                </section>
              )}
              <div className="mb-5 flex flex-wrap justify-center gap-1.5" aria-label="اللغات">
                {langs.map(l => <button key={l.key} onClick={() => setLang(l.key)} className={`rounded-full border px-3 py-1.5 text-xs font-bold ${lang === l.key ? "bg-[#e7c35a] text-[#12221d] border-[#e7c35a]" : "bg-[#1a2f28] text-white border-[#9e833b]"}`}>{l.label}</button>)}
              </div>

              {/* 1) نوع الخدمة — إجباري */}
              <div className="mb-4"><Label icon={<Sparkles size={17} />}>{t.service} *</Label><div className="flex flex-wrap gap-2">{services.map(s => <Pill key={s.key} active={service === s.key} onClick={() => chooseService(s.key)}>{s.ar}</Pill>)}</div></div>

              {/* مندوب البرنامج المسؤول عن القسم المختار — قراءة فقط */}
              {service && service !== "proxy" && formDelegate && formDelegateMeta && (
                <div className="mb-4 rounded-2xl border-2 border-[#e7c35a] bg-[#e7c35a]/10 p-4" aria-live="polite">
                  <p className="mb-1 text-[15px] font-black text-[#e7c35a]">مندوب البرنامج</p>
                  <p className="text-base font-black text-white [overflow-wrap:anywhere]">مندوب البرنامج المسؤول: {formDelegate.name}</p>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-sm font-bold text-[#f3f4f6] [overflow-wrap:anywhere]"><span dir="ltr">{formDelegate.phone}</span><a href={waLink(`مرحباً ${formDelegate.name}، أريد الاستفسار عن برنامج ${serviceLabel}.`)} target="_blank" rel="noopener" className="rounded-full bg-[#22c55e] px-3 py-1.5 text-xs font-black text-white">تواصل مع مندوب البرنامج</a></p>
                  <p className="mt-2 text-xs font-bold leading-6 text-[#cbd5e1] [overflow-wrap:anywhere]">{formDelegateMeta.role}</p>
                  <p className="mt-1 text-sm font-black text-[#e7c35a]">متوسط التقييم: {delegateRatingStats(service).avg} / 5 — من {delegateRatingStats(service).count} تقييم</p>
                </div>
              )}
              {service === "proxy" && (
                <div className="mb-4 rounded-2xl border border-[rgba(231,195,90,.45)] bg-[#1a2f28] p-4"><p className="text-sm font-bold text-[#cbd5e1]">عمرة بالإنابة تُدار من الإدارة فقط — بدون مندوب برنامج.</p></div>
              )}

              {/* 2) طريقة الحجز — فنادق فقط، إجباري */}
              {service === "hotels" && (
                <div className="mb-4">
                  <Label icon={<BedDouble size={17} />}>طريقة الحجز *</Label>
                  <div className="flex flex-wrap gap-2">
                    <Pill active={bookingMethod === "bed"} onClick={() => chooseMethod("bed")}>الحجز بالسرير — مع مجموعات العمرة</Pill>
                    <Pill active={bookingMethod === "room"} onClick={() => chooseMethod("room")}>الحجز بالغرفة — غرف خاصة</Pill>
                  </div>
                  {methodError && <p role="alert" className="mt-2 rounded-lg border border-red-400 bg-red-500/15 px-3 py-2 text-sm font-black text-red-300">اختر طريقة الحجز: بالسرير أو بالغرفة</p>}
                  {bookingMethod === "bed" && (
                    <div className="mt-3">
                      <div className="mb-3 rounded-2xl border-2 border-[#e7c35a] bg-[#e7c35a]/10 p-4">
                        <p className="mb-2 text-[15px] font-black text-[#e7c35a]">كيف يُحسب سعر السرير؟</p>
                        <ul className="grid gap-1.5 text-[13px] font-bold leading-6 text-[#f3f4f6]">
                          <li className="[overflow-wrap:anywhere]">• السعر الأساسي = سعر السرير في الغرفة الرباعية ({BASE_BED_PRICE} ريال لليلة)</li>
                          <li className="[overflow-wrap:anywhere]">• الغرفة الثلاثية: سعر السرير يزيد 30% — المعادلة: سعر السرير الثلاثي = سعر الرباعي × 1.30</li>
                          <li className="[overflow-wrap:anywhere]">• الغرفة الثنائية: سعر السرير يزيد 50% — المعادلة: سعر السرير الثنائي = سعر الرباعي × 1.50</li>
                          <li className="[overflow-wrap:anywhere]">• الغرفة الخماسية: سعر السرير أقل من الرباعي (اقتصادي) — سعر السرير الخماسي = سعر الرباعي × 0.90</li>
                          <li className="text-[#e7c35a] [overflow-wrap:anywhere]">كلما قلّ عدد الأسرة في الغرفة، زاد سعر السرير الواحد</li>
                        </ul>
                      </div>
                      <Label icon={<Hotel size={17} />}>نوع الغرفة للسرير</Label>
                      <div className="flex flex-wrap gap-2">
                        {bedRoomTypes.map(b => <Pill key={b.key} active={bedRoomKey === b.key} onClick={() => chooseBedRoom(b.key)}>{b.label}</Pill>)}
                      </div>
                      <p className="mt-2 text-xs font-bold text-[#e7c35a] [overflow-wrap:anywhere]">سعر السرير لليلة: {perBedPrice} ريال (رباعية: {BASE_BED_PRICE} — ثلاثية: {Math.round(BASE_BED_PRICE * 1.3)} — ثنائية: {Math.round(BASE_BED_PRICE * 1.5)}) — مع مجموعة عمرة</p>
                    </div>
                  )}
                </div>
              )}

              {/* العرض المختار */}
              <div className="mb-4">
                <Label icon={<CheckCircle2 size={17} />}>العرض المختار</Label>
                <div className={`rounded-xl border px-4 py-3 text-sm font-bold [overflow-wrap:anywhere] ${selectedOffer ? "border-[#e7c35a] bg-[#e7c35a] text-[#12221d]" : "border-[rgba(231,195,90,.45)] bg-[#1a2f28] text-[#cbd5e1]"}`}>
                  {selectedOffer ? `✓ ${selectedOffer.title} — ${selectedOffer.price} ريال${service === "hotels" ? " لليلة" : ""}` : "اختر عرضاً من القائمة المناسبة أسفله"}
                </div>
              </div>

              <div className="mb-4"><Label icon={<BedDouble size={17} />}>{t.beds}</Label><div className="flex flex-wrap gap-2">{[1,2,3,4,5,6,7,8,9,10].map(n => <button key={n} onClick={() => setBeds(n)} className={`min-w-11 flex-1 rounded-full border-[1.5px] px-2 py-2 text-sm font-bold ${beds === n ? "bg-[#e7c35a] text-[#12221d] border-[#e7c35a]" : "bg-[#1a2f28] text-white border-[#9e833b]"}`}>{n}</button>)}<button onClick={() => setBeds("custom")} className={`flex-1 rounded-full border-[1.5px] px-3 py-2 text-sm font-bold ${beds === "custom" ? "bg-[#e7c35a] text-[#12221d] border-[#e7c35a]" : "bg-[#1a2f28] text-white border-[#9e833b]"}`}>مخصص</button></div>{beds === "custom" && <input className="gold-input mt-2" inputMode="numeric" value={customBeds} onChange={e => setCustomBeds(e.target.value)} placeholder="اكتب عدد الأسرة، مثال: 12" />}</div>

              {!(service === "hotels" && bookingMethod === "bed") && <div className="mb-4"><Label icon={<Hotel size={17} />}>{t.room}</Label><select className="gold-select" value={room} onChange={e => setRoom(e.target.value)}>{rooms.map(r => <option key={r}>{r}</option>)}</select></div>}

              {/* تقويم عمودي: 45 يوماً */}
              <div className="mb-4">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <Label icon={<CalendarDays size={17} />}>اختر تاريخ التنفيذ / دخول الفندق — 45 يوماً القادمة</Label>
                  <span className="rounded-full border border-[#e7c35a]/60 bg-[#e7c35a]/10 px-3 py-1 text-xs font-black text-[#e7c35a]">
                    {selectedDay ? `باقي ${Math.max(0, CALENDAR.length - 1 - CALENDAR.findIndex(c => c.iso === checkIn))} يوم بعد المختار` : `باقي ${CALENDAR.length} يوم`}
                  </span>
                </div>
                {!calendarOpen && selectedDay ? (
                  <div className="rounded-2xl border-2 border-[#e7c35a] bg-[#1e352a] p-4 shadow-[0_12px_32px_rgba(0,0,0,.35)] sm:p-5">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#e2e8f0]">تاريخ التنفيذ / دخول الفندق</span>
                      <span className="flex items-center gap-1.5 rounded-full bg-[#e7c35a] px-3 py-1.5 text-sm font-black text-[#12221d]">اليوم المختار <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#12221d] text-[15px] font-black leading-none text-[#e7c35a]">✓</span></span>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="flex h-[76px] w-[76px] shrink-0 flex-col items-center justify-center rounded-2xl border-2 border-[#e7c35a]/50 bg-[#12221d] leading-none text-[#e7c35a]">
                        <span className="text-[32px] font-black leading-none">{selectedDay.dayNum}</span>
                        <span className="mt-1 max-w-[64px] truncate text-[12px] font-bold">{selectedDay.monthName}</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[clamp(1.4rem,5vw,1.9rem)] font-black leading-tight text-white [overflow-wrap:anywhere]">{selectedDay.weekday}{selectedDay.isToday ? " — اليوم" : ""}</p>
                        <p className="mt-1 text-[clamp(1.05rem,4vw,1.35rem)] font-black leading-tight text-white [overflow-wrap:anywhere]">{selectedDay.gregFull} م</p>
                        <p className="mt-1 text-[15px] font-black leading-tight text-[#e7c35a] [overflow-wrap:anywhere]">{selectedDay.hijriFull} • أم القرى</p>
                      </div>
                    </div>
                    <button type="button" onClick={() => setCalendarOpen(true)} className="mt-4 w-full rounded-xl bg-[#e7c35a] px-4 py-3 text-base font-black text-[#12221d] transition hover:bg-[#f0cf6b] active:scale-[.98]">تغيير اليوم</button>
                  </div>
                ) : (
                <>
                <div className="gold-scroll max-h-[440px] overflow-y-auto rounded-2xl border border-[rgba(231,195,90,.45)] bg-[#162e25] p-2.5 shadow-inner">
                  <div className="flex flex-col gap-2.5">
                    {CALENDAR.map((c) => {
                      const active = checkIn === c.iso;
                      const isWeekend = c.isThursday || c.isFriday;
                      return (
                        <div
                          key={c.iso}
                          role="button"
                          tabIndex={0}
                          aria-pressed={active}
                          onClick={() => { setCheckIn(c.iso); setCalendarOpen(false); }}
                          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setCheckIn(c.iso); setCalendarOpen(false); } }}
                          className={`group relative flex min-h-[84px] cursor-pointer items-center gap-3 rounded-2xl border px-3 py-3 transition-all duration-200 sm:px-4 ${active ? "border-[#e7c35a] bg-[#e7c35a] text-[#12221d] shadow-[0_10px_28px_rgba(231,195,90,.35)] scale-[1.01]" : isWeekend ? "border-[#e7c35a]/50 bg-[#223d31] text-[#f3f4f6] hover:border-[#e7c35a] hover:bg-[#274537] hover:shadow-[0_8px_22px_rgba(0,0,0,.25)]" : "border-[rgba(231,195,90,.28)] bg-[#1e352a] text-[#f3f4f6] hover:border-[#e7c35a]/80 hover:bg-[#243e31] hover:shadow-[0_8px_22px_rgba(0,0,0,.22)]"}`}
                        >
                          <div className={`flex h-[62px] w-[62px] shrink-0 flex-col items-center justify-center rounded-2xl border-2 leading-none ${active ? "border-[#12221d]/30 bg-[#12221d] text-[#e7c35a]" : "border-[#e7c35a]/40 bg-[#12221d]/60 text-[#e7c35a]"}`}>
                            <span className="text-[26px] font-black leading-none">{c.dayNum}</span>
                            <span className={`mt-1 max-w-[52px] truncate text-[11px] font-bold ${active ? "text-[#e7c35a]/90" : "text-[#e7c35a]/80"}`}>{c.monthName}</span>
                          </div>
                          <div className="min-w-0 flex-1 text-right">
                            <p className={`text-[17px] font-black leading-tight [overflow-wrap:anywhere] ${active ? "text-[#12221d]" : "text-white"}`}>{c.weekday}{c.isToday ? " — اليوم" : ""}</p>
                            <p className={`mt-0.5 text-[14px] font-bold leading-tight [overflow-wrap:anywhere] ${active ? "text-[#12221d]/90" : "text-[#e2e8f0]"}`}>{c.gregFull} م</p>
                            <p className={`mt-0.5 text-[12.5px] font-bold leading-tight [overflow-wrap:anywhere] ${active ? "text-[#12221d]/75" : "text-[#e7c35a]"}`}>{c.hijriFull} • أم القرى</p>
                          </div>
                          <div className="flex shrink-0 flex-col items-end justify-center gap-2">
                            {active ? (
                              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#12221d] text-[22px] font-black text-[#e7c35a] shadow-lg" aria-label="مختار">✓</span>
                            ) : (
                              <>
                                <div className="flex flex-col items-end gap-1">
                                  {c.isToday && <span className="rounded-full bg-[#e7c35a] px-2.5 py-0.5 text-[11px] font-black text-[#12221d]">اليوم</span>}
                                  {c.isFriday && <span className="rounded-full border border-[#e7c35a]/70 bg-[#e7c35a]/15 px-2.5 py-0.5 text-[11px] font-black text-[#e7c35a]">جمعة</span>}
                                  {isWeekend && !c.isFriday && <span className="rounded-full border border-white/25 bg-white/10 px-2.5 py-0.5 text-[11px] font-bold text-white/90">عطلة نهاية أسبوع</span>}
                                  {c.isFriday && <span className="rounded-full border border-white/20 bg-white/10 px-2 py-0.5 text-[10px] font-bold text-white/80">عطلة نهاية أسبوع</span>}
                                </div>
                                <button
                                  type="button"
                                  onClick={(e) => { e.stopPropagation(); setCheckIn(c.iso); setCalendarOpen(false); }}
                                  className="rounded-full border-[1.5px] border-[#e7c35a] bg-transparent px-4 py-2 text-[13px] font-black text-[#e7c35a] transition hover:bg-[#e7c35a] hover:text-[#12221d] active:scale-95 sm:py-1.5 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                                >
                                  اختر
                                </button>
                              </>
                            )}
                          </div>
                          {c.isFriday && !active && <span className="absolute inset-y-3 left-0 w-[3px] rounded-full bg-[#e7c35a]/70" />}
                        </div>
                      );
                    })}
                  </div>
                </div>
                {selectedDay ? (
                  <p className="mt-3 rounded-2xl border border-[#e7c35a] bg-[#e7c35a] px-4 py-3 text-center text-[15px] font-black text-[#12221d] shadow-[0_8px_24px_rgba(231,195,90,.3)] [overflow-wrap:anywhere]">✓ اخترت: {selectedDay.weekday} {selectedDay.gregFull} م — الموافق {selectedDay.hijriFull}</p>
                ) : (
                  <p className="mt-3 rounded-2xl border border-[rgba(231,195,90,.45)] bg-[#1a2f28] px-4 py-3 text-center text-sm font-bold text-[#cbd5e1]">مرّر واختر يومك من القائمة العمودية</p>
                )}
                </>
                )}
              </div>

              <div className="mb-4">
                <div className="flex flex-wrap items-center justify-between gap-2"><Label icon={<MoonStar size={17} />}>{t.nights} *</Label><button type="button" onClick={resetBooking} className="rounded-full border border-[#9e833b] bg-[#1a2f28] px-3 py-1.5 text-xs font-bold text-[#e7c35a] hover:border-[#e7c35a]">إعادة تعيين / حجز جديد</button></div>
                <div className="flex flex-wrap gap-2">
                  {[1,2,3,5,7,10,14,30].map(n => <button key={n} onClick={() => selectNights(n)} className={`min-w-11 flex-1 rounded-full border-[1.5px] px-2 py-2 text-sm font-bold ${nights === n ? "bg-[#e7c35a] text-[#12221d] border-[#e7c35a]" : "bg-[#1a2f28] text-white border-[#9e833b]"}`}>{n} {n === 1 ? "ليلة" : "ليالٍ"}</button>)}
                  <button onClick={() => selectNights("custom")} className={`flex-1 rounded-full border-[1.5px] px-3 py-2 text-sm font-bold ${nights === "custom" ? "bg-[#e7c35a] text-[#12221d] border-[#e7c35a]" : "bg-[#1a2f28] text-white border-[#9e833b]"}`}>عدد آخر</button>
                </div>
                {nights === "custom" && <input className="gold-input mt-2" inputMode="numeric" value={customNights} onChange={e => { setCustomNights(e.target.value); setNightsError(false); }} placeholder="اكتب عدد الليالي" />}
                {nightsError && <p role="alert" className="mt-2 rounded-lg border border-red-400 bg-red-500/15 px-3 py-2 text-sm font-black text-red-300">اختر عدد الليالي أولاً</p>}
              </div>

              {/* برنامج الزيارة — زيارة المدينة فقط، مباشرة تحت أزرار الليالي */}
              {service === "madinah" && effectiveMadinahPackage && (
                <div className="mb-4 rounded-2xl border-2 border-[#b45309] bg-[#b45309]/15 p-4" aria-live="polite">
                  <p className="mb-2 flex items-center gap-2 text-base font-black text-[#fbbf24]"><MapPin size={19} />برنامج الزيارة</p>
                  <p className="mb-2 rounded-xl bg-[#b45309] px-3 py-2 text-[15px] font-black text-white [overflow-wrap:anywhere]">الباقة: {effectiveMadinahPackage.title}</p>
                  <div className="grid gap-1.5 text-sm font-bold text-[#f3f4f6]">
                    <p className="[overflow-wrap:anywhere]">عدد الليالي: {madinahNights} {nightsWord(madinahNights)}</p>
                    <p className="[overflow-wrap:anywhere]">مدة البرنامج: {programDays} {daysWord(programDays)}</p>
                    <p className="[overflow-wrap:anywhere]">سعر الليلة: {effectiveMadinahPackage.price} ريال</p>
                    <p className="rounded-lg bg-white/10 px-3 py-2 text-[#fbbf24] [overflow-wrap:anywhere]">الإجمالي: سعر الليلة × عدد الليالي = {effectiveMadinahPackage.price} × {madinahNights} = {madinahTotal} ريال</p>
                  </div>
                </div>
              )}

              <div className="mb-4">
                <Label icon={<Clock3 size={17} />}>تاريخ المغادرة (تلقائي)</Label>
                <div className="rounded-xl border border-[rgba(231,195,90,.45)] bg-[#1a2f28] px-4 py-3 text-sm leading-7" aria-readonly="true">
                  {checkout ? (
                    <>
                      <p className="font-bold text-[#e7c35a] [overflow-wrap:anywhere]">{checkoutGreg}</p>
                      <p className="font-bold text-[#f3f4f6] [overflow-wrap:anywhere]">{checkoutHijri}</p>
                    </>
                  ) : (
                    <p className="font-bold text-[#cbd5e1]">— سيظهر بعد اختيار التاريخ وعدد الليالي</p>
                  )}
                </div>
              </div>

              <div className="mb-4 grid gap-3 sm:grid-cols-2">
                <div><Label icon={<User size={17} />}>{t.name}</Label><input className="gold-input" value={firstName} onChange={e => setFirstName(e.target.value)} placeholder="مثال: محمد" /></div>
                <div><Label icon={<ShieldCheck size={17} />}>{t.doc}</Label><input className="gold-input" value={doc} onChange={e => setDoc(e.target.value)} placeholder="رقم الوثيقة" /></div>
                <div><Label icon={<Users size={17} />}>{t.nationality}</Label><input className="gold-input" value={nationality} onChange={e => setNationality(e.target.value)} placeholder="اكتب جنسيتك" /></div>
                <div><Label icon={<User size={17} />}>{t.gender}</Label><div className="flex gap-2"><button onClick={() => setGender("ذكر")} className={`flex-1 rounded-full border-[1.5px] px-3 py-2.5 text-sm font-bold ${gender === "ذكر" ? "bg-[#e7c35a] text-[#12221d] border-[#e7c35a]" : "bg-[#1a2f28] text-white border-[#9e833b]"}`}>ذكر</button><button onClick={() => setGender("أنثى")} className={`flex-1 rounded-full border-[1.5px] px-3 py-2.5 text-sm font-bold ${gender === "أنثى" ? "bg-[#e7c35a] text-[#12221d] border-[#e7c35a]" : "bg-[#1a2f28] text-white border-[#9e833b]"}`}>أنثى</button></div></div>
              </div>

              <div className="mb-2"><Label icon={<Phone size={17} />}>{t.phone}</Label><div dir="ltr" className="flex gap-1.5"><select className="gold-select !w-[96px] shrink-0 !px-2" value={code} onChange={e => setCode(e.target.value)}>{countryCodes.map(c => <option key={c}>{c}</option>)}</select><input dir="ltr" className="gold-input flex-1 text-left" inputMode="tel" value={phone} onChange={e => setPhone(e.target.value.replace(/[^\d]/g, ""))} placeholder="53 588 6495" /></div></div>

              <div className="mt-5 rounded-2xl border-2 border-[#e7c35a] bg-white p-4 text-[#1f2937] sm:p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b-2 border-dashed border-slate-300 pb-3"><strong>{t.summary} — عمرة المقيم والزائر</strong><span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">تقدير أولي • يُؤكد عبر واتساب</span></div>
                {service === "madinah" && effectiveMadinahPackage && (
                  <div className="mb-3 rounded-xl border-2 border-[#b45309] bg-[#b45309]/10 p-3">
                    <p className="mb-1.5 rounded-lg bg-[#b45309] px-3 py-2 text-[15px] font-black text-white [overflow-wrap:anywhere]">الباقة: {effectiveMadinahPackage.title}</p>
                    <div className="grid gap-1.5 text-sm font-bold text-slate-700">
                      <p className="[overflow-wrap:anywhere]">عدد الليالي: {madinahNights} {nightsWord(madinahNights)}</p>
                      <p className="[overflow-wrap:anywhere]">مدة البرنامج: {programDays} {daysWord(programDays)}</p>
                      <p className="[overflow-wrap:anywhere]">السعر: {madinahTotal} ريال</p>
                    </div>
                  </div>
                )}
                <div className="mb-3 grid gap-2 text-sm sm:grid-cols-2">
                  {[["نوع الخدمة", serviceLabel], ...(formDelegate ? [["مندوب البرنامج المسؤول", `${formDelegate.name} — ${formDelegate.phone}`]] : []), ...(service === "hotels" ? [["طريقة الحجز", methodLabel || "—"]] : []), ["العرض المختار", service === "madinah" && effectiveMadinahPackage ? `${effectiveMadinahPackage.title} — ${effectiveMadinahPackage.price} ريال` : selectedOffer ? `${selectedOffer.title} — ${selectedOffer.price} ريال` : "—"], ["الغرفة", room], ...(service === "hotels" && bookingMethod === "bed" ? [["سعر السرير لليلة", `${perBedPrice} ريال`], ["معادلة السعر", "ثلاثية +30% / ثنائية +50% عن سعر الرباعي"]] : []), ["عدد الأسرة", String(bedCount)], ["الدخول (ميلادي)", checkInGreg || "—"], ["الدخول (هجري أم القرى)", checkInHijri || "—"], ["عدد الليالي", effectiveNights ? `${effectiveNights} ${effectiveNights === 1 ? "ليلة" : "ليالٍ"}` : "—"], ["المغادرة (ميلادي)", checkoutGreg || "—"], ["المغادرة (هجري أم القرى)", checkoutHijri || "—"]].map(([k, v]) => <div key={k} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2"><span className="block text-xs text-slate-500">{k}</span><b className="[overflow-wrap:anywhere]">{v}</b></div>)}
                </div>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border-[1.5px] border-emerald-500 bg-emerald-50 px-4 py-3"><span className="font-bold">{t.total}</span><strong className="text-2xl font-black text-emerald-800">{total ? `${total} ريال` : "—"}</strong></div>
                <p className="mb-2 text-sm font-bold">{t.payment}</p>
                <div className="mb-3 flex flex-wrap gap-1.5">{payments.map(p => <button key={p} onClick={() => setPayment(p)} className={`rounded-lg border-[1.5px] px-3 py-2 text-xs font-bold ${payment === p ? "bg-[#084c35] text-white border-[#084c35]" : "border-slate-400 bg-white"}`}>{p}</button>)}</div>
                <div className="mb-3 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs leading-6 text-amber-900">سياسة مختصرة: الإلغاء قبل 48 ساعة يخضع لشروط الفندق. الدفع المؤجل أو التقسيط يُؤكد مع فريق الحجز قبل اعتماد الطلب.</div>
                {formMsg && <p role="status" className="mb-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-800">{formMsg}</p>}
                <button onClick={confirmBooking} disabled={busy} className={`w-full rounded-xl bg-[#22c55e] px-4 py-3.5 text-base font-black text-white disabled:opacity-60 ${shake ? "shake" : ""}`}>{busy ? "جارٍ الحفظ…" : t.confirm}</button>
                <p className="mt-3 text-center text-xs text-slate-500">بالضغط على التأكيد، يُحفظ طلبك في قائمة الطلبات المشتركة أسفل الصفحة ويُفتح واتساب لإرساله.</p>
              </div>
              {activeBooking && (
                <div className="mt-4 space-y-4">
                  <div className={`rounded-2xl border-2 p-4 ${statusClass}`}>
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-lg font-black">حالة الحجز</h3>
                      <span className="flex items-center gap-2 rounded-full bg-white/80 px-3 py-1 text-sm font-black"><span className={`h-2.5 w-2.5 rounded-full ${statusDot}`} />{statusLabel}</span>
                    </div>
                    <div className="grid gap-1.5 text-sm font-bold">
                      <p className="[overflow-wrap:anywhere]">الخدمة: {activeBooking.value?.service || "—"}</p>
                      <p className="[overflow-wrap:anywhere]">العرض: {activeBooking.value?.offerTitle || "—"}</p>
                      <p className="[overflow-wrap:anywhere]">التاريخ: {activeBooking.value?.checkInGreg || activeBooking.value?.checkIn || "—"} {activeBooking.value?.checkInHijri ? `• ${activeBooking.value.checkInHijri}` : ""}</p>
                      <p className="[overflow-wrap:anywhere]">الليالي: {activeBooking.value?.nights ?? "—"}</p>
                      <p className="[overflow-wrap:anywhere]">القيمة الحالية: <strong className="text-lg">{activeBooking.value?.total ?? "—"} ريال</strong></p>
                      {activeDelegate && <p className="[overflow-wrap:anywhere]">مندوب البرنامج المسؤول: {activeDelegate.name} — <span dir="ltr">{activeDelegate.phone}</span></p>}
                      <p className="[overflow-wrap:anywhere]">التقييم: اختياري — لا يؤثر على إغلاق الحجز</p>
                      {bookingClosed && <p className="[overflow-wrap:anywhere]">الحجز: {bookingClosureLabel}</p>}
                    </div>
                    {pendingEntry && <p className="mt-3 rounded-xl bg-white/80 px-3 py-2 text-sm font-black [overflow-wrap:anywhere]">القيمة القديمة: {pendingEntry.oldPrice} ريال — القيمة الجديدة: {pendingEntry.newPrice} ريال{pendingEntry.reason ? ` — سبب التعديل: ${pendingEntry.reason}` : ""}</p>}
                  </div>

                  <div className="rounded-2xl border-2 border-[#e7c35a] bg-[#1a2f28] p-4">
                    <h3 className="mb-1 text-lg font-black text-[#e7c35a]">لوحة الإدارة — {needsHotelApproval && bookingStatus === "pending_review" && hasHotelPreApproval ? "مرحلة التعديل (بعد قبول المندوب)" : "تعديل القيمة"}</h3>
                    <p className="mb-3 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm font-bold text-amber-900 [overflow-wrap:anywhere]">تعديل القيمة متاح للإدارة فقط — الضيف لا يستطيع تعديل القيمة، فقط الموافقة أو الرفض{needsHotelApproval ? ` • الترتيب: حجز ← إدارة ← ${delegateStageLabel} ← تعديل ← ضيف ← ${delegateFinalLabel}` : ""}</p>
                    {needsHotelApproval && (bookingStatus === "pending_review" && !hasHotelPreApproval || bookingStatus === "hotel_rejected_pending_admin") && <p className="mb-3 rounded-xl bg-purple-100 px-3 py-2 text-sm font-black text-purple-900">المرحلة التالية بعد الإدارة: المندوب — أرسل الحجز للمندوب قبل التعديل النهائي والضيف.</p>}
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div><label className="mb-2 block text-sm font-bold text-[#f3f4f6]">القيمة الجديدة (ريال)</label><input className="gold-input" inputMode="numeric" value={newPrice} onChange={e => setNewPrice(e.target.value.replace(/[^\d]/g, ""))} placeholder="مثال: 450" /></div>
                      <div><label className="mb-2 block text-sm font-bold text-[#f3f4f6]">سبب التعديل</label><input className="gold-input" value={adjustReason} onChange={e => setAdjustReason(e.target.value)} placeholder="مثال: تغيير سعر الفندق / ترقية الغرفة / خصم" /></div>
                    </div>
                    <div className="mt-3"><label className="mb-2 block text-sm font-bold text-[#f3f4f6]">ملاحظة للضيف (اختياري)</label><input className="gold-input" value={adjustNote} onChange={e => setAdjustNote(e.target.value)} placeholder="ملاحظة توضيحية للضيف" /></div>
                    {adminMsg && <p role="status" className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-800">{adminMsg}</p>}
                    {!canEditPrice ? <p className="mt-3 rounded-xl border border-red-300 bg-red-50 px-3 py-2.5 text-center text-sm font-black text-red-800">ليس لديك صلاحية — تعديل القيمة للأدمن العام ومدير الحجوزات فقط.</p> : (
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      <button type="button" onClick={previewAdjustedForm} disabled={adjustmentBusy} className="rounded-xl border-2 border-[#e7c35a] bg-transparent px-4 py-3 text-base font-black text-[#e7c35a] disabled:opacity-60">معاينة نموذج الضيف</button>
                      <button type="button" onClick={adjustPrice} disabled={adjustmentBusy} className="rounded-xl bg-[#e7c35a] px-4 py-3 text-base font-black text-[#12221d] disabled:opacity-60">{adjustmentBusy ? "جارٍ الحفظ…" : (needsHotelApproval && !(bookingStatus === "pending_review" && hasHotelPreApproval) ? "تعديل القيمة وإرسالها للمندوب" : "تعديل القيمة وإرسالها للضيف")}</button>
                    </div>
                    )}
                    {canConfirmCheckin && (bookingStatus === "hotel_accepted" || bookingStatus === "docs_received") && checkinStatus !== "confirmed" && checkinStatus !== "not_arrived" && (
                      <div className="mt-3 rounded-xl border border-teal-300 bg-teal-50 p-3">
                        <p className="mb-2 text-sm font-black text-teal-900">تأكيد الدخول التلقائي — للعرض التوضيحي فقط</p>
                        <button type="button" onClick={() => sendCheckinConfirmation(true)} disabled={checkinBusy} className="w-full rounded-xl bg-teal-600 px-4 py-3 text-base font-black text-white disabled:opacity-60">{checkinBusy ? "جارٍ الإرسال…" : "محاكاة مرور ساعة من الدخول"}</button>
                        <p className="mt-2 text-xs font-bold leading-5 text-teal-800">في الموقع الحقيقي يتم الإرسال تلقائياً بعد ساعة بدون الضغط على هذا الزر</p>
                        {checkinMsg && <p role="status" className="mt-2 rounded-lg bg-white px-3 py-2 text-sm font-bold text-teal-900">{checkinMsg}</p>}
                      </div>
                    )}
                    {canEditBookings && needsHotelApproval && (bookingStatus === "pending_review" || bookingStatus === "hotel_rejected_pending_admin") && <button type="button" onClick={sendToHotel} disabled={adjustmentBusy} className="mt-2 w-full rounded-xl bg-purple-600 px-4 py-3 text-base font-black text-white disabled:opacity-60">{adjustmentBusy ? "جارٍ الإرسال…" : "إرسال الحجز لمندوب الفندق ← المرحلة التالية: المندوب"}</button>}
                    {checkinStatus === "confirmed" && activeBooking && (
                      <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-3">
                        <p className="mb-1 text-sm font-black text-amber-900">تقييم المندوب — لوحة الإدارة</p>
                        {ratingStatus === "skipped" ? <p className="mb-2 text-sm font-bold text-amber-900 [overflow-wrap:anywhere]">تم تخطي التقييم — توقف التكرار نهائياً — لم يُحفظ أي تقييم{bookingClosed ? " — الحجز مغلق — بدون تقييم" : ""}</p> : ratingStatus === "submitted" ? <p className="mb-2 text-sm font-bold text-amber-900 [overflow-wrap:anywhere]">تم إرسال رابط التقييم {ratingSentCount} مرات — توقف التكرار: تم الرد</p> : ratingSentCount >= 3 ? <p className="mb-2 text-sm font-bold text-amber-900 [overflow-wrap:anywhere]">تم إرسال رابط التقييم 3 مرات — توقف الإرسال التلقائي لأن التقييم اختياري</p> : <p className="mb-2 text-sm font-bold text-amber-900 [overflow-wrap:anywhere]">إرسال {ratingSentCount} من 3 — الإرسال التالي بعد 5 ساعات{ratingInfo?.lastSentAt ? ` — آخر إرسال: ${new Date(ratingInfo.lastSentAt).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" })}` : " — لم يُرسل بعد"} — الإرسال التالي بعد: {ratingCountdownText}</p>}
                        {bookingClosed && <p className="mb-2 text-sm font-black text-emerald-800">الحجز: {bookingClosureLabel}</p>}
                        {!ratingAutoStopped && <button type="button" onClick={() => sendRatingLink(true)} disabled={ratingBusy} className="w-full rounded-xl bg-amber-500 px-4 py-3 text-base font-black text-white disabled:opacity-60">{ratingBusy ? "جارٍ الإرسال…" : "محاكاة مرور 5 ساعات"}</button>}
                        {ratingMsg && <p role="status" className="mt-2 rounded-lg bg-white px-3 py-2 text-sm font-bold text-amber-900">{ratingMsg}</p>}
                        <p className="mt-2 text-xs font-bold leading-5 text-amber-800">في الموقع الحقيقي يتم الإرسال تلقائياً كل 5 ساعات بدون الضغط على هذا الزر</p>
                      </div>
                    )}
                  </div>

                  {/* أزرار الضيف انتقلت إلى نموذج القيمة المعدّلة في أعلى النموذج */}
                  {bookingStatus === "approved" && guestMsg && <p role="status" className="rounded-xl bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-800">{guestMsg}</p>}

                  <div className="rounded-2xl border border-[rgba(231,195,90,.45)] bg-[#1a2f28] p-4">
                    <h3 className="mb-2 text-base font-black text-[#e7c35a]">سجل تعديلات القيمة</h3>
                    {priceHistory.length === 0 ? <p className="text-sm font-bold text-[#cbd5e1]">لا توجد تعديلات بعد.</p> : (
                      <ul className="grid gap-2">
                        {[...priceHistory].reverse().map((e: any, i: number) => (
                          <li key={`${e.at || ""}-${i}`} className="rounded-xl bg-[#12221d] px-3 py-2 text-sm font-bold text-[#f3f4f6] [overflow-wrap:anywhere]">
                            <span className="block text-xs text-[#e7c35a]">{e.at ? new Date(e.at).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" }) : "—"}</span>
                            القيمة القديمة: {e.oldPrice} ريال → الجديدة: {e.newPrice} ريال • السبب: {e.reason || "—"}{e.note ? ` • ملاحظة: ${e.note}` : ""}{e.rejectReason ? ` • سبب الرفض: ${e.rejectReason}` : ""} • النتيجة: {e.outcome === "approved" ? "موافقة الضيف" : e.outcome === "rejected" ? "رفض الضيف" : e.outcome === "superseded" ? "تم الاستبدال بتعديل جديد" : e.outcome === "rebooked" ? "إعادة حجز جديد" : e.outcome === "sent_to_hotel" ? "إرسال للمندوب" : e.outcome === "hotel_pre_approved" ? "قبول مبدئي من المندوب — توفر التسكين" : e.outcome === "hotel_rejected" ? "رفض التسكين من المندوب" : e.outcome === "hotel_accepted" ? "تأكيد نهائي — قبول التسكين من الإدارة والمندوب" : e.outcome === "final_rejected" ? "رفض التأكيد النهائي" : e.outcome === "checkin_sent" ? "تأكيد الدخول التلقائي — أُرسل بعد ساعة من الدخول" : e.outcome === "checkin_reminder" ? "تذكير تلقائي ثانٍ لتأكيد الدخول" : e.outcome === "checkin_confirmed" ? "تأكيد الدخول التلقائي — النتيجة: وصل" : e.outcome === "checkin_not_arrived" ? "تأكيد الدخول التلقائي — النتيجة: لم يصل" : e.outcome === "checkin_admin_action" ? "إجراء الإدارة بعد عدم وصول الضيف" : e.outcome === "rating_sent" ? "تقييم المندوب — أُرسل رابط التقييم للضيف" : e.outcome === "rating_submitted" ? "تقييم المندوب — تم إرسال التقييم" : e.outcome === "rating_skipped" ? "تقييم المندوب — تم تخطي التقييم (اختياري)" : "بانتظار"}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* لوحة الإدارة — مندوبو البرامج للأقسام الثلاثة */}
        <section aria-label="لوحة الإدارة — مندوبو البرامج" className="mb-8 rounded-2xl border-2 border-[#e7c35a] bg-[#12221d] p-5 text-white">
          <h2 className="mb-1 text-xl font-black text-[#e7c35a]">لوحة الإدارة — مندوبو البرامج</h2>
          <p className="mb-4 text-sm font-bold text-[#cbd5e1]">غيّر اسم أو رقم مندوب أي قسم، وسيتحدث في بطاقة القسم والنموذج والمسار والفاتورة ورسالة الواتساب تلقائياً. عمرة بالإنابة تُدار من الإدارة فقط — بدون مندوب.</p>
          <div className="grid gap-4 md:grid-cols-3">
            {(["hotels", "madinah", "umrah"] as const).map(key => {
              const draft = delegateEdits[key] ?? DELEGATE_DEFAULTS[key];
              const label = key === "hotels" ? "فنادق وعمائر" : key === "madinah" ? "زيارة المدينة المنورة من مكة" : "عروض العمرة من المدينة المنورة";
              return (
                <div key={key} className="rounded-2xl border border-[rgba(231,195,90,.45)] bg-[#1a2f28] p-4">
                  <p className="mb-1 text-base font-black text-[#e7c35a]">{DELEGATE_META[key].title}</p>
                  <p className="mb-3 text-xs font-bold text-[#cbd5e1] [overflow-wrap:anywhere]">{label}</p>
                  <label className="mb-1 block text-sm font-bold">اسم مندوب البرنامج</label>
                  <input className="gold-input mb-3" value={draft.name} onChange={e => setDelegateEdits(prev => ({ ...prev, [key]: { ...draft, name: e.target.value } }))} placeholder={DELEGATE_DEFAULTS[key].name} />
                  <label className="mb-1 block text-sm font-bold">رقم جوال المندوب (واتساب)</label>
                  <input dir="ltr" className="gold-input mb-3 text-left" value={draft.phone} onChange={e => setDelegateEdits(prev => ({ ...prev, [key]: { ...draft, phone: e.target.value } }))} placeholder="+9665XXXXXXXX" />
                  <p className="mb-3 rounded-xl bg-white/10 px-3 py-2 text-sm font-black text-[#e7c35a]">متوسط التقييم: {delegateRatingStats(key).avg} / 5 — من {delegateRatingStats(key).count} تقييم</p>
                  {canManageDelegates ? <button type="button" onClick={() => saveDelegate(key)} disabled={delegateBusy} className="w-full rounded-xl bg-[#e7c35a] px-4 py-2.5 text-sm font-black text-[#12221d] disabled:opacity-60">{delegateBusy ? "جارٍ الحفظ…" : `حفظ ${DELEGATE_META[key].title}`}</button> : <p className="rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-center text-xs font-black text-red-800">ليس لديك صلاحية — تغيير المناديب للأدمن العام فقط.</p>}
                </div>
              );
            })}
          </div>
          {delegateMsg && <p role="status" className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-800">{delegateMsg}</p>}
        </section>

        {/* منطقة العروض — تظهر المناسبة فقط */}
        <div id="offers">
          {!service && (
            <p className="mb-8 rounded-2xl border-2 border-dashed border-slate-300 bg-white px-5 py-6 text-center text-base font-black text-slate-500">اختر نوع الخدمة أولاً لعرض العروض المناسبة</p>
          )}
          {service === "hotels" && !bookingMethod && (
            <p className="mb-8 rounded-2xl border-2 border-dashed border-[#1e40af]/40 bg-white px-5 py-6 text-center text-base font-black text-[#1e40af]">اختر طريقة الحجز: بالسرير أو بالغرفة لعرض العروض المناسبة</p>
          )}
          {activeSection && (
            <section className="mb-8 overflow-hidden rounded-2xl bg-white shadow-sm">
              <div className="flex items-center gap-2 px-5 py-4 text-white" style={{ background: activeSection.color }}><span>{activeSection.icon}</span><h2 className="text-lg font-black sm:text-xl">{activeSection.title}</h2></div>
              {service && service !== "proxy" && (delegates[service] ?? DELEGATE_DEFAULTS[service]) && DELEGATE_META[service] && (
                <div className="mx-4 mt-4 rounded-2xl border-2 border-[#e7c35a] bg-[#12221d] p-4 text-white">
                  <p className="mb-1 text-base font-black text-[#e7c35a]">مندوب البرنامج</p>
                  <p className="text-lg font-black [overflow-wrap:anywhere]">{(delegates[service] ?? DELEGATE_DEFAULTS[service]).name}</p>
                  <p className="mt-1 text-sm font-bold [overflow-wrap:anywhere]">رقم جوال المندوب (واتساب): <span dir="ltr">{(delegates[service] ?? DELEGATE_DEFAULTS[service]).phone}</span></p>
                  <p className="mt-2 text-sm font-bold leading-6 text-[#cbd5e1] [overflow-wrap:anywhere]">دوره: {DELEGATE_META[service].role}</p>
                  <p className="mt-2 text-sm font-black text-[#e7c35a]">متوسط التقييم: {delegateRatingStats(service).avg} / 5 — من {delegateRatingStats(service).count} تقييم</p>
                  <a href={waLink(`مرحباً ${(delegates[service] ?? DELEGATE_DEFAULTS[service]).name}، أريد الاستفسار عن برنامج ${serviceLabel}.`)} target="_blank" rel="noopener" className="mt-3 inline-block rounded-full bg-[#22c55e] px-4 py-2.5 text-sm font-black text-white">تواصل مع مندوب البرنامج</a>
                </div>
              )}
              <div className="grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
                {activeSection.offers.map(o => (
                  <article key={o.id} className={`flex flex-col rounded-xl border p-4 ${selectedOffer?.id === o.id ? "border-2" : "border-slate-200"}`} style={selectedOffer?.id === o.id ? { borderColor: activeSection.color } : undefined}>
                    <div className="mb-2 flex items-center justify-between"><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold">{o.tag}</span><span className="flex items-center gap-1 text-xs font-bold text-amber-600"><Star size={14} fill="currentColor" /> 4.8</span></div>
                    <h3 className="text-lg font-black">{o.title}</h3>
                    <p className="mb-2 flex items-center gap-1 text-sm text-slate-500"><MapPin size={15} />{o.place}</p>
                    <p className="mb-3 flex-1 text-sm leading-6 text-slate-600">{o.details}</p>
                    <p className="mb-1 text-sm text-slate-500">{o.persons} • {o.nights} {o.nights === 1 ? "ليلة" : "ليالٍ"}</p>
                    <div className="mb-1 flex items-end gap-2">{o.old && <del className="text-sm text-slate-400">{o.old} ر.س</del>}<strong className="text-2xl font-black" style={{ color: activeSection.color }}>{o.price} ريال</strong></div>
                    <p className="mb-3 text-xs font-bold text-slate-400">{activeSection.per}</p>
                    <button onClick={() => fillFromOffer(o)} className="w-full rounded-xl py-3 font-black text-white" style={{ background: activeSection.color }}>{selectedOffer?.id === o.id ? "✓ تم الاختيار" : "اختر هذا العرض"}</button>
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* عمرة بالإنابة — مسار مستقل بمراحله الست */}
        {service === "proxy" && (
        <section id="proxy" className="mb-8 overflow-hidden rounded-2xl bg-[#240c4e] text-white shadow-sm">
          <div className="flex flex-wrap items-center gap-2 border-b border-white/15 bg-[#581c87] px-5 py-4"><HeartHandshake size={24} /><div><h2 className="text-xl font-black">{t.proxyTitle}</h2><p className="text-sm text-purple-200">نؤديها عن أحبائك بأمانة، مع إثبات موثّق.</p></div></div>
          {activeProxy && (
            <div className="border-b border-white/15 bg-[#1a0b38] px-5 py-4">
              <p className="mb-2 text-sm font-black text-[#e7c35a]">مسار الطلب الحالي: عن {activeProxy.value?.deceased || "—"} — الحالة: {proxyStageLabel(activeProxy)}</p>
              <ol className="flex flex-wrap items-center gap-1.5">
                {PROXY_STAGES.map((step, i) => {
                  const cur = proxyStageIndex(activeProxy);
                  const done = i < cur || (i === 5 && String(activeProxy.value?.proxyStage || "") === "certificate_issued");
                  const current = i === cur && String(activeProxy.value?.proxyStage || "") !== "certificate_issued";
                  return <li key={step} className="flex items-center gap-1.5"><span className={`rounded-full px-3 py-1.5 text-xs font-black sm:text-sm ${done ? "bg-green-600 text-white" : current ? "bg-[#e7c35a] text-[#240c4e]" : "bg-white/10 text-purple-200"}`}>{done ? "✓ " : ""}{i + 1}. {step}{current ? " — الآن" : ""}</span>{i < PROXY_STAGES.length - 1 && <span aria-hidden="true" className="font-black text-purple-300">→</span>}</li>;
                })}
              </ol>
            </div>
          )}
          <div className="grid gap-4 p-5 md:grid-cols-2">
            <div><label className="mb-2 block text-sm font-bold">اسم المتوفى / المريض / العاجز الذي تُؤدى عنه العمرة *</label><input className="purple-input" value={deceased} onChange={e => setDeceased(e.target.value)} placeholder="الاسم الكامل" /></div>
            <div><label className="mb-2 block text-sm font-bold">نوع العمرة</label><div className="flex flex-wrap gap-2">{["عن متوفى", "عن مريض", "عن عاجز"].map(x => <button key={x} onClick={() => setProxyType(x)} className={`rounded-full border px-4 py-2.5 text-sm font-bold ${proxyType === x ? "bg-[#e7c35a] text-[#240c4e] border-[#e7c35a]" : "bg-[#34136e] border-purple-500"}`}>{x}</button>)}</div></div>
            <div><label className="mb-2 block text-sm font-bold">اسم طالب العمرة *</label><input className="purple-input" value={proxyName} onChange={e => setProxyName(e.target.value)} placeholder="اسمك" /></div>
            <div><label className="mb-2 block text-sm font-bold">جوال طالب العمرة *</label><input dir="ltr" className="purple-input text-left" inputMode="tel" value={proxyPhone} onChange={e => setProxyPhone(e.target.value.replace(/[^\d+]/g, ""))} placeholder="+966 5X XXX XXXX" /></div>
            <div className="md:col-span-2"><label className="mb-2 block text-sm font-bold">ملاحظات</label><textarea className="purple-input !rounded-2xl" rows={2} value={proxyNotes} onChange={e => setProxyNotes(e.target.value)} placeholder="أي ملاحظات للعمرة (اختياري)" /></div>
            <div className="md:col-span-2 rounded-2xl border border-[#e7c35a]/60 bg-[#e7c35a]/10 p-4"><p className="text-base font-black text-[#e7c35a]">سعر باقة العمرة بالإنابة: {proxyPrice} ريال</p><p className="mt-1 text-xs font-bold text-purple-200">السعر يُعرض من إدارة البرامج — يُعدَّل من الإدارة (قسم الإدارات ← إدارة البرامج والفنادق ← برنامج «عمرة بالإنابة»).</p></div>
          </div>
          <div className="px-5 pb-5">{proxyMsg && <p role="status" className="mb-3 rounded-xl bg-white/10 px-3 py-2 text-sm font-bold">{proxyMsg}</p>}<button onClick={requestProxy} disabled={proxyBusy} className="w-full rounded-xl bg-[#22c55e] py-3.5 font-black text-white disabled:opacity-60">{proxyBusy ? "جارٍ الحفظ…" : "إرسال طلب العمرة بالإنابة"}</button></div>

          {activeProxy && (
          <div className="space-y-4 border-t border-white/15 bg-[#1a0b38] p-5">
            {/* 2 — الدفع */}
            <div className="rounded-2xl bg-white p-4 text-slate-800">
              <h3 className="mb-1 text-lg font-black">2 — التحقق من الدفع</h3>
              <p className="mb-2 text-sm font-bold">السعر: {Number(activeProxy.value?.price || proxyPrice)} ريال • الحالة: {activeProxy.value?.paymentStatus === "verified" ? "تم التحقق من الدفع ✓" : activeProxy.value?.paymentStatus === "incomplete" ? `الدفع غير مكتمل — ${activeProxy.value?.paymentReason || ""}` : "بانتظار التحقق من الدفع"}</p>
              {activeProxy.value?.paymentMethod && <p className="mb-2 text-sm font-bold">طريقة الدفع المختارة: {activeProxy.value.paymentMethod}{activeProxy.value?.paymentRef ? ` • رقم العملية / الإيصال: ${activeProxy.value.paymentRef}` : ""}</p>}
              {String(activeProxy.value?.proxyStage || "") === "awaiting_payment" && (
                <div>
                  <p className="mb-2 text-sm font-bold">اختر طريقة الدفع (نفس طرق الموقع):</p>
                  <div className="mb-3 flex flex-wrap gap-1.5">{payments.map(p => <button key={p} type="button" onClick={() => chooseProxyPayment(p)} disabled={proxyBusy} className={`rounded-lg border-[1.5px] px-3 py-2 text-xs font-bold disabled:opacity-60 ${activeProxy.value?.paymentMethod === p ? "bg-[#084c35] text-white border-[#084c35]" : "border-slate-400 bg-white"}`}>{p}</button>)}</div>
                  {canEditBookings ? (
                    <div className="grid gap-2 sm:grid-cols-2">
                      <div><label className="mb-1 block text-sm font-bold">رقم عملية الدفع / الإيصال</label><input className="w-full rounded-full border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold outline-none" value={proxyPaymentRef} onChange={e => setProxyPaymentRef(e.target.value)} placeholder="رقم العملية / الإيصال" /></div>
                      <div><label className="mb-1 block text-sm font-bold">سبب عدم اكتمال الدفع</label><input className="w-full rounded-full border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold outline-none" value={proxyPaymentReason} onChange={e => setProxyPaymentReason(e.target.value)} placeholder="سبب عدم الاكتمال" /></div>
                    </div>
                  ) : null}
                  {canEditBookings ? (
                    <div className="mt-2 grid gap-2 sm:grid-cols-2">
                      <button type="button" onClick={() => verifyProxyPayment(true)} disabled={proxyBusy || !activeProxy.value?.paymentMethod} className="rounded-xl bg-[#22c55e] px-4 py-3 text-base font-black text-white disabled:opacity-60">تم التحقق من الدفع ✓</button>
                      <button type="button" onClick={() => verifyProxyPayment(false)} disabled={proxyBusy} className="rounded-xl bg-red-600 px-4 py-3 text-base font-black text-white disabled:opacity-60">الدفع غير مكتمل</button>
                    </div>
                  ) : <p className="mt-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm font-black text-amber-900">التحقق من الدفع للإدارة فقط.</p>}
                  {!activeProxy.value?.paymentMethod && <p className="mt-2 text-xs font-bold text-slate-500">اختر طريقة الدفع أولاً ثم يؤكدها الأدمن.</p>}
                </div>
              )}
            </div>

            {/* 3 — المؤدون */}
            {(["select_performers", "awaiting_acceptance", "acceptance_expired", "accepted", "executing", "executed", "rating_docs", "certificate_ready", "certificate_issued"].includes(String(activeProxy.value?.proxyStage || ""))) && (
            <div className="rounded-2xl bg-white p-4 text-slate-800">
              <h3 className="mb-1 text-lg font-black">3 — اختيار المؤدين وقبول واحد</h3>
              {String(activeProxy.value?.proxyStage || "") === "select_performers" && (
                <div>
                  <p className="mb-3 text-sm font-bold">اختر من 1 إلى 3 مؤدين ثم أرسل لهم الطلب:</p>
                  <ul className="mb-3 grid gap-2 sm:grid-cols-2">
                    {displayProxyPerformers.map((p: any) => (
                      <li key={p.id} className={`rounded-xl border-2 p-3 ${proxySelectedPerformers.includes(p.id) ? "border-purple-600 bg-purple-50" : "border-slate-200"}`}>
                        <label className="flex cursor-pointer items-start gap-2">
                          <input type="checkbox" checked={proxySelectedPerformers.includes(p.id)} disabled={!p.available} onChange={() => setProxySelectedPerformers(prev => prev.includes(p.id) ? prev.filter(x => x !== p.id) : prev.length >= 3 ? prev : [...prev, p.id])} className="mt-1 h-4 w-4 accent-purple-700" />
                          <span><span className="block font-black [overflow-wrap:anywhere]">{p.name}</span><span className="block text-xs font-bold text-slate-500">الجنسية: {p.nationality} • عمرات منفذة: {p.totalUmrahs} • متوسط التقييم: ★ {p.avgRating} / 5 • الحالة: {p.available ? "متاح" : "غير متاح"}</span></span>
                        </label>
                      </li>
                    ))}
                  </ul>
                  {canManageDelegates && (
                    <div className="mb-3 rounded-xl border border-dashed border-purple-300 bg-purple-50 p-3">
                      <p className="mb-2 text-sm font-black">إضافة مؤدٍ جديد (الأدمن العام)</p>
                      <div className="grid gap-2 sm:grid-cols-3"><input className="rounded-full border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold outline-none" value={proxyPerformerName} onChange={e => setProxyPerformerName(e.target.value)} placeholder="اسم المؤدي" /><input className="rounded-full border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold outline-none" value={proxyPerformerNationality} onChange={e => setProxyPerformerNationality(e.target.value)} placeholder="الجنسية" /><input dir="ltr" className="rounded-full border border-slate-300 bg-white px-4 py-2.5 text-left text-sm font-bold outline-none" value={proxyPerformerPhone} onChange={e => setProxyPerformerPhone(e.target.value)} placeholder="جوال المؤدي" /></div>
                      <button type="button" onClick={saveProxyPerformer} disabled={proxyBusy} className="mt-2 w-full rounded-xl bg-purple-700 px-4 py-2.5 text-sm font-black text-white disabled:opacity-60">إضافة المؤدي</button>
                    </div>
                  )}
                  <button type="button" onClick={sendProxyToPerformers} disabled={proxyBusy || proxySelectedPerformers.length === 0} className="w-full rounded-xl bg-purple-700 px-4 py-3 text-base font-black text-white disabled:opacity-60">إرسال الطلب للمؤدين</button>
                </div>
              )}
              {String(activeProxy.value?.proxyStage || "") === "awaiting_acceptance" && (
                <div>
                  <p className="mb-2 rounded-xl bg-amber-50 px-3 py-2.5 text-center text-lg font-black text-amber-900">باقي على قبول المؤدي: {fmtCountdown(proxyAcceptDeadlineMs)}</p>
                  <p className="mb-3 text-sm font-bold">المؤدون الذين أُرسل لهم الطلب — أول مؤدٍ يقبل يُقبل تلقائياً ويُقفل الطلب على الباقين:</p>
                  <ul className="grid gap-2 sm:grid-cols-2">{(Array.isArray(activeProxy.value?.invitedPerformers) ? activeProxy.value.invitedPerformers : []).map((p: any) => (
                    <li key={p.performerId} className="rounded-xl border border-slate-200 p-3"><p className="font-black [overflow-wrap:anywhere]">{p.name}</p><p className="text-xs font-bold text-slate-500">الجنسية: {p.nationality || "—"}</p><button type="button" onClick={() => acceptProxyPerformer(p.performerId)} disabled={proxyBusy} className="mt-2 w-full rounded-xl bg-[#22c55e] px-4 py-2.5 text-sm font-black text-white disabled:opacity-60">قبول تنفيذ العمرة ✓</button></li>
                  ))}</ul>
                </div>
              )}
              {String(activeProxy.value?.proxyStage || "") === "acceptance_expired" && (
                <div>
                  <p role="alert" className="mb-3 rounded-xl border border-red-300 bg-red-50 px-3 py-2.5 text-sm font-black text-red-800">انتهت مهلة القبول — إعادة إرسال لمؤدين آخرين</p>
                  <button type="button" onClick={resendProxyPerformers} disabled={proxyBusy || !canEditBookings} className="w-full rounded-xl bg-purple-700 px-4 py-3 text-base font-black text-white disabled:opacity-60">إعادة إرسال لمؤدين آخرين</button>
                </div>
              )}
              {(["accepted", "executing", "executed", "rating_docs", "certificate_ready", "certificate_issued"].includes(String(activeProxy.value?.proxyStage || ""))) && activeProxy.value?.acceptedPerformerName && (
                <p className="rounded-xl bg-emerald-50 px-3 py-2.5 text-base font-black text-emerald-900 [overflow-wrap:anywhere]">تم قبول المؤدي: {activeProxy.value.acceptedPerformerName}{activeProxy.value?.acceptedAt ? ` في ${new Date(activeProxy.value.acceptedAt).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" })}` : ""}</p>
              )}
            </div>
            )}

            {/* 4 — التنفيذ */}
            {(["accepted", "executing", "executed", "rating_docs", "certificate_ready", "certificate_issued"].includes(String(activeProxy.value?.proxyStage || ""))) && (
            <div className="rounded-2xl bg-white p-4 text-slate-800">
              <h3 className="mb-1 text-lg font-black">4 — تنفيذ العمرة</h3>
              <p className="mb-2 text-sm font-bold">المؤدي المقبول: {activeProxy.value?.acceptedPerformerName || activeProxy.value?.performer || "—"}{activeProxy.value?.executionStartedAt ? ` • بدأ: ${new Date(activeProxy.value.executionStartedAt).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" })}` : ""}{activeProxy.value?.executionCompletedAt ? ` • انتهى: ${new Date(activeProxy.value.executionCompletedAt).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" })}` : ""}</p>
              {String(activeProxy.value?.proxyStage || "") === "accepted" && <button type="button" onClick={startProxyExecution} disabled={proxyBusy} className="w-full rounded-xl bg-[#084c35] px-4 py-3 text-base font-black text-white disabled:opacity-60">بدأت العمرة</button>}
              {String(activeProxy.value?.proxyStage || "") === "executing" && (
                <div>
                  <label className="mb-1 block text-sm font-bold">إثبات التنفيذ (اختياري — وصف نصي)</label>
                  <input className="mb-2 w-full rounded-full border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold outline-none" value={proxyExecProof} onChange={e => setProxyExecProof(e.target.value)} placeholder="وصف إثبات التنفيذ" />
                  <button type="button" onClick={completeProxyExecution} disabled={proxyBusy} className="w-full rounded-xl bg-[#22c55e] px-4 py-3 text-base font-black text-white disabled:opacity-60">تم تنفيذ العمرة ✓</button>
                </div>
              )}
              {activeProxy.value?.executionProofNote && <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-sm font-bold [overflow-wrap:anywhere]">إثبات التنفيذ: {activeProxy.value.executionProofNote}</p>}
            </div>
            )}

            {/* 5 — التقييم والوثائق */}
            {(["executed", "rating_docs", "certificate_ready", "certificate_issued"].includes(String(activeProxy.value?.proxyStage || ""))) && (
            <div className="rounded-2xl bg-white p-4 text-slate-800">
              <h3 className="mb-1 text-lg font-black">5 — تقييم المؤدي + إرسال الوثائق</h3>
              {proxyRatingDone ? <p className="mb-2 rounded-xl bg-amber-50 px-3 py-2 text-sm font-black text-amber-900">التقييم: {activeProxy.value?.delegateRating?.status === "submitted" ? `تم — ${activeProxy.value.delegateRating.stars} / 5` : "تم التخطي"}</p> : proxyRatingDueMs > 0 ? <p className="mb-2 rounded-xl bg-amber-50 px-3 py-2 text-sm font-black text-amber-900">يُرسل رابط التقييم لطالب العمرة بعد: {fmtCountdown(proxyRatingDueMs)} (8 ساعات من التنفيذ)</p> : <p className="mb-2 rounded-xl bg-amber-50 px-3 py-2 text-sm font-black text-amber-900">حان وقت إرسال رابط التقييم لطالب العمرة (بعد 8 ساعات من التنفيذ) — إرسال {Number(activeProxy.value?.delegateRating?.sentCount || 0)} من 3، يتكرر كل 5 ساعات.</p>}
              {!proxyRatingDone && (
                <div>
                  <button type="button" onClick={() => { setActiveProxyId(activeProxy.id); window.setTimeout(() => document.getElementById("proxy-rating")?.scrollIntoView({ behavior: "smooth" }), 80); }} className="mb-2 w-full rounded-xl bg-amber-500 px-4 py-3 text-base font-black text-white">فتح نموذج تقييم المؤدي</button>
                  <button type="button" onClick={() => sendProxyRatingLink(true)} disabled={proxyRatingBusy} className="mb-3 w-full rounded-xl bg-[#22c55e] px-4 py-3 text-base font-black text-white disabled:opacity-60">إرسال رابط التقييم لطالب العمرة عبر واتساب</button>
                </div>
              )}
              {proxyDocsDone ? (
                <div className="rounded-xl bg-emerald-50 px-3 py-2.5 text-sm font-bold leading-7 [overflow-wrap:anywhere]"><p className="font-black text-emerald-900">تم إرسال وثائق التنفيذ ✓</p><p>صورة من الحرم: {activeProxy.value?.docsHaram}</p><p>الدعاء: {activeProxy.value?.docsDuaa}</p>{activeProxy.value?.docsProof && <p>إثبات التنفيذ: {activeProxy.value.docsProof}</p>}</div>
              ) : (
                <div>
                  <p className="mb-2 text-sm font-bold">يطلب من المؤدي إرسال الوثائق — رفع الصور غير متاح بعد، اكتب وصف الوثائق نصاً:</p>
                  <div className="grid gap-2"><input className="w-full rounded-full border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold outline-none" value={proxyDocsHaram} onChange={e => setProxyDocsHaram(e.target.value)} placeholder="صورة من الحرم — وصفها" /><input className="w-full rounded-full border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold outline-none" value={proxyDocsDuaa} onChange={e => setProxyDocsDuaa(e.target.value)} placeholder="الدعاء" /><input className="w-full rounded-full border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold outline-none" value={proxyDocsProof} onChange={e => setProxyDocsProof(e.target.value)} placeholder="إثبات التنفيذ (اختياري)" /></div>
                  <button type="button" onClick={submitProxyDocs} disabled={proxyBusy} className="mt-2 w-full rounded-xl bg-purple-700 px-4 py-3 text-base font-black text-white disabled:opacity-60">إرسال وثائق التنفيذ</button>
                </div>
              )}
            </div>
            )}

            {/* 6 — الشهادة */}
            {(["certificate_ready", "certificate_issued"].includes(String(activeProxy.value?.proxyStage || "")) || proxyCertReady) && (
            <div className="rounded-2xl bg-white p-4 text-slate-800">
              <h3 className="mb-1 text-lg font-black">6 — إصدار الشهادة</h3>
              {String(activeProxy.value?.proxyStage || "") === "certificate_issued" && proxyCertificate ? (
                <div>
                  <button type="button" onClick={() => setProxyShowCert(v => !v)} className="mb-3 w-full rounded-xl border-2 border-[#e7c35a] px-4 py-3 text-base font-black text-[#7c5a00]">{proxyShowCert ? "إخفاء الشهادة" : "عرض الشهادة"}</button>
                  {proxyShowCert && (
                    <div className="mb-3 rounded-2xl border-4 border-[#e7c35a] bg-[#fffdf3] p-5 text-center">
                      <p className="text-sm font-black text-[#7c5a00]">بسم الله الرحمن الرحيم</p>
                      <h4 className="my-2 text-2xl font-black">شهادة عمرة بالإنابة</h4>
                      <p className="mb-1 text-sm font-bold">تشهد إدارة برنامج «عمرة المقيم والزائر» بأن العمرة أُديت عن:</p>
                      <p className="my-2 text-xl font-black [overflow-wrap:anywhere]">{proxyCertificate.value?.deceased_name}</p>
                      <p className="text-sm font-bold">على يد المؤدي: <strong className="[overflow-wrap:anywhere]">{proxyCertificate.value?.performer_name}</strong></p>
                      <p className="mt-1 text-sm font-bold">بطلب من: <strong className="[overflow-wrap:anywhere]">{proxyCertificate.value?.requester_name}</strong></p>
                      <p className="mt-1 text-sm font-bold">تاريخ التنفيذ (ميلادي): {proxyCertificate.value?.execution_date_greg}</p>
                      <p className="text-sm font-bold">تاريخ التنفيذ (هجري أم القرى): {proxyCertificate.value?.execution_date_hijri}</p>
                      <p className="mt-2 text-base font-black">رقم الشهادة: {proxyCertificate.value?.certificate_number}</p>
                      <p className="mt-3 border-t border-dashed border-[#e7c35a] pt-3 text-sm font-black">ختم البرنامج: عمرة المقيم والزائر ✦ توقيع الإدارة: إدارة برنامج عمرة المقيم والزائر</p>
                    </div>
                  )}
                  <a href={waLink(`شهادة عمرة بالإنابة\nرقم الشهادة: ${proxyCertificate.value?.certificate_number}\nعن: ${proxyCertificate.value?.deceased_name}\nالمؤدي: ${proxyCertificate.value?.performer_name}\nطالب العمرة: ${proxyCertificate.value?.requester_name}\nتاريخ التنفيذ (ميلادي): ${proxyCertificate.value?.execution_date_greg}\nتاريخ التنفيذ (هجري أم القرى): ${proxyCertificate.value?.execution_date_hijri}\nبرنامج عمرة المقيم والزائر`)} target="_blank" rel="noopener" className="block w-full rounded-xl bg-[#22c55e] px-4 py-3 text-center text-base font-black text-white">إرسال الشهادة للطالب عبر واتساب</a>
                </div>
              ) : proxyCertReady ? (
                <div>
                  <p className="mb-3 text-sm font-bold">وصل التقييم (أو تم تخطيه) ووصلت الوثائق — الشهادة جاهزة للإصدار.</p>
                  {canEditBookings ? <button type="button" onClick={issueProxyCertificate} disabled={proxyBusy} className="w-full rounded-xl bg-[#e7c35a] px-4 py-3 text-base font-black text-[#240c4e] disabled:opacity-60">إصدار شهادة العمرة بالإنابة</button> : <p className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm font-black text-amber-900">إصدار الشهادة للإدارة فقط.</p>}
                </div>
              ) : <p className="text-sm font-bold">تصدر الشهادة بعد وصول التقييم (أو تخطيه) + وصول الوثائق.</p>}
            </div>
            )}

            {/* سجل المراحل */}
            <div className="rounded-2xl bg-white/10 p-4">
              <h3 className="mb-2 text-base font-black text-[#e7c35a]">سجل مراحل العمرة بالإنابة</h3>
              {!(Array.isArray(activeProxy.value?.history) && activeProxy.value.history.length) ? <p className="text-sm font-bold text-purple-200">لا توجد مراحل مسجلة بعد.</p> : (
                <ul className="grid gap-2">{[...activeProxy.value.history].reverse().map((e: any, i: number) => <li key={`${e.at || ""}-${i}`} className="rounded-xl bg-[#240c4e] px-3 py-2 text-sm font-bold text-white [overflow-wrap:anywhere]"><span className="block text-xs text-[#e7c35a]">{e.at ? new Date(e.at).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" }) : "—"} • {e.stage || "—"}</span>{e.action || "—"}{e.note ? ` — ${e.note}` : ""}</li>)}</ul>
              )}
            </div>
          </div>
          )}
        </section>
        )}

        {/* الإدارات الأربع + قاعدة البيانات */}
        <section id="admin" aria-label="الإدارات" className="mb-8 overflow-hidden rounded-2xl bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#12221d] px-5 py-4 text-white">
            <div className="flex items-center gap-2"><LayoutDashboard size={22} className="text-[#e7c35a]" /><h2 className="text-xl font-black">الإدارات — عمرة المقيم والزائر</h2></div>
            <button type="button" onClick={() => { reloadRecords(); reloadAdminLists(); }} className="flex items-center gap-1 rounded-full border border-[#e7c35a] px-3 py-1.5 text-xs font-black text-[#e7c35a]"><RefreshCw size={14} /> تحديث القوائم</button>
          </div>
          <div className="border-b border-slate-200 bg-slate-50 px-4 py-4">
            <h3 className="mb-1 text-base font-black">دخول حسب الدور <span className="text-xs font-bold text-slate-500">(للتجربة — اختيار تجريبي لعرض الصلاحيات، وليس تسجيل دخول حقيقي)</span></h3>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              <div><label className="mb-1 block text-xs font-black text-slate-600">الدور</label><select className="w-full rounded-full border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold outline-none" value={loginRole} onChange={e => { const r = e.target.value as AdminRoleKey; setLoginRole(r); setLoginMsg(""); }}><option value="super_admin">أدمن عام (مخوّل)</option><option value="bookings_manager">مدير إدارة الحجوزات</option><option value="delegate">مندوب البرنامج</option><option value="accountant">محاسب</option><option value="viewer">مشاهد</option></select></div>
              <div><label className="mb-1 block text-xs font-black text-slate-600">الاسم</label><input className="w-full rounded-full border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold outline-none" value={loginName} onChange={e => setLoginName(e.target.value)} placeholder="اكتب اسمك" /></div>
              <div><label className="mb-1 block text-xs font-black text-slate-600">كود الدخول {loginRole === "super_admin" ? "(مطلوب للأدمن العام)" : "(تجريبي)"}</label><input className="w-full rounded-full border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold outline-none" value={loginCode} onChange={e => setLoginCode(e.target.value)} placeholder="كود الدخول" /></div>
              {loginRole === "delegate" ? (
                <div><label className="mb-1 block text-xs font-black text-slate-600">برنامج المندوب</label><select className="w-full rounded-full border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold outline-none" value={loginProgram} onChange={e => setLoginProgram(e.target.value)}><option value="hotels">مندوب الفندق — حجوزات الفنادق فقط</option><option value="madinah">مندوب الزيارة — حجوزات الزيارة فقط</option><option value="umrah">مندوب العمرة — حجوزات العمرة فقط</option></select></div>
              ) : (
                <div className="flex items-end gap-2"><button type="button" onClick={enterAsRole} disabled={loginBusy} className="flex-1 rounded-full bg-[#084c35] px-4 py-2.5 text-sm font-black text-white disabled:opacity-60">{loginBusy ? "جارٍ الدخول…" : "دخول"}</button>{currentAdmin && <button type="button" onClick={exitRole} className="rounded-full border border-slate-400 px-4 py-2.5 text-sm font-black text-slate-600">خروج</button>}</div>
              )}
            </div>
            {loginRole === "delegate" && <div className="mt-2 flex gap-2"><button type="button" onClick={enterAsRole} disabled={loginBusy} className="flex-1 rounded-full bg-[#084c35] px-4 py-2.5 text-sm font-black text-white disabled:opacity-60">{loginBusy ? "جارٍ الدخول…" : "دخول"}</button>{currentAdmin && <button type="button" onClick={exitRole} className="rounded-full border border-slate-400 px-4 py-2.5 text-sm font-black text-slate-600">خروج</button>}</div>}
            {loginMsg && <p role="status" className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm font-bold text-amber-800">{loginMsg}</p>}
            {currentAdmin && <p role="status" className="mt-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-black text-emerald-800">أنت داخل كـ: {ROLE_LABELS[currentAdmin.role]} — {currentAdmin.name}</p>}
          </div>
          <div className="flex flex-wrap gap-2 border-b border-slate-200 px-4 py-3">
            {([["bookings", "إدارة الحجوزات"], ["delegates", "إدارة المناديب"], ["programs", "إدارة البرامج والفنادق"], ["guests", "إدارة الضيوف والوثائق"], ["database", "قاعدة البيانات"], ["permissions", "إدارة الصلاحيات"], ["social", "الشبكات الاجتماعية"], ["offers", "عروض الشركاء"]] as [AdminTab, string][]).filter(([k]) => hasDept(k as DeptKey)).map(([k, label]) => (
              <button key={k} type="button" onClick={() => setAdminTab(k)} aria-pressed={adminTab === k} className={`rounded-full border-[1.5px] px-4 py-2 text-sm font-black ${adminTab === k ? "bg-[#084c35] text-white border-[#084c35]" : "border-slate-300 bg-white text-slate-700"}`}>{label}</button>
            ))}
            {!currentAdmin && <p className="w-full rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-sm font-black text-red-800">ليس لديك صلاحية — اختر دورك من «دخول حسب الدور» أعلاه لعرض الإدارات المسموحة لك.</p>}
            {currentAdmin && !hasDept(adminTab as unknown as DeptKey) && <p className="w-full rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-sm font-black text-red-800">ليس لديك صلاحية — هذه الإدارة غير مسموحة لدورك.</p>}
          </div>
          {adminListMsg && <p role="status" className="mx-4 mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm font-bold text-amber-800">{adminListMsg}</p>}

          {adminTab === "bookings" && hasDept("bookings") && (
            <div className="p-4 sm:p-5">
              <p className="mb-3 text-sm font-bold text-slate-600">سجل المراحل الست: حجز ← إدارة ← مندوب ← تعديل ← ضيف ← إدارة ومندوب</p>
              <div className="mb-3 flex flex-wrap gap-2">
                <div className="relative min-w-[220px] flex-1"><Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" /><input className="w-full rounded-full border border-slate-300 px-9 py-2.5 text-sm font-bold outline-none focus:border-[#084c35]" value={adminBookingSearch} onChange={e => setAdminBookingSearch(e.target.value)} placeholder="بحث برقم الحجز / الاسم / الجوال" /></div>
              </div>
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full min-w-[720px] text-right text-sm">
                  <thead><tr className="bg-slate-50 text-xs text-slate-500"><th className="px-3 py-2.5 font-black">رقم الحجز</th><th className="px-3 py-2.5 font-black">الضيف</th><th className="px-3 py-2.5 font-black">الجوال</th><th className="px-3 py-2.5 font-black">الخدمة / العرض</th>{canViewPrices && <th className="px-3 py-2.5 font-black">القيمة</th>}<th className="px-3 py-2.5 font-black">الحالة</th><th className="px-3 py-2.5 font-black">إجراء</th></tr></thead>
                  <tbody>
                    {filteredAdminBookings.map((r: any) => (
                      <tr key={r.id} className={`border-t border-slate-100 ${adminBookingId === r.id ? "bg-emerald-50" : ""}`}>
                        <td className="px-3 py-2.5 font-bold [overflow-wrap:anywhere]">{String(r.id).slice(0, 12)}</td>
                        <td className="px-3 py-2.5 font-bold [overflow-wrap:anywhere]">{r.value?.firstName || "—"}</td>
                        <td dir="ltr" className="px-3 py-2.5 text-left font-bold [overflow-wrap:anywhere]">{r.value?.phone || "—"}</td>
                        <td className="px-3 py-2.5 [overflow-wrap:anywhere]">{r.value?.service || "—"} — {r.value?.offerTitle || "—"}</td>
                        {canViewPrices ? <td className="px-3 py-2.5 font-black">{r.value?.total ?? "—"} ريال</td> : <td className="px-3 py-2.5 font-bold text-slate-400">—</td>}
                        <td className="px-3 py-2.5 font-bold [overflow-wrap:anywhere]">{r.value?.bookingStatus || "—"}</td>
                        <td className="px-3 py-2.5"><button type="button" onClick={() => selectAdminBooking(r)} className="rounded-full border border-[#084c35] px-3 py-1.5 text-xs font-black text-[#084c35]">إدارة</button></td>
                      </tr>
                    ))}
                    {filteredAdminBookings.length === 0 && <tr><td colSpan={7} className="px-3 py-4 text-center text-slate-500">لا توجد حجوزات مطابقة.</td></tr>}
                  </tbody>
                </table>
              </div>
              {adminBookingId && (() => { const rec: any = saved.find((r: any) => r.id === adminBookingId); if (!rec) return null; return (
                <div className="mt-4 rounded-2xl border-2 border-[#e7c35a] bg-[#12221d] p-4 text-white">
                  <p className="mb-1 font-black text-[#e7c35a]">تعديل الحجز المختار: #{String(rec.id).slice(0, 12)} — {rec.value?.firstName || ""}</p>
                  <p className="mb-3 text-sm font-bold text-slate-300 [overflow-wrap:anywhere]">المراحل الست: حجز ← إدارة ← مندوب ← تعديل ← ضيف ← إدارة ومندوب — الحالة الحالية: {rec.value?.bookingStatus || "—"}</p>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div><label className="mb-1 block text-sm font-bold">تغيير الحالة</label><select className="w-full rounded-full border border-[#9e833b] bg-[#1a2f28] px-4 py-2.5 text-sm font-bold text-white outline-none" value={adminBookingStatus} onChange={e => setAdminBookingStatus(e.target.value)}><option value="pending_review">بانتظار مراجعة الإدارة</option><option value="pending_hotel">بانتظار المندوب</option><option value="pending_guest">بانتظار موافقة الضيف</option><option value="pending_final">بانتظار تأكيد الإدارة والمندوب</option><option value="hotel_accepted">مؤكد نهائياً</option><option value="approved">تمت الموافقة</option><option value="docs_received">تم استلام الوثائق</option><option value="rejected_pending_admin">رفض الضيف — بانتظار الإدارة</option></select></div>
                    <div><label className="mb-1 block text-sm font-bold">القيمة الجديدة (ريال)</label><input className="w-full rounded-full border border-[#9e833b] bg-[#1a2f28] px-4 py-2.5 text-sm font-bold text-white outline-none" inputMode="numeric" value={adminBookingPrice} onChange={e => setAdminBookingPrice(e.target.value.replace(/[^\d]/g, ""))} placeholder="مثال: 450" /></div>
                    <div><label className="mb-1 block text-sm font-bold">سبب التعديل</label><input className="w-full rounded-full border border-[#9e833b] bg-[#1a2f28] px-4 py-2.5 text-sm font-bold text-white outline-none" value={adminBookingReason} onChange={e => setAdminBookingReason(e.target.value)} placeholder="سبب التعديل" /></div>
                  </div>
                  {adminBookingMsg && <p role="status" className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-800">{adminBookingMsg}</p>}
                  {!canEditBookings ? <p className="mt-3 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-center text-sm font-black text-slate-600">عرض فقط — تعديل الحجوزات للأدمن العام ومدير الحجوزات فقط.{currentAdmin?.role === "delegate" ? " أنت ترى حجوزات برنامجك فقط." : ""}{currentAdmin?.role === "accountant" ? " أنت ترى الأسعار وسجل التعديلات فقط." : ""}</p> : (
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    <button type="button" onClick={() => saveAdminBooking(false)} disabled={adminBookingBusy} className="rounded-xl bg-[#e7c35a] px-4 py-3 font-black text-[#12221d] disabled:opacity-60">{adminBookingBusy ? "جارٍ الحفظ…" : "حفظ التعديل"}</button>
                    <button type="button" onClick={() => saveAdminBooking(true)} disabled={adminBookingBusy} className="rounded-xl bg-[#22c55e] px-4 py-3 font-black text-white disabled:opacity-60">{adminBookingBusy ? "جارٍ الإرسال…" : "إرسال نموذج القيمة المعدّلة للضيف"}</button>
                  </div>
                  )}
                </div>
              ); })()}
            </div>
          )}

          {adminTab === "delegates" && hasDept("delegates") && (
            <div className="p-4 sm:p-5">
              <div className="mb-3 flex flex-wrap gap-2">
                <div className="relative min-w-[220px] flex-1"><Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" /><input className="w-full rounded-full border border-slate-300 px-9 py-2.5 text-sm font-bold outline-none focus:border-[#084c35]" value={adminDelegateSearch} onChange={e => setAdminDelegateSearch(e.target.value)} placeholder="بحث باسم المندوب / الجوال / القسم" /></div>
                {canManageDelegates && <button type="button" onClick={() => { setDelegateForm({ recordId: "", baseKey: "", name: "", phone: "", sectionKey: "hotels", sectionLabel: "فندق", active: true }); setDelegateAdminMsg(""); }} className="flex items-center gap-1 rounded-full bg-[#084c35] px-4 py-2.5 text-sm font-black text-white"><Plus size={16} /> إضافة مندوب</button>}
              </div>
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full min-w-[720px] text-right text-sm">
                  <thead><tr className="bg-slate-50 text-xs text-slate-500"><th className="px-3 py-2.5 font-black">المندوب</th><th className="px-3 py-2.5 font-black">الجوال</th><th className="px-3 py-2.5 font-black">القسم</th><th className="px-3 py-2.5 font-black">متوسط التقييم</th><th className="px-3 py-2.5 font-black">عدد الحجوزات</th><th className="px-3 py-2.5 font-black">حالة النشاط</th><th className="px-3 py-2.5 font-black">إجراءات</th></tr></thead>
                  <tbody>
                    {filteredAdminDelegates.map((d: any) => { const st = delegateStats(d.sectionKey); return (
                      <tr key={d.id} className="border-t border-slate-100">
                        <td className="px-3 py-2.5 font-black [overflow-wrap:anywhere]">{d.name}</td>
                        <td dir="ltr" className="px-3 py-2.5 text-left font-bold [overflow-wrap:anywhere]">{d.phone}</td>
                        <td className="px-3 py-2.5 font-bold">{d.sectionLabel}</td>
                        <td className="px-3 py-2.5 font-black text-amber-600">★ {st.avg} / 5 <span className="text-xs font-bold text-slate-400">({st.ratedCount})</span></td>
                        <td className="px-3 py-2.5 font-bold">{st.total}</td>
                        <td className="px-3 py-2.5">{canManageDelegates ? <button type="button" onClick={() => toggleDelegateActive(d)} className={`rounded-full px-3 py-1 text-xs font-black ${d.active ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"}`}>{d.active ? "نشط" : "متوقف"}</button> : <span className={`rounded-full px-3 py-1 text-xs font-black ${d.active ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"}`}>{d.active ? "نشط" : "متوقف"}</span>}</td>
                        <td className="px-3 py-2.5">{canManageDelegates ? <div className="flex flex-wrap gap-1"><button type="button" onClick={() => editDelegateRow(d)} className="flex items-center gap-1 rounded-full border border-slate-300 px-2.5 py-1.5 text-xs font-black"><Pencil size={12} /> تعديل</button><button type="button" onClick={() => deleteDelegateRow(d)} className="flex items-center gap-1 rounded-full border border-red-300 px-2.5 py-1.5 text-xs font-black text-red-600"><Trash2 size={12} /> حذف</button></div> : <span className="text-xs font-bold text-slate-500">عرض فقط</span>}</td>
                      </tr>
                    ); })}
                  </tbody>
                </table>
              </div>
              <div id="delegate-form" className="mt-4 rounded-2xl border-2 border-[#e7c35a] bg-[#12221d] p-4 text-white">
                <h3 className="mb-3 font-black text-[#e7c35a]">{delegateForm.baseKey || delegateForm.recordId ? "تعديل مندوب" : "إضافة مندوب جديد"}</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div><label className="mb-1 block text-sm font-bold">الاسم</label><input className="gold-input" value={delegateForm.name} onChange={e => setDelegateForm({ ...delegateForm, name: e.target.value })} placeholder="اسم المندوب" /></div>
                  <div><label className="mb-1 block text-sm font-bold">الجوال</label><input dir="ltr" className="gold-input text-left" value={delegateForm.phone} onChange={e => setDelegateForm({ ...delegateForm, phone: e.target.value })} placeholder="+9665XXXXXXXX" /></div>
                  <div><label className="mb-1 block text-sm font-bold">القسم المسؤول عنه</label><select className="gold-select" value={delegateForm.sectionKey} onChange={e => { const k = e.target.value; setDelegateForm({ ...delegateForm, sectionKey: k, sectionLabel: k === "hotels" ? "فندق" : k === "madinah" ? "زيارة" : "عمرة", baseKey: delegateForm.baseKey || k }); }}><option value="hotels">فندق — مندوب الفندق</option><option value="madinah">زيارة — مندوب الزيارة</option><option value="umrah">عمرة — مندوب العمرة</option></select></div>
                  <div className="flex items-end"><label className="flex items-center gap-2 rounded-full bg-[#1a2f28] px-4 py-3 text-sm font-bold"><input type="checkbox" checked={delegateForm.active} onChange={e => setDelegateForm({ ...delegateForm, active: e.target.checked })} className="h-4 w-4 accent-[#e7c35a]" /> نشط</label></div>
                </div>
                {delegateAdminMsg && <p role="status" className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-800">{delegateAdminMsg}</p>}
                {canManageDelegates ? <button type="button" onClick={saveDelegateRow} disabled={delegateAdminBusy} className="mt-3 w-full rounded-xl bg-[#e7c35a] px-4 py-3 font-black text-[#12221d] disabled:opacity-60">{delegateAdminBusy ? "جارٍ الحفظ…" : "حفظ المندوب"}</button> : <p className="mt-3 rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-center text-sm font-black text-red-800">ليس لديك صلاحية — تغيير المناديب للأدمن العام فقط.</p>}
              </div>
            </div>
          )}

          {adminTab === "programs" && hasDept("programs") && (
            <div className="p-4 sm:p-5">
              <div className="mb-3 flex flex-wrap gap-2">
                <div className="relative min-w-[220px] flex-1"><Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" /><input className="w-full rounded-full border border-slate-300 px-9 py-2.5 text-sm font-bold outline-none focus:border-[#084c35]" value={adminProgramSearch} onChange={e => setAdminProgramSearch(e.target.value)} placeholder="بحث باسم البرنامج / القسم" /></div>
                {canManagePrograms && <button type="button" onClick={() => { setProgramForm({ recordId: "", baseId: "", section: "فندق", name: "", baseBedPrice: "100", privateRoomPrice: "220", nightsDefault: "1", description: "", active: true, isFeatured: false, sortOrder: "0" }); setProgramMsg(""); }} className="flex items-center gap-1 rounded-full bg-[#084c35] px-4 py-2.5 text-sm font-black text-white"><Plus size={16} /> إضافة برنامج</button>}
              </div>
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full min-w-[760px] text-right text-sm">
                  <thead><tr className="bg-slate-50 text-xs text-slate-500"><th className="px-3 py-2.5 font-black">البرنامج</th><th className="px-3 py-2.5 font-black">القسم</th><th className="px-3 py-2.5 font-black">سعر سرير الرباعية</th><th className="px-3 py-2.5 font-black">ثلاثية ×1.30</th><th className="px-3 py-2.5 font-black">ثنائية ×1.50</th><th className="px-3 py-2.5 font-black">خماسية ×0.90</th><th className="px-3 py-2.5 font-black">غرفة خاصة</th><th className="px-3 py-2.5 font-black">الليالي</th><th className="px-3 py-2.5 font-black">مفضّل</th><th className="px-3 py-2.5 font-black">الترتيب</th><th className="px-3 py-2.5 font-black">الحالة</th><th className="px-3 py-2.5 font-black">إجراء</th></tr></thead>
                  <tbody>
                    {filteredAdminPrograms.map((p: any) => (
                      <tr key={p.id} className="border-t border-slate-100">
                        <td className="px-3 py-2.5 font-black [overflow-wrap:anywhere]">{p.name}<span className="block text-xs font-bold text-slate-400 [overflow-wrap:anywhere]">{p.description}</span></td>
                        <td className="px-3 py-2.5 font-bold">{p.section}</td>
                        <td className="px-3 py-2.5 font-black">{p.baseBedPrice} ريال</td>
                        <td className="px-3 py-2.5 font-bold">{Math.round(p.baseBedPrice * 1.30)} ريال</td>
                        <td className="px-3 py-2.5 font-bold">{Math.round(p.baseBedPrice * 1.50)} ريال</td>
                        <td className="px-3 py-2.5 font-bold">{Math.round(p.baseBedPrice * 0.90)} ريال</td>
                        <td className="px-3 py-2.5 font-black">{p.privateRoomPrice} ريال</td>
                        <td className="px-3 py-2.5 font-bold">{p.nightsDefault}</td>
                        <td className="px-3 py-2.5">{canManagePrograms ? <button type="button" onClick={() => toggleProgramFeatured(p)} className={`rounded-full px-3 py-1 text-xs font-black ${p.is_featured === true || Number(p.is_featured) === 1 ? "bg-[#fbf6e3] text-[#8a6a18]" : "bg-slate-200 text-slate-600"}`}>{p.is_featured === true || Number(p.is_featured) === 1 ? "⭐ مفضّل" : "غير مفضّل"}</button> : <span className="text-xs font-bold text-slate-500">{p.is_featured === true || Number(p.is_featured) === 1 ? "⭐" : "—"}</span>}</td>
                        <td className="px-3 py-2.5 font-black">{Number(p.sort_order ?? 0) || 0}</td>
                        <td className="px-3 py-2.5">{canManagePrograms ? <button type="button" onClick={() => toggleProgramActive(p)} className={`rounded-full px-3 py-1 text-xs font-black ${p.active ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"}`}>{p.active ? "مفعّل" : "متوقف"}</button> : <span className={`rounded-full px-3 py-1 text-xs font-black ${p.active ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"}`}>{p.active ? "مفعّل" : "متوقف"}</span>}</td>
                        <td className="px-3 py-2.5">{canManagePrograms ? <div className="flex flex-wrap items-center gap-1.5"><button type="button" onClick={() => editProgramRow(p)} className="flex items-center gap-1 rounded-full border border-slate-300 px-2.5 py-1.5 text-xs font-black"><Pencil size={12} /> تعديل الأسعار</button>{p.recordId ? <button type="button" onClick={() => void deleteProgramRow(p)} disabled={programBusy} className="flex items-center gap-1 rounded-full border border-red-300 bg-red-50 px-2.5 py-1.5 text-xs font-black text-red-700 disabled:opacity-60"><Trash2 size={12} /> حذف</button> : null}</div> : <span className="text-xs font-bold text-slate-500">عرض فقط</span>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div id="program-form" className="mt-4 rounded-2xl border-2 border-[#e7c35a] bg-[#12221d] p-4 text-white">
                <h3 className="mb-3 font-black text-[#e7c35a]">{programForm.baseId || programForm.recordId ? "تعديل برنامج" : "إضافة برنامج جديد"}</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div><label className="mb-1 block text-sm font-bold">اسم البرنامج</label><input className="gold-input" value={programForm.name} onChange={e => setProgramForm({ ...programForm, name: e.target.value })} placeholder="اسم البرنامج / الفندق" /></div>
                  <div><label className="mb-1 block text-sm font-bold">القسم</label><select className="gold-select" value={programForm.section} onChange={e => setProgramForm({ ...programForm, section: e.target.value })}><option>فندق</option><option>زيارة</option><option>عمرة</option><option>إنابة</option></select></div>
                  <div><label className="mb-1 block text-sm font-bold">السعر الأساسي للسرير الرباعي (ريال)</label><input className="gold-input" inputMode="numeric" value={programForm.baseBedPrice} onChange={e => setProgramForm({ ...programForm, baseBedPrice: e.target.value.replace(/[^\d]/g, "") })} placeholder="100" /></div>
                  <div><label className="mb-1 block text-sm font-bold">سعر الغرفة الخاصة (ريال)</label><input className="gold-input" inputMode="numeric" value={programForm.privateRoomPrice} onChange={e => setProgramForm({ ...programForm, privateRoomPrice: e.target.value.replace(/[^\d]/g, "") })} placeholder="220" /></div>
                  <div><label className="mb-1 block text-sm font-bold">عدد الليالي الافتراضي</label><input className="gold-input" inputMode="numeric" value={programForm.nightsDefault} onChange={e => setProgramForm({ ...programForm, nightsDefault: e.target.value.replace(/[^\d]/g, "") })} placeholder="1" /></div>
                  <div><label className="mb-1 block text-sm font-bold">الوصف</label><input className="gold-input" value={programForm.description} onChange={e => setProgramForm({ ...programForm, description: e.target.value })} placeholder="وصف مختصر للبرنامج" /></div>
                </div>
                <p className="mt-2 text-xs font-bold text-[#e7c35a]">المعاملات ثابتة: ثلاثية ×1.30 — ثنائية ×1.50 — خماسية ×0.90 من سعر الرباعية.</p>
                <div className="mt-2 grid gap-3 sm:grid-cols-2">
                  <label className="flex items-center gap-2 rounded-full bg-[#1a2f28] px-4 py-3 text-sm font-bold"><input type="checkbox" checked={programForm.isFeatured} onChange={e => setProgramForm({ ...programForm, isFeatured: e.target.checked })} className="h-4 w-4 accent-[#e7c35a]" /> ⭐ مختار ومفضل من الإدارة</label>
                  <div className="flex items-center gap-2"><label className="shrink-0 text-sm font-bold">ترتيب العرض</label><input className="gold-input" inputMode="numeric" value={programForm.sortOrder} onChange={e => setProgramForm({ ...programForm, sortOrder: e.target.value.replace(/[^\d]/g, "") })} placeholder="0" /></div>
                </div>
                <label className="mt-2 flex items-center gap-2 rounded-full bg-[#1a2f28] px-4 py-3 text-sm font-bold"><input type="checkbox" checked={programForm.active} onChange={e => setProgramForm({ ...programForm, active: e.target.checked })} className="h-4 w-4 accent-[#e7c35a]" /> برنامج مفعّل</label>
                {programMsg && <p role="status" className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-800">{programMsg}</p>}
                {canManagePrograms ? <button type="button" onClick={saveProgramRow} disabled={programBusy} className="mt-3 w-full rounded-xl bg-[#e7c35a] px-4 py-3 font-black text-[#12221d] disabled:opacity-60">{programBusy ? "جارٍ الحفظ…" : "حفظ البرنامج"}</button> : <p className="mt-3 rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-center text-sm font-black text-red-800">ليس لديك صلاحية — تغيير البرامج للأدمن العام فقط.</p>}
              </div>
            </div>
          )}

          {adminTab === "guests" && hasDept("guests") && (
            <div className="p-4 sm:p-5">
              <div className="mb-3 flex flex-wrap gap-2">
                <div className="relative min-w-[220px] flex-1"><Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" /><input className="w-full rounded-full border border-slate-300 px-9 py-2.5 text-sm font-bold outline-none focus:border-[#084c35]" value={adminGuestSearch} onChange={e => setAdminGuestSearch(e.target.value)} placeholder="بحث باسم الضيف / رقم الوثيقة" /></div>
              </div>
              {guestAdminMsg && <p role="status" className="mb-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-800">{guestAdminMsg}</p>}
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full min-w-[820px] text-right text-sm">
                  <thead><tr className="bg-slate-50 text-xs text-slate-500"><th className="px-3 py-2.5 font-black">الاسم</th><th className="px-3 py-2.5 font-black">نوع الوثيقة</th><th className="px-3 py-2.5 font-black">الرقم</th><th className="px-3 py-2.5 font-black">الجنسية</th><th className="px-3 py-2.5 font-black">الجوال</th><th className="px-3 py-2.5 font-black">تاريخ الميلاد</th><th className="px-3 py-2.5 font-black">حالة الوثائق</th><th className="px-3 py-2.5 font-black">إجراء</th></tr></thead>
                  <tbody>
                    {filteredAdminGuests.map((g: any) => { const v = g.value || {}; const complete = guestDocComplete(g); const status = String(v.docStatus || (complete ? "مكتملة" : "ناقصة")); return (
                      <tr key={g.id} className="border-t border-slate-100">
                        <td className="px-3 py-2.5 font-black [overflow-wrap:anywhere]">{v.name || "—"}</td>
                        <td className="px-3 py-2.5 font-bold">{v.docType || "—"}</td>
                        <td className="px-3 py-2.5 font-bold [overflow-wrap:anywhere]">{v.docNumber || "—"}</td>
                        <td className="px-3 py-2.5 font-bold [overflow-wrap:anywhere]">{v.nationality || "—"}</td>
                        <td dir="ltr" className="px-3 py-2.5 text-left font-bold [overflow-wrap:anywhere]">{v.phone || "—"}</td>
                        <td className="px-3 py-2.5 font-bold">{v.dobDay || "—"} / {v.dobMonth || "—"} / {v.dobYear || "—"}</td>
                        <td className="px-3 py-2.5"><span className={`rounded-full px-3 py-1 text-xs font-black ${status === "مكتملة" ? "bg-emerald-100 text-emerald-800" : status === "طلب تعديل" ? "bg-amber-100 text-amber-800" : "bg-red-100 text-red-700"}`}>{status}</span></td>
                        <td className="px-3 py-2.5">{canManageGuests ? <div className="flex flex-wrap gap-1"><button type="button" onClick={() => setGuestDocStatus(g, "مكتملة")} disabled={guestAdminBusy} className="rounded-full bg-[#22c55e] px-2.5 py-1.5 text-xs font-black text-white disabled:opacity-60">قبول الوثائق</button><button type="button" onClick={() => setGuestDocStatus(g, "طلب تعديل")} disabled={guestAdminBusy} className="rounded-full border border-amber-500 px-2.5 py-1.5 text-xs font-black text-amber-700 disabled:opacity-60">طلب تعديل</button></div> : <span className="text-xs font-bold text-slate-500">عرض فقط</span>}</td>
                      </tr>
                    ); })}
                    {filteredAdminGuests.length === 0 && <tr><td colSpan={8} className="px-3 py-4 text-center text-slate-500">لا توجد وثائق ضيوف بعد. الوثائق تظهر هنا بعد حفظها من نموذج الوثائق.</td></tr>}
                  </tbody>
                </table>
              </div>
              <p className="mt-3 text-xs font-bold text-slate-500">رفع صور الوثائق غير متاح بعد — تُعرض بيانات الوثيقة النصية فقط، وتُحفظ في قاعدة البيانات.</p>
            </div>
          )}

          {adminTab === "database" && hasDept("database") && (
            <div className="p-4 sm:p-5">
              <p className="mb-3 text-sm font-black text-slate-700">اسم البرنامج (عرض فقط): عمرة المقيم والزائر</p>
              {currentAdmin?.role === "accountant" ? <p className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-sm font-black text-amber-900">المحاسب يرى الأسعار وسجل تعديلات القيمة فقط — التصدير الكامل للأدمن العام فقط.</p> : (
              <div className="mb-4 flex flex-wrap gap-2">
                <button type="button" onClick={buildExport} className="flex items-center gap-1 rounded-full bg-[#084c35] px-4 py-2.5 text-sm font-black text-white"><Database size={16} /> تصدير قاعدة البيانات</button>
                <button type="button" onClick={copyExport} disabled={!exportJson} className="flex items-center gap-1 rounded-full border-2 border-[#084c35] px-4 py-2.5 text-sm font-black text-[#084c35] disabled:opacity-50"><ClipboardCopy size={16} /> نسخ JSON</button>
              </div>
              )}
              {exportMsg && <p role="status" className="mb-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-800">{exportMsg}</p>}
              {exportJson && <textarea ref={exportRef} readOnly value={exportJson} rows={10} className="mb-4 w-full rounded-xl border border-slate-300 bg-slate-50 p-3 text-left text-xs font-mono [overflow-wrap:anywhere]" dir="ltr" aria-label="تصدير قاعدة البيانات بصيغة JSON" />}
              <div className="grid gap-3 md:grid-cols-2">
                {(currentAdmin?.role === "accountant" ? TABLE_SCHEMAS.filter(t => ["bookings", "price_modifications", "booking_stages"].includes(t.name)) : TABLE_SCHEMAS).map((t, i) => (
                  <article key={t.name} className="rounded-2xl border border-slate-200 p-4">
                    <p className="mb-1 flex flex-wrap items-center gap-2 font-black"><span className="rounded-full bg-[#12221d] px-2.5 py-1 text-xs text-[#e7c35a]">{i + 1}</span> {t.label} <span dir="ltr" className="text-xs font-bold text-slate-400">{t.name}</span></p>
                    <p className="mb-2 text-sm leading-6 text-slate-600">{t.desc}</p>
                    <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs font-bold leading-6 text-slate-700 [overflow-wrap:anywhere]" dir="ltr">{t.fields}</p>
                  </article>
                ))}
              </div>
            </div>
          )}
          {adminTab === "permissions" && hasDept("permissions") && (
            <div className="p-4 sm:p-5">
              <div role="alert" className="mb-4 rounded-2xl border-2 border-red-500 bg-red-50 px-4 py-3 text-center text-base font-black text-red-800">تنبيه أمان: الأدمن العام فقط له صلاحية على كل الإدارات — أي تعديل على الصلاحيات يُسجّل في سجل العمليات</div>
              <div className="mb-3 flex flex-wrap gap-2">
                <div className="relative min-w-[220px] flex-1"><Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" /><input className="w-full rounded-full border border-slate-300 px-9 py-2.5 text-sm font-bold outline-none focus:border-[#084c35]" value={permSearch} onChange={e => setPermSearch(e.target.value)} placeholder="بحث باسم الشخص المخوّل / الجوال / الدور" /></div>
                <button type="button" onClick={() => { setPermForm({ recordId: "", name: "", phone: "", role: "viewer", code: "", allowedDepartments: [...ROLE_DEFAULT_DEPTS.viewer], active: true }); setPermMsg(""); }} className="flex items-center gap-1 rounded-full bg-[#084c35] px-4 py-2.5 text-sm font-black text-white"><Plus size={16} /> إضافة شخص مخوّل</button>
              </div>
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full min-w-[760px] text-right text-sm">
                  <thead><tr className="bg-slate-50 text-xs text-slate-500"><th className="px-3 py-2.5 font-black">الاسم</th><th className="px-3 py-2.5 font-black">الدور</th><th className="px-3 py-2.5 font-black">الإدارات المسموحة</th><th className="px-3 py-2.5 font-black">آخر دخول</th><th className="px-3 py-2.5 font-black">الحالة</th><th className="px-3 py-2.5 font-black">إجراءات</th></tr></thead>
                  <tbody>
                    {filteredAuthorized.map((r: any) => { const v = r.value || {}; const depts: string[] = Array.isArray(v.allowedDepartments) ? v.allowedDepartments : []; return (
                      <tr key={r.id} className="border-t border-slate-100">
                        <td className="px-3 py-2.5 font-black [overflow-wrap:anywhere]">{v.name || "—"}<span dir="ltr" className="block text-xs font-bold text-slate-400 [overflow-wrap:anywhere]">{v.phone || ""}</span></td>
                        <td className="px-3 py-2.5 font-bold [overflow-wrap:anywhere]">{ROLE_LABELS[(v.role || "viewer") as AdminRoleKey] || v.role}</td>
                        <td className="px-3 py-2.5 font-bold [overflow-wrap:anywhere]">{depts.length ? depts.map((d: string) => DEPT_LABELS[d as DeptKey] || d).join(" • ") : "—"}</td>
                        <td className="px-3 py-2.5 font-bold [overflow-wrap:anywhere]">{v.last_login ? new Date(v.last_login).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" }) : "—"}</td>
                        <td className="px-3 py-2.5"><span className={`rounded-full px-3 py-1 text-xs font-black ${v.active === false ? "bg-slate-200 text-slate-600" : "bg-emerald-100 text-emerald-800"}`}>{v.active === false ? "موقوف" : "نشط"}</span></td>
                        <td className="px-3 py-2.5"><div className="flex flex-wrap gap-1"><button type="button" onClick={() => startEditAuthorized(r)} className="flex items-center gap-1 rounded-full border border-slate-300 px-2.5 py-1.5 text-xs font-black"><Pencil size={12} /> تعديل صلاحيات</button><button type="button" onClick={() => toggleAuthorizedActive(r)} disabled={permBusy} className="rounded-full border border-red-300 px-2.5 py-1.5 text-xs font-black text-red-600 disabled:opacity-60">{v.active === false ? "تفعيل حساب" : "إيقاف حساب"}</button></div></td>
                      </tr>
                    ); })}
                    {filteredAuthorized.length === 0 && <tr><td colSpan={6} className="px-3 py-4 text-center text-slate-500">لا يوجد أشخاص مخوّلون مطابقون.</td></tr>}
                  </tbody>
                </table>
              </div>
              <div id="perm-form" className="mt-4 rounded-2xl border-2 border-[#e7c35a] bg-[#12221d] p-4 text-white">
                <h3 className="mb-3 font-black text-[#e7c35a]">{permForm.recordId ? "تعديل صلاحيات" : "إضافة شخص مخوّل"}</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div><label className="mb-1 block text-sm font-bold">الاسم</label><input className="gold-input" value={permForm.name} onChange={e => setPermForm({ ...permForm, name: e.target.value })} placeholder="اسم الشخص المخوّل" /></div>
                  <div><label className="mb-1 block text-sm font-bold">الجوال</label><input dir="ltr" className="gold-input text-left" value={permForm.phone} onChange={e => setPermForm({ ...permForm, phone: e.target.value })} placeholder="+9665XXXXXXXX" /></div>
                  <div><label className="mb-1 block text-sm font-bold">الدور</label><select className="gold-select" value={permForm.role} onChange={e => { const r = e.target.value as AdminRoleKey; setPermForm({ ...permForm, role: r, allowedDepartments: [...ROLE_DEFAULT_DEPTS[r]] }); }}>{(Object.keys(ROLE_LABELS) as AdminRoleKey[]).map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}</select></div>
                  <div><label className="mb-1 block text-sm font-bold">كود الدخول</label><input className="gold-input" value={permForm.code} onChange={e => setPermForm({ ...permForm, code: e.target.value })} placeholder="كود الدخول (تجريبي)" /></div>
                </div>
                <p className="mb-2 mt-3 text-sm font-bold">الإدارات المسموحة (تحديد متعدد)</p>
                <div className="flex flex-wrap gap-2">{(Object.keys(DEPT_LABELS) as DeptKey[]).map(d => <label key={d} className={`flex items-center gap-2 rounded-full border px-3 py-2 text-sm font-bold ${permForm.allowedDepartments.includes(d) ? "border-[#e7c35a] bg-[#e7c35a] text-[#12221d]" : "border-[#9e833b] bg-[#1a2f28] text-white"}`}><input type="checkbox" checked={permForm.allowedDepartments.includes(d)} onChange={() => togglePermDept(d)} className="h-4 w-4 accent-[#e7c35a]" />{DEPT_LABELS[d]}</label>)}</div>
                <label className="mt-3 flex items-center gap-2 rounded-full bg-[#1a2f28] px-4 py-3 text-sm font-bold"><input type="checkbox" checked={permForm.active} onChange={e => setPermForm({ ...permForm, active: e.target.checked })} className="h-4 w-4 accent-[#e7c35a]" /> حساب نشط</label>
                {permMsg && <p role="status" className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-800">{permMsg}</p>}
                <button type="button" onClick={saveAuthorizedPerson} disabled={permBusy} className="mt-3 w-full rounded-xl bg-[#e7c35a] px-4 py-3 font-black text-[#12221d] disabled:opacity-60">{permBusy ? "جارٍ الحفظ…" : "حفظ الشخص المخوّل"}</button>
              </div>
              <div className="mt-4 rounded-2xl border border-slate-200 p-4">
                <h3 className="mb-2 font-black">سجل العمليات — مين سوّى إيش وفي أي إدارة ومتى</h3>
                {permissionsLog.length === 0 ? <p className="text-sm text-slate-500">لا توجد عمليات مسجلة بعد.</p> : (
                  <ul className="grid gap-2">
                    {[...permissionsLog].reverse().slice(0, 30).map((r: any) => <li key={r.id} className="rounded-xl bg-slate-50 px-3 py-2 text-sm font-bold [overflow-wrap:anywhere]"><span className="text-xs text-slate-500">{r.value?.created_at ? new Date(r.value.created_at).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" }) : "—"}</span> — {r.value?.admin_name || "—"} ({ROLE_LABELS[(r.value?.admin_role || "viewer") as AdminRoleKey] || r.value?.admin_role || "—"}) — {r.value?.action || "—"} — {r.value?.department || "—"}{r.value?.booking_id ? ` — حجز: ${String(r.value.booking_id).slice(0, 12)}` : ""}</li>)}
                  </ul>
                )}
              </div>
            </div>
          )}
          {adminTab === "social" && hasDept("social") && (
            <div className="p-4 sm:p-5">
              <h3 className="mb-1 text-base font-black">روابط الشبكات الاجتماعية</h3>
              <p className="mb-3 text-sm font-bold text-slate-600">عدّل أي رابط وسيتحدث في الفوتر وصفحة «تواصل معنا» تلقائياً.</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {socialItems.map(it => (
                  <div key={it.key}><label className="mb-1 block text-sm font-bold">{it.label}</label><input dir="ltr" className="w-full rounded-full border border-slate-300 px-4 py-2.5 text-left text-sm font-bold outline-none" value={socialEdits[it.key] || ""} onChange={e => setSocialEdits({ ...socialEdits, [it.key]: e.target.value })} placeholder={DEFAULT_SOCIAL_LINKS[it.key]} /></div>
                ))}
              </div>
              {socialMsg && <p role="status" className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-800">{socialMsg}</p>}
              {isSuperAdmin ? <button type="button" onClick={saveSocialLinks} disabled={socialBusy} className="mt-3 w-full rounded-xl bg-[#e7c35a] px-4 py-3 font-black text-[#12221d] disabled:opacity-60">{socialBusy ? "جارٍ الحفظ…" : "حفظ روابط الشبكات الاجتماعية"}</button> : <p className="mt-3 rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-center text-sm font-black text-red-800">ليس لديك صلاحية — تعديل الروابط للأدمن العام فقط.</p>}
              <div className="mt-4 flex flex-wrap gap-2">{socialItems.map(it => <a key={it.key} href={socialLinks[it.key] || DEFAULT_SOCIAL_LINKS[it.key]} target="_blank" rel="noopener" className="rounded-full border border-slate-300 px-3 py-1.5 text-xs font-black">{it.label}</a>)}</div>
            </div>
          )}
          {adminTab === "offers" && hasDept("offers") && (
            <div className="p-4 sm:p-5">
              <h3 className="mb-1 text-base font-black">عروض الشركاء — بانتظار المراجعة</h3>
              <p className="mb-3 text-sm font-bold text-slate-600">إضافة العرض لا تعني النشر مباشرة — الإدارة تراجع وتوافق أولاً.</p>
              {offerAdminMsg && <p role="status" className="mb-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-800">{offerAdminMsg}</p>}
              {partnerOffers.length === 0 ? <p className="text-sm text-slate-500">لا توجد عروض مرسلة بعد.</p> : (
                <ul className="grid gap-3">
                  {[...partnerOffers].reverse().map((r: any) => (
                    <li key={r.id} className="rounded-2xl border border-slate-200 p-4 text-sm">
                      <p className="font-black [overflow-wrap:anywhere]">{r.value?.hotelName || "—"} — {r.value?.offerType || "—"} — {r.value?.city || "—"}</p>
                      <p className="mt-1 font-bold text-slate-600 [overflow-wrap:anywhere]">صاحب العرض: {r.value?.ownerName || "—"} • الجوال: <span dir="ltr">{r.value?.phone || "—"}</span> • سعر السرير: {r.value?.bedPrice ?? "—"} ريال • سعر الغرفة: {r.value?.roomPrice ?? "—"} ريال</p>
                      <p className="mt-1 font-bold leading-6 text-slate-700 [overflow-wrap:anywhere]">الوصف: {r.value?.description || "—"}{r.value?.notes ? ` • ملاحظات: ${r.value.notes}` : ""}</p>
                      <p className="mt-1 text-xs font-black text-slate-500">الحالة: {r.value?.status === "approved" ? "تمت الموافقة" : r.value?.status === "rejected" ? "مرفوض" : "بانتظار المراجعة"}</p>
                      {isSuperAdmin && <div className="mt-2 flex flex-wrap gap-2"><button type="button" onClick={() => updatePartnerOfferStatus(r, "approved")} className="rounded-full bg-[#22c55e] px-3 py-1.5 text-xs font-black text-white">موافقة</button><button type="button" onClick={() => updatePartnerOfferStatus(r, "rejected")} className="rounded-full bg-red-600 px-3 py-1.5 text-xs font-black text-white">رفض</button></div>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>

        <section aria-label="تقييمات المناديب" className="mb-8 rounded-2xl bg-white p-5 shadow-sm">
          <h2 className="mb-3 text-xl font-black">تقييمات المناديب</h2>
          {allRatings.length === 0 ? <p className="text-sm text-slate-500">لا توجد تقييمات بعد.</p> : (
            <ul className="grid gap-3 md:grid-cols-2">
              {allRatings.map((r: any) => (
                <li key={`${r.kind}-${r.id}`} className="rounded-xl border border-slate-200 p-3 text-sm">
                  <p className="font-black [overflow-wrap:anywhere]">{r.targetRole}: {r.targetName} — {r.service}</p>
                  <p className="my-1 text-2xl" aria-label={`${r.stars} من 5`}><span className="text-amber-500">{"★".repeat(Number(r.stars || 0))}</span><span className="text-slate-300">{"★".repeat(5 - Number(r.stars || 0))}</span> <span className="text-sm font-black text-slate-800">{r.stars} / 5</span></p>
                  <p className="font-bold leading-6 [overflow-wrap:anywhere]">الملاحظة: {r.note || "—"}</p>
                  <p className="mt-1 text-xs text-slate-500">وقت التقييم: {r.at ? new Date(r.at).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" }) : "—"} • الضيف: {r.guest || "—"} • {r.offer || ""}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* الطلبات المحفوظة */}
        <section className="mb-8 rounded-2xl bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2"><CreditCard size={20} className="text-[#084c35]" /><h2 className="text-xl font-black">{t.saved}</h2></div>
          {loadError && <p className="mb-2 text-sm text-amber-700">{loadError}</p>}
          {saved.length === 0 && proxySaved.length === 0 ? <p className="text-sm text-slate-500">لا توجد طلبات محفوظة بعد.</p> : (
            <div className="grid gap-3 md:grid-cols-2">
              {saved.map((r: any) => <div key={r.id} className="rounded-xl border border-slate-200 p-3 text-sm"><strong className="[overflow-wrap:anywhere]">{r.value?.firstName || "حجز"} • {r.value?.service}</strong>{r.value?.bookingMethod ? <p className="text-slate-500">{r.value.bookingMethod}</p> : null}{r.value?.offerTitle ? <p className="text-slate-500 [overflow-wrap:anywhere]">{r.value.offerTitle}</p> : null}<p className="text-slate-500">الدخول {r.value?.checkInGreg || r.value?.checkIn} • {r.value?.nights} ليالٍ • {r.value?.total} ريال{r.value?.bookingStatus === "pending_guest" ? " • بانتظار موافقة الضيف" : r.value?.bookingStatus === "pending_hotel" ? " • بانتظار مندوب الفندق" : r.value?.bookingStatus === "pending_final" ? " • بانتظار تأكيد الإدارة والمندوب" : r.value?.bookingStatus === "hotel_accepted" ? " • تم قبول التسكين — مؤكد نهائياً" : r.value?.bookingStatus === "hotel_rejected_pending_admin" ? " • رفض المندوب — بانتظار الإدارة" : r.value?.bookingStatus === "docs_received" ? " • تم استلام الوثائق — بانتظار المراجعة الأخيرة" : r.value?.bookingStatus === "approved" ? " • تمت الموافقة" : r.value?.bookingStatus === "rejected_pending_admin" ? " • رفض الضيف — بانتظار الإدارة" : " • بانتظار مراجعة الإدارة"}</p><button type="button" onClick={() => { setActiveBookingId(r.id); document.getElementById("booking")?.scrollIntoView({ behavior: "smooth" }); }} className="mt-2 rounded-full border border-[#084c35] px-3 py-1.5 text-xs font-black text-[#084c35]">{activeBookingId === r.id ? "الحجز المعروض حالياً" : "عرض الحالة وإدارتها"}</button></div>)}
              {proxySaved.map((r: any) => <div key={r.id} className="rounded-xl border border-purple-200 bg-purple-50 p-3 text-sm"><strong className="[overflow-wrap:anywhere]">عمرة بالإنابة عن {r.value?.deceased}</strong><p className="text-slate-500">المؤدي: {r.value?.performer} • {r.value?.pkg} • {r.value?.execDate}</p>{r.value?.delegateRating?.status === "submitted" ? <p className="mt-1 font-bold text-amber-700 [overflow-wrap:anywhere]">تقييم منفذ العمرة: {"★".repeat(Number(r.value.delegateRating.stars || 0))} {r.value.delegateRating.stars} / 5 • {r.value.delegateRating.note || "—"}</p> : null}<button type="button" onClick={() => { setActiveProxyId(r.id); setProxyRatingStars(0); setProxyRatingNote(""); setProxyRatingMsg(""); window.setTimeout(() => document.getElementById("proxy-rating")?.scrollIntoView({ behavior: "smooth" }), 80); }} className="mt-2 rounded-full border border-purple-700 px-3 py-1.5 text-xs font-black text-purple-800">{activeProxyId === r.id ? "نموذج التقييم مفتوح أدناه" : "تقييم منفذ العمرة"}</button></div>)}
            </div>
          )}
          <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500"><ShieldCheck size={14} /> الطلبات هنا مشتركة لكل من يفتح الرابط.</p>
        </section>

        {(() => {
          const rec: any = proxySaved.find((r: any) => r.id === activeProxyId);
          if (!rec) return null;
          const pr: any = rec.value?.delegateRating || null;
          const submitted = pr?.status === "submitted";
          const proxySkipped = pr?.status === "skipped";
          return (
            <section id="proxy-rating" aria-label="تقييم منفذ العمرة" className="mb-8 overflow-hidden rounded-2xl border-2 border-amber-500 bg-white text-slate-800 shadow-sm">
              <div className="bg-amber-500 px-5 py-4 text-center"><h2 className="text-xl font-black text-white">قيّم منفذ العمرة: {rec.value?.performer || "—"}</h2><p className="mt-1 text-sm font-black text-amber-100">عمرة بالإنابة عن {rec.value?.deceased || "—"}</p></div>
              <div className="p-5">
                {proxySkipped ? <p className="mb-3 rounded-xl bg-amber-50 px-3 py-2.5 text-sm font-black text-amber-900">لا مشكلة — تم إغلاق التقييم، وشكراً لك — توقف التكرار نهائياً</p> : Number(pr?.sentCount || 0) >= 3 && !submitted ? <p className="mb-3 rounded-xl bg-amber-50 px-3 py-2.5 text-sm font-black text-amber-900">تم إرسال رابط التقييم 3 مرات — توقف الإرسال التلقائي لأن التقييم اختياري</p> : <p className="mb-3 rounded-xl bg-amber-50 px-3 py-2.5 text-sm font-black text-amber-900">إرسال {Number(pr?.sentCount || 0)} من 3 — الإرسال التالي بعد 5 ساعات{submitted ? " — توقف التكرار: تم الرد" : ""}</p>}
                <p className="mb-3 text-sm font-bold text-slate-600">التقييم: اختياري — لا يؤثر على إغلاق الحجز</p>
                {proxySkipped ? (
                  <div>
                    <p role="status" className="mb-3 rounded-xl bg-emerald-50 px-3 py-2.5 text-base font-black text-emerald-900">لا مشكلة — تم إغلاق التقييم، وشكراً لك</p>
                    <p className="text-sm font-bold leading-7">توقف التكرار نهائياً — لم يُحفظ أي تقييم</p>
                  </div>
                ) : submitted ? (
                  <div>
                    <p role="status" className="mb-3 rounded-xl bg-emerald-50 px-3 py-2.5 text-base font-black text-emerald-900">شكراً لتقييمك — تم إرسال تقييمك لمنفذ العمرة</p>
                    <p className="mb-2 text-3xl"><span className="text-amber-500">{"★".repeat(Number(pr.stars || 0))}</span><span className="text-slate-300">{"★".repeat(5 - Number(pr.stars || 0))}</span> <span className="text-base font-black">{pr.stars} / 5 — {ratingLabels[Number(pr.stars || 0)] || ""}</span></p>
                    <p className="mb-2 text-sm font-bold [overflow-wrap:anywhere]">الملاحظة: {pr.note || "—"}</p>
                    <p className="text-sm font-bold text-slate-500">وقت التقييم: {pr.submittedAt ? new Date(pr.submittedAt).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" }) : "—"}</p>
                  </div>
                ) : (
                  <div>
                    <div className="mb-2 flex items-center gap-1" role="radiogroup" aria-label="التقييم بالنجوم">
                      {[1, 2, 3, 4, 5].map(n => <button key={n} type="button" onClick={() => setProxyRatingStars(n)} aria-label={`${n} نجوم — ${ratingLabels[n]}`} aria-pressed={proxyRatingStars === n} className={`text-4xl leading-none ${n <= proxyRatingStars ? "text-amber-500" : "text-slate-300"}`}>★</button>)}
                      <span className="mr-2 text-sm font-black">{proxyRatingStars ? `${proxyRatingStars} / 5 — ${ratingLabels[proxyRatingStars]}` : "اختر من 1 إلى 5"}</span>
                    </div>
                    <p className="mb-3 text-xs font-bold text-slate-500">1 = سيئ جداً • 2 = سيئ • 3 = مقبول • 4 = جيد • 5 = ممتاز</p>
                    <label className="mb-1 block text-sm font-bold">ملاحظة (اختياري — 100 حرف كحد أقصى)</label>
                    <textarea className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold outline-none" rows={3} maxLength={100} value={proxyRatingNote} onChange={e => setProxyRatingNote(e.target.value.slice(0, 100))} placeholder="اكتب ملاحظتك هنا" />
                    <p className="mt-1 text-left text-xs font-black text-slate-500">{proxyRatingNote.length} / 100 حرف</p>
                    {proxyRatingMsg && <p role="status" className="mt-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-800">{proxyRatingMsg}</p>}
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      <button type="button" onClick={submitProxyRating} disabled={proxyRatingBusy || !proxyRatingStars} className="w-full rounded-xl bg-amber-500 px-4 py-3.5 text-base font-black text-white disabled:opacity-60">{proxyRatingBusy ? "جارٍ الإرسال…" : "إرسال التقييم"}</button>
                      <button type="button" onClick={skipProxyRating} disabled={proxyRatingBusy} className="w-full rounded-xl border-2 border-slate-400 bg-white px-4 py-3.5 text-base font-black text-slate-700 disabled:opacity-60">{proxyRatingBusy ? "جارٍ الحفظ…" : "تخطي التقييم"}</button>
                    </div>
                    <p className="mt-2 text-center text-xs font-bold text-slate-500">التقييم اختياري — لا يؤثر على إغلاق الحجز</p>
                    <button type="button" onClick={() => sendProxyRatingLink(true)} disabled={proxyRatingBusy} className="mt-2 w-full rounded-xl bg-[#22c55e] px-4 py-3 text-base font-black text-white disabled:opacity-60">إرسال رابط التقييم عبر واتساب</button>
                  </div>
                )}
              </div>
            </section>
          );
        })()}

        <section className="mb-6 grid gap-3 text-center sm:grid-cols-3">
          {[["حجز واضح", "سعر تقديري قبل التأكيد، بدون خطوات معقدة."], ["تواصل مباشر", "تأكيدك يصل عبر واتساب، ونجيب على استفسارك."], ["خيارات دفع مرنة", "نقداً، شبكة، إلكتروني، تحويل، تقسيط، أو مؤجل."]].map(([h, p]) => <div key={h} className="rounded-2xl bg-white p-4 shadow-sm"><h3 className="font-black">{h}</h3><p className="text-sm text-slate-500">{p}</p></div>)}
        </section>
        </div>
      </main>

      <footer className="bg-[#12221d] text-white">
        <div className="mx-auto grid max-w-[1160px] gap-6 px-4 py-8 sm:px-6 md:grid-cols-3">
          <div>
            <p className="mb-2 text-lg font-black text-[#e7c35a]">عمرة المقيم والزائر</p>
            <p className="text-sm font-bold leading-7 text-[#cbd5e1]">حجوزات فنادق وعمائر في مكة والمدينة، وزيارة المدينة، وعروض العمرة من المدينة، والعمرة بالإنابة.</p>
          </div>
          <nav aria-label="صفحات الموقع" className="grid gap-1 text-sm font-bold">
            <button type="button" onClick={() => openStaticPage("home")} className="w-fit rounded-lg px-2 py-1 text-right hover:text-[#e7c35a]">الرئيسية</button>
            <button type="button" onClick={() => openStaticPage("about")} className="w-fit rounded-lg px-2 py-1 text-right hover:text-[#e7c35a]">من نحن</button>
            <button type="button" onClick={() => openStaticPage("policy")} className="w-fit rounded-lg px-2 py-1 text-right hover:text-[#e7c35a]">سياسة الموقع</button>
            <button type="button" onClick={() => openStaticPage("add-offer")} className="w-fit rounded-lg px-2 py-1 text-right hover:text-[#e7c35a]">أضف عرضك معنا</button>
            <button type="button" onClick={() => openStaticPage("contact")} className="w-fit rounded-lg px-2 py-1 text-right hover:text-[#e7c35a]">تواصل معنا</button>
          </nav>
          <div>
            <h2 className="mb-3 text-base font-black text-[#e7c35a]">الشبكات الاجتماعية</h2>
            <div className="flex flex-wrap gap-2">{socialItems.map(it => <a key={it.key} href={socialLinks[it.key] || DEFAULT_SOCIAL_LINKS[it.key]} target="_blank" rel="noopener" className="rounded-full border border-[#9e833b] px-3 py-1.5 text-xs font-black hover:bg-[#e7c35a] hover:text-[#12221d]">{it.label}</a>)}</div>
            <a href="https://wa.me/966535886495" target="_blank" rel="noopener" className="mt-3 inline-block rounded-full bg-[#22c55e] px-4 py-2 text-sm font-black text-white">واتساب للتواصل: 0535886495</a>
          </div>
        </div>
      </footer>

      <div className="fixed inset-x-0 bottom-0 z-50 border-t border-emerald-400 bg-[#22c55e] text-white">
        <div className="mx-auto flex max-w-[1160px] flex-wrap items-center justify-center gap-2 px-4 py-3 text-center">
          <a href="https://wa.me/966535886495" target="_blank" rel="noopener" className="flex items-center gap-2 rounded-full bg-white px-4 py-2 font-black text-emerald-700"><Phone size={18} /><span>واتساب للتواصل: <span dir="ltr">0535886495</span></span></a>
          <span className="hidden text-sm sm:inline">نسعد بخدمتك في أي وقت</span>
        </div>
      </div>
    </div>
  );
}
