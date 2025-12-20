import React, { useEffect } from 'react';
import './App.css';

function FullScreenModal({ isOpen, onClose, title, children }) {
  // Prevent body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fullscreen-modal-overlay" onClick={onClose}>
      <div className="fullscreen-modal" onClick={(e) => e.stopPropagation()}>
        <div className="fullscreen-modal-header">
          <h2 className="fullscreen-modal-title">{title}</h2>
          <button className="fullscreen-modal-close" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="fullscreen-modal-content">
          {children}
        </div>
      </div>
    </div>
  );
}

export default FullScreenModal;

