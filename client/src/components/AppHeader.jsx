import { PAGES } from "../constants";
import { isStaffRole } from "../utils";
import { IconHeart, IconPlus, IconShield } from "./Icons";
import NotificationBell from "./NotificationBell";
import SiteLogo from "./SiteLogo";
import ThemeToggle from "./ThemeToggle";

function NavButton({ active, children, onClick, className = "" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
        active
          ? "bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100"
          : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/60 dark:hover:text-zinc-100"
      } ${className}`}
    >
      {children}
    </button>
  );
}

function IconNavButton({ active, label, onClick, children, className = "" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors ${
        active
          ? "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400"
          : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
      } ${className}`}
    >
      {children}
    </button>
  );
}

export default function AppHeader({
  token,
  userRole,
  page,
  profileAvatarUrl,
  profileInitial,
  onNavigate,
  showToast,
  theme,
  onThemeChange
}) {
  const avatarLetter = (profileInitial || "?").trim().charAt(0).toUpperCase() || "?";
  const isStaff = isStaffRole(userRole);

  return (
    <header className="sticky top-0 z-[1000] shrink-0 border-b border-zinc-200/90 bg-white/95 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-900/95">
      <div className="mx-auto flex h-14 max-w-[1560px] items-center justify-between gap-2 px-3 sm:h-16 sm:gap-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-4 lg:gap-6">
          <button
            type="button"
            className="flex min-w-0 shrink items-center gap-2.5 text-left"
            onClick={() => onNavigate(PAGES.FEED)}
          >
            <SiteLogo size={32} />
            <div className="flex min-w-0 items-baseline gap-2">
              <span className="truncate text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 sm:text-base lg:text-lg">
                <span className="sm:hidden">Навигатор</span>
                <span className="hidden sm:inline">Культурный навигатор</span>
              </span>
              <span className="hidden shrink-0 rounded-md bg-zinc-100 px-1.5 py-0.5 text-[11px] font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400 md:inline">
                Кострома
              </span>
            </div>
          </button>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Основная навигация">
            <NavButton active={page === PAGES.FEED} onClick={() => onNavigate(PAGES.FEED)}>
              Афиша
            </NavButton>
            {token && (
              <NavButton
                active={page === PAGES.MY_EVENTS || page === PAGES.ATTENDING}
                onClick={() => onNavigate(PAGES.MY_EVENTS)}
              >
                Мои заявки
              </NavButton>
            )}
            {token && isStaff && (
              <NavButton
                active={page === PAGES.MODERATION}
                onClick={() => onNavigate(PAGES.MODERATION)}
              >
                Модерация
              </NavButton>
            )}
          </nav>
        </div>

        {!token ? (
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <IconNavButton
              active={page === PAGES.FAVORITES}
              label="Избранное"
              onClick={() => onNavigate(PAGES.FAVORITES)}
            >
              <IconHeart className="h-[18px] w-[18px]" filled={page === PAGES.FAVORITES} />
            </IconNavButton>
            <ThemeToggle theme={theme} onChange={onThemeChange} />
            <button
              type="button"
              className="whitespace-nowrap rounded-lg px-2.5 py-1.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              onClick={() => onNavigate(PAGES.LOGIN)}
            >
              Войти
            </button>
            <button
              type="button"
              className="btn-primary whitespace-nowrap px-3 py-1.5 text-sm sm:px-4"
              onClick={() => onNavigate(PAGES.REGISTER)}
            >
              <span className="sm:hidden">Создать</span>
              <span className="hidden sm:inline">Регистрация</span>
            </button>
          </div>
        ) : (
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={() => onNavigate(PAGES.CREATE_EVENT)}
              className="btn-primary whitespace-nowrap px-2.5 py-1.5 text-sm sm:px-3.5"
            >
              <IconPlus className="h-4 w-4" />
              <span className="hidden sm:inline">Предложить событие</span>
            </button>

            <NavButton
              active={page === PAGES.MY_EVENTS || page === PAGES.ATTENDING}
              onClick={() => onNavigate(PAGES.MY_EVENTS)}
              className="hidden sm:inline-flex md:hidden"
            >
              Заявки
            </NavButton>

            {isStaff && (
              <IconNavButton
                active={page === PAGES.MODERATION}
                label="Панель модерации"
                onClick={() => onNavigate(PAGES.MODERATION)}
                className="md:hidden"
              >
                <IconShield className="h-[18px] w-[18px]" />
              </IconNavButton>
            )}

            <IconNavButton
              active={page === PAGES.FAVORITES}
              label="Избранное"
              onClick={() => onNavigate(PAGES.FAVORITES)}
            >
              <IconHeart className="h-[18px] w-[18px]" filled={page === PAGES.FAVORITES} />
            </IconNavButton>

            <NotificationBell token={token} showToast={showToast} />
            <ThemeToggle theme={theme} onChange={onThemeChange} />

            <button
              type="button"
              onClick={() => onNavigate(PAGES.PROFILE)}
              aria-label="Личный кабинет"
              title="Личный кабинет"
              className={`ml-0.5 flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border text-xs font-semibold transition-colors sm:h-9 sm:w-9 ${
                page === PAGES.PROFILE || page === PAGES.PROFILE_EDIT
                  ? "border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950 dark:text-blue-300"
                  : "border-zinc-300 bg-zinc-100 text-zinc-800 hover:border-zinc-400 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
              }`}
            >
              {profileAvatarUrl ? (
                <img src={profileAvatarUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                avatarLetter
              )}
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
