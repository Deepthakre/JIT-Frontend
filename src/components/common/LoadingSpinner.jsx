import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({ label = 'Loading...', fullScreen = false }) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-2.5 text-slate-500 ${
        fullScreen ? 'min-h-screen' : 'py-12'
      }`}
    >
      <Loader2 className="h-7 w-7 animate-spin text-brand-600" />
      <p className="text-xs font-medium">{label}</p>
    </div>
  );
}
