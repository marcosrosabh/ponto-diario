"use client";

import React, { useState, useEffect, useRef } from "react";
import { TopAppBar } from "@/components/TopAppBar";
import { usePonto } from "@/context/PontoContext";

export default function Settings() {
  const { settings, updateSettings, clearAll, logout } = usePonto();
  const [localSettings, setLocalSettings] = useState(settings);
  const [hasChanges, setHasChanges] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync local state with context when settings load
  useEffect(() => {
    setLocalSettings(settings);
  }, [settings]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    let finalValue: any = value;
    
    if (e.target.type === "number") {
      finalValue = value === "" ? 0 : Number(value);
    }

    setLocalSettings(prev => ({ ...prev, [name]: finalValue }));
    setHasChanges(true);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        alert("A imagem é muito grande! Escolha uma foto de até 2MB.");
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        setLocalSettings(prev => ({ ...prev, profilePic: base64String }));
        setHasChanges(true);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = () => {
    updateSettings(localSettings);
    setHasChanges(false);
    alert("Configurações salvas com sucesso!");
  };

  const handleForceUpdate = async () => {
    if (window.confirm('Isso irá recarregar o aplicativo e baixar a versão mais recente. Continuar?')) {
      if ('serviceWorker' in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations();
        for (const registration of registrations) {
          await registration.unregister();
        }
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        for (const key of keys) {
          await caches.delete(key);
        }
      }
      window.location.reload();
    }
  };

  return (
    <main className="min-h-screen bg-background pb-24">
      <TopAppBar title="Ajustes" />
      
      <div className="max-w-xl mx-auto px-4 py-6 space-y-8">
        
        {/* Profile Section */}
        <section className="space-y-4">
          <h3 className="font-black text-lg px-1 tracking-tight">Perfil</h3>
          <div className="card p-6 space-y-6">
            
            {/* Foto de Perfil Upload */}
            <div className="flex flex-col items-center gap-4 mb-4">
              <div className="relative group">
                <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-primary/10 shadow-xl bg-slate-50 dark:bg-slate-800 flex items-center justify-center">
                  {localSettings.profilePic ? (
                    <img src={localSettings.profilePic} alt="Profile" className="w-full h-full object-cover" />
                  ) : (
                    <span className="material-symbols-outlined text-4xl opacity-20">person</span>
                  )}
                </div>
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute bottom-0 right-0 w-8 h-8 bg-primary text-white rounded-full shadow-lg flex items-center justify-center active:scale-90 transition-all"
                >
                  <span className="material-symbols-outlined text-sm">photo_camera</span>
                </button>
                <input 
                  type="file" 
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  accept="image/*"
                  className="hidden"
                />
              </div>
              <p className="text-[10px] font-black text-on-surface-variant uppercase tracking-widest opacity-40">Toque na câmera para mudar a foto</p>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-black text-on-surface-variant uppercase ml-1 tracking-widest opacity-60">Nome do Usuário</label>
              <input 
                type="text" 
                name="userName"
                value={localSettings.userName}
                onChange={handleChange}
                className="w-full bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-2xl p-4 focus:border-primary outline-none transition-all font-bold"
                placeholder="Ex: Marcos Rosa"
              />
            </div>
          </div>
        </section>

        {/* Financial Rates Section */}
        <section className="space-y-4">
          <h3 className="font-black text-lg px-1 tracking-tight">Valores e Carga Horária</h3>
          <div className="card p-6 space-y-6">
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-black text-on-surface-variant uppercase ml-1 tracking-widest opacity-60">Valor por Hora (R$)</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-primary font-black">R$</span>
                <input 
                  type="number" 
                  name="hourlyRate"
                  value={localSettings.hourlyRate === 0 ? "" : localSettings.hourlyRate}
                  onChange={handleChange}
                  className="w-full bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-2xl p-4 pl-12 focus:border-primary outline-none transition-all font-black tabular-nums"
                  placeholder="0"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-black text-on-surface-variant uppercase ml-1 tracking-widest opacity-60">Carga Horária Diária (Horas)</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-primary font-black">Hrs</span>
                <input 
                  type="number" 
                  name="dailyWorkload"
                  value={localSettings.dailyWorkload === 0 ? "" : localSettings.dailyWorkload}
                  onChange={handleChange}
                  className="w-full bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-2xl p-4 pl-12 focus:border-primary outline-none transition-all font-black tabular-nums"
                  placeholder="0"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-black text-on-surface-variant uppercase ml-1 tracking-widest opacity-60">Auxílio Transporte Diário (R$)</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-primary font-black">R$</span>
                <input 
                  type="number" 
                  name="transportRate"
                  value={localSettings.transportRate === 0 ? "" : localSettings.transportRate}
                  onChange={handleChange}
                  className="w-full bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-2xl p-4 pl-12 focus:border-primary outline-none transition-all font-black tabular-nums"
                  placeholder="0"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Security Section */}
        <section className="space-y-4">
          <h3 className="font-black text-lg px-1 tracking-tight">Segurança</h3>
          <div className="card p-6 space-y-6">
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-black text-on-surface-variant uppercase ml-1 tracking-widest opacity-60">Senha de Acesso</label>
              <input 
                type="password" 
                name="password"
                value={localSettings.password}
                onChange={handleChange}
                className="w-full bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-2xl p-4 focus:border-primary outline-none transition-all tracking-widest font-black"
                placeholder="Sua senha secreta"
              />
            </div>
            <button 
              onClick={() => logout()}
              className="w-full py-4 bg-slate-100 dark:bg-slate-800 text-on-surface-variant rounded-2xl font-black flex items-center justify-center gap-2 active:scale-95 transition-all text-xs uppercase tracking-widest"
            >
              <span className="material-symbols-outlined text-[20px]">logout</span>
              Sair da Conta
            </button>
          </div>
        </section>

        {/* App Maintenance */}
        <section className="space-y-4">
          <h3 className="font-black text-lg px-1 tracking-tight">Manutenção</h3>
          <div className="card p-6 space-y-4">
            <button 
              onClick={handleForceUpdate}
              className="w-full py-4 bg-amber-500/10 text-amber-600 rounded-2xl font-black flex items-center justify-center gap-2 active:scale-95 transition-all text-xs uppercase tracking-widest border border-amber-500/20"
            >
              <span className="material-symbols-outlined text-[20px]">refresh</span>
              Forçar Atualização (Cache)
            </button>
          </div>
        </section>

        {/* Danger Zone */}
        <section className="space-y-4">
          <h3 className="font-black text-lg px-1 text-rose-500 tracking-tight">Zona de Perigo</h3>
          <div className="card p-6">
            <button 
              onClick={() => {
                if(confirm("Tem certeza que deseja apagar todos os registros? Isso não pode ser desfeito.")) clearAll();
              }}
              className="w-full py-4 border-2 border-rose-500/20 text-rose-500 rounded-2xl font-black active:bg-rose-500 active:text-white transition-all text-xs uppercase tracking-widest"
            >
              Limpar Todos os Dados
            </button>
          </div>
        </section>

        <p className="text-center text-[10px] font-bold text-on-surface-variant opacity-30 pb-8 uppercase tracking-widest">
          Chronos Financial v1.3.0
        </p>
        
      </div>

      {/* Floating Save Button */}
      {hasChanges && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 w-full max-w-xl px-4 animate-in slide-in-from-bottom-10 duration-500">
          <button 
            onClick={handleSave}
            className="w-full bg-primary text-white font-black py-5 rounded-3xl shadow-2xl shadow-primary/40 flex items-center justify-center gap-3 active:scale-95 transition-all"
          >
            <span className="material-symbols-outlined">save</span>
            SALVAR ALTERAÇÕES
          </button>
        </div>
      )}
    </main>
  );
}
