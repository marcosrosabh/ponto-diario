"use client";

import React, { useEffect, useRef } from "react";
import { usePonto } from "@/context/PontoContext";

export function NotificationManager() {
  const { isTracking, isPaused, startTime, settings, notifiedToday, setNotifiedToday } = usePonto();
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    // Carrega o som de notificação (Chime suave)
    audioRef.current = new Audio("https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3");
  }, []);

  useEffect(() => {
    if (!isTracking || isPaused || !startTime || notifiedToday) return;

    const checkInterval = setInterval(() => {
      const now = Date.now();
      const elapsedSeconds = Math.floor((now - startTime) / 1000);
      const targetSeconds = settings.dailyWorkload * 3600;

      if (elapsedSeconds >= targetSeconds) {
        // Toca o som
        audioRef.current?.play().catch(e => console.warn("Erro ao tocar som:", e));
        
        // Dispara o alerta visual
        if ("Notification" in window && Notification.permission === "granted") {
          new Notification("Meta Atingida!", {
            body: `Você completou suas ${settings.dailyWorkload} horas de hoje!`,
            icon: "/favicon.ico"
          });
        } else {
          alert(`🎉 Parabéns! Você completou sua meta de ${settings.dailyWorkload} horas de hoje.`);
        }

        // Marca como notificado para não repetir
        setNotifiedToday(true);
      }
    }, 10000); // Checa a cada 10 segundos para economizar bateria

    return () => clearInterval(checkInterval);
  }, [isTracking, isPaused, startTime, settings, notifiedToday]);

  // Solicita permissão para notificações na primeira interação
  useEffect(() => {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, []);

  return null; // Componente lógico apenas
}
