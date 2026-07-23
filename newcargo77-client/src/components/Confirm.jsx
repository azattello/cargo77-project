import React, { useEffect, useState } from 'react';

let confirmId = 0;
export function openConfirm(message, options = {}) {
  const {
    confirmText = 'Подтвердить',
    cancelText = 'Отмена',
    confirmClassName = 'btn-save'
  } = options;

  return new Promise((resolve) => {
    const id = ++confirmId;
    window.dispatchEvent(new CustomEvent('app-confirm', {
      detail: { id, message, resolve, confirmText, cancelText, confirmClassName }
    }));
  });
}

export default function Confirm() {
  const [state, setState] = useState(null);

  useEffect(() => {
    const handler = (e) => {
      const { id, message, resolve, confirmText, cancelText, confirmClassName } = e.detail;
      setState({ id, message, resolve, confirmText, cancelText, confirmClassName });
    };
    window.addEventListener('app-confirm', handler);
    return () => window.removeEventListener('app-confirm', handler);
  }, []);

  if (!state) return null;

  const { message, resolve, confirmText, cancelText, confirmClassName } = state;

  const close = (answer) => {
    try { resolve(!!answer); } catch (err) { /* noop */ }
    setState(null);
  };

  return (
    <div className="confirm-overlay">
      <div className="confirm-modal">
        <div className="confirm-message">{message}</div>
        <div className="confirm-actions">
          <button className="btn-cancel" onClick={() => close(false)}>{cancelText}</button>
          <button className={confirmClassName || 'btn-save'} onClick={() => close(true)}>{confirmText}</button>
        </div>
      </div>
    </div>
  );
}
