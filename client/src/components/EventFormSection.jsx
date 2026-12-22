import { useEffect, useMemo, useState } from "react";
import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import { geocodeAddress } from "../api";
import { MAP_CENTER, MAP_DEFAULT_ZOOM } from "../constants";
import { fieldErrorClass } from "../utils";
import CustomSelect from "./CustomSelect";
import EventFeedCard from "./EventFeedCard";
import EventPointPicker from "./EventPointPicker";
import { IconArrowLeft, IconCheck, IconMapPin } from "./Icons";
import ImageUploadDropzone from "./ImageUploadDropzone";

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

function MapCenterUpdater({ latitude, longitude }) {
  const map = useMap();
  useEffect(() => {
    if (
      latitude !== ""
      && longitude !== ""
      && Number.isFinite(Number(latitude))
      && Number.isFinite(Number(longitude))
    ) {
      map.setView([Number(latitude), Number(longitude)], Math.max(map.getZoom(), 14));
    }
  }, [latitude, longitude, map]);
  return null;
}

function FormField({ id, label, error, hint, children }) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={id} className="form-label">
          {label}
        </label>
      )}
      {children}
      {hint && !error && <span className="text-xs text-muted">{hint}</span>}
      {error && <span className="text-xs text-rose-600">{error}</span>}
    </div>
  );
}

