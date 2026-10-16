"use client";

import React, { useState, useMemo } from "react";
import { TopAppBar } from "@/components/TopAppBar";
import { usePonto, PontoLog, LogType, LogMarker } from "@/context/PontoContext";
import { formatHoursToHHmm } from "@/lib/utils";

interface DaySummary {
  date: string;
  dayNum: number;
  weekDay: string;
  fullDate: string;
  firstIn: number | null;
  lastOut: number | null;
  workedHours: number;
  balanceHours: number;
  logs: PontoLog[];
  specialType: string | null;
}

export default function History() {
  const { logs, updateLog, deleteLog, registerPonto, setDayType, dayNotes, settings } = usePonto();
  const [expandedDay, setExpandedDay] = useState<string | null>(null);
  const [editingLog, setEditingLog] = useState<PontoLog | null>(null);
  const [editForm, setEditForm] = useState<{ type: LogType; marker: LogMarker; time: string; date: string; workLocation: 'office' | 'home_office' }>({
    type: 'in', marker: 'work', time: '', date: new Date().toISOString().split('T')[0], workLocation: 'office'
  });
  const [showAddModal, setShowAddModal] = useState(false);

  const calculateDayHours = (dayLogs: PontoLog[]) => {
    const sorted = [...dayLogs].sort((a, b) => a.timestamp - b.timestamp);
    let dayMins = 0, lastIn = 0, pauseMins = 0, inPause = false, pauseStart = 0;
    sorted.forEach(l => {
      if (l.type === 'in') lastIn = l.timestamp;
      if (l.type === 'out' && lastIn) { dayMins += (l.timestamp - lastIn) / 60000; lastIn = 0; }
      if (l.type === 'pause_start') { pauseStart = l.timestamp; inPause = true; }
      if (l.type === 'pause_end' && inPause) { pauseMins += (l.timestamp - pauseStart) / 60000; inPause = false; }
    });
    return (dayMins - pauseMins) / 60;
  };

  const daySummaries = useMemo<DaySummary[]>(() => {
    const grouped: Record<string, PontoLog[]> = {};
    const allDates = new Set<string>();

    logs.forEach(log => {
      const dateObj = new Date(log.timestamp);
      const d = `${dateObj.getFullYear()}-${(dateObj.getMonth() + 1).toString().padStart(2, '0')}-${dateObj.getDate().toString().padStart(2, '0')}`;
      allDates.add(d);
      if (!grouped[d]) grouped[d] = [];
      grouped[d].push(log);
    });

    dayNotes.forEach(note => {
      allDates.add(note.date);
      if (!grouped[note.date]) grouped[note.date] = [];
    });

    return Array.from(allDates)
      .sort((a, b) => b.localeCompare(a))
      .map(date => {
        const dayLogs = grouped[date] || [];
        const sorted = [...dayLogs].sort((a, b) => a.timestamp - b.timestamp);
        const [y, m, d] = date.split('-').map(Number);
        const dateObj = new Date(y, m - 1, d, 12, 0, 0);
        const firstIn = sorted.find(l => l.type === 'in')?.timestamp ?? null;
        const lastOut = [...sorted].reverse().find(l => l.type === 'out')?.timestamp ?? null;
        const rawWorkedHours = calculateDayHours(dayLogs);
        const note = dayNotes.find(n => n.date === date);

        // Feriado, férias e folga remunerada garantem no mínimo a carga horária diária (4h)
        const isPaidSpecial = note?.type === 'holiday' || note?.type === 'vacation' || note?.type === 'paid_off';
        const workedHours = isPaidSpecial ? Math.max(settings.dailyWorkload, rawWorkedHours) : rawWorkedHours;
        const balanceHours = workedHours - settings.dailyWorkload;

        return {
          date,
          dayNum: dateObj.getDate(),
          weekDay: dateObj.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', ''),
          fullDate: dateObj.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }),
          firstIn, lastOut, workedHours,
          balanceHours,
          logs: sorted,
          specialType: note?.type ?? null,
        };
      });
  }, [logs, dayNotes, settings.dailyWorkload]);

  const getSpecialLabel = (type: string | null) => {
    const map: Record<string, { label: string; icon: string; color: string }> = {
      home_office: { label: 'Home Office', icon: 'home_work', color: 'text-amber-600 bg-amber-50 dark:bg-amber-500/10' },
      holiday: { label: 'Feriado', icon: 'celebration', color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-500/10' },
      vacation: { label: 'Férias', icon: 'beach_access', color: 'text-cyan-600 bg-cyan-50 dark:bg-cyan-500/10' },
      paid_off: { label: 'Folga Rem.', icon: 'event_available', color: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-500/10' },
      unpaid_off: { label: 'Folga', icon: 'event_busy', color: 'text-slate-500 bg-slate-50 dark:bg-slate-500/10' },
      absence: { label: 'Falta', icon: 'cancel', color: 'text-rose-600 bg-rose-50 dark:bg-rose-500/10' },
    };
    return type ? map[type] : null;
  };

  const getLogInfo = (type: LogType, marker?: LogMarker) => {
    if (marker === 'lunch') return { label: 'Almoço', icon: 'restaurant', color: 'text-orange-500', bg: 'bg-orange-500/10' };
    if (marker === 'snack') return { label: 'Lanche', icon: 'coffee', color: 'text-amber-500', bg: 'bg-amber-500/10' };
    switch (type) {
      case 'in': return { label: 'Entrada', icon: 'login', color: 'text-primary', bg: 'bg-primary/10' };
      case 'out': return { label: 'Saída', icon: 'logout', color: 'text-rose-500', bg: 'bg-rose-500/10' };
      case 'pause_start': return { label: 'Início Pausa', icon: 'pause', color: 'text-amber-500', bg: 'bg-amber-500/10' };
      case 'pause_end': return { label: 'Retorno', icon: 'play_arrow', color: 'text-emerald-500', bg: 'bg-emerald-500/10' };
      default: return { label: 'Ponto', icon: 'push_pin', color: 'text-primary', bg: 'bg-primary/10' };
    }
  };

  const startEdit = (log: PontoLog) => {
    const d = new Date(log.timestamp);
    const logDate = d.toISOString().split('T')[0];
    const isHO = dayNotes.some(n => n.date === logDate && n.type === 'home_office');
    setEditingLog(log);
    setEditForm({
      type: log.type, marker: log.marker || 'work',
      time: `${d.getHours().toString().padStart(2, "0")}:${d.getMinutes().toString().padStart(2, "0")}`,
      date: logDate, workLocation: isHO ? 'home_office' : 'office'
    });
  };

  const handleAddLog = async () => {
    const [hours, minutes] = editForm.time.split(':').map(Number);
    const date = new Date(editForm.date + 'T00:00:00');
    date.setHours(hours, minutes, 0, 0);
    await registerPonto(editForm.type, editForm.marker, date.getTime());
    if (editForm.workLocation === 'home_office') {
      setDayType(editForm.date, 'home_office');
    } else if (dayNotes.some(n => n.date === editForm.date && n.type === 'home_office')) {
      setDayType(editForm.date, 'work');
    }
    setShowAddModal(false);
    setEditForm({ type: 'in', marker: 'work', time: '', date: new Date().toISOString().split('T')[0], workLocation: 'office' });
  };

  const handleSaveEdit = () => {
    if (!editingLog) return;
    const [hours, minutes] = editForm.time.split(':').map(Number);
    const targetDate = editForm.date;
    const newDate = new Date(targetDate + 'T00:00:00');
    newDate.setHours(hours, minutes, 0, 0);
    updateLog(editingLog.id, { type: editForm.type, marker: editForm.marker, timestamp: newDate.getTime() });
    if (editForm.workLocation === 'home_office') {
      setDayType(targetDate, 'home_office');
    } else if (dayNotes.some(n => n.date === targetDate && n.type === 'home_office')) {
      setDayType(targetDate, 'work');
    }
    setEditingLog(null);
  };

  const handleDelete = (id: string) => {
    if (confirm("Tem certeza que deseja excluir este registro?")) deleteLog(id);
  };

  const fmtTime = (ts: number) => new Date(ts).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

  const LocationSelector = () => (
    <div className="space-y-1">
      <label className="text-[10px] font-black text-on-surface-variant uppercase ml-1 tracking-widest opacity-60">Local de Trabalho</label>
      <div className="flex gap-3">
        {(['office', 'home_office'] as const).map(loc => (
          <button key={loc} type="button"
            onClick={() => setEditForm(prev => ({ ...prev, workLocation: loc }))}
            className={`flex-1 p-4 rounded-2xl border-2 font-bold text-sm flex items-center justify-center gap-2 transition-all ${
              editForm.workLocation === loc
                ? loc === 'office' ? 'border-primary bg-primary/10 text-primary' : 'border-amber-500 bg-amber-500/10 text-amber-600'
                : 'border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-on-surface-variant'
            }`}>
            <span className="material-symbols-outlined text-lg">{loc === 'office' ? 'apartment' : 'home_work'}</span>
            {loc === 'office' ? 'Escritório' : 'Home Office'}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <main className="min-h-screen bg-background pb-32">
      <TopAppBar title="Histórico" />

      <div className="max-w-xl mx-auto px-4 py-6 space-y-3">
        {/* Add Manual Button */}
        <button
          onClick={() => {
            const now = new Date();
            const todayStr = now.toISOString().split('T')[0];
            const isHO = dayNotes.some(n => n.date === todayStr && n.type === 'home_office');
            setEditForm({
              type: 'in', marker: 'work',
              time: `${now.getHours().toString().padStart(2, "0")}:${now.getMinutes().toString().padStart(2, "0")}`,
              date: todayStr, workLocation: isHO ? 'home_office' : 'office'
            });
            setShowAddModal(true);
          }}
          className="w-full py-4 bg-primary text-white rounded-2xl font-black flex items-center justify-center gap-2 active:scale-95 transition-all shadow-lg shadow-primary/20"
        >
          <span className="material-symbols-outlined">add_circle</span>
          ADICIONAR REGISTRO MANUAL
        </button>

        {/* Day Summary Cards */}
        {daySummaries.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-on-surface-variant opacity-50">
            <span className="material-symbols-outlined text-6xl">history</span>
            <p className="mt-4 font-bold">Nenhum registro encontrado.</p>
          </div>
        ) : (
          daySummaries.map((day) => {
            const isExpanded = expandedDay === day.date;
            const special = getSpecialLabel(day.specialType);
            const progressPercent = Math.min((day.workedHours / settings.dailyWorkload) * 100, 120);
            const isPositive = day.balanceHours >= 0;

            return (
              <div key={day.date} className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                {/* Day Card */}
                <button
                  onClick={() => setExpandedDay(isExpanded ? null : day.date)}
                  className="w-full text-left card p-0 overflow-hidden transition-all active:scale-[0.98]"
                >
                  <div className="flex items-start gap-4 p-5">
                    {/* Calendar Icon */}
                    <div className="flex-shrink-0 w-14 h-14 rounded-2xl bg-primary/10 border-2 border-primary/20 flex flex-col items-center justify-center">
                      <span className="text-[10px] font-black text-primary uppercase leading-none">{day.weekDay}</span>
                      <span className="text-xl font-black text-primary leading-none mt-0.5">{day.dayNum}</span>
                    </div>

                    {/* Day Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <h4 className="font-black text-sm text-on-surface tracking-tight">{day.fullDate}</h4>
                        <span className={`material-symbols-outlined text-lg transition-transform duration-300 text-on-surface-variant ${isExpanded ? 'rotate-180' : ''}`}>
                          expand_more
                        </span>
                      </div>

                      {/* Special Tag */}
                      {special && (
                        <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wider mb-1.5 ${special.color}`}>
                          <span className="material-symbols-outlined text-xs">{special.icon}</span>
                          {special.label}
                        </div>
                      )}

                      {/* Entry/Exit Times */}
                      <div className="flex items-center gap-3 text-sm tabular-nums">
                        <span className="flex items-center gap-1">
                          <span className="text-primary font-black">→</span>
                          <span className="font-bold">{day.firstIn ? fmtTime(day.firstIn) : '--:--'}</span>
                        </span>
                        <span className="flex items-center gap-1">
                          <span className="text-rose-500 font-black">←</span>
                          <span className="font-bold">{day.lastOut ? fmtTime(day.lastOut) : '--:--'}</span>
                        </span>
                      </div>

                      {/* Worked + Balance */}
                      <div className="flex items-center gap-4 mt-1 text-xs">
                        <span className="font-black text-on-surface-variant">
                          Trab.: <span className="text-on-surface">{formatHoursToHHmm(day.workedHours)}</span>
                        </span>
                        <span className="font-black text-on-surface-variant">
                          Saldo:{' '}
                          <span className={isPositive ? 'text-emerald-600' : 'text-rose-500'}>
                            {isPositive ? '+' : '-'}{formatHoursToHHmm(Math.abs(day.balanceHours))}
                          </span>
                        </span>
                      </div>

                      {/* Progress Bar */}
                      <div className="mt-2.5 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-700 ${
                            progressPercent >= 100 ? 'bg-emerald-500' : 'bg-primary'
                          }`}
                          style={{ width: `${Math.min(progressPercent, 100)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </button>

                {/* Expanded Logs */}
                {isExpanded && (
                  <div className="mt-1 card p-4 space-y-2 animate-in slide-in-from-top-2 fade-in duration-300 border-l-4 border-primary/30">
                    <p className="text-[10px] font-black text-on-surface-variant uppercase tracking-widest mb-3 flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-sm text-primary">timeline</span>
                      Registros do dia
                    </p>
                    {day.logs.length === 0 ? (
                      <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl text-xs font-bold text-on-surface-variant text-center">
                        {special ? `${special.label} registrado (4h remuneradas).` : 'Nenhum ponto batido neste dia.'}
                      </div>
                    ) : (
                      day.logs.map(log => {
                        const info = getLogInfo(log.type, log.marker);
                        return (
                          <div key={log.id} className="flex items-center justify-between bg-slate-50 dark:bg-slate-800/50 rounded-xl p-3">
                            <div className="flex items-center gap-3">
                              <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${info.bg} ${info.color}`}>
                                <span className="material-symbols-outlined text-lg">{info.icon}</span>
                              </div>
                              <div>
                                <h5 className="font-bold text-xs">{info.label}</h5>
                                <p className="text-[10px] text-on-surface-variant font-bold tabular-nums">{fmtTime(log.timestamp)}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-1">
                              <button onClick={(e) => { e.stopPropagation(); startEdit(log); }}
                                className="w-8 h-8 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
                                <span className="material-symbols-outlined text-base">edit</span>
                              </button>
                              <button onClick={(e) => { e.stopPropagation(); handleDelete(log.id); }}
                                className="w-8 h-8 rounded-full flex items-center justify-center text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors">
                                <span className="material-symbols-outlined text-base">delete</span>
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 animate-in fade-in duration-300">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowAddModal(false)} />
          <div className="relative w-full max-w-sm bg-white dark:bg-slate-900 rounded-[2.5rem] p-8 shadow-2xl animate-in zoom-in-95 duration-300">
            <h3 className="text-xl font-black mb-6 tracking-tight text-center">Novo Registro</h3>
            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-black text-on-surface-variant uppercase ml-1 tracking-widest opacity-60">Data</label>
                <input type="date" value={editForm.date}
                  onChange={(e) => setEditForm(prev => ({ ...prev, date: e.target.value }))}
                  className="w-full bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-2xl p-4 outline-none focus:border-primary transition-all font-bold" />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black text-on-surface-variant uppercase ml-1 tracking-widest opacity-60">Horário</label>
                <input type="time" value={editForm.time}
                  onChange={(e) => setEditForm(prev => ({ ...prev, time: e.target.value }))}
                  className="w-full bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-2xl p-4 outline-none focus:border-primary transition-all font-black text-xl tabular-nums" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-on-surface-variant uppercase ml-1 tracking-widest opacity-60">Tipo</label>
                  <select value={editForm.type} onChange={(e) => setEditForm(prev => ({ ...prev, type: e.target.value as LogType }))}
                    className="w-full bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-2xl p-4 outline-none focus:border-primary transition-all font-bold">
                    <option value="in">Entrada</option>
                    <option value="out">Saída</option>
                    <option value="pause_start">Pausa</option>
                    <option value="pause_end">Retorno</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-on-surface-variant uppercase ml-1 tracking-widest opacity-60">Marcador</label>
                  <select value={editForm.marker} onChange={(e) => setEditForm(prev => ({ ...prev, marker: e.target.value as LogMarker }))}
                    className="w-full bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-2xl p-4 outline-none focus:border-primary transition-all font-bold">
                    <option value="work">Trabalho</option>
                    <option value="lunch">Almoço</option>
                    <option value="snack">Lanche</option>
                  </select>
                </div>
              </div>
              <LocationSelector />
              <button onClick={handleAddLog}
                className="w-full bg-primary text-white font-black py-4 rounded-2xl shadow-lg shadow-primary/30 mt-4 active:scale-95 transition-all">
                ADICIONAR REGISTRO
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editingLog && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 animate-in fade-in duration-300">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setEditingLog(null)} />
          <div className="relative w-full max-w-sm bg-white dark:bg-slate-900 rounded-[2.5rem] p-8 shadow-2xl animate-in zoom-in-95 duration-300">
            <h3 className="text-xl font-black mb-6 tracking-tight text-center">Editar Registro</h3>
            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-black text-on-surface-variant uppercase ml-1 tracking-widest opacity-60">Data</label>
                <input type="date" value={editForm.date}
                  onChange={(e) => setEditForm(prev => ({ ...prev, date: e.target.value }))}
                  className="w-full bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-2xl p-4 outline-none focus:border-primary transition-all font-bold" />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black text-on-surface-variant uppercase ml-1 tracking-widest opacity-60">Horário</label>
                <input type="time" value={editForm.time}
                  onChange={(e) => setEditForm(prev => ({ ...prev, time: e.target.value }))}
                  className="w-full bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-2xl p-4 outline-none focus:border-primary transition-all font-black text-xl tabular-nums" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-on-surface-variant uppercase ml-1 tracking-widest opacity-60">Tipo</label>
                  <select value={editForm.type} onChange={(e) => setEditForm(prev => ({ ...prev, type: e.target.value as LogType }))}
                    className="w-full bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-2xl p-4 outline-none focus:border-primary transition-all font-bold">
                    <option value="in">Entrada</option>
                    <option value="out">Saída</option>
                    <option value="pause_start">Início de Pausa</option>
                    <option value="pause_end">Fim de Pausa / Retorno</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-on-surface-variant uppercase ml-1 tracking-widest opacity-60">Marcador</label>
                  <select value={editForm.marker} onChange={(e) => setEditForm(prev => ({ ...prev, marker: e.target.value as LogMarker }))}
                    className="w-full bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-2xl p-4 outline-none focus:border-primary transition-all font-bold">
                    <option value="work">Trabalho Normal</option>
                    <option value="lunch">Almoço</option>
                    <option value="snack">Lanche</option>
                    <option value="other">Outro</option>
                  </select>
                </div>
              </div>
              <LocationSelector />
              <button onClick={handleSaveEdit}
                className="w-full bg-primary text-white font-black py-4 rounded-2xl shadow-lg shadow-primary/30 active:scale-95 transition-all flex items-center justify-center gap-2">
                <span className="material-symbols-outlined">check_circle</span>
                SALVAR ALTERAÇÕES
              </button>
              <button onClick={() => setEditingLog(null)}
                className="w-full py-2 text-xs font-black text-slate-400 uppercase tracking-widest hover:text-slate-600 transition-colors">
                DESCARTAR
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
