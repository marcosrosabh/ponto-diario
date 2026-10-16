"use client";

import React, { useState, useMemo } from "react";
import { TopAppBar } from "@/components/TopAppBar";
import { usePonto } from "@/context/PontoContext";
import { formatHoursToHHmm, toLocalDateString, parseLocalDate, calculateLogsHours } from "@/lib/utils";

export default function Finance() {
  const { logs, settings, dayNotes } = usePonto();
  const [viewType, setViewType] = useState<'week' | 'month'>('month');

  const now = new Date();

  // Date range calculations
  const { start, end } = useMemo(() => {
    if (viewType === 'week') {
      const d = new Date(now);
      const day = d.getDay();
      const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Monday
      const s = new Date(d.setDate(diff));
      s.setHours(0, 0, 0, 0);
      
      const e = new Date(s);
      e.setDate(s.getDate() + 6); // Sunday
      e.setHours(23, 59, 59, 999);
      
      return { start: s, end: e };
    } else {
      const s = new Date(now.getFullYear(), now.getMonth(), 1);
      s.setHours(0, 0, 0, 0);
      const e = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
      return { start: s, end: e };
    }
  }, [viewType]);

  // Consolidar todos os dias com registros ou notas no período
  const dayDetails = useMemo(() => {
    // Mapeia logs por data local
    const logsMap: Record<string, typeof logs> = {};
    logs.forEach(log => {
      const dStr = toLocalDateString(log.timestamp);
      const logDate = parseLocalDate(dStr);
      if (logDate.getTime() >= start.getTime() && logDate.getTime() <= end.getTime()) {
        if (!logsMap[dStr]) logsMap[dStr] = [];
        logsMap[dStr].push(log);
      }
    });

    // Mapeia notas do período
    const notesMap: Record<string, string> = {};
    dayNotes.forEach(note => {
      const noteDate = parseLocalDate(note.date);
      if (noteDate.getTime() >= start.getTime() && noteDate.getTime() <= end.getTime()) {
        notesMap[note.date] = note.type;
      }
    });

    const allDates = Array.from(new Set([...Object.keys(logsMap), ...Object.keys(notesMap)])).sort();

    return allDates.map(dateStr => {
      const dayLogs = logsMap[dateStr] || [];
      const noteType = notesMap[dateStr];
      const workedHours = calculateLogsHours(dayLogs);
      
      const dateObj = parseLocalDate(dateStr);
      const dayNum = dateObj.getDate();
      const weekDay = dateObj.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '').toUpperCase();

      let paidHours = 0;
      let hasTransport = false;
      let label = "Presencial";
      let badgeColor = "bg-primary/10 text-primary border-primary/20";
      let icon = "apartment";

      if (noteType === 'holiday') {
        // Feriado: remunerado 4hs (ou mais se trabalhou), NUNCA cobra transporte
        paidHours = Math.max(settings.dailyWorkload, workedHours);
        hasTransport = false;
        label = "Feriado";
        badgeColor = "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20";
        icon = "celebration";
      } else if (noteType === 'vacation') {
        paidHours = settings.dailyWorkload;
        hasTransport = false;
        label = "Férias";
        badgeColor = "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20";
        icon = "beach_access";
      } else if (noteType === 'paid_off') {
        paidHours = settings.dailyWorkload;
        hasTransport = false;
        label = "Folga Rem.";
        badgeColor = "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20";
        icon = "event_available";
      } else if (noteType === 'unpaid_off') {
        paidHours = 0;
        hasTransport = false;
        label = "Folga";
        badgeColor = "bg-slate-500/10 text-slate-500 border-slate-500/20";
        icon = "event_busy";
      } else if (noteType === 'absence') {
        paidHours = 0;
        hasTransport = false;
        label = "Falta";
        badgeColor = "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20";
        icon = "cancel";
      } else if (noteType === 'home_office') {
        paidHours = workedHours;
        hasTransport = false;
        label = "Home Office";
        badgeColor = "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20";
        icon = "home_work";
      } else {
        // Dia normal de escritório presencial
        paidHours = workedHours;
        hasTransport = dayLogs.length > 0;
        label = "Escritório";
        badgeColor = "bg-primary/10 text-primary border-primary/20";
        icon = "apartment";
      }

      const daySalary = paidHours * settings.hourlyRate;
      const dayTransport = hasTransport ? settings.transportRate : 0;
      const dayTotal = daySalary + dayTransport;

      return {
        dateStr,
        dayNum,
        weekDay,
        noteType,
        dayLogs,
        workedHours,
        paidHours,
        hasTransport,
        daySalary,
        dayTransport,
        dayTotal,
        label,
        badgeColor,
        icon,
      };
    });
  }, [logs, dayNotes, start, end, settings]);

  const totalPaidHours = dayDetails.reduce((acc, d) => acc + d.paidHours, 0);
  const transportDays = dayDetails.filter(d => d.hasTransport).length;
  const earnings = totalPaidHours * settings.hourlyRate;
  const transport = transportDays * settings.transportRate;
  const grandTotal = earnings + transport;

  return (
    <main className="min-h-screen bg-background pb-32">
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
                R$ {grandTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </h2>
            </div>
            <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
              <span className="material-symbols-outlined">account_balance</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 border-t border-white/10 pt-4">
            <div>
              <p className="text-[10px] uppercase font-bold opacity-70">Salário / Horas</p>
              <p className="font-bold tabular-nums">R$ {earnings.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase font-bold opacity-70">Transporte ({transportDays} dias)</p>
              <p className="font-bold tabular-nums">R$ {transport.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
            </div>
          </div>
        </section>

        {/* Detailed Breakdown */}
        <section className="space-y-4">
          <h3 className="font-bold text-lg px-1">Resumo do Período</h3>
          <div className="card space-y-4">
            <div className="flex justify-between items-center py-2 border-b border-outline-variant/20">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-primary">timer</span>
                <span className="text-sm font-medium">Horas Remuneradas</span>
              </div>
              <span className="font-bold tabular-nums">{formatHoursToHHmm(totalPaidHours)}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-outline-variant/20">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-primary">local_taxi</span>
                <span className="text-sm font-medium">Auxílio Transporte</span>
              </div>
              <span className="font-bold tabular-nums">{transportDays} dias (R$ {transport.toLocaleString('pt-BR', { minimumFractionDigits: 2 })})</span>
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

        {/* Detalhamento Diário */}
        <section className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <h3 className="font-bold text-lg">Detalhamento dos Dias</h3>
            <span className="text-xs font-bold text-on-surface-variant">
              {dayDetails.length} {dayDetails.length === 1 ? 'dia' : 'dias'}
            </span>
          </div>

          {dayDetails.length === 0 ? (
            <div className="card p-8 text-center text-on-surface-variant opacity-60">
              <span className="material-symbols-outlined text-4xl mb-2">calendar_today</span>
              <p className="text-sm font-bold">Nenhum registro ou dia cadastrado no período.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {dayDetails.map(day => (
                <div 
                  key={day.dateStr}
                  className={`card p-4 flex items-center justify-between transition-all ${
                    day.noteType === 'holiday' 
                      ? 'border-2 border-indigo-500/30 bg-indigo-50/30 dark:bg-indigo-950/20' 
                      : ''
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-2xl bg-surface-variant/50 border border-outline-variant/20 flex flex-col items-center justify-center flex-shrink-0">
                      <span className="text-[9px] font-black uppercase text-on-surface-variant leading-none">{day.weekDay}</span>
                      <span className="text-base font-black text-on-surface leading-tight mt-0.5">{day.dayNum}</span>
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-sm text-on-surface truncate">
                          {parseLocalDate(day.dateStr).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                        </h4>
                        <span className={`inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md border ${day.badgeColor}`}>
                          <span className="material-symbols-outlined text-[12px]">{day.icon}</span>
                          {day.label}
                        </span>
                      </div>
                      <p className="text-xs text-on-surface-variant font-medium mt-0.5">
                        {formatHoursToHHmm(day.paidHours)} remuneradas
                        {day.hasTransport ? ` • Transporte: R$ ${settings.transportRate}` : ' • Sem transporte'}
                      </p>
                    </div>
                  </div>

                  <div className="text-right flex-shrink-0 pl-2">
                    <span className="text-sm font-black text-primary tabular-nums block">
                      R$ {day.dayTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </span>
                    <span className="text-[10px] text-on-surface-variant font-bold opacity-60">
                      {day.paidHours > 0 ? `R$ ${day.daySalary.toFixed(2)} hrs` : 'R$ 0,00'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Info Alert */}
        <div className="p-4 rounded-xl bg-primary/5 border border-primary/10 flex gap-3">
          <span className="material-symbols-outlined text-primary">info</span>
          <p className="text-xs text-on-surface-variant">
            Feriados e folgas remuneradas são calculados com 4h de remuneração sem cobrança de transporte. O transporte é cobrado apenas em dias presenciais no escritório.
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
