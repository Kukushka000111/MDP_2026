export default function AppFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-auto shrink-0 border-t border-line bg-paper dark:border-[#2F2F2B] dark:bg-[#111110]">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-ink-muted sm:px-6 lg:px-8 dark:text-[#8E8B84]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium text-ink dark:text-[#E7E5E0]">Культурный навигатор</span>
          <span aria-hidden="true">·</span>
          <span>Городская афиша и интерактивная карта Костромы</span>
        </div>
        <div className="tabular-nums">КГУ · {year}</div>
      </div>
    </footer>
  );
}
