"use client";

import React from "react";

interface TopAppBarProps {
  title: string;
}

export function TopAppBar({ title }: TopAppBarProps) {
  return (
    <header className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-200 dark:border-slate-800 shadow-sm top-0 sticky z-50">
      <div className="flex justify-between items-center px-4 h-16 w-full max-w-7xl mx-auto">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-primary/10">
            <img
              alt="Profile"
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuCsts_zEQNAqXX3mrPrzLjmssQuTcogGd_6yE7yPfhuDN6jgRYbfBn5Nh_MC-bfODJp3HsbonaS0LvUmfWKGqWrZKKWOLJn_idM6bS7tZ7mds3AbWCdwPtQI4kIpJYZh9cPZV236XZa3SRxThbwbfMa3RMwSqNjlt41Ldgfcjuny7JS4RyEpfMHhNKTrO5BTTPvPwdr_ko4ZZp0VXwc58f9K-D3kRTCSF7y3mYdBOzh6DdV9U-whTUiX7rfKFVCuLdGmWRyG4PvVKA"
            />
          </div>
          <span className="font-semibold tracking-tight text-on-surface text-lg">
            {title}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button className="p-2 text-on-surface-variant hover:bg-surface-variant rounded-full transition-colors active:scale-95">
            <span className="material-symbols-outlined">notifications</span>
          </button>
        </div>
      </div>
    </header>
  );
}
