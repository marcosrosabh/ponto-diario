"use client";

import React, { useRef, useState } from "react";
import { TopAppBar } from "@/components/TopAppBar";
import { usePonto } from "@/context/PontoContext";
import { formatHoursToHHmm } from "@/lib/utils";

export default function Reports() {
  const { logs, settings, dayNotes } = usePonto();
  const [reportType, setReportType] = useState<'week' | 'month'>('week');
  const reportRef = useRef<HTMLDivElement>(null);

  const now = new Date();
  
  // Date range calculations
  const getRange = () => {
    if (reportType === 'week') {
      const d = new Date(now);
      const day = d.getDay();
      const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Monday
      const start = new Date(d.setDate(diff));
      start.setHours(0, 0, 0, 0);
      
      const end = new Date(start);
      end.setDate(start.getDate() + 5); // Saturday (as per user's "20 a 25" example)
      end.setHours(23, 59, 59, 999);
      
      return { start, end };
    } else {
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
      return { start, end };
    }
  };

  const { start, end } = getRange();

  const formatDateRange = () => {
    const startStr = start.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long' });
    const endStr = end.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long' });
    if (reportType === 'week') {
      const weekNumber = Math.ceil((start.getDate() + new Date(start.getFullYear(), start.getMonth(), 1).getDay()) / 7);
      return `Semana: ${start.getDate()} a ${end.getDate()} de ${start.toLocaleDateString('pt-BR', { month: 'long' })}`;
    }
    return `${start.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}`;
  };

  // Filter logs and notes
  const filteredLogs = logs.filter(log => log.timestamp >= start.getTime() && log.timestamp <= end.getTime());
  const filteredNotes = dayNotes.filter(note => {
    const d = new Date(note.date + 'T00:00:00').getTime();
    return d >= start.getTime() && d <= end.getTime();
  });

  const daysWithLogs = Array.from(new Set(filteredLogs.map(log => new Date(log.timestamp).toISOString().split('T')[0]))).sort();
  
  const transportDays = daysWithLogs.filter(date => 
    !filteredNotes.some(note => note.date === date && note.type === 'home_office')
  ).length;

  const calculateDayHours = (dayLogs: typeof logs) => {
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
    return (dayMins - pauseMins) / 60;
  };

  const logsByDay = filteredLogs.reduce((acc, log) => {
    const day = new Date(log.timestamp).toISOString().split('T')[0];
    if (!acc[day]) acc[day] = [];
    acc[day].push(log);
    return acc;
  }, {} as Record<string, typeof logs>);

  const hours = filteredLogs.length > 0 ? Object.values(logsByDay).reduce((acc, dayLogs) => acc + calculateDayHours(dayLogs), 0) : 0;
  
  let extraHours = 0;
  filteredNotes.forEach(note => {
    if (note.type === 'holiday' || note.type === 'vacation' || note.type === 'paid_off') {
      const hasLogs = filteredLogs.some(l => new Date(l.timestamp).toISOString().split('T')[0] === note.date);
      if (!hasLogs) {
        extraHours += settings.dailyWorkload;
      }
    }
  });

  const totalHours = hours + extraHours;
  const earnings = totalHours * settings.hourlyRate;
  const transport = transportDays * settings.transportRate;
  const grandTotal = earnings + transport;

  const handlePrint = () => {
    window.print();
  };

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950 pb-20 print:bg-white print:pb-0">
      <div className="print:hidden">
        <TopAppBar title="Relatório de Horas" />
      </div>

      <div className="max-w-4xl mx-auto p-4 sm:p-8">
        
        {/* Controls */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-sm mb-8 print:hidden flex flex-col sm:flex-row justify-between items-center gap-6 border border-slate-100 dark:border-slate-800">
          <div className="flex bg-slate-100 dark:bg-slate-800 p-1.5 rounded-2xl w-full sm:w-auto">
            <button 
              onClick={() => setReportType('week')}
              className={`flex-1 sm:flex-none px-6 py-2.5 rounded-xl text-xs font-black transition-all ${reportType === 'week' ? 'bg-white dark:bg-slate-700 shadow-sm text-primary' : 'text-on-surface-variant'}`}
            >
              ESTA SEMANA
            </button>
            <button 
              onClick={() => setReportType('month')}
              className={`flex-1 sm:flex-none px-6 py-2.5 rounded-xl text-xs font-black transition-all ${reportType === 'month' ? 'bg-white dark:bg-slate-700 shadow-sm text-primary' : 'text-on-surface-variant'}`}
            >
              ESTE MÊS
            </button>
          </div>
          
          <button 
            onClick={handlePrint}
            className="w-full sm:w-auto bg-primary text-white px-8 py-3.5 rounded-2xl font-black flex items-center justify-center gap-2 shadow-xl shadow-primary/20 active:scale-95 transition-all"
          >
            <span className="material-symbols-outlined">picture_as_pdf</span>
            IMPRIMIR / PDF
          </button>
        </div>

        {/* Report Document */}
        <div 
          ref={reportRef}
          className="bg-white dark:bg-slate-900 rounded-[2.5rem] shadow-2xl overflow-hidden print:shadow-none print:rounded-none print:dark:bg-white print:text-black"
        >
          {/* Header */}
          <div className="bg-slate-900 p-8 sm:p-12 text-white flex flex-col sm:flex-row justify-between items-start gap-8 print:bg-slate-50 print:text-black print:border-b-2 print:border-slate-200">
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-primary flex items-center justify-center shadow-xl">
                  <span className="material-symbols-outlined text-3xl">history_edu</span>
                </div>
                <div>
                  <h1 className="text-xl font-black uppercase tracking-tighter leading-none">Relatório de Horas</h1>
                  <p className="text-primary font-bold text-sm tracking-tight mt-1 uppercase print:text-slate-900">{formatDateRange()}</p>
                </div>
              </div>
              <div className="pt-4 border-t border-white/10 space-y-1 print:border-black/10">
                <p className="text-[10px] opacity-60 uppercase font-black tracking-widest">Estagiário</p>
                <p className="text-xl font-bold">{settings.userName}</p>
              </div>
            </div>

            <div className="text-right sm:text-right w-full sm:w-auto space-y-6">
              <div className="space-y-1">
                <p className="text-[10px] opacity-60 uppercase font-black tracking-widest">Data de Emissão</p>
                <p className="font-bold">{new Date().toLocaleDateString('pt-BR')}</p>
              </div>
              <div className="bg-white/10 p-4 rounded-2xl inline-block border border-white/10 print:bg-slate-900 print:text-white">
                <p className="text-[10px] uppercase font-black tracking-widest mb-1 opacity-70">Total a Receber</p>
                <p className="text-2xl font-black tabular-nums">R$ {grandTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
              </div>
            </div>
          </div>

          {/* Summary Cards */}
          <div className="p-8 sm:p-12">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-12">
              <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700">
                <p className="text-[10px] font-black opacity-40 uppercase tracking-widest mb-1">Horas Totais</p>
                <p className="text-lg font-black tabular-nums">{formatHoursToHHmm(totalHours)}</p>
              </div>
              <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700">
                <p className="text-[10px] font-black opacity-40 uppercase tracking-widest mb-1">Valor/Hora</p>
                <p className="text-lg font-black tabular-nums">R$ {settings.hourlyRate}</p>
              </div>
              <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700">
                <p className="text-[10px] font-black opacity-40 uppercase tracking-widest mb-1">Transporte</p>
                <p className="text-lg font-black tabular-nums">{transportDays} dias</p>
              </div>
              <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700">
                <p className="text-[10px] font-black opacity-40 uppercase tracking-widest mb-1">Taxa Transp.</p>
                <p className="text-lg font-black tabular-nums">R$ {settings.transportRate}</p>
              </div>
            </div>

            {/* Table */}
            <div className="space-y-4">
              <h3 className="text-base font-black tracking-tight border-b-4 border-primary inline-block pb-1 mb-4">Detalhamento Diário</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b-2 border-slate-100 dark:border-slate-800">
                      <th className="py-4 text-[10px] font-black uppercase tracking-widest opacity-40">Data</th>
                      <th className="py-4 text-[10px] font-black uppercase tracking-widest opacity-40">Entrada</th>
                      <th className="py-4 text-[10px] font-black uppercase tracking-widest opacity-40">Saída</th>
                      <th className="py-4 text-[10px] font-black uppercase tracking-widest opacity-40">Total</th>
                      <th className="py-4 text-[10px] font-black uppercase tracking-widest opacity-40">Observação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {daysWithLogs.map(date => {
                      const dayLogs = logsByDay[date] || [];
                      const sorted = [...dayLogs].sort((a, b) => a.timestamp - b.timestamp);
                      const dayHours = calculateDayHours(dayLogs);
                      const note = filteredNotes.find(n => n.date === date);
                      
                      return (
                        <tr key={date} className="border-b border-slate-50 dark:border-slate-800/50 hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-colors">
                          <td className="py-4 font-bold text-sm">
                            {new Date(date + 'T00:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}
                          </td>
                          <td className="py-4 text-sm tabular-nums">
                            {sorted.find(l => l.type === 'in')?.timestamp ? new Date(sorted.find(l => l.type === 'in')!.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '-'}
                          </td>
                          <td className="py-4 text-sm tabular-nums">
                            {sorted.filter(l => l.type === 'out').pop()?.timestamp ? new Date(sorted.filter(l => l.type === 'out').pop()!.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '-'}
                          </td>
                          <td className="py-4 font-black text-sm tabular-nums text-primary">{formatHoursToHHmm(dayHours)}</td>
                          <td className="py-4 text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
                            {note?.type === 'home_office' ? 'Home Office' : 
                             note?.type === 'holiday' ? 'Feriado' : 
                             note?.type === 'vacation' ? 'Férias' : 
                             note?.type === 'paid_off' ? 'Folga Rem.' : 'ESCRITÓRIO'}
                          </td>
                        </tr>
                      );
                    })}
                    {/* Add rows for special days with no logs but are paid */}
                    {filteredNotes.filter(n => (n.type === 'holiday' || n.type === 'vacation' || n.type === 'paid_off') && !daysWithLogs.includes(n.date)).map(note => (
                      <tr key={note.date} className="border-b border-slate-50 dark:border-slate-800/50 italic bg-primary/5">
                        <td className="py-4 font-bold text-sm">
                          {new Date(note.date + 'T00:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}
                        </td>
                        <td className="py-4 text-sm">-</td>
                        <td className="py-4 text-sm">-</td>
                        <td className="py-4 font-black text-sm tabular-nums text-primary">{formatHoursToHHmm(settings.dailyWorkload)}</td>
                        <td className="py-4 text-[10px] font-bold uppercase tracking-wider text-primary">
                          {note.type === 'holiday' ? 'Feriado' : 
                           note.type === 'vacation' ? 'Férias' : 'Folga Rem.'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        <p className="mt-8 text-center text-[10px] font-black text-on-surface-variant opacity-20 uppercase tracking-[0.3em] print:hidden">
          Sistema Chronos Financial
        </p>

      </div>

      <style jsx global>{`
        @media print {
          @page {
            margin: 1cm;
          }
          body {
            background-color: white !important;
          }
          .print\\:hidden {
            display: none !important;
          }
          .max-w-4xl {
            max-width: 100% !important;
            padding: 0 !important;
          }
          .rounded-\\[2\\.5rem\\], .rounded-3xl, .rounded-2xl {
            border-radius: 0 !important;
          }
          .shadow-2xl, .shadow-sm, .shadow-xl {
            box-shadow: none !important;
          }
          .bg-slate-900 {
            background-color: #f8fafc !important;
            color: black !important;
          }
          .print\\:bg-slate-50 {
            background-color: #f8fafc !important;
          }
          .print\\:text-black {
            color: black !important;
          }
          .print\\:border-b-2 {
            border-bottom-width: 2px !important;
          }
          .print\\:bg-slate-900 {
            background-color: #0f172a !important;
            color: white !important;
          }
        }
      `}</style>
    </main>
  );
}
