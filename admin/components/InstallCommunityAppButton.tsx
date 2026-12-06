'use client';

import { useEffect, useState } from 'react';
import styles from '../app/(public)/public-site.module.css';

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
};

function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches
    || ('standalone' in navigator && Boolean((navigator as Navigator & { standalone?: boolean }).standalone));
}

export function InstallCommunityAppButton() {
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (isStandalone()) {
      setInstalled(true);
      return;
    }

    const capturePrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    const markInstalled = () => {
      setInstalled(true);
      setInstallPrompt(null);
      setMessage('');
    };

    window.addEventListener('beforeinstallprompt', capturePrompt);
    window.addEventListener('appinstalled', markInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', capturePrompt);
      window.removeEventListener('appinstalled', markInstalled);
    };
  }, []);

  const install = async () => {
    if (!installPrompt) {
      setMessage(/iPhone|iPad|iPod/i.test(navigator.userAgent)
        ? 'Open Helpi, tap Share, then choose Add to Home Screen.'
        : 'Open Helpi online first. Your browser will show its install option when available.');
      window.open('/community/', '_blank', 'noopener,noreferrer');
      return;
    }

    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    setInstallPrompt(null);
    if (choice.outcome === 'accepted') setInstalled(true);
  };

  if (installed) return null;

  return (
    <div className={styles.installCommunity}>
      <button className={styles.installCommunityButton} type="button" onClick={() => void install()}>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
          <path d="M12 3v12m0 0 4-4m-4 4-4-4M5 17v3h14v-3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Install Helpi
      </button>
      {message && <p className={styles.installCommunityMessage} role="status">{message}</p>}
    </div>
  );
}
