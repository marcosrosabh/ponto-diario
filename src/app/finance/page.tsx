"use client";

import React from "react";
import { TopAppBar } from "@/components/TopAppBar";
import { usePonto } from "@/context/PontoContext";
import { formatHoursToHHmm } from "@/lib/utils";

export default function Finance() {
  const { logs, settings, dayNotes } = usePonto();

  // Cálculo real baseado nos logs do mês atual
  const now = new Date();
  const [viewType, setViewType] = React.useState<'week' | 'month'>('month');

  // Date range calculations
  const getRange = () => {
    if (viewType === 'week') {
      const d = new Date(now);
      const day = d.getDay();
      const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Monday
      const start = new Date(d.setDate(diff));
      start.setHours(0, 0, 0, 0);
      
      const end = new Date(start);
      end.setDate(start.getDate() + 6); // Sunday
      end.setHours(23, 59, 59, 999);
      
      return { start, end };
    } else {
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
      return { start, end };
    }
  };

  const { start, end } = getRange();

  const filteredLogs = logs.filter(log => log.timestamp >= start.getTime() && log.timestamp <= end.getTime());
  const filteredNotes = dayNotes.filter(note => {
    const d = new Date(note.date + 'T00:00:00');
    return d.getTime() >= start.getTime() && d.getTime() <= end.getTime();
  });

  // Agrupar logs por dia para contar dias trabalhados (para transporte)
  const daysWithLogs = Array.from(new Set(filteredLogs.map(log => new Date(log.timestamp).toISOString().split('T')[0])));
  const transportDays = daysWithLogs.filter(date => 
    !filteredNotes.some(note => note.date === date && note.type === 'home_office')
  ).length;

  // Calcular horas totais
  let totalMinutes = 0;
  const logsByDay = filteredLogs.reduce((acc, log) => {
    const day = new Date(log.timestamp).toDateString();
    if (!acc[day]) acc[day] = [];
    acc[day].push(log);
    return acc;
  }, {} as Record<string, typeof logs>);

  Object.values(logsByDay).forEach(dayLogs => {
    const sorted = [...dayLogs].sort((a, b) => a.timestamp - b.timestamp);
    let dayMinutes = 0;
    let lastInTime = 0;
    let pauseTime = 0;
    let inPause = false;
    let pauseStart = 0;

    sorted.forEach(log => {
      if (log.type === 'in') lastInTime = log.timestamp;
      if (log.type === 'out' && lastInTime) {
        dayMinutes += (log.timestamp - lastInTime) / 60000;
        lastInTime = 0;
      }
      if (log.type === 'pause_start') {
        pauseStart = log.timestamp;
        inPause = true;
      }
      if (log.type === 'pause_end' && inPause) {
        pauseTime += (log.timestamp - pauseStart) / 60000;
        inPause = false;
      }
    });
    totalMinutes += (dayMinutes - pauseTime);
  });

  // Soma horas de dias remunerados (Feriado, Férias, Folga Remunerada)
  filteredNotes.forEach(note => {
    if (note.type === 'holiday' || note.type === 'vacation' || note.type === 'paid_off') {
      const hasLogs = filteredLogs.some(l => new Date(l.timestamp).toISOString().split('T')[0] === note.date);
      if (!hasLogs) {
        totalMinutes += settings.dailyWorkload * 60;
      }
    }
  });

  const hours = totalMinutes / 60;
  const earnings = hours * settings.hourlyRate;
  const transport = transportDays * settings.transportRate;

  return (
    <main className="min-h-screen bg-background">
      <TopAppBar title="Financeiro" />
      
      <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        
        {/* View Switcher */}
        <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl w-full">
          <button 
            onClick={() => setViewType('month')}
            className={`flex-1 py-2.5 rounded-xl text-xs font-black transition-all ${viewType === 'month' ? 'bg-white dark:bg-slate-700 shadow-sm text-primary' : 'text-on-surface-variant'}`}
          >
            MENSAL
          </button>
          <button 
            onClick={() => setViewType('week')}
            className={`flex-1 py-2.5 rounded-xl text-xs font-black transition-all ${viewType === 'week' ? 'bg-white dark:bg-slate-700 shadow-sm text-primary' : 'text-on-surface-variant'}`}
          >
            SEMANAL
          </button>
        </div>
        
        {/* Total Earnings Card */}
        <section className="card bg-primary text-white">
          <div className="flex justify-between items-start mb-4">
            <div>
              <span className="text-[10px] uppercase font-bold tracking-wider opacity-80">Saldo Total ({viewType === 'month' ? 'Mês' : 'Semana'})</span>
              <h2 className="text-3xl font-bold mt-1 tabular-nums">
                R$ {(earnings + transport).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </h2>
            </div>
            <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
              <span className="material-symbols-outlined">account_balance</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 border-t border-white/10 pt-4">
            <div>
              <p className="text-[10px] uppercase font-bold opacity-70">Salário</p>
              <p className="font-bold tabular-nums">R$ {earnings.toLocaleString('pt-BR')}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase font-bold opacity-70">Transporte</p>
              <p className="font-bold tabular-nums">R$ {transport.toLocaleString('pt-BR')}</p>
            </div>
          </div>
        </section>

        {/* Detailed Breakdown */}
        <section className="space-y-4">
          <h3 className="font-bold text-lg px-1">Detalhamento</h3>
          <div className="card space-y-4">
            <div className="flex justify-between items-center py-2 border-b border-outline-variant/20">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-primary">timer</span>
                <span className="text-sm font-medium">Horas Trabalhadas</span>
              </div>
              <span className="font-bold tabular-nums">{formatHoursToHHmm(hours)}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-outline-variant/20">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-primary">local_taxi</span>
                <span className="text-sm font-medium">Auxílio Transporte</span>
              </div>
              <span className="font-bold tabular-nums">{transportDays} dias</span>
            </div>
            <div className="flex justify-between items-center py-2">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-primary">payments</span>
                <span className="text-sm font-medium">Valor Hora</span>
              </div>
              <span className="font-bold tabular-nums">R$ {settings.hourlyRate}/h</span>
            </div>
          </div>
        </section>

        {/* Info Alert */}
        <div className="p-4 rounded-xl bg-primary/5 border border-primary/10 flex gap-3">
          <span className="material-symbols-outlined text-primary">info</span>
          <p className="text-xs text-on-surface-variant">
            Estes valores são baseados nos seus registros e nas configurações atuais. Lembre-se de conferir se todos os pontos foram batidos corretamente.
          </p>
        </div>

        {/* Report Button */}
        <section className="pb-8">
          <a 
            href="/reports"
            className="w-full bg-slate-900 text-white font-black py-4 rounded-2xl flex items-center justify-center gap-3 shadow-lg shadow-slate-200 dark:shadow-none active:scale-95 transition-all"
          >
            <span className="material-symbols-outlined">description</span>
            GERAR RELATÓRIO PDF
          </a>
        </section>
      </div>
    </main>
  );
}
