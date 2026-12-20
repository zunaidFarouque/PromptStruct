import React, { useState, useEffect } from 'react';
import { useUIStore, type PrimaryView } from '@/stores/uiStore';
import { subscribeInstallPrompt, promptPWAInstall } from '@/pwa';
import {
  FolderOpen,
  Edit3,
  Image as ImageIcon,
  DownloadCloud,
} from 'lucide-react';
import { toast } from 'sonner';

export function MobileTabBar() {
  const { primaryView, setPrimaryView } = useUIStore();
  const [canInstall, setCanInstall] = useState(false);

  useEffect(() => {
    return subscribeInstallPrompt(setCanInstall);
  }, []);

  const handleInstallClick = async () => {
    const installed = await promptPWAInstall();
    if (installed) {
      toast.success('PromptStruct V2 installed to home screen!');
    }
  };

  const tabs: Array<{ id: PrimaryView; label: string; icon: React.ReactNode }> = [
    { id: 'browser', label: 'Quick-Use', icon: <FolderOpen className="w-4 h-4" /> },
    { id: 'studio', label: 'Full Studio', icon: <Edit3 className="w-4 h-4" /> },
    { id: 'gallery', label: 'Gallery', icon: <ImageIcon className="w-4 h-4" /> },
  ];

  return (
    <nav className="md:hidden h-15 border-t border-zinc-800 bg-zinc-950/95 backdrop-blur-md flex items-center justify-around px-2 shrink-0 z-30 select-none pb-[env(safe-area-inset-bottom)]">
      {tabs.map(tab => {
        const isActive = primaryView === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => setPrimaryView(tab.id)}
            aria-current={isActive ? 'page' : undefined}
            className={`relative flex flex-col items-center justify-center gap-1 flex-1 min-h-[44px] py-1.5 rounded-xl transition-colors cursor-pointer ${
              isActive ? 'text-zinc-100 font-semibold' : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            {isActive && (
              <span className="absolute top-0.5 w-8 h-0.5 rounded-full bg-zinc-100" />
            )}
            {tab.icon}
            <span className="text-[11px] leading-none">{tab.label}</span>
          </button>
        );
      })}

      {canInstall && (
        <button
          type="button"
          onClick={handleInstallClick}
          className="flex flex-col items-center justify-center gap-1 flex-1 min-h-[44px] py-1.5 text-amber-400 hover:text-amber-300 transition-colors cursor-pointer"
        >
          <DownloadCloud className="w-4 h-4" />
          <span className="text-[11px] leading-none font-semibold">Install</span>
        </button>
      )}
    </nav>
  );
}
