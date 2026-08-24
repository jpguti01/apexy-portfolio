import { useEffect, useRef, useState } from 'react';
import { isInstalled, isIosSafari } from '@/lib/pwa/detect';

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

export type PwaInstallState =
  | { status: 'unsupported' }
  | { status: 'installed' }
  | { status: 'ios-instructions' }
  | { status: 'available'; install: () => Promise<'accepted' | 'dismissed'> };

export function usePwaInstall(): PwaInstallState {
  const [state, setState] = useState<PwaInstallState>({ status: 'unsupported' });
  const promptEventRef = useRef<BeforeInstallPromptEvent | null>(null);
  const notifiedInstalledRef = useRef(false);

  useEffect(() => {
    function notifyInstalled() {
      if (notifiedInstalledRef.current) return;
      notifiedInstalledRef.current = true;
      void fetch('/api/pwa/installed', {
        method: 'POST',
        credentials: 'same-origin',
        keepalive: true,
      }).catch(() => {
        notifiedInstalledRef.current = false;
      });
    }

    if (isInstalled()) {
      setState({ status: 'installed' });
      notifyInstalled();
      return;
    }
    if (isIosSafari()) {
      setState({ status: 'ios-instructions' });
      return;
    }

    function onBeforeInstallPrompt(e: Event) {
      e.preventDefault();
      promptEventRef.current = e as BeforeInstallPromptEvent;
      setState({
        status: 'available',
        install: async () => {
          const evt = promptEventRef.current;
          if (!evt) return 'dismissed';
          await evt.prompt();
          const { outcome } = await evt.userChoice;
          if (outcome === 'accepted') {
            setState({ status: 'installed' });
            promptEventRef.current = null;
            notifyInstalled();
          }
          return outcome;
        },
      });
    }

    function onAppInstalled() {
      setState({ status: 'installed' });
      promptEventRef.current = null;
      notifyInstalled();
    }

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  return state;
}
