'use client';

import { useState } from 'react';
import styles from '../app/(public)/public-site.module.css';

type Journey = 'support' | 'offer';

const content: Record<Journey, { title: string; summary: string; detail: string; icon: string }> = {
  support: {
    title: 'I’m looking for support',
    summary: 'Share what you need and connect with a helper.',
    detail: 'Browse published requests, create your own request, and continue conversations in the Helpi community app.',
    icon: 'heart',
  },
  offer: {
    title: 'I want to offer support',
    summary: 'Find a request and choose whether to reach out.',
    detail: 'Explore requests from people seeking financial help, contact someone directly, and keep the conversation in Helpi.',
    icon: 'hands',
  },
};

function JourneyIcon({ name }: { name: string }) {
  return name === 'heart'
    ? <svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></svg>
    : <svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8m0-12.8L5.6 18.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>;
}

export function JourneyChooser() {
  const [journey, setJourney] = useState<Journey>('support');
  const active = content[journey];

  return (
    <section className={styles.audience} aria-labelledby="journey-title">
      <div className={styles.sectionIntro}>
        <p className={styles.eyebrow}>START WHERE YOU ARE</p>
        <h2 id="journey-title">How would you like to connect?</h2>
        <p>Choose a path to see how Helpi can help you take the next step.</p>
      </div>
      <div className={styles.journeyPanel}>
        <div className={styles.journeyOptions} role="group" aria-label="Choose your Helpi path">
          {(Object.keys(content) as Journey[]).map((key) => (
            <button
              type="button"
              key={key}
              className={journey === key ? styles.journeyOptionActive : styles.journeyOption}
              aria-pressed={journey === key}
              onClick={() => setJourney(key)}
            >
              <span className={styles.audienceIcon} aria-hidden="true"><JourneyIcon name={content[key].icon} /></span>
              <span><strong>{content[key].title}</strong><small>{content[key].summary}</small></span>
            </button>
          ))}
        </div>
        <div className={styles.journeyResult} aria-live="polite" aria-atomic="true">
          <div><p className={styles.eyebrow}>YOUR NEXT STEP</p><h3>{active.title}</h3><p>{active.detail}</p></div>
          <a className={styles.primaryButton} href="/community/">Open the Helpi community</a>
        </div>
      </div>
    </section>
  );
}
