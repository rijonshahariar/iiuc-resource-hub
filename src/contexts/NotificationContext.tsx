import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  timestamp: Date;
  read: boolean;
  userId: string;
}

interface NotificationContextType {
  notifications: Notification[];
  unreadCount: number;
  addNotification: (notification: Omit<Notification, 'id' | 'timestamp' | 'read' | 'userId'>) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  clearNotifications: () => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);

  // Load notifications from localStorage
  useEffect(() => {
    if (user) {
      const stored = localStorage.getItem(`notifications_${user.id}`);
      if (stored) {
        const parsedNotifications = JSON.parse(stored).map((n: any) => ({
          ...n,
          timestamp: new Date(n.timestamp)
        }));
        // Filter notifications for current user or admin
        const filteredNotifications = parsedNotifications.filter(
          (n: Notification) => n.userId === user.id || user.role === 'admin'
        );
        setNotifications(filteredNotifications);
      }
    }
  }, [user]);

  // Save notifications to localStorage
  useEffect(() => {
    if (user && notifications.length > 0) {
      // Store only notifications that belong to the user or are visible to admin
      const userNotifications = notifications.filter(
        (n: Notification) => n.userId === user.id || user.role === 'admin'
      );
      localStorage.setItem(`notifications_${user.id}`, JSON.stringify(userNotifications));
    }
  }, [notifications, user]);

  // TODO: WebSocket connection for real-time notifications
  // useEffect(() => {
  //   if (user) {
  //     const socket = io('ws://localhost:5000');
  //     socket.emit('join', user.id);
  //     
  //     socket.on('notification', (notification) => {
  //       // Only add notification if it's for the current user or user is admin
  //       if (notification.userId === user.id || user.role === 'admin') {
  //         addNotification(notification);
  //       }
  //     });
  //     
  //     return () => socket.disconnect();
  //   }
  // }, [user]);

  const addNotification = (notification: Omit<Notification, 'id' | 'timestamp' | 'read' | 'userId'>) => {
    if (!user) return;
    
    const newNotification: Notification = {
      ...notification,
      id: Date.now().toString(),
      timestamp: new Date(),
      read: false,
      userId: user.id
    };

    setNotifications(prev => {
      // Only add if user is the owner or admin
      if (newNotification.userId === user.id || user.role === 'admin') {
        return [newNotification, ...prev];
      }
      return prev;
    });
  };

  const markAsRead = (id: string) => {
    setNotifications(prev =>
      prev.map(notification =>
        notification.id === id && (notification.userId === user?.id || user?.role === 'admin')
          ? { ...notification, read: true }
          : notification
      )
    );
  };

  const markAllAsRead = () => {
    setNotifications(prev =>
      prev.map(notification =>
        notification.userId === user?.id || user?.role === 'admin'
          ? { ...notification, read: true }
          : notification
      )
    );
  };

  const clearNotifications = () => {
    if (user) {
      setNotifications(prev => 
        prev.filter(notification => 
          notification.userId !== user.id && user.role != 'admin'
        )
      );
      localStorage.removeItem(`notifications_${user.id}`);
    }
  };

  const unreadCount = notifications.filter(n => !n.read && (n.userId === user?.id || user?.role === 'admin')).length;

  return (
    <NotificationContext.Provider 
      value={{
        notifications: notifications.filter(n => n.userId === user?.id || user?.role === 'admin'),
        unreadCount,
        addNotification,
        markAsRead,
        markAllAsRead,
        clearNotifications
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};