"use client";

import React, { useState } from "react";
// import { TopAppBar } from "@/components/TopAppBar"; // Unused in this file
import { TimerCard } from "@/components/TimerCard";
import { usePonto } from "@/context/PontoContext";

import { formatHoursToHHmm } from "@/lib/utils";

export default function Dashboard() {

  const { logs, settings, setDayType, setDayRange, notifiedToday, dayNotes } = usePonto();
  const [selectedDayType, setSelectedDayType] = useState<{id: string, label: string} | null>(null);
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Bom dia";
    if (hour < 18) return "Boa tarde";
    return "Boa noite";
  };

  // Calculations
  const today = new Date().toISOString().split('T')[0];
  const todayLogs = logs.filter(log => new Date(log.timestamp).toISOString().split('T')[0] === today);
  
  // Cálculo real de ganhos da semana (segunda a domingo)
  const getWeeklyEarnings = () => {
    const now = new Date();
    const startOfWeek = new Date(now);
    const day = now.getDay();
    const diff = now.getDate() - day + (day === 0 ? -6 : 1); // Ajusta para segunda-feira
    startOfWeek.setDate(diff);
    startOfWeek.setHours(0, 0, 0, 0);

    const weeklyLogs = logs.filter(log => log.timestamp >= startOfWeek.getTime());
    const weeklyNotes = dayNotes.filter(note => new Date(note.date + 'T00:00:00').getTime() >= startOfWeek.getTime());
    
    // Simplificado para o Dashboard: Horas x Taxa
    let totalMins = 0;
    const logsByDay = weeklyLogs.reduce((acc, log) => {
      const d = new Date(log.timestamp).toDateString();
      if (!acc[d]) acc[d] = [];
      acc[d].push(log);
      return acc;
    }, {} as Record<string, typeof logs>);

    Object.values(logsByDay).forEach(dayLogs => {
      const sorted = [...dayLogs].sort((a, b) => a.timestamp - b.timestamp);
      let dayMins = 0;
      let lastIn = 0;
      let pauseMins = 0;
      let inPause = false;
      let pauseStart = 0;

      sorted.forEach(l => {
        if (l.type === 'in') lastIn = l.timestamp;
        if (l.type === 'out' && lastIn) {
          dayMins += (l.timestamp - lastIn) / 60000;
          lastIn = 0;
        }
        if (l.type === 'pause_start') {
          pauseStart = l.timestamp;
          inPause = true;
        }
        if (l.type === 'pause_end' && inPause) {
          pauseMins += (l.timestamp - pauseStart) / 60000;
          inPause = false;
        }
      });
      totalMins += (dayMins - pauseMins);
    });

    // Soma horas de dias remunerados (Feriado, Férias, Folga Remunerada)
    weeklyNotes.forEach(note => {
      if (note.type === 'holiday' || note.type === 'vacation' || note.type === 'paid_off') {
        // Se não houve batida de ponto nesse dia (para não duplicar)
        const hasLogs = weeklyLogs.some(l => new Date(l.timestamp).toISOString().split('T')[0] === note.date);
        if (!hasLogs) {
          totalMins += settings.dailyWorkload * 60;
        }
      }
    });

    const daysWithLogs = Array.from(new Set(weeklyLogs.map(l => new Date(l.timestamp).toISOString().split('T')[0])));
    const transportDays = daysWithLogs.filter(date => 
      !weeklyNotes.some(note => note.date === date && note.type === 'home_office')
    ).length;

    const totalHours = totalMins / 60;
    return {
      earnings: (totalHours * settings.hourlyRate) + (transportDays * settings.transportRate),
      hours: totalHours
    };
  };

  const { earnings: totalEarnings, hours: totalWeeklyHours } = getWeeklyEarnings();
  const [isPaidOff, setIsPaidOff] = useState(true);

  const handleSetSpecialDay = () => {
    if (selectedDayType) {
      let finalType = selectedDayType.id as any;
      if (finalType === 'paid_off' && !isPaidOff) {
        finalType = 'unpaid_off';
      }

      if (selectedDayType.id === 'vacation' || selectedDayType.id === 'home_office') {
        setDayRange(startDate, endDate, finalType);
        alert(`${selectedDayType.label} registrado!`);
      } else {
        setDayType(startDate, finalType);
        alert(`${selectedDayType.label} registrado!`);
      }
      setSelectedDayType(null);
    }
  };

  return (
    <main className="min-h-screen bg-background pb-32">
      <header className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-200 dark:border-slate-800 shadow-sm top-0 sticky z-50">
        <div className="flex justify-between items-center px-4 h-16 w-full max-w-7xl mx-auto">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-primary/10 bg-surface-variant/20 flex items-center justify-center">
              {settings.profilePic ? (
                <img alt="Profile" src={settings.profilePic} className="w-full h-full object-cover" />
              ) : (
                <span className="material-symbols-outlined text-primary/40">person</span>
              )}
            </div>
            <div>
              <p className="text-[10px] text-on-surface-variant font-bold uppercase tracking-widest">{getGreeting()},</p>
              <h1 className="font-bold tracking-tight text-on-surface leading-none">{settings.userName}</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button className="relative w-10 h-10 flex items-center justify-center text-on-surface-variant hover:bg-surface-variant rounded-full transition-colors active:scale-95">
              <span className="material-symbols-outlined">notifications</span>
              {notifiedToday && (
                <span className="absolute top-2 right-2 w-2.5 h-2.5 bg-rose-500 border-2 border-white dark:border-slate-900 rounded-full"></span>
              )}
            </button>
          </div>
        </div>
      </header>
      
      <div className="max-w-xl mx-auto px-4 py-6 space-y-8">
        
        {/* Active Timer */}
        <TimerCard />

        {/* Weekly Summary Card */}
        <section className="card p-6 bg-slate-900 text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <span className="material-symbols-outlined text-8xl">account_balance_wallet</span>
          </div>
          <div className="relative z-10">
            <p className="text-[10px] font-bold uppercase tracking-widest opacity-60">Ganhos da Semana</p>
            <div className="text-3xl font-black mt-1">R$ {totalEarnings.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div>
            <div className="mt-4 flex items-center gap-4 text-xs font-bold text-slate-300">
               <div className="flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-xl">
                 <span className="material-symbols-outlined text-[18px] text-primary">schedule</span>
                                  <span>{formatHoursToHHmm(totalWeeklyHours)} trabalhadas</span>
               </div>
               <span className="opacity-60 text-white font-medium">nesta semana</span>
            </div>
          </div>
        </section>

        {/* Action Grid - Special Days */}
        <section className="space-y-4">
          <h3 className="font-black text-lg tracking-tight">Adicionar ao Calendário</h3>
          <div className="grid grid-cols-4 gap-3">
            {[
              { id: 'holiday', label: 'Feriado', icon: 'celebration', color: 'bg-indigo-500', light: 'bg-indigo-50 text-indigo-600' },
              { id: 'vacation', label: 'Férias', icon: 'beach_access', color: 'bg-cyan-500', light: 'bg-cyan-50 text-cyan-600' },
              { id: 'paid_off', label: 'Folga', icon: 'event_available', color: 'bg-emerald-500', light: 'bg-emerald-50 text-emerald-600' },
              { id: 'home_office', label: 'Home Office', icon: 'home_work', color: 'bg-amber-500', light: 'bg-amber-50 text-amber-600' },
              { id: 'absence', label: 'Falta', icon: 'cancel', color: 'bg-rose-500', light: 'bg-rose-50 text-rose-600' },
            ].map(type => (
              <button 
                key={type.id}
                onClick={() => {
                  setSelectedDayType(type);
                  setIsPaidOff(true);
                }}
                className="flex flex-col items-center gap-2"
              >
                <div className={`w-14 h-14 rounded-2xl ${type.light} flex items-center justify-center shadow-sm active:scale-90 transition-all`}>
                  <span className="material-symbols-outlined">{type.icon}</span>
                </div>
                <span className="text-[10px] font-bold uppercase text-on-surface-variant">{type.label}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Timeline do Dia */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-black text-lg tracking-tight">Linha do Tempo (Hoje)</h3>
            <span className="text-[10px] font-bold bg-surface-variant px-2 py-1 rounded-md text-on-surface-variant">
              {new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase()}
            </span>
          </div>
          
          <div className="relative pl-8 space-y-8 before:absolute before:left-[15px] before:top-2 before:bottom-2 before:w-[2px] before:bg-slate-100 dark:before:bg-slate-800">
            {/* Special Day Marker for today */}
            {dayNotes.find(n => n.date === today) && (
              <div className="relative bg-primary/5 p-4 rounded-2xl border border-primary/20 animate-in slide-in-from-left-4 fade-in duration-500">
                <div className="absolute -left-[25px] top-4 w-4 h-4 rounded-full border-4 border-white dark:border-slate-900 shadow-lg bg-primary"></div>
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-primary">
                    {dayNotes.find(n => n.date === today)?.type === 'holiday' ? 'celebration' : 
                     dayNotes.find(n => n.date === today)?.type === 'vacation' ? 'beach_access' : 
                     dayNotes.find(n => n.date === today)?.type === 'home_office' ? 'home_work' : 'event_available'}
                  </span>
                  <div>
                    <h4 className="font-bold text-sm">
                      {dayNotes.find(n => n.date === today)?.type === 'holiday' ? 'Feriado' : 
                       dayNotes.find(n => n.date === today)?.type === 'vacation' ? 'Férias' : 
                       dayNotes.find(n => n.date === today)?.type === 'home_office' ? 'Home Office' : 
                       dayNotes.find(n => n.date === today)?.type === 'paid_off' ? 'Folga Remunerada' : 'Folga'}
                    </h4>
                    <p className="text-[10px] text-on-surface-variant font-bold uppercase tracking-widest">Registrado para hoje</p>
                  </div>
                </div>
              </div>
            )}

            {todayLogs.length > 0 ? (
              [...todayLogs].reverse().map((log, index) => {
                const colors = {
                  in: "bg-primary shadow-primary/20",
                  out: "bg-rose-500 shadow-rose-500/20",
                  pause_start: log.marker === "lunch" ? "bg-orange-500 shadow-orange-500/20" : "bg-amber-500 shadow-amber-500/20",
                  pause_end: "bg-emerald-500 shadow-emerald-500/20"
                };

                const labels = {
                  in: "Entrada",
                  out: "Saída",
                  pause_start: log.marker === "lunch" ? "Início Almoço" : "Início Pausa",
                  pause_end: "Retorno"
                };

                return (
                  <div key={log.id} className="relative animate-in slide-in-from-left-4 fade-in duration-500" style={{ animationDelay: `${index * 100}ms` }}>
                    <div className={`absolute -left-[25px] top-1 w-4 h-4 rounded-full border-4 border-white dark:border-slate-900 shadow-lg ${colors[log.type]}`}></div>
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-bold text-sm">{labels[log.type]}</h4>
                        <p className="text-[10px] text-on-surface-variant font-medium flex items-center gap-1 mt-0.5">
                          <span className="material-symbols-outlined text-xs">schedule</span>
                          {log.marker === 'lunch' ? 'Horário de Almoço' : (log.marker === 'snack' ? 'Horário de Lanche' : 'Jornada Regular')}
                        </p>
                      </div>
                      <span className="text-sm font-black tabular-nums bg-surface-variant px-3 py-1 rounded-xl">
                        {new Date(log.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="py-8 text-center bg-surface-variant/20 rounded-3xl border-2 border-dashed border-slate-200 dark:border-slate-800">
                <span className="material-symbols-outlined text-4xl opacity-20">history</span>
                <p className="text-sm font-bold text-on-surface-variant mt-2">Nenhum registro hoje</p>
              </div>
            )}
          </div>
        </section>
        
      </div>

      {/* Modal de Seleção de Data */}
      {selectedDayType && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 animate-in fade-in duration-300">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setSelectedDayType(null)}></div>
          <div className="relative w-full max-w-sm bg-white dark:bg-slate-900 rounded-[2.5rem] p-8 shadow-2xl animate-in zoom-in-95 duration-300">
            <h3 className="text-xl font-black mb-2 tracking-tight">Agendar {selectedDayType.label}</h3>
            <p className="text-sm text-on-surface-variant mb-6">
              {(selectedDayType.id === 'vacation' || selectedDayType.id === 'home_office') 
                ? "Selecione o período desejado." 
                : "Escolha a data para o registro especial."}
            </p>
            
            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-on-surface-variant ml-1">
                  {(selectedDayType.id === 'vacation' || selectedDayType.id === 'home_office') ? "Data de Início" : "Data"}
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 material-symbols-outlined text-on-surface-variant">calendar_today</span>
                  <input 
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-2xl py-4 pl-12 pr-4 outline-none focus:border-primary transition-all font-bold"
                  />
                </div>
              </div>

              {(selectedDayType.id === 'vacation' || selectedDayType.id === 'home_office') && (
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-on-surface-variant ml-1">Data de Fim</label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 material-symbols-outlined text-on-surface-variant">event</span>
                    <input 
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-2xl py-4 pl-12 pr-4 outline-none focus:border-primary transition-all font-bold"
                    />
                  </div>
                </div>
              )}

              {selectedDayType.id === 'paid_off' && (
                <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-800 p-4 rounded-2xl border-2 border-slate-100 dark:border-slate-700">
                  <span className="text-sm font-bold">Folga Remunerada?</span>
                  <button 
                    onClick={() => setIsPaidOff(!isPaidOff)}
                    className={`w-12 h-6 rounded-full transition-all relative ${isPaidOff ? 'bg-primary' : 'bg-slate-300'}`}
                  >
                    <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${isPaidOff ? 'left-7' : 'left-1'}`}></div>
                  </button>
                </div>
              )}

              <button 
                onClick={handleSetSpecialDay}
                className="w-full bg-primary text-white font-black py-4 rounded-2xl shadow-lg shadow-primary/30 active:scale-95 transition-all"
              >
                Confirmar Registro
              </button>
              
              <button 
                onClick={() => setSelectedDayType(null)}
                className="w-full py-2 text-xs font-bold text-slate-400 uppercase tracking-widest hover:text-slate-600 transition-colors"
              >
                Desistir
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
