// frontend/src/components/Loaders.jsx

export function CardSkeleton() {
  return (
    <div className="card-classic p-5 space-y-3">
      <div className="flex justify-between">
        <div className="skeleton h-3 w-24" />
        <div className="skeleton h-8 w-8 rounded-xl" />
      </div>
      <div className="skeleton h-7 w-40" />
      <div className="skeleton h-4 w-28" />
    </div>
  );
}

export function ChartSkeleton() {
  return (
    <div className="card-classic p-6">
      <div className="skeleton h-4 w-40 mb-4" />
      <div className="skeleton h-[260px] w-full rounded-xl" />
    </div>
  );
}

export function TableSkeleton({ rows = 6, cols = 6 }) {
  return (
    <div className="card-classic overflow-hidden">
      <div className="p-4 border-b border-dark-900/10 flex gap-3">
        {Array.from({ length: cols }).map((_, i) => (
          <div key={i} className="skeleton h-4 flex-1" />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="p-4 border-b border-dark-900/5 flex gap-3 items-center">
          {Array.from({ length: cols }).map((_, c) => (
            <div key={c} className="skeleton h-4 flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
}

export function ListSkeleton({ rows = 5 }) {
  return (
    <div className="card-classic p-6 space-y-4">
      <div className="skeleton h-4 w-40" />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="skeleton h-9 w-9 rounded-xl" />
            <div className="space-y-1.5">
              <div className="skeleton h-3.5 w-28" />
              <div className="skeleton h-3 w-20" />
            </div>
          </div>
          <div className="skeleton h-4 w-24" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
      {Icon && (
        <div className="w-16 h-16 rounded-2xl bg-brand-100 text-brand-900 flex items-center justify-center mb-4 shadow-sm">
          <Icon size={30} strokeWidth={1.8} />
        </div>
      )}
      <h3 className="text-base font-bold text-dark-900">{title}</h3>
      {description && (
        <p className="text-sm text-dark-700 mt-1 max-w-xs">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}