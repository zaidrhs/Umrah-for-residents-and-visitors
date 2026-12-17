import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Check, ChevronDown, Globe } from "lucide-react";

/* ---------- قائمة اختيار اللغة ----------
   بديل عن <select> الأصلي: زر بشكل الحبة نفسها في الترويسة، ولوحة بيضاء
   بزوايا التصميم وظل ناعم، والأخضر للغة الحالية مع علامة صح، والذهبي/الكريمي
   للتمرير والتنشيط. تُغلق بالنقر خارجها أو Escape أو بعد الاختيار، وتُفتح
   وتُدار بلوحة المفاتيح (Enter/Space للفتح، الأسهم للتنقل، Enter للاختيار). */

type Option = { code: string; name: string };

type Props = {
  value: string;
  options: Option[];
  label: string;
  onChange: (code: string) => void;
};

export default function LangMenu({ value, options, label, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const current = options.find((o) => o.code === value) ?? options[0];

  /* إغلاق بالنقر خارج القائمة (أو باللمس على الجوال) */
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
    };
  }, [open]);

  /* إبقاء العنصر النشط مرئيًا داخل اللوحة القابلة للتمرير */
  useEffect(() => {
    if (!open) return;
    const el = listRef.current?.querySelector<HTMLElement>(`[data-idx="${active}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  function openAtCurrent() {
    const i = options.findIndex((o) => o.code === value);
    setActive(i < 0 ? 0 : i);
    setOpen(true);
  }

  function choose(i: number) {
    const opt = options[i];
    if (!opt) return;
    if (opt.code !== value) onChange(opt.code);
    setActive(i);
    setOpen(false);
    triggerRef.current?.focus();
  }

  function onTriggerKey(e: KeyboardEvent<HTMLButtonElement>) {
    if (e.key === "Escape") {
      if (open) {
        e.preventDefault();
        setOpen(false);
      }
      return;
    }
    if (e.key === "Tab") {
      setOpen(false);
      return;
    }
    if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") {
      e.preventDefault();
      if (!open) openAtCurrent();
      else choose(active);
      return;
    }
    if (e.key === "ArrowDown" || e.key === "Down") {
      e.preventDefault();
      if (!open) openAtCurrent();
      else setActive((i) => Math.min(options.length - 1, i + 1));
      return;
    }
    if (e.key === "ArrowUp" || e.key === "Up") {
      e.preventDefault();
      if (!open) openAtCurrent();
      else setActive((i) => Math.max(0, i - 1));
      return;
    }
    if (e.key === "Home" && open) {
      e.preventDefault();
      setActive(0);
    }
    if (e.key === "End" && open) {
      e.preventDefault();
      setActive(options.length - 1);
    }
  }

  return (
    <div ref={wrapRef} className="relative shrink-0">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls="lang-list"
        aria-activedescendant={open ? `lang-opt-${options[active]?.code}` : undefined}
        aria-label={label}
        onClick={() => (open ? setOpen(false) : openAtCurrent())}
        onKeyDown={onTriggerKey}
        className="flex min-h-12 w-[96px] items-center justify-between gap-1 rounded-full bg-[var(--card)] px-2 text-[var(--dark)] shadow active:opacity-85 min-[360px]:w-[112px] sm:w-[220px] sm:gap-2 sm:px-3"
      >
        <Globe size={22} className="hidden shrink-0 text-[var(--green)] sm:block" aria-hidden />
        <span className="min-w-0 flex-1 truncate text-start text-[15px] font-extrabold leading-tight sm:text-base">
          {current?.name}
        </span>
        <ChevronDown
          size={14}
          className={`shrink-0 text-[var(--green)] transition ${open ? "rotate-180" : ""}`}
          aria-hidden
        />
      </button>

      {open && (
        <ul
          ref={listRef}
          id="lang-list"
          role="listbox"
          aria-label={label}
          className="absolute end-0 top-full z-50 mt-2 max-h-[60vh] w-[210px] max-w-[calc(100vw-1rem)] overflow-y-auto rounded-2xl border border-[var(--line)] bg-white p-1 shadow-xl"
        >
          {options.map((o, i) => {
            const selected = o.code === value;
            const hot = i === active;
            return (
              <li
                key={o.code}
                id={`lang-opt-${o.code}`}
                data-idx={i}
                role="option"
                aria-selected={selected}
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(i)}
                className={`flex min-h-12 cursor-pointer items-center justify-between gap-2 rounded-xl px-3 ${
                  hot ? "bg-[var(--gold-soft)]" : "bg-transparent"
                } ${selected ? "font-extrabold text-[var(--green)]" : "font-bold text-[var(--text)]"}`}
              >
                <span className="min-w-0 truncate text-[16px] leading-tight">{o.name}</span>
                {selected && <Check size={18} className="shrink-0 text-[var(--green)]" aria-hidden />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
