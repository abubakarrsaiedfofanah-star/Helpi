'use client';

import { useEffect, useState } from 'react';

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

function isInstalled() {
  return window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

export function InstallAdminAppButton() {
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [ready, setReady] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setInstalled(isInstalled());
    setReady(true);
    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setInstallPrompt(null);
      setShowHelp(false);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    const displayMode = window.matchMedia('(display-mode: standalone)');
    const onDisplayModeChange = () => setInstalled(isInstalled());
    displayMode.addEventListener?.('change', onDisplayModeChange);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
      displayMode.removeEventListener?.('change', onDisplayModeChange);
    };
  }, []);

  const install = async () => {
    if (!installPrompt) {
      setShowHelp(true);
      return;
    }
    setBusy(true);
    try {
      await installPrompt.prompt();
      const result = await installPrompt.userChoice;
      setInstallPrompt(null);
      if (result.outcome === 'accepted') setInstalled(true);
      else setShowHelp(true);
    } finally {
      setBusy(false);
    }
  };

  if (!ready || installed) return null;

  return (
    <>
      <button className="side installSide" onClick={() => void install()} disabled={busy}>
        <span className="sideIcon" aria-hidden="true">↓</span>
        {busy ? 'Installing…' : 'Install Helpi Admin'}
      </button>
      {showHelp && (
        <div className="installScrim" role="presentation" onClick={() => setShowHelp(false)}>
          <section
            className="installDialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="install-admin-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="install-admin-title">Install Helpi Admin</h2>
            <p>Install this secure portal on your phone for quick access.</p>
            <ol>
              <li><b>Android:</b> open the browser menu and choose <b>Install app</b> or <b>Add to Home screen</b>.</li>
              <li><b>iPhone:</b> tap <b>Share</b>, then <b>Add to Home Screen</b>.</li>
            </ol>
            <button className="primary" onClick={() => setShowHelp(false)}>Got it</button>
          </section>
        </div>
      )}
    </>
  );
}
