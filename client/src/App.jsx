import { useCallback, useEffect, useMemo, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  addServerFavorite,
  attendEvent,
  checkApiHealth,
  createEvent,
  deleteEvent,
  getAdminStats,
  getEventDetails,
  getEventReports,
  getEvents,
  getFavoriteEvents,
  getMe,
  getMeta,
  getModerationQueue,
  getMyAttendingEvents,
  getMyCreatedEvents,
  getMyProfile,
  getParticipants,
  getReviews,
  getServerFavorites,
  getUserProfile,
  leaveEvent,
  moderateEvent,
  removeEventParticipant,
  removeServerFavorite,
  reportEvent,
  reviewEventRegistration,
  updateEvent,
  updateMyTheme,
  upsertReview
} from "./api";
import AppFooter from "./components/AppFooter";
import AppHeader from "./components/AppHeader";
import AttendApplyModal from "./components/AttendApplyModal";
import EventDetailSection from "./components/EventDetailSection";
import EventFormSection from "./components/EventFormSection";
import FavoritesSection from "./components/FavoritesSection";
import FeedSection from "./components/FeedSection";
import LoginPage from "./components/LoginPage";
import ModerationPanel from "./components/ModerationPanel";
import MyActivitySection from "./components/MyActivitySection";
import PhoneVerifyModal from "./components/PhoneVerifyModal";
import ProfileEditSection from "./components/ProfileEditSection";
import RegisterPage from "./components/RegisterPage";
import ReportEventModal from "./components/ReportEventModal";
import UserProfileView from "./components/UserProfileView";
import { FAVORITES_KEY, PAGE_SIZE, PAGES, TOKEN_KEY } from "./constants";
import { applyTheme, getStoredTheme, normalizeTheme } from "./theme";
import Toast from "./Toast";
import {
  EMPTY_EVENT_FORM,
  isStaffRole,
  readImageFileAsDataUrl,
  toDatetimeLocalValue,
  validateEventForm
} from "./utils";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png"
});

function parseHashRoute() {
  const raw = window.location.hash.replace(/^#/, "");
  if (!raw) return { page: PAGES.FEED, eventId: "", userId: "" };
  if (raw.startsWith("event/")) {
    return { page: PAGES.EVENT, eventId: raw.slice(6), userId: "" };
  }
  if (raw.startsWith("user/")) {
    return { page: PAGES.USER, eventId: "", userId: raw.slice(5) };
  }
  if (Object.values(PAGES).includes(raw)) {
    return { page: raw, eventId: "", userId: "" };
  }
  return { page: PAGES.FEED, eventId: "", userId: "" };
}

function parseLocalFavorites() {
  const raw = localStorage.getItem(FAVORITES_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw);
  } catch (_error) {
    return [];
  }
}

