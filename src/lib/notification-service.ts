'use client';

/**
 * Utility for handling browser-based notifications via Service Workers.
 */

// Diamond with Sparkles Logo (White SVG) - Percent encoded
const LOGO_URL = 'data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22white%22%3E%3Cpath%20d%3D%22M12%202L4.5%209L12%2022L19.5%209L12%202Z%22%2F%3E%3Cpath%20d%3D%22M12%202L9%209L12%2012L15%209L12%202Z%22%20fill%3D%22rgba(255%2C255%2C255%2C0.5)%22%2F%3E%3Ccircle%20cx%3D%224%22%20cy%3D%224%22%20r%3D%221%22%20fill%3D%22white%22%2F%3E%3Ccircle%20cx%3D%2220%22%20cy%3D%225%22%20r%3D%221.5%22%20fill%3D%22white%22%2F%3E%3Ccircle%20cx%3D%2218%22%20cy%3D%2218%22%20r%3D%220.8%22%20fill%3D%22white%22%2F%3E%3C%2Fsvg%3E';

export const requestNotificationPermission = async (): Promise<NotificationPermission> => {
  if (!('Notification' in window)) {
    console.warn('This browser does not support notifications.');
    return 'denied';
  }

  if (Notification.permission === 'granted') {
    return 'granted';
  }

  const permission = await Notification.requestPermission();
  return permission;
};

export const sendNotification = async (title: string, options?: any) => {
  if (!('Notification' in window) || Notification.permission !== 'granted') {
    console.warn('Notification permission not granted.');
    return;
  }

  // Use rich options to match the system notification look
  const defaultOptions: Record<string, any> = {
    icon: LOGO_URL,
    badge: LOGO_URL,
    tag: options?.tag || 'sg-notification',
    renotify: true,
    requireInteraction: true,
    vibrate: [200, 100, 200, 100, 200],
    dir: 'ltr',
    lang: 'en-US',
    ...options,
  };

  try {
    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.ready;
      await registration.showNotification(title, defaultOptions);
    } else {
      new Notification(title, defaultOptions as any);
    }
  } catch (e) {
    console.error('Failed to send notification:', e);
  }
};

export const isNotificationSupported = (): boolean => {
  return typeof window !== 'undefined' && 'Notification' in window;
};

export const getNotificationPermission = (): NotificationPermission => {
  return typeof window !== 'undefined' ? Notification.permission : 'default';
};