export default function EventFormSection({
  editingEventId,
  eventForm,
  setEventForm,
  meta,
  fieldErrors,
  eventSubmitError,
  eventSubmitMessage,
  organizerPreview,
  isPhoneVerified,
  onSubmit,
  onReset,
  onImageFileChange,
  onEditProfile,
  onOpenPhoneVerify,
  onBack,
  userRole,
  showToast
}) {
  const [geocoding, setGeocoding] = useState(false);

  const categoryOptions = useMemo(
    () => [
      { value: "", label: "Выберите рубрику" },
      ...(meta?.categories || []).map((item) => ({ value: item.id, label: item.name }))
    ],
    [meta?.categories]
  );

  const districtOptions = useMemo(
    () => [
      { value: "", label: "Выберите район" },
      ...(meta?.districts || []).map((item) => ({ value: item.id, label: item.name }))
    ],
    [meta?.districts]
  );

  const eventTypeOptions = [
    { value: "OFFICIAL", label: "Официальная афиша (публикация сразу)" },
    { value: "COMMUNITY", label: "Событие от жителей (через модерацию)" }
  ];

  const inputClass = (field) =>
    `input-field ${fieldErrorClass(Boolean(fieldErrors[field]))}`;

  const hasMarker =
    eventForm.latitude !== ""
    && eventForm.longitude !== ""
    && Number.isFinite(Number(eventForm.latitude))
    && Number.isFinite(Number(eventForm.longitude));

  const isAdmin = userRole === "ADMIN";
  const isOfficialSelected = isAdmin && eventForm.eventType === "OFFICIAL";
  const needsPhoneVerify = userRole === "USER" && !isPhoneVerified;

  const previewCategory =
    (meta?.categories || []).find((c) => c.id === eventForm.categoryId)?.name || "Категория";
  const previewDistrict =
    (meta?.districts || []).find((d) => d.id === eventForm.districtId)?.name || "";

  const previewEvent = {
    title: eventForm.title.trim() || "Название вашего события",
    description:
      eventForm.description.trim()
      || "Здесь появится короткое описание программы, которое увидят жители города в афише.",
    category_name: previewCategory,
    district_name: previewDistrict,
    address: eventForm.address.trim() || "Кострома, улица и номер дома",
    address_public: eventForm.addressPublic !== false,
    image_url: eventForm.imageUrl || "",
    starts_at: eventForm.startsAt || new Date(Date.now() + 2 * 24 * 3600 * 1000).toISOString(),
    ends_at: eventForm.endsAt || "",
    event_type: isOfficialSelected ? "OFFICIAL" : "COMMUNITY",
    organizer_name: organizerPreview?.name || "Организатор",
    organizer_verified: isPhoneVerified || isAdmin,
    max_participants: eventForm.maxParticipants ? Number(eventForm.maxParticipants) : null,
    registrations_count: 0
  };

  async function handleFindOnMap() {
    const query = eventForm.address.trim();
    if (!query) {
      showToast?.("Сначала введите адрес улицы и дома", "error");
      return;
    }
    setGeocoding(true);
    try {
      const results = await geocodeAddress(query);
      if (results.length === 0) {
        showToast?.("Не удалось определить координаты, поставьте метку кликом по карте", "error");
        return;
      }
      setEventForm((prev) => ({
        ...prev,
        latitude: String(results[0].latitude.toFixed(6)),
        longitude: String(results[0].longitude.toFixed(6))
      }));
      showToast?.("Точка отмечена на карте", "success");
    } finally {
      setGeocoding(false);
    }
  }

  let submitLabel = "Отправить на модерацию";
  if (editingEventId) submitLabel = "Сохранить изменения";
  else if (isOfficialSelected) submitLabel = "Опубликовать сразу";

  return (
    <section className="mx-auto max-w-6xl space-y-5 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          {onBack && (
            <button type="button" className="btn-ghost -ml-2 mb-1 text-xs" onClick={onBack}>
              <IconArrowLeft className="h-3.5 w-3.5" />
              <span>Назад к афише</span>
            </button>
          )}
          <h1 className="section-heading text-2xl">
            {editingEventId
              ? "Редактирование карточки"
              : isOfficialSelected
                ? "Публикация в официальную афишу"
                : "Предложить городское событие"}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {isOfficialSelected
              ? "Карточка сразу появится в каталоге и на карте Костромы"
              : "После проверки модератором событие появится в общей афише (лимит: 3 заявки в час)"}
          </p>
        </div>

        {editingEventId && (
          <button type="button" className="btn-secondary text-xs" onClick={onReset}>
            Отменить редактирование
          </button>
        )}
      </div>

      {needsPhoneVerify && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50/90 px-4 py-3 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          <span>
            Для подачи заявки необходимо подтвердить номер телефона по SMS.
          </span>
          <button
            type="button"
            className="btn-primary shrink-0 px-3.5 py-1.5 text-xs"
            onClick={onOpenPhoneVerify}
          >
            Подтвердить телефон
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <form onSubmit={onSubmit} className="space-y-5 lg:col-span-7" noValidate>
          <div className="card-surface space-y-4 p-5 sm:p-6">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Основная информация
            </h2>

            <FormField id="event-title" label="Название мероприятия" error={fieldErrors.title}>
              <input
                id="event-title"
                name="title"
                required
                className={inputClass("title")}
                placeholder="Например: Вечер хоровой музыки или турнир по шахматам"
                value={eventForm.title}
                onChange={(event) => setEventForm((prev) => ({ ...prev, title: event.target.value }))}
              />
            </FormField>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField id="event-category" label="Категория" error={fieldErrors.categoryId}>
                <CustomSelect
                  id="event-category"
                  value={eventForm.categoryId}
                  onChange={(val) => setEventForm((prev) => ({ ...prev, categoryId: val }))}
                  options={categoryOptions}
                  placeholder="Выберите рубрику"
                  hasError={Boolean(fieldErrors.categoryId)}
                />
              </FormField>

              <FormField id="event-district" label="Район Костромы" error={fieldErrors.districtId}>
                <CustomSelect
                  id="event-district"
                  value={eventForm.districtId || ""}
                  onChange={(val) => setEventForm((prev) => ({ ...prev, districtId: val }))}
                  options={districtOptions}
                  placeholder="Выберите район"
                  hasError={Boolean(fieldErrors.districtId)}
                />
              </FormField>
            </div>

            <FormField id="event-desc" label="Описание и программа" error={fieldErrors.description}>
              <textarea
                id="event-desc"
                name="description"
                rows={4}
                className={inputClass("description")}
                placeholder="Расскажите о программе встречи, кому подойдёт и что взять с собой"
                value={eventForm.description}
                onChange={(event) => setEventForm((prev) => ({ ...prev, description: event.target.value }))}
              />
            </FormField>
          </div>

          <div className="card-surface space-y-4 p-5 sm:p-6">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Дата и место проведения
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField id="event-starts" label="Начало" error={fieldErrors.startsAt}>
                <input
                  id="event-starts"
                  name="startsAt"
                  type="datetime-local"
                  required
                  className={`${inputClass("startsAt")} tabular-nums`}
                  value={eventForm.startsAt}
                  onChange={(event) => setEventForm((prev) => ({ ...prev, startsAt: event.target.value }))}
                />
              </FormField>

              <FormField id="event-ends" label="Окончание" error={fieldErrors.endsAt}>
                <input
                  id="event-ends"
                  name="endsAt"
                  type="datetime-local"
                  required
                  className={`${inputClass("endsAt")} tabular-nums`}
                  value={eventForm.endsAt}
                  onChange={(event) => setEventForm((prev) => ({ ...prev, endsAt: event.target.value }))}
                />
              </FormField>
            </div>

            <FormField
              id="event-address"
              label="Точный адрес"
              error={fieldErrors.address}
              hint="Город, улица и номер дома, например: Кострома, проспект Мира, 5"
            >
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id="event-address"
                  name="address"
                  required
                  autoComplete="street-address"
                  className={`flex-1 ${inputClass("address")}`}
                  placeholder="Кострома, проспект Мира, 5"
                  value={eventForm.address}
                  onChange={(event) => setEventForm((prev) => ({ ...prev, address: event.target.value }))}
                />
                <button
                  type="button"
                  disabled={geocoding}
                  className="btn-secondary shrink-0 px-3.5 text-xs"
                  onClick={handleFindOnMap}
                >
                  <IconMapPin className="h-3.5 w-3.5" />
                  <span>{geocoding ? "Поиск…" : "Найти на карте"}</span>
                </button>
              </div>
            </FormField>

            <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-300">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-line-strong accent-terracotta"
                checked={eventForm.addressPublic === false}
                onChange={(e) =>
                  setEventForm((prev) => ({ ...prev, addressPublic: !e.target.checked }))
                }
              />
              <span>Скрыть точный адрес и контакты до подтверждения записи участника</span>
            </label>
          </div>

          <div className="card-surface p-5 sm:p-6">
            <ImageUploadDropzone
              value={eventForm.imageUrl || ""}
              onChangeUrl={(url) => setEventForm((prev) => ({ ...prev, imageUrl: url }))}
              onFileChange={onImageFileChange}
              onClear={() => setEventForm((prev) => ({ ...prev, imageUrl: "" }))}
            />
          </div>

          <div className="card-surface space-y-4 p-5 sm:p-6">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Участники и контакты
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                id="event-limit"
                label="Лимит мест (необязательно)"
                error={fieldErrors.maxParticipants}
              >
                <input
                  id="event-limit"
                  name="maxParticipants"
                  type="number"
                  min="1"
                  className={`${inputClass("maxParticipants")} tabular-nums`}
                  placeholder="Без ограничения"
                  value={eventForm.maxParticipants}
                  onChange={(event) => setEventForm((prev) => ({ ...prev, maxParticipants: event.target.value }))}
                />
              </FormField>

              {isAdmin && (
                <FormField id="event-type" label="Источник публикации">
                  <CustomSelect
                    id="event-type"
                    value={eventForm.eventType}
                    onChange={(val) => setEventForm((prev) => ({ ...prev, eventType: val }))}
                    options={eventTypeOptions}
                  />
                </FormField>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-200/80 bg-zinc-50 px-3.5 py-2.5 text-xs dark:border-zinc-800 dark:bg-zinc-950/60">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-zinc-600 dark:text-zinc-400">
                <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                  {organizerPreview?.name || "Заполните профиль"}
                </span>
                {organizerPreview?.phone && <span className="tabular-nums">{organizerPreview.phone}</span>}
                {organizerPreview?.telegram && <span>{organizerPreview.telegram}</span>}
              </div>
              <button
                type="button"
                className="font-medium text-terracotta hover:underline"
                onClick={onEditProfile}
              >
                Изменить контакты
              </button>
            </div>

            {eventSubmitError && <p className="text-sm text-rose-600">{eventSubmitError}</p>}
            {eventSubmitMessage && (
              <p className="text-sm text-emerald-700 dark:text-emerald-400">{eventSubmitMessage}</p>
            )}

            <div className="flex flex-wrap gap-2.5 pt-2">
              <button type="submit" className="btn-primary px-5 py-2.5">
                {submitLabel}
              </button>
              {!editingEventId && (
                <button type="button" className="btn-secondary px-4 py-2.5" onClick={onReset}>
                  Очистить поля
                </button>
              )}
            </div>
          </div>
        </form>

        <aside className="space-y-5 lg:sticky lg:top-20 lg:col-span-5">
          <div className="card-surface space-y-2.5 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Точка на карте Костромы
              </span>
              {hasMarker ? (
                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <IconCheck className="h-3 w-3" />
                  Выбрано
                </span>
              ) : (
                <span className="text-[11px] text-muted">Кликните по карте</span>
              )}
            </div>

            {fieldErrors.mapMarker && (
              <p className="text-xs text-rose-600">{fieldErrors.mapMarker}</p>
            )}

            <div className="overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-800">
              <MapContainer
                center={MAP_CENTER}
                zoom={MAP_DEFAULT_ZOOM}
                style={{ height: "300px", width: "100%" }}
              >
                <TileLayer attribution={MAP_ATTRIBUTION} url={MAP_TILES_URL} />
                <EventPointPicker setEventForm={setEventForm} />
                <MapCenterUpdater latitude={eventForm.latitude} longitude={eventForm.longitude} />
                {hasMarker && (
                  <Marker
                    position={[Number(eventForm.latitude), Number(eventForm.longitude)]}
                    icon={isOfficialSelected ? OFFICIAL_PIN : COMMUNITY_PIN}
                  >
                    <Popup>Место проведения</Popup>
                  </Marker>
                )}
              </MapContainer>
            </div>

            <p className="text-[11px] tabular-nums text-muted">
              {hasMarker
                ? `Координаты: ${Number(eventForm.latitude).toFixed(5)}, ${Number(eventForm.longitude).toFixed(5)}`
                : "Нажмите «Найти на карте» рядом с адресом или кликните в нужную точку."}
            </p>
          </div>

          <div className="space-y-2">
            <p className="px-0.5 text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Предпросмотр в афише
            </p>
            <EventFeedCard event={previewEvent} compact isPreview />
          </div>
        </aside>
      </div>
    </section>
  );
}
