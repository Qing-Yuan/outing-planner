"use client";

import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Tofu } from "@/components/tofu";

// Small app-wide notification system. Wrap the app in <ToastProvider> and call
// `useToast().show(message)` from any client component.

type Toast = { id: number; message: string; kind: "error" | "info" };

type ToastApi = { show: (message: string, kind?: Toast["kind"]) => void };

const ToastContext = createContext<ToastApi | null>(null);

const DISMISS_AFTER_MS = 5000;

export function useToast(): ToastApi {
  const api = use(ToastContext);
  if (!api) throw new Error("useToast must be used inside <ToastProvider>");
  return api;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((t) => t.id !== id));
  }, []);

  const show = useCallback((message: string, kind: Toast["kind"] = "error") => {
    setToasts((current) => {
      // Don't stack the same message repeatedly (e.g. several taps in a row).
      if (current.some((t) => t.message === message)) return current;
      return [...current, { id: nextId.current++, message, kind }];
    });
  }, []);

  const api = useMemo(() => ({ show }), [show]);

  return (
    <ToastContext value={api}>
      {children}
      <div
        aria-live="assertive"
        className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4"
      >
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext>
  );
}

function ToastItem({ toast, onDismiss }: { toast: Toast; onDismiss: (id: number) => void }) {
  useEffect(() => {
    const timer = setTimeout(() => onDismiss(toast.id), DISMISS_AFTER_MS);
    return () => clearTimeout(timer);
  }, [toast.id, onDismiss]);

  return (
    <div
      role={toast.kind === "error" ? "alert" : "status"}
      className={[
        "pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-xl px-4 py-3 text-sm shadow-lg",
        toast.kind === "error"
          ? "bg-red-600 text-white"
          : "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900",
      ].join(" ")}
    >
      <span className="shrink-0 rounded-full bg-white p-0.5">
        <Tofu size={32} />
      </span>
      <p className="flex-1 self-center">{toast.message}</p>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
        className="-m-1 p-1 opacity-80 hover:opacity-100"
      >
        ✕
      </button>
    </div>
  );
}
