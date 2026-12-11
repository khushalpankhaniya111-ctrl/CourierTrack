interface AlertBannerProps {
  variant?: 'error' | 'warning' | 'info' | 'success'
  message: string
  onDismiss?: () => void
}

export function AlertBanner({ variant = 'info', message, onDismiss }: AlertBannerProps) {
  return (
    <div className={`alert-banner alert-${variant}`} role="alert">
      <span>{message}</span>
      {onDismiss && (
        <button
          type="button"
          className="alert-dismiss"
          onClick={onDismiss}
          aria-label="Dismiss message"
        >
          &times;
        </button>
      )}
    </div>
  )
}
