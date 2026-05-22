"use client";

import { useEffect } from 'react';

export default function Toast({ message, type = 'success', onClose }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, 4000);
    return () => clearTimeout(timer);
  }, [message, type, onClose]);

  if (!message) return null;

  const isSuccess = type === 'success';

  return (
    <div
      className="toast"
      style={{
        borderColor: isSuccess ? 'var(--color-success)' : 'var(--color-danger)',
        borderLeftColor: isSuccess ? 'var(--color-success)' : 'var(--color-danger)',
      }}
    >
      <i
        className={isSuccess ? 'fa-solid fa-circle-check toast-icon' : 'fa-solid fa-circle-exclamation toast-icon'}
        style={{ color: isSuccess ? 'var(--color-success)' : 'var(--color-danger)' }}
      />
      <span className="toast-message">{message}</span>
    </div>
  );
}
