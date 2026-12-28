import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "./icons";

type GlassSelectProps<T extends string> = {
  id?: string;
  value: T;
  onChange: (value: T) => void;
  options: { id: T; label: string; meta?: string }[];
  className?: string;
  ariaLabel: string;
};

export function GlassSelect<T extends string>({ id, value, onChange, options, className = "", ariaLabel }: GlassSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const listId = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const current = options.find(option => option.id === value) ?? options[0];

  useLayoutEffect(() => {
    const list = menu.current;
    const button = trigger.current;
    if (!open || !list || !button) return;
    const viewport = button.closest(".unlock-dialog, .screen-content");
    const place = () => {
      const bounds = viewport?.getBoundingClientRect();
      const anchor = button.getBoundingClientRect();
      const above = anchor.top - (bounds?.top ?? 0) - 12;
      const below = (bounds?.bottom ?? innerHeight) - anchor.bottom - 12;
      const up = below < Math.min(list.scrollHeight + 2, 300) && above > below;
      list.dataset.side = up ? "above" : "below";
      list.style.maxHeight = `${Math.min(300, Math.max(0, up ? above : below))}px`;
    };
    place();
    const active = list.querySelector<HTMLButtonElement>('[aria-selected="true"]');
    if (active) {
      active.focus({ preventScroll: true });
      list.scrollTop = Math.max(0, active.offsetTop + active.offsetHeight - list.clientHeight + 6);
    }
    viewport?.addEventListener("scroll", place);
    window.addEventListener("resize", place);
    return () => {
      viewport?.removeEventListener("scroll", place);
      window.removeEventListener("resize", place);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open]);

  const close = () => {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  };
  function handleKey(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Tab" && open) { close(); return; }
    if (event.key === "Escape" && open) { event.preventDefault(); close(); return; }
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    if (!open) { setOpen(true); return; }
    if (!menu.current) return;
    const items = Array.from(menu.current.querySelectorAll("button"));
    const index = items.indexOf(document.activeElement as HTMLButtonElement);
    const next = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1
      : index + (event.key === "ArrowDown" ? 1 : -1);
    items[(next + items.length) % items.length]?.focus();
  }

  return <div className={`glass-select ${className}`.trim()} ref={root} onKeyDown={handleKey}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
    <button ref={trigger} id={id} type="button" className="select-control" aria-label={`${ariaLabel}: ${current?.label}`}
      aria-haspopup="listbox" aria-controls={open ? listId : undefined} aria-expanded={open} onClick={() => setOpen(isOpen => !isOpen)}>
      <span>{current?.label}</span><ChevronDown size={14} />
    </button>
    {open && <div ref={menu} id={listId} className="glass-menu" role="listbox" aria-label={ariaLabel}>
      {options.map(option => <button type="button" role="option" tabIndex={-1} aria-selected={option.id === value}
        key={option.id} className={option.id === value ? "selected" : ""} onClick={() => { onChange(option.id); close(); }}>
        <span>{option.label}</span>
        {option.id === value ? <Check size={16} /> : option.meta ? <small>{option.meta}</small> : null}
      </button>)}
    </div>}
  </div>;
}
