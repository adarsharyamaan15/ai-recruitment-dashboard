"use client";

import PusherClient from 'pusher-js';

let pusherClientInstance: PusherClient | null = null;

export function getPusherClient(): PusherClient | null {
  if (typeof window === 'undefined') {
    return null;
  }

  if (pusherClientInstance) {
    return pusherClientInstance;
  }

  const clientKey = process.env.NEXT_PUBLIC_PUSHER_KEY;
  const clientCluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER;

  if (!clientKey || !clientCluster) {
    console.warn('Pusher client environment variables not set');
    return null;
  }

  try {
    pusherClientInstance = new PusherClient(clientKey, {
      cluster: clientCluster,
      enabledTransports: ['ws', 'wss'],
      forceTLS: true,
      authEndpoint: '/api/pusher/auth',
      auth: {
        headers: {},
      },
      activityTimeout: 30000,
      pongTimeout: 15000,
    });

    // Log connection events
    pusherClientInstance.connection.bind('connected', () => {
      console.log('Pusher client connected');
    });

    pusherClientInstance.connection.bind('disconnected', () => {
      console.log('Pusher client disconnected');
    });

    pusherClientInstance.connection.bind('error', (error: any) => {
      console.error('Pusher client error:', error);
    });

    return pusherClientInstance;
  } catch (error) {
    console.error('Failed to initialize Pusher client:', error);
    return null;
  }
}

export function disconnectPusherClient() {
  if (pusherClientInstance) {
    pusherClientInstance.disconnect();
    pusherClientInstance = null;
  }
}
