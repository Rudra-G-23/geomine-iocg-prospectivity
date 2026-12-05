import { useEffect, useRef } from "react";
import type { KeyboardEvent, ReactNode } from "react";
import "../styles/inspect.css";

function controlsIn(node: HTMLElement) {
  return Array.from(
    node.querySelectorAll<HTMLElement>(
      "a[href], button, input, select, textarea, summary, [tabindex]",
    ),
  ).filter(
    (control) =>
      control.tabIndex >= 0 &&
      !control.matches(":disabled") &&
      (!control.closest("details:not([open])") ||
        control.matches("details:not([open]) > summary:first-of-type")) &&
      control.getClientRects().length > 0 &&
      getComputedStyle(control).visibility !== "hidden",
  );
}

/** Native modal semantics keep the background inert; focus wrapping is explicit. */
export function AccessibleDialog({
  open,
  onClose,
  labelledBy,
  describedBy,
  className = "",
  children,
}: {
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  describedBy?: string;
  className?: string;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const node = dialog.current;
    if (open && node && !node.open) {
      returnFocus.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      node.showModal();
      const initial =
        node.querySelector<HTMLElement>("[data-dialog-initial-focus]") ??
        controlsIn(node)[0] ??
        node;
      initial.focus({ preventScroll: true });
    } else if (!open && node?.open) {
      node.close();
      if (
        returnFocus.current?.isConnected &&
        returnFocus.current.getClientRects().length
      )
        returnFocus.current.focus({ preventScroll: true });
    }
  }, [open]);
  useEffect(() => {
    const node = dialog.current;
    return () => {
      if (!node?.open) return;
      node.close();
      if (
        returnFocus.current?.isConnected &&
        returnFocus.current.getClientRects().length
      )
        returnFocus.current.focus({ preventScroll: true });
    };
  }, []);
  function containFocus(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key !== "Tab") return;
    const controls = controlsIn(event.currentTarget);
    const first = controls[0],
      last = controls[controls.length - 1];
    if (!first || !last) {
      event.preventDefault();
      event.currentTarget.focus();
    } else if (
      event.shiftKey &&
      (document.activeElement === first ||
        document.activeElement === event.currentTarget)
    ) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
  return (
    <dialog
      ref={dialog}
      className={`gm-detail-dialog ${className}`}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      tabIndex={-1}
      onKeyDown={containFocus}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClose={() => {
        if (open) onClose();
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < bounds.left ||
          event.clientX > bounds.right ||
          event.clientY < bounds.top ||
          event.clientY > bounds.bottom
        )
          onClose();
      }}
    >
      {children}
    </dialog>
  );
}
