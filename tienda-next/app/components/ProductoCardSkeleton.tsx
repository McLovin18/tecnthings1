export default function ProductoCardSkeleton() {
  return (
    <div className="bg-white dark:bg-white/[0.04] dark:border-white/10 rounded-2xl overflow-hidden shadow-sm flex flex-row items-stretch sm:flex-col animate-pulse">
      {/* Imagen skeleton */}
      <div className="relative flex-shrink-0 bg-slate-100 dark:bg-white/[0.03] w-[110px] h-[140px] sm:w-full sm:h-48" />

      {/* Info skeleton */}
      <div className="flex flex-col flex-1 min-w-0 p-2 sm:p-4 md:justify-between md:h-full">
        {/* Nombre skeleton */}
        <div className="h-5 sm:h-4 bg-slate-200 dark:bg-white/10 rounded w-3/4 mb-2" />

        {/* Descripción skeleton (solo móvil) */}
        <div className="h-3 bg-slate-100 dark:bg-white/5 rounded w-full mb-1 sm:hidden" />
        <div className="h-3 bg-slate-100 dark:bg-white/5 rounded w-2/3 sm:hidden" />

        {/* Precio skeleton */}
        <div className="mt-1 md:mt-auto md:mb-3 flex items-baseline gap-2">
          <div className="h-6 sm:h-5 bg-slate-200 dark:bg-white/10 rounded w-20" />
        </div>

        {/* Acciones skeleton */}
        <div className="mt-2 sm:mt-3 flex gap-2">
          <div className="flex-1 h-10 bg-slate-200 dark:bg-white/10 rounded-xl" />
          <div className="w-9 h-9 bg-slate-100 dark:bg-white/5 rounded-xl" />
        </div>
      </div>
    </div>
  );
}
