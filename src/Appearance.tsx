import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Check, ChevronDown, Moon, Sun, Monitor } from "./icons";

const preferenceKey = "grace-results:theme";
const choices = {
  light: { label: "Light", icon: Sun },
  dark: { label: "Dark", icon: Moon },
  system: { label: "System", icon: Monitor },
};
type Preference = keyof typeof choices;
type Theme = Exclude<Preference, "system">;
type Reveal = {
  transition: ViewTransition;
  target: Theme;
  sweep?: Animation;
  ink?: Animation;
};
const modes = Object.keys(choices) as Preference[];

function resolveTheme(preference: Preference, systemDark: boolean): Theme {
  return preference === "system" ? (systemDark ? "dark" : "light") : preference;
}

function readPreference(): Preference {
  try {
    const saved = localStorage.getItem(preferenceKey);
    if (saved === "dark" || saved === "system") return saved;
  } catch { /* The current window can still switch themes. */ }
  return "light";
}

// A cold GPU can take longer to paint the two snapshots than the entire reveal.
// If it skipped the opening frames, finish with one short sweep. Never stretch
// the duration for ordinary dropped frames or interfere with a reversal.
function guardFirstPaint(sweep: Animation, glyph: Animation[]) {
  let previous = 0;
  const check = (now: number) => {
    if (document.hidden || sweep.playbackRate !== 1 || sweep.playState === "idle" || sweep.playState === "paused") return;
    if (previous && now - previous > 150) {
      for (const animation of [sweep, ...glyph]) {
        if (animation.playState === "idle" || typeof animation.startTime !== "number") continue;
        const time = Math.max(0, previous - animation.startTime) + 45;
        animation.playbackRate = 1.5;
        animation.currentTime = time;
      }
      return;
    }
    previous = now;
    if (Number(sweep.currentTime) < 100) requestAnimationFrame(check);
  };
  requestAnimationFrame(check);
}

export function useAppearance() {
  const [preference, setPreference] = useState(readPreference);
  const [media] = useState(() => window.matchMedia("(prefers-color-scheme: dark)"));
  const [systemDark, setSystemDark] = useState(media.matches);
  const theme = resolveTheme(preference, systemDark);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const reveal = useRef<Reveal | null>(null);

  useLayoutEffect(() => {
    // Keep both palettes available until a reversed blend finishes.
    const root = document.documentElement;
    root.dataset.theme = root.dataset.themeReveal ?? theme;
  }, [theme]);

  function clearReveal() {
    const current = reveal.current;
    if (!current) return;
    reveal.current = null;
    const root = document.documentElement;
    if (current.target !== root.dataset.themeReveal) root.dataset.theme = current.target;
    delete root.dataset.themeReveal;
    root.style.removeProperty("--theme-center");
  }

  function stopReveal() {
    reveal.current?.transition.skipTransition();
    clearReveal();
  }

  useEffect(() => {
    const syncSystem = () => {
      stopReveal();
      setSystemDark(media.matches);
    };
    const syncTabs = (event: StorageEvent) => {
      if (event.key !== preferenceKey && event.key !== null) return;
      stopReveal();
      setPreference(readPreference());
    };
    syncSystem();
    media.addEventListener("change", syncSystem);
    window.addEventListener("storage", syncTabs);
    return () => {
      stopReveal();
      media.removeEventListener("change", syncSystem);
      window.removeEventListener("storage", syncTabs);
    };
  }, [media]);

  function choose(next: Preference) {
    const target = resolveTheme(next, media.matches);
    const button = toggleRef.current;
    const commit = () => {
      setPreference(next);
      try { localStorage.setItem(preferenceKey, next); } catch { /* Session only. */ }
    };

    const motion = window.matchMedia("(prefers-reduced-motion: no-preference)").matches;
    const current = reveal.current;
    if (motion && current?.sweep?.playState === "running") {
      // A second click retraces the blend without flashing the other palette.
      if (current.target !== target) {
        current.sweep.reverse();
        current.ink?.reverse();
      }
      current.target = target;
      commit();
      return;
    }

    stopReveal();
    if (target === theme || !button || !document.startViewTransition || !motion) {
      commit();
      return;
    }

    // The gradient reaches the farthest corner relative to the actual button position.
    const { left, top, right, bottom, width, height } = button.getBoundingClientRect();
    const x = left + width / 2;
    const y = top + height / 2;
    const root = document.documentElement;
    root.style.setProperty("--theme-center", `${x}px ${y}px`);
    root.dataset.themeReveal = target;

    const transition = document.startViewTransition(() => {
      // A second click can supersede this one before the first snapshot is ready.
      if (reveal.current?.transition === transition) flushSync(commit);
    });
    const active: Reveal = { transition, target };
    reveal.current = active;

    // Chromium can route clicks on the snapshot to <html>. Only forward hits on the toggle.
    const onSnapshotClick = (event: MouseEvent) => {
      if (event.target !== root || reveal.current?.transition !== transition) return;
      if (event.clientX < left || event.clientX >= right || event.clientY < top || event.clientY >= bottom) return;
      button.focus({ preventScroll: true });
      button.click();
    };
    root.addEventListener("click", onSnapshotClick);

    // Retain both handles so a second click can reverse them together.
    transition.ready.then(() => {
      if (reveal.current !== active) return;
      const glyph = button.getAnimations({ subtree: true });
      active.sweep = document.getAnimations().find(a => a instanceof CSSAnimation && a.animationName === "reveal-silver");
      active.ink = glyph.find(a => a instanceof CSSAnimation && a.animationName === "theme-ink");
      if (active.sweep) guardFirstPaint(active.sweep, glyph);
    }, () => {});
    const finish = () => {
      root.removeEventListener("click", onSnapshotClick);
      if (reveal.current?.transition === transition) clearReveal();
    };
    transition.finished.then(finish, finish);
  }

  function toggle() {
    choose((reveal.current?.target ?? theme) === "light" ? "dark" : "light");
  }

  return { preference, theme, choose, toggle, toggleRef };
}

