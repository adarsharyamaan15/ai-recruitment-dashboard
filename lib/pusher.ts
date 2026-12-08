import PusherClient from 'pusher-js';

/** True when all server-side Pusher Channels credentials are configured. */
export const isPusherConfigured = () =>
  Boolean(
    process.env.PUSHER_APP_ID &&
      process.env.PUSHER_KEY &&
      process.env.PUSHER_SECRET &&
      process.env.PUSHER_CLUSTER
  );

/**
 * No-op stand-in used when Pusher is not configured. Real-time events are
 * skipped, but the surrounding request (sending a message, approving a
 * timesheet, ...) still succeeds; clients pick up changes on their next fetch.
 */
const disabledPusher = {
  trigger: async (..._args: unknown[]) => ({ disabled: true }),
  authorizeChannel: () => {
    throw new Error("Pusher is not configured");
  },
};

// Server-side Pusher instance (initialized only on server to avoid bundling 'pusher' on client)
let pusherServerInstance: any = null;
export const pusherServer =
  typeof window === 'undefined'
    ? (() => {
        if (!isPusherConfigured()) {
          if (process.env.NODE_ENV !== 'test') {
            console.warn('Pusher is not configured - real-time updates are disabled.');
          }
          return disabledPusher;
        }
        const Pusher = require('pusher');
        if (!pusherServerInstance) {
          pusherServerInstance = new Pusher({
            appId: process.env.PUSHER_APP_ID!,
            key: process.env.PUSHER_KEY!,
            secret: process.env.PUSHER_SECRET!,
            cluster: process.env.PUSHER_CLUSTER!,
            useTLS: true,
          });
        }
        return pusherServerInstance;
      })()
    : (null as any);

// Client-side Pusher instance (singleton)
let pusherClientInstance: PusherClient | null = null;

export const getPusherClient = () => {
  if (typeof window === 'undefined') {
    console.log('getPusherClient called on server side, returning null');
    return null;
  }

  try {
    // Check if environment variables are available
    const clientKey = process.env.NEXT_PUBLIC_PUSHER_KEY;
    const clientCluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER;

    if (!clientKey || !clientCluster) {
      // Real-time updates are optional; callers treat `null` as "no live channel".
      return null;
    }

    if (!pusherClientInstance) {
      // Enable verbose client logs in development to help diagnose issues
      if (process.env.NODE_ENV !== 'production') {
        (PusherClient as any).logToConsole = true;
      }
      console.log('Initializing Pusher client with:', {
        key: clientKey.substring(0, 4) + '...',
        cluster: clientCluster,
        environment: process.env.NODE_ENV
      });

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
        console.log('Pusher connected successfully');
      });

      pusherClientInstance.connection.bind('disconnected', () => {
        console.log('Pusher disconnected');
      });

      pusherClientInstance.connection.bind('error', (err: any) => {
        console.error('Pusher connection error:', err);
        try {
          console.error('Error details:', {
            type: err?.type,
            data: err?.data,
            error: err?.error,
          });
        } catch {}
        if (err && err.data && err.data.code === 4001) {
          console.warn('Pusher auth failed (401). Ensure /api/pusher/auth returns 200 and you are authenticated.');
        }
        if (!err || Object.keys(err).length === 0) {
          console.warn('Empty error object. Possible causes: ad-blockers, VPN, cluster mismatch, or WS blocked.');
        }
        // Don't throw the error, just log it
      });

      pusherClientInstance.connection.bind('failed', () => {
        console.error('Pusher connection failed (will not retry automatically).');
      });

      pusherClientInstance.connection.bind('unavailable', () => {
        console.warn('Pusher connection temporarily unavailable (network).');
      });

      pusherClientInstance.connection.bind('state_change', (states: any) => {
        console.log('Pusher state change:', states);
      });
    }

    return pusherClientInstance;
  } catch (error) {
    console.error('Error initializing Pusher client:', error);
    return null;
  }
};

// Only export the getter function, not the instance
// export const pusherClient = getPusherClient(); 