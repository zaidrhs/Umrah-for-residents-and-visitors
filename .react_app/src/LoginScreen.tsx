import { useState, type FormEvent } from "react";
import { ArrowRight, Eye, EyeOff, Lock, Mail, MessageCircle, MoonStar, ShieldCheck } from "lucide-react";

/* ---------- شاشة دخول الإدارة داخل التصميم الجديد ----------
   نفس هوية صفحة الزائر: ترويسة خضراء 72px، خلفية كريمية، ذهبي للتمييز،
   حقول 16px ومساحات لمس 48px. لا تحتوي أي شيء من الواجهة القديمة. */

type Props = {
  busy: boolean;
  message: string;
  onBack: () => void;
  onSubmit: (email: string, password: string) => void;
};

export default function LoginScreen({ busy, message, onBack, onSubmit }: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [touched, setTouched] = useState(false);

  const empty = !email.trim() || !password.trim();

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (empty || busy) return;
    onSubmit(email.trim(), password);
  }

  return (
    <div
      dir="rtl"
      lang="ar"
      className="flex min-h-screen flex-col overflow-x-clip bg-[var(--surface)] text-[var(--text)]"
      style={{ boxSizing: "border-box", paddingTop: "var(--safe-area-inset-top)" }}
    >
      <header
        data-safe-area-sticky-top=""
        className="sticky top-0 z-30 bg-[var(--green)] text-white shadow-md"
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
                عمرة <span className="text-[var(--gold)]">المقيم والزائر</span>
              </span>
              <span className="mt-0.5 hidden max-w-full truncate text-[9px] font-bold leading-[1.2] text-white/80 min-[412px]:block sm:text-xs">
                خدمة موثوقة لضيوف الرحمن
              </span>
            </span>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="flex min-h-12 shrink-0 items-center gap-1.5 rounded-full border-2 border-white/30 px-3 text-[13px] font-extrabold text-white active:opacity-85 sm:px-4 sm:text-base"
          >
            <ArrowRight size={18} aria-hidden />
            رجوع للموقع
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-md flex-1 px-3 py-6 sm:px-4 sm:py-10">
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5 shadow-sm sm:p-7">
          <div className="mb-4 flex items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--gold-soft)] text-[var(--green)]">
              <ShieldCheck size={24} aria-hidden />
            </span>
            <div className="min-w-0">
              <h1 className="text-xl font-extrabold leading-tight text-[var(--green)] sm:text-2xl">لوحة الإدارة</h1>
              <p className="mt-0.5 text-[13px] font-bold text-[var(--muted)]">دخول الإدارة والمندوبين فقط</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} noValidate>
            <label htmlFor="admin-email" className="mb-1 block text-sm font-extrabold text-[var(--text)]">
              البريد الإلكتروني
            </label>
            <div className="mb-3 flex min-h-12 items-center gap-2 rounded-xl border border-[var(--line)] bg-white px-3 focus-within:border-[var(--gold)] focus-within:ring-4 focus-within:ring-[rgba(231,195,90,.22)]">
              <Mail size={18} className="shrink-0 text-[var(--muted)]" aria-hidden />
              <input
                id="admin-email"
                name="email"
                type="email"
                dir="ltr"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full bg-transparent py-2 text-start font-bold text-[var(--text)] outline-none"
                style={{ fontSize: "16px" }}
              />
            </div>

            <label htmlFor="admin-password" className="mb-1 block text-sm font-extrabold text-[var(--text)]">
              كلمة المرور
            </label>
            <div className="mb-4 flex min-h-12 items-center gap-2 rounded-xl border border-[var(--line)] bg-white px-3 focus-within:border-[var(--gold)] focus-within:ring-4 focus-within:ring-[rgba(231,195,90,.22)]">
              <Lock size={18} className="shrink-0 text-[var(--muted)]" aria-hidden />
              <input
                id="admin-password"
                name="password"
                type={show ? "text" : "password"}
                dir="ltr"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-transparent py-2 text-start font-bold text-[var(--text)] outline-none"
                style={{ fontSize: "16px" }}
              />
              <button
                type="button"
                onClick={() => setShow((s) => !s)}
                aria-label={show ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[var(--muted)] active:opacity-70"
              >
                {show ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
              </button>
            </div>

            {touched && empty && (
              <p role="alert" className="mb-3 rounded-xl bg-[var(--danger-soft)] px-3 py-2.5 text-sm font-bold text-[var(--danger)]">
                أدخل البريد الإلكتروني وكلمة المرور.
              </p>
            )}
            {message && (
              <p
                role="alert"
                className="mb-3 rounded-xl border border-[rgba(220,38,38,.25)] bg-[var(--danger-soft)] px-3 py-2.5 text-sm font-bold leading-relaxed text-[var(--danger)] [overflow-wrap:anywhere]"
              >
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="flex min-h-12 w-full items-center justify-center rounded-xl bg-[var(--green)] px-4 text-base font-extrabold text-white shadow-sm active:opacity-85 disabled:opacity-60"
            >
              {busy ? "جارٍ الدخول…" : "دخول"}
            </button>
          </form>

          <div className="mt-4 border-t border-[var(--line)] pt-3">
            <button
              type="button"
              onClick={onBack}
              className="flex min-h-12 w-full items-center justify-center gap-1.5 rounded-xl text-sm font-extrabold text-[var(--green)] active:opacity-70"
            >
              <ArrowRight size={16} aria-hidden />
              العودة إلى صفحة الحجز
            </button>
          </div>
        </div>

        <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-[13px] font-bold text-[var(--muted)]">
          <MessageCircle size={16} className="text-[var(--whatsapp)]" aria-hidden />
          للاستفسار: <span dir="ltr">0535886495</span>
        </p>
      </main>

      <footer className="bg-[var(--dark)] py-4 text-center text-white">
        <p className="text-sm font-extrabold">
          عمرة <span className="text-[var(--gold)]">المقيم والزائر</span>
        </p>
        <p className="mt-0.5 text-[11px] font-bold text-white/70">خدمة موثوقة لضيوف الرحمن</p>
      </footer>
    </div>
  );
}