export type Appearance = ReturnType<typeof useAppearance>;

// One disc changes shape continuously: the rays retract as the mask cuts out a crescent.
function ThemeGlyph({ theme }: { theme: Theme }) {
  const maskId = useId();
  return (
    <svg className="theme-glyph" data-mode={theme} width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
          <rect width="24" height="24" fill="white" />
          <circle className="theme-shadow" cx="16.5" cy="8" r="8.8" fill="black" />
        </mask>
      </defs>
      <g className="theme-orbit">
        <path className="theme-rays" d="M12 1.5v2M12 20.5v2M1.5 12h2M20.5 12h2M4.6 4.6 6 6M18 18l1.4 1.4M4.6 19.4 6 18M18 6l1.4-1.4"
          fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
        <g className="theme-disc">
          <circle cx="12" cy="12" r="9.5" fill="currentColor" mask={`url(#${maskId})`} />
        </g>
      </g>
    </svg>
  );
}

export function ThemeChoices({ appearance, compact = false, onSelect }: {
  appearance: Appearance;
  compact?: boolean;
  onSelect?: () => void;
}) {
  return (
    <div className={compact ? "density-control theme-choices" : "glass-menu theme-choices"} role="group" aria-label="Theme">
      {modes.map(mode => {
        const { label, icon: Icon } = choices[mode];
        const selected = mode === appearance.preference;
        return (
          <button key={mode} type="button" aria-pressed={selected} className={selected ? "selected" : ""}
            onClick={() => { appearance.choose(mode); onSelect?.(); }}>
            {!compact && <Icon size={16} />}
            {label}
            {!compact && selected && <Check size={15} />}
          </button>
        );
      })}
    </div>
  );
}

export function ThemePicker({ appearance }: { appearance: Appearance }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const { label } = choices[appearance.preference];
  const action = `Switch to ${appearance.theme === "light" ? "dark" : "light"} mode`;

  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open]);

  const close = () => {
    setOpen(false);
    trigger.current?.focus();
  };

  return (
    <div ref={root} className="theme-picker"
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
      onKeyDown={event => { if (open && event.key === "Escape") close(); }}>
      <button ref={appearance.toggleRef} type="button" className="titlebar-icon theme-toggle"
        aria-label={action} title={action} onClick={() => { setOpen(false); appearance.toggle(); }}>
        <ThemeGlyph theme={appearance.theme} />
      </button>
      <button ref={trigger} type="button" className="titlebar-icon theme-options" aria-expanded={open}
        aria-label={`Theme options: ${label}`} title={`Theme options · ${label}`} onClick={() => setOpen(!open)}>
        <ChevronDown size={13} />
      </button>
      {open && <ThemeChoices appearance={appearance} onSelect={close} />}
    </div>
  );
}
