import React, { useState } from 'react';
import { Download, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#0067C0] bg-[#0067C0] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#005A9E] dark:border-[#4CC2FF] dark:bg-[#0078D4] dark:hover:bg-[#106EBE] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="h-3.5 w-3.5" />
        Instalar en Windows
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#CCCCCC] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1A1A1A] hover:bg-[#F3F3F3] dark:border-[#505050] dark:bg-[#2B2B2B] dark:text-[#F3F3F3] dark:hover:bg-[#353535] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          Instalar App
        </button>

        {showGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-sm rounded-[8px] border border-[#E2E2E2] bg-white p-5 shadow-xl dark:border-[#3B3B3B] dark:bg-[#2B2B2B]">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-[#1A1A1A] dark:text-[#F3F3F3]">
                  Instalar GrafiQuote Studio
                </h3>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label="Cerrar guía de instalación"
                  className="rounded-[4px] p-1 text-[#5C5C5C] hover:bg-[#F3F3F3] dark:text-[#B0B0B0] dark:hover:bg-[#3B3B3B]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-2 text-sm text-[#5C5C5C] dark:text-[#B0B0B0]">
                1. Tocá el botón <strong>Compartir</strong> en la barra de Safari.<br />
                2. Seleccioná <strong>Agregar a pantalla de inicio</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="mt-4 w-full rounded-[4px] bg-[#0067C0] py-2 text-xs font-medium text-white hover:bg-[#005A9E]"
              >
                Entendido
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="no-print fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-[4px] border border-amber-600/30 bg-amber-600 px-3 py-1.5 text-xs font-medium text-white shadow-md"
    >
      <WifiOff className="h-3.5 w-3.5" />
      <span>Modo sin conexión · Trabajando con base local IndexedDB</span>
    </div>
  );
};
