import { useState } from 'react';
import { Download, Monitor, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, isWindowsDesktop, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        data-testid="pwa-install-btn"
        className={`flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-emerald-400 font-black whitespace-nowrap text-emerald-950 transition hover:bg-emerald-300 active:scale-95 ${
          compact ? 'h-7 px-2 text-[10px]' : 'w-full px-2.5 py-1.5 text-[10px]'
        }`}
      >
        <Download className="h-3.5 w-3.5 shrink-0" />
        <span>{compact ? 'Install' : 'Install Aplikasi di Windows 11 / HP'}</span>
      </button>
    );
  }

  if (compact) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        data-testid="pwa-guide-btn"
        className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-emerald-500/45 bg-emerald-950/40 px-2.5 py-1.5 text-[10px] font-bold text-emerald-200 transition hover:border-emerald-300 hover:bg-emerald-900/50"
      >
        <Monitor className="h-3.5 w-3.5 shrink-0" />
        <span>{isIOS ? 'Panduan Install di iPhone / iPad' : 'Install Aplikasi (Windows 11 / Desktop)'}</span>
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Panduan Install Aplikasi"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <div className="w-full max-w-xs rounded-2xl border border-slate-700 bg-[#0b1320] p-4 text-slate-100 shadow-2xl">
            <div className="flex items-center justify-between gap-2 pb-2">
              <h3 className="text-[12px] font-black text-amber-300">
                {isIOS ? 'Install di iPhone / iPad' : 'Install di Windows 11'}
              </h3>
              <button
                type="button"
                aria-label="Tutup panduan"
                onClick={() => setShowGuide(false)}
                className="cursor-pointer rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            {isIOS ? (
              <p className="text-[10.5px] leading-relaxed text-slate-300">
                1. Ketuk tombol <strong>Bagikan (Share)</strong> di Safari.<br />
                2. Pilih <strong>Tambahkan ke Layar Utama</strong>.<br />
                3. Buka langsung dari ikon <strong>KI CLASH</strong>.
              </p>
            ) : (
              <div className="flex flex-col gap-1.5 text-[10.5px] leading-relaxed text-slate-300">
                <p>
                  {isWindowsDesktop ? 'Di Microsoft Edge / Google Chrome Windows 11:' : 'Di browser Desktop (Edge / Chrome):'}
                </p>
                <p>
                  1. Klik ikon <strong>Install App</strong> di sisi kanan address bar (atau menu <strong>⋮ → Apps → Install</strong>).<br />
                  2. Atau jalankan <strong>Install_Windows11.bat</strong> untuk membuat shortcut Desktop &amp; menjalankan server lokal TikTok LIVE Studio.
                </p>
              </div>
            )}
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-3 w-full cursor-pointer rounded-lg bg-amber-400 py-1.5 text-[10.5px] font-black text-slate-950 hover:bg-amber-300"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </>
  );
}
