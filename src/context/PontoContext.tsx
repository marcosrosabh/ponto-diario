"use client";

import React, { createContext, useContext, useState, useEffect } from "react";

export type LogType = "in" | "out" | "pause_start" | "pause_end";
export type LogMarker = "work" | "lunch" | "snack" | "other";
export type DayType = "work" | "holiday" | "vacation" | "paid_off" | "unpaid_off" | "absence" | "home_office";

export interface PontoLog {
  id: string;
  type: LogType;
  marker?: LogMarker;
  timestamp: number;
  location?: {
    lat: number;
    lng: number;
  };
  address?: string;
  note?: string;
}

export interface DayNote {
  date: string; // YYYY-MM-DD
  type: DayType;
}

interface PontoSettings {
  hourlyRate: number;
  transportRate: number;
  userName: string;
  profilePic?: string;
  dailyWorkload: number; // in hours
  password?: string;
}

interface PontoContextType {
  isTracking: boolean;
  isPaused: boolean;
  isAuthenticated: boolean;
  startTime: number | null;
  pauseStartTime: number | null;
  logs: PontoLog[];
  dayNotes: DayNote[];
  settings: PontoSettings;
  login: (password: string) => boolean;
  logout: () => void;
  registerPonto: (type: LogType, marker?: LogMarker, customTime?: number, note?: string) => Promise<void>;
  updateSettings: (settings: Partial<PontoSettings>) => void;
  setDayType: (date: string, type: DayType) => void;
  setDayRange: (startDate: string, endDate: string, type: DayType) => void;
  notifiedToday: boolean;
  setNotifiedToday: (val: boolean) => void;
  clearAll: () => void;
  deleteLog: (id: string) => void;
  updateLog: (id: string, updates: Partial<PontoLog>) => void;
}

const PontoContext = createContext<PontoContextType | undefined>(undefined);

