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
      className={`relative whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors duration-150 ${
        active
          ? "text-ink dark:text-[#F4F3EF]"
          : "text-ink-muted hover:text-ink dark:text-[#A8A59E] dark:hover:text-[#F4F3EF]"
      } ${className}`}
    >
      {children}
      {active && (
        <span className="absolute inset-x-3.5 -bottom-[17px] hidden h-[2px] rounded-full bg-terracotta md:block" />
      )}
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
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors duration-150 ${
        active
          ? "bg-terracotta-soft text-terracotta dark:bg-terracotta/20 dark:text-orange-400"
          : "text-ink-muted hover:bg-surface-muted hover:text-ink dark:text-[#A8A59E] dark:hover:bg-[#262623] dark:hover:text-[#F4F3EF]"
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
    <header className="sticky top-0 z-[1000] shrink-0 border-b border-line bg-[#FAF9F6]/90 backdrop-blur-md dark:border-[#2F2F2B] dark:bg-[#111110]/90">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-2 px-3 sm:h-16 sm:gap-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-5 lg:gap-8">
          <button
            type="button"
            className="flex min-w-0 shrink items-center gap-2 text-left"
            onClick={() => onNavigate(PAGES.FEED)}
          >
            <SiteLogo size={26} />
            <div className="flex min-w-0 items-center gap-2">
              <span className="font-display truncate text-sm font-bold tracking-[-0.02em] text-ink dark:text-[#F4F3EF] sm:text-base">
                <span className="sm:hidden">Навигатор</span>
                <span className="hidden sm:inline">Культурный навигатор</span>
              </span>
              <span className="hidden shrink-0 rounded-full border border-line bg-surface px-2 py-0.5 text-[11px] font-medium text-ink-muted dark:border-[#2F2F2B] dark:bg-[#1A1A18] dark:text-[#A8A59E] md:inline">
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
              className="whitespace-nowrap rounded-[10px] px-2.5 py-1.5 text-sm font-medium text-ink-muted transition-colors duration-150 hover:text-ink dark:text-[#A8A59E] dark:hover:text-[#F4F3EF]"
              onClick={() => onNavigate(PAGES.LOGIN)}
            >
              Войти
            </button>
            <button
              type="button"
              className="btn-primary whitespace-nowrap px-3.5 py-2 text-sm"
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
              className="btn-primary whitespace-nowrap px-2.5 py-2 text-sm sm:px-4"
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

            <button
              type="button"
              onClick={() => onNavigate(PAGES.FAVORITES)}
              aria-label="Избранное"
              title="Избранное"
              className={`inline-flex h-9 items-center gap-1.5 rounded-full px-2.5 text-sm font-medium transition-colors duration-150 ${
                page === PAGES.FAVORITES
                  ? "bg-terracotta-soft text-terracotta dark:bg-terracotta/20 dark:text-orange-400"
                  : "text-ink-muted hover:bg-surface-muted hover:text-ink dark:text-[#A8A59E] dark:hover:bg-[#262623] dark:hover:text-[#F4F3EF]"
              }`}
            >
              <IconHeart className="h-[18px] w-[18px]" filled={page === PAGES.FAVORITES} />
              <span className="hidden lg:inline">Избранное</span>
            </button>

            <NotificationBell token={token} showToast={showToast} />
            <ThemeToggle theme={theme} onChange={onThemeChange} />

            <button
              type="button"
              onClick={() => onNavigate(PAGES.PROFILE)}
              aria-label="Личный кабинет"
              title="Личный кабинет"
              className={`ml-0.5 flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border text-xs font-semibold transition-colors duration-150 sm:h-9 sm:w-9 ${
                page === PAGES.PROFILE || page === PAGES.PROFILE_EDIT
                  ? "border-terracotta bg-terracotta-soft text-terracotta dark:border-orange-500 dark:bg-terracotta/25 dark:text-orange-300"
                  : "border-line bg-surface text-ink hover:border-line-strong dark:border-[#2F2F2B] dark:bg-[#1A1A18] dark:text-[#F4F3EF]"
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
