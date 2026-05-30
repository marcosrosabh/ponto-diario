"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function BottomNav() {
  const pathname = usePathname();

  const navItems = [
    { name: "Home", href: "/", icon: "home" },
    { name: "Histórico", href: "/history", icon: "history" },
    { name: "Financeiro", href: "/finance", icon: "payments" },
    { name: "Ajustes", href: "/settings", icon: "settings" },
  ];

  return (
    <nav className="fixed bottom-0 left-0 w-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border-t border-slate-200 dark:border-slate-800 shadow-[0px_-4px_12px_rgba(0,0,0,0.05)] z-50 rounded-t-xl print:hidden">
      <div className="flex justify-around items-center px-2 pb-safe h-20">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center px-4 py-1 active:scale-90 transition-all duration-150 ease-in-out ${
                isActive
                  ? "text-primary font-bold bg-primary/10 rounded-2xl"
                  : "text-on-surface-variant hover:text-primary"
              }`}
            >
              <span 
                className="material-symbols-outlined" 
                style={{ fontVariationSettings: `'FILL' ${isActive ? 1 : 0}` }}
              >
                {item.icon}
              </span>
              <span className="text-[10px] font-medium uppercase tracking-wider mt-1">
                {item.name}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
