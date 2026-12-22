export default function AppFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-auto shrink-0 border-t border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs text-zinc-500 sm:px-6 dark:text-zinc-400">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium text-zinc-800 dark:text-zinc-200">Культурный навигатор</span>
          <span aria-hidden="true">·</span>
          <span>Городская афиша и карта событий Костромы</span>
        </div>
        <div className="tabular-nums">КГУ · {year}</div>
      </div>
    </footer>
  );
}
