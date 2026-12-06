import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Icon } from "./Icon";
import "../styles/inspect.css";

/** Click-persistent, nonmodal information with light dismissal and explicit focus return. */
export function InfoPopover({
  label,
  children,
  onOpen,
  resetKey,
}: {
  label: string;
  children: ReactNode;
  onOpen?: () => void;
  resetKey?: string | number;
}) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ left: 0, top: 0, ready: false });
  const trigger = useRef<HTMLButtonElement>(null),
    content = useRef<HTMLDivElement>(null);
  const id = useId();
  function dismiss(restore: boolean) {
    setOpen(false);
    if (restore) trigger.current?.focus({ preventScroll: true });
  }
  useEffect(() => {
    setOpen(false);
  }, [resetKey]);
  useLayoutEffect(() => {
    if (!open || !trigger.current || !content.current) return;
    const update = () => {
      if (!trigger.current || !content.current) return;
      const button = trigger.current.getBoundingClientRect(),
        panel = content.current.getBoundingClientRect();
      const left = Math.max(
        12,
        Math.min(
          button.right - panel.width,
          window.innerWidth - panel.width - 12,
        ),
      );
      const below = button.bottom + 8;
      const top =
        below + panel.height <= window.innerHeight - 12
          ? below
          : Math.max(12, button.top - panel.height - 8);
      setPosition({ left, top, ready: true });
    };
    update();
    content.current.focus({ preventScroll: true });
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (
        !trigger.current?.contains(target) &&
        !content.current?.contains(target)
      )
        dismiss(false);
    };
    const escape = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        dismiss(true);
      }
    };
    const focusOut = (event: FocusEvent) => {
      const target = event.target as Node;
      if (
        !trigger.current?.contains(target) &&
        !content.current?.contains(target)
      )
        dismiss(false);
    };
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("keydown", escape, true);
    document.addEventListener("focusin", focusOut);
    return () => {
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("keydown", escape, true);
      document.removeEventListener("focusin", focusOut);
    };
  }, [open]);
  return (
    <div className="inspect-info-control">
      <button
        ref={trigger}
        type="button"
        className="inspect-info-button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={id}
        aria-haspopup="dialog"
        onClick={() => {
          if (open) dismiss(true);
          else {
            onOpen?.();
            setPosition((value) => ({ ...value, ready: false }));
            setOpen(true);
          }
        }}
      >
        <Icon name="info" size={16} />
      </button>
      {open && (
        <div
          ref={content}
          id={id}
          className="inspect-info-popover"
          role="dialog"
          aria-label={label}
          tabIndex={-1}
          style={{
            left: position.left,
            top: position.top,
            visibility: position.ready ? "visible" : "hidden",
          }}
        >
          <div className="inspect-popover-heading">
            <strong>{label}</strong>
            <button
              type="button"
              className="icon-button"
              onClick={() => dismiss(true)}
              aria-label={`Close ${label.toLowerCase()}`}
            >
              <Icon name="close" size={15} />
            </button>
          </div>
          {children}
        </div>
      )}
    </div>
  );
}