export default function App() {
  const initialRoute = parseHashRoute();
  const [page, setPage] = useState(initialRoute.page);
  const [events, setEvents] = useState([]);
  const [eventsTotal, setEventsTotal] = useState(0);
  const [eventsPage, setEventsPage] = useState(1);
  const [eventsTotalPages, setEventsTotalPages] = useState(1);
  const [adminStats, setAdminStats] = useState(null);
  const [eventDetails, setEventDetails] = useState(null);
  const [eventNotFound, setEventNotFound] = useState(false);
  const [routeEventId, setRouteEventId] = useState(initialRoute.eventId);
  const [routeUserId, setRouteUserId] = useState(initialRoute.userId);
  const [viewedProfile, setViewedProfile] = useState(null);
  const [meta, setMeta] = useState({ categories: [], districts: [], rejectionReasons: [] });
  const [favorites, setFavorites] = useState(parseLocalFavorites);
  const [favoriteEventsList, setFavoriteEventsList] = useState([]);
  const [token, setToken] = useState(localStorage.getItem(TOKEN_KEY) || "");
  const [user, setUser] = useState(null);
  const [myProfile, setMyProfile] = useState(null);
  const [myEvents, setMyEvents] = useState([]);
  const [myAttending, setMyAttending] = useState([]);
  const [participantsByEvent, setParticipantsByEvent] = useState({});
  const [eventForm, setEventForm] = useState(EMPTY_EVENT_FORM);
  const [editingEventId, setEditingEventId] = useState("");
  const [apiOffline, setApiOffline] = useState(false);
  const [metaError, setMetaError] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [moderationFilter, setModerationFilter] = useState("");
  const [moderationComments, setModerationComments] = useState({});
  const [debouncedQ, setDebouncedQ] = useState("");
  const [queue, setQueue] = useState([]);
  const [eventReports, setEventReports] = useState([]);
  const [theme, setTheme] = useState(getStoredTheme);
  const [reviewsByEvent, setReviewsByEvent] = useState({});
  const [reviewForm, setReviewForm] = useState({ rating: 5, body: "" });
  const [attendModal, setAttendModal] = useState({ open: false, eventId: "", title: "" });
  const [reportModal, setReportModal] = useState({ open: false, eventId: "", title: "" });
  const [phoneVerifyOpen, setPhoneVerifyOpen] = useState(false);
  const [eventSubmitMessage, setEventSubmitMessage] = useState("");
  const [eventSubmitError, setEventSubmitError] = useState("");
  const [eventFieldErrors, setEventFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    q: "",
    categoryId: "",
    districtId: "",
    eventType: "",
    dateFrom: "",
    dateTo: "",
    archive: false
  });

  function applyRoute(route) {
    setPage(route.page);
    setRouteEventId(route.eventId);
    setRouteUserId(route.userId);
  }

  function navigate(nextPage, eventId = "", userId = "") {
    if (nextPage === PAGES.EVENT && eventId) {
      applyRoute({ page: PAGES.EVENT, eventId, userId: "" });
      const target = `event/${eventId}`;
      if (window.location.hash.replace(/^#/, "") !== target) {
        window.location.hash = target;
      }
      return;
    }
    if (nextPage === PAGES.USER && userId) {
      applyRoute({ page: PAGES.USER, eventId: "", userId });
      const target = `user/${userId}`;
      if (window.location.hash.replace(/^#/, "") !== target) {
        window.location.hash = target;
      }
      return;
    }
    applyRoute({ page: nextPage, eventId: "", userId: "" });
    if (window.location.hash.replace(/^#/, "") !== nextPage) {
      window.location.hash = nextPage;
    }
  }

  const showToast = useCallback((message, type = "info") => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4000);
  }, []);

  const syncThemeFromProfile = useCallback((profile) => {
    if (!profile?.theme) return;
    const next = normalizeTheme(profile.theme);
    applyTheme(next);
    setTheme(next);
  }, []);

  async function handleThemeChange(nextTheme) {
    const normalized = normalizeTheme(nextTheme);
    applyTheme(normalized);
    setTheme(normalized);

    if (!token) return;

    try {
      const updated = await updateMyTheme(token, normalized);
      setMyProfile(updated);
    } catch (error) {
      showToast(error.message, "error");
    }
  }

  function openUserProfile(userId) {
    if (!userId) return;
    navigate(PAGES.USER, "", userId);
  }

  useEffect(() => {
    function onHashChange() {
      applyRoute(parseHashRoute());
    }
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const reloadMeta = useCallback(async () => {
    try {
      setMeta(await getMeta());
      setMetaError(false);
    } catch (_error) {
      setMetaError(true);
    }
  }, []);

  useEffect(() => {
    reloadMeta();
  }, [reloadMeta]);

  useEffect(() => {
    (async () => {
      try {
        const healthy = await checkApiHealth();
        setApiOffline(!healthy);
      } catch (_error) {
        setApiOffline(true);
      }
    })();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQ(filters.q), 280);
    return () => clearTimeout(timer);
  }, [filters.q]);

  useEffect(() => {
    if (page !== PAGES.EVENT || !routeEventId) return undefined;
    let cancelled = false;
    setEventNotFound(false);
    (async () => {
      try {
        const [detail, revData] = await Promise.all([
          getEventDetails(routeEventId, token),
          getReviews(routeEventId).catch(() => ({ items: [], averageRating: null, totalCount: 0 }))
        ]);
        if (!cancelled) {
          setEventDetails(detail);
          setReviewsByEvent((prev) => ({ ...prev, [routeEventId]: revData }));
        }
      } catch (_error) {
        if (!cancelled) {
          setEventDetails(null);
          setEventNotFound(true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [page, routeEventId, token]);

  useEffect(() => {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    if (
      !token
      && [PAGES.PROFILE, PAGES.PROFILE_EDIT, PAGES.MY_EVENTS, PAGES.ATTENDING, PAGES.MODERATION, PAGES.CREATE_EVENT].includes(page)
    ) {
      navigate(PAGES.LOGIN);
    }
    if (token && (page === PAGES.LOGIN || page === PAGES.REGISTER)) {
      navigate(PAGES.FEED);
    }
  }, [token, page]);

  const loadEvents = useCallback(
    async (targetPage) => {
      setLoading(true);
      try {
        const result = await getEvents(
          { ...filters, q: debouncedQ },
          { page: targetPage, limit: PAGE_SIZE }
        );
        setEvents(result.items);
        setEventsTotal(result.total);
        setEventsPage(result.page);
        setEventsTotalPages(result.totalPages);
        setApiOffline(false);
      } catch (_error) {
        setEvents([]);
        setEventsTotal(0);
        setEventsTotalPages(1);
        setApiOffline(true);
      } finally {
        setLoading(false);
      }
    },
    [filters, debouncedQ]
  );

  useEffect(() => {
    setEventsPage(1);
  }, [
    filters.categoryId,
    filters.districtId,
    filters.eventType,
    filters.dateFrom,
    filters.dateTo,
    filters.archive,
    debouncedQ
  ]);

  useEffect(() => {
    loadEvents(eventsPage);
  }, [loadEvents, eventsPage]);

  function logout() {
    setToken("");
    setUser(null);
    setMyProfile(null);
    setMyEvents([]);
    setMyAttending([]);
    localStorage.removeItem(TOKEN_KEY);
    setFavorites(parseLocalFavorites());
    navigate(PAGES.FEED);
  }

  useEffect(() => {
    if (!token) return undefined;
    let cancelled = false;
    (async () => {
      try {
        localStorage.setItem(TOKEN_KEY, token);
        const me = await getMe(token);
        if (cancelled) return;
        setUser(me.user);
        syncThemeFromProfile(me.user);
        for (const eventId of favorites) {
          await addServerFavorite(token, eventId).catch(() => null);
        }
        const [serverFavs, profile, created, attending] = await Promise.all([
          getServerFavorites(token),
          getMyProfile(token),
          getMyCreatedEvents(token),
          getMyAttendingEvents(token)
        ]);
        if (cancelled) return;
        setFavorites(serverFavs);
        setMyProfile(profile);
        syncThemeFromProfile(profile);
        setMyEvents(created);
        setMyAttending(attending);
      } catch (error) {
        if (!cancelled) {
          showToast(error.message, "error");
          logout();
        }
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, syncThemeFromProfile]);

  useEffect(() => {
    if (!token) return undefined;
    let cancelled = false;

    (async () => {
      try {
        if (page === PAGES.PROFILE || page === PAGES.CREATE_EVENT) {
          const profile = await getMyProfile(token);
          if (!cancelled) setMyProfile(profile);
        }
        if (page === PAGES.ATTENDING || page === PAGES.MY_EVENTS) {
          const [attending, created] = await Promise.all([
            getMyAttendingEvents(token),
            getMyCreatedEvents(token)
          ]);
          if (!cancelled) {
            setMyAttending(attending);
            setMyEvents(created);
          }
        }
        if (page === PAGES.FAVORITES) {
          const items = await getFavoriteEvents(token);
          if (!cancelled) setFavoriteEventsList(items);
        }
      } catch (error) {
        if (!cancelled) showToast(error.message, "error");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [page, token, showToast]);

  useEffect(() => {
    if (!token || !isStaffRole(user?.role)) return undefined;
    let cancelled = false;
    (async () => {
      try {
        const [queueItems, stats, reports] = await Promise.all([
          getModerationQueue(token, moderationFilter),
          getAdminStats(token),
          getEventReports(token)
        ]);
        if (!cancelled) {
          setQueue(queueItems);
          setAdminStats(stats);
          setEventReports(reports);
        }
      } catch (error) {
        if (!cancelled) showToast(error.message, "error");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, user, moderationFilter, showToast]);

  const registrationStatusMap = useMemo(() => {
    const map = new Map();
    myAttending.forEach((item) => {
      map.set(item.id, item.registration_status);
    });
    return map;
  }, [myAttending]);

  useEffect(() => {
    if (page !== PAGES.FAVORITES || token) return;
    setFavoriteEventsList(events.filter((event) => favorites.includes(event.id)));
  }, [page, token, favorites, events]);

  const myEventIds = useMemo(() => new Set(myEvents.map((item) => item.id)), [myEvents]);

  const organizerPreview = useMemo(() => {
    if (!myProfile) return null;
    const name =
      `${myProfile.first_name || ""} ${myProfile.last_name || ""}`.trim()
      || myProfile.display_name;
    return {
      name,
      phone: myProfile.phone,
      telegram: myProfile.telegram,
      vkUrl: myProfile.vk_url
    };
  }, [myProfile]);

  const isPhoneVerified = Boolean(
    myProfile?.is_phone_verified ?? user?.is_phone_verified ?? isStaffRole(user?.role)
  );

  useEffect(() => {
    if (page !== PAGES.USER || !routeUserId) {
      setViewedProfile(null);
      return undefined;
    }
    let cancelled = false;
    (async () => {
      try {
        const item = await getUserProfile(routeUserId, token);
        if (!cancelled) setViewedProfile(item);
      } catch (error) {
        if (!cancelled) {
          setViewedProfile(null);
          showToast(error.message, "error");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [page, routeUserId, token, showToast]);

  async function toggleFavorite(id) {
    const isActive = favorites.includes(id);
    if (!token) {
      setFavorites((prev) => (isActive ? prev.filter((item) => item !== id) : [...prev, id]));
      showToast(isActive ? "Убрано из избранного" : "Сохранено в избранное");
      return;
    }
    try {
      if (isActive) await removeServerFavorite(token, id);
      else await addServerFavorite(token, id);
      setFavorites(await getServerFavorites(token));
      if (page === PAGES.FAVORITES) {
        setFavoriteEventsList(await getFavoriteEvents(token));
      }
      showToast(isActive ? "Убрано из избранного" : "Сохранено в избранное", "success");
    } catch (error) {
      showToast(error.message, "error");
    }
  }

  async function refreshAttendState(eventId) {
    setMyAttending(await getMyAttendingEvents(token));
    await loadEvents(eventsPage);
    if (page === PAGES.EVENT && routeEventId === eventId) {
      setEventDetails(await getEventDetails(eventId, token));
    }
  }

  function handleAttendAction(eventId, currentStatus) {
    if (!token) return;
    const event =
      events.find((item) => item.id === eventId)
      || (eventDetails?.id === eventId ? eventDetails : null);
    if (event && (event.created_by === user?.id || myEventIds.has(eventId))) {
      showToast("Организатор не может записаться на собственное событие", "error");
      return;
    }
    if (currentStatus === "APPROVED" || currentStatus === "PENDING") {
      cancelAttend(eventId, currentStatus);
      return;
    }
    const eventTitle =
      events.find((item) => item.id === eventId)?.title || eventDetails?.title || "";
    setAttendModal({ open: true, eventId, title: eventTitle });
  }

  async function cancelAttend(eventId, currentStatus) {
    if (!token) return;
    try {
      await leaveEvent(token, eventId);
      await refreshAttendState(eventId);
      showToast(
        currentStatus === "PENDING" ? "Заявка отозвана" : "Запись отменена",
        "success"
      );
    } catch (error) {
      showToast(error.message, "error");
    }
  }

  async function submitAttendApplication(message) {
    if (!token || !attendModal.eventId) return;
    try {
      await attendEvent(token, attendModal.eventId, message);
      await refreshAttendState(attendModal.eventId);
      showToast("Заявка отправлена организатору", "success");
    } catch (error) {
      showToast(error.message, "error");
      throw error;
    }
  }

  async function handleReviewRegistration(eventId, userId, status) {
    if (!token) return;
    try {
      await reviewEventRegistration(token, eventId, userId, status);
      const items = await getParticipants(token, eventId);
      setParticipantsByEvent((prev) => ({ ...prev, [eventId]: items }));
      setMyEvents(await getMyCreatedEvents(token));
      await loadEvents(eventsPage);
      showToast(status === "APPROVED" ? "Запись подтверждена" : "Заявка отклонена", "success");
    } catch (error) {
      showToast(error.message, "error");
    }
  }

  async function handleKickParticipant(eventId, userId, displayName) {
    if (!token) return;
    const label = displayName || "участника";
    if (!window.confirm(`Исключить ${label} из списка участников?`)) return;
    try {
      await removeEventParticipant(token, eventId, userId);
      const items = await getParticipants(token, eventId);
      setParticipantsByEvent((prev) => ({ ...prev, [eventId]: items }));
      setMyEvents(await getMyCreatedEvents(token));
      await loadEvents(eventsPage);
      showToast("Участник исключён", "success");
    } catch (error) {
      showToast(error.message, "error");
    }
  }

  function handleProfileUpdated(item) {
    setMyProfile(item);
    if (viewedProfile?.id === item.id) {
      setViewedProfile(item);
    }
    setUser((prev) =>
      prev
        ? {
            ...prev,
            display_name: item.display_name,
            first_name: item.first_name,
            last_name: item.last_name,
            phone: item.phone,
            is_phone_verified: item.is_phone_verified
          }
        : prev
    );
    if (page === PAGES.PROFILE_EDIT) {
      navigate(PAGES.PROFILE);
    }
  }

  function handlePhoneVerified(result) {
    if (result?.profile) {
      setMyProfile(result.profile);
    } else {
      setMyProfile((prev) => (prev ? { ...prev, is_phone_verified: true } : prev));
    }
    setUser((prev) =>
      prev
        ? {
            ...prev,
            phone: result?.user?.phone || prev.phone,
            is_phone_verified: true
          }
        : prev
    );
  }

  async function handleAuthSuccess(result) {
    setToken(result.token);
    setUser(result.user);
    localStorage.setItem(TOKEN_KEY, result.token);
    const profile = await getMyProfile(result.token);
    setMyProfile(profile);
    syncThemeFromProfile(profile);
    const [created, attending] = await Promise.all([
      getMyCreatedEvents(result.token),
      getMyAttendingEvents(result.token)
    ]);
    setMyEvents(created);
    setMyAttending(attending);
    navigate(PAGES.FEED);
    showToast("Вход выполнен", "success");
  }

  function buildEventPayload() {
    const maxParticipants =
      eventForm.maxParticipants === "" || eventForm.maxParticipants == null
        ? null
        : Number(eventForm.maxParticipants);

    return {
      title: eventForm.title.trim(),
      description: eventForm.description || "",
      categoryId: eventForm.categoryId,
      districtId: eventForm.districtId || null,
      address: eventForm.address.trim(),
      addressPublic: eventForm.addressPublic !== false,
      latitude: eventForm.latitude !== "" ? Number(eventForm.latitude) : null,
      longitude: eventForm.longitude !== "" ? Number(eventForm.longitude) : null,
      imageUrl: eventForm.imageUrl || "",
      startsAt: new Date(eventForm.startsAt).toISOString(),
      endsAt: new Date(eventForm.endsAt).toISOString(),
      maxParticipants,
      eventType: user?.role === "ADMIN" ? eventForm.eventType : "COMMUNITY"
    };
  }

  function resetEventForm() {
    setEventForm({
      ...EMPTY_EVENT_FORM,
      eventType: user?.role === "ADMIN" ? "OFFICIAL" : "COMMUNITY"
    });
    setEditingEventId("");
    setEventFieldErrors({});
  }

  function startEditEvent(item) {
    setEditingEventId(item.id);
    setEventForm({
      title: item.title || "",
      description: item.description || "",
      categoryId: item.category_id || "",
      districtId: item.district_id || "",
      address: item.address || "",
      addressPublic: !(item.address_public === false || item.address_public === "f"),
      latitude: item.latitude != null ? String(item.latitude) : "",
      longitude: item.longitude != null ? String(item.longitude) : "",
      imageUrl: item.image_url || "",
      startsAt: toDatetimeLocalValue(item.starts_at),
      endsAt: toDatetimeLocalValue(item.ends_at),
      eventType: item.event_type || "COMMUNITY",
      maxParticipants: item.max_participants != null ? String(item.max_participants) : ""
    });
    setEventSubmitMessage("");
    setEventSubmitError("");
    navigate(PAGES.CREATE_EVENT);
  }

  async function handleImageFileChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readImageFileAsDataUrl(file);
      setEventForm((prev) => ({ ...prev, imageUrl: dataUrl }));
      showToast("Обложка прикреплена", "success");
    } catch (error) {
      showToast(error.message, "error");
      event.target.value = "";
    }
  }

  async function submitEvent(event) {
    event.preventDefault();
    if (!token) return;
    setEventSubmitMessage("");
    setEventSubmitError("");

    if (user?.role === "USER" && !isPhoneVerified) {
      const msg = "Подтвердите номер телефона перед отправкой заявки";
      setEventSubmitError(msg);
      setPhoneVerifyOpen(true);
      return;
    }

    const fieldErrors = validateEventForm(eventForm, { isEditing: Boolean(editingEventId) });
    setEventFieldErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) {
      const message = Object.values(fieldErrors)[0];
      setEventSubmitError(message);
      showToast(message, "error");
      return;
    }

    try {
      const payload = buildEventPayload();
      const isDirectOfficial = user?.role === "ADMIN" && payload.eventType === "OFFICIAL";

      if (editingEventId) {
        await updateEvent(token, editingEventId, payload);
        showToast("Изменения карточки сохранены", "success");
      } else {
        await createEvent(token, payload);
        showToast(
          isDirectOfficial
            ? "Официальное событие опубликовано в афише"
            : "Заявка отправлена на модерацию",
          "success"
        );
      }
      resetEventForm();
      await loadEvents(1);
      setMyEvents(await getMyCreatedEvents(token));
      if (isStaffRole(user?.role)) {
        const [queueItems, stats] = await Promise.all([
          getModerationQueue(token, moderationFilter),
          getAdminStats(token)
        ]);
        setQueue(queueItems);
        setAdminStats(stats);
      }
      navigate(isDirectOfficial ? PAGES.FEED : PAGES.MY_EVENTS);
    } catch (error) {
      const message = error?.message || "Не удалось сохранить карточку";
      setEventSubmitError(message);
      showToast(message, "error");
    }
  }

  async function applyModeration(eventId, status, rejectionReason = "") {
    if (!token) return;
    try {
      await moderateEvent(token, eventId, {
        status,
        rejectionReason,
        moderationComment:
          moderationComments[eventId]
          || (status === "NEEDS_EDIT" ? "Уточните адрес или описание события" : "")
      });
      const [queueItems, stats] = await Promise.all([
        getModerationQueue(token, moderationFilter),
        getAdminStats(token)
      ]);
      setQueue(queueItems);
      setAdminStats(stats);
      await loadEvents(eventsPage);
      showToast(
        status === "APPROVED"
          ? "Мероприятие опубликовано"
          : status === "REJECTED"
            ? "Заявка отклонена"
            : "Отправлено на доработку",
        "success"
      );
    } catch (error) {
      showToast(error.message, "error");
    }
  }

  async function submitReview(eventId, eventEnd) {
    if (!token || new Date(eventEnd) > new Date()) return;
    if (!reviewForm.body.trim() || reviewForm.body.trim().length < 2) {
      showToast("Напишите короткий комментарий к оценке", "error");
      return;
    }
    try {
      await upsertReview(token, {
        eventId,
        rating: Number(reviewForm.rating),
        body: reviewForm.body.trim()
      });
      const [revData, updatedDetail] = await Promise.all([
        getReviews(eventId),
        getEventDetails(eventId, token)
      ]);
      setReviewsByEvent((prev) => ({ ...prev, [eventId]: revData }));
      setEventDetails(updatedDetail);
      setReviewForm({ rating: 5, body: "" });
      await loadEvents(eventsPage);
      showToast("Отзыв опубликован", "success");
    } catch (error) {
      showToast(error.message, "error");
    }
  }

  async function showParticipants(eventId) {
    if (!token) return;
    try {
      const items = await getParticipants(token, eventId);
      setParticipantsByEvent((prev) => ({ ...prev, [eventId]: items }));
    } catch (error) {
      showToast(error.message, "error");
    }
  }

  function openEventPage(eventId) {
    navigate(PAGES.EVENT, eventId);
  }

  async function onDeleteEvent(eventId) {
    if (!token) return;
    if (!window.confirm("Удалить карточку мероприятия?")) return;
    try {
      await deleteEvent(token, eventId);
      await loadEvents(eventsPage);
      setMyEvents(await getMyCreatedEvents(token));
      if (editingEventId === eventId) resetEventForm();
      if (page === PAGES.EVENT) navigate(PAGES.FEED);
      showToast("Мероприятие удалено", "success");
    } catch (error) {
      showToast(error.message, "error");
    }
  }

  function openReportModal(eventId, title = "") {
    if (!token) return;
    setReportModal({ open: true, eventId, title });
  }

  async function submitReport(reason) {
    if (!token || !reportModal.eventId) return;
    try {
      await reportEvent(token, reportModal.eventId, reason);
      showToast("Обращение передано модераторам", "success");
      setReportModal({ open: false, eventId: "", title: "" });
    } catch (error) {
      showToast(error.message, "error");
      throw error;
    }
  }

  function resetFilters() {
    setFilters({
      q: "",
      categoryId: "",
      districtId: "",
      eventType: "",
      dateFrom: "",
      dateTo: "",
      archive: false
    });
  }

  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink transition-colors dark:bg-[#111110] dark:text-[#F4F3EF]">
      <Toast toasts={toasts} />
      <AttendApplyModal
        open={attendModal.open}
        eventTitle={attendModal.title}
        onClose={() => setAttendModal({ open: false, eventId: "", title: "" })}
        onSubmit={submitAttendApplication}
      />
      <ReportEventModal
        open={reportModal.open}
        eventTitle={reportModal.title}
        onClose={() => setReportModal({ open: false, eventId: "", title: "" })}
        onSubmit={submitReport}
      />
      <PhoneVerifyModal
        open={phoneVerifyOpen}
        token={token}
        initialPhone={myProfile?.phone || user?.phone || ""}
        onClose={() => setPhoneVerifyOpen(false)}
        onVerified={handlePhoneVerified}
        showToast={showToast}
      />

      <AppHeader
        token={token}
        userRole={user?.role}
        page={page}
        profileAvatarUrl={myProfile?.avatar_url}
        profileInitial={
          myProfile
            ? `${myProfile.first_name || ""} ${myProfile.last_name || ""}`.trim() || myProfile.display_name
            : user?.display_name || user?.login
        }
        onNavigate={(nextPage) => {
          if (nextPage === PAGES.CREATE_EVENT && !editingEventId) {
            resetEventForm();
          }
          navigate(nextPage);
        }}
        showToast={showToast}
        theme={theme}
        onThemeChange={handleThemeChange}
      />

      <main
        className={`mx-auto flex w-full flex-1 flex-col ${
          page === PAGES.FEED
            ? "min-h-0 max-w-none px-0 py-0"
            : "max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8"
        }`}
      >
        {(apiOffline || metaError) && (
          <div className="mx-auto mb-4 flex w-full max-w-7xl flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
            <span>Нет соединения с сервером каталога. Проверьте запуск API на порту 4000.</span>
            <button
              type="button"
              className="font-medium underline"
              onClick={() => {
                reloadMeta();
                loadEvents(eventsPage);
              }}
            >
              Повторить попытку
            </button>
          </div>
        )}

        {page === PAGES.FEED && (
          <FeedSection
            filters={filters}
            setFilters={setFilters}
            meta={meta}
            events={events}
            loading={loading}
            total={eventsTotal}
            page={eventsPage}
            totalPages={eventsTotalPages}
            onPageChange={(nextPage) => setEventsPage(nextPage)}
            onResetFilters={resetFilters}
            favorites={favorites}
            token={token}
            user={user}
            myEventIds={myEventIds}
            registrationStatusMap={registrationStatusMap}
            onToggleFavorite={toggleFavorite}
            onAttendAction={handleAttendAction}
            onOpenEvent={openEventPage}
            onDeleteEvent={onDeleteEvent}
            onReportEvent={openReportModal}
            onOpenUser={openUserProfile}
          />
        )}

        {page === PAGES.REGISTER && !token && (
          <RegisterPage onSuccess={handleAuthSuccess} onNavigate={navigate} showToast={showToast} />
        )}

        {page === PAGES.LOGIN && !token && (
          <LoginPage onSuccess={handleAuthSuccess} onNavigate={navigate} showToast={showToast} />
        )}

        {page === PAGES.PROFILE && token && (
          myProfile ? (
            <UserProfileView
              profile={myProfile}
              isOwn
              theme={theme}
              onThemeChange={handleThemeChange}
              onEdit={() => navigate(PAGES.PROFILE_EDIT)}
              onLogout={logout}
              onOpenPhoneVerify={() => setPhoneVerifyOpen(true)}
            />
          ) : (
            <p className="text-sm text-muted">Загрузка профиля…</p>
          )
        )}

        {page === PAGES.PROFILE_EDIT && token && myProfile && (
          <ProfileEditSection
            profile={myProfile}
            token={token}
            onUpdated={handleProfileUpdated}
            onCancel={() => navigate(PAGES.PROFILE)}
            showToast={showToast}
          />
        )}

        {page === PAGES.USER && (
          <UserProfileView
            profile={viewedProfile}
            isOwn={viewedProfile?.id === user?.id}
            theme={theme}
            onThemeChange={viewedProfile?.id === user?.id ? handleThemeChange : undefined}
            onEdit={viewedProfile?.id === user?.id ? () => navigate(PAGES.PROFILE_EDIT) : undefined}
            onOpenPhoneVerify={viewedProfile?.id === user?.id ? () => setPhoneVerifyOpen(true) : undefined}
            onBack={() => navigate(PAGES.FEED)}
          />
        )}

        {page === PAGES.EVENT && eventDetails && (
          <EventDetailSection
            eventDetails={eventDetails}
            token={token}
            favorites={favorites}
            registrationStatus={
              registrationStatusMap.get(eventDetails.id) || eventDetails.my_registration_status
            }
            user={user}
            myEventIds={myEventIds}
            myEvents={myEvents}
            reviewsData={reviewsByEvent[eventDetails.id]}
            reviewForm={reviewForm}
            setReviewForm={setReviewForm}
            onBack={() => navigate(PAGES.FEED)}
            onAttendAction={handleAttendAction}
            onToggleFavorite={toggleFavorite}
            onEdit={startEditEvent}
            onDelete={onDeleteEvent}
            onSubmitReview={submitReview}
            onReport={openReportModal}
            onOpenUser={openUserProfile}
          />
        )}

        {page === PAGES.EVENT && !eventDetails && eventNotFound && (
          <div className="empty-state mx-auto my-8 max-w-lg space-y-3">
            <p className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
              Мероприятие не найдено или было удалено
            </p>
            <button
              type="button"
              className="btn-primary text-xs"
              onClick={() => navigate(PAGES.FEED)}
            >
              Вернуться к афише
            </button>
          </div>
        )}

        {(page === PAGES.MY_EVENTS || page === PAGES.ATTENDING) && token && (
          <MyActivitySection
            activeTab={page === PAGES.ATTENDING ? "attending" : "organizing"}
            onTabChange={(tab) => navigate(tab === "attending" ? PAGES.ATTENDING : PAGES.MY_EVENTS)}
            myEvents={myEvents}
            myAttending={myAttending}
            participantsByEvent={participantsByEvent}
            onShowParticipants={showParticipants}
            onReviewRegistration={handleReviewRegistration}
            onKickParticipant={handleKickParticipant}
            onEdit={startEditEvent}
            onOpen={openEventPage}
            onDelete={onDeleteEvent}
            onOpenUser={openUserProfile}
            onCreateEvent={() => {
              resetEventForm();
              navigate(PAGES.CREATE_EVENT);
            }}
          />
        )}

        {page === PAGES.FAVORITES && (
          <FavoritesSection
            events={favoriteEventsList}
            favorites={favorites}
            registrationStatusMap={registrationStatusMap}
            token={token}
            user={user}
            myEventIds={myEventIds}
            onOpen={openEventPage}
            onToggleFavorite={toggleFavorite}
            onAttendAction={handleAttendAction}
            onDeleteEvent={onDeleteEvent}
            onReport={openReportModal}
            onOpenUser={openUserProfile}
          />
        )}

        {page === PAGES.MODERATION && isStaffRole(user?.role) && (
          <ModerationPanel
            token={token}
            userRole={user?.role}
            currentUserId={user?.id}
            meta={meta}
            stats={adminStats}
            queue={queue}
            reports={eventReports}
            moderationFilter={moderationFilter}
            setModerationFilter={setModerationFilter}
            moderationComments={moderationComments}
            setModerationComments={setModerationComments}
            onApplyModeration={applyModeration}
            onOpenEvent={openEventPage}
            onCategoriesChanged={reloadMeta}
            showToast={showToast}
          />
        )}

        {page === PAGES.CREATE_EVENT && token && (
          <EventFormSection
            editingEventId={editingEventId}
            eventForm={eventForm}
            setEventForm={setEventForm}
            meta={meta}
            fieldErrors={eventFieldErrors}
            eventSubmitError={eventSubmitError}
            eventSubmitMessage={eventSubmitMessage}
            organizerPreview={organizerPreview}
            isPhoneVerified={isPhoneVerified}
            userRole={user?.role}
            onEditProfile={() => navigate(PAGES.PROFILE_EDIT)}
            onOpenPhoneVerify={() => setPhoneVerifyOpen(true)}
            onBack={() => navigate(PAGES.FEED)}
            onSubmit={submitEvent}
            onReset={resetEventForm}
            onImageFileChange={handleImageFileChange}
            showToast={showToast}
          />
        )}
      </main>

      <AppFooter />
    </div>
  );
}