export function PontoProvider({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isTracking, setIsTracking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [pauseStartTime, setPauseStartTime] = useState<number | null>(null);
  const [logs, setLogs] = useState<PontoLog[]>([]);
  const [dayNotes, setDayNotes] = useState<DayNote[]>([]);
  const [settings, setSettings] = useState<PontoSettings>({
    hourlyRate: 20,
    transportRate: 20,
    userName: "Marcos Rosa",
    dailyWorkload: 4,
    password: "1234", // Senha padrão inicial
  });

  const [notifiedToday, setNotifiedToday] = useState(false);

  // Handle Hydration & Initial Load
  useEffect(() => {
    setMounted(true);
    try {
      const savedLogs = localStorage.getItem("ponto_logs");
      const savedSettings = localStorage.getItem("ponto_settings");
      const savedTracking = localStorage.getItem("ponto_is_tracking");
      const savedPaused = localStorage.getItem("ponto_is_paused");
      const savedStartTime = localStorage.getItem("ponto_start_time");
      const savedPauseStartTime = localStorage.getItem("ponto_pause_start_time");
      const savedDayNotes = localStorage.getItem("ponto_day_notes");
      const savedAuth = localStorage.getItem("ponto_auth");
      const savedNotified = localStorage.getItem("ponto_notified_today");

      if (savedLogs) setLogs(JSON.parse(savedLogs));
      if (savedSettings) {
        const parsed = JSON.parse(savedSettings);
        setSettings(prev => ({ ...prev, ...parsed }));
      }
      if (savedDayNotes) setDayNotes(JSON.parse(savedDayNotes));
      if (savedTracking === "true") setIsTracking(true);
      if (savedPaused === "true") setIsPaused(true);
      if (savedStartTime) setStartTime(Number(savedStartTime));
      if (savedPauseStartTime) setPauseStartTime(Number(savedPauseStartTime));
      if (savedAuth === "true") setIsAuthenticated(true);
      if (savedNotified === new Date().toDateString()) setNotifiedToday(true);
    } catch (e) {
      console.error("Erro ao carregar dados do localStorage:", e);
    }
  }, []);

  // Save to LocalStorage
  useEffect(() => {
    if (!mounted) return;
    try {
      localStorage.setItem("ponto_logs", JSON.stringify(logs));
      localStorage.setItem("ponto_settings", JSON.stringify(settings));
      localStorage.setItem("ponto_day_notes", JSON.stringify(dayNotes));
      localStorage.setItem("ponto_is_tracking", String(isTracking));
      localStorage.setItem("ponto_is_paused", String(isPaused));
      localStorage.setItem("ponto_auth", String(isAuthenticated));
      if (notifiedToday) localStorage.setItem("ponto_notified_today", new Date().toDateString());
      if (startTime) localStorage.setItem("ponto_start_time", String(startTime));
      else localStorage.removeItem("ponto_start_time");
      if (pauseStartTime) localStorage.setItem("ponto_pause_start_time", String(pauseStartTime));
      else localStorage.removeItem("ponto_pause_start_time");
    } catch (e) {
      console.error("Erro ao salvar dados no localStorage:", e);
    }
  }, [logs, settings, dayNotes, isTracking, isPaused, startTime, pauseStartTime, isAuthenticated, notifiedToday, mounted]);

  const login = (pass: string) => {
    // Fallback para a senha padrão se não houver uma salva
    const effectivePassword = settings.password || "1234";
    if (pass === effectivePassword) {
      setIsAuthenticated(true);
      return true;
    }
    return false;
  };

  const logout = () => {
    setIsAuthenticated(false);
  };

  const registerPonto = async (type: LogType, marker: LogMarker = "work", customTime?: number, note?: string) => {
    let location = undefined;
    const timestamp = customTime || Date.now();

    try {
      const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, { 
          timeout: 5000,
          enableHighAccuracy: true 
        });
      });
      location = {
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
      };
    } catch (error) {
      console.warn("Geolocation failed", error);
    }

    const newLog: PontoLog = {
      id: Math.random().toString(36).substring(2, 9) + Date.now().toString(36),
      type,
      marker,
      timestamp,
      location,
      note,
    };

    setLogs((prev) => [newLog, ...prev]);

    // Lógica de estado apenas para o dia de hoje (tempo real)
    const isToday = new Date(timestamp).toDateString() === new Date().toDateString();
    
    if (isToday) {
      if (type === "in") {
        setIsTracking(true);
        setStartTime(timestamp);
        setIsPaused(false);
      } else if (type === "out") {
        setIsTracking(false);
        setStartTime(null);
        setIsPaused(false);
        setPauseStartTime(null);
      } else if (type === "pause_start") {
        setIsPaused(true);
        setPauseStartTime(timestamp);
      } else if (type === "pause_end") {
        setIsPaused(false);
        setPauseStartTime(null);
      }
    }
  };

  const updateSettings = (newSettings: Partial<PontoSettings>) => {
    setSettings((prev) => ({ ...prev, ...newSettings }));
  };

  const setDayType = (date: string, type: DayType) => {
    setDayNotes((prev) => {
      const filtered = prev.filter((n) => n.date !== date);
      if (type === "work") return filtered;
      return [...filtered, { date, type }];
    });
  };

  const setDayRange = (startDate: string, endDate: string, type: DayType) => {
    setDayNotes((prev) => {
      const [sYear, sMonth, sDay] = startDate.split('-').map(Number);
      const [eYear, eMonth, eDay] = endDate.split('-').map(Number);
      const start = new Date(sYear, sMonth - 1, sDay, 12, 0, 0);
      const end = new Date(eYear, eMonth - 1, eDay, 12, 0, 0);
      const newNotes = [...prev];
      
      // Percorre cada dia entre o início e o fim usando fuso local
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        const year = d.getFullYear();
        const month = (d.getMonth() + 1).toString().padStart(2, '0');
        const day = d.getDate().toString().padStart(2, '0');
        const dateStr = `${year}-${month}-${day}`;

        // Remove nota existente para esse dia
        const index = newNotes.findIndex(n => n.date === dateStr);
        if (index > -1) newNotes.splice(index, 1);
        
        // Adiciona a nova se não for tipo "work" (reset)
        if (type !== "work") {
          newNotes.push({ date: dateStr, type });
        }
      }
      return newNotes;
    });
  };

  const clearAll = () => {
    setLogs([]);
    setDayNotes([]);
    setIsTracking(false);
    setIsPaused(false);
    setStartTime(null);
    setPauseStartTime(null);
    setNotifiedToday(false);
    setIsAuthenticated(false);
    setSettings({
      hourlyRate: 20,
      transportRate: 20,
      userName: "Usuário",
      dailyWorkload: 4,
      password: "1234",
    });
    if (typeof window !== "undefined") {
      localStorage.clear();
      window.location.href = "/";
    }
  };

  const deleteLog = (id: string) => {
    setLogs(prev => prev.filter(log => log.id !== id));
  };

  const updateLog = (id: string, updates: Partial<PontoLog>) => {
    setLogs(prev => prev.map(log => log.id === id ? { ...log, ...updates } : log));
  };

  // Prevent hydration UI mismatch: initialize settings but don't block render
  return (
    <PontoContext.Provider
      value={{
        isTracking,
        isPaused,
        isAuthenticated,
        startTime,
        pauseStartTime,
        logs,
        dayNotes,
        settings,
        login,
        logout,
        registerPonto,
        updateSettings,
        setDayType,
        setDayRange,
        notifiedToday,
        setNotifiedToday,
        clearAll,
        deleteLog,
        updateLog,
      }}
    >
      {children}
    </PontoContext.Provider>
  );
}

export function usePonto() {
  const context = useContext(PontoContext);
  if (context === undefined) {
    throw new Error("usePonto must be used within a PontoProvider");
  }
  return context;
}

