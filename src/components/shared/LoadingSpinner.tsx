'use client';

interface LoadingSpinnerProps {
  message?: string;
  steps?: Array<{ id: string; label: string }>;
  currentStep?: number;
}

export function LoadingSpinner({
  message = 'Carregando...',
  steps,
  currentStep = 0,
}: LoadingSpinnerProps) {
  return (
    <div className="flex flex-col items-center justify-center p-8 space-y-6">
      {/* Spinner */}
      <div className="w-14 h-14 border-4 border-border border-t-accent rounded-full animate-spin" />

      {/* Message */}
      {message && <p className="text-lg font-semibold text-dark">{message}</p>}

      {/* Steps */}
      {steps && steps.length > 0 && (
        <div className="w-full max-w-md space-y-2">
          {steps.map((step, index) => (
            <div
              key={step.id}
              className={`flex items-center gap-3 p-3 rounded-xl transition-all duration-300 ${
                index < currentStep
                  ? 'bg-surface-muted text-dark border border-border'
                  : index === currentStep
                  ? 'bg-accent-subtle text-accent border border-accent/30 font-semibold'
                  : 'bg-light text-muted'
              }`}
            >
              <span className="text-base shrink-0">
                {index < currentStep ? '✓' : index === currentStep ? '⚡' : '○'}
              </span>
              <span className="text-sm">{step.label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
