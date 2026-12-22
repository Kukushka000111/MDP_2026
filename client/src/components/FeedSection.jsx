import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import { getEventSuggestions } from "../api";
import { MAP_CENTER, MAP_DEFAULT_ZOOM } from "../constants";
import { canViewEventLocation, getQuickDateRange, isStaffRole } from "../utils";
import CustomSelect from "./CustomSelect";
import EventFeedCard from "./EventFeedCard";
import { IconClose, IconSearch, IconSliders } from "./Icons";

const MAP_TILES_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const MAP_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

const OFFICIAL_PIN = L.divIcon({
  className: "map-pin-icon",
  html: '<span class="map-pin-dot map-pin-dot--official"><span class="map-pin-inner"></span></span>',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
  popupAnchor: [0, -14]
});

const COMMUNITY_PIN = L.divIcon({
  className: "map-pin-icon",
  html: '<span class="map-pin-dot map-pin-dot--community"><span class="map-pin-inner"></span></span>',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
  popupAnchor: [0, -14]
});

function FeedMap({ mapEvents, totalShown, viewMode, setViewMode, onOpenEvent, className = "" }) {
  return (
    <div className={`relative overflow-hidden rounded-2xl border border-line bg-surface-muted dark:border-[#2F2F2B] dark:bg-[#1A1A18] ${className}`}>
      <MapContainer
        center={MAP_CENTER}
        zoom={MAP_DEFAULT_ZOOM}
        className="z-0 h-full w-full min-h-[24rem]"
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer attribution={MAP_ATTRIBUTION} url={MAP_TILES_URL} />
        {mapEvents.map((event) => (
          <Marker
            key={event.id}
            position={[Number(event.latitude), Number(event.longitude)]}
            icon={event.event_type === "OFFICIAL" ? OFFICIAL_PIN : COMMUNITY_PIN}
          >
            <Popup>
              <div className="w-[216px] space-y-1.5 text-xs">
                {event.image_url && (
                  <img
                    src={event.image_url}
                    alt=""
                    className="h-24 w-full rounded-[8px] object-cover"
                  />
                )}
                <p className="font-medium text-terracotta">
                  {new Date(event.starts_at).toLocaleString("ru-RU", {
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit"
                  })}
                  {" · "}
                  <span className="text-ink-muted">
                    {event.event_type === "OFFICIAL" ? "Официально" : "От жителей"}
                  </span>
                </p>
                <p className="font-display text-sm font-bold leading-snug text-ink">{event.title}</p>
                <p className="text-ink-muted">{event.address}</p>
                <button
                  type="button"
                  className="mt-1 inline-block rounded-[8px] bg-ink px-3 py-1.5 text-xs font-medium text-white hover:bg-ink-hover"
                  onClick={() => onOpenEvent(event.id)}
                >
                  Подробнее
                </button>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      <div className="absolute bottom-3.5 left-1/2 z-[500] flex -translate-x-1/2 items-center gap-1 rounded-full border border-line bg-surface/95 px-1.5 py-1 text-xs shadow-sm backdrop-blur-sm dark:border-[#2F2F2B] dark:bg-[#1A1A18]/95">
        <button
          type="button"
          onClick={() => setViewMode("split")}
          className={`hidden whitespace-nowrap rounded-full px-3 py-1 font-medium transition-colors lg:inline-block ${
            viewMode === "split"
              ? "bg-ink text-white dark:bg-[#F4F3EF] dark:text-[#18181B]"
              : "text-ink-muted hover:text-ink dark:text-[#A8A59E]"
          }`}
        >
          Лента и карта
        </button>
        <button
          type="button"
          onClick={() => setViewMode("list")}
          className={`whitespace-nowrap rounded-full px-3 py-1 font-medium transition-colors ${
            viewMode === "list"
              ? "bg-ink text-white dark:bg-[#F4F3EF] dark:text-[#18181B]"
              : "text-ink-muted hover:text-ink dark:text-[#A8A59E]"
          }`}
        >
          Только список
        </button>
        <button
          type="button"
          onClick={() => setViewMode("map")}
          className={`whitespace-nowrap rounded-full px-3 py-1 font-medium transition-colors ${
            viewMode === "map"
              ? "bg-ink text-white dark:bg-[#F4F3EF] dark:text-[#18181B]"
              : "text-ink-muted hover:text-ink dark:text-[#A8A59E]"
          }`}
        >
          Только карта
        </button>
      </div>

      <div className="pointer-events-none absolute right-3 top-3 z-[500] hidden items-center gap-3 rounded-full border border-line bg-surface/90 px-3 py-1 text-[11px] font-medium text-ink-muted backdrop-blur-sm sm:flex dark:border-[#2F2F2B] dark:bg-[#1A1A18]/90 dark:text-[#C5C2BB]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-ink dark:bg-[#F4F3EF]" />
          Официальные
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-terracotta" />
          От жителей
        </span>
        <span className="tabular-nums text-ink-muted/80">
          {mapEvents.length}/{totalShown}
        </span>
      </div>
    </div>
  );
}

export default function FeedSection({
  filters,
  setFilters,
  meta,
  events,
  loading,
  total,
  page,
  totalPages,
  onPageChange,
  onResetFilters,
  favorites,
  token,
  user,
  myEventIds,
  registrationStatusMap,
  onToggleFavorite,
  onAttendAction,
  onOpenEvent,
  onDeleteEvent,
  onReportEvent,
  onOpenUser
}) {
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [viewMode, setViewMode] = useState("split");
  const [suggestions, setSuggestions] = useState([]);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const searchBoxRef = useRef(null);

  const districtOptions = useMemo(
    () => [
      { value: "", label: "Все районы" },
      ...(meta?.districts || []).map((item) => ({ value: item.id, label: item.name }))
    ],
    [meta?.districts]
  );

  const categoryOptions = useMemo(
    () => [
      { value: "", label: "Все категории" },
      ...(meta?.categories || []).map((item) => ({ value: item.id, label: item.name }))
    ],
    [meta?.categories]
  );

  useEffect(() => {
    const q = filters.q.trim();
    if (q.length < 2) {
      setSuggestions([]);
      return undefined;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      const items = await getEventSuggestions(q);
      if (!cancelled) setSuggestions(items);
    }, 220);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [filters.q]);

  useEffect(() => {
    function handleOutside(event) {
      if (searchBoxRef.current && !searchBoxRef.current.contains(event.target)) {
        setSuggestOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const activeTags = useMemo(() => {
    const tags = [];
    if (filters.districtId) {
      const d = (meta?.districts || []).find((item) => item.id === filters.districtId);
      if (d) tags.push({ key: "districtId", label: d.name, clear: () => setFilters((p) => ({ ...p, districtId: "" })) });
    }
    if (filters.categoryId) {
      const c = (meta?.categories || []).find((item) => item.id === filters.categoryId);
      if (c) tags.push({ key: "categoryId", label: c.name, clear: () => setFilters((p) => ({ ...p, categoryId: "" })) });
    }
    if (filters.eventType) {
      tags.push({
        key: "eventType",
        label: filters.eventType === "OFFICIAL" ? "Официальная афиша" : "От жителей",
        clear: () => setFilters((p) => ({ ...p, eventType: "" }))
      });
    }
    if (filters.dateFrom || filters.dateTo) {
      const text =
        filters.dateFrom && filters.dateTo && filters.dateFrom === filters.dateTo
          ? filters.dateFrom
          : `${filters.dateFrom || "..."} / ${filters.dateTo || "..."}`;
      tags.push({
        key: "dates",
        label: text,
        clear: () => setFilters((p) => ({ ...p, dateFrom: "", dateTo: "" }))
      });
    }
    if (filters.archive) {
      tags.push({
        key: "archive",
        label: "Архив",
        clear: () => setFilters((p) => ({ ...p, archive: false }))
      });
    }
    return tags;
  }, [filters, meta, setFilters]);

  const mapEvents = events.filter((event) => {
    const canView = canViewEventLocation({
      event,
      registrationStatus: registrationStatusMap.get(event.id),
      isOrganizer: event.created_by === user?.id || myEventIds.has(event.id),
      isAdmin: isStaffRole(user?.role)
    });
    return (
      canView
      && event.latitude != null
      && event.longitude != null
      && Number.isFinite(Number(event.latitude))
      && Number.isFinite(Number(event.longitude))
    );
  });

  function applyQuickPreset(preset) {
    if (preset === "archive") {
      setFilters((prev) => ({ ...prev, archive: true, dateFrom: "", dateTo: "" }));
      return;
    }
    if (preset === "upcoming") {
      setFilters((prev) => ({ ...prev, archive: false, dateFrom: "", dateTo: "" }));
      return;
    }
    const range = getQuickDateRange(preset);
    setFilters((prev) => ({ ...prev, archive: false, ...range }));
  }

  const todayRange = getQuickDateRange("today");
  const weekendRange = getQuickDateRange("weekend");
  const isTodayActive = !filters.archive && filters.dateFrom === todayRange.dateFrom && filters.dateTo === todayRange.dateTo && Boolean(todayRange.dateFrom);
  const isWeekendActive = !filters.archive && filters.dateFrom === weekendRange.dateFrom && filters.dateTo === weekendRange.dateTo && Boolean(weekendRange.dateFrom);
  const isUpcomingAll = !filters.archive && !filters.dateFrom && !filters.dateTo;

  const sourceChipClass = (active) =>
    `whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors duration-150 ${
      active
        ? "bg-ink text-white dark:bg-[#F4F3EF] dark:text-[#18181B]"
        : "border border-line bg-surface text-ink-muted hover:border-line-strong hover:text-ink dark:border-[#2F2F2B] dark:bg-[#1A1A18] dark:text-[#A8A59E]"
    }`;

  const periodChipClass = (active) =>
    `whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors duration-150 ${
      active
        ? "bg-terracotta text-white"
        : "border border-line bg-surface text-ink-muted hover:border-line-strong hover:text-ink dark:border-[#2F2F2B] dark:bg-[#1A1A18] dark:text-[#A8A59E]"
    }`;

  return (
    <div className="mx-auto w-full max-w-[1440px] flex-1 px-3 py-6 sm:px-6 lg:px-8">
      <div className={viewMode === "split" ? "grid grid-cols-1 items-start gap-7 lg:grid-cols-12" : ""}>
        <div className={viewMode === "split" ? "lg:col-span-7" : ""}>
          <search className="mb-6 space-y-3.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h1 className="font-display text-3xl font-bold tracking-[-0.03em] text-ink sm:text-[34px] dark:text-[#F4F3EF]">
                Афиша Костромы
              </h1>
              <span className="text-xs font-medium tabular-nums text-ink-muted dark:text-[#A8A59E]">
                {filters.archive ? "В архиве" : "Культурных событий"}: {total} · Кострома
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div ref={searchBoxRef} className="relative min-w-[200px] flex-1">
                <label htmlFor="catalog-search" className="sr-only">
                  Поиск событий
                </label>
                <div className="relative flex items-center">
                  <IconSearch className="pointer-events-none absolute left-3.5 h-4 w-4 text-ink-muted" />
                  <input
                    id="catalog-search"
                    name="q"
                    type="search"
                    autoComplete="off"
                    spellCheck={false}
                    enterKeyHint="search"
                    className="input-field pl-10 pr-8"
                    placeholder="Поиск событий и мест"
                    value={filters.q}
                    onFocus={() => setSuggestOpen(true)}
                    onChange={(event) => {
                      setFilters((prev) => ({ ...prev, q: event.target.value }));
                      setSuggestOpen(true);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Escape" || event.key === "Enter") setSuggestOpen(false);
                    }}
                  />
                  {filters.q && (
                    <button
                      type="button"
                      aria-label="Очистить поиск"
                      className="absolute right-2.5 rounded p-1 text-ink-muted hover:text-ink"
                      onClick={() => {
                        setFilters((prev) => ({ ...prev, q: "" }));
                        setSuggestions([]);
                      }}
                    >
                      <IconClose className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {suggestOpen && filters.q.trim().length >= 2 && suggestions.length > 0 && (
                  <ul
                    role="listbox"
                    aria-label="Подсказки поиска"
                    className="absolute left-0 right-0 z-[1200] mt-1.5 overflow-hidden rounded-[12px] border border-line bg-surface p-1 shadow-lg shadow-ink/10 dark:border-[#2F2F2B] dark:bg-[#1A1A18]"
                  >
                    {suggestions.map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          className="flex w-full items-center justify-between gap-3 rounded-[8px] px-3 py-2 text-left text-sm transition-colors hover:bg-surface-muted dark:hover:bg-[#262623]"
                          onClick={() => {
                            setSuggestOpen(false);
                            onOpenEvent(item.id);
                          }}
                        >
                          <span className="truncate font-medium text-ink dark:text-[#F4F3EF]">
                            {item.title}
                          </span>
                          <span className="shrink-0 text-xs text-ink-muted">
                            {item.district_name ? `${item.district_name} · ` : ""}
                            {item.category_name}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="hidden items-center gap-2 sm:flex">
                <CustomSelect
                  ariaLabel="Район города"
                  value={filters.districtId}
                  onChange={(val) => setFilters((prev) => ({ ...prev, districtId: val }))}
                  options={districtOptions}
                  className="w-40"
                />
                <CustomSelect
                  ariaLabel="Категория"
                  value={filters.categoryId}
                  onChange={(val) => setFilters((prev) => ({ ...prev, categoryId: val }))}
                  options={categoryOptions}
                  className="w-44"
                />
              </div>

              <button
                type="button"
                className="btn-secondary px-3 py-2 sm:hidden"
                aria-expanded={mobileFiltersOpen}
                onClick={() => setMobileFiltersOpen((open) => !open)}
              >
                <IconSliders className="h-4 w-4" />
                <span>Фильтры</span>
              </button>
            </div>

            {mobileFiltersOpen && (
              <div className="grid grid-cols-1 gap-2 sm:hidden">
                <CustomSelect
                  ariaLabel="Район города"
                  value={filters.districtId}
                  onChange={(val) => setFilters((prev) => ({ ...prev, districtId: val }))}
                  options={districtOptions}
                />
                <CustomSelect
                  ariaLabel="Категория"
                  value={filters.categoryId}
                  onChange={(val) => setFilters((prev) => ({ ...prev, categoryId: val }))}
                  options={categoryOptions}
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="date"
                    aria-label="Дата с"
                    className="input-field tabular-nums"
                    value={filters.dateFrom}
                    onChange={(event) =>
                      setFilters((prev) => ({ ...prev, archive: false, dateFrom: event.target.value }))
                    }
                  />
                  <input
                    type="date"
                    aria-label="Дата по"
                    className="input-field tabular-nums"
                    value={filters.dateTo}
                    onChange={(event) =>
                      setFilters((prev) => ({ ...prev, archive: false, dateTo: event.target.value }))
                    }
                  />
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Тип организатора">
                <button
                  type="button"
                  className={sourceChipClass(filters.eventType === "")}
                  onClick={() => setFilters((prev) => ({ ...prev, eventType: "" }))}
                >
                  Все
                </button>
                <button
                  type="button"
                  className={sourceChipClass(filters.eventType === "OFFICIAL")}
                  onClick={() => setFilters((prev) => ({ ...prev, eventType: "OFFICIAL" }))}
                >
                  Официальная афиша
                </button>
                <button
                  type="button"
                  className={sourceChipClass(filters.eventType === "COMMUNITY")}
                  onClick={() => setFilters((prev) => ({ ...prev, eventType: "COMMUNITY" }))}
                >
                  От жителей
                </button>
              </div>

              <span className="hidden h-4 w-px bg-line sm:inline-block dark:bg-[#2F2F2B]" aria-hidden="true" />

              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Выбор периода">
                {[
                  { id: "upcoming", label: "Актуальные", active: isUpcomingAll },
                  { id: "today", label: "Сегодня", active: isTodayActive },
                  { id: "weekend", label: "Выходные", active: isWeekendActive },
                  { id: "archive", label: "Прошедшие", active: filters.archive }
                ].map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => applyQuickPreset(chip.id)}
                    className={periodChipClass(chip.active)}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>

              {viewMode !== "map" && (
                <button
                  type="button"
                  onClick={() => setViewMode(viewMode === "list" ? "split" : "list")}
                  className="ml-auto hidden text-xs font-medium text-ink-muted underline-offset-4 hover:text-ink hover:underline lg:inline-block dark:text-[#A8A59E]"
                >
                  {viewMode === "list" ? "Показать карту" : "Скрыть карту"}
                </button>
              )}

              <button
                type="button"
                onClick={() => setViewMode(viewMode === "map" ? "list" : "map")}
                className="ml-auto text-xs font-medium text-terracotta underline-offset-4 hover:underline lg:hidden"
              >
                {viewMode === "map" ? "Показать список" : "Открыть карту"}
              </button>
            </div>

            {activeTags.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {activeTags.map((tag) => (
                  <button
                    key={tag.key}
                    type="button"
                    onClick={tag.clear}
                    className="inline-flex items-center gap-1 rounded-full border border-terracotta-border bg-terracotta-soft px-2.5 py-0.5 text-xs font-medium text-terracotta transition-colors hover:bg-orange-100/70 dark:border-terracotta/50 dark:bg-terracotta/20 dark:text-orange-300"
                  >
                    <span>{tag.label}</span>
                    <IconClose className="h-3 w-3" />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="px-1.5 py-0.5 text-xs font-medium text-ink-muted hover:text-ink hover:underline"
                >
                  Сбросить все
                </button>
              </div>
            )}
          </search>

          {viewMode === "map" ? (
            <FeedMap
              mapEvents={mapEvents}
              totalShown={events.length}
              viewMode={viewMode}
              setViewMode={setViewMode}
              onOpenEvent={onOpenEvent}
              className="h-[calc(100vh-14rem)] min-h-[460px]"
            />
          ) : (
            <>
              {loading && (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  {[1, 2, 3, 4].map((n) => (
                    <div key={n} className="card-surface overflow-hidden">
                      <div className="aspect-[16/10] animate-pulse bg-surface-muted dark:bg-[#232320]" />
                      <div className="space-y-2.5 p-4">
                        <div className="h-3.5 w-1/3 animate-pulse rounded bg-surface-muted dark:bg-[#232320]" />
                        <div className="h-5 w-4/5 animate-pulse rounded bg-surface-muted dark:bg-[#232320]" />
                        <div className="h-3.5 w-2/3 animate-pulse rounded bg-surface-muted dark:bg-[#232320]" />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {!loading && events.length === 0 && (
                <div className="empty-state space-y-3 py-16">
                  <p className="font-display text-base font-bold text-ink dark:text-[#F4F3EF]">
                    {activeTags.length > 0 || filters.q.trim()
                      ? "По выбранным фильтрам ничего не нашлось"
                      : "На этот период мероприятий пока нет"}
                  </p>
                  <p className="text-xs text-muted">
                    Попробуйте сбросить ограничения или выбрать другую категорию.
                  </p>
                  {(activeTags.length > 0 || filters.q.trim()) && (
                    <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                      <button type="button" className="btn-primary text-xs" onClick={onResetFilters}>
                        Сбросить фильтры
                      </button>
                      {(meta?.categories || []).slice(0, 3).map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          className="btn-secondary px-3 py-1.5 text-xs"
                          onClick={() => {
                            onResetFilters();
                            setFilters((prev) => ({ ...prev, categoryId: cat.id }));
                          }}
                        >
                          {cat.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {!loading && events.length > 0 && (
                <div
                  className={`grid grid-cols-1 gap-5 ${
                    viewMode === "list"
                      ? "md:grid-cols-2 lg:grid-cols-3"
                      : "md:grid-cols-2"
                  }`}
                >
                  {events.map((event) => (
                    <EventFeedCard
                      key={event.id}
                      compact
                      event={event}
                      registrationStatus={registrationStatusMap.get(event.id)}
                      isFavorite={favorites.includes(event.id)}
                      canDelete={isStaffRole(user?.role) || myEventIds.has(event.id)}
                      token={token}
                      user={user}
                      onToggleFavorite={onToggleFavorite}
                      onAttendAction={onAttendAction}
                      onOpenEvent={onOpenEvent}
                      onDeleteEvent={onDeleteEvent}
                      onReport={onReportEvent}
                      onOpenUser={onOpenUser}
                    />
                  ))}
                </div>
              )}

              {totalPages > 1 && (
                <div className="mt-7 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    disabled={page <= 1}
                    className="btn-secondary px-4 py-1.5 text-xs"
                    onClick={() => onPageChange(page - 1)}
                  >
                    Предыдущая
                  </button>
                  <span className="text-xs font-medium tabular-nums text-ink-muted">
                    Страница {page} из {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    className="btn-secondary px-4 py-1.5 text-xs"
                    onClick={() => onPageChange(page + 1)}
                  >
                    Следующая
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {viewMode === "split" && (
          <aside className="hidden lg:sticky lg:top-[5.25rem] lg:col-span-5 lg:block">
            <FeedMap
              mapEvents={mapEvents}
              totalShown={events.length}
              viewMode={viewMode}
              setViewMode={setViewMode}
              onOpenEvent={onOpenEvent}
              className="h-[calc(100vh-6.75rem)] min-h-[540px]"
            />
          </aside>
        )}
      </div>
    </div>
  );
}
