import React, { useEffect } from 'react';
import { X, AlertTriangle, CheckCircle, Info, AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

interface DismissibleAlertProps {
  id: string;
  type?: 'error' | 'warning' | 'success' | 'info';
  title?: string;
  message: string;
  isDismissed?: boolean;
  onDismiss?: (id: string) => void;
  autoScroll?: boolean;
  scrollTarget?: string; // CSS selector for the element to scroll to
  className?: string;
}

const iconMap = {
  error: AlertCircle,
  warning: AlertTriangle,
  success: CheckCircle,
  info: Info,
};

const colorMap = {
  error: {
    container: 'bg-red-50 border-red-200 text-red-800',
    icon: 'text-red-600',
    button: 'text-red-600 hover:text-red-800 hover:bg-red-100',
  },
  warning: {
    container: 'bg-yellow-50 border-yellow-200 text-yellow-800',
    icon: 'text-yellow-600',
    button: 'text-yellow-600 hover:text-yellow-800 hover:bg-yellow-100',
  },
  success: {
    container: 'bg-green-50 border-green-200 text-green-800',
    icon: 'text-green-600',
    button: 'text-green-600 hover:text-green-800 hover:bg-green-100',
  },
  info: {
    container: 'bg-blue-50 border-blue-200 text-blue-800',
    icon: 'text-blue-600',
    button: 'text-blue-600 hover:text-blue-800 hover:bg-blue-100',
  },
};

export function DismissibleAlert({
  id,
  type = 'info',
  title,
  message,
  isDismissed = false,
  onDismiss,
  autoScroll = false,
  scrollTarget,
  className = '',
}: DismissibleAlertProps) {
  const Icon = iconMap[type];
  const colors = colorMap[type];

  useEffect(() => {
    if (autoScroll && !isDismissed) {
      const scrollToTarget = () => {
        if (scrollTarget) {
          const element = document.querySelector(scrollTarget);
          if (element) {
            element.scrollIntoView({
              behavior: 'smooth',
              block: 'center',
              inline: 'nearest'
            });
            return;
          }
        }
        
        // Fallback: scroll to the alert itself
        const alertElement = document.getElementById(`alert-${id}`);
        if (alertElement) {
          alertElement.scrollIntoView({
            behavior: 'smooth',
            block: 'center',
            inline: 'nearest'
          });
        }
      };

      // Small delay to ensure the alert is rendered
      const timer = setTimeout(scrollToTarget, 100);
      return () => clearTimeout(timer);
    }
  }, [id, autoScroll, scrollTarget, isDismissed]);

  if (isDismissed) {
    return null;
  }

  const handleDismiss = () => {
    if (onDismiss) {
      onDismiss(id);
    }
  };

  return (
    <Alert
      id={`alert-${id}`}
      className={`relative ${colors.container} ${className}`}
    >
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0">
          <Icon className={`h-5 w-5 ${colors.icon}`} />
        </div>
        <div className="flex-1 min-w-0">
          {title && (
            <h3 className="text-sm font-medium mb-1">
              {title}
            </h3>
          )}
          <AlertDescription className="text-sm">
            {message}
          </AlertDescription>
        </div>
        {onDismiss && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleDismiss}
            className={`flex-shrink-0 h-6 w-6 p-0 ${colors.button} transition-colors`}
            aria-label="Dismiss alert"
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>
    </Alert>
  );
}

export default DismissibleAlert; 