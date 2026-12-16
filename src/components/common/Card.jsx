import { cn } from '../../utils/cn';

export function Card({ children, className = '', hover = false, ...props }) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-slate-200/90 bg-white shadow-soft',
        hover && 'transition-all duration-200 hover:-translate-y-0.5 hover:shadow-elevated',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ children, className = '' }) {
  return (
    <div className={cn('border-b border-slate-100 px-5 py-4', className)}>
      {children}
    </div>
  );
}

export function CardBody({ children, className = '' }) {
  return <div className={cn('p-5', className)}>{children}</div>;
}
