/**
 * PWA Service Worker Registration & Install Prompt Management
 */

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
};

let deferredInstallPrompt: BeforeInstallPromptEvent | null = null;
const installListeners = new Set<(canInstall: boolean) => void>();

export function registerServiceWorker() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

  window.addEventListener('load', () => {
    // Determine relative sw path based on document baseURI
    const swPath = new URL('sw.js', document.baseURI).href;

    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    });

    navigator.serviceWorker
      .register(swPath, { scope: document.baseURI, updateViaCache: 'none' })
      .then(registration => {
        console.log('[PWA] Service Worker registered with scope:', registration.scope);
        // Proactively check for updates (helps replace legacy v1 Workbox SW)
        registration.update().catch(() => {});
      })
      .catch(err => {
        console.warn('[PWA] Service Worker registration failed:', err);
      });
  });

  // Capture install prompt event
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredInstallPrompt = e as BeforeInstallPromptEvent;
    installListeners.forEach(listener => listener(true));
  });

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    installListeners.forEach(listener => listener(false));
    console.log('[PWA] PromptStruct V2 installed successfully');
  });
}

export function subscribeInstallPrompt(callback: (canInstall: boolean) => void): () => void {
  installListeners.add(callback);
  callback(deferredInstallPrompt !== null);
  return () => {
    installListeners.delete(callback);
  };
}

export async function promptPWAInstall(): Promise<boolean> {
  if (!deferredInstallPrompt) return false;

  await deferredInstallPrompt.prompt();
  const choice = await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  installListeners.forEach(listener => listener(false));
  return choice.outcome === 'accepted';
}
