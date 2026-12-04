"use client";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { Brand, NavLinks } from "./Sidebar";
import { UserBox } from "./UserBox";

export function MobileNav() {
  const [open, setOpen] = useState(false);
  return (
    <div className="lg:hidden">
      <header className="flex items-center justify-between border-b border-border bg-surface px-4 py-3">
        <Brand />
        <button
          aria-label="Abrir menú"
          onClick={() => setOpen(true)}
          className="rounded-md p-2 text-muted hover:text-fg"
        >
          <Menu size={20} />
        </button>
      </header>
      {open && (
        <div className="fixed inset-0 z-50 bg-black/70" onClick={() => setOpen(false)}>
          <div
                       className="flex h-full w-72 flex-col border-r border-border bg-surface p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-6 flex items-center justify-between">
              <Brand />
              <button aria-label="Cerrar menú" onClick={() => setOpen(false)} className="text-muted">
                <X size={20} />
              </button>
            </div>
            <NavLinks onNavigate={() => setOpen(false)} />
            <UserBox />
          </div>
        </div>
      )}
    </div>
  );
}
