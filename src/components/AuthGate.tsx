"use client";

import React, { useState } from "react";
import { usePonto } from "@/context/PontoContext";

export function AuthGate({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, login } = usePonto();
  const [password, setPassword] = useState("");
  const [error, setError] = useState(false);
  const [isMounting, setIsMounting] = useState(true);

  // Wait for context to load from localStorage
  React.useEffect(() => {
    const timer = setTimeout(() => setIsMounting(false), 500);
    return () => clearTimeout(timer);
  }, []);

  const handleLogin = () => {
    if (login(password)) {
      setError(false);
    } else {
      setError(true);
      setPassword("");
      if (typeof window !== "undefined" && window.navigator.vibrate) {
        window.navigator.vibrate(200);
      }
    }
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleLogin();
    }
  };

  if (isMounting) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
      </div>
    );
  }

  if (isAuthenticated) return <>{children}</>;

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-primary/5 via-background to-background">
      <div className="w-full max-w-sm space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
        <div className="text-center space-y-2">
          <div className="w-20 h-20 bg-primary rounded-2xl mx-auto flex items-center justify-center shadow-2xl shadow-primary/20 transform -rotate-6 hover:rotate-0 transition-transform duration-500">
            <span className="material-symbols-outlined text-white text-4xl">lock</span>
          </div>
          <h1 className="text-3xl font-black tracking-tight mt-6">Chronos</h1>
          <p className="text-on-surface-variant text-sm opacity-70">Acesso Restrito</p>
        </div>

        <div className="card bg-white/50 backdrop-blur-xl border-white/20 p-8 space-y-6 shadow-xl">
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-widest text-on-surface-variant ml-1">Senha de Acesso</label>
            <div className="relative group">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 material-symbols-outlined text-on-surface-variant group-focus-within:text-primary transition-colors">
                key
              </span>
              <input 
                type="password" 
                autoFocus
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={onKeyDown}
                className={`w-full bg-white border-2 ${error ? 'border-error animate-shake' : 'border-slate-100'} rounded-2xl py-4 pl-12 pr-4 outline-none focus:border-primary transition-all text-lg tracking-widest`}
                placeholder="••••"
              />
            </div>
            {error && (
              <p className="text-error text-[10px] font-bold uppercase tracking-tight ml-1 animate-in fade-in">
                Senha incorreta. Tente novamente.
              </p>
            )}
          </div>

          <button 
            type="button"
            onClick={handleLogin}
            className="w-full bg-primary text-white font-bold py-4 rounded-2xl shadow-lg shadow-primary/30 active:scale-95 transition-all flex items-center justify-center gap-2 group"
          >
            Entrar
            <span className="material-symbols-outlined group-hover:translate-x-1 transition-transform">arrow_forward</span>
          </button>
        </div>

        <p className="text-center text-[10px] text-on-surface-variant uppercase tracking-widest opacity-40">
          Chronos Financial Systems &copy; 2026
        </p>
      </div>
    </div>
  );
}
