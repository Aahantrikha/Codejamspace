import { useEffect, useRef, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';

export function useWebSocket() {
  const { user } = useAuth();
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const heartbeatIntervalRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const messageHandlersRef = useRef<Set<(data: any) => void>>(new Set());
  const isConnectingRef = useRef(false);
  const shouldReconnectRef = useRef(true);

  const connect = useCallback(() => {
    if (!user?.id) return;
    
    // Prevent multiple simultaneous connection attempts
    if (isConnectingRef.current) {
      console.log('[WebSocket] Already connecting, skipping...');
      return;
    }
    
    // Check if already connected
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      console.log('[WebSocket] Already connected, skipping...');
      return;
    }
    
    // Check if currently connecting
    if (wsRef.current?.readyState === WebSocket.CONNECTING) {
      console.log('[WebSocket] Connection in progress, skipping...');
      return;
    }

    const token = localStorage.getItem('kaivan_token');
    if (!token) return;

    isConnectingRef.current = true;
    shouldReconnectRef.current = true;
    const apiOrigin = new URL(import.meta.env.VITE_API_URL || '/api', window.location.origin).origin;
    const wsBaseUrl = apiOrigin.replace(/^http/, 'ws');
    const wsUrl = `${wsBaseUrl}/ws`;
    console.log('[WebSocket] Connecting to:', wsUrl);
    const ws = new WebSocket(wsUrl, ['codejam-v1', `jwt.${token}`]);

    ws.onopen = () => {
      console.log('[WebSocket] Connected successfully');
      isConnectingRef.current = false;
      
      // Start sending heartbeat messages every 20 seconds
      heartbeatIntervalRef.current = setInterval(() => {
        if (wsRef.current?.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ type: 'heartbeat' }));
          console.log('[WebSocket] Sent heartbeat');
        }
      }, 20000); // Send every 20 seconds (server expects within 60 seconds)
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        console.log('[WebSocket] Received message:', data);
        messageHandlersRef.current.forEach(handler => handler(data));
      } catch (error) {
        console.error('[WebSocket] Failed to parse message:', error);
      }
    };

    ws.onerror = (error) => {
      console.error('[WebSocket] Connection error:', error);
      isConnectingRef.current = false;
    };

    ws.onclose = (event) => {
      if (wsRef.current !== ws) return;
      console.log('[WebSocket] Disconnected, will reconnect in 3s');
      wsRef.current = null;
      isConnectingRef.current = false;
      if (event.code === 1008) shouldReconnectRef.current = false;
      
      // Clear heartbeat interval
      if (heartbeatIntervalRef.current) {
        clearInterval(heartbeatIntervalRef.current);
        heartbeatIntervalRef.current = undefined;
      }
      
      // Attempt to reconnect after 3 seconds
      if (shouldReconnectRef.current) {
        reconnectTimeoutRef.current = setTimeout(() => {
          if (shouldReconnectRef.current && user?.id) connect();
        }, 3000);
      }
    };

    wsRef.current = ws;
  }, [user?.id]);

  const disconnect = useCallback(() => {
    shouldReconnectRef.current = false;
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
    }
    if (heartbeatIntervalRef.current) {
      clearInterval(heartbeatIntervalRef.current);
    }
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
  }, []);

  const subscribe = useCallback((handler: (data: any) => void) => {
    messageHandlersRef.current.add(handler);
    
    return () => {
      messageHandlersRef.current.delete(handler);
    };
  }, []);

  useEffect(() => {
    if (user?.id) {
      connect();
    }

    return () => {
      disconnect();
    };
  }, [user?.id, connect, disconnect]);

  return { subscribe };
}
