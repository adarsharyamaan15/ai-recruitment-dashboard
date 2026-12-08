// Dashboard preloader utility for instant navigation
import { useRouter } from 'next/navigation';

export const DASHBOARD_ROUTES = [
  '/consumer-dashboard',
  '/consumer-dashboard/browse',
  '/consumer-dashboard/ai-match',
  '/consumer-dashboard/matched',
  '/consumer-dashboard/chats',
  '/consumer-dashboard/timesheet',
  '/consumer-dashboard/feedback',
  '/consumer-dashboard/settings',
  '/consumer-dashboard/support',
  '/consumer-dashboard/profile',
] as const;

export const useDashboardPreloader = () => {
  const router = useRouter();

  const preloadAllRoutes = () => {
    DASHBOARD_ROUTES.forEach((route) => {
      router.prefetch(route);
    });
  };

  const preloadRoute = (route: string) => {
    router.prefetch(route);
  };

  return {
    preloadAllRoutes,
    preloadRoute,
  };
};

// Performance optimization utilities
export const optimizeImages = () => {
  // Preload critical images
  const criticalImages = [
    '/images/logo.svg',
    '/images/clientSignup.png',
  ];

  criticalImages.forEach((src) => {
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'image';
    link.href = src;
    document.head.appendChild(link);
  });
};

export const preloadCriticalCSS = () => {
  // Preload critical CSS classes
  const criticalClasses = [
    'bg-gradient-to-br',
    'from-blue-500',
    'to-indigo-600',
    'text-white',
    'rounded-xl',
    'shadow-lg',
    'transition-all',
    'duration-200',
  ];

  // Create a style element with critical classes
  const style = document.createElement('style');
  style.textContent = criticalClasses.map(className => `.${className} {}`).join('\n');
  document.head.appendChild(style);
};

// Cache management
export const setupCache = () => {
  // Static-asset service worker. Skipped in development, where cached chunks
  // would mask code changes.
  if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch((error) => {
      console.warn('Service worker registration failed:', error);
    });
  }
};

// Performance monitoring
export const monitorPerformance = () => {
  if (typeof window !== 'undefined' && 'performance' in window) {
    // Monitor navigation timing
    window.addEventListener('load', () => {
      const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      if (navigation) {
        console.log('Dashboard Load Time:', navigation.loadEventEnd - navigation.loadEventStart);
      }
    });
  }
};

// Initialize all optimizations
export const initializeDashboardOptimizations = () => {
  optimizeImages();
  preloadCriticalCSS();
  setupCache();
  monitorPerformance();
}; 