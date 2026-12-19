import ThemeToggle from './ThemeToggle';

export default function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="no-print mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 sm:text-2xl">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {actions}
        <ThemeToggle className="hidden lg:inline-flex" />
      </div>
    </div>
  );
}
