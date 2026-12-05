'use client';

import React from 'react';
import Icon from './Icon';

interface ToastProps {
  message: string | null;
  type?: 'success' | 'error' | 'info';
  onClose: () => void;
}

export const Toast: React.FC<ToastProps> = ({ message, type = 'success', onClose }) => {
  if (!message) return null;

  const bgColors = {
    success: 'bg-[#1e2022] text-[#fcf9f3]',
    error: 'bg-[#ba1a1a] text-white',
    info: 'bg-[#1e2022] text-[#fed892]',
  };

  const icons = {
    success: 'check_circle',
    error: 'error',
    info: 'info',
  };

  return (
    <div className="fixed top-20 sm:top-24 left-1/2 -translate-x-1/2 z-[70] max-w-sm sm:max-w-md w-auto px-3 py-2 rounded-xl shadow-xl font-body text-xs sm:text-sm flex items-center gap-2 transition-all duration-300">
      <div className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg ${bgColors[type]}`}>
        <Icon name={icons[type]} size={18} className="text-[#fed892]" />
        <span className="font-medium text-xs sm:text-sm">{message}</span>
        <button
          onClick={onClose}
          className="ml-2 text-white/70 hover:text-white"
          aria-label="Dismiss Notification"
          type="button"
        >
          <Icon name="close" size={15} />
        </button>
      </div>
    </div>
  );
};

export default Toast;
