'use client';

import { InputHTMLAttributes, useState } from 'react';

export function PasswordInput(props: InputHTMLAttributes<HTMLInputElement>) {
  const [visible, setVisible] = useState(false);

  return (
    <span className="passwordInput">
      <input {...props} type={visible ? 'text' : 'password'} />
      <button
        className="passwordToggle"
        type="button"
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
        onClick={() => setVisible((current) => !current)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          {visible ? (
            <>
              <path d="M3 3l18 18" />
              <path d="M10.6 10.6a2 2 0 002.8 2.8" />
              <path d="M9.9 5.2A11.3 11.3 0 0112 5c5 0 8.5 4 9.5 7a11.7 11.7 0 01-3.1 4.6" />
              <path d="M6.2 6.2A12 12 0 002.5 12c1 3 4.5 7 9.5 7 1.2 0 2.3-.2 3.3-.6" />
            </>
          ) : (
            <>
              <path d="M2.5 12s3.5-7 9.5-7 9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z" />
              <circle cx="12" cy="12" r="3" />
            </>
          )}
        </svg>
      </button>
    </span>
  );
}
