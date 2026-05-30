"use client";

import React, { useState, useEffect } from "react";
import { usePonto, LogType, LogMarker } from "@/context/PontoContext";

export function TimerCard() {
  const { isTracking, isPaused, startTime, registerPonto } = usePonto();
  const [time, setTime] = useState(0);
  const [showOptions, setShowOptions] = useState(false);
  const [customTime, setCustomTime] = useState(""); // HH:mm format
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    let interval: any;
    if (isTracking && !isPaused && startTime) {
      interval = setInterval(() => {
        setTime(Math.floor((Date.now() - startTime) / 1000));
      }, 1000);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [isTracking, isPaused, startTime]);

  // Update current time string when modal opens
  useEffect(() => {
    if (showOptions) {
      const now = new Date();
      setCustomTime(`${now.getHours().toString().padStart(2, "0")}:${now.getMinutes().toString().padStart(2, "0")}`);
    }
  }, [showOptions]);

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  const handleAction = async (type: LogType, marker: LogMarker = "work") => {
    if (isProcessing) return;
    setIsProcessing(true);
    
    try {
      let finalTimestamp = undefined;
      
      if (customTime) {
        const [hours, minutes] = customTime.split(":").map(Number);
        const now = new Date();
        now.setHours(hours, minutes, 0, 0);
        finalTimestamp = now.getTime();
      }

      await registerPonto(type, marker, finalTimestamp);
      setShowOptions(false);
    } catch (error) {
      console.error("Erro ao registrar ponto:", error);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <>
      <section className="card p-6 relative overflow-hidden bg-primary text-white shadow-2xl shadow-primary/30">
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl"></div>
        
        <div className="relative z-10 flex flex-col items-center gap-6">
          <div className="text-center">
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-60">Tempo de Trabalho</span>
            <div className="text-5xl font-black tabular-nums tracking-tighter mt-1">
              {isTracking ? formatTime(time) : "00:00:00"}
            </div>
            {isPaused && (
              <div className="mt-2 bg-white/20 backdrop-blur-md px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest animate-pulse">
                Em Pausa
              </div>
            )}
          </div>

          <div className="flex gap-4 w-full">
            <button 
              onClick={() => setShowOptions(true)}
              className="flex-1 bg-white text-primary font-black py-4 rounded-2xl shadow-xl shadow-black/10 active:scale-95 transition-all flex items-center justify-center gap-2 text-sm uppercase tracking-widest"
            >
              <span className="material-symbols-outlined">
                {isTracking ? "more_vert" : "play_arrow"}
              </span>
              {isTracking ? "Opções de Ponto" : "Iniciar Turno"}
            </button>
          </div>
        </div>
      </section>

      {/* Modal de Opções */}
      {showOptions && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-300">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowOptions(false)}></div>
          
          <div className="relative w-full max-w-sm bg-white dark:bg-slate-900 rounded-t-[2.5rem] sm:rounded-[2.5rem] p-8 shadow-2xl animate-in slide-in-from-bottom-10 duration-500">
            <div className="w-12 h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full mx-auto mb-8 sm:hidden"></div>
            
            <h3 className="text-xl font-black mb-2 text-center tracking-tight">Registro de Ponto</h3>
            <p className="text-[10px] text-center text-on-surface-variant uppercase font-black tracking-widest mb-6 opacity-40">Confirme o horário e a ação</p>
            
            {/* Seletor de Hora Editável */}
            <div className="bg-slate-50 dark:bg-slate-800 rounded-3xl p-4 mb-8 flex items-center justify-between border-2 border-slate-100 dark:border-slate-700">
              <span className="text-xs font-bold text-on-surface-variant uppercase ml-2 tracking-tighter">Horário:</span>
              <input 
                type="time" 
                value={customTime}
                onChange={(e) => setCustomTime(e.target.value)}
                className="bg-transparent text-2xl font-black outline-none text-primary tabular-nums"
              />
            </div>

            <div className="grid gap-3">
              {!isTracking && (
                <button 
                  onClick={() => handleAction("in", "work")}
                  disabled={isProcessing}
                  className={`w-full flex items-center gap-4 p-4 rounded-2xl bg-primary text-white hover:opacity-90 transition-all ${isProcessing ? 'opacity-50 grayscale cursor-not-allowed' : ''}`}
                >
                  <div className="w-12 h-12 rounded-xl bg-white/20 text-white flex items-center justify-center">
                    {isProcessing ? (
                      <span className="animate-spin material-symbols-outlined">progress_activity</span>
                    ) : (
                      <span className="material-symbols-outlined">play_arrow</span>
                    )}
                  </div>
                  <div className="text-left flex-1">
                    <div className="font-bold">Iniciar Turno</div>
                    <div className="text-[10px] opacity-60 uppercase font-bold">Começar jornada</div>
                  </div>
                  <span className="material-symbols-outlined opacity-30">chevron_right</span>
                </button>
              )}

              {isTracking && !isPaused && (
                <>
                  <button 
                    onClick={() => handleAction("pause_start", "lunch")}
                    disabled={isProcessing}
                    className={`w-full flex items-center gap-4 p-4 rounded-2xl bg-orange-50 text-orange-600 hover:bg-orange-100 transition-colors ${isProcessing ? 'opacity-50 grayscale cursor-not-allowed' : ''}`}
                  >
                    <div className="w-12 h-12 rounded-xl bg-orange-500 text-white flex items-center justify-center shadow-lg shadow-orange-500/20">
                      {isProcessing ? (
                        <span className="animate-spin material-symbols-outlined">progress_activity</span>
                      ) : (
                        <span className="material-symbols-outlined">restaurant</span>
                      )}
                    </div>
                    <div className="text-left flex-1">
                      <div className="font-bold">Almoço</div>
                      <div className="text-[10px] opacity-60 uppercase font-bold">Pausa para refeição</div>
                    </div>
                    <span className="material-symbols-outlined opacity-30">chevron_right</span>
                  </button>

                  <button 
                    onClick={() => handleAction("pause_start", "snack")}
                    disabled={isProcessing}
                    className={`w-full flex items-center gap-4 p-4 rounded-2xl bg-amber-50 text-amber-600 hover:bg-amber-100 transition-colors ${isProcessing ? 'opacity-50 grayscale cursor-not-allowed' : ''}`}
                  >
                    <div className="w-12 h-12 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-lg shadow-amber-500/20">
                      {isProcessing ? (
                        <span className="animate-spin material-symbols-outlined">progress_activity</span>
                      ) : (
                        <span className="material-symbols-outlined">coffee</span>
                      )}
                    </div>
                    <div className="text-left flex-1">
                      <div className="font-bold">Lanche</div>
                      <div className="text-[10px] opacity-60 uppercase font-bold">Pausa curta</div>
                    </div>
                    <span className="material-symbols-outlined opacity-30">chevron_right</span>
                  </button>

                  <button 
                    onClick={() => handleAction("out", "work")}
                    disabled={isProcessing}
                    className={`w-full flex items-center gap-4 p-4 rounded-2xl bg-rose-50 text-rose-600 hover:bg-rose-100 transition-colors ${isProcessing ? 'opacity-50 grayscale cursor-not-allowed' : ''}`}
                  >
                    <div className="w-12 h-12 rounded-xl bg-rose-500 text-white flex items-center justify-center shadow-lg shadow-rose-500/20">
                      {isProcessing ? (
                        <span className="animate-spin material-symbols-outlined">progress_activity</span>
                      ) : (
                        <span className="material-symbols-outlined">logout</span>
                      )}
                    </div>
                    <div className="text-left flex-1">
                      <div className="font-bold">Encerrar Turno</div>
                      <div className="text-[10px] opacity-60 uppercase font-bold">Finalizar trabalho</div>
                    </div>
                    <span className="material-symbols-outlined opacity-30">chevron_right</span>
                  </button>
                </>
              )}

              {isTracking && isPaused && (
                <button 
                  onClick={() => handleAction("pause_end", "work")}
                  disabled={isProcessing}
                  className={`w-full flex items-center gap-4 p-4 rounded-2xl bg-emerald-50 text-emerald-600 hover:bg-emerald-100 transition-colors ${isProcessing ? 'opacity-50 grayscale cursor-not-allowed' : ''}`}
                >
                  <div className="w-12 h-12 rounded-xl bg-emerald-500 text-white flex items-center justify-center shadow-lg shadow-emerald-500/20">
                    {isProcessing ? (
                      <span className="animate-spin material-symbols-outlined">progress_activity</span>
                    ) : (
                      <span className="material-symbols-outlined">play_arrow</span>
                    )}
                  </div>
                  <div className="text-left flex-1">
                    <div className="font-bold">Retomar Trabalho</div>
                    <div className="text-[10px] opacity-60 uppercase font-bold">Voltar ao serviço</div>
                  </div>
                  <span className="material-symbols-outlined opacity-30">chevron_right</span>
                </button>
              )}
              
              <button 
                onClick={() => setShowOptions(false)}
                className="mt-4 w-full py-4 text-sm font-bold text-slate-400 uppercase tracking-widest hover:text-slate-600 transition-colors"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
